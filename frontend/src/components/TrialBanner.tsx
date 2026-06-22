"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiGet } from "@/lib/api";

interface OrgStatus {
  is_paid: boolean;
  is_active: boolean;
  trial_days_left: number;
  plan_label: string;
  paid_until: string | null;
}

export default function TrialBanner() {
  const router = useRouter();
  const [org, setOrg] = useState<OrgStatus | null>(null);

  useEffect(() => {
    apiGet("/api/auth/me/")
      .then((r) => r.json())
      .then((d) => setOrg(d.organization))
      .catch(() => null);
  }, []);

  if (!org) return null;
  if (org.is_paid) return null;

  const expired = !org.is_active;
  const daysLeft = org.trial_days_left;
  const urgent = daysLeft <= 3;

  return (
    <div
      style={{
        background: expired ? "rgba(239,68,68,0.12)" : urgent ? "rgba(245,158,11,0.12)" : "rgba(59,130,246,0.08)",
        borderBottom: expired
          ? "1px solid rgba(239,68,68,0.3)"
          : urgent
          ? "1px solid rgba(245,158,11,0.3)"
          : "1px solid rgba(59,130,246,0.2)",
        padding: "10px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        fontSize: 13,
        fontWeight: 500,
        gap: 12,
      }}
    >
      <span style={{ color: expired ? "#ef4444" : urgent ? "#d97706" : "#3b82f6" }}>
        {expired
          ? "Your free trial has expired."
          : daysLeft === 0
          ? "Your trial expires today!"
          : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left in your free trial.`}
      </span>
      <button
        onClick={() => router.push("/upgrade")}
        style={{
          background: expired ? "#ef4444" : urgent ? "#d97706" : "#3b82f6",
          color: "#fff",
          border: "none",
          borderRadius: 6,
          padding: "5px 14px",
          fontSize: 12,
          fontWeight: 600,
          cursor: "pointer",
          whiteSpace: "nowrap",
        }}
      >
        Upgrade Now →
      </button>
    </div>
  );
}
