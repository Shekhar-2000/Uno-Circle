"use client";

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";
import styles from "../app/admin/page.module.css";

interface TeamPerfData {
  id: number;
  name: string;
  role: string;
  leads: { total: number; new_in_range: number; by_status: Record<string, number>; converted: number; conversion_rate: number };
  tasks: { total: number; done: number; in_progress: number; blocked: number; overdue: number };
  followups: { completed_in_range: number; upcoming_7days: number };
  site_updates: { total: number; in_range: number };
}

interface Props {
  data: TeamPerfData[];
  statusLabels: Record<string, string>;
}

export default function TeamPerformanceCharts({ data, statusLabels }: Props) {
  return (
    <>
      {/* Charts Row 1 */}
      <div className={`${styles.chartsRow} ${styles.chartsRow3}`}>
        {/* Leads Chart */}
        <div className={styles.chartCard}>
          <p className={styles.chartTitle}>Leads by Member</p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.map(m => ({ name: m.name.split(" ")[0], "Total Leads": m.leads.total, "Won": m.leads.converted }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ebebeb" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip contentStyle={{ backgroundColor: "#fff", border: "1px solid #ebebeb" }} />
              <Legend />
              <Bar dataKey="Total Leads" fill="#d1d5db" />
              <Bar dataKey="Won" fill="#c9a84c" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status Pie */}
        <div className={styles.chartCard}>
          <p className={styles.chartTitle}>Lead Status</p>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={(() => {
                  const map: Record<string, number> = {};
                  data.forEach(m => Object.entries(m.leads.by_status).forEach(([s, c]) => { map[s] = (map[s] || 0) + c; }));
                  return Object.entries(map).map(([s, c]) => ({ name: statusLabels[s] || s, value: c }));
                })()}
                cx="50%" cy="50%" labelLine={false} label={({ name, value }) => `${name}: ${value}`}
                outerRadius={80} dataKey="value"
              >
                {["#94a3b8","#f59e0b","#8b5cf6","#3b82f6","#06b6d4","#10b981","#ef4444"].map((c, i) => <Cell key={i} fill={c} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Tasks Chart */}
        <div className={styles.chartCard}>
          <p className={styles.chartTitle}>Tasks</p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.map(m => ({ name: m.name.split(" ")[0], Done: m.tasks.done, "In Progress": m.tasks.in_progress, Blocked: m.tasks.blocked, Todo: m.tasks.total - m.tasks.done - m.tasks.in_progress - m.tasks.blocked }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ebebeb" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip contentStyle={{ backgroundColor: "#fff", border: "1px solid #ebebeb" }} />
              <Legend />
              <Bar dataKey="Done" stackId="a" fill="#10b981" />
              <Bar dataKey="In Progress" stackId="a" fill="#3b82f6" />
              <Bar dataKey="Blocked" stackId="a" fill="#ef4444" />
              <Bar dataKey="Todo" stackId="a" fill="#d1d5db" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className={`${styles.chartsRow} ${styles.chartsRow2}`}>
        <div className={styles.chartCard}>
          <p className={styles.chartTitle}>Site Updates</p>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.map(m => ({ name: m.name.split(" ")[0], Updates: m.site_updates.in_range }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ebebeb" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip contentStyle={{ backgroundColor: "#fff", border: "1px solid #ebebeb" }} />
              <Bar dataKey="Updates" fill="#c9a84c" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className={styles.chartCard}>
          <p className={styles.chartTitle}>Follow-ups</p>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.map(m => ({ name: m.name.split(" ")[0], Completed: m.followups.completed_in_range, Upcoming: m.followups.upcoming_7days }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ebebeb" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip contentStyle={{ backgroundColor: "#fff", border: "1px solid #ebebeb" }} />
              <Legend />
              <Bar dataKey="Completed" fill="#c9a84c" />
              <Bar dataKey="Upcoming" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
}
