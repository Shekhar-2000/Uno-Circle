"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { apiGet, isAuthenticated, isManager, logout, getUserName, getTeamRole } from "@/lib/api";
import Sidebar from "@/components/Sidebar";
import styles from "./page.module.css";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  AreaChart, Area,
} from "recharts";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Summary {
  total_leads: number;
  converted: number;
  closed: number;
  win_rate: number;
  active_projects: number;
  total_project_value: number;
  total_paid: number;
  total_pending: number;
}

interface AnalyticsData {
  summary: Summary;
  by_status: { status: string; count: number }[];
  by_source: { source: string; count: number }[];
  by_budget: { budget: string; count: number }[];
  by_property: { category: string; count: number }[];
  conversion_funnel: { stage: string; leads: number }[];
  revenue_by_phase: { phase: string; value: number }[];
  monthly_trend: { month: string; leads: number }[];
}

// ─── Colour palette ───────────────────────────────────────────────────────────

const PALETTE = ["#333333", "#666666", "#999999", "#bbbbbb", "#cccccc", "#444444", "#888888", "#aaaaaa", "#dddddd"];

const fmt = (n: number) =>
  n >= 10000000 ? `₹${(n / 10000000).toFixed(1)}Cr` :
  n >= 100000   ? `₹${(n / 100000).toFixed(1)}L` :
  `₹${n.toLocaleString("en-IN")}`;

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: {value: number; name: string}[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tooltip}>
      {label && <p className={styles.tooltipLabel}>{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className={styles.tooltipValue}>{p.name !== "leads" ? p.name + ": " : ""}{p.value}</p>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const router = useRouter();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [exporting, setExporting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      let url = "/api/leads/analytics/";
      const params = new URLSearchParams();
      if (fromDate) params.append("from", fromDate);
      if (toDate) params.append("to", toDate);
      if (params.toString()) url += "?" + params.toString();

      const res = await apiGet(url);
      if (res.ok) {
        setData(await res.json());
        setLastUpdated(new Date());
        setError(null);
      } else {
        setError(`Server error: ${res.status}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  const handleExportCSV = async (type: "leads" | "pipeline" | "team") => {
    setExporting(true);
    try {
      let url = `/api/leads/analytics/export/?type=${type}`;
      if (fromDate) url += `&from=${fromDate}`;
      if (toDate) url += `&to=${toDate}`;

      const res = await apiGet(url);
      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `analytics_${type}_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (e) {
      alert("Failed to export CSV: " + (e instanceof Error ? e.message : "Unknown error"));
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated() || !isManager()) { router.replace("/hub"); return; }
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [router, fetchData]);

  if (loading) return (
    <div className={styles.loadingScreen}>
      <div className={styles.loadingSpinner} />
      <p>Loading analytics…</p>
    </div>
  );

  if (error) return (
    <div className={styles.loadingScreen}>
      <p style={{ color: "var(--color-error)" }}>⚠ {error}</p>
      <button className={styles.refreshBtn} onClick={fetchData} style={{ marginTop: 12 }}>Retry</button>
    </div>
  );

  if (!data) return null;

  const { summary, by_status, by_source, by_budget, by_property, conversion_funnel, revenue_by_phase, monthly_trend } = data;
  const collectionRate = summary.total_project_value > 0
    ? Math.round((summary.total_paid / summary.total_project_value) * 100)
    : 0;

  return (
    <div className={styles.page}>
      <Sidebar userName={getUserName() || "Admin"} teamRole={getTeamRole() || "MANAGER"} />
      {/* ── Top bar (sits next to unified sidebar) ── */}
      <header className={styles.nav}>
        <div className={styles.navLeft}>
          <span className={styles.navTitle}>Analytics</span>
        </div>
        <div className={styles.navRight}>
          {lastUpdated && (
            <span className={styles.lastUpdated}>
              Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <button className={styles.refreshBtn} onClick={fetchData}>Refresh</button>
        </div>
      </header>

      <main className={styles.main}>

        {/* ── Filters & Export ── */}
        <section className={styles.filterSection}>
          <div className={styles.filterControls}>
            <div className={styles.filterGroup}>
              <label htmlFor="fromDate">From:</label>
              <input
                id="fromDate"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className={styles.dateInput}
              />
            </div>
            <div className={styles.filterGroup}>
              <label htmlFor="toDate">To:</label>
              <input
                id="toDate"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className={styles.dateInput}
              />
            </div>
            <button
              className={styles.filterBtn}
              onClick={fetchData}
              disabled={loading}
            >
              Apply Filter
            </button>
            {(fromDate || toDate) && (
              <button
                className={styles.filterBtnClear}
                onClick={() => { setFromDate(""); setToDate(""); }}
              >
                Clear
              </button>
            )}
          </div>
          <div className={styles.exportGroup}>
            <button className={styles.exportBtn} onClick={() => handleExportCSV("leads")} disabled={exporting}>📥 Export Leads</button>
            <button className={styles.exportBtn} onClick={() => handleExportCSV("pipeline")} disabled={exporting}>📥 Export Pipeline</button>
            <button className={styles.exportBtn} onClick={() => handleExportCSV("team")} disabled={exporting}>📥 Export Team</button>
          </div>
        </section>

        {/* ── Summary Cards ── */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Overview</h2>
          <div className={styles.statGrid}>
            <StatCard label="Total Leads" value={summary.total_leads} />
            <StatCard label="Converted" value={summary.converted} sub="deals won" />
            <StatCard label="Win Rate" value={`${summary.win_rate}%`} />
            <StatCard label="Active Projects" value={summary.active_projects} />
            <StatCard label="Total Pipeline Value" value={fmt(summary.total_project_value)} />
            <StatCard label="Collected" value={fmt(summary.total_paid)} sub={`${collectionRate}% of total`} />
            <StatCard label="Pending" value={fmt(summary.total_pending)} highlight />
          </div>
        </section>

        {/* ── Monthly Trend ── */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Lead Volume — Last 6 Months</h2>
          <div className={styles.chartCard}>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={monthly_trend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#333333" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#333333" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#f0f0f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#999" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#999" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="leads" name="Leads" stroke="#333333" strokeWidth={2} fill="url(#areaGrad)" dot={{ r: 4, fill: "#333", strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* ── Pipeline + Source ── */}
        <div className={styles.row2}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Lead Pipeline</h2>
            <div className={styles.chartCard}>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={by_status} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid stroke="#f0f0f0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#999" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis dataKey="status" type="category" tick={{ fontSize: 11, fill: "#555" }} axisLine={false} tickLine={false} width={100} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="count" name="Leads" radius={[0, 4, 4, 0]}>
                    {by_status.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Leads by Source</h2>
            <div className={styles.chartCard}>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={by_source} dataKey="count" nameKey="source" cx="50%" cy="45%" outerRadius={90} innerRadius={50}>
                    {by_source.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v} leads`]} />
                  <Legend iconType="circle" iconSize={8} formatter={(v) => <span style={{ fontSize: 11, color: "#666" }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* ── Property + Budget ── */}
        <div className={styles.row2}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Property Interest</h2>
            <div className={styles.chartCard}>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={by_property} margin={{ top: 10, right: 10, left: 0, bottom: 40 }}>
                  <CartesianGrid stroke="#f0f0f0" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 10, fill: "#999" }} axisLine={false} tickLine={false} angle={-35} textAnchor="end" interval={0} />
                  <YAxis tick={{ fontSize: 11, fill: "#999" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="count" name="Leads" radius={[4, 4, 0, 0]}>
                    {by_property.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Budget Distribution</h2>
            <div className={styles.chartCard}>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={by_budget} dataKey="count" nameKey="budget" cx="50%" cy="45%" outerRadius={90} innerRadius={50}>
                    {by_budget.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => [`${v} leads`]} />
                  <Legend iconType="circle" iconSize={8} formatter={(v) => <span style={{ fontSize: 11, color: "#666" }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* ── Conversion Funnel + Revenue by Phase ── */}
        <div className={styles.row2}>
          {conversion_funnel.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Conversion Funnel</h2>
              <div className={styles.chartCard}>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={conversion_funnel} layout="vertical" margin={{ left: 80, right: 20 }}>
                    <CartesianGrid stroke="#f0f0f0" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: "#999" }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <YAxis dataKey="stage" type="category" tick={{ fontSize: 11, fill: "#555" }} axisLine={false} tickLine={false} width={75} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="leads" name="Leads" radius={[0, 4, 4, 0]} fill="#c9a84c" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {revenue_by_phase.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Revenue by Project Phase</h2>
              <div className={styles.chartCard}>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={revenue_by_phase} margin={{ top: 10, right: 10, left: 0, bottom: 40 }}>
                    <CartesianGrid stroke="#f0f0f0" vertical={false} />
                    <XAxis dataKey="phase" tick={{ fontSize: 10, fill: "#999" }} axisLine={false} tickLine={false} angle={-35} textAnchor="end" interval={0} />
                    <YAxis tick={{ fontSize: 11, fill: "#999" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`} />
                    <Tooltip content={<ChartTooltip />} formatter={(v) => fmt(v as number)} />
                    <Bar dataKey="value" name="Revenue" radius={[4, 4, 0, 0]} fill="#333333" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </div>

      </main>
    </div>
  );
}

function StatCard({ label, value, sub, highlight }: { label: string; value: string | number; sub?: string; highlight?: boolean }) {
  return (
    <div className={`${styles.statCard} ${highlight ? styles.statCardHighlight : ""}`}>
      <p className={styles.statLabel}>{label}</p>
      <p className={styles.statValue}>{value}</p>
      {sub && <p className={styles.statSub}>{sub}</p>}
    </div>
  );
}
