package com.example.inventorysystem.security;

import com.example.inventorysystem.dto.LoginResponse;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

@Service
public class AuthCookieService {
    private final String accessCookieName;
    private final String refreshCookieName;
    private final boolean secureCookies;
    private final String sameSite;
    private final String cookieDomain;

    public AuthCookieService(
            @Value("${app.auth.cookies.access-name:inventory_access_token}") String accessCookieName,
            @Value("${app.auth.cookies.refresh-name:inventory_refresh_token}") String refreshCookieName,
            @Value("${app.auth.cookies.secure:false}") boolean secureCookies,
            @Value("${app.auth.cookies.same-site:Lax}") String sameSite,
            @Value("${app.auth.cookies.domain:}") String cookieDomain
    ) {
        this.accessCookieName = accessCookieName;
        this.refreshCookieName = refreshCookieName;
        this.secureCookies = secureCookies;
        this.sameSite = normalizeSameSite(sameSite);
        this.cookieDomain = normalizeCookieDomain(cookieDomain);
        validateCookieSecurity();
    }

    public void writeAuthCookies(HttpServletResponse response, LoginResponse loginResponse) {
        ResponseCookie accessCookie = ResponseCookie.from(accessCookieName, loginResponse.accessToken())
                .httpOnly(true)
                .secure(secureCookies)
                .sameSite(sameSite)
                .path("/")
                .domain(cookieDomain)
                .maxAge(24 * 60 * 60)
                .build();
        ResponseCookie refreshCookie = ResponseCookie.from(refreshCookieName, loginResponse.refreshToken())
                .httpOnly(true)
                .secure(secureCookies)
                .sameSite(sameSite)
                .path("/")
                .domain(cookieDomain)
                .maxAge(7 * 24 * 60 * 60)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, accessCookie.toString());
        response.addHeader(HttpHeaders.SET_COOKIE, refreshCookie.toString());
    }

    public void clearAuthCookies(HttpServletResponse response) {
        clearCookie(response, accessCookieName);
        clearCookie(response, refreshCookieName);
    }

    public String readRefreshToken(HttpServletRequest request) {
        return readCookie(request, refreshCookieName);
    }

    private void clearCookie(HttpServletResponse response, String name) {
        ResponseCookie cookie = ResponseCookie.from(name, "")
                .httpOnly(true)
                .secure(secureCookies)
                .sameSite(sameSite)
                .path("/")
                .domain(cookieDomain)
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void validateCookieSecurity() {
        if ("None".equals(sameSite) && !secureCookies) {
            throw new IllegalStateException("app.auth.cookies.same-site=None requires app.auth.cookies.secure=true");
        }
    }

    private String normalizeCookieDomain(String value) {
        if (value == null) {
            return null;
        }
        String normalized = value.trim();
        return normalized.isEmpty() ? null : normalized;
    }

    private String normalizeSameSite(String value) {
        if (value == null || value.isBlank()) {
            return "Lax";
        }
        String normalized = value.trim();
        if ("Strict".equalsIgnoreCase(normalized)) {
            return "Strict";
        }
        if ("None".equalsIgnoreCase(normalized)) {
            return "None";
        }
        return "Lax";
    }

    private String readCookie(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (name.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
