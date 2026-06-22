"use client";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line,
} from "recharts";
import styles from "../app/admin/page.module.css";

interface MemberChartProps {
  memberName: string;
  memberRole: string;
  leadsByStatus: Record<string, number>;
  statusLabels: Record<string, string>;
  tasks: { total: number; done: number; in_progress: number; blocked: number };
  followups: { completed: number; pending: number };
  conversionRate: number;
}

const STATUS_COLORS: Record<string, string> = {
  NEW: "#94a3b8",
  CONTACTED: "#06b6d4",
  QUALIFIED: "#8b5cf6",
  PROPOSAL_SENT: "#3b82f6",
  CONTRACT_SIGNED: "#f59e0b",
  DEPOSIT_RECEIVED: "#10b981",
  WON: "#059669",
  LOST: "#ef4444",
  COLD: "#64748b",
  WARM: "#fbbf24",
  INTENT: "#8b5cf6",
  CP: "#3b82f6",
  SITE_VISITED: "#06b6d4",
  CONVERTED: "#10b981",
  CLOSED: "#ef4444",
};

const TASK_COLORS = {
  Done: "#10b981",
  "In Progress": "#3b82f6",
  Blocked: "#ef4444",
  Todo: "#d1d5db",
};

export default function MemberDetailCharts({
  memberName,
  memberRole,
  leadsByStatus,
  statusLabels,
  tasks,
  followups,
  conversionRate,
}: MemberChartProps) {
  // Prepare lead status pie data
  const leadStatusData = Object.entries(leadsByStatus).map(([status, count]) => ({
    name: statusLabels[status] || status,
    value: count,
    color: STATUS_COLORS[status] || "#6366f1",
  }));

  // Prepare task bar data
  const taskData = [
    {
      name: "Task Status",
      Done: tasks.done,
      "In Progress": tasks.in_progress,
      Blocked: tasks.blocked,
      Todo: Math.max(0, tasks.total - tasks.done - tasks.in_progress - tasks.blocked),
    },
  ];

  // Prepare follow-up data
  const followupData = [
    {
      name: "Follow-ups",
      Completed: followups.completed,
      Pending: followups.pending,
    },
  ];

  // Prepare conversion funnel data (simplified)
  const conversionFunnelData = [
    { stage: "Total Leads", count: Object.values(leadsByStatus).reduce((a, b) => a + b, 0) },
    { stage: "WON", count: leadsByStatus["WON"] || 0 },
  ];

  return (
    <div>
      {/* Charts Row 1 - Pie Charts */}
      <div className={styles.chartsRow} style={{ gridTemplateColumns: "1fr 1fr" }}>
        {/* Lead Status Distribution */}
        <div className={styles.chartCard}>
          <p className={styles.chartTitle}>Lead Status Distribution</p>
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <Pie
                data={leadStatusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={90}
                dataKey="value"
              >
                {leadStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${value} leads`} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Task Completion Pie */}
        <div className={styles.chartCard}>
          <p className={styles.chartTitle}>Task Completion</p>
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <Pie
                data={[
                  { name: "Completed", value: tasks.done, fill: "#10b981" },
                  { name: "In Progress", value: tasks.in_progress, fill: "#3b82f6" },
                  { name: "Blocked", value: tasks.blocked, fill: "#ef4444" },
                  {
                    name: "Todo",
                    value: Math.max(0, tasks.total - tasks.done - tasks.in_progress - tasks.blocked),
                    fill: "#d1d5db",
                  },
                ]}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={90}
                dataKey="value"
              >
                {[
                  { name: "Completed", value: tasks.done, fill: "#10b981" },
                  { name: "In Progress", value: tasks.in_progress, fill: "#3b82f6" },
                  { name: "Blocked", value: tasks.blocked, fill: "#ef4444" },
                  {
                    name: "Todo",
                    value: Math.max(0, tasks.total - tasks.done - tasks.in_progress - tasks.blocked),
                    fill: "#d1d5db",
                  },
                ].map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${value} tasks`} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 - Bar Charts */}
      <div className={styles.chartsRow} style={{ gridTemplateColumns: "1fr 1fr" }}>
        {/* Task Status Bar Chart */}
        <div className={styles.chartCard}>
          <p className={styles.chartTitle}>Task Status Breakdown</p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={taskData}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#ebebeb" />
              <XAxis type="number" />
              <YAxis type="category" dataKey="name" width={90} />
              <Tooltip contentStyle={{ backgroundColor: "#fff", border: "1px solid #ebebeb" }} />
              <Legend />
              <Bar dataKey="Done" stackId="a" fill="#10b981" />
              <Bar dataKey="In Progress" stackId="a" fill="#3b82f6" />
              <Bar dataKey="Blocked" stackId="a" fill="#ef4444" />
              <Bar dataKey="Todo" stackId="a" fill="#d1d5db" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Follow-ups Status */}
        <div className={styles.chartCard}>
          <p className={styles.chartTitle}>Follow-ups Status</p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={followupData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ebebeb" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip contentStyle={{ backgroundColor: "#fff", border: "1px solid #ebebeb" }} />
              <Legend />
              <Bar dataKey="Completed" fill="#c9a84c" />
              <Bar dataKey="Pending" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 3 - Conversion Metrics */}
      <div className={styles.chartsRow} style={{ gridTemplateColumns: "1fr 1fr" }}>
        {/* Conversion Rate Card */}
        <div className={styles.chartCard}>
          <p className={styles.chartTitle}>Conversion Rate</p>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              height: 280,
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div
              style={{
                width: 160,
                height: 160,
                borderRadius: "50%",
                background: `conic-gradient(#c9a84c 0deg ${conversionRate * 3.6}deg, #ebebeb ${conversionRate * 3.6}deg)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
              }}
            >
              <div
                style={{
                  width: 140,
                  height: 140,
                  borderRadius: "50%",
                  background: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexDirection: "column",
                }}
              >
                <p
                  style={{
                    fontSize: 32,
                    fontWeight: 700,
                    margin: 0,
                    color: "#c9a84c",
                  }}
                >
                  {conversionRate}%
                </p>
                <p style={{ fontSize: 12, color: "#666", margin: 4 }}>
                  of leads converted
                </p>
              </div>
            </div>
            <p style={{ fontSize: 12, color: "#999", textAlign: "center", margin: 0 }}>
              {conversionRate > 20
                ? "Excellent performance!"
                : conversionRate > 10
                  ? "Good conversion rate"
                  : "Room for improvement"}
            </p>
          </div>
        </div>

        {/* Lead Funnel */}
        <div className={styles.chartCard}>
          <p className={styles.chartTitle}>Lead Funnel (Total → Won)</p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={conversionFunnelData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ebebeb" />
              <XAxis dataKey="stage" />
              <YAxis />
              <Tooltip contentStyle={{ backgroundColor: "#fff", border: "1px solid #ebebeb" }} />
              <Bar dataKey="count" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
