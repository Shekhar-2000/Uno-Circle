"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiGet, isAuthenticated, isStaffUser, getUserName, logout } from "@/lib/api";
import styles from "./page.module.css";
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";

interface Project {
  id: string;
  project_name: string;
  project_type: string;
  current_phase_display: string;
  status_display: string;
  start_date: string;
  expected_completion: string;
  total_value: number;
  total_paid: number;
  total_pending: number;
  phases: Array<{
    phase_name: string;
    status: string;
    order: number;
  }>;
  assigned_team: {
    name: string;
    role: string;
    phone: string;
  } | null;
}

interface Document {
  id: string;
  title: string;
  category_display: string;
  file_url: string;
  uploaded_at: string;
}

interface Milestone {
  id: string;
  title: string;
  amount: number;
  due_date: string;
  status: string;
  status_display: string;
}

type Tab = "overview" | "analytics";

export default function PortalDashboard() {
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overview");

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    if (isStaffUser()) {
      router.replace("/admin");
      return;
    }

    const fetchData = async () => {
      try {
        const [projRes, docRes, payRes] = await Promise.all([
          apiGet("/api/projects/portal/dashboard/"),
          apiGet("/api/projects/portal/documents/"),
          apiGet("/api/projects/portal/payments/"),
        ]);

        if (projRes.ok && docRes.ok && payRes.ok) {
          const projData = await projRes.json();
          const docData = await docRes.json();
          const payData = await payRes.json();

          setProject(projData);
          setDocuments(docData.documents);
          setMilestones(payData.milestones);
        } else {
          setError("Unable to load your project data. Please try again later.");
        }
      } catch (err) {
        setError("Network error. Please check your connection.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [router]);

  if (loading) {
    return (
      <div className={styles.loading}>
        <div className="spinner" />
        <p>Entering Your Portal...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className={styles.error}>
        <h2>Something went wrong</h2>
        <p>{error || "No active project found."}</p>
        <button onClick={() => window.location.reload()} className="btn btn-primary">Retry</button>
      </div>
    );
  }

  const clientName = getUserName();

  return (
    <main className={styles.portal}>
      {/* ── Header ── */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.logo}>Uno <span>Suite</span></div>
          <nav className={styles.tabs}>
            <button
              className={`${styles.tab} ${tab === "overview" ? styles.tabActive : ""}`}
              onClick={() => setTab("overview")}
            >Overview</button>
            <button
              className={`${styles.tab} ${tab === "analytics" ? styles.tabActive : ""}`}
              onClick={() => setTab("analytics")}
            >Analytics</button>
          </nav>
          <div className={styles.userSection}>
            <span className={styles.welcomeInfo}>Welcome, <strong>{clientName}</strong></span>
            <button onClick={logout} className={styles.logoutBtn}>Sign Out</button>
          </div>
        </div>
      </header>

      {tab === "analytics" && <PortalAnalytics project={project} milestones={milestones} />}

      <div className={styles.content} style={{ display: tab === "overview" ? undefined : "none" }}>
        {/* ── Hero Info ── */}
        <section className={styles.portalHero}>
          <h1 className={styles.projectName}>{project.project_name}</h1>
          <div className={styles.projectMeta}>
            <span>{project.project_type}</span>
            <span className={styles.dot} />
            <span>Started {new Date(project.start_date).toLocaleDateString()}</span>
          </div>
        </section>

        {/* ── Visual Timeline ── */}
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Project Timeline</h2>
            <span className="badge badge-won">{project.current_phase_display}</span>
          </div>
          <div className={styles.timelineWrapper}>
            <div className={styles.timelineLine} />
            <div className={styles.timelinePhases}>
              {project.phases.sort((a,b) => a.order - b.order).map((phase) => (
                <div 
                  key={phase.phase_name} 
                  className={`${styles.phaseItem} ${phase.status === 'COMPLETED' ? styles.completed : phase.status === 'IN_PROGRESS' ? styles.active : ''}`}
                >
                  <div className={styles.phaseNode}>
                    {phase.status === 'COMPLETED' ? '✓' : phase.order}
                  </div>
                  <span className={styles.phaseName}>{phase.phase_name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className={styles.twoColumn}>
          {/* ── Document Vault ── */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Document Vault</h2>
            </div>
            <div className={styles.docList}>
              {documents.length > 0 ? (
                documents.map((doc) => (
                  <div key={doc.id} className={styles.docItem}>
                    <div className={styles.docInfo}>
                      <span className={styles.docCategory}>{doc.category_display}</span>
                      <h3 className={styles.docTitle}>{doc.title}</h3>
                      <span className={styles.docDate}>
                        {new Date(doc.uploaded_at).toLocaleDateString()}
                      </span>
                    </div>
                    <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className={styles.downloadLink}>
                      View Document
                    </a>
                  </div>
                ))
              ) : (
                <p className={styles.emptyText}>No documents shared yet.</p>
              )}
            </div>
          </section>

          {/* ── Payment Ledger ── */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Payment Ledger</h2>
            </div>
            
            <div className={styles.financeSummary}>
              <div className={styles.financeItem}>
                <span className={styles.financeLabel}>Total Value</span>
                <span className={styles.financeValue}>₹{project.total_value.toLocaleString()}</span>
              </div>
              <div className={styles.financeItem}>
                <span className={styles.financeLabel}>Paid to Date</span>
                <span className={`${styles.financeValue} ${styles.paid}`}>₹{project.total_paid.toLocaleString()}</span>
              </div>
            </div>

            <div className={styles.milestoneList}>
              {milestones.map((ms) => (
                <div key={ms.id} className={styles.milestoneItem}>
                  <div className={styles.milestoneMain}>
                    <span className={styles.milestoneTitle}>{ms.title}</span>
                    <span className={styles.milestoneAmount}>₹{ms.amount.toLocaleString()}</span>
                  </div>
                  <div className={styles.milestoneMeta}>
                     <span className={`${styles.msBadge} ${ms.status === 'PAID' ? styles.msPaid : styles.msPending}`}>
                       {ms.status_display}
                     </span>
                     {ms.due_date && <span className={styles.msDate}>Due {new Date(ms.due_date).toLocaleDateString()}</span>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* ── Team Section ── */}
        {project.assigned_team && (
          <section className={styles.teamCard}>
             <div className={styles.teamInfo}>
                <p className={styles.teamLabel}>Your Dedicated Team</p>
                <h3 className={styles.teamName}>{project.assigned_team.name}</h3>
                <p className={styles.teamRole}>{project.assigned_team.role}</p>
             </div>
             <a href={`tel:${project.assigned_team.phone}`} className={styles.contactBtn}>
                Contact Team
             </a>
          </section>
        )}
      </div>
    </main>
  );
}

// ─── Portal Analytics Component ───────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  PAID: "#10b981",
  PENDING: "#f59e0b",
  OVERDUE: "#ef4444",
};

const PHASE_COLORS: Record<string, string> = {
  COMPLETED: "#333333",
  IN_PROGRESS: "#666666",
  NOT_STARTED: "#e5e5e5",
};

function fmt(n: number) {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  return `₹${n.toLocaleString("en-IN")}`;
}

function PortalAnalytics({ project, milestones }: { project: Project; milestones: Milestone[] }) {
  const paid    = milestones.filter(m => m.status === "PAID").reduce((s, m) => s + m.amount, 0);
  const pending = milestones.filter(m => m.status === "PENDING").reduce((s, m) => s + m.amount, 0);
  const overdue = milestones.filter(m => m.status === "OVERDUE").reduce((s, m) => s + m.amount, 0);
  const total   = project.total_value || paid + pending + overdue;
  const collectionPct = total > 0 ? Math.round((paid / total) * 100) : 0;

  const completedPhases = project.phases.filter(p => p.status === "COMPLETED").length;
  const totalPhases     = project.phases.length;
  const phasePct        = totalPhases > 0 ? Math.round((completedPhases / totalPhases) * 100) : 0;

  const today     = new Date();
  const start     = new Date(project.start_date);
  const end       = new Date(project.expected_completion);
  const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000));
  const elapsed   = Math.round((today.getTime() - start.getTime()) / 86400000);
  const daysLeft  = Math.max(0, Math.round((end.getTime() - today.getTime()) / 86400000));
  const timePct   = Math.min(100, Math.max(0, Math.round((elapsed / totalDays) * 100)));

  const paymentPieData = [
    { name: "Paid",    value: paid,    color: STATUS_COLORS.PAID },
    { name: "Pending", value: pending, color: STATUS_COLORS.PENDING },
    ...(overdue > 0 ? [{ name: "Overdue", value: overdue, color: STATUS_COLORS.OVERDUE }] : []),
  ].filter(d => d.value > 0);

  const milestoneBarData = milestones.map(m => ({
    name:   m.title.length > 16 ? m.title.slice(0, 14) + "…" : m.title,
    amount: m.amount,
    status: m.status,
    color:  STATUS_COLORS[m.status] || "#999",
  }));

  return (
    <div className={styles.analyticsPage}>

      {/* ── Stat Cards ── */}
      <div className={styles.analyticsGrid}>
        <div className={styles.analyticsCard}>
          <p className={styles.analyticsLabel}>Payment Collected</p>
          <p className={styles.analyticsValue}>{collectionPct}%</p>
          <p className={styles.analyticsSub}>{fmt(paid)} of {fmt(total)}</p>
          <div className={styles.progressBar}>
            <div className={styles.progressFill} style={{ width: `${collectionPct}%`, background: "#10b981" }} />
          </div>
        </div>
        <div className={styles.analyticsCard}>
          <p className={styles.analyticsLabel}>Phase Completion</p>
          <p className={styles.analyticsValue}>{phasePct}%</p>
          <p className={styles.analyticsSub}>{completedPhases} of {totalPhases} phases done</p>
          <div className={styles.progressBar}>
            <div className={styles.progressFill} style={{ width: `${phasePct}%`, background: "#333" }} />
          </div>
        </div>
        <div className={styles.analyticsCard}>
          <p className={styles.analyticsLabel}>Timeline Progress</p>
          <p className={styles.analyticsValue}>{timePct}%</p>
          <p className={styles.analyticsSub}>{daysLeft} days remaining</p>
          <div className={styles.progressBar}>
            <div className={styles.progressFill} style={{ width: `${timePct}%`, background: "#3b82f6" }} />
          </div>
        </div>
        <div className={styles.analyticsCard}>
          <p className={styles.analyticsLabel}>Amount Pending</p>
          <p className={styles.analyticsValue} style={{ color: overdue > 0 ? "#ef4444" : "#f59e0b" }}>
            {fmt(pending + overdue)}
          </p>
          <p className={styles.analyticsSub}>{overdue > 0 ? `₹${overdue.toLocaleString()} overdue` : "No overdue payments"}</p>
        </div>
      </div>

      {/* ── Charts Row ── */}
      <div className={styles.analyticsRow}>

        {/* Payment Breakdown Donut */}
        <div className={styles.analyticsChartCard}>
          <p className={styles.chartTitle}>Payment Breakdown</p>
          {paymentPieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={paymentPieData} dataKey="value" nameKey="name" cx="50%" cy="45%" outerRadius={85} innerRadius={50}>
                  {paymentPieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Tooltip formatter={(v) => fmt(Number(v))} />
                <Legend iconType="circle" iconSize={8} formatter={(v) => <span style={{ fontSize: 11, color: "#666" }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className={styles.emptyChart}>No payment data yet.</p>
          )}
        </div>

        {/* Milestone Bar Chart */}
        <div className={styles.analyticsChartCard}>
          <p className={styles.chartTitle}>Milestone Schedule</p>
          {milestoneBarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={milestoneBarData} margin={{ top: 10, right: 10, left: 10, bottom: 40 }}>
                <CartesianGrid stroke="#f0f0f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#999" }} angle={-30} textAnchor="end" interval={0} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#999" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v/100000).toFixed(0)}L`} />
                <Tooltip formatter={(v) => fmt(Number(v))} />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                  {milestoneBarData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className={styles.emptyChart}>No milestones added yet.</p>
          )}
        </div>
      </div>

      {/* ── Phase Progress ── */}
      <div className={styles.analyticsChartCard} style={{ marginTop: 0 }}>
        <p className={styles.chartTitle}>Phase-by-Phase Progress</p>
        <div className={styles.phaseProgress}>
          {project.phases.sort((a, b) => a.order - b.order).map(phase => (
            <div key={phase.phase_name} className={styles.phaseRow}>
              <span className={styles.phaseLabelText}>{phase.phase_name}</span>
              <div className={styles.phaseBarTrack}>
                <div
                  className={styles.phaseBarFill}
                  style={{
                    width: phase.status === "COMPLETED" ? "100%" : phase.status === "IN_PROGRESS" ? "50%" : "0%",
                    background: PHASE_COLORS[phase.status] || "#e5e5e5",
                  }}
                />
              </div>
              <span className={styles.phaseStatus} style={{ color: PHASE_COLORS[phase.status] }}>
                {phase.status === "COMPLETED" ? "Done" : phase.status === "IN_PROGRESS" ? "In Progress" : "Pending"}
              </span>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
