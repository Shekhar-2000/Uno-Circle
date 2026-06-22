"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { login, isAuthenticated, isStaffUser, googleLogin } from "@/lib/api";
import { useGoogleLogin } from "@react-oauth/google";
import styles from "./page.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated()) {
      const isStaff = isStaffUser();
      router.replace(isStaff ? "/hub" : "/portal");
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password.trim()) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    const result = await login(username.trim(), password);
    setLoading(false);

    if (result.success) {
      const isStaff = isStaffUser();
      router.push(isStaff ? "/hub" : "/portal");
    } else {
      setError(result.error || "Login failed.");
    }
  };

  const handleGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true);
      setError(null);
      const result = await googleLogin(tokenResponse.access_token);
      setLoading(false);

      if (result.success) {
        const isStaff = isStaffUser();
        router.push(isStaff ? "/hub" : "/portal");
      } else {
        setError(result.error || "Google login failed.");
      }
    },
    onError: () => {
      setError("Google Login failed. Please try again.");
    },
  });

  return (
    <div className={styles.loginPage}>
      <div className={styles.loginCard}>
        {/* Header */}
        <div className={styles.loginHeader}>
          <h1 className={styles.loginLogo}>
            Uno <span>Suite</span>
          </h1>
          <p className={styles.loginSubtitle}>CRM Dashboard</p>
          <span className={styles.loginDivider} />
        </div>

        {/* Form */}
        <form className={styles.loginForm} onSubmit={handleSubmit}>
          {error && (
            <div className={styles.errorMessage} role="alert" id="login-error">
              <span className={styles.errorIcon}>⚠</span>
              {error}
            </div>
          )}

          <div className={styles.inputGroup}>
            <label htmlFor="login-username" className={styles.inputLabel}>
              Username
            </label>
            <input
              id="login-username"
              type="text"
              className={styles.inputField}
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              disabled={loading}
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="login-password" className={styles.inputLabel}>
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className={styles.inputField}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={loading}
            id="login-submit-btn"
          >
            <span className={styles.btnContent}>
              {loading && <span className={styles.btnSpinner} />}
              {loading ? "Authenticating..." : "Sign In"}
            </span>
          </button>
        </form>

        <div className={styles.socialDivider}>
          <span>Or continue with</span>
        </div>

        <button
          type="button"
          className={styles.googleBtn}
          onClick={() => handleGoogleLogin()}
          disabled={loading}
        >
          <svg viewBox="0 0 24 24" className={styles.googleIcon}>
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 1.56-1.56 2.73-3.21 2.73a4.09 4.09 0 0 1-4.09-4.09c0-2.26 1.83-4.09 4.09-4.09c1.1 0 2.05.44 2.77 1.15l2.12-2.12C19.1 6.15 17.1 5 14.93 5C10.55 5 7 8.55 7 12.93s3.55 7.93 7.93 7.93c4.58 0 7.42-3.22 7.42-7.42c0-.44-.05-.88-.13-1.34z"
            />
          </svg>
          Sign in with Google
        </button>

        {/* Dev Quick Login */}
        <div className={styles.loginFooter}>
          <p className={styles.loginFooterText} style={{ marginBottom: 16 }}>
            Don&apos;t have an account?{" "}
            <a href="/register" className={styles.loginFooterLink} style={{ fontWeight: 600 }}>
              Sign Up
            </a>
          </p>
          <button
            type="button"
            className={styles.devLoginBtn}
            onClick={async () => {
              setUsername("admin");
              setPassword("Admin@123456");
              setError(null);
              setLoading(true);
              const result = await login("admin", "Admin@123456");
              setLoading(false);
              if (result.success) router.push("/hub");
              else setError(result.error || "Login failed.");
            }}
          >
            ⚡ Quick Login as Admin
          </button>
          <p className={styles.loginFooterText} style={{ marginTop: 12 }}>
            <a href="/" className={styles.loginFooterLink}>
              ← Back to Uno Circle
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
