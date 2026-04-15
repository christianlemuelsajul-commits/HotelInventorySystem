import { useEffect, useMemo, useState } from "react";

export function LoginPage({ onLogin, loading, error, loginLockUntil }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const usernamePattern = /^[a-zA-Z0-9_.-]{3,80}$/;
  const lockSecondsLeft = useMemo(
    () => Math.max(0, Math.ceil((loginLockUntil - nowMs) / 1000)),
    [loginLockUntil, nowMs]
  );
  const isLoginLocked = lockSecondsLeft > 0;

  useEffect(() => {
    if (loginLockUntil <= Date.now()) {
      return;
    }
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [loginLockUntil]);

  function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setNowMs(Date.now());
    const cleanUsername = username.trim();

    if (isLoginLocked) {
      setFormError(`Too many attempts. Try again in ${lockSecondsLeft}s.`);
      return;
    }

    if (!usernamePattern.test(cleanUsername)) {
      setFormError("Username must be 3-80 characters and only use letters, numbers, ., _, or -.");
      return;
    }

    onLogin(cleanUsername, password);
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Sign In</h1>
        <p>Sign in with the account provided by your administrator.</p>
        <form className="form" onSubmit={handleSubmit}>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            autoComplete="username"
            minLength={3}
            maxLength={80}
            required
          />
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            autoComplete="current-password"
            minLength={6}
            maxLength={120}
            required
          />
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
            />
            Show password
          </label>
          <button type="submit" disabled={loading || isLoginLocked}>
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
        {isLoginLocked && <p className="error">Login temporarily locked. Retry in {lockSecondsLeft}s.</p>}
        {formError && <p className="error">{formError}</p>}
        {error && <p className="error">{error}</p>}
      </section>
    </main>
  );
}
