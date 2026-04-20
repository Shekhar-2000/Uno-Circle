"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import styles from "./page.module.css";

const PROPERTY_CATEGORY_OPTIONS = [
  { value: "", label: "What are you looking for?" },
  { value: "FLAT", label: "Flat / Apartment" },
  { value: "PLOT", label: "Plot / Land" },
  { value: "HOUSE", label: "Independent House" },
  { value: "VILLA", label: "Villa" },
  { value: "BUNGALOW", label: "Bungalow" },
  { value: "PENTHOUSE", label: "Penthouse" },
  { value: "OFFICE", label: "Commercial Office" },
  { value: "SHOP", label: "Shop / Showroom" },
  { value: "OTHER", label: "Other" },
];

const BUDGET_OPTIONS = [
  { value: "", label: "Select your budget range" },
  { value: "UNDER_50L", label: "Under ₹50 Lakhs" },
  { value: "50L_1CR", label: "₹50L – ₹1 Crore" },
  { value: "1CR_3CR", label: "₹1 Crore – ₹3 Crore" },
  { value: "3CR_5CR", label: "₹3 Crore – ₹5 Crore" },
  { value: "ABOVE_5CR", label: "Above ₹5 Crore" },
];

const SOURCE_OPTIONS = [
  { value: "WEBSITE", label: "Website" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "FACEBOOK_ADS", label: "Facebook / Meta Ads" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "REFERRAL", label: "Referral" },
  { value: "OTHER", label: "Other" },
];

interface FormData {
  name: string;
  email: string;
  phone: string;
  budget: string;
  project_type: "RESIDENTIAL" | "COMMERCIAL";
  property_category: string;
  lead_source: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  budget?: string;
  general?: string;
}

type FormState = "idle" | "loading" | "success" | "error";

