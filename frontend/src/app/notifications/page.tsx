"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  apiGet, apiPost, apiPatch,
  isAuthenticated, isStaffUser, getUserName, getTeamRole,
} from "@/lib/api";
import Sidebar from "@/components/Sidebar";

interface Notification {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet("/api/leads/api/notifications/");
      if (res.ok) {
        const data = await res.json();
        setItems(Array.isArray(data) ? data : data.results || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated() || !isStaffUser()) {
      router.replace("/login");
      return;
    }
    load();
  }, [router, load]);

  const markRead = async (id: string) => {
    await apiPatch(`/api/leads/api/notifications/${id}/`, { is_read: true });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const markAllRead = async () => {
    await apiPost("/api/leads/notifications/mark-all-read/", {});
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const unreadCount = items.filter((n) => !n.is_read).length;

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#fafafa" }}>
      <Sidebar userName={getUserName() || "Admin"} teamRole={getTeamRole() || "MANAGER"} />

      <main style={{ marginLeft: 220, flex: 1, padding: "32px 40px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: "Cormorant Garamond, serif", fontSize: 32, color: "#333" }}>Notifications</h1>
            <p style={{ color: "#666", marginTop: 4, fontSize: 14 }}>
              {unreadCount > 0 ? `${unreadCount} unread message${unreadCount === 1 ? "" : "s"}` : "You're all caught up."}
            </p>
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead} style={ghostBtn}>Mark all as read</button>
          )}
        </div>

        <div style={{ background: "#fff", borderRadius: 10, border: "1px solid #ece4d0", overflow: "hidden" }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: "#999" }}>Loading…</div>
          ) : items.length === 0 ? (
            <div style={{ padding: 60, textAlign: "center", color: "#999" }}>
              <div style={{ fontSize: 48, color: "#ddd", marginBottom: 12 }}>🔔</div>
              No notifications yet.
            </div>
          ) : (
            items.map((n) => (
              <div
                key={n.id}
                onClick={() => !n.is_read && markRead(n.id)}
                style={{
                  display: "flex", gap: 14, padding: 18, borderBottom: "1px solid #f5efe2",
                  background: n.is_read ? "#fff" : "#fcf7eb", cursor: n.is_read ? "default" : "pointer",
                }}
              >
                <div style={{
                  width: 8, height: 8, borderRadius: "50%", marginTop: 8, flexShrink: 0,
                  background: n.is_read ? "transparent" : "#c9a84c",
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <strong style={{ color: "#333", fontSize: 14 }}>{n.title}</strong>
                    <span style={{ color: "#999", fontSize: 12 }}>
                      {new Date(n.created_at).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ color: "#555", fontSize: 13, lineHeight: 1.5 }}>{n.message}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}

const ghostBtn: React.CSSProperties = { padding: "10px 18px", fontSize: 13, fontWeight: 500, borderRadius: 6, cursor: "pointer", background: "#fff", color: "#333", border: "1px solid #ddd" };
