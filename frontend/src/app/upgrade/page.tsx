"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiPost, getUserName } from "@/lib/api";
import styles from "./page.module.css";

const PLANS = [
  {
    key: "starter",
    name: "Starter",
    price: "₹2,999",
    period: "/month",
    leads: "Up to 200 leads",
    team: "2 team members",
    features: ["Lead pipeline", "Follow-up reminders", "CSV import", "Email support"],
  },
  {
    key: "pro",
    name: "Pro",
    price: "₹7,999",
    period: "/month",
    leads: "Unlimited leads",
    team: "Up to 10 members",
    features: ["Everything in Starter", "Meta Lead Ads sync", "Analytics dashboard", "Priority support"],
    popular: true,
  },
  {
    key: "business",
    name: "Business",
    price: "₹18,999",
    period: "/month",
    leads: "Unlimited leads",
    team: "Unlimited members",
    features: ["Everything in Pro", "White-label portal", "Dedicated account manager", "Custom integrations"],
  },
];

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open(): void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

export default function UpgradePage() {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleUpgrade = async (planKey: string) => {
    setLoading(planKey);
    setError("");

    try {
      const orderRes = await apiPost("/api/payments/create-order/", { plan: planKey });
      if (!orderRes.ok) {
        const d = await orderRes.json().catch(() => ({}));
        throw new Error(d.error || "Could not create payment order.");
      }
      const order = await orderRes.json();

      const loaded = await loadRazorpayScript();
      if (!loaded) throw new Error("Could not load payment gateway. Check your connection.");

      const userName = getUserName();

      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: "Uno Circle CRM",
        description: `${PLANS.find((p) => p.key === planKey)?.name} Plan — 1 Month`,
        order_id: order.order_id,
        prefill: { name: userName },
        theme: { color: "#111" },
        handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
          try {
            const verifyRes = await apiPost("/api/payments/verify/", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            if (!verifyRes.ok) {
              const d = await verifyRes.json().catch(() => ({}));
              setError(d.error || "Payment verification failed. Contact support.");
              return;
            }
            setSuccess(true);
            setTimeout(() => router.push("/hub"), 2500);
          } catch {
            setError("Payment verification failed. Contact support at hello@unosuite.in");
          }
        },
        modal: {
          ondismiss: () => setLoading(null),
        },
      });

      rzp.open();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setLoading(null);
    }
  };

  if (success) {
    return (
      <div className={styles.page}>
        <div className={styles.successCard}>
          <div className={styles.successIcon}>✓</div>
          <h2>Payment Successful!</h2>
          <p>Your plan is now active. Taking you to the dashboard…</p>
          <Link href="/hub" className={styles.dashBtn}>Go to Dashboard →</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/hub" className={styles.logo}>Uno <span>Suite</span></Link>
        <h1 className={styles.title}>Choose your plan</h1>
        <p className={styles.subtitle}>Upgrade anytime · Billed monthly · Cancel anytime</p>
      </header>

      {error && <div className={styles.errorAlert}>⚠ {error}</div>}

      <div className={styles.plans}>
        {PLANS.map((plan) => (
          <div
            key={plan.key}
            className={`${styles.planCard} ${plan.popular ? styles.popular : ""}`}
          >
            {plan.popular && <div className={styles.popularBadge}>Most Popular</div>}
            <div className={styles.planName}>{plan.name}</div>
            <div className={styles.planPrice}>
              {plan.price}<span className={styles.planPeriod}>{plan.period}</span>
            </div>
            <div className={styles.planMeta}>{plan.leads} · {plan.team}</div>
            <ul className={styles.featureList}>
              {plan.features.map((f) => (
                <li key={f}><span className={styles.check}>✓</span> {f}</li>
              ))}
            </ul>
            <button
              className={`${styles.upgradeBtn} ${plan.popular ? styles.upgradeBtnPrimary : ""}`}
              onClick={() => handleUpgrade(plan.key)}
              disabled={loading !== null}
            >
              {loading === plan.key ? "Opening checkout…" : `Get ${plan.name} →`}
            </button>
          </div>
        ))}
      </div>

      <p className={styles.footer}>
        Questions? Email us at{" "}
        <a href="mailto:hello@unosuite.in" className={styles.footerLink}>hello@unosuite.in</a>
      </p>
    </div>
  );
}
