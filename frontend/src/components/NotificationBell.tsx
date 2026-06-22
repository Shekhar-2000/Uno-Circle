"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { apiGet, apiPatch, apiPost, isAuthenticated, isStaffUser } from "@/lib/api";

interface Notification {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export default function NotificationBell() {
  const router = useRouter();
  const [items, setItems] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    if (!isAuthenticated() || !isStaffUser()) return;
    try {
      const res = await apiGet("/api/leads/api/notifications/");
      if (res.ok) {
        const data = await res.json();
        setItems(Array.isArray(data) ? data : data.results || []);
      }
    } catch {}
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);   // poll every 30s
    return () => clearInterval(id);
  }, []);

  // Close on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const unread = items.filter((n) => !n.is_read).length;

  const markRead = async (id: string) => {
    await apiPatch(`/api/leads/api/notifications/${id}/`, { is_read: true });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const markAll = async () => {
    await apiPost("/api/leads/notifications/mark-all-read/", {});
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  return (
    <div ref={wrapperRef} style={{ position: "relative" }}>
      <button
        onClick={() => setOpen(!open)}
        title="Notifications"
        style={{
          width: 36, height: 36, borderRadius: 6, border: "none",
          background: "#f9f9f9", color: "#666", cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          position: "relative",
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
        {unread > 0 && (
          <span style={{
            position: "absolute", top: 2, right: 2,
            minWidth: 16, height: 16, padding: "0 4px",
            background: "#c9a84c", color: "#fff",
            borderRadius: 10, fontSize: 10, fontWeight: 700,
            display: "flex", alignItems: "center", justifyContent: "center",
            border: "2px solid #fff",
          }}>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div style={{
          position: "absolute", right: 0, top: 44, width: 340,
          background: "#fff", border: "1px solid #ece4d0", borderRadius: 10,
          boxShadow: "0 12px 32px rgba(0,0,0,0.12)", zIndex: 100,
          maxHeight: 480, overflowY: "auto",
        }}>
          <div style={{ padding: "12px 16px", borderBottom: "1px solid #f5efe2", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ color: "#333", fontSize: 13 }}>Notifications</strong>
            {unread > 0 && (
              <button onClick={markAll} style={{ background: "none", border: "none", color: "#c9a84c", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                Mark all read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <div style={{ padding: 32, textAlign: "center", color: "#999", fontSize: 13 }}>
              No notifications
            </div>
          ) : (
            items.slice(0, 10).map((n) => (
              <div
                key={n.id}
                onClick={() => !n.is_read && markRead(n.id)}
                style={{
                  padding: "12px 16px", borderBottom: "1px solid #f5efe2",
                  background: n.is_read ? "#fff" : "#fcf7eb",
                  cursor: n.is_read ? "default" : "pointer",
                }}
              >
                <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                  <div style={{
                    width: 6, height: 6, borderRadius: "50%", marginTop: 6, flexShrink: 0,
                    background: n.is_read ? "transparent" : "#c9a84c",
                  }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#333" }}>{n.title}</div>
                    <div style={{ fontSize: 12, color: "#666", marginTop: 2, lineHeight: 1.4 }}>{n.message}</div>
                    <div style={{ fontSize: 10, color: "#999", marginTop: 4 }}>
                      {new Date(n.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
          <div
            onClick={() => { setOpen(false); router.push("/notifications"); }}
            style={{ padding: "12px 16px", textAlign: "center", color: "#c9a84c", fontSize: 12, fontWeight: 600, cursor: "pointer", borderTop: "1px solid #f5efe2" }}
          >
            See all
          </div>
        </div>
      )}
    </div>
  );
}
