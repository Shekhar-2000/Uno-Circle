"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, apiGet, getAccessToken, getUserName, getTeamRole } from "@/lib/api";
import Sidebar from "@/components/Sidebar";
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import styles from "./page.module.css";

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }

    const fetchDashboard = async () => {
      try {
        const res = await apiGet("/api/leads/dashboard/");
        if (!res.ok) {
          throw new Error("Failed to load dashboard");
        }
        const json = await res.json();
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading dashboard");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [router]);

  if (loading) {
    return (
      <div className={styles.container}>
        <Sidebar userName={getUserName()} teamRole={getTeamRole()} />
        <div className={styles.main}>
          <div className={styles.loading}>Loading dashboard...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <Sidebar userName={getUserName()} teamRole={getTeamRole()} />
        <div className={styles.main}>
          <div className={styles.error}>{error}</div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={styles.container}>
        <Sidebar userName={getUserName()} teamRole={getTeamRole()} />
        <div className={styles.main}>
          <div className={styles.error}>No data available</div>
        </div>
      </div>
    );
  }

  const kpis = data.kpis || {};
  const leadTrend = data.lead_trend || [];
  const statusBreakdown = data.status_breakdown || [];
  const recentActivity = data.recent_activity || [];
  const topPerformers = data.top_performers || [];

  const COLORS = ["#c9a84c", "#333333", "#f2f2f2", "#999999", "#cccccc"];

  return (
    <div className={styles.container}>
      <Sidebar userName={getUserName()} teamRole={getTeamRole()} />

      <main className={styles.main}>
        <div className={styles.header}>
          <h1>Dashboard</h1>
          <p className={styles.subtitle}>Real-time CRM metrics and team performance</p>
        </div>

        {/* KPI Cards */}
        <section className={styles.kpiSection}>
          <div className={styles.kpiGrid}>
            <div className={styles.kpiCard}>
              <div className={styles.kpiIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="2" x2="12" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
              </div>
              <div className={styles.kpiContent}>
                <div className={styles.kpiValue}>{kpis.total_leads || 0}</div>
                <div className={styles.kpiLabel}>Total Leads</div>
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/><circle cx="12" cy="2" r="1"/></svg>
              </div>
              <div className={styles.kpiContent}>
                <div className={styles.kpiValue}>{kpis.new_this_week || 0}</div>
                <div className={styles.kpiLabel}>New This Week</div>
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 17"/><polyline points="17 6 23 6 23 12"/></svg>
              </div>
              <div className={styles.kpiContent}>
                <div className={styles.kpiValue}>{kpis.conversion_rate || 0}%</div>
                <div className={styles.kpiLabel}>Conversion Rate</div>
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              </div>
              <div className={styles.kpiContent}>
                <div className={styles.kpiValue}>{kpis.active_projects || 0}</div>
                <div className={styles.kpiLabel}>Active Projects</div>
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="1"/><path d="M19.07 4.93a10 10 0 0 0-14.14 0M15.58 8.42a6 6 0 0 0-7.16 0M12 2v6m6 6h6M6 12H0"/></svg>
              </div>
              <div className={styles.kpiContent}>
                <div className={styles.kpiValue}>₹{(kpis.revenue_pipeline / 100000).toFixed(1)}L</div>
                <div className={styles.kpiLabel}>Revenue Pipeline</div>
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <div className={styles.kpiContent}>
                <div className={styles.kpiValue}>{kpis.overdue_tasks || 0}</div>
                <div className={styles.kpiLabel}>Overdue Tasks</div>
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              </div>
              <div className={styles.kpiContent}>
                <div className={styles.kpiValue}>{kpis.follow_ups_today || 0}</div>
                <div className={styles.kpiLabel}>Follow-ups Today</div>
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiIcon}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>
              <div className={styles.kpiContent}>
                <div className={styles.kpiValue}>{kpis.team_size || 0}</div>
                <div className={styles.kpiLabel}>Team Size</div>
              </div>
            </div>
          </div>
        </section>

        {/* Charts Section */}
        <section className={styles.chartsSection}>
          {/* Lead Trend */}
          <div className={styles.chartCard}>
            <h2>Lead Trend (7 Days)</h2>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={leadTrend}>
                <defs>
                  <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c9a84c" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#c9a84c" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f2f2f2" />
                <XAxis dataKey="date" stroke="#999999" style={{ fontSize: 12 }} />
                <YAxis stroke="#999999" style={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ background: "#ffffff", border: "1px solid #f2f2f2", borderRadius: "6px" }}
                  formatter={(value) => [`${value} leads`, "Count"]}
                />
                <Area type="monotone" dataKey="count" stroke="#c9a84c" fillOpacity={1} fill="url(#colorTrend)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Status Breakdown */}
          <div className={styles.chartCard}>
            <h2>Status Breakdown</h2>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ status, count }) => `${status}: ${count}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {statusBreakdown.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value} leads`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Bottom Section */}
        <section className={styles.bottomSection}>
          {/* Recent Activity */}
          <div className={styles.activityCard}>
            <h2>Recent Activity</h2>
            <div className={styles.activityList}>
              {recentActivity.length > 0 ? (
                recentActivity.map((activity, idx) => (
                  <div key={idx} className={styles.activityItem}>
                    <div className={styles.activityDot}></div>
                    <div className={styles.activityContent}>
                      <div className={styles.activityText}>{activity.text}</div>
                      <div className={styles.activityMeta}>
                        <span>{activity.user}</span>
                        <span className={styles.dot}>•</span>
                        <span>{new Date(activity.time).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className={styles.empty}>No recent activity</p>
              )}
            </div>
          </div>

          {/* Top Performers */}
          <div className={styles.performersCard}>
            <h2>Top Performers</h2>
            <div className={styles.performersList}>
              {topPerformers.length > 0 ? (
                topPerformers.map((performer, idx) => (
                  <div key={idx} className={styles.performerItem}>
                    <div className={styles.performerRank}>#{idx + 1}</div>
                    <div className={styles.performerInfo}>
                      <div className={styles.performerName}>{performer.name}</div>
                      <div className={styles.performerStats}>
                        {performer.leads} leads • {performer.conversion}% conversion
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className={styles.empty}>No performer data</p>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
