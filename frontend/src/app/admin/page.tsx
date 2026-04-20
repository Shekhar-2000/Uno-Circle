"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  isAuthenticated,
  fetchWithAuth,
  apiGet,
  apiPost,
  apiPatch,
  logout,
  API_BASE,
} from "@/lib/api";
import styles from "./page.module.css";

// Removed hardcoded API_BASE. Using relative paths with api.ts utility.

interface Lead {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  budget: string;
  budget_display: string;
  project_type: string;
  project_type_display: string;
  property_category: string;
  property_category_display: string;
  lead_source: string;
  lead_source_display: string;
  status: string;
  status_display: string;
  value_drop_sent: boolean;
  value_drop_sent_at: string | null;
  value_drop_channel: string;
  value_drop_channel_display: string;
  assigned_to: number | null;
  assigned_to_name: string | null;
  followup_count: number;
  notes: string;
  created_at: string;
}

interface TeamMember {
  id: number;
  name: string;
  username: string;
  role: string;
  role_display: string;
  phone: string;
  is_active: boolean;
}

interface FollowUp {
  id: number;
  lead: string;
  scheduled_date: string;
  note: string;
  completed: boolean;
  completed_at: string | null;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string;
}

interface Stats {
  total_leads: number;
  new_today: number;
  value_drops_sent: number;
  by_status: Record<string, number>;
  by_source: Record<string, number>;
  overdue_followups: number;
  upcoming_today: number;
}

interface ProjectPhase {
  id: number;
  phase_name: string;
  order: number;
  status: string;
  status_display: string;
  notes: string;
}

interface ProjectDoc {
  id: string;
  title: string;
  category_display: string;
  file_url: string;
  is_visible_to_client: boolean;
  uploaded_at: string;
}

interface ProjectMilestone {
  id: number;
  title: string;
  amount: number;
  due_date: string;
  status: string;
  status_display: string;
}

interface Project {
  id: string;
  project_name: string;
  lead_name: string;
  current_phase_display: string;
  status_display: string;
  total_value: number;
  total_paid: number;
  start_date: string;
  phases: ProjectPhase[];
  milestones: ProjectMilestone[];
  invitation_token?: string | null;
  invitation_used?: boolean;
}

const STATUS_OPTIONS = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "PROPOSAL_SENT",
  "CONTRACT_SIGNED",
  "DEPOSIT_RECEIVED",
  "WON",
  "LOST",
];
const STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  PROPOSAL_SENT: "Proposal Sent",
  CONTRACT_SIGNED: "Contract Signed",
  DEPOSIT_RECEIVED: "Deposit Received",
  WON: "Won",
  LOST: "Lost",
};
const STATUS_CLASSES: Record<string, string> = {
  NEW: "badge badge-new",
  CONTACTED: "badge badge-contacted",
  QUALIFIED: "badge badge-qualified",
  PROPOSAL_SENT: "badge badge-proposal",
  CONTRACT_SIGNED: "badge badge-contract-signed",
  DEPOSIT_RECEIVED: "badge badge-deposit-received",
  WON: "badge badge-won",
  LOST: "badge badge-lost",
};

