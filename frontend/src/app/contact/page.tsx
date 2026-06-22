"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./page.module.css";

interface FormState {
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
}

export default function ContactPage() {
  const [form, setForm] = useState<FormState>({ name: "", email: "", phone: "", company: "", message: "" });
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const validate = () => {
    const e: Partial<FormState> = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Valid email required";
    if (!form.message.trim()) e.message = "Message is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (errors[name as keyof FormState]) setErrors((p) => ({ ...p, [name]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    setSent(true);
    setLoading(false);
  };

  return (
    <div className={styles.page}>
      {/* Nav */}
      <nav className={styles.nav}>
        <Link href="/" className={styles.logo}>Uno <span>Suite</span></Link>
        <div className={styles.navLinks}>
          <Link href="/pricing" className={styles.navLink}>Pricing</Link>
          <Link href="/login" className={styles.navLink}>Sign In</Link>
          <Link href="/register?plan=pro" className={styles.navCta}>Start Free Trial</Link>
        </div>
      </nav>

      <div className={styles.layout}>
        {/* Left — info */}
        <div className={styles.info}>
          <p className={styles.infoLabel}>Get in touch</p>
          <h1 className={styles.infoTitle}>We'd love to hear from you</h1>
          <p className={styles.infoSub}>
            Whether you have questions about pricing, features, or need help setting up your CRM —
            our team typically responds within a few hours.
          </p>

          <div className={styles.contactItems}>
            <div className={styles.contactItem}>
              <span className={styles.contactIcon}>✉</span>
              <div>
                <div className={styles.contactItemLabel}>Email</div>
                <a href="mailto:hello@unosuite.in" className={styles.contactItemValue}>hello@unosuite.in</a>
              </div>
            </div>
            <div className={styles.contactItem}>
              <span className={styles.contactIcon}>📱</span>
              <div>
                <div className={styles.contactItemLabel}>WhatsApp</div>
                <span className={styles.contactItemValue}>+91 98765 00000</span>
              </div>
            </div>
            <div className={styles.contactItem}>
              <span className={styles.contactIcon}>📍</span>
              <div>
                <div className={styles.contactItemLabel}>Location</div>
                <span className={styles.contactItemValue}>Indore, Madhya Pradesh</span>
              </div>
            </div>
          </div>

          <div className={styles.trialBox}>
            <p className={styles.trialBoxTitle}>Want to try before you talk?</p>
            <p className={styles.trialBoxSub}>Start your 14-day free trial right now — no credit card needed.</p>
            <Link href="/register?plan=pro" className={styles.trialBoxCta}>Start Free Trial →</Link>
          </div>
        </div>

        {/* Right — form */}
        <div className={styles.formWrapper}>
          {sent ? (
            <div className={styles.successCard}>
              <div className={styles.successIcon}>✓</div>
              <h2>Message sent!</h2>
              <p>Thanks for reaching out. We'll get back to you within a few hours.</p>
              <Link href="/" className={styles.homeLink}>← Back to home</Link>
            </div>
          ) : (
            <form className={styles.form} onSubmit={handleSubmit} noValidate>
              <h2 className={styles.formTitle}>Send us a message</h2>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label className={styles.label}>Full Name *</label>
                  <input name="name" type="text" className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
                    placeholder="Arjun Sharma" value={form.name} onChange={handleChange} />
                  {errors.name && <span className={styles.fieldError}>{errors.name}</span>}
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Company / Firm</label>
                  <input name="company" type="text" className={styles.input}
                    placeholder="Sharma Builders" value={form.company} onChange={handleChange} />
                </div>
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label className={styles.label}>Email *</label>
                  <input name="email" type="email" className={`${styles.input} ${errors.email ? styles.inputError : ""}`}
                    placeholder="you@company.com" value={form.email} onChange={handleChange} />
                  {errors.email && <span className={styles.fieldError}>{errors.email}</span>}
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Phone</label>
                  <input name="phone" type="tel" className={styles.input}
                    placeholder="+91 98765 43210" value={form.phone} onChange={handleChange} />
                </div>
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Message *</label>
                <textarea name="message" className={`${styles.textarea} ${errors.message ? styles.inputError : ""}`}
                  placeholder="Tell us what you need..." rows={5} value={form.message} onChange={handleChange} />
                {errors.message && <span className={styles.fieldError}>{errors.message}</span>}
              </div>

              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? "Sending…" : "Send Message →"}
              </button>
            </form>
          )}
        </div>
      </div>

      <footer className={styles.footer}>
        <span>© 2026 Uno Circle · <Link href="/pricing" className={styles.footerLink}>Pricing</Link></span>
      </footer>
    </div>
  );
}
