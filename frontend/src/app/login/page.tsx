"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { login, isAuthenticated, isStaffUser } from "@/lib/api";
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
      router.replace(isStaff ? "/admin" : "/portal");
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
      router.push(isStaff ? "/admin" : "/portal");
    } else {
      setError(result.error || "Login failed.");
    }
  };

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

        {/* Footer */}
        <div className={styles.loginFooter}>
          <p className={styles.loginFooterText}>
            <a href="/" className={styles.loginFooterLink}>
              ← Back to Uno Suite
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
