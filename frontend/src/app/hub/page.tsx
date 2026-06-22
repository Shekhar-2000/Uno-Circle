"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, isStaffUser, logout, isManager } from "@/lib/api";
import TrialBanner from "@/components/TrialBanner";
import styles from "./page.module.css";

export default function HubPage() {
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated() || !isStaffUser()) {
      router.replace("/login");
    }
  }, [router]);

  return (
    <div className={styles.page}>
      <TrialBanner />
      <header className={styles.header}>
        <div className={styles.logo}>Uno <span>Suite</span></div>
        <button className={styles.logoutBtn} onClick={() => { logout(); router.push("/login"); }}>
          Sign Out
        </button>
      </header>

      <main className={styles.main}>
        <div className={styles.greeting}>
          <p className={styles.greetingLabel}>Welcome back</p>
          <h1 className={styles.greetingTitle}>What would you like to do?</h1>
        </div>

        <div className={styles.cards}>
          <button className={styles.card} onClick={() => router.push("/dashboard")}>
            <div className={styles.cardIcon}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="14"/>
                <line x1="2" y1="20" x2="22" y2="20"/>
              </svg>
            </div>
            <div className={styles.cardBody}>
              <h2 className={styles.cardTitle}>CRM Dashboard</h2>
              <p className={styles.cardDesc}>View KPI metrics, lead trends, team performance and activity feed.</p>
            </div>
            <div className={styles.cardArrow}>→</div>
          </button>

          <button className={styles.card} onClick={() => router.push("/admin")}>
            <div className={styles.cardIcon}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            </div>
            <div className={styles.cardBody}>
              <h2 className={styles.cardTitle}>Lead Management</h2>
              <p className={styles.cardDesc}>Manage leads, track follow-ups, handle projects and team collaboration.</p>
            </div>
            <div className={styles.cardArrow}>→</div>
          </button>

          {isManager() && (
            <button className={styles.card} onClick={() => router.push("/analytics")}>
              <div className={styles.cardIcon}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="20" x2="18" y2="10"/>
                  <line x1="12" y1="20" x2="12" y2="4"/>
                  <line x1="6" y1="20" x2="6" y2="14"/>
                  <line x1="2" y1="20" x2="22" y2="20"/>
                </svg>
              </div>
              <div className={styles.cardBody}>
                <h2 className={styles.cardTitle}>Analytics</h2>
                <p className={styles.cardDesc}>Live charts on lead pipeline, sources, budgets, property interest and revenue.</p>
              </div>
              <div className={styles.cardArrow}>→</div>
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
