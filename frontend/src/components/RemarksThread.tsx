"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, apiPost, getUserName } from "@/lib/api";

interface Remark {
  id: string;
  lead: string;
  text: string;
  created_by: number | null;
  created_at: string;
  // serializer may include `created_by_name` — fall back to "Unknown" if missing
  created_by_name?: string;
}

interface Props {
  leadId: string;
}

export default function RemarksThread({ leadId }: Props) {
  const [remarks, setRemarks] = useState<Remark[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!leadId) return;
    setLoading(true);
    try {
      const res = await apiGet(`/api/leads/api/remarks/?lead=${leadId}`);
      if (res.ok) {
        const data = await res.json();
        const list: Remark[] = Array.isArray(data) ? data : data.results || [];
        setRemarks(list);
      }
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSaving(true);
    try {
      const res = await apiPost("/api/leads/api/remarks/", { lead: leadId, text: text.trim() });
      if (res.ok) {
        setText("");
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h4 style={{ margin: "0 0 12px", fontSize: 12, textTransform: "uppercase", letterSpacing: "0.1em", color: "#666", fontWeight: 700 }}>
        Remarks ({remarks.length})
      </h4>

      <form onSubmit={add} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a remark…"
          style={{ flex: 1, padding: "8px 12px", border: "1px solid #ddd", borderRadius: 6, fontSize: 13 }}
          disabled={saving}
        />
        <button type="submit" disabled={saving || !text.trim()} style={{
          padding: "8px 14px", background: "#c9a84c", color: "#fff",
          border: "none", borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: "pointer",
          opacity: saving || !text.trim() ? 0.5 : 1,
        }}>
          {saving ? "…" : "Post"}
        </button>
      </form>

      {loading && remarks.length === 0 ? (
        <div style={{ color: "#999", fontSize: 13 }}>Loading…</div>
      ) : remarks.length === 0 ? (
        <div style={{ color: "#999", fontSize: 13, fontStyle: "italic" }}>No remarks yet.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {remarks.map((r) => (
            <div key={r.id} style={{
              padding: 12, background: "#fafafa", borderLeft: "3px solid #c9a84c",
              borderRadius: 6,
            }}>
              <div style={{ fontSize: 13, color: "#333", marginBottom: 6, whiteSpace: "pre-wrap" }}>
                {r.text}
              </div>
              <div style={{ fontSize: 11, color: "#888", display: "flex", gap: 8 }}>
                <span style={{ fontWeight: 600 }}>{r.created_by_name || (r.created_by ? `User ${r.created_by}` : "Unknown")}</span>
                <span>•</span>
                <span>{new Date(r.created_at).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
