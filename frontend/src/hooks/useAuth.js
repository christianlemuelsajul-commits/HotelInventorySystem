import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../services";
import { clearAuthUser, readAuthUser, writeAuthUser } from "../services/authSession";

function getEnvNumber(key, fallback) {
  const raw = import.meta.env[key];
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

const MAX_FAILED_LOGINS = Math.floor(getEnvNumber("VITE_MAX_FAILED_LOGINS", 3));
const LOGIN_LOCKOUT_MS = getEnvNumber("VITE_LOGIN_LOCKOUT_MS", 30 * 1000);
const SESSION_IDLE_TIMEOUT_MS = getEnvNumber("VITE_SESSION_IDLE_TIMEOUT_MS", 15 * 60 * 1000);
const AUTH_STORAGE_KEY = "inventory_user";

function getStoredUser() {
  const raw = readAuthUser();
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.username === "string" && typeof parsed.role === "string") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function useAuth() {
  const [user, setUser] = useState(getStoredUser);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const failedLoginAttemptsRef = useRef(0);
  const [loginLockUntil, setLoginLockUntil] = useState(0);
  const sessionTimerRef = useRef(null);

  const isAuthenticated = Boolean(user);
  const isAdmin = user?.role === "ROLE_ADMIN";

  const setAuthenticatedUser = useCallback((nextUser) => {
    writeAuthUser(JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const clearSessionTimer = useCallback(() => {
    if (sessionTimerRef.current) {
      clearTimeout(sessionTimerRef.current);
      sessionTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    // Recover auth on first load when cookies are still valid.
    if (user) {
      return;
    }
    let active = true;
    (async () => {
      try {
        const response = await api.refresh();
        if (!active) {
          return;
        }
        setAuthenticatedUser({ username: response.username, role: response.role });
      } catch {
        // No active cookie-based session to restore.
      }
    })();
    return () => {
      active = false;
    };
  }, [user, setAuthenticatedUser]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== AUTH_STORAGE_KEY) {
        return;
      }
      setUser(getStoredUser());
      setAuthError("");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const logout = useCallback(async () => {
    clearSessionTimer();
    try {
      await api.logout();
    } catch {
      // Session may already be expired; clear client auth state either way.
    }
    clearAuthUser();
    setUser(null);
  }, [clearSessionTimer]);

  const resetSessionTimer = useCallback(() => {
    clearSessionTimer();
    if (!isAuthenticated) {
      return;
    }
    sessionTimerRef.current = setTimeout(() => {
      logout();
      setAuthError("Session expired due to inactivity. Please sign in again.");
    }, SESSION_IDLE_TIMEOUT_MS);
  }, [clearSessionTimer, isAuthenticated, logout]);

  useEffect(() => {
    if (!isAuthenticated) {
      clearSessionTimer();
      return;
    }

    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    const onActivity = () => resetSessionTimer();
    events.forEach((eventName) => window.addEventListener(eventName, onActivity, { passive: true }));
    resetSessionTimer();

    return () => {
      events.forEach((eventName) => window.removeEventListener(eventName, onActivity));
      clearSessionTimer();
    };
  }, [isAuthenticated, resetSessionTimer, clearSessionTimer]);

  useEffect(() => {
    const remainingMs = loginLockUntil - Date.now();
    if (remainingMs <= 0) {
      return;
    }

    const timer = setTimeout(() => {
      setLoginLockUntil(0);
      setAuthError("");
    }, remainingMs + 100);

    return () => clearTimeout(timer);
  }, [loginLockUntil]);

  async function login(username, password) {
    const remainingLockMs = loginLockUntil - Date.now();
    if (remainingLockMs > 0) {
      setAuthError(`Too many failed attempts. Try again in ${Math.ceil(remainingLockMs / 1000)}s.`);
      return;
    }

    setAuthLoading(true);
    setAuthError("");
    try {
      const response = await api.login({ username: username.trim(), password });
      setAuthenticatedUser({ username: response.username, role: response.role });
      failedLoginAttemptsRef.current = 0;
      setLoginLockUntil(0);
    } catch (error) {
      const nextAttempts = failedLoginAttemptsRef.current + 1;
      if (nextAttempts >= MAX_FAILED_LOGINS) {
        const nextLockUntil = Date.now() + LOGIN_LOCKOUT_MS;
        setLoginLockUntil(nextLockUntil);
        failedLoginAttemptsRef.current = 0;
        setAuthError(`Too many failed attempts. Try again in ${Math.ceil(LOGIN_LOCKOUT_MS / 1000)}s.`);
      } else {
        failedLoginAttemptsRef.current = nextAttempts;
        const attemptsLeft = MAX_FAILED_LOGINS - nextAttempts;
        setAuthError(`${error.message}. ${attemptsLeft} attempt(s) remaining before temporary lock.`);
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function register(username, password) {
    setAuthLoading(true);
    setAuthError("");
    try {
      const response = await api.register({ username: username.trim(), password });
      setAuthenticatedUser({ username: response.username, role: response.role });
      failedLoginAttemptsRef.current = 0;
      setLoginLockUntil(0);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  }

  return useMemo(() => ({
    isAuthenticated,
    isAdmin,
    user,
    authError,
    authLoading,
    loginLockUntil,
    login,
    register,
    logout
  }), [isAuthenticated, isAdmin, user, authError, authLoading, loginLockUntil, logout]);
}
