package com.example.inventorysystem.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class LoginAttemptService {
    private final int maxAttempts;
    private final long lockoutMs;
    private final Map<String, AttemptState> attemptsByKey = new ConcurrentHashMap<>();

    public LoginAttemptService(
            @Value("${app.auth.max-failed-logins:5}") int maxAttempts,
            @Value("${app.auth.lockout-ms:60000}") long lockoutMs
    ) {
        this.maxAttempts = Math.max(1, maxAttempts);
        this.lockoutMs = Math.max(1000L, lockoutMs);
    }

    public long getRemainingLockMs(String key) {
        AttemptState state = attemptsByKey.get(key);
        if (state == null) {
            return 0L;
        }
        long now = Instant.now().toEpochMilli();
        if (state.lockUntilMs <= now) {
            attemptsByKey.remove(key);
            return 0L;
        }
        return state.lockUntilMs - now;
    }

    public void recordFailure(String key) {
        long now = Instant.now().toEpochMilli();
        attemptsByKey.compute(key, (ignored, state) -> {
            if (state == null || state.lockUntilMs <= now) {
                state = new AttemptState();
            }
            state.failedAttempts += 1;
            if (state.failedAttempts >= maxAttempts) {
                state.failedAttempts = 0;
                state.lockUntilMs = now + lockoutMs;
            }
            return state;
        });
    }

    public void reset(String key) {
        attemptsByKey.remove(key);
    }

    private static class AttemptState {
        int failedAttempts;
        long lockUntilMs;
    }
}
