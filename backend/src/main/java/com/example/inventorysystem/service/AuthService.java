package com.example.inventorysystem.service;

import com.example.inventorysystem.dto.LoginRequest;
import com.example.inventorysystem.dto.LoginResponse;
import com.example.inventorysystem.dto.AdminCreateUserResponse;
import com.example.inventorysystem.dto.RegisterRequest;
import com.example.inventorysystem.entity.AppUser;
import com.example.inventorysystem.entity.RefreshToken;
import com.example.inventorysystem.entity.UserRole;
import com.example.inventorysystem.exception.BadRequestException;
import com.example.inventorysystem.exception.TooManyRequestsException;
import com.example.inventorysystem.repository.AppUserRepository;
import com.example.inventorysystem.repository.RefreshTokenRepository;
import com.example.inventorysystem.security.AuditLogService;
import com.example.inventorysystem.security.JwtService;
import com.example.inventorysystem.security.LoginAttemptService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final AppUserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final long refreshExpirationMs;
    private final LoginAttemptService loginAttemptService;
    private final AuditLogService auditLogService;

    public AuthService(AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       AppUserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordEncoder passwordEncoder,
                       LoginAttemptService loginAttemptService,
                       AuditLogService auditLogService,
                       @Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.loginAttemptService = loginAttemptService;
        this.auditLogService = auditLogService;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    @Transactional
    public LoginResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.username().trim())) {
            throw new BadRequestException("Username is already taken");
        }
        AppUser user = new AppUser();
        user.setUsername(request.username().trim());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(UserRole.ROLE_USER);
        AppUser saved = userRepository.save(user);
        auditLogService.log("REGISTER", "username=" + saved.getUsername() + " role=" + saved.getRole().name());
        return issueTokensForUser(saved);
    }

    @Transactional
    public AdminCreateUserResponse createUserByAdmin(RegisterRequest request, UserRole role, String createdBy) {
        String normalizedUsername = request.username().trim();
        if (userRepository.existsByUsername(normalizedUsername)) {
            throw new BadRequestException("Username is already taken");
        }
        AppUser user = new AppUser();
        user.setUsername(normalizedUsername);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(role == null ? UserRole.ROLE_USER : role);
        AppUser saved = userRepository.save(user);
        auditLogService.logAsActor(
                "USER_CREATED",
                createdBy,
                "username=" + saved.getUsername()
                        + " role=" + saved.getRole().name()
                        + " createdBy=" + createdBy
        );
        return new AdminCreateUserResponse(saved.getUsername(), saved.getRole().name());
    }

    @Transactional
    public LoginResponse login(LoginRequest request, String clientIp, String userAgent) {
        String normalizedUsername = request.username().trim().toLowerCase();
        String ipKey = "ip:" + clientIp;
        String usernameKey = "user:" + normalizedUsername;
        String userIpKey = "userip:" + normalizedUsername + "@" + clientIp;
        long remainingLockMs = Math.max(
                loginAttemptService.getRemainingLockMs(ipKey),
                Math.max(
                        loginAttemptService.getRemainingLockMs(usernameKey),
                        loginAttemptService.getRemainingLockMs(userIpKey)
                )
        );
        if (remainingLockMs > 0) {
            throw new TooManyRequestsException("Too many login attempts. Retry in " + ((remainingLockMs + 999) / 1000) + "s");
        }
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.username(), request.password())
            );
            UserDetails userDetails = (UserDetails) authentication.getPrincipal();
            AppUser user = userRepository.findByUsername(userDetails.getUsername())
                    .orElseThrow(() -> new BadRequestException("User not found"));
            loginAttemptService.reset(ipKey);
            loginAttemptService.reset(usernameKey);
            loginAttemptService.reset(userIpKey);
            auditLogService.logAsActor(
                    "LOGIN_SUCCESS",
                    user.getUsername(),
                    "username=" + user.getUsername()
                            + " role=" + user.getRole().name()
                            + " clientIp=" + clientIp
                            + " userAgent=" + userAgent
            );
            return issueTokensForUser(user);
        } catch (org.springframework.security.core.AuthenticationException ex) {
            loginAttemptService.recordFailure(ipKey);
            loginAttemptService.recordFailure(usernameKey);
            loginAttemptService.recordFailure(userIpKey);
            auditLogService.logAsActor(
                    "LOGIN_FAILED",
                    normalizedUsername,
                    "username=" + normalizedUsername + " clientIp=" + clientIp + " userAgent=" + userAgent
            );
            throw ex;
        }
    }

    @Transactional
    public LoginResponse refresh(String refreshTokenValue) {
        if (refreshTokenValue == null || refreshTokenValue.isBlank()) {
            throw new BadRequestException("Refresh token is required");
        }
        RefreshToken refreshToken = refreshTokenRepository.findByToken(refreshTokenValue)
                .orElseThrow(() -> new BadRequestException("Invalid refresh token"));
        if (refreshToken.isRevoked() || refreshToken.getExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("Refresh token has expired or was revoked");
        }
        refreshToken.setRevoked(true);
        refreshTokenRepository.save(refreshToken);
        AppUser user = refreshToken.getUser();
        return issueTokensForUser(user);
    }

    private LoginResponse issueTokensForUser(AppUser user) {
        UserDetails userDetails = org.springframework.security.core.userdetails.User.builder()
                .username(user.getUsername())
                .password(user.getPassword())
                .authorities(user.getRole().name())
                .build();
        String accessToken = jwtService.generateToken(userDetails);
        String refreshTokenValue = jwtService.generateRefreshToken(userDetails);

        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setToken(refreshTokenValue);
        refreshToken.setUser(user);
        refreshToken.setExpiresAt(Instant.now().plusMillis(refreshExpirationMs));
        refreshToken.setRevoked(false);
        refreshTokenRepository.save(refreshToken);
        auditLogService.log("TOKEN_ISSUED", "username=" + user.getUsername());

        String role = userDetails.getAuthorities().stream()
                .findFirst()
                .map(GrantedAuthority::getAuthority)
                .orElse(UserRole.ROLE_USER.name());
        return new LoginResponse(accessToken, refreshTokenValue, user.getUsername(), role);
    }
}
