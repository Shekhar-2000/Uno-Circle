"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  apiGet, apiPost, apiPatch, fetchWithAuth, API_BASE,
  isAuthenticated, isStaffUser, getUserName, getTeamRole, isManager,
} from "@/lib/api";
import Sidebar from "@/components/Sidebar";

type UnitStatus = "AVAILABLE" | "SOLD" | "RESERVED" | "BLOCKED";
type UnitType = "PLOT" | "VILLA" | "APARTMENT";

interface InventoryUnit {
  id: string;
  project: string;
  unit_number: string;
  status: UnitStatus;
  size_sqft: string | null;
  unit_type: UnitType;
  price: string | null;
  sold_to: string | null;
  sold_at: string | null;
  created_at: string;
  updated_at: string;
}

interface FormState {
  id?: string;
  project: string;
  unit_number: string;
  status: UnitStatus;
  size_sqft: string;
  unit_type: UnitType;
  price: string;
}

const EMPTY: FormState = {
  project: "",
  unit_number: "",
  status: "AVAILABLE",
  size_sqft: "",
  unit_type: "PLOT",
  price: "",
};

const STATUS_COLORS: Record<UnitStatus, { bg: string; fg: string }> = {
  AVAILABLE: { bg: "#e8f5e9", fg: "#2e7d32" },
  SOLD: { bg: "#fff3e0", fg: "#e65100" },
  RESERVED: { bg: "#fff8e1", fg: "#a8862f" },
  BLOCKED: { bg: "#fbe9e7", fg: "#c0392b" },
};

