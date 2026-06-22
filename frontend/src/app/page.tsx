"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import styles from "./page.module.css";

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

export default function LuxuryLandingPage() {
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

  const [isExpanded, setIsExpanded] = useState(false);

  const lenisRef = useRef<Lenis | null>(null);

  // Initialize smooth scroll (Lenis) and animations (GSAP)
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    // 1. Lenis Smooth Scroll
    const lenis = new Lenis({
      duration: 1.8,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    lenis.on("scroll", ScrollTrigger.update);

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }, []);

  useEffect(() => {
    // ── GSAP Scroll Trigger Animations ──

    // A. Chapter I: Hero Section Parallax Background
    gsap.fromTo(
      "#heroBg",
      { scale: 1.25, yPercent: 0 },
      {
        scale: 1.02,
        yPercent: 8,
        ease: "none",
        scrollTrigger: {
          trigger: "#hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      }
    );

    // B. Hero Content Entrances
    gsap.fromTo(
      "#heroSubtitle",
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 1.8, ease: "power3.out", delay: 0.3 }
    );
    gsap.fromTo(
      "#heroTitle",
      { opacity: 0, y: 55 },
      { opacity: 1, y: 0, duration: 2.2, ease: "power4.out", delay: 0.6 }
    );
    gsap.fromTo(
      "#heroFooter",
      { opacity: 0, y: 40 },
      { opacity: 1, y: 0, duration: 2, ease: "power3.out", delay: 1.1 }
    );

    // C. Chapter II: Sanctuary - Card Pinning & Fullscreen Expansion
    const pinTL = gsap.timeline({
      scrollTrigger: {
        trigger: "#expansionContainer",
        start: "top top",
        end: "+=120%",
        scrub: true,
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          if (self.progress > 0.9) {
            setIsExpanded(true);
          } else {
            setIsExpanded(false);
          }
        }
      },
    });

    pinTL
      .fromTo(
        "#expansionCard",
        { width: "60%", borderRadius: "8px" },
        { width: "100%", borderRadius: "0px", ease: "power1.inOut" }
      )
      .fromTo(
        "#expansionImg",
        { yPercent: -15, scale: 1.15 },
        { yPercent: 0, scale: 1.0, ease: "none" },
        0
      )
      .fromTo(
        "#expansionOverlay",
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, ease: "power2.out" },
        0.35
      );

    // D. Chapter III: Apex - Layered Parallax
    gsap.fromTo(
      "#apexImg",
      { yPercent: -18 },
      {
        yPercent: 12,
        ease: "none",
        scrollTrigger: {
          trigger: "#apexGrid",
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      }
    );

    gsap.fromTo(
      "#floatingCard",
      { y: 100 },
      {
        y: -100,
        ease: "none",
        scrollTrigger: {
          trigger: "#apexGrid",
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      }
    );

    // E. Details Section - Staggered Entrances
    gsap.fromTo(
      ".detailCardAnim",
      { opacity: 0, y: 70 },
      {
        opacity: 1,
        y: 0,
        duration: 1.4,
        stagger: 0.25,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#detailsGrid",
          start: "top 80%",
        },
      }
    );

    return () => {
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  const scrollTo = (id: string) => {
    const target = document.querySelector(id);
    if (target && lenisRef.current) {
      lenisRef.current.scrollTo(target);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const validateForm = (): boolean => {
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

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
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
          project_type: "RESIDENTIAL",
          budget: "ABOVE_5CR",
          property_category: "PENTHOUSE",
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

  if (formState === "success") {
    return <SuccessScreen name={leadName} />;
  }

  return (
    <div className={styles.container}>

      {/* ── Luxury Header/Nav with Dark Glassmorphism ── */}
      <header className={styles.header}>
        <a href="#" className={styles.logo} onClick={(e) => { e.preventDefault(); scrollTo("#hero"); }}>
          Uno <span>Circle</span>
        </a>
        <nav className={styles.nav}>
          <Link href="/original" className={styles.navLink}>
            Original Page
          </Link>
          <a href="#sanctuary" className={styles.navLink} onClick={(e) => { e.preventDefault(); scrollTo("#sanctuary"); }}>
            Pipeline
          </a>
          <a href="#apex" className={styles.navLink} onClick={(e) => { e.preventDefault(); scrollTo("#apex"); }}>
            Automation
          </a>
          <a href="#details" className={styles.navLink} onClick={(e) => { e.preventDefault(); scrollTo("#details"); }}>
            Features
          </a>
          <a href="#enquiry-form" className={styles.navLink} onClick={(e) => { e.preventDefault(); scrollTo("#enquiry-form"); }}>
            Book Demo
          </a>
        </nav>
        <div className={styles.authLinks}>
          <Link href="/login" className={styles.loginLink}>
            Sign In
          </Link>
          <Link href="/register" className={styles.signupLink}>
            Sign Up
          </Link>
        </div>
      </header>

      {/* ── CHAPTER I: HERO SECTION ── */}
      <section id="hero" className={`${styles.section} ${styles.hero}`}>
        <div className={styles.heroBgContainer}>
          <div id="heroBg" className={styles.heroBg} />
        </div>

        <div className={styles.heroContent}>
          <span id="heroSubtitle" className={styles.heroSubtitle}>
            Uno Circle — CRM Platform for Elite Builders
          </span>
          <h1 id="heroTitle" className={styles.heroTitle}>
            Elite pipelines. <br />
            Autonomous <em>growth.</em>
          </h1>

          <div id="heroFooter" className={styles.heroFooter}>
            <div className={styles.heroMetrics}>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Leads Managed</span>
                <span className={styles.metricValue}>10 Lacs+</span>
              </div>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Builder Clients</span>
                <span className={styles.metricValue}>250+ Elite</span>
              </div>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>Follow-Ups</span>
                <span className={styles.metricValue}>100% Auto</span>
              </div>
            </div>

            <div className={styles.scrollIndicator}>
              <div className={styles.scrollLine} />
              <span className={styles.scrollText}>Scroll to begin</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── CHAPTER II: THE SANCTUARY ── */}
      <section id="sanctuary" className={styles.sanctuary}>
        <div className={styles.sanctuaryHeader}>
          <span className={styles.chapterNumber}>Chapter I</span>
          <h2 className={styles.sanctuaryTitle}>
            Designed to blur the line <br />
            between lead capture and conversion.
          </h2>
        </div>

        {/* Scroll Pin & Expansion Container */}
        <div id="expansionContainer" className={styles.expansionContainer}>
          <div
            id="expansionCard"
            className={`${styles.expansionCard} ${isExpanded ? styles.expanded : ""}`}
          >
            <div id="expansionImg" className={styles.expansionImg} />
            <div id="expansionOverlay" className={styles.expansionOverlay}>
              <h3 className={styles.expansionOverlayTitle}>Intelligent Pipelines</h3>
              <p className={styles.expansionOverlayText}>
                A high-performance visual dashboard that expands fullscreen on scroll. 
                Consolidate digital inquiries, channel partners, and walk-ins into a unified, 
                glassmorphic kanban grid. Control every booking milestone, from initial 
                touchpoint to final registry, with absolute clarity.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── CHAPTER III: THE APEX (Layered Parallax) ── */}
      <section id="apex" className={`${styles.section} ${styles.apex}`}>
        <div id="apexGrid" className={styles.apexGrid}>
          
          {/* Visual with slow moving image parallax */}
          <div className={styles.apexVisualContainer}>
            <div id="apexImg" className={styles.apexImg} />
            
            {/* Layered Floating Card moving at a separate speed */}
            <div id="floatingCard" className={styles.floatingParallaxCard}>
              <span className={styles.floatingCardNum}>0.4s</span>
              <span className={styles.floatingCardText}>Instant Automated WhatsApp Engagement</span>
            </div>
          </div>

          {/* Typography Text Content */}
          <div className={styles.apexTextContent}>
            <span className={styles.apexSub}>Chapter II</span>
            <h2 className={styles.apexTitle}>Autonomous action. Zero lead leakage.</h2>
            <p className={styles.apexDesc}>
              Perched on top of an automated messaging spine, Uno Circle triggers instant premium content drops, 
              floorplans, and digital brochures the second a client inquires. Nurture high-intent prospects via 
              WhatsApp, email, and interactive SMS with ultra-targeted micro-interactions designed to convert.
            </p>
            <div>
              <button 
                onClick={() => scrollTo("#enquiry-form")} 
                className={`${styles.inquiryBtnLink} interactive`}
              >
                Book A Demo →
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* ── AMENITIES BENTO DETAILS GRID ── */}
      <section id="details" className={styles.detailsGridSection}>
        <div className={styles.detailsContainer}>
          
          <div className={styles.detailsHeader}>
            <h2 className={styles.detailsHeaderTitle}>
              Engineered for absolute scale and precision.
            </h2>
            <span className={styles.apexSub}>Uno Circle Capabilities</span>
          </div>

          <div id="detailsGrid" className={styles.detailsGrid}>
            
            <div className={`${styles.detailCard} detailCardAnim`}>
              <span className={styles.detailIcon}>01</span>
              <div>
                <h3 className={styles.detailTitle}>Smart Lead Allocation</h3>
                <p className={styles.detailText}>
                  Intelligently route premium leads to your top-performing relationship managers in real-time based on history, project expertise, and pipeline velocity.
                </p>
              </div>
            </div>

            <div className={`${styles.detailCard} detailCardAnim`}>
              <span className={styles.detailIcon}>02</span>
              <div>
                <h3 className={styles.detailTitle}>Invisible Orchestration</h3>
                <p className={styles.detailText}>
                  A completely robust automated CRM spine handles lead tagging, duplication check, WhatsApp updates, and email sequences without manual intervention.
                </p>
              </div>
            </div>

            <div className={`${styles.detailCard} detailCardAnim`}>
              <span className={styles.detailIcon}>03</span>
              <div>
                <h3 className={styles.detailTitle}>RERA-Ready Vault</h3>
                <p className={styles.detailText}>
                  A highly secured documents repository designed to manage builder agreements, project approvals, brochures, and inventory lists with immediate compliance.
                </p>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ── RE-ARCHITECTED ENQUIRY FORM SECTION (Two-Column Dark Gold Theme) ── */}
      <section className={styles.formSection} id="enquiry-form">
        <div className={styles.formContainer}>
          {/* Left: Info */}
          <div className={styles.formInfo}>
            <span className={styles.formLabelCaps}>Request a Free Demo</span>
            <h2 className={styles.formInfoTitle}>
              See Uno Circle <br />
              <span className={styles.gradientGold}>in action —</span>
              <br />built for you
            </h2>
            <p className={styles.formInfoDesc}>
              Get a personalised 30-minute walkthrough of Uno Circle, tailored
              to your{" "}
              <strong className={styles.textGold}>business size and project type</strong>.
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

          {/* Right: Form Card */}
          <div className={styles.formCard}>
            <div className={styles.formCardHeader}>
              <h3 className={styles.formCardTitle}>Book Your Free Demo</h3>
              <p className={styles.formCardSubtitle}>
                Your information is private and secure
              </p>
            </div>

            <form onSubmit={handleFormSubmit} className={styles.form} noValidate>
              {/* Name */}
              <div className={styles.formGroup}>
                <label htmlFor="name" className={styles.formLabel}>
                  Full Name *
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  className={`${styles.formInput} ${errors.name ? styles.error : ""}`}
                  placeholder="e.g. Arjun Sharma"
                  value={formData.name}
                  onChange={handleInputChange}
                  autoComplete="name"
                />
                {errors.name && (
                  <span className={styles.formError}>⚠ {errors.name}</span>
                )}
              </div>

              {/* Phone + Email */}
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label htmlFor="phone" className={styles.formLabel}>
                    Phone Number *
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    className={`${styles.formInput} ${errors.phone ? styles.error : ""}`}
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={handleInputChange}
                    autoComplete="tel"
                  />
                  {errors.phone && (
                    <span className={styles.formError}>⚠ {errors.phone}</span>
                  )}
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="email" className={styles.formLabel}>
                    Email Address *
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className={`${styles.formInput} ${errors.email ? styles.error : ""}`}
                    placeholder="you@company.com"
                    value={formData.email}
                    onChange={handleInputChange}
                    autoComplete="email"
                  />
                  {errors.email && (
                    <span className={styles.formError}>⚠ {errors.email}</span>
                  )}
                </div>
              </div>

              {/* Company */}
              <div className={styles.formGroup}>
                <label htmlFor="company" className={styles.formLabel}>
                  Company / Firm Name *
                </label>
                <input
                  id="company"
                  name="company"
                  type="text"
                  className={`${styles.formInput} ${errors.company ? styles.error : ""}`}
                  placeholder="e.g. Sharma Builders & Developers"
                  value={formData.company}
                  onChange={handleInputChange}
                  autoComplete="organization"
                />
                {errors.company && (
                  <span className={styles.formError}>⚠ {errors.company}</span>
                )}
              </div>

              {/* Role */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Your Role *</label>
                <div className={`${styles.radioGroup} ${styles.radioGroup4}`}>
                  {[
                    { value: "BUILDER", label: "Builder / Developer" },
                    { value: "BROKER", label: "Broker / Channel Partner" },
                    { value: "AGENCY", label: "Agency / Consultancy" },
                    { value: "OTHER", label: "Other" },
                  ].map((opt) => (
                    <div key={opt.value} className={styles.radioCard}>
                      <input
                        type="radio"
                        id={`role-${opt.value}`}
                        name="role"
                        value={opt.value}
                        checked={formData.role === opt.value}
                        onChange={handleInputChange}
                      />
                      <label
                        htmlFor={`role-${opt.value}`}
                        className={`${styles.radioCardLabel} ${styles.radioCardCustom}`}
                      >
                        <div className={styles.radioCardTitle}>{opt.label}</div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Team Size */}
              <div className={styles.formGroup}>
                <label htmlFor="team_size" className={styles.formLabel}>
                  Team Size
                </label>
                <div className={styles.selectWrapper}>
                  <select
                    id="team_size"
                    name="team_size"
                    className={styles.formSelect}
                    value={formData.team_size}
                    onChange={handleInputChange}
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
              <div className={styles.formGroup}>
                <label htmlFor="lead_source" className={styles.formLabel}>
                  How did you find us?
                </label>
                <div className={styles.selectWrapper}>
                  <select
                    id="lead_source"
                    name="lead_source"
                    className={styles.formSelect}
                    value={formData.lead_source}
                    onChange={handleInputChange}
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
                className={styles.submitBtn}
                disabled={formState === "loading"}
              >
                {formState === "loading" ? (
                  <>
                    <div className={styles.spinner} />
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

      {/* ── FOOTER ── */}
      <footer className={styles.footer}>
        <div className={styles.footerContainer}>
          <span className={styles.copyright}>
            © 2026 Uno Circle. All rights reserved. Real Estate CRM Software.
          </span>
          <div className={styles.footerNav}>
            <Link href="/original" className={styles.footerLink}>
              Original Page
            </Link>
            <a href="#" className={styles.footerLink} onClick={(e) => { e.preventDefault(); scrollTo("#hero"); }}>
              Back to Top
            </a>
          </div>
        </div>
      </footer>
    </div>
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
              stroke="#c9a84c"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span className={styles.formLabelCaps} style={{ marginBottom: "16px", display: "block" }}>
          Demo Booked
        </span>
        <h2 className={styles.successTitle}>Thank you, {name}</h2>
        <p className={styles.successDesc}>
          Your demo request is confirmed. Our team will call you within{" "}
          <strong className={styles.textGold}>24 hours</strong> to schedule your
          personalised walkthrough.
          <br />
          <br />
          We&apos;ll show you exactly how Uno Circle fits your{" "}
          <strong className={styles.textGold}>team, projects, and workflow</strong>.
        </p>
        <div className={styles.successDivider} />
        <p className={styles.successFollow}>In the meantime, explore the platform:</p>
        <Link
          href="/login"
          className={styles.successBtn}
          style={{ marginTop: "16px" }}
        >
          Go to Dashboard →
        </Link>
      </div>
    </div>
  );
}
