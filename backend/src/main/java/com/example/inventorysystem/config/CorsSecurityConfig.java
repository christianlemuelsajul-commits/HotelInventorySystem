package com.example.inventorysystem.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Configuration
public class CorsSecurityConfig {

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.auth.cors.allowed-origins:}") String allowedOriginsProperty,
            @Value("${app.auth.cors.allowed-origin-patterns:http://localhost:*}") String allowedOriginPatternsProperty
    ) {
        List<String> allowedOrigins = parseAllowedOrigins(allowedOriginsProperty);
        List<String> allowedOriginPatterns = parseAllowedOrigins(allowedOriginPatternsProperty);
        if (allowedOrigins.isEmpty() && allowedOriginPatterns.isEmpty()) {
            throw new IllegalStateException("Configure at least one CORS origin or origin pattern");
        }
        if (allowedOrigins.stream().anyMatch("*"::equals) || allowedOriginPatterns.stream().anyMatch("*"::equals)) {
            throw new IllegalStateException("Wildcard CORS origin is not allowed when credentials are enabled");
        }

        CorsConfiguration config = new CorsConfiguration();
        config.setAllowCredentials(true);
        config.setAllowedOrigins(allowedOrigins);
        config.setAllowedOriginPatterns(allowedOriginPatterns);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With"));
        config.setExposedHeaders(List.of("Set-Cookie"));
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }

    private List<String> parseAllowedOrigins(String allowedOriginsProperty) {
        if (allowedOriginsProperty == null || allowedOriginsProperty.isBlank()) {
            return List.of();
        }
        return Arrays.stream(allowedOriginsProperty.split(","))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .collect(Collectors.toList());
    }
}