export default function InventoryPage() {
  const router = useRouter();
  const [units, setUnits] = useState<InventoryUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet("/api/leads/api/inventory/");
      if (res.ok) {
        const data = await res.json();
        setUnits(Array.isArray(data) ? data : data.results || []);
      }
    } catch (e) {
      console.error(e);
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

  const openCreate = () => {
    setForm(EMPTY);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (u: InventoryUnit) => {
    setForm({
      id: u.id,
      project: u.project,
      unit_number: u.unit_number,
      status: u.status,
      size_sqft: u.size_sqft || "",
      unit_type: u.unit_type,
      price: u.price || "",
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      project: form.project,
      unit_number: form.unit_number,
      status: form.status,
      unit_type: form.unit_type,
      size_sqft: form.size_sqft ? Number(form.size_sqft) : null,
      price: form.price ? Number(form.price) : null,
    };
    try {
      const res = form.id
        ? await apiPatch(`/api/leads/api/inventory/${form.id}/`, payload)
        : await apiPost("/api/leads/api/inventory/", payload);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(JSON.stringify(err));
        return;
      }
      setModalOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!form.id || !confirm(`Delete unit ${form.unit_number}?`)) return;
    setSaving(true);
    try {
      const res = await fetchWithAuth(`${API_BASE}/api/leads/api/inventory/${form.id}/`, { method: "DELETE" });
      if (res.ok || res.status === 204) {
        setModalOpen(false);
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  const projects = Array.from(new Set(units.map((u) => u.project))).filter(Boolean);
  const filtered = units.filter((u) =>
    (!projectFilter || u.project === projectFilter) &&
    (!statusFilter || u.status === statusFilter)
  );

  const counts: Record<UnitStatus, number> = {
    AVAILABLE: 0, SOLD: 0, RESERVED: 0, BLOCKED: 0,
  };
  units.forEach((u) => { counts[u.status] = (counts[u.status] || 0) + 1; });

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#fafafa" }}>
      <Sidebar userName={getUserName() || "Admin"} teamRole={getTeamRole() || "MANAGER"} />

      <main style={{ marginLeft: 220, flex: 1, padding: "32px 40px", maxWidth: "100%" }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: "Cormorant Garamond, serif", fontSize: 32, color: "#333" }}>Inventory</h1>
            <p style={{ color: "#666", marginTop: 4, fontSize: 14 }}>
              Track every unit across your projects — Available, Sold, Reserved, Blocked.
            </p>
          </div>
          {isManager() && (
            <button onClick={openCreate} style={primaryBtn}>+ Add Unit</button>
          )}
        </div>

        {/* Status summary cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
          {(Object.keys(counts) as UnitStatus[]).map((s) => (
            <div key={s} style={{ background: "#fff", padding: 18, borderRadius: 10, border: "1px solid #ece4d0" }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: STATUS_COLORS[s].fg, textTransform: "uppercase" }}>{s}</div>
              <div style={{ fontSize: 32, fontFamily: "Cormorant Garamond, serif", color: "#333", marginTop: 4 }}>{counts[s]}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
          <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} style={inputStyle}>
            <option value="">All projects</option>
            {projects.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={inputStyle}>
            <option value="">All statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="SOLD">Sold</option>
            <option value="RESERVED">Reserved</option>
            <option value="BLOCKED">Blocked</option>
          </select>
        </div>

        {/* Table */}
        <div style={{ background: "#fff", borderRadius: 10, border: "1px solid #ece4d0", overflow: "hidden" }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: "#999" }}>Loading…</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "#999" }}>
              No units yet. Click <strong>+ Add Unit</strong> to add the first one.
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#fafafa", borderBottom: "1px solid #ece4d0" }}>
                  <Th>Project</Th><Th>Unit #</Th><Th>Type</Th><Th>Size</Th><Th>Price</Th><Th>Status</Th><Th></Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} style={{ borderBottom: "1px solid #f5efe2" }}>
                    <Td>{u.project}</Td>
                    <Td><strong>{u.unit_number}</strong></Td>
                    <Td>{u.unit_type}</Td>
                    <Td>{u.size_sqft ? `${u.size_sqft} sqft` : "—"}</Td>
                    <Td>{u.price ? `₹${Number(u.price).toLocaleString("en-IN")}` : "—"}</Td>
                    <Td>
                      <span style={{
                        padding: "4px 10px", borderRadius: 12, fontSize: 11, fontWeight: 600,
                        background: STATUS_COLORS[u.status].bg, color: STATUS_COLORS[u.status].fg,
                      }}>
                        {u.status}
                      </span>
                    </Td>
                    <Td>
                      <button onClick={() => openEdit(u)} style={linkBtn}>Edit</button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Modal */}
        {modalOpen && (
          <div style={overlay} onClick={() => !saving && setModalOpen(false)}>
            <form onSubmit={handleSave} style={modal} onClick={(e) => e.stopPropagation()}>
              <h3 style={{ margin: "0 0 16px", fontFamily: "Cormorant Garamond, serif" }}>
                {form.id ? "Edit Unit" : "Add Unit"}
              </h3>

              <Field label="Project">
                <input required value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })} placeholder="e.g. PM Uplands" style={inputStyle} />
              </Field>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="Unit number">
                  <input required value={form.unit_number} onChange={(e) => setForm({ ...form, unit_number: e.target.value })} placeholder="A-101" style={inputStyle} />
                </Field>
                <Field label="Type">
                  <select value={form.unit_type} onChange={(e) => setForm({ ...form, unit_type: e.target.value as UnitType })} style={inputStyle}>
                    <option value="PLOT">Plot</option>
                    <option value="VILLA">Villa</option>
                    <option value="APARTMENT">Apartment</option>
                  </select>
                </Field>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="Size (sqft)">
                  <input type="number" min={0} step={0.01} value={form.size_sqft} onChange={(e) => setForm({ ...form, size_sqft: e.target.value })} style={inputStyle} />
                </Field>
                <Field label="Price (₹)">
                  <input type="number" min={0} step={1} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} style={inputStyle} />
                </Field>
              </div>

              <Field label="Status">
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as UnitStatus })} style={inputStyle}>
                  <option value="AVAILABLE">Available</option>
                  <option value="RESERVED">Reserved</option>
                  <option value="SOLD">Sold</option>
                  <option value="BLOCKED">Blocked</option>
                </select>
              </Field>

              {error && <div style={{ color: "#c0392b", fontSize: 13, marginTop: 8 }}>{error}</div>}

              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20, gap: 8 }}>
                <div>
                  {form.id && (
                    <button type="button" onClick={handleDelete} disabled={saving} style={{ ...ghostBtn, color: "#c0392b", borderColor: "#c0392b" }}>
                      Delete
                    </button>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" onClick={() => setModalOpen(false)} disabled={saving} style={ghostBtn}>Cancel</button>
                  <button type="submit" disabled={saving} style={primaryBtn}>{saving ? "Saving…" : form.id ? "Save" : "Create"}</button>
                </div>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

/* ─── styles & helpers ──────────────────────────────────────────────────── */

const Th = ({ children }: { children: React.ReactNode }) => (
  <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 11, color: "#888", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 600 }}>{children}</th>
);
const Td = ({ children }: { children: React.ReactNode }) => (
  <td style={{ padding: "12px 16px", color: "#333" }}>{children}</td>
);
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label style={{ display: "block", marginBottom: 12 }}>
    <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#666", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>{label}</span>
    {children}
  </label>
);

const inputStyle: React.CSSProperties = { width: "100%", padding: "8px 12px", border: "1px solid #ddd", borderRadius: 6, fontSize: 14, fontFamily: "Inter, sans-serif", background: "#fff" };
const primaryBtn: React.CSSProperties = { padding: "10px 18px", fontSize: 13, fontWeight: 600, borderRadius: 6, cursor: "pointer", background: "#c9a84c", color: "#fff", border: "1px solid #c9a84c" };
const ghostBtn: React.CSSProperties = { padding: "10px 18px", fontSize: 13, fontWeight: 500, borderRadius: 6, cursor: "pointer", background: "#fff", color: "#333", border: "1px solid #ddd" };
const linkBtn: React.CSSProperties = { background: "none", border: "none", color: "#c9a84c", fontSize: 13, fontWeight: 600, cursor: "pointer" };
const overlay: React.CSSProperties = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 };
const modal: React.CSSProperties = { background: "#fff", borderRadius: 12, padding: 24, width: "100%", maxWidth: 480, boxShadow: "0 20px 60px rgba(0,0,0,0.3)", maxHeight: "90vh", overflowY: "auto" };
