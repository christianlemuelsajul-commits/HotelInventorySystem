package com.example.inventorysystem.controller;

import com.example.inventorysystem.dto.LoginRequest;
import com.example.inventorysystem.dto.LoginResponse;
import com.example.inventorysystem.dto.AdminCreateUserRequest;
import com.example.inventorysystem.dto.AdminCreateUserResponse;
import com.example.inventorysystem.dto.RefreshTokenRequest;
import com.example.inventorysystem.dto.RegisterRequest;
import com.example.inventorysystem.entity.UserRole;
import com.example.inventorysystem.security.AuthCookieService;
import com.example.inventorysystem.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final AuthCookieService authCookieService;

    public AuthController(AuthService authService, AuthCookieService authCookieService) {
        this.authService = authService;
        this.authCookieService = authCookieService;
    }

    @PostMapping("/login")
    public LoginResponse login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String clientIp = resolveClientIp(httpRequest);
        String userAgent = normalizeUserAgent(httpRequest.getHeader("User-Agent"));
        LoginResponse response = authService.login(request, clientIp, userAgent);
        authCookieService.writeAuthCookies(httpResponse, response);
        return response;
    }

    @PostMapping("/register")
    public LoginResponse register(@Valid @RequestBody RegisterRequest request, HttpServletResponse httpResponse) {
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Self-registration is disabled");
    }

    @PostMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    public AdminCreateUserResponse createUserAsAdmin(
            @Valid @RequestBody AdminCreateUserRequest request,
            Authentication authentication
    ) {
        UserRole role = request.role() == null || request.role().isBlank()
                ? UserRole.ROLE_USER
                : UserRole.valueOf(request.role().trim());
        RegisterRequest registration = new RegisterRequest(request.username(), request.password());
        return authService.createUserByAdmin(registration, role, authentication.getName());
    }

    @PostMapping("/refresh")
    public LoginResponse refresh(
            @RequestBody(required = false) RefreshTokenRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String refreshToken = request != null ? request.refreshToken() : null;
        if (refreshToken == null || refreshToken.isBlank()) {
            refreshToken = authCookieService.readRefreshToken(httpRequest);
        }
        LoginResponse response = authService.refresh(refreshToken);
        authCookieService.writeAuthCookies(httpResponse, response);
        return response;
    }

    @PostMapping("/logout")
    public void logout(HttpServletResponse httpResponse) {
        authCookieService.clearAuthCookies(httpResponse);
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        return (forwardedFor == null || forwardedFor.isBlank())
                ? request.getRemoteAddr()
                : forwardedFor.split(",")[0].trim();
    }

    private String normalizeUserAgent(String rawUserAgent) {
        if (rawUserAgent == null || rawUserAgent.isBlank()) {
            return "unknown";
        }
        return rawUserAgent.trim().replaceAll("\\s+", "_");
    }
}
