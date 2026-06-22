"use client";

import Link from "next/link";
import styles from "./page.module.css";

const PLANS = [
  {
    key: "starter",
    name: "Starter",
    price: "₹2,999",
    period: "/month",
    tagline: "Solo broker or small agency just starting out",
    features: [
      { label: "Leads", value: "Up to 200 leads" },
      { label: "Team members", value: "2 users" },
      { label: "Lead pipeline", value: true },
      { label: "Manual follow-up reminders", value: true },
      { label: "CSV import", value: true },
      { label: "Email Value Drop", value: true },
      { label: "WhatsApp automation", value: false },
      { label: "Meta Ads sync", value: false },
      { label: "Client portal", value: false },
      { label: "Analytics dashboard", value: false },
      { label: "Priority support", value: false },
    ],
  },
  {
    key: "pro",
    name: "Pro",
    price: "₹7,999",
    period: "/month",
    tagline: "Growing agency with a team and active clients",
    popular: true,
    features: [
      { label: "Leads", value: "Unlimited" },
      { label: "Team members", value: "Up to 10" },
      { label: "Lead pipeline", value: true },
      { label: "Manual follow-up reminders", value: true },
      { label: "CSV import", value: true },
      { label: "Email Value Drop", value: true },
      { label: "WhatsApp automation", value: true },
      { label: "Meta Ads sync", value: true },
      { label: "Client portal", value: true },
      { label: "Analytics dashboard", value: true },
      { label: "Priority support", value: false },
    ],
  },
  {
    key: "business",
    name: "Business",
    price: "₹18,999",
    period: "/month",
    tagline: "Large developer with multiple projects & teams",
    features: [
      { label: "Leads", value: "Unlimited" },
      { label: "Team members", value: "Unlimited" },
      { label: "Lead pipeline", value: true },
      { label: "Manual follow-up reminders", value: true },
      { label: "CSV import", value: true },
      { label: "Email Value Drop", value: true },
      { label: "WhatsApp automation", value: true },
      { label: "Meta Ads sync", value: true },
      { label: "Client portal", value: true },
      { label: "Analytics dashboard", value: true },
      { label: "Priority support", value: true },
    ],
  },
];

const FAQS = [
  {
    q: "Is there a free trial?",
    a: "Yes — every plan comes with a 14-day free trial. No credit card required to start.",
  },
  {
    q: "Can I change my plan later?",
    a: "Absolutely. You can upgrade or downgrade at any time from your account settings.",
  },
  {
    q: "How does billing work?",
    a: "Billing is monthly. You pay at the start of each billing cycle via Razorpay (UPI, cards, netbanking).",
  },
  {
    q: "Is my data safe?",
    a: "Yes. Your data is stored securely and never shared with third parties. We follow industry-standard encryption practices.",
  },
  {
    q: "Do you offer onboarding help?",
    a: "Every new client gets a free 30-minute onboarding call with our team to set up their CRM.",
  },
];

export default function PricingPage() {
  return (
    <div className={styles.page}>
      {/* Nav */}
      <nav className={styles.nav}>
        <Link href="/" className={styles.logo}>Uno <span>Suite</span></Link>
        <div className={styles.navLinks}>
          <Link href="/#features" className={styles.navLink}>Features</Link>
          <Link href="/contact" className={styles.navLink}>Contact</Link>
          <Link href="/login" className={styles.navLink}>Sign In</Link>
          <Link href="/register?plan=pro" className={styles.navCta}>Start Free Trial</Link>
        </div>
      </nav>

      {/* Hero */}
      <header className={styles.hero}>
        <p className={styles.heroLabel}>Simple, transparent pricing</p>
        <h1 className={styles.heroTitle}>Plans that grow with you</h1>
        <p className={styles.heroSub}>14-day free trial on all plans · No credit card required · Cancel anytime</p>
      </header>

      {/* Plans */}
      <section className={styles.plansSection}>
        <div className={styles.plansGrid}>
          {PLANS.map((plan) => (
            <div key={plan.key} className={`${styles.planCard} ${plan.popular ? styles.popular : ""}`}>
              {plan.popular && <div className={styles.popularBadge}>Most Popular</div>}
              <div className={styles.planName}>{plan.name}</div>
              <div className={styles.planPrice}>{plan.price}<span className={styles.planPeriod}>{plan.period}</span></div>
              <p className={styles.planTagline}>{plan.tagline}</p>
              <Link
                href={`/register?plan=${plan.key}`}
                className={`${styles.planCta} ${plan.popular ? styles.planCtaPrimary : ""}`}
              >
                Start Free Trial →
              </Link>
              <ul className={styles.featureList}>
                {plan.features.map((f) => (
                  <li key={f.label} className={styles.featureRow}>
                    <span className={styles.featureLabel}>{f.label}</span>
                    <span className={styles.featureVal}>
                      {typeof f.value === "boolean" ? (
                        f.value ? <span className={styles.tick}>✓</span> : <span className={styles.cross}>—</span>
                      ) : f.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className={styles.faqSection}>
        <h2 className={styles.faqTitle}>Frequently asked questions</h2>
        <div className={styles.faqGrid}>
          {FAQS.map((faq) => (
            <div key={faq.q} className={styles.faqCard}>
              <h3 className={styles.faqQ}>{faq.q}</h3>
              <p className={styles.faqA}>{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className={styles.ctaSection}>
        <h2 className={styles.ctaTitle}>Ready to close more deals?</h2>
        <p className={styles.ctaSub}>Join builders across India who manage their leads with Uno Circle.</p>
        <div className={styles.ctaBtns}>
          <Link href="/register?plan=pro" className={styles.ctaBtnPrimary}>Start Free Trial →</Link>
          <Link href="/contact" className={styles.ctaBtnOutline}>Talk to Sales</Link>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <span>© 2026 Uno Circle · <Link href="/contact" className={styles.footerLink}>Contact</Link></span>
      </footer>
    </div>
  );
}
