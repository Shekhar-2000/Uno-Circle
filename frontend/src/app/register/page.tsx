"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { setTokens } from "@/lib/api";
import styles from "./page.module.css";

const PLAN_LABELS: Record<string, string> = {
  starter: "Starter — ₹2,999/month",
  pro: "Pro — ₹7,999/month",
  business: "Business — ₹18,999/month",
};

interface FormData {
  name: string;
  company: string;
  phone: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface FormErrors {
  name?: string;
  company?: string;
  phone?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  general?: string;
}

function RegisterForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const plan = searchParams.get("plan") || "pro";
  const planLabel = PLAN_LABELS[plan] || plan;

  const [formData, setFormData] = useState<FormData>({
    name: "",
    company: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const validate = (): boolean => {
    const e: FormErrors = {};
    if (!formData.name.trim()) e.name = "Full name is required";
    if (!formData.company.trim()) e.company = "Company name is required";
    if (!formData.phone.trim()) e.phone = "Phone number is required";
    else if (!/^\+?[\d\s\-]{10,}$/.test(formData.phone.trim()))
      e.phone = "Enter a valid phone number";
    if (!formData.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      e.email = "Enter a valid email address";
    if (!formData.password) e.password = "Password is required";
    else if (formData.password.length < 8) e.password = "At least 8 characters";
    if (formData.password !== formData.confirmPassword)
      e.confirmPassword = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);

    try {
      const res = await fetch("http://localhost:8000/api/auth/register/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          company: formData.company,
          phone: formData.phone,
          email: formData.email,
          password: formData.password,
          plan,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setTokens(data.access, data.refresh, data.is_staff, data.name);
        setSuccess(true);
        setTimeout(() => router.push("/hub"), 1800);
      } else {
        const data = await res.json().catch(() => ({}));
        const fieldErrors = data.errors || {};
        setErrors({
          name: fieldErrors.name,
          company: fieldErrors.company,
          phone: fieldErrors.phone,
          email: fieldErrors.email,
          password: fieldErrors.password,
          general: !Object.keys(fieldErrors).length
            ? (data.message || data.error || "Registration failed. Please try again.")
            : undefined,
        });
      }
    } catch {
      setErrors({ general: "Unable to connect. Please check your connection." });
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className={styles.card}>
        <div className={styles.successIcon}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 13l4 4L19 7"
              stroke="#333"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h2 className={styles.successTitle}>Account Created!</h2>
        <p className={styles.successDesc}>
          Your <strong>{planLabel}</strong> 14-day free trial has started.
          Taking you to the dashboard…
        </p>
        <Link href="/hub" className={styles.submitBtn}>
          Go to Dashboard →
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <header className={styles.header}>
        <Link href="/" className={styles.logo}>
          Uno <span>Suite</span>
        </Link>
        <span className={styles.planPill}>{planLabel}</span>
        <h1 className={styles.title}>Start your free trial</h1>
        <p className={styles.subtitle}>14 days free · No credit card required</p>
      </header>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {errors.general && (
          <div className={styles.errorAlert}>⚠ {errors.general}</div>
        )}

        <div className={styles.inputGroup}>
          <label className={styles.label}>Full Name *</label>
          <input
            name="name"
            type="text"
            className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
            placeholder="Arjun Sharma"
            value={formData.name}
            onChange={handleChange}
            autoComplete="name"
          />
          {errors.name && <span className={styles.fieldError}>⚠ {errors.name}</span>}
        </div>

        <div className={styles.inputGroup}>
          <label className={styles.label}>Company / Firm Name *</label>
          <input
            name="company"
            type="text"
            className={`${styles.input} ${errors.company ? styles.inputError : ""}`}
            placeholder="Sharma Builders & Developers"
            value={formData.company}
            onChange={handleChange}
            autoComplete="organization"
          />
          {errors.company && <span className={styles.fieldError}>⚠ {errors.company}</span>}
        </div>

        <div className={styles.row}>
          <div className={styles.inputGroup}>
            <label className={styles.label}>Phone *</label>
            <input
              name="phone"
              type="tel"
              className={`${styles.input} ${errors.phone ? styles.inputError : ""}`}
              placeholder="+91 98765 43210"
              value={formData.phone}
              onChange={handleChange}
              autoComplete="tel"
            />
            {errors.phone && <span className={styles.fieldError}>⚠ {errors.phone}</span>}
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.label}>Work Email *</label>
            <input
              name="email"
              type="email"
              className={`${styles.input} ${errors.email ? styles.inputError : ""}`}
              placeholder="you@company.com"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
            />
            {errors.email && <span className={styles.fieldError}>⚠ {errors.email}</span>}
          </div>
        </div>

        <div className={styles.row}>
          <div className={styles.inputGroup}>
            <label className={styles.label}>Password *</label>
            <input
              name="password"
              type="password"
              className={`${styles.input} ${errors.password ? styles.inputError : ""}`}
              placeholder="Min. 8 characters"
              value={formData.password}
              onChange={handleChange}
              autoComplete="new-password"
            />
            {errors.password && <span className={styles.fieldError}>⚠ {errors.password}</span>}
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.label}>Confirm Password *</label>
            <input
              name="confirmPassword"
              type="password"
              className={`${styles.input} ${errors.confirmPassword ? styles.inputError : ""}`}
              placeholder="Re-enter password"
              value={formData.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
            />
            {errors.confirmPassword && (
              <span className={styles.fieldError}>⚠ {errors.confirmPassword}</span>
            )}
          </div>
        </div>

        <button type="submit" className={styles.submitBtn} disabled={loading}>
          {loading ? (
            <>
              <span className={styles.spinner} />
              Creating account...
            </>
          ) : (
            "Create My Account →"
          )}
        </button>

        <p className={styles.disclaimer}>
          By creating an account you agree to our Terms of Service and Privacy Policy.
        </p>
      </form>

      <div className={styles.footer}>
        Already have an account?{" "}
        <Link href="/login" className={styles.footerLink}>
          Sign in
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className={styles.page}>
      <Suspense fallback={<div>Loading...</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
