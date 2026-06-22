"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  isAuthenticated,
  fetchWithAuth,
  apiGet,
  apiPost,
  apiPatch,
  logout,
  API_BASE,
  isManager,
  canAccessTeamTab,
  getTeamRole,
  getUserName,
} from "@/lib/api";
import Sidebar from "@/components/Sidebar";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";
import TeamPerformanceCharts from "@/components/TeamPerformanceCharts";
import MemberDetailCharts from "@/components/MemberDetailCharts";
import TaskCreationModal from "@/components/TaskCreationModal";
import Phase2Gantt from "@/components/Phase2Gantt";
import ProjectGantt from "@/components/ProjectGantt";
import BulkActionsModal from "@/components/BulkActionsModal";
import BookingFormModal from "@/components/BookingFormModal";
import RemarksThread from "@/components/RemarksThread";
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
  completion_percentage: number;
  is_delayed: boolean;
  planned_start: string | null;
  planned_end: string | null;
  actual_start: string | null;
  actual_end: string | null;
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
  paid_date?: string | null;
  payment_reference?: string;
  order: number;
}

interface Task {
  id: number;
  title: string;
  description: string;
  status: string;
  status_display: string;
  assigned_to_name: string | null;
  due_date: string | null;
  is_overdue: boolean;
  milestone_name: string;
}

interface DailyPhoto {
  id: number;
  image_url: string;
  caption: string;
  uploaded_at: string;
}

interface DailyUpdate {
  id: number;
  date: string;
  engineer_name: string | null;
  worker_count: number;
  work_done: string;
  issues: string;
  photos: DailyPhoto[];
  created_at: string;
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
  expected_completion: string | null;
  overall_completion: number;
  delayed_milestones: number;
  timeline_range: { start: string; end: string } | null;
  phases: ProjectPhase[];
  milestones: ProjectMilestone[];
  invitation_token?: string | null;
  invitation_used?: boolean;
}

interface HealthDimension {
  status: 'GREEN' | 'YELLOW' | 'RED';
  label: string;
  detail: string;
}

interface ProjectHealth {
  overall: 'GREEN' | 'YELLOW' | 'RED';
  score: number;
  dimensions: {
    timeline: HealthDimension;
    tasks: HealthDimension;
    budget: HealthDimension;
  };
  overall_completion: number;
  delayed_phases: number;
  overdue_tasks: number;
  blocked_tasks: number;
}

interface ProjectCosts {
  contract_value: number;
  total_paid: number;
  total_pending: number;
  total_overdue: number;
  payment_count: { paid: number; pending: number; overdue: number };
  percentage_paid: number;
  next_milestone: ProjectMilestone | null;
  milestones: ProjectMilestone[];
}

interface InspectionItem {
  id: number;
  project: string;
  phase: number | null;
  phase_name: string | null;
  title: string;
  category: string;
  category_display: string;
  status: 'PENDING' | 'PASS' | 'FAIL' | 'NA';
  status_display: string;
  checked_by: number | null;
  checked_by_name: string | null;
  checked_at: string | null;
  notes: string;
  photo: string | null;
  photo_url: string | null;
  order: number;
  created_at: string;
}

interface ChecklistSummary {
  total: number;
  checked: number;
  pass_count: number;
  pass_rate: number;
}

const STATUS_OPTIONS = [
  "COLD",
  "WARM",
  "INTENT",
  "CP",
  "SITE_VISITED",
  "CONVERTED",
  "CLOSED",
];
const STATUS_LABELS: Record<string, string> = {
  COLD: "Cold",
  WARM: "Warm",
  INTENT: "Intent",
  CP: "CP",
  SITE_VISITED: "Site Visited",
  CONVERTED: "Converted",
  CLOSED: "Closed",
};
const STATUS_CLASSES: Record<string, string> = {
  COLD: "badge badge-new",
  WARM: "badge badge-contacted",
  INTENT: "badge badge-qualified",
  CP: "badge badge-proposal",
  SITE_VISITED: "badge badge-contract-signed",
  CONVERTED: "badge badge-won",
  CLOSED: "badge badge-lost",
};

interface TeamPerf {
  id: number;
  name: string;
  role: string;
  leads: { total: number; new_in_range: number; by_status: Record<string, number>; converted: number; conversion_rate: number };
  tasks: { total: number; done: number; in_progress: number; blocked: number; overdue: number };
  followups: { completed_in_range: number; upcoming_7days: number };
  site_updates: { total: number; in_range: number };
}