export default function AdminDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"leads" | "projects">("leads");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [filters, setFilters] = useState({
    status: "",
    lead_source: "",
    project_type: "",
    assigned_to: "",
    search: "",
  });
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  
  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet("/api/projects/");
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Auth check
  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
    }
  }, [router]);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params.set(k, v);
      });

      const [leadsRes, statsRes, teamRes] = await Promise.all([
        fetchWithAuth(`${API_BASE}/api/leads/list/?${params}`),
        fetchWithAuth(`${API_BASE}/api/leads/stats/`),
        fetchWithAuth(`${API_BASE}/api/leads/team/`),
      ]);

      if (!leadsRes.ok) throw new Error("Failed to load leads.");
      const leadsData = await leadsRes.json();
      const statsData = statsRes.ok ? await statsRes.json() : null;
      const teamData = teamRes.ok ? await teamRes.json() : { team: [] };

      setLeads(leadsData.leads || []);
      setStats(statsData);
      setTeam(teamData.team || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (isAuthenticated()) {
      if (activeTab === "leads") {
        fetchLeads();
      } else {
        fetchProjects();
      }
    }
  }, [fetchLeads, fetchProjects, activeTab]);

  const updateLeadStatus = async (leadId: string, newStatus: string) => {
    setActionLoading(leadId);
    try {
      const res = await apiPatch(`/api/leads/${leadId}/`, {
        status: newStatus,
      });
      if (res.ok) {
        const updated = await res.json();
        setLeads((prev) =>
          prev.map((l) => (l.id === leadId ? updated : l))
        );
        if (selectedLead?.id === leadId) setSelectedLead(updated);
      }
    } finally {
      setActionLoading(null);
    }
  };

  const updateLeadAssignee = async (
    leadId: string,
    assigneeId: string
  ) => {
    setActionLoading(`assign-${leadId}`);
    try {
      const res = await apiPatch(`/api/leads/${leadId}/`, {
        assigned_to: assigneeId || null,
      });
      if (res.ok) {
        const updated = await res.json();
        setLeads((prev) =>
          prev.map((l) => (l.id === leadId ? updated : l))
        );
        if (selectedLead?.id === leadId) setSelectedLead(updated);
      }
    } finally {
      setActionLoading(null);
    }
  };

  const sendValueDrop = async (leadId: string) => {
    setActionLoading(`vd-${leadId}`);
    try {
      const res = await apiPost(`/api/leads/${leadId}/send-value-drop/`);
      const data = await res.json();
      if (data.success) {
        fetchLeads();
        alert("✓ Value Drop sent successfully!");
      } else {
        alert(`⚠ ${data.message}`);
      }
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className={styles.dashboard}>
      {/* ── Navigation ── */}
      <nav className="nav">
        <div className="nav-inner">
          <a href="/" className="nav-logo">
            Uno <span>Suite</span>
          </a>
          <div className={styles.navRight}>
            <a href="/analytics" className="btn btn-outline btn-sm">
              Analytics
            </a>
            <a
              href="http://localhost:8000/admin"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sm"
            >
              Django Admin ↗
            </a>
            <button
              className="btn btn-outline btn-sm"
              onClick={logout}
              id="logout-btn"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className={styles.dashboardInner}>
        {/* ── Header ── */}
        <div className={styles.dashHeader}>
          <div>
            <span className="label-caps">CRM Dashboard</span>
            <div className={styles.tabHeader}>
              <h1 className={styles.dashTitle}>
                {activeTab === "leads" ? "Lead Management" : "Active Projects"}
              </h1>
              <div className={styles.tabs}>
                <button 
                  className={`${styles.tabBtn} ${activeTab === 'leads' ? styles.activeTab : ''}`}
                  onClick={() => setActiveTab('leads')}
                >
                  Leads
                </button>
                <button 
                  className={`${styles.tabBtn} ${activeTab === 'projects' ? styles.activeTab : ''}`}
                  onClick={() => setActiveTab('projects')}
                >
                  Projects
                </button>
              </div>
            </div>
          </div>
          <button
            className="btn btn-gold btn-sm"
            onClick={fetchLeads}
            id="refresh-leads-btn"
          >
            ↻ Refresh
          </button>
        </div>

        {/* ── Stats ── */}
        {stats && (
          <div className={styles.statsGrid}>
            <div className="stats-card">
              <div className="stats-value">{stats.total_leads}</div>
              <div className="stats-label">Total Leads</div>
            </div>
            <div className="stats-card">
              <div
                className="stats-value"
                style={{ color: "#3b82f6" }}
              >
                {stats.new_today}
              </div>
              <div className="stats-label">New Today</div>
            </div>
            <div className="stats-card">
              <div
                className="stats-value"
                style={{ color: "#10b981" }}
              >
                {stats.value_drops_sent}
              </div>
              <div className="stats-label">Value Drops Sent</div>
            </div>
            <div className="stats-card">
              <div
                className="stats-value"
                style={{ color: "#8b5cf6" }}
              >
                {stats.total_leads > 0
                  ? Math.round(
                      ((stats.by_status?.WON || 0) /
                        stats.total_leads) *
                        100
                    )
                  : 0}
                %
              </div>
              <div className="stats-label">Win Rate</div>
            </div>
            <div className="stats-card">
              <div
                className="stats-value"
                style={{
                  color:
                    stats.overdue_followups > 0 ? "#ef4444" : "#10b981",
                }}
              >
                {stats.overdue_followups}
              </div>
              <div className="stats-label">Overdue Follow-ups</div>
            </div>
            <div className="stats-card">
              <div
                className="stats-value"
                style={{ color: "#f59e0b" }}
              >
                {stats.upcoming_today}
              </div>
              <div className="stats-label">Follow-ups Today</div>
            </div>
          </div>
        )}

        {/* ── Tab Content ── */}
        {activeTab === "leads" ? (
          <>
            {/* ── Filters ── */}
            <div className={styles.filtersBar}>
              <input
                type="text"
                className={`form-input ${styles.searchInput}`}
                placeholder="🔍 Search by name, email, or phone..."
                value={filters.search}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, search: e.target.value }))
                }
                id="search-leads"
              />
          <div className="select-wrapper" style={{ minWidth: 150 }}>
            <select
              id="filter-status"
              className="form-select"
              value={filters.status}
              onChange={(e) =>
                setFilters((f) => ({ ...f, status: e.target.value }))
              }
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          <div className="select-wrapper" style={{ minWidth: 150 }}>
            <select
              id="filter-type"
              className="form-select"
              value={filters.project_type}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  project_type: e.target.value,
                }))
              }
            >
              <option value="">All Types</option>
              <option value="RESIDENTIAL">Residential</option>
              <option value="COMMERCIAL">Commercial</option>
            </select>
          </div>
          <div className="select-wrapper" style={{ minWidth: 150 }}>
            <select
              id="filter-source"
              className="form-select"
              value={filters.lead_source}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  lead_source: e.target.value,
                }))
              }
            >
              <option value="">All Sources</option>
              <option value="INSTAGRAM">Instagram</option>
              <option value="FACEBOOK_ADS">Facebook Ads</option>
              <option value="WEBSITE">Website</option>
              <option value="REFERRAL">Referral</option>
              <option value="WHATSAPP">WhatsApp</option>
            </select>
          </div>
          <div className="select-wrapper" style={{ minWidth: 160 }}>
            <select
              id="filter-assignee"
              className="form-select"
              value={filters.assigned_to}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  assigned_to: e.target.value,
                }))
              }
            >
              <option value="">All Assignees</option>
              <option value="unassigned">Unassigned</option>
              {team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ── Table ── */}
        {error ? (
          <div className={styles.errorState}>
            <p>⚠ {error}</p>
            <button
              className="btn btn-gold btn-sm"
              onClick={() => router.push("/login")}
            >
              Go to Login
            </button>
          </div>
        ) : loading ? (
          <div className={styles.loadingState}>
            <div
              className="spinner"
              style={{ width: 32, height: 32 }}
            />
            <p>Loading leads...</p>
          </div>
        ) : leads.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}>◈</span>
            <p className={styles.emptyText}>No leads found</p>
            <a href="/" className="btn btn-outline btn-sm">
              Go to Lead Form
            </a>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className="data-table" id="leads-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Type</th>
                  <th>Budget</th>
                  <th>Source</th>
                  <th>Assignee</th>
                  <th>Status</th>
                  <th>Value Drop</th>
                  <th>Follow-ups</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id} className={styles.tableRow}>
                    <td>
                      <button
                        className={styles.leadNameBtn}
                        onClick={() => setSelectedLead(lead)}
                      >
                        {lead.name}
                      </button>
                    </td>
                    <td>
                      <div className={styles.contactCell}>
                        {lead.phone && <span>{lead.phone}</span>}
                        {lead.email && (
                          <span className={styles.emailText}>
                            {lead.email}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          lead.project_type === "RESIDENTIAL"
                            ? "badge-new"
                            : "badge-qualified"
                        }`}
                      >
                        {lead.project_type_display}
                      </span>
                    </td>
                    <td>{lead.budget_display}</td>
                    <td>{lead.lead_source_display}</td>
                    <td>
                      <div
                        className="select-wrapper"
                        style={{ minWidth: 120 }}
                      >
                        <select
                          className={`form-select ${styles.assigneeSelect}`}
                          value={lead.assigned_to || ""}
                          onChange={(e) =>
                            updateLeadAssignee(
                              lead.id,
                              e.target.value
                            )
                          }
                          disabled={
                            actionLoading === `assign-${lead.id}`
                          }
                        >
                          <option value="">Unassigned</option>
                          {team.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td>
                      <div className="select-wrapper">
                        <select
                          className={`form-select ${styles.statusSelect}`}
                          value={lead.status}
                          onChange={(e) =>
                            updateLeadStatus(lead.id, e.target.value)
                          }
                          disabled={actionLoading === lead.id}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {STATUS_LABELS[s]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td>
                      {lead.value_drop_sent ? (
                        <span
                          className={styles.valueDropSent}
                          title={`Channel: ${lead.value_drop_channel_display || "Email"}`}
                        >
                          ✓{" "}
                          {lead.value_drop_channel_display || "Sent"}
                        </span>
                      ) : (
                        <span className={styles.valueDropPending}>
                          Pending
                        </span>
                      )}
                    </td>
                    <td>
                      {lead.followup_count > 0 ? (
                        <span className={styles.followupBadge}>
                          {lead.followup_count}
                        </span>
                      ) : (
                        <span className={styles.followupNone}>—</span>
                      )}
                    </td>
                    <td
                      style={{ whiteSpace: "nowrap", fontSize: 13 }}
                    >
                      {formatDate(lead.created_at)}
                    </td>
                    <td>
                      <div className={styles.actionBtns}>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => setSelectedLead(lead)}
                          title="View details"
                        >
                          View
                        </button>
                        {!lead.value_drop_sent && (
                          <button
                            className="btn btn-gold btn-sm"
                            onClick={() => sendValueDrop(lead.id)}
                            disabled={
                              actionLoading === `vd-${lead.id}`
                            }
                            title="Send Value Drop"
                          >
                            {actionLoading === `vd-${lead.id}`
                              ? "..."
                              : "📧"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            )}
          </>
        ) : (
          /* ── Projects View ── */
          <div className={styles.tableWrapper}>
            <table className="table">
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Client</th>
                  <th>Current Phase</th>
                  <th>Project Value</th>
                  <th>Paid</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id} className={styles.tableRow}>
                    <td>
                      <button
                        className={styles.leadNameBtn}
                        onClick={() => setSelectedProject(project)}
                      >
                        {project.project_name}
                      </button>
                    </td>
                    <td>{project.lead_name}</td>
                    <td>
                      <span className="badge badge-qualified">
                        {project.current_phase_display}
                      </span>
                    </td>
                    <td>₹{project.total_value.toLocaleString()}</td>
                    <td className={styles.totalPaid}>₹{project.total_paid.toLocaleString()}</td>
                    <td>
                      <span className="badge badge-won">
                        {project.status_display}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => setSelectedProject(project)}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
                {projects.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: 40, color: "#666" }}>
                      No active projects found. Convert a lead to start one!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Project Detail Drawer ── */}
      {selectedProject && (
        <ProjectDrawer
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
          onRefresh={() => {
            fetchProjects();
            setSelectedProject(null);
          }}
        />
      )}

      {/* ── Lead Detail Drawer ── */}
      {selectedLead && (
        <LeadDrawer
          lead={selectedLead}
          team={team}
          onClose={() => setSelectedLead(null)}
          onStatusChange={updateLeadStatus}
          onAssigneeChange={updateLeadAssignee}
          onSendValueDrop={sendValueDrop}
          onLeadUpdate={(updated) => {
            setLeads((prev) =>
              prev.map((l) => (l.id === updated.id ? updated : l))
            );
            setSelectedLead(updated);
          }}
          onRefresh={fetchLeads}
          actionLoading={actionLoading}
          formatDate={formatDate}
          formatDateTime={formatDateTime}
        />
      )}
    </div>
  );
}

// ─── Lead Detail Drawer ────────────────────────────────────────────────────────

interface DrawerProps {
  lead: Lead;
  team: TeamMember[];
  onClose: () => void;
  onStatusChange: (id: string, status: string) => void;
  onAssigneeChange: (id: string, assigneeId: string) => void;
  onSendValueDrop: (id: string) => void;
  onLeadUpdate: (lead: Lead) => void;
  onRefresh: () => void;
  actionLoading: string | null;
  formatDate: (d: string) => string;
  formatDateTime: (d: string) => string;
}

function LeadDrawer({
  lead,
  team,
  onClose,
  onStatusChange,
  onAssigneeChange,
  onSendValueDrop,
  onRefresh,
  actionLoading,
  formatDate,
  formatDateTime,
}: DrawerProps) {
  const [followups, setFollowups] = useState<FollowUp[]>([]);
  const [followupLoading, setFollowupLoading] = useState(false);
  const [showFollowupForm, setShowFollowupForm] = useState(false);
  const [newFollowup, setNewFollowup] = useState({
    scheduled_date: "",
    note: "",
  });
  const [followupSubmitting, setFollowupSubmitting] = useState(false);

  // Fetch follow-ups when drawer opens
  useEffect(() => {
    const loadFollowups = async () => {
      setFollowupLoading(true);
      try {
        const res = await fetchWithAuth(
          `http://localhost:8000/api/leads/${lead.id}/followups/`
        );
        if (res.ok) {
          const data = await res.json();
          setFollowups(data.followups || []);
        }
      } catch {
        // Silently fail
      } finally {
        setFollowupLoading(false);
      }
    };
    loadFollowups();
  }, [lead.id]);

  const handleCreateFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFollowup.scheduled_date) return;

    setFollowupSubmitting(true);
    try {
      const res = await apiPost(
        `/api/leads/${lead.id}/followups/`,
        newFollowup
      );
      if (res.ok) {
        const created = await res.json();
        setFollowups((prev) => [...prev, created]);
        setNewFollowup({ scheduled_date: "", note: "" });
        setShowFollowupForm(false);
        onRefresh(); // Refresh stats
      }
    } finally {
      setFollowupSubmitting(false);
    }
  };

  const handleCompleteFollowup = async (followupId: number) => {
    try {
      const res = await apiPatch(
        `/api/leads/followups/${followupId}/complete/`,
        {}
      );
      if (res.ok) {
        const updated = await res.json();
        setFollowups((prev) =>
          prev.map((f) => (f.id === followupId ? updated : f))
        );
        onRefresh(); // Refresh stats
      }
    } catch {
      // Silently fail
    }
  };

  return (
    <>
      <div className={styles.drawerOverlay} onClick={onClose} />
      <div className={styles.drawer}>
        <div className={styles.drawerHeader}>
          <div>
            <h3 className={styles.drawerName}>{lead.name}</h3>
            <span
              className={`badge ${STATUS_CLASSES[lead.status] || "badge-new"}`}
            >
              {STATUS_LABELS[lead.status] || lead.status}
            </span>
          </div>
          <button
            className={styles.drawerClose}
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className={styles.drawerBody}>
          {/* Contact */}
          <div className={styles.drawerSection}>
            <p className={styles.drawerSectionTitle}>Contact</p>
            <div className={styles.drawerField}>
              <span>Phone</span>
              <strong>{lead.phone}</strong>
            </div>
            <div className={styles.drawerField}>
              <span>Email</span>
              <strong>{lead.email || "—"}</strong>
            </div>
          </div>

          {/* Lead Details */}
          <div className={styles.drawerSection}>
            <p className={styles.drawerSectionTitle}>Lead Details</p>
            <div className={styles.drawerField}>
              <span>Project Type</span>
              <strong>{lead.project_type_display}</strong>
            </div>
            {lead.property_category && (
              <div className={styles.drawerField}>
                <span>Property</span>
                <strong>{lead.property_category_display}</strong>
              </div>
            )}
            <div className={styles.drawerField}>
              <span>Budget</span>
              <strong>{lead.budget_display}</strong>
            </div>
            <div className={styles.drawerField}>
              <span>Source</span>
              <strong>{lead.lead_source_display}</strong>
            </div>
            <div className={styles.drawerField}>
              <span>Received</span>
              <strong>{formatDate(lead.created_at)}</strong>
            </div>
          </div>

          {/* Assignment */}
          <div className={styles.drawerSection}>
            <p className={styles.drawerSectionTitle}>Assignment</p>
            <div className="select-wrapper">
              <select
                className="form-select"
                value={lead.assigned_to || ""}
                onChange={(e) =>
                  onAssigneeChange(lead.id, e.target.value)
                }
                disabled={!!actionLoading}
              >
                <option value="">Unassigned</option>
                {team.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role_display})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Status */}
          <div className={styles.drawerSection}>
            <p className={styles.drawerSectionTitle}>Update Status</p>
            <div className="select-wrapper">
              <select
                className="form-select"
                value={lead.status}
                onChange={(e) =>
                  onStatusChange(lead.id, e.target.value)
                }
                disabled={!!actionLoading}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Value Drop */}
          <div className={styles.drawerSection}>
            <p className={styles.drawerSectionTitle}>Value Drop</p>
            {lead.value_drop_sent ? (
              <div className={styles.valueDropInfo}>
                <span className={styles.valueDropSent}>
                  ✓ Sent via{" "}
                  {lead.value_drop_channel_display || "Email"}
                </span>
                {lead.value_drop_sent_at && (
                  <span className={styles.valueDropDate}>
                    {formatDate(lead.value_drop_sent_at)}
                  </span>
                )}
              </div>
            ) : (
              <button
                className="btn btn-gold btn-sm"
                onClick={() => onSendValueDrop(lead.id)}
                disabled={actionLoading === `vd-${lead.id}`}
              >
                {actionLoading === `vd-${lead.id}`
                  ? "Sending..."
                  : "📧 Send Welcome Email + PDF"}
              </button>
            )}
          </div>

          {/* Follow-ups */}
          <div className={styles.drawerSection}>
            <div className={styles.sectionHeader}>
              <p className={styles.drawerSectionTitle}>Follow-ups</p>
              <button
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setShowFollowupForm(!showFollowupForm)
                }
              >
                {showFollowupForm ? "Cancel" : "+ Schedule"}
              </button>
            </div>

            {/* New follow-up form */}
            {showFollowupForm && (
              <form
                className={styles.followupForm}
                onSubmit={handleCreateFollowup}
              >
                <input
                  type="datetime-local"
                  className={`form-input ${styles.followupDateInput}`}
                  value={newFollowup.scheduled_date}
                  onChange={(e) =>
                    setNewFollowup((f) => ({
                      ...f,
                      scheduled_date: e.target.value,
                    }))
                  }
                  required
                  id="followup-date-input"
                />
                <textarea
                  className={`form-input ${styles.followupNoteInput}`}
                  placeholder="Add a note..."
                  value={newFollowup.note}
                  onChange={(e) =>
                    setNewFollowup((f) => ({
                      ...f,
                      note: e.target.value,
                    }))
                  }
                  rows={2}
                  id="followup-note-input"
                />
                <button
                  type="submit"
                  className="btn btn-gold btn-sm"
                  disabled={
                    followupSubmitting || !newFollowup.scheduled_date
                  }
                  id="followup-submit-btn"
                >
                  {followupSubmitting
                    ? "Scheduling..."
                    : "Schedule Follow-up"}
                </button>
              </form>
            )}

            {/* Follow-up list */}
            {followupLoading ? (
              <div className={styles.followupLoading}>
                <div
                  className="spinner"
                  style={{ width: 16, height: 16 }}
                />
                <span>Loading...</span>
              </div>
            ) : followups.length === 0 ? (
              <p className={styles.followupEmpty}>
                No follow-ups scheduled
              </p>
            ) : (
              <div className={styles.followupList}>
                {followups.map((fu) => (
                  <div
                    key={fu.id}
                    className={`${styles.followupItem} ${
                      fu.completed
                        ? styles.followupCompleted
                        : new Date(fu.scheduled_date) < new Date()
                          ? styles.followupOverdue
                          : ""
                    }`}
                  >
                    <div className={styles.followupItemHeader}>
                      <span className={styles.followupDate}>
                        {fu.completed
                          ? "✓"
                          : new Date(fu.scheduled_date) < new Date()
                            ? "⚠"
                            : "○"}{" "}
                        {formatDateTime(fu.scheduled_date)}
                      </span>
                      {!fu.completed && (
                        <button
                          className={styles.followupCompleteBtn}
                          onClick={() =>
                            handleCompleteFollowup(fu.id)
                          }
                          title="Mark as completed"
                        >
                          ✓ Done
                        </button>
                      )}
                    </div>
                    {fu.note && (
                      <p className={styles.followupNote}>
                        {fu.note}
                      </p>
                    )}
                    {fu.created_by_name && (
                      <span className={styles.followupCreatedBy}>
                        by {fu.created_by_name}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Notes */}
          {lead.notes && (
            <div className={styles.drawerSection}>
              <p className={styles.drawerSectionTitle}>Notes</p>
              <p
                style={{
                  fontSize: 14,
                  color: "var(--color-text-secondary)",
                  lineHeight: 1.7,
                }}
              >
                {lead.notes}
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

// ─── Project Management Drawer ──────────────────────────────────────────────────

interface ProjectDrawerProps {
  project: Project;
  onClose: () => void;
  onRefresh: () => void;
}

function ProjectDrawer({ project, onClose, onRefresh }: ProjectDrawerProps) {
  const [docs, setDocs] = useState<ProjectDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const docRes = await apiGet(`/api/projects/${project.id}/documents/`);
        if (docRes.ok) {
          const d = await docRes.json();
          setDocs(d.documents || []);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [project.id]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", file.name);
    formData.append("category", "OTHER");
    formData.append("is_visible_to_client", "true");

    try {
      const access = localStorage.getItem("studiouno_access_token");
      const res = await fetch(`${API_BASE}/api/projects/${project.id}/documents/upload/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${access}`,
        },
        body: formData,
      });
      if (res.ok) {
        const newDoc = await res.json();
        setDocs((prev) => [...prev, newDoc]);
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div className={styles.drawerOverlay} onClick={onClose} />
      <div className={styles.drawer}>
        <div className={styles.drawerHeader}>
          <div>
            <h3 className={styles.drawerName}>{project.project_name}</h3>
            <span className="badge badge-won">{project.status_display}</span>
          </div>
          <button className={styles.drawerClose} onClick={onClose}>✕</button>
        </div>

        <div className={styles.drawerBody}>
          <div className={styles.drawerSection}>
            <p className={styles.drawerSectionTitle}>Project Info</p>
            <div className={styles.drawerField}>
              <span>Client</span>
              <strong>{project.lead_name}</strong>
            </div>
            <div className={styles.drawerField}>
              <span>Phase</span>
              <strong>{project.current_phase_display}</strong>
            </div>
            <div className={styles.drawerField}>
              <span>Status</span>
              <strong>{project.status_display}</strong>
            </div>
          </div>

          {!project.invitation_used && project.invitation_token && (
            <div className={styles.drawerSection}>
              <p className={styles.drawerSectionTitle}>Portal Activation</p>
              <div className={styles.invitationBox}>
                <p className={styles.invitationText}>
                  Client has not activated their portal account yet.
                </p>
                <div className={styles.invitationLinkGroup}>
                  <input
                    readOnly
                    value={`${typeof window !== "undefined" ? window.location.origin : ""}/signup?token=${project.invitation_token}`}
                    className={styles.invitationLinkInput}
                  />
                  <button
                    className="btn btn-sm btn-gold"
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/signup?token=${project.invitation_token}`);
                      alert("✓ Signup link copied to clipboard!");
                    }}
                  >
                    Copy
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className={styles.drawerSection}>
            <div className={styles.sectionHeader}>
              <p className={styles.drawerSectionTitle}>Document Vault</p>
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                {uploading ? "Uploading..." : "+ Upload"}
                <input type="file" hidden onChange={handleFileUpload} disabled={uploading} />
              </label>
            </div>
            
            <div className={styles.adminDocList}>
              {docs.map(doc => (
                <div key={doc.id} className={styles.adminDocItem}>
                  <div className={styles.docInfo}>
                    <p className={styles.docTitle}>{doc.title}</p>
                    <span className={styles.docMeta}>
                      {doc.is_visible_to_client ? "✅ Shared with Client" : "🔒 Internal Only"}
                    </span>
                  </div>
                  <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                    View
                  </a>
                </div>
              ))}
              {docs.length === 0 && !loading && (
                <p className={styles.emptyText}>No documents uploaded yet.</p>
              )}
            </div>
          </div>

          <div className={styles.drawerSection}>
            <p className={styles.drawerSectionTitle}>Financials</p>
            <div className={styles.financeGrid}>
              <div className={styles.financeCard}>
                <span>Contract Value</span>
                <strong>₹{project.total_value.toLocaleString()}</strong>
              </div>
              <div className={styles.financeCard}>
                <span>Amount Paid</span>
                <strong style={{ color: "var(--color-success)" }}>₹{project.total_paid.toLocaleString()}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