export default function LeadCapturePage() {
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    phone: "",
    budget: "",
    project_type: "RESIDENTIAL",
    property_category: "",
    lead_source: "WEBSITE",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [formState, setFormState] = useState<FormState>("idle");
  const [leadName, setLeadName] = useState("");
  const heroRef = useRef<HTMLDivElement>(null);

  // Auto-detect lead source from URL params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const source = params.get("source")?.toUpperCase();
    if (source && SOURCE_OPTIONS.find((o) => o.value === source)) {
      setFormData((prev) => ({ ...prev, lead_source: source }));
    }
  }, []);

  // Parallax effect on hero background
  useEffect(() => {
    const handleScroll = () => {
      if (heroRef.current) {
        heroRef.current.style.transform = `translateY(${window.scrollY * 0.3}px)`;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!formData.name.trim()) newErrors.name = "Your name is required";
    if (!formData.phone.trim()) newErrors.phone = "Phone number is required";
    else if (!/^\+?[\d\s\-]{10,}$/.test(formData.phone.trim()))
      newErrors.phone = "Please enter a valid phone number";
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      newErrors.email = "Please enter a valid email address";
    if (!formData.budget) newErrors.budget = "Please select a budget range";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setFormState("loading");

    try {
      const response = await fetch("http://localhost:8000/api/leads/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setLeadName(formData.name.split(" ")[0]);
        setFormState("success");
      } else {
        setErrors({ general: data.message || "Something went wrong. Please try again." });
        setFormState("error");
      }
    } catch {
      setErrors({
        general: "Unable to connect. Please check your connection and try again.",
      });
      setFormState("error");
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  if (formState === "success") {
    return <SuccessScreen name={leadName} />;
  }

  return (
    <main className={styles.main}>
      {/* ── Navigation ── */}
      <nav className={styles.nav}>
        <div className={styles.navContent}>
          <div className={styles.navLogo}>
            Uno <span>Suite</span>
          </div>
          <Link href="/login" className={styles.loginLink}>
            Sign In
          </Link>
        </div>
      </nav>

      {/* ── Hero Section ── */}
      <section className={styles.hero}>
        <div className={styles.heroBgWrapper} ref={heroRef}>
          <div className={styles.heroBg} />
          <div className={styles.heroOverlay} />
        </div>

        <div className={styles.heroContent}>
          <div className={styles.heroInner}>
            <span className="label-caps">Uno Suite</span>
            <div className={styles.divider} />
            <h1 className={styles.heroTitle}>
              Where Vision Meets{" "}
              <em className={styles.heroTitleItalic}>Grandeur</em>
            </h1>
            <p className={styles.heroSubtitle}>
              Premium interior design and real estate solutions for those who
              demand the extraordinary.
            </p>
            <div className={styles.heroStats}>
              <div className={styles.heroStat}>
                <span className={styles.heroStatNum}>250+</span>
                <span className={styles.heroStatLabel}>Projects Delivered</span>
              </div>
              <div className={styles.heroStatDivider} />
              <div className={styles.heroStat}>
                <span className={styles.heroStatNum}>₹500Cr+</span>
                <span className={styles.heroStatLabel}>Portfolio Value</span>
              </div>
              <div className={styles.heroStatDivider} />
              <div className={styles.heroStat}>
                <span className={styles.heroStatNum}>12+</span>
                <span className={styles.heroStatLabel}>Years of Excellence</span>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className={styles.scrollIndicator}>
          <div className={styles.scrollLine} />
          <span className={styles.scrollText}>Explore</span>
        </div>
      </section>

      {/* ── Form Section ── */}
      <section className={styles.formSection} id="enquiry-form">
        <div className={styles.formContainer}>
          {/* Left: info */}
          <div className={styles.formInfo}>
            <span className="label-caps">Exclusive Offer</span>
            <h2 className={styles.formInfoTitle}>
              Request Your <br />
              <span className="gradient-gold">Elite Interior</span>
              <br /> Design Guide
            </h2>
            <p className={styles.formInfoDesc}>
              Fill in your details and instantly receive our curated{" "}
              <strong className="text-gold">2026 Interior Design Lookbook</strong> — 
              featuring our most prestigious projects, exclusively tailored for 
              your project type and vision.
            </p>

            <div className={styles.formFeatures}>
              {[
                { icon: "✦", text: "Exclusive 2026 lookbook — yours instantly" },
                { icon: "✦", text: "Dedicated design consultant assigned" },
                { icon: "✦", text: "No obligation, no spam" },
                { icon: "✦", text: "Response within 24 hours" },
              ].map((f, i) => (
                <div key={i} className={styles.formFeature}>
                  <span className={styles.formFeatureIcon}>{f.icon}</span>
                  <span>{f.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: form */}
          <div className={styles.formCard}>
            <div className={styles.formCardHeader}>
              <h3 className={styles.formCardTitle}>Elite Interior Form</h3>
              <p className={styles.formCardSubtitle}>
                Your information is private and secure
              </p>
            </div>

            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              {/* Name */}
              <div className="form-group">
                <label htmlFor="name" className="form-label">
                  Full Name *
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  className={`form-input ${errors.name ? "error" : ""}`}
                  placeholder="e.g. Arjun Sharma"
                  value={formData.name}
                  onChange={handleChange}
                  autoComplete="name"
                />
                {errors.name && (
                  <span className="form-error">⚠ {errors.name}</span>
                )}
              </div>

              {/* Phone + Email */}
              <div className={styles.formRow}>
                <div className="form-group">
                  <label htmlFor="phone" className="form-label">
                    Phone Number *
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    className={`form-input ${errors.phone ? "error" : ""}`}
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={handleChange}
                    autoComplete="tel"
                  />
                  {errors.phone && (
                    <span className="form-error">⚠ {errors.phone}</span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="email" className="form-label">
                    Email Address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className={`form-input ${errors.email ? "error" : ""}`}
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                  />
                  {errors.email && (
                    <span className="form-error">⚠ {errors.email}</span>
                  )}
                </div>
              </div>

              {/* Project Type */}
              <div className="form-group">
                <label className="form-label">Project Type *</label>
                <div className="radio-group">
                  {[
                    { value: "RESIDENTIAL", label: "🏠 Residential", sub: "Apartments, Villas, Bungalows" },
                    { value: "COMMERCIAL", label: "🏢 Commercial", sub: "Offices, Retail, Hospitality" },
                  ].map((opt) => (
                    <div key={opt.value} className="radio-card">
                      <input
                        type="radio"
                        id={`pt-${opt.value}`}
                        name="project_type"
                        value={opt.value}
                        checked={formData.project_type === opt.value}
                        onChange={handleChange}
                      />
                      <label
                        htmlFor={`pt-${opt.value}`}
                        className={`radio-card-label ${styles.radioCardCustom}`}
                      >
                        <div>
                          <div className={styles.radioCardTitle}>{opt.label}</div>
                          <div className={styles.radioCardSub}>{opt.sub}</div>
                        </div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Property Category */}
              <div className="form-group">
                <label htmlFor="property_category" className="form-label">
                  Property Type
                </label>
                <div className="select-wrapper">
                  <select
                    id="property_category"
                    name="property_category"
                    className="form-select"
                    value={formData.property_category}
                    onChange={handleChange}
                  >
                    {PROPERTY_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} disabled={!opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Budget */}
              <div className="form-group">
                <label htmlFor="budget" className="form-label">
                  Project Budget *
                </label>
                <div className="select-wrapper">
                  <select
                    id="budget"
                    name="budget"
                    className={`form-select ${errors.budget ? "error" : ""}`}
                    value={formData.budget}
                    onChange={handleChange}
                  >
                    {BUDGET_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} disabled={!opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                {errors.budget && (
                  <span className="form-error">⚠ {errors.budget}</span>
                )}
              </div>

              {/* Lead Source */}
              <div className="form-group">
                <label htmlFor="lead_source" className="form-label">
                  How did you find us?
                </label>
                <div className="select-wrapper">
                  <select
                    id="lead_source"
                    name="lead_source"
                    className="form-select"
                    value={formData.lead_source}
                    onChange={handleChange}
                  >
                    {SOURCE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* General error */}
              {errors.general && (
                <div className={styles.errorAlert}>
                  <span>⚠</span> {errors.general}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                id="submit-lead-form"
                className={`btn btn-gold btn-full ${styles.submitBtn}`}
                disabled={formState === "loading"}
              >
                {formState === "loading" ? (
                  <>
                    <div className="spinner" />
                    Sending Your Guide...
                  </>
                ) : (
                  "Get My Free Design Guide →"
                )}
              </button>

              <p className={styles.formDisclaimer}>
                By submitting, you agree to be contacted by Uno Suite. We
                respect your privacy and never share your data.
              </p>
            </form>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className={styles.footer}>
        <p>© 2026 Uno Suite. All rights reserved. Premium Real Estate & Interior Design.</p>
      </footer>
    </main>
  );
}

function SuccessScreen({ name }: { name: string }) {
  return (
    <div className={styles.successScreen}>
      <div className={styles.successCard}>
        <div className={styles.successIcon}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 13l4 4L19 7"
              stroke="#333333"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span className="label-caps" style={{ marginBottom: "16px" }}>
          Enquiry Received
        </span>
        <h2 className={styles.successTitle}>
          Thank you, {name}
        </h2>
        <p className={styles.successDesc}>
          We've received your enquiry and our team will be in touch within{" "}
          <strong className="text-gold">24 hours</strong>.
          <br /><br />
          Check your email — we've sent you our exclusive{" "}
          <strong className="text-gold">2026 Interior Design Lookbook</strong> as a welcome gift.
        </p>
        <div className={styles.successDivider} />
        <p className={styles.successFollow}>
          While you wait, explore our work:
        </p>
        <a href="/" className="btn btn-outline btn-sm" style={{ marginTop: "12px" }}>
          Back to Homepage
        </a>
      </div>
    </div>
  );
}
