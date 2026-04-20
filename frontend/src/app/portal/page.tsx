"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiGet, isAuthenticated, isStaffUser, getUserName, logout } from "@/lib/api";
import styles from "./page.module.css";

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

export default function PortalDashboard() {
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          <div className={styles.logo}>
            Uno <span>Suite</span>
          </div>
          <div className={styles.userSection}>
            <span className={styles.welcomeInfo}>
              Welcome, <strong>{clientName}</strong>
            </span>
            <button onClick={logout} className={styles.logoutBtn}>Sign Out</button>
          </div>
        </div>
      </header>

      <div className={styles.content}>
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
