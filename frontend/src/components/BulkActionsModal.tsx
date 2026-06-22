"use client";

import { useEffect, useState } from "react";
import { apiGet, apiPost } from "@/lib/api";

interface Lead {
  id: string;
  name: string;
  status: string;
  assigned_to_name?: string;
}

interface TeamMember {
  id: number;
  user_name?: string;
  user__username?: string;
  name?: string;
  role: string;
}

interface Props {
  onClose: () => void;
  onDone?: () => void;
}

const STATUS_OPTIONS = ["COLD", "WARM", "INTENT", "CP", "SITE_VISITED", "WON", "LOST", "CONVERTED"];

export default function BulkActionsModal({ onClose, onDone }: Props) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [action, setAction] = useState<"assign" | "status" | "delete">("assign");
  const [assignTo, setAssignTo] = useState<string>("");
  const [newStatus, setNewStatus] = useState<string>("WARM");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string>("");

  useEffect(() => {
    (async () => {
      try {
        const [leadRes, teamRes] = await Promise.all([
          apiGet("/api/leads/list/"),
          apiGet("/api/leads/team/"),
        ]);
        if (leadRes.ok) {
          const d = await leadRes.json();
          setLeads(d.leads || []);
        }
        if (teamRes.ok) {
          const d = await teamRes.json();
          setTeam(d.team || []);
        }
      } catch {}
    })();
  }, []);

  const toggle = (id: string) =>
    setSelected((p) => {
      const next = new Set(p);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((l) => l.id)));
  };

  const run = async () => {
    if (selected.size === 0) {
      setMsg("Pick at least one lead first.");
      return;
    }
    setBusy(true);
    setMsg("");
    const ids = Array.from(selected);
    try {
      let res;
      if (action === "assign") {
        res = await apiPost("/api/leads/bulk-assign/", { ids, assigned_to: assignTo ? Number(assignTo) : null });
      } else if (action === "status") {
        res = await apiPost("/api/leads/bulk-status/", { ids, status: newStatus });
      } else {
        if (!confirm(`Delete ${ids.length} lead(s)? This cannot be undone.`)) {
          setBusy(false);
          return;
        }
        res = await apiPost("/api/leads/bulk-delete/", { ids });
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMsg(JSON.stringify(err));
      } else {
        const data = await res.json();
        setMsg(`✓ ${data.updated || data.deleted || 0} lead(s) updated`);
        setSelected(new Set());
        onDone?.();
      }
    } finally {
      setBusy(false);
    }
  };

  const filtered = leads.filter((l) =>
    !search || l.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={overlay} onClick={() => !busy && onClose()}>
      <div style={modal} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontFamily: "Cormorant Garamond, serif", fontSize: 22 }}>Bulk Actions</h3>
            <p style={{ color: "#666", fontSize: 13, marginTop: 4 }}>
              Pick leads, choose an action, run it on all of them at once.
            </p>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#999" }}>×</button>
        </div>

        {/* Action selector */}
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <ActionTab active={action === "assign"} onClick={() => setAction("assign")}>Assign</ActionTab>
          <ActionTab active={action === "status"} onClick={() => setAction("status")}>Change status</ActionTab>
          <ActionTab active={action === "delete"} onClick={() => setAction("delete")}>Delete</ActionTab>
        </div>

        {/* Action params */}
        <div style={{ padding: 14, background: "#fcf7eb", borderRadius: 8, marginBottom: 14, border: "1px solid #efe5cc" }}>
          {action === "assign" && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#666" }}>Assign to team member</label>
              <select value={assignTo} onChange={(e) => setAssignTo(e.target.value)} style={{ ...input, marginTop: 4 }}>
                <option value="">— Unassigned —</option>
                {team.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.user_name || t.user__username || t.name || `Member #${t.id}`} ({t.role})
                  </option>
                ))}
              </select>
            </div>
          )}
          {action === "status" && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#666" }}>New status</label>
              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} style={{ ...input, marginTop: 4 }}>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}
          {action === "delete" && (
            <div style={{ color: "#c0392b", fontSize: 13 }}>
              ⚠ Selected leads will be permanently deleted. This cannot be undone.
            </div>
          )}
        </div>

        {/* Search + select all */}
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter leads…"
            style={{ ...input, flex: 1 }}
          />
          <button onClick={toggleAll} style={ghost}>
            {selected.size === filtered.length && filtered.length > 0 ? "Clear all" : "Select all"}
          </button>
        </div>

        <div style={{ fontSize: 12, color: "#888", marginBottom: 8 }}>
          {selected.size} of {filtered.length} selected
        </div>

        {/* Lead list */}
        <div style={{ maxHeight: 320, overflowY: "auto", border: "1px solid #ece4d0", borderRadius: 6 }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 24, textAlign: "center", color: "#999" }}>No leads match.</div>
          ) : (
            filtered.map((l) => (
              <label
                key={l.id}
                style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "10px 14px",
                  borderBottom: "1px solid #f5efe2", cursor: "pointer", fontSize: 13,
                  background: selected.has(l.id) ? "#fcf7eb" : "#fff",
                }}
              >
                <input type="checkbox" checked={selected.has(l.id)} onChange={() => toggle(l.id)} />
                <span style={{ flex: 1, color: "#333" }}>{l.name}</span>
                <span style={{ fontSize: 11, color: "#888" }}>{l.status}</span>
              </label>
            ))
          )}
        </div>

        {msg && (
          <div style={{ marginTop: 12, fontSize: 13, color: msg.startsWith("✓") ? "#2e7d32" : "#c0392b" }}>{msg}</div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
          <button onClick={onClose} disabled={busy} style={ghost}>Close</button>
          <button onClick={run} disabled={busy || selected.size === 0} style={{ ...primary, opacity: busy || selected.size === 0 ? 0.5 : 1 }}>
            {busy ? "Running…" : `Run on ${selected.size} lead${selected.size === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>
    </div>
  );
}

const ActionTab = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    onClick={onClick}
    style={{
      padding: "8px 16px", fontSize: 13, fontWeight: 600,
      background: active ? "#c9a84c" : "#fff", color: active ? "#fff" : "#666",
      border: `1px solid ${active ? "#c9a84c" : "#ddd"}`, borderRadius: 6, cursor: "pointer",
    }}
  >
    {children}
  </button>
);

const input: React.CSSProperties = { width: "100%", padding: "8px 12px", border: "1px solid #ddd", borderRadius: 6, fontSize: 14, background: "#fff" };
const primary: React.CSSProperties = { padding: "10px 18px", background: "#c9a84c", color: "#fff", border: "none", borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: "pointer" };
const ghost: React.CSSProperties = { padding: "10px 18px", background: "#fff", color: "#333", border: "1px solid #ddd", borderRadius: 6, fontSize: 13, fontWeight: 500, cursor: "pointer" };
const overlay: React.CSSProperties = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 };
const modal: React.CSSProperties = { background: "#fff", borderRadius: 12, padding: 24, width: "100%", maxWidth: 600, boxShadow: "0 20px 60px rgba(0,0,0,0.3)", maxHeight: "92vh", overflowY: "auto", display: "flex", flexDirection: "column" };
