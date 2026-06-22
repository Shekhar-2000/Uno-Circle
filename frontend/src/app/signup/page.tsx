"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiPublicGet, apiPublicPost, setTokens, isAuthenticated } from "@/lib/api";
import styles from "./page.module.css";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [invitation, setInvitation] = useState<{
    client_name: string;
    project_name: string;
    email: string;
  } | null>(null);
  
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. Verify token on mount
  useEffect(() => {
    if (!token) {
      setError("Invalid access link. Please check your invitation email.");
      setLoading(false);
      return;
    }

    if (isAuthenticated()) {
      router.replace("/portal");
      return;
    }

    const verifyToken = async () => {
      try {
        const res = await apiPublicGet(`/api/projects/portal/invitation/${token}/`);
        if (res.ok) {
          const data = await res.json();
          setInvitation(data);
        } else {
          const data = await res.json().catch(() => ({}));
          setError(data.error || "This invitation link is invalid or has expired.");
        }
      } catch (err) {
        setError("Network error. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, [token, router]);

  // 2. Handle signup submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await apiPublicPost("/api/projects/portal/signup/", {
        token,
        password,
      });

      if (res.ok) {
        const data = await res.json();
        // Auto-login
        setTokens(data.access, data.refresh, data.user.is_staff, data.user.name);
        // Success redirect
        router.push("/portal");
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Signup failed. Please try again.");
        setSubmitting(false);
      }
    } catch (err) {
      setError("Network error during signup.");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className={styles.btnSpinner} style={{ borderColor: '#666', borderTopColor: '#000' }} />
        <p>Verifying invitation...</p>
      </div>
    );
  }

  if (error && !invitation) {
    return (
      <div className={styles.error}>
        <h2 style={{ marginBottom: '16px', fontWeight: 300 }}>Invalid Invitation</h2>
        <p style={{ color: '#666', marginBottom: '32px' }}>{error}</p>
        <button onClick={() => router.push('/login')} className={styles.submitBtn} style={{ maxWidth: '200px' }}>
          Go to Login
        </button>
      </div>
    );
  }

  return (
    <div className={styles.signupCard}>
      <header className={styles.signupHeader}>
        <h1 className={styles.signupLogo}>Uno <span>Suite</span></h1>
        <p className={styles.signupSubtitle}>Portal Activation</p>
        <span className={styles.signupDivider} />
      </header>

      {invitation && (
        <div className={styles.welcomeSection}>
          <span className={styles.welcomeLabel}>Welcome to Uno Circle</span>
          <h2 className={styles.clientName}>{invitation.client_name}</h2>
          <p className={styles.projectName}>{invitation.project_name}</p>
        </div>
      )}

      <form className={styles.signupForm} onSubmit={handleSubmit}>
        {error && invitation && (
           <div className={styles.errorMessage}>
             <span>⚠</span> {error}
           </div>
        )}

        <div className={styles.inputGroup}>
          <label className={styles.inputLabel}>Username (Email)</label>
          <input 
            type="text" 
            className={styles.inputField} 
            value={invitation?.email || ""} 
            readOnly 
            disabled 
          />
          <p className={styles.inputHelp}>Your email address will be your username.</p>
        </div>

        <div className={styles.inputGroup}>
          <label className={styles.inputLabel}>Choose Password</label>
          <input 
            type="password" 
            className={styles.inputField} 
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
        </div>

        <div className={styles.inputGroup}>
          <label className={styles.inputLabel}>Confirm Password</label>
          <input 
            type="password" 
            className={styles.inputField} 
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
        </div>

        <button type="submit" className={styles.submitBtn} disabled={submitting}>
          {submitting ? (
            <>
              <span className={styles.btnSpinner} />
              Activating...
            </>
          ) : (
            "Activate My Portal"
          )}
        </button>
      </form>
    </div>
  );
}

export default function SignupPage() {
  return (
    <div className={styles.signupPage}>
      <Suspense fallback={<div>Loading...</div>}>
        <SignupForm />
      </Suspense>
    </div>
  );
}
