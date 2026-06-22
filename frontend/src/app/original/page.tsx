"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import styles from "./page.module.css";

const PLANS = [
  {
    id: "starter",
    name: "Starter",
    price: "₹2,999",
    tagline: "Solo broker or small agency, just getting started",
    cta: "Start Free Trial",
    popular: false,
    features: [
      "1 user (agent login)",
      "Up to 100 leads / month",
      "Lead capture form (website embed)",
      "Basic pipeline management",
      "Manual follow-up reminders",
      "Email Value Drop automation",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    price: "₹7,999",
    tagline: "Growing agency with a team and active clients",
    cta: "Start Free Trial",
    popular: true,
    features: [
      "Up to 5 users",
      "Up to 500 leads / month",
      "Everything in Starter, plus:",
      "WhatsApp automation (Value Drop)",
      "Client portal for buyers",
      "Document vault",
      "Payment milestone tracking",
      "Meta Ads / Facebook integration",
      "Analytics dashboard",
      "Team assignment & follow-up tracking",
    ],
  },
  {
    id: "business",
    name: "Business",
    price: "₹18,999",
    tagline: "Builder, developer, or large brokerage",
    cta: "Get Started",
    popular: false,
    features: [
      "Unlimited users & leads",
      "Everything in Pro, plus:",
      "Multiple projects simultaneously",
      "Custom branding on client portal",
      "Priority support & account manager",
      "Custom lead source integrations",
      "RERA document management",
      "Razorpay in-portal payments",
      "Bulk lead import (Excel / CSV)",
      "Advanced analytics & source ROI",
    ],
  },
];

const TEAM_SIZE_OPTIONS = [
  { value: "", label: "Select your team size" },
  { value: "1-5", label: "1 – 5 members" },
  { value: "6-15", label: "6 – 15 members" },
  { value: "16-30", label: "16 – 30 members" },
  { value: "30+", label: "30+ members" },
];

const SOURCE_OPTIONS = [
  { value: "WEBSITE", label: "Website" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "FACEBOOK_ADS", label: "Facebook / Meta Ads" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "REFERRAL", label: "Referral" },
  { value: "OTHER", label: "Other" },
];

const FEATURES = [
  {
    num: "01",
    title: "Lead Management",
    desc: "Capture leads from all channels — website, social, WhatsApp — and track every follow-up automatically in one place.",
  },
  {
    num: "02",
    title: "Project Pipeline",
    desc: "Monitor inventory, vendor payment management and project status across all your active projects in real time.",
  },
  {
    num: "03",
    title: "Analytics & Reports",
    desc: "Instant insights on lead conversion, team performance, and project revenue to make faster, smarter decisions.",
  },
];

interface FormData {
  name: string;
  email: string;
  phone: string;
  company: string;
  role: "BUILDER" | "BROKER" | "AGENCY" | "OTHER";
  team_size: string;
  lead_source: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  general?: string;
}

type FormState = "idle" | "loading" | "success" | "error";

export default function OriginalLandingPage() {
  const [formData, setFormData] = useState<FormData>({
    name: "",
    email: "",
    phone: "",
    company: "",
    role: "BUILDER",
    team_size: "",
    lead_source: "WEBSITE",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [formState, setFormState] = useState<FormState>("idle");
  const [leadName, setLeadName] = useState("");
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const source = params.get("source")?.toUpperCase();
    if (source && SOURCE_OPTIONS.find((o) => o.value === source)) {
      setFormData((prev) => ({ ...prev, lead_source: source }));
    }
  }, []);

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
    if (!formData.email.trim()) newErrors.email = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      newErrors.email = "Please enter a valid email address";
    if (!formData.company.trim()) newErrors.company = "Company name is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setFormState("loading");

    const mappedLeadSource = (() => {
      switch (formData.lead_source) {
        case "FACEBOOK_ADS":
        case "INSTAGRAM":
          return "ADS";
        case "REFERRAL":
          return "CHANNEL_PARTNER";
        case "WHATSAPP":
          return "WARM_LEADS";
        case "WEBSITE":
        case "OTHER":
        default:
          return "OTHER";
      }
    })();

    const notesContent = `Company: ${formData.company} | Role: ${formData.role} | Team Size: ${formData.team_size || "N/A"}`;

    try {
      const response = await fetch("http://localhost:8000/api/leads/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          lead_source: mappedLeadSource,
          project_type: "COMMERCIAL",
          budget: "ABOVE_5CR",
          property_category: "OTHER",
          notes: notesContent,
        }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setLeadName(formData.name.split(" ")[0]);
        setFormState("success");
      } else {
        let errMsg = data.message;
        if (data.errors) {
          errMsg = Object.entries(data.errors)
            .map(([field, errs]) => `${field}: ${(errs as string[]).join(", ")}`)
            .join(" | ");
        }
        setErrors({ general: errMsg || "Something went wrong. Please try again." });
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
            Uno <span>Circle</span>
          </div>
          <div className={styles.navLinks}>
            <Link href="/" className={styles.loginLink} style={{ borderColor: 'rgba(197, 160, 89, 0.4)', color: '#c5a059', marginRight: '8px' }}>
              ✦ Luxury Collection
            </Link>
            <Link href="/login" className={styles.loginLink}>
              Sign In
            </Link>
            <Link href="/register" className={styles.signupLink}>
              Sign Up
            </Link>
          </div>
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
            <span className="label-caps">Real Estate CRM</span>
            <div className={styles.divider} />
            <h1 className={styles.heroTitle}>
              The CRM Built for{" "}
              <em className={styles.heroTitleItalic}>Real Estate Builders</em>
            </h1>
            <p className={styles.heroSubtitle}>
              Manage every lead, project, and client — from first inquiry to
              final handover. Purpose-built for Indian real estate.
            </p>
            <div className={styles.heroStats}>
              <div className={styles.heroStat}>
                <span className={styles.heroStatNum}>250+</span>
                <span className={styles.heroStatLabel}>Clients</span>
              </div>
              <div className={styles.heroStatDivider} />
              <div className={styles.heroStat}>
                <span className={styles.heroStatNum}>10 Lacs+</span>
                <span className={styles.heroStatLabel}>Leads Managed</span>
              </div>
              <div className={styles.heroStatDivider} />
              <div className={styles.heroStat}>
                <span className={styles.heroStatNum}>5+</span>
                <span className={styles.heroStatLabel}>Years of Experience</span>
              </div>
            </div>
            <div className={styles.heroBtns}>
              <a href="#enquiry-form" className={`btn btn-gold ${styles.heroCta}`}>
                Book a Free Demo →
              </a>
              <Link href="/pricing" className={styles.heroPricingBtn}>
                View Pricing
              </Link>
            </div>
          </div>
        </div>

        <div className={styles.scrollIndicator}>
          <div className={styles.scrollLine} />
          <span className={styles.scrollText}>Explore</span>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section className={styles.featuresSection}>
        <div className={styles.featuresInner}>
          <div className={styles.featuresSectionHeader}>
            <span className="label-caps" style={{ color: "var(--color-accent)" }}>
              What You Get
            </span>
            <h2 className={styles.featuresSectionTitle}>
              Everything a builder needs,
              <br />
              <em className={styles.featuresSectionItalic}>nothing they don&apos;t</em>
            </h2>
          </div>
          <div className={styles.featuresGrid}>
            {FEATURES.map((f) => (
              <div key={f.num} className={styles.featureCard}>
                <span className={styles.featureCardNum}>{f.num}</span>
                <h3 className={styles.featureCardTitle}>{f.title}</h3>
                <p className={styles.featureCardDesc}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing Section ── */}
      <section className={styles.pricingSection} id="pricing">
        <div className={styles.pricingInner}>
          <div className={styles.pricingSectionHeader}>
            <span className="label-caps">Pricing</span>
            <h2 className={styles.pricingSectionTitle}>Simple, transparent pricing</h2>
            <p className={styles.pricingSectionSub}>
              14-day free trial on all plans. No credit card required.
            </p>
          </div>
          <div className={styles.pricingGrid}>
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`${styles.planCard} ${plan.popular ? styles.planCardFeatured : ""}`}
              >
                {plan.popular && (
                  <span className={styles.planBadge}>Most Popular</span>
                )}
                <div className={styles.planHeader}>
                  <h3 className={styles.planName}>{plan.name}</h3>
                  <p className={styles.planTagline}>{plan.tagline}</p>
                </div>
                <div className={styles.planPrice}>
                  <span className={styles.planPriceNum}>{plan.price}</span>
                  <span className={styles.planPricePer}>/month</span>
                </div>
                <div className={styles.planDivider} />
                <ul className={styles.planFeatures}>
                  {plan.features.map((f, i) => (
                    <li key={i} className={styles.planFeatureItem}>
                      <span className={styles.planFeatureCheck}>✓</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/register?plan=${plan.id}`}
                  className={`${styles.planCta} ${plan.popular ? styles.planCtaFeatured : ""}`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
          <p className={styles.pricingNote}>
            All plans include a 14-day free trial. No credit card required to start.
          </p>
        </div>
      </section>

      {/* ── Form Section ── */}
      <section className={styles.formSection} id="enquiry-form">
        <div className={styles.formContainer}>
          {/* Left: info */}
          <div className={styles.formInfo}>
            <span className="label-caps">Request a Free Demo</span>
            <h2 className={styles.formInfoTitle}>
              See Uno Circle <br />
              <span className="gradient-gold">in action —</span>
              <br />built for you
            </h2>
            <p className={styles.formInfoDesc}>
              Get a personalised 30-minute walkthrough of Uno Circle, tailored
              to your{" "}
              <strong className="text-gold">business size and project type</strong>.
              Our team will show you exactly how it fits your workflow.
            </p>

            <div className={styles.formFeatures}>
              {[
                { icon: "✦", text: "Free 30-minute personalised demo" },
                { icon: "✦", text: "Dedicated onboarding support included" },
                { icon: "✦", text: "Go live in under 48 hours" },
                { icon: "✦", text: "No contracts — cancel anytime" },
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
              <h3 className={styles.formCardTitle}>Book Your Free Demo</h3>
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
                    Email Address *
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className={`form-input ${errors.email ? "error" : ""}`}
                    placeholder="you@company.com"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                  />
                  {errors.email && (
                    <span className="form-error">⚠ {errors.email}</span>
                  )}
                </div>
              </div>

              {/* Company */}
              <div className="form-group">
                <label htmlFor="company" className="form-label">
                  Company / Firm Name *
                </label>
                <input
                  id="company"
                  name="company"
                  type="text"
                  className={`form-input ${errors.company ? "error" : ""}`}
                  placeholder="e.g. Sharma Builders & Developers"
                  value={formData.company}
                  onChange={handleChange}
                  autoComplete="organization"
                />
                {errors.company && (
                  <span className="form-error">⚠ {errors.company}</span>
                )}
              </div>

              {/* Role */}
              <div className="form-group">
                <label className="form-label">Your Role *</label>
                <div className={`radio-group ${styles.radioGroup4}`}>
                  {[
                    { value: "BUILDER", label: "Builder / Developer" },
                    { value: "BROKER", label: "Broker / Channel Partner" },
                    { value: "AGENCY", label: "Agency / Consultancy" },
                    { value: "OTHER", label: "Other" },
                  ].map((opt) => (
                    <div key={opt.value} className="radio-card">
                      <input
                        type="radio"
                        id={`role-${opt.value}`}
                        name="role"
                        value={opt.value}
                        checked={formData.role === opt.value}
                        onChange={handleChange}
                      />
                      <label
                        htmlFor={`role-${opt.value}`}
                        className={`radio-card-label ${styles.radioCardCustom}`}
                      >
                        <div className={styles.radioCardTitle}>{opt.label}</div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Team Size */}
              <div className="form-group">
                <label htmlFor="team_size" className="form-label">
                  Team Size
                </label>
                <div className="select-wrapper">
                  <select
                    id="team_size"
                    name="team_size"
                    className="form-select"
                    value={formData.team_size}
                    onChange={handleChange}
                  >
                    {TEAM_SIZE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} disabled={!opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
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

              {errors.general && (
                <div className={styles.errorAlert}>
                  <span>⚠</span> {errors.general}
                </div>
              )}

              <button
                type="submit"
                id="submit-lead-form"
                className={`btn btn-gold btn-full ${styles.submitBtn}`}
                disabled={formState === "loading"}
              >
                {formState === "loading" ? (
                  <>
                    <div className="spinner" />
                    Booking Your Demo...
                  </>
                ) : (
                  "Book My Free Demo →"
                )}
              </button>

              <p className={styles.formDisclaimer}>
                By submitting, you agree to be contacted by Uno Circle. We
                respect your privacy and never share your data.
              </p>
            </form>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className={styles.footer}>
        <p>© 2026 Uno Circle. All rights reserved. Real Estate CRM Software.</p>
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
          Demo Booked
        </span>
        <h2 className={styles.successTitle}>Thank you, {name}</h2>
        <p className={styles.successDesc}>
          Your demo request is confirmed. Our team will call you within{" "}
          <strong className="text-gold">24 hours</strong> to schedule your
          personalised walkthrough.
          <br />
          <br />
          We&apos;ll show you exactly how Uno Circle fits your{" "}
          <strong className="text-gold">team, projects, and workflow</strong>.
        </p>
        <div className={styles.successDivider} />
        <p className={styles.successFollow}>In the meantime, explore the platform:</p>
        <Link
          href="/login"
          className="btn btn-outline btn-sm"
          style={{ marginTop: "12px" }}
        >
          Go to Dashboard →
        </Link>
      </div>
    </div>
  );
}
