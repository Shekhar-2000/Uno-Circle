"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { logout, isManager } from "@/lib/api";
import NotificationBell from "./NotificationBell";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  userName?: string;
  teamRole?: string;
}

export default function Sidebar({ userName = "User", teamRole = "SALES" }: SidebarProps) {
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "";

  useEffect(() => {
    setMounted(true);
  }, []);

  // Active-state matcher: works for plain paths and /admin?tab=xxx
  const isActive = (path: string, tab: string = "") => {
    if (tab) {
      return pathname === "/admin" && currentTab === tab;
    }
    if (path === "/admin") {
      return pathname === "/admin" && !currentTab;
    }
    return pathname === path;
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <div className={styles.sidebar}>
      {/* Logo */}
      <div className={styles.logo}>
        <span className={styles.logoText}>Uno Circle</span>
      </div>

      {/* Navigation */}
      <nav className={styles.nav}>
        <button
          className={`${styles.navItem} ${isActive("/dashboard") ? styles.active : ""}`}
          onClick={() => router.push("/dashboard")}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12h18M3 6h18M3 18h18"/>
          </svg>
          <span>Dashboard</span>
        </button>

        <button
          className={`${styles.navItem} ${isActive("/admin") ? styles.active : ""}`}
          onClick={() => router.push("/admin")}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/>
          </svg>
          <span>Leads</span>
        </button>

        <button
          className={`${styles.navItem} ${isActive("/admin", "projects") ? styles.active : ""}`}
          onClick={() => router.push("/admin?tab=projects")}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7"/>
            <rect x="14" y="3" width="7" height="7"/>
            <rect x="14" y="14" width="7" height="7"/>
            <rect x="3" y="14" width="7" height="7"/>
          </svg>
          <span>Projects</span>
        </button>

        <button
          className={`${styles.navItem} ${isActive("/inventory") ? styles.active : ""}`}
          onClick={() => router.push("/inventory")}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
            <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
            <line x1="12" y1="22.08" x2="12" y2="12"/>
          </svg>
          <span>Inventory</span>
        </button>

        {mounted && isManager() && (
          <button
            className={`${styles.navItem} ${isActive("/admin", "team") ? styles.active : ""}`}
            onClick={() => router.push("/admin?tab=team")}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            <span>Team</span>
          </button>
        )}

        {mounted && isManager() && (
          <button
            className={`${styles.navItem} ${isActive("/analytics") ? styles.active : ""}`}
            onClick={() => router.push("/analytics")}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="20" x2="18" y2="10"/>
              <line x1="12" y1="20" x2="12" y2="4"/>
              <line x1="6" y1="20" x2="6" y2="14"/>
              <line x1="2" y1="20" x2="22" y2="20"/>
            </svg>
            <span>Analytics</span>
          </button>
        )}

        <button
          className={`${styles.navItem} ${isActive("/admin", "roadmap") ? styles.active : ""}`}
          onClick={() => router.push("/admin?tab=roadmap")}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 6l9 6 9-6"/>
            <path d="M3 12l9 6 9-6"/>
            <path d="M3 18l9 6 9-6"/>
          </svg>
          <span>Phase 2 Roadmap</span>
        </button>

        <button
          className={`${styles.navItem} ${isActive("/notifications") ? styles.active : ""}`}
          onClick={() => router.push("/notifications")}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
          </svg>
          <span>Notifications</span>
        </button>
      </nav>

      {/* User Info */}
      <div className={styles.userSection}>
        <div className={styles.userInfo}>
          <div className={styles.userAvatar}>{mounted && userName ? userName.charAt(0).toUpperCase() : "U"}</div>
          <div className={styles.userDetails}>
            <div className={styles.userName}>{mounted ? userName : "User"}</div>
            <div className={styles.userRole}>{mounted ? teamRole : "SALES"}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <NotificationBell />
          <button className={styles.logoutBtn} onClick={handleLogout} title="Sign out">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