export default function AdminDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("tab");
  const validTab = (t: string | null): "leads" | "projects" | "team" | "roadmap" => {
    if (t === "projects" || t === "team" || t === "roadmap") return t;
    return "leads";
  };
  const [activeTab, setActiveTabState] = useState<"leads" | "projects" | "team" | "roadmap">(validTab(urlTab));

  // Wrapper: setActiveTab also updates the URL so the sidebar highlight stays in sync.
  const setActiveTab = useCallback((tab: "leads" | "projects" | "team" | "roadmap") => {
    setActiveTabState(tab);
    const newUrl = tab === "leads" ? "/admin" : `/admin?tab=${tab}`;
    router.replace(newUrl);
  }, [router]);

  // Keep activeTab in sync with URL changes from outside (sidebar nav).
  useEffect(() => {
    setActiveTabState(validTab(urlTab));
  }, [urlTab]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [teamPerf, setTeamPerf] = useState<TeamPerf[]>([]);
  const [perfRange, setPerfRange] = useState<"today" | "week" | "month">("week");
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);
  const [memberLeads, setMemberLeads] = useState<Lead[]>([]);
  const [memberTasks, setMemberTasks] = useState({ total: 0, done: 0, in_progress: 0, blocked: 0 });
  const [memberFollowups, setMemberFollowups] = useState({ completed: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bookingForLead, setBookingForLead] = useState<{ id: string; name: string } | null>(null);
  const [filters, setFilters] = useState({
    status: "",
    lead_source: "",
    project_type: "",
    assigned_to: "",
    search: "",
  });
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);
  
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

  const fetchTeamPerf = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet(`/api/leads/team-performance/?range=${perfRange}`);
      if (res.ok) {
        const data = await res.json();
        setTeamPerf(data.members || []);
      }
    } finally {
      setLoading(false);
    }
  }, [perfRange]);

  const fetchMemberLeads = useCallback(async (memberId: number | null) => {
    if (!memberId) {
      setMemberLeads([]);
      setMemberTasks({ total: 0, done: 0, in_progress: 0, blocked: 0 });
      setMemberFollowups({ completed: 0, pending: 0 });
      return;
    }
    setLoading(true);
    try {
      const res = await apiGet(`/api/leads/list/?assigned_to=${memberId}`);
      if (res.ok) {
        const data = await res.json();
        setMemberLeads(data.leads || []);
      }

      // Get tasks and followups data from team performance
      const perfRes = await apiGet(`/api/leads/team-performance/?range=${perfRange}`);
      if (perfRes.ok) {
        const perfData = await perfRes.json();
        const memberPerf = perfData.members?.find((m: TeamPerf) => m.id === memberId);
        if (memberPerf) {
          setMemberTasks(memberPerf.tasks);
          setMemberFollowups({
            completed: memberPerf.followups.completed_in_range,
            pending: memberPerf.followups.upcoming_7days,
          });
        }
      }
    } finally {
      setLoading(false);
    }
  }, [perfRange]);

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
      if (activeTab === "team") {
        fetchTeamPerf();
      } else if (activeTab === "leads") {
        fetchLeads();
      } else {
        fetchProjects();
      }
    }
  }, [fetchLeads, fetchProjects, fetchTeamPerf, activeTab]);

  useEffect(() => {
    if (activeTab === "team" && selectedMemberId) {
      fetchMemberLeads(selectedMemberId);
    }
  }, [selectedMemberId, activeTab, fetchMemberLeads]);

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

  if (!mounted) return null;

  return (
    <div className={styles.layout}>
      {/* ── Unified Sidebar ── */}
      <Sidebar userName={getUserName() || "Admin"} teamRole={getTeamRole() || "MANAGER"} />

      <main className={styles.mainContent}>
        <div className={styles.dashboardInner}>
          {/* ── Header ── */}
          <div className={styles.dashHeader}>
            <div>
              <span className="label-caps">CRM Dashboard</span>
              <div className={styles.tabHeader}>
                <h1 className={styles.dashTitle}>
                  {activeTab === "leads" ? "Lead Management" : activeTab === "team" ? "Team Performance" : activeTab === "roadmap" ? "Phase 2 Roadmap" : "Active Projects"}
                </h1>
              </div>
            </div>
          <div style={{ display: "flex", gap: 12 }}>
            {activeTab === "leads" && isManager() && (
              <button
                onClick={() => setIsBulkOpen(true)}
                className="btn btn-sm"
                style={{ background: "#fff", border: "1px solid #ddd", color: "#333", padding: "8px 14px", borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: "pointer" }}
              >
                ⚙ Bulk Actions
              </button>
            )}
            {activeTab === "leads" && (
              <a
                href={`${API_BASE}/api/leads/export-csv/`}
                onClick={async (e) => {
                  e.preventDefault();
                  const res = await fetchWithAuth(`${API_BASE}/api/leads/export-csv/`);
                  if (res.ok) {
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `leads_${new Date().toISOString().slice(0, 10)}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }
                }}
                className="btn btn-sm"
                style={{ background: "#fff", border: "1px solid #ddd", color: "#333", textDecoration: "none", padding: "8px 14px", borderRadius: 6, fontSize: 13, fontWeight: 600 }}
              >
                ⬇ Export CSV
              </a>
            )}
            {activeTab === "team" && isManager() && (
              <button
                className="btn btn-gold btn-sm"
                onClick={() => setIsTaskModalOpen(true)}
                title="Create a new task"
              >
                + New Task
              </button>
            )}
            <button
              className="btn btn-gold btn-sm"
              onClick={fetchLeads}
              id="refresh-leads-btn"
            >
              ↻ Refresh
            </button>
          </div>
        </div>

        {/* ── Stats ── */}
        {stats && (
          <div className={styles.statsGrid}>
            <div className="stats-card">
              <div className={styles.statsHeader}>
                <span className={styles.statsHeaderLabel}>Total Leads</span>
                <span className="material-symbols-outlined" style={{ opacity: 0.4 }}>trending_up</span>
              </div>
              <div className={styles.statsValueHuge} style={{ color: "var(--color-text-primary)" }}>{stats.total_leads}</div>
              <div className={styles.statsFooter}>
                <span className={styles.statsDot} style={{ background: "var(--color-accent)" }} /> Lifetime growth focus
              </div>
            </div>
            
            <div className="stats-card">
              <div className={styles.statsHeader}>
                <span className={styles.statsHeaderLabel}>New Today</span>
                <span className="material-symbols-outlined" style={{ opacity: 0.4 }}>fiber_new</span>
              </div>
              <div className={styles.statsValueHuge} style={{ color: "#2563eb" }}>{stats.new_today}</div>
              <div className={styles.statsFooter}>
                <span className={styles.statsDot} style={{ background: "#2563eb" }} /> <span style={{ color: "#2563eb" }}>+4%</span> from average daily
              </div>
            </div>

            <div className="stats-card">
              <div className={styles.statsHeader}>
                <span className={styles.statsHeaderLabel}>Value Drops Sent</span>
                <span className="material-symbols-outlined" style={{ opacity: 0.4 }}>send</span>
              </div>
              <div className={styles.statsValueHuge} style={{ color: "#10b981" }}>{stats.value_drops_sent}</div>
              <div className={styles.statsFooter}>
                <span className={styles.statsDot} style={{ background: "#10b981" }} /> <span style={{ color: "#10b981", fontWeight: 600 }}>73%</span> conversion velocity
              </div>
            </div>

            <div className="stats-card">
              <div className={styles.statsHeader}>
                <span className={styles.statsHeaderLabel}>Win Rate</span>
                <span className="material-symbols-outlined" style={{ opacity: 0.4 }}>star</span>
              </div>
              <div className={styles.statsValueHuge} style={{ color: "#7c3aed" }}>
                {stats.total_leads > 0 ? Math.round(((stats.by_status?.WON || 0) / stats.total_leads) * 100) : 0}%
              </div>
              <div className={styles.statsFooter}>
                <span className={styles.statsDot} style={{ background: "#7c3aed" }} /> Top decile performance
              </div>
            </div>

            <div className="stats-card">
              <div className={styles.statsHeader}>
                <span className={styles.statsHeaderLabel}>Overdue Follow-ups</span>
                <span className="material-symbols-outlined" style={{ opacity: 0.4 }}>check_circle</span>
              </div>
              <div className={styles.statsValueHuge} style={{ color: stats.overdue_followups > 0 ? "#ef4444" : "#10b981" }}>
                {stats.overdue_followups}
              </div>
              <div className={styles.statsFooter}>
                <span className={styles.statsDot} style={{ background: stats.overdue_followups > 0 ? "#ef4444" : "#10b981" }} /> {stats.overdue_followups > 0 ? "Requires immediate action" : "Inbox zero achieved"}
              </div>
            </div>

            <div className="stats-card">
              <div className={styles.statsHeader}>
                <span className={styles.statsHeaderLabel}>Follow-ups Today</span>
                <span className="material-symbols-outlined" style={{ opacity: 0.4 }}>event</span>
              </div>
              <div className={styles.statsValueHuge} style={{ color: "#f59e0b" }}>{stats.upcoming_today}</div>
              <div className={styles.statsFooter}>
                <span className={styles.statsDot} style={{ background: "#f59e0b" }} /> Next due in 2 hours
              </div>
            </div>
          </div>
        )}

        {/* ── Tab Content ── */}
        {activeTab === "team" ? (
          <>
            {/* ── Member Selector & Range Toggle ── */}
            <div style={{ display: "flex", gap: 24, alignItems: "center", marginBottom: 24, flexWrap: "wrap" }}>
              <div className="select-wrapper" style={{ minWidth: 250 }}>
                <select
                  className="form-select"
                  value={selectedMemberId || ""}
                  onChange={(e) => setSelectedMemberId(e.target.value ? parseInt(e.target.value) : null)}
                >
                  <option value="">All Members (Team Overview)</option>
                  {teamPerf.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} - {member.role}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.rangeToggle}>
                <button
                  className={`btn btn-outline btn-sm ${perfRange === "today" ? styles.activeRangeBtn : ""}`}
                  onClick={() => setPerfRange("today")}
                >
                  Today
                </button>
                <button
                  className={`btn btn-outline btn-sm ${perfRange === "week" ? styles.activeRangeBtn : ""}`}
                  onClick={() => setPerfRange("week")}
                >
                  This Week
                </button>
                <button
                  className={`btn btn-outline btn-sm ${perfRange === "month" ? styles.activeRangeBtn : ""}`}
                  onClick={() => setPerfRange("month")}
                >
                  This Month
                </button>
              </div>
            </div>

            {selectedMemberId ? (
              /* ── Member Detail Report ── */
              (() => {
                const member = teamPerf.find(m => m.id === selectedMemberId);
                return member ? (
                  <>
                    {/* Member Summary Card */}
                    <div className={styles.memberSummaryCard}>
                      <div className={styles.memberHeader}>
                        <div>
                          <h2 style={{ margin: "0 0 4px", fontSize: "1.6rem" }}>{member.name}</h2>
                          <p style={{ margin: 0, color: "#666", fontSize: 14 }}>{member.role}</p>
                        </div>
                      </div>
                      <div className={styles.summaryGrid}>
                        <div className={styles.summaryCard}>
                          <p className={styles.summaryLabel}>Total Leads</p>
                          <p className={styles.summaryValue}>{member.leads.total}</p>
                          <p className={styles.summarySubtext}>+{member.leads.new_in_range} new</p>
                        </div>
                        <div className={styles.summaryCard}>
                          <p className={styles.summaryLabel}>Conversion Rate</p>
                          <p className={`${styles.summaryValue} ${member.leads.conversion_rate > 20 ? styles.convRateGood : member.leads.conversion_rate > 5 ? styles.convRateWarn : styles.convRatePoor}`}>
                            {member.leads.conversion_rate}%
                          </p>
                          <p className={styles.summarySubtext}>{member.leads.converted} converted</p>
                        </div>
                        <div className={styles.summaryCard}>
                          <p className={styles.summaryLabel}>Tasks Completed</p>
                          <p className={styles.summaryValue}>{member.tasks.done}/{member.tasks.total}</p>
                          <p className={styles.summarySubtext}>{member.tasks.overdue > 0 ? `${member.tasks.overdue} overdue` : "No overdue"}</p>
                        </div>
                        <div className={styles.summaryCard}>
                          <p className={styles.summaryLabel}>Follow-ups</p>
                          <p className={styles.summaryValue}>{member.followups.completed_in_range}</p>
                          <p className={styles.summarySubtext}>{member.followups.upcoming_7days} upcoming</p>
                        </div>
                      </div>
                    </div>

                    {/* Member Performance Charts */}
                    <div style={{ marginTop: 32 }}>
                      <h3 style={{ fontSize: "1.1rem", marginBottom: 16, fontWeight: 600 }}>
                        Performance Analytics
                      </h3>
                      <MemberDetailCharts
                        memberName={member.name}
                        memberRole={member.role}
                        leadsByStatus={member.leads.by_status}
                        statusLabels={STATUS_LABELS}
                        tasks={memberTasks}
                        followups={memberFollowups}
                        conversionRate={member.leads.conversion_rate}
                      />
                    </div>

                    {/* Member Leads */}
                    <div style={{ marginTop: 32 }}>
                      <h3 style={{ fontSize: "1.1rem", marginBottom: 16, fontWeight: 600 }}>
                        Assigned Leads ({memberLeads.length})
                      </h3>
                      {memberLeads.length > 0 ? (
                        <div className={styles.tableWrapper}>
                          <table className="table">
                            <thead>
                              <tr>
                                <th>Lead Name</th>
                                <th>Contact</th>
                                <th>Budget</th>
                                <th>Status</th>
                                <th>Source</th>
                                <th>Follow-ups</th>
                                <th>Date</th>
                                <th>Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {memberLeads.map((lead) => (
                                <tr key={lead.id} className={styles.tableRow}>
                                  <td><strong>{lead.name}</strong></td>
                                  <td>
                                    <div className={styles.contactCell}>
                                      {lead.phone && <span>{lead.phone}</span>}
                                      {lead.email && <span className={styles.emailText}>{lead.email}</span>}
                                    </div>
                                  </td>
                                  <td>{lead.budget_display}</td>
                                  <td>
                                    <div className="select-wrapper">
                                      <select
                                        className={`form-select ${styles.statusSelect}`}
                                        value={lead.status}
                                        onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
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
                                  <td>{lead.lead_source_display}</td>
                                  <td>
                                    {lead.followup_count > 0 ? (
                                      <span className={styles.followupBadge}>{lead.followup_count}</span>
                                    ) : (
                                      <span className={styles.followupNone}>—</span>
                                    )}
                                  </td>
                                  <td style={{ whiteSpace: "nowrap", fontSize: 13 }}>
                                    {formatDate(lead.created_at)}
                                  </td>
                                  <td>
                                    <button
                                      className="btn btn-outline btn-sm"
                                      onClick={() => setSelectedLead(lead)}
                                      title="View details"
                                    >
                                      View
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className={styles.emptyState}>
                          <span className={styles.emptyIcon}>◈</span>
                          <p className={styles.emptyText}>No leads assigned to this member.</p>
                        </div>
                      )}
                    </div>
                  </>
                ) : null;
              })()
            ) : teamPerf && teamPerf.length > 0 ? (
              <>
                <TeamPerformanceCharts data={teamPerf} statusLabels={STATUS_LABELS} />
                <div className={styles.agentGrid}>
                  {teamPerf.map((member, idx) => {
                    // Calculate svg strokes
                    const convDashOffset = 251.2 - (251.2 * member.leads.conversion_rate) / 100;
                    const tasksDonePercent = member.tasks.total > 0 ? (member.tasks.done / member.tasks.total) : 0;
                    const tasksDashOffset = 251.2 - (251.2 * tasksDonePercent);
                    
                    return (
                      <div key={member.id} className={`${styles.agentCard} ${idx === 0 ? styles.agentCardFeatured : ''}`}>
                        {idx === 0 && <div className={styles.agentTopBadge}>Top Performer</div>}
                        
                        <div className={styles.agentHeader}>
                          <div className={styles.agentAvatar}>
                            {member.name.charAt(0)}
                          </div>
                          <div>
                            <h3 style={{ fontSize: "1.125rem", fontWeight: 600, color: "var(--color-text-primary)", margin: "0 0 4px" }}>
                              {member.name}
                            </h3>
                            <p style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.1em", color: "var(--color-text-secondary)", textTransform: "uppercase", margin: 0 }}>
                              {member.role}
                            </p>
                          </div>
                        </div>

                        <div className={styles.agentRingsRow}>
                          <div className={styles.ringContainer}>
                            <div className={styles.ringWrapper}>
                              <svg style={{ width: "100%", height: "100%" }} viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="40" fill="transparent" stroke="var(--color-surface-container, #f1edec)" strokeWidth="8" />
                                <circle className={styles.ringCircle} cx="50" cy="50" r="40" fill="transparent" stroke="var(--color-text-primary, #333333)" strokeWidth="8" strokeDasharray="251.2" strokeDashoffset={convDashOffset} strokeLinecap="round" />
                              </svg>
                              <div className={styles.ringText}>{member.leads.conversion_rate}%</div>
                            </div>
                            <span className={styles.ringLabel}>CONVERSION</span>
                          </div>

                          <div className={styles.ringContainer}>
                            <div className={styles.ringWrapper}>
                              <svg style={{ width: "100%", height: "100%" }} viewBox="0 0 100 100">
                                <circle cx="50" cy="50" r="40" fill="transparent" stroke="var(--color-surface-container, #f1edec)" strokeWidth="8" />
                                <circle className={styles.ringCircle} cx="50" cy="50" r="40" fill="transparent" stroke="var(--color-text-secondary, #666666)" strokeWidth="8" strokeDasharray="251.2" strokeDashoffset={tasksDashOffset} strokeLinecap="round" />
                              </svg>
                              <div className={styles.ringText}>{member.tasks.done}/{member.tasks.total}</div>
                            </div>
                            <span className={styles.ringLabel}>TASKS DONE</span>
                          </div>
                        </div>

                        <div className={styles.hoverContentWrapper}>
                          <div className={styles.hoverContent}>
                            <div className={styles.hoverStat}>
                              <p className={styles.hoverLabel}>FOLLOW-UPS</p>
                              <p className={styles.hoverValue}>{member.followups.completed_in_range}</p>
                            </div>
                            <div className={styles.hoverStat}>
                              <p className={styles.hoverLabel}>SITE UPDATES</p>
                              <p className={styles.hoverValue}>{member.site_updates.in_range}</p>
                            </div>
                            <div className={styles.hoverStat}>
                              <p className={styles.hoverLabel}>NEW LEADS</p>
                              <p className={styles.hoverValue}>{member.leads.new_in_range}</p>
                            </div>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>◈</span>
                <p className={styles.emptyText}>No team performance data available.</p>
              </div>
            )}
          </>
        ) : activeTab === "leads" ? (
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
        ) : activeTab === "roadmap" ? (
          <Phase2Gantt />
        ) : (
          /* ── Projects View ── */
          <>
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
          {selectedProject && selectedProject.phases && (
            <div style={{ marginTop: "40px", borderTop: "1px solid #e0e0e0", paddingTop: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h3 style={{ margin: 0 }}>Project Timeline (Gantt Chart)</h3>
                <button
                  onClick={() => setSelectedProject(null)}
                  style={{
                    padding: "6px 12px",
                    fontSize: "12px",
                    backgroundColor: "#e9ecef",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                  }}
                >
                  ✕ Close
                </button>
              </div>
              <ProjectGantt
                project={{
                  id: selectedProject.id,
                  project_name: selectedProject.project_name,
                  start_date: selectedProject.start_date,
                  expected_completion: selectedProject.expected_completion,
                  phases: selectedProject.phases.map((phase) => ({
                    id: phase.id.toString(),
                    phase_name: phase.phase_name,
                    planned_start: phase.planned_start,
                    planned_end: phase.planned_end,
                    actual_start: phase.actual_start,
                    actual_end: phase.actual_end,
                    completion_percentage: phase.completion_percentage,
                    status: phase.status,
                  })),
                }}
              />
            </div>
          )}
          </>
        )}
        </div>
      </main>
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

      {/* ── Task Creation Modal ── */}
      <TaskCreationModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onTaskCreated={fetchTeamPerf}
        teamMembers={team.map((t) => ({ id: t.id, name: t.name }))}
        projects={projects}
      />

      {/* ── Bulk Actions Modal ── */}
      {isBulkOpen && (
        <BulkActionsModal
          onClose={() => setIsBulkOpen(false)}
          onDone={fetchLeads}
        />
      )}

      {/* ── Booking Form Modal ── */}
      {bookingForLead && (
        <BookingFormModal
          leadId={bookingForLead.id}
          leadName={bookingForLead.name}
          onClose={() => setBookingForLead(null)}
          onSaved={fetchLeads}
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
          onOpenBooking={(id, name) => setBookingForLead({ id, name })}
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
  onOpenBooking?: (id: string, name: string) => void;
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
  onOpenBooking,
}: DrawerProps) {
  const [followups, setFollowups] = useState<FollowUp[]>([]);
  const [followupLoading, setFollowupLoading] = useState(false);
  const [showFollowupForm, setShowFollowupForm] = useState(false);
  const [newFollowup, setNewFollowup] = useState({
    scheduled_date: "",
    note: "",
  });
  const [followupSubmitting, setFollowupSubmitting] = useState(false);
  const [remarks, setRemarks] = useState<any[]>([]);
  const [remarksLoading, setRemarksLoading] = useState(false);
  const [newRemark, setNewRemark] = useState("");
  const [remarkSubmitting, setRemarkSubmitting] = useState(false);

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

  // Fetch remarks when drawer opens
  useEffect(() => {
    const loadRemarks = async () => {
      setRemarksLoading(true);
      try {
        const res = await fetchWithAuth(
          `http://localhost:8000/api/leads/api/remarks/?lead=${lead.id}`
        );
        if (res.ok) {
          const data = await res.json();
          setRemarks(data.results || []);
        }
      } catch {
        // Silently fail
      } finally {
        setRemarksLoading(false);
      }
    };
    loadRemarks();
  }, [lead.id]);

  const handleCreateRemark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemark.trim()) return;

    setRemarkSubmitting(true);
    try {
      const res = await apiPost(`/api/leads/api/remarks/`, {
        lead: lead.id,
        text: newRemark,
      });
      if (res.ok) {
        const created = await res.json();
        setRemarks((prev) => [created, ...prev]);
        setNewRemark("");
        onRefresh();
      }
    } finally {
      setRemarkSubmitting(false);
    }
  };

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
            {onOpenBooking && (lead.status === "WON" || lead.status === "CONVERTED") && (
              <button
                className="btn btn-sm"
                onClick={() => onOpenBooking(lead.id, lead.name)}
                style={{ marginLeft: 8, background: "#c9a84c", color: "#fff", border: "1px solid #c9a84c", padding: "8px 14px", borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                title="Capture KYC + payment details for booking"
              >
                📋 Booking Form
              </button>
            )}
          </div>

          {/* Remarks thread (server-backed, replaces plain notes) */}
          <div style={{ marginTop: 24, padding: 16, background: "#fff", border: "1px solid #ece4d0", borderRadius: 8 }}>
            <RemarksThread leadId={lead.id} />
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

          {/* Remarks / Comments */}
          <div className={styles.drawerSection}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <p className={styles.drawerSectionTitle}>Notes & Comments</p>
            </div>

            {/* Add remark form */}
            <form className={styles.remarkForm} onSubmit={handleCreateRemark}>
              <textarea
                className={`form-input ${styles.remarkInput}`}
                placeholder="Add a note..."
                value={newRemark}
                onChange={(e) => setNewRemark(e.target.value)}
                rows={2}
              />
              <button
                type="submit"
                className="btn btn-gold btn-sm"
                disabled={remarkSubmitting || !newRemark.trim()}
              >
                {remarkSubmitting ? "Adding..." : "Add Note"}
              </button>
            </form>

            {/* Remarks list */}
            {remarksLoading ? (
              <div className={styles.remarkLoading}>
                <div className="spinner" style={{ width: 16, height: 16 }} />
                <span>Loading...</span>
              </div>
            ) : remarks.length === 0 ? (
              <p className={styles.remarkEmpty}>No notes yet</p>
            ) : (
              <div className={styles.remarkList}>
                {remarks.map((remark: any) => (
                  <div key={remark.id} className={styles.remarkItem}>
                    <div className={styles.remarkHeader}>
                      <strong className={styles.remarkUser}>
                        {remark.created_by_name || "Unknown"}
                      </strong>
                      <span className={styles.remarkTime}>
                        {formatDateTime(remark.created_at)}
                      </span>
                    </div>
                    <p className={styles.remarkText}>{remark.text}</p>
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
  type DrawerTab = 'overview' | 'gantt' | 'health' | 'checklist' | 'costs';
  const [activeDrawerTab, setActiveDrawerTab] = useState<DrawerTab>('overview');

  const [docs, setDocs] = useState<ProjectDoc[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [updates, setUpdates] = useState<DailyUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [loadingUpdates, setLoadingUpdates] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Health, Costs, Checklist tab data
  const [health, setHealth] = useState<ProjectHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [costs, setCosts] = useState<ProjectCosts | null>(null);
  const [costsLoading, setCostsLoading] = useState(false);
  const [checklistItems, setChecklistItems] = useState<InspectionItem[]>([]);
  const [checklistSummary, setChecklistSummary] = useState<ChecklistSummary | null>(null);
  const [checklistLoading, setChecklistLoading] = useState(false);
  const [checklistCategoryFilter, setChecklistCategoryFilter] = useState('');
  const [checklistPhaseFilter, setChecklistPhaseFilter] = useState('');
  const [showAddItem, setShowAddItem] = useState(false);
  const [newItemForm, setNewItemForm] = useState({ title: '', category: 'OTHER', phase: '' });

  const [newUpdate, setNewUpdate] = useState({ date: "", worker_count: 0, work_done: "", issues: "" });
  const [updatePhotos, setUpdatePhotos] = useState<FileList | null>(null);
  const [submittingUpdate, setSubmittingUpdate] = useState(false);

  useEffect(() => {
    setNewUpdate(prev => ({ ...prev, date: new Date().toISOString().split('T')[0] }));
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setLoadingTasks(true);
      setLoadingUpdates(true);
      try {
        const [docRes, taskRes, updateRes] = await Promise.all([
          apiGet(`/api/projects/${project.id}/documents/`),
          apiGet(`/api/projects/${project.id}/tasks/`),
          apiGet(`/api/projects/${project.id}/updates/`)
        ]);
        
        if (docRes.ok) {
          const d = await docRes.json();
          setDocs(d.documents || []);
        }
        if (taskRes.ok) {
          const t = await taskRes.json();
          setTasks(t.tasks || []);
        }
        if (updateRes.ok) {
          const u = await updateRes.json();
          setUpdates(u.updates || []);
        }
      } finally {
        setLoading(false);
        setLoadingTasks(false);
        setLoadingUpdates(false);
      }
    };
    fetchData();
  }, [project.id]);

  // Lazy-fetch functions for PM tabs
  const fetchHealth = useCallback(async () => {
    if (health) return;
    setHealthLoading(true);
    try {
      const res = await apiGet(`/api/projects/${project.id}/health/`);
      if (res.ok) setHealth(await res.json());
    } finally {
      setHealthLoading(false);
    }
  }, [project.id, health]);

  const fetchCosts = useCallback(async () => {
    if (costs) return;
    setCostsLoading(true);
    try {
      const res = await apiGet(`/api/projects/${project.id}/costs/`);
      if (res.ok) setCosts(await res.json());
    } finally {
      setCostsLoading(false);
    }
  }, [project.id, costs]);

  const fetchChecklist = useCallback(async () => {
    setChecklistLoading(true);
    try {
      const params = new URLSearchParams();
      if (checklistCategoryFilter) params.set('category', checklistCategoryFilter);
      if (checklistPhaseFilter) params.set('phase', checklistPhaseFilter);
      const res = await apiGet(`/api/projects/${project.id}/checklist/?${params}`);
      if (res.ok) {
        const d = await res.json();
        setChecklistItems(d.items || []);
        setChecklistSummary(d.summary || null);
      }
    } finally {
      setChecklistLoading(false);
    }
  }, [project.id, checklistCategoryFilter, checklistPhaseFilter]);

  // Trigger lazy-fetch on tab change
  useEffect(() => {
    if (activeDrawerTab === 'health') fetchHealth();
    if (activeDrawerTab === 'costs') fetchCosts();
    if (activeDrawerTab === 'checklist') fetchChecklist();
  }, [activeDrawerTab, fetchHealth, fetchCosts, fetchChecklist]);

  const handleTaskStatusChange = async (taskId: number, newStatus: string) => {
    // Optimistic update
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
    try {
      await apiPatch(`/api/projects/tasks/${taskId}/`, { status: newStatus });
    } catch {
      alert("Failed to update task status.");
    }
  };

  const handleCreateUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUpdate.work_done) return;
    
    setSubmittingUpdate(true);
    try {
      const res = await apiPost(`/api/projects/${project.id}/updates/`, newUpdate);
      if (res.ok) {
        const createdUpdate = await res.json();
        
        // Handle photo upload if any
        if (updatePhotos && updatePhotos.length > 0) {
          const photoData = new FormData();
          for (let i = 0; i < updatePhotos.length; i++) {
            photoData.append("images", updatePhotos[i]);
          }
          
          const photoRes = await fetchWithAuth(`${API_BASE}/api/projects/updates/${createdUpdate.id}/photos/`, {
            method: "POST",
            body: photoData,
          });
          if (photoRes.ok) {
            const uploadedPhotos = await photoRes.json();
            createdUpdate.photos = uploadedPhotos.photos || [];
          }
        }
        
        setUpdates([createdUpdate, ...updates]);
        setNewUpdate({ date: new Date().toISOString().split('T')[0], worker_count: 0, work_done: "", issues: "" });
        setUpdatePhotos(null);
      } else {
        alert("Failed to log daily update.");
      }
    } catch (err: any) {
      alert(`Upload error: ${err.message || "Network error"}`);
    } finally {
      setSubmittingUpdate(false);
    }
  };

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
      const res = await fetchWithAuth(`${API_BASE}/api/projects/${project.id}/documents/upload/`, {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const newDoc = await res.json();
        setDocs((prev) => [newDoc, ...prev]);
        alert("Document uploaded successfully!");
      } else {
        const err = await res.json().catch(() => ({}));
        alert(`Failed to upload document: ${JSON.stringify(err)}`);
      }
    } catch (err: any) {
      alert(`Upload error: ${err.message || "Network error"}`);
    } finally {
      setUploading(false);
      // Reset input value so same file can be uploaded again if needed
      e.target.value = '';
    }
  };

  return (
    <>
      <div className={styles.drawerOverlay} onClick={onClose} />
      <div className={`${styles.drawer} ${styles.drawerWide}`}>
        <div className={styles.drawerHeader}>
          <div>
            <h3 className={styles.drawerName}>{project.project_name}</h3>
            <span className="badge badge-won">{project.status_display}</span>
          </div>
          <button className={styles.drawerClose} onClick={onClose}>✕</button>
        </div>

        {/* Tab Strip */}
        <div className={styles.drawerTabs}>
          {(['overview', 'gantt', 'health', 'checklist', 'costs'] as DrawerTab[]).map(tab => (
            <button
              key={tab}
              className={`${styles.drawerTab} ${activeDrawerTab === tab ? styles.drawerTabActive : ''}`}
              onClick={() => setActiveDrawerTab(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeDrawerTab === 'overview' && (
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

            {/* Overall Completion */}
            <div className={styles.completionWidget}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span className={styles.drawerFieldTitle}>Overall Completion</span>
                <strong>{project.overall_completion}%</strong>
              </div>
              <div className={styles.progressBarBg}>
                <div 
                  className={styles.progressBarFill} 
                  style={{ width: `${project.overall_completion}%` }}
                />
              </div>
              {project.delayed_milestones > 0 && (
                <div style={{ marginTop: '8px', color: 'var(--color-danger)', fontSize: '0.85rem' }}>
                  ⚠️ {project.delayed_milestones} milestone(s) delayed
                </div>
              )}
            </div>
          </div>

          <div className={styles.drawerSection}>
            <p className={styles.drawerSectionTitle}>Milestones Timeline</p>
            <div className={styles.timeline}>
              {project.phases.map((phase) => (
                <div key={phase.id} className={styles.timelineItem}>
                  <div className={styles.timelineMarker} data-status={phase.status} />
                  <div className={styles.timelineContent}>
                    <strong>{phase.phase_name}</strong>
                    <span className={styles.timelineMeta}>{phase.completion_percentage}% • {phase.status_display}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.drawerSection}>
            <p className={styles.drawerSectionTitle}>Task Board</p>
            {loadingTasks ? <p className={styles.emptyText}>Loading tasks...</p> : (
              <div className={styles.taskBoard}>
                {['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'].map(col => (
                  <div key={col} className={styles.taskCol}>
                    <p className={styles.taskColTitle}>{col.replace('_', ' ')}</p>
                    {tasks.filter(t => t.status === col).map(task => (
                      <div key={task.id} className={styles.taskCard} data-overdue={task.is_overdue}>
                        <p className={styles.taskCardTitle}>{task.title}</p>
                        <span className={styles.taskCardMeta}>{task.assigned_to_name || "Unassigned"}</span>
                        <select 
                          className={styles.taskStatusSelect}
                          value={task.status}
                          onChange={(e) => handleTaskStatusChange(task.id, e.target.value)}
                        >
                          <option value="TODO">To Do</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="BLOCKED">Blocked</option>
                          <option value="DONE">Done</option>
                        </select>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={styles.drawerSection}>
            <p className={styles.drawerSectionTitle}>Daily Progress Updates</p>
            
            <form onSubmit={handleCreateUpdate} className={styles.dailyUpdateForm}>
              <div className={styles.formRow}>
                <input type="date" className="input" value={newUpdate.date} onChange={e => setNewUpdate({...newUpdate, date: e.target.value})} required />
                <input type="number" className="input" placeholder="Workers" value={newUpdate.worker_count || ''} onChange={e => setNewUpdate({...newUpdate, worker_count: parseInt(e.target.value) || 0})} required />
              </div>
              <textarea className="input" placeholder="Work done today..." value={newUpdate.work_done} onChange={e => setNewUpdate({...newUpdate, work_done: e.target.value})} required />
              <input type="text" className="input" placeholder="Any issues or blockers? (Optional)" value={newUpdate.issues} onChange={e => setNewUpdate({...newUpdate, issues: e.target.value})} />
              <input type="file" multiple accept="image/*" onChange={e => setUpdatePhotos(e.target.files)} />
              <button type="submit" className="btn btn-primary" disabled={submittingUpdate}>
                {submittingUpdate ? "Logging..." : "Log Update"}
              </button>
            </form>

            <div className={styles.updatesFeed}>
              {loadingUpdates ? <p className={styles.emptyText}>Loading updates...</p> : updates.length === 0 ? <p className={styles.emptyText}>No daily updates yet.</p> : updates.map(upd => (
                <div key={upd.id} className={styles.updateCard}>
                  <div className={styles.updateHeader}>
                    <strong>{upd.date}</strong>
                    <span>{upd.engineer_name || "Engineer"} • {upd.worker_count} workers</span>
                  </div>
                  <p className={styles.updateText}>{upd.work_done}</p>
                  {upd.issues && <p className={styles.updateIssues}>⚠️ {upd.issues}</p>}
                  {upd.photos && upd.photos.length > 0 && (
                    <div className={styles.updatePhotosGrid}>
                      {upd.photos.map(p => (
                        <img key={p.id} src={p.image_url} alt="Site progress" className={styles.updatePhoto} />
                      ))}
                    </div>
                  )}
                </div>
              ))}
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
        )}

        {/* Gantt Tab */}
        {activeDrawerTab === 'gantt' && (
          <div className={styles.drawerBody}>
            {!project.timeline_range ? (
              <p className={styles.emptyText}>No planned dates set for phases yet.</p>
            ) : (
              <div className={styles.ganttContainer}>
                <div className={styles.ganttAxis}>
                  {/* Month marks will go here */}
                </div>
                {project.phases.map(phase => {
                  const rangeStart = new Date(project.timeline_range!.start).getTime();
                  const rangeEnd = new Date(project.timeline_range!.end).getTime();
                  const totalMs = rangeEnd - rangeStart;

                  const plannedLeft = phase.planned_start
                    ? ((new Date(phase.planned_start).getTime() - rangeStart) / totalMs * 100)
                    : 0;
                  const plannedWidth = (phase.planned_start && phase.planned_end)
                    ? ((new Date(phase.planned_end).getTime() - new Date(phase.planned_start).getTime()) / totalMs * 100)
                    : 0;

                  const actualLeft = phase.actual_start
                    ? ((new Date(phase.actual_start).getTime() - rangeStart) / totalMs * 100)
                    : null;
                  const actualWidth = (phase.actual_start && phase.actual_end)
                    ? ((new Date(phase.actual_end).getTime() - new Date(phase.actual_start).getTime()) / totalMs * 100)
                    : null;

                  return (
                    <div key={phase.id} className={styles.ganttRow}>
                      <div className={styles.ganttLabel}>{phase.phase_name}</div>
                      <div className={styles.ganttTrack}>
                        <div
                          className={styles.ganttBarPlanned}
                          style={{ left: `${plannedLeft}%`, width: `${plannedWidth}%` }}
                        />
                        {actualLeft !== null && actualWidth !== null && (
                          <div
                            className={styles.ganttBarActual}
                            data-status={phase.status}
                            style={{ left: `${actualLeft}%`, width: `${actualWidth}%` }}
                          >
                            <span className={styles.ganttPct}>{phase.completion_percentage}%</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Health Tab */}
        {activeDrawerTab === 'health' && (
          <div className={styles.drawerBody}>
            {healthLoading && <p className={styles.emptyText}>Loading health data...</p>}
            {health && (
              <>
                <div className={styles.healthBadge} data-status={health.overall}>
                  <span className={styles.healthBadgeLabel}>
                    {health.overall === 'GREEN' ? 'Healthy' :
                     health.overall === 'YELLOW' ? 'Attention Needed' : 'At Risk'}
                  </span>
                  <span className={styles.healthScore}>Score: {health.score}/100</span>
                </div>

                <div className={styles.healthDimensions}>
                  {(['timeline', 'tasks', 'budget'] as const).map(dim => (
                    <div
                      key={dim}
                      className={styles.healthCard}
                      data-status={health.dimensions[dim].status}
                    >
                      <p className={styles.healthCardTitle}>
                        {dim.charAt(0).toUpperCase() + dim.slice(1)}
                      </p>
                      <p className={styles.healthCardLabel}>
                        {health.dimensions[dim].label}
                      </p>
                      <p className={styles.healthCardDetail}>
                        {health.dimensions[dim].detail}
                      </p>
                    </div>
                  ))}
                </div>

                <div className={styles.healthRingWrap}>
                  <div
                    className={styles.healthRing}
                    style={{ '--pct': health.overall_completion } as React.CSSProperties}
                  >
                    <span className={styles.healthRingValue}>{health.overall_completion}%</span>
                    <span className={styles.healthRingSub}>Complete</span>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Checklist Tab */}
        {activeDrawerTab === 'checklist' && (
          <div className={styles.drawerBody}>
            {checklistSummary && (
              <div className={styles.checklistSummary}>
                <span>{checklistSummary.pass_count}/{checklistSummary.total} passed</span>
                <div className={styles.progressBarBg}>
                  <div className={styles.progressBarFill}
                       style={{ width: `${checklistSummary.pass_rate}%` }} />
                </div>
                <span>{checklistSummary.pass_rate}% pass rate</span>
              </div>
            )}

            <div className={styles.checklistFilters}>
              {['', 'STRUCTURAL', 'ELECTRICAL', 'PLUMBING', 'FINISHING', 'SAFETY'].map(cat => (
                <button
                  key={cat}
                  className={`${styles.filterPill} ${checklistCategoryFilter === cat ? styles.filterPillActive : ''}`}
                  onClick={() => setChecklistCategoryFilter(cat)}
                >
                  {cat || 'All'}
                </button>
              ))}
            </div>

            <select
              className="input"
              value={checklistPhaseFilter}
              onChange={e => setChecklistPhaseFilter(e.target.value)}
            >
              <option value="">All Phases</option>
              {project.phases.map(p => (
                <option key={p.id} value={String(p.id)}>{p.phase_name}</option>
              ))}
            </select>

            <div className={styles.checklistItems}>
              {checklistLoading
                ? <p className={styles.emptyText}>Loading...</p>
                : checklistItems.length === 0
                ? <p className={styles.emptyText}>No checklist items yet.</p>
                : checklistItems.map(item => (
                    <div key={item.id} className={styles.checklistRow} data-status={item.status}>
                      <button
                        className={styles.checklistToggle}
                        data-status={item.status}
                        onClick={async () => {
                          const statusCycle: Record<string, string> = {
                            'PENDING': 'PASS', 'PASS': 'FAIL', 'FAIL': 'NA', 'NA': 'PENDING',
                          };
                          const newStatus = statusCycle[item.status];
                          await apiPatch(`/api/projects/checklist/${item.id}/`, { status: newStatus });
                          fetchChecklist();
                        }}
                      />
                      <div className={styles.checklistRowContent}>
                        <div className={styles.checklistRowTop}>
                          <span className={styles.checklistCategoryBadge}>{item.category_display}</span>
                          <span className={styles.checklistTitle}>{item.title}</span>
                          {item.phase_name && (
                            <span className={styles.checklistPhasePill}>{item.phase_name}</span>
                          )}
                        </div>
                        <textarea
                          className={`input ${styles.checklistNotes}`}
                          placeholder="Add notes..."
                          defaultValue={item.notes}
                          onBlur={async (e) => {
                            if (e.target.value !== item.notes) {
                              await apiPatch(`/api/projects/checklist/${item.id}/`, { notes: e.target.value });
                              fetchChecklist();
                            }
                          }}
                          rows={2}
                        />
                        {item.photo_url && (
                          <img src={item.photo_url} alt="Inspection" className={styles.checklistPhoto} />
                        )}
                      </div>
                    </div>
                  ))
              }
            </div>

            {isManager() && (
              <div className={styles.checklistAddSection}>
                {!showAddItem
                  ? <button className="btn btn-outline btn-sm" onClick={() => setShowAddItem(true)}>+ Add Item</button>
                  : (
                    <form className={styles.checklistAddForm} onSubmit={async (e) => {
                      e.preventDefault();
                      await apiPost(`/api/projects/${project.id}/checklist/`, {
                        title: newItemForm.title,
                        category: newItemForm.category,
                        phase: newItemForm.phase ? parseInt(newItemForm.phase) : null,
                      });
                      setShowAddItem(false);
                      setNewItemForm({ title: '', category: 'OTHER', phase: '' });
                      fetchChecklist();
                    }}>
                      <input className="input" placeholder="Item title" required
                        value={newItemForm.title}
                        onChange={e => setNewItemForm({...newItemForm, title: e.target.value})} />
                      <select className="input" value={newItemForm.category}
                        onChange={e => setNewItemForm({...newItemForm, category: e.target.value})}>
                        {['STRUCTURAL','ELECTRICAL','PLUMBING','FINISHING','SAFETY','OTHER'].map(c =>
                          <option key={c} value={c}>{c}</option>)}
                      </select>
                      <select className="input" value={newItemForm.phase}
                        onChange={e => setNewItemForm({...newItemForm, phase: e.target.value})}>
                        <option value="">No phase</option>
                        {project.phases.map(p =>
                          <option key={p.id} value={String(p.id)}>{p.phase_name}</option>)}
                      </select>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="submit" className="btn btn-primary btn-sm">Add</button>
                        <button type="button" className="btn btn-outline btn-sm"
                          onClick={() => setShowAddItem(false)}>Cancel</button>
                      </div>
                    </form>
                  )
                }
              </div>
            )}
          </div>
        )}

        {/* Costs Tab */}
        {activeDrawerTab === 'costs' && (
          <div className={styles.drawerBody}>
            {costsLoading && <p className={styles.emptyText}>Loading cost data...</p>}
            {costs && (
              <>
                <div className={styles.costsGrid}>
                  <div className={styles.financeCard}>
                    <span>Contract Value</span>
                    <strong>₹{costs.contract_value.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className={styles.financeCard}>
                    <span>Paid</span>
                    <strong style={{ color: '#10b981' }}>
                      ₹{costs.total_paid.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div className={styles.financeCard}>
                    <span>Pending</span>
                    <strong>₹{costs.total_pending.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className={styles.financeCard}>
                    <span>Overdue</span>
                    <strong style={{ color: '#ef4444' }}>
                      ₹{costs.total_overdue.toLocaleString('en-IN')}
                    </strong>
                  </div>
                </div>

                <div className={styles.costsProgressWrap}>
                  <div className={styles.progressBarBg} style={{ height: 12 }}>
                    <div className={styles.progressBarFill}
                         style={{ width: `${costs.percentage_paid}%` }} />
                  </div>
                  <span className={styles.costsPct}>{costs.percentage_paid}% paid</span>
                </div>

                {costs.next_milestone && (
                  <div className={styles.nextMilestoneCard}>
                    <p className={styles.nextMilestoneLabel}>Next Due</p>
                    <p className={styles.nextMilestoneTitle}>{costs.next_milestone.title}</p>
                    <p className={styles.nextMilestoneAmount}>
                      ₹{Number(costs.next_milestone.amount).toLocaleString('en-IN')}
                    </p>
                    {costs.next_milestone.due_date && (
                      <p className={styles.nextMilestoneDue}>
                        Due: {new Date(costs.next_milestone.due_date)
                          .toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                    )}
                  </div>
                )}

                <div className={styles.milestoneList}>
                  {costs.milestones.map(m => (
                    <div key={m.id}
                         className={`${styles.milestoneRow} ${m.status === 'OVERDUE' ? styles.milestoneRowDelayed : ''}`}>
                      <div className={styles.milestoneRowLeft}>
                        <div className={`${styles.milestoneStatusDot}`}
                             style={{
                               background: m.status === 'PAID' ? '#10b981'
                                         : m.status === 'OVERDUE' ? '#ef4444' : '#d1d5db'
                             }} />
                        <div>
                          <p className={styles.milestoneName}>{m.title}</p>
                          <p style={{ fontSize: 11, color: '#888' }}>
                            {m.due_date} · {m.status_display}
                          </p>
                        </div>
                      </div>
                      <div className={styles.milestoneRowRight}>
                        <span className={styles.milestonePct}>
                          ₹{Number(m.amount).toLocaleString('en-IN')}
                        </span>
                        {isManager() && m.status !== 'PAID' && (
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={async () => {
                              await apiPatch(`/api/projects/milestones/${m.id}/`, {
                                status: 'PAID',
                                paid_date: new Date().toISOString().split('T')[0],
                              });
                              setCosts(null);
                              fetchCosts();
                            }}
                          >
                            Mark Paid
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
