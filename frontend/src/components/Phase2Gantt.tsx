"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Gantt, ViewMode } from "gantt-task-react";
import "gantt-task-react/dist/index.css";
import { apiGet, apiPost, apiPatch, fetchWithAuth, API_BASE } from "@/lib/api";

interface Phase2Plan {
  id: string;
  name: string;
  start_date: string;          // YYYY-MM-DD
  end_date: string;
  progress: number;            // 0–100
  plan_type: "project" | "task" | "milestone";
  parent: string | null;
  dependencies: string[];
  order: number;
}

interface FormState {
  id?: string;
  name: string;
  start_date: string;
  end_date: string;
  progress: number;
  plan_type: "project" | "task" | "milestone";
  parent: string;              // "" for none
}

const EMPTY_FORM: FormState = {
  name: "",
  start_date: "",
  end_date: "",
  progress: 0,
  plan_type: "task",
  parent: "",
};

const Phase2Gantt: React.FC = () => {
  const [plans, setPlans] = useState<Phase2Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewMode>(ViewMode.Month);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet("/api/projects/phase2-plans/");
      if (res.ok) {
        const data = await res.json();
        setPlans(data.plans || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (plan: Phase2Plan) => {
    setForm({
      id: plan.id,
      name: plan.name,
      start_date: plan.start_date,
      end_date: plan.end_date,
      progress: plan.progress,
      plan_type: plan.plan_type,
      parent: plan.parent || "",
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      name: form.name,
      start_date: form.start_date,
      end_date: form.end_date,
      progress: Number(form.progress),
      plan_type: form.plan_type,
      parent: form.parent || null,
    };

    try {
      const res = form.id
        ? await apiPatch(`/api/projects/phase2-plans/${form.id}/`, payload)
        : await apiPost("/api/projects/phase2-plans/", payload);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setError(JSON.stringify(errData) || "Save failed");
        return;
      }
      setModalOpen(false);
      await loadPlans();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!form.id) return;
    if (!confirm(`Delete "${form.name}"? Child items will also be removed.`)) return;
    setSaving(true);
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/projects/phase2-plans/${form.id}/`, {
        method: "DELETE",
      });
      if (res.ok || res.status === 204) {
        setModalOpen(false);
        await loadPlans();
      }
    } finally {
      setSaving(false);
    }
  };

  // Map our Phase2Plan rows to the shape gantt-task-react expects
  const ganttTasks = plans.map((p) => ({
    id: p.id,
    name: p.name,
    start: new Date(p.start_date),
    end: new Date(p.end_date),
    progress: p.progress,
    type: p.plan_type,
    dependencies: p.dependencies || [],
    project: p.parent || undefined,
    styles: {
      backgroundColor: p.plan_type === "milestone" ? "#c9a84c" : p.plan_type === "project" ? "#333333" : "#888888",
      backgroundSelectedColor: "#c9a84c",
      progressColor: "#c9a84c",
      progressSelectedColor: "#c9a84c",
    },
  }));

  return (
    <div style={{ width: "100%", background: "#ffffff", padding: 24, borderRadius: 12, boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontFamily: "Cormorant Garamond, serif", color: "#333" }}>
            Phase 2 Roadmap
          </h2>
          <p style={{ color: "#666", margin: "4px 0 0", fontSize: 13 }}>
            Click any bar to edit. Use "+ Add Plan" to create new items.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button onClick={() => setView(ViewMode.Week)} style={btnStyle(view === ViewMode.Week)}>Week</button>
          <button onClick={() => setView(ViewMode.Month)} style={btnStyle(view === ViewMode.Month)}>Month</button>
          <button onClick={openCreate} style={{ ...btnStyle(true), background: "#c9a84c", color: "#fff", borderColor: "#c9a84c" }}>
            + Add Plan
          </button>
        </div>
      </div>

      {/* Gantt */}
      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: "#999" }}>Loading roadmap…</div>
      ) : ganttTasks.length === 0 ? (
        <div style={{ padding: 40, textAlign: "center", color: "#999" }}>
          No plans yet. Click <strong>+ Add Plan</strong> to create your first item.
        </div>
      ) : (
        <div style={{ overflow: "auto" }}>
          <Gantt
            tasks={ganttTasks}
            viewMode={view}
            onDateChange={() => {}}
            onDoubleClick={(task) => {
              const plan = plans.find((p) => p.id === task.id);
              if (plan) openEdit(plan);
            }}
            onClick={(task) => {
              const plan = plans.find((p) => p.id === task.id);
              if (plan) openEdit(plan);
            }}
          />
        </div>
      )}

      {/* Plan list under the chart for quick edit/delete */}
      {plans.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h3 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: "0.1em", color: "#666", marginBottom: 12 }}>
            All Plans
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {plans.map((p) => (
              <button
                key={p.id}
                onClick={() => openEdit(p)}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "10px 14px", border: "1px solid #eaeaea",
                  borderRadius: 8, background: "#fff", cursor: "pointer",
                  textAlign: "left", fontSize: 13,
                }}
              >
                <span style={{
                  display: "inline-block", width: 10, height: 10, borderRadius: "50%",
                  background: p.plan_type === "milestone" ? "#c9a84c" : p.plan_type === "project" ? "#333" : "#888",
                  flexShrink: 0,
                }} />
                <span style={{ flex: 1, color: "#333" }}>{p.name}</span>
                <span style={{ color: "#999", fontSize: 12 }}>
                  {p.start_date} → {p.end_date}
                </span>
                <span style={{ color: "#c9a84c", fontWeight: 600, fontSize: 12 }}>{p.progress}%</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div style={modalOverlayStyle} onClick={() => !saving && setModalOpen(false)}>
          <form onSubmit={handleSave} style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 16px", fontFamily: "Cormorant Garamond, serif" }}>
              {form.id ? "Edit Plan" : "Add Plan"}
            </h3>

            <Field label="Name">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={inputStyle} />
            </Field>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Start date">
                <input required type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} style={inputStyle} />
              </Field>
              <Field label="End date">
                <input required type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} style={inputStyle} />
              </Field>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Type">
                <select value={form.plan_type} onChange={(e) => setForm({ ...form, plan_type: e.target.value as FormState["plan_type"] })} style={inputStyle}>
                  <option value="task">Task</option>
                  <option value="project">Project (parent row)</option>
                  <option value="milestone">Milestone</option>
                </select>
              </Field>
              <Field label="Progress (%)">
                <input type="number" min={0} max={100} value={form.progress} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} style={inputStyle} />
              </Field>
            </div>

            <Field label="Parent (group under)">
              <select value={form.parent} onChange={(e) => setForm({ ...form, parent: e.target.value })} style={inputStyle}>
                <option value="">— None —</option>
                {plans
                  .filter((p) => p.plan_type === "project" && p.id !== form.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
              </select>
            </Field>

            {error && (
              <div style={{ color: "#c0392b", fontSize: 13, marginTop: 8 }}>{error}</div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20, gap: 8 }}>
              <div>
                {form.id && (
                  <button type="button" onClick={handleDelete} disabled={saving} style={{ ...btnStyle(false), color: "#c0392b", borderColor: "#c0392b" }}>
                    Delete
                  </button>
                )}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={() => setModalOpen(false)} disabled={saving} style={btnStyle(false)}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} style={{ ...btnStyle(true), background: "#c9a84c", color: "#fff", borderColor: "#c9a84c" }}>
                  {saving ? "Saving…" : form.id ? "Save" : "Create"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

/* ─── small helpers ──────────────────────────────────────────────────────── */

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <label style={{ display: "block", marginBottom: 12 }}>
    <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#666", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>{label}</span>
    {children}
  </label>
);

const inputStyle: React.CSSProperties = {
  width: "100%", padding: "8px 10px", border: "1px solid #ddd", borderRadius: 6, fontSize: 14, fontFamily: "Inter, sans-serif",
};

const btnStyle = (active: boolean): React.CSSProperties => ({
  padding: "8px 16px", fontSize: 13, fontWeight: 500, borderRadius: 6, cursor: "pointer",
  background: active ? "#333" : "#fff", color: active ? "#fff" : "#333",
  border: `1px solid ${active ? "#333" : "#ddd"}`,
});

const modalOverlayStyle: React.CSSProperties = {
  position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex",
  alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16,
};

const modalStyle: React.CSSProperties = {
  background: "#fff", borderRadius: 12, padding: 24, width: "100%", maxWidth: 480,
  boxShadow: "0 20px 60px rgba(0,0,0,0.3)", maxHeight: "90vh", overflowY: "auto",
};

export default Phase2Gantt;
