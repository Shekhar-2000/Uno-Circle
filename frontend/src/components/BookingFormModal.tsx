"use client";

import { useEffect, useState } from "react";
import { apiGet, apiPost, apiPatch } from "@/lib/api";

interface BookingDetails {
  id?: string;
  lead?: string;
  inventory_unit?: string | null;
  applicant_name: string;
  father_spouse_name: string;
  dob: string;
  pan_number: string;
  aadhar_number: string;
  booking_amount: string;
  payment_mode: "CASH" | "CHEQUE" | "ONLINE";
  payment_status: "PENDING" | "PAID";
  transaction_no: string;
  bank_name: string;
  payment_date: string;
  declaration_confirmed: boolean;
  signature_url: string;
}

const EMPTY: BookingDetails = {
  applicant_name: "", father_spouse_name: "", dob: "",
  pan_number: "", aadhar_number: "",
  booking_amount: "", payment_mode: "ONLINE", payment_status: "PENDING",
  transaction_no: "", bank_name: "", payment_date: "",
  declaration_confirmed: false, signature_url: "",
};

interface Props {
  leadId: string;
  leadName?: string;
  onClose: () => void;
  onSaved?: () => void;
}

export default function BookingFormModal({ leadId, leadName, onClose, onSaved }: Props) {
  const [form, setForm] = useState<BookingDetails>({ ...EMPTY, applicant_name: leadName || "" });
  const [existing, setExisting] = useState<BookingDetails | null>(null);
  const [units, setUnits] = useState<{ id: string; project: string; unit_number: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Try to load existing booking for this lead + available inventory
  useEffect(() => {
    (async () => {
      // Existing booking
      try {
        const res = await apiGet(`/api/leads/api/bookings/?lead=${leadId}`);
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.results || [];
          if (list.length > 0) {
            setExisting(list[0]);
            setForm({ ...EMPTY, ...list[0], applicant_name: list[0].applicant_name || leadName || "" });
          }
        }
      } catch {}
      // Inventory dropdown
      try {
        const res = await apiGet("/api/leads/api/inventory/");
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.results || [];
          setUnits(list.map((u: { id: string; project: string; unit_number: string }) => ({
            id: u.id, project: u.project, unit_number: u.unit_number,
          })));
        }
      } catch {}
    })();
  }, [leadId, leadName]);

  const update = <K extends keyof BookingDetails>(k: K, v: BookingDetails[K]) => setForm((p) => ({ ...p, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.declaration_confirmed) {
      setError("Please confirm the declaration before submitting.");
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      lead: leadId,
      inventory_unit: form.inventory_unit || null,
      applicant_name: form.applicant_name,
      father_spouse_name: form.father_spouse_name,
      dob: form.dob || null,
      pan_number: form.pan_number.toUpperCase(),
      aadhar_number: form.aadhar_number,
      booking_amount: form.booking_amount ? Number(form.booking_amount) : null,
      payment_mode: form.payment_mode,
      payment_status: form.payment_status,
      transaction_no: form.transaction_no,
      bank_name: form.bank_name,
      payment_date: form.payment_date || null,
      declaration_confirmed: form.declaration_confirmed,
      signature_url: form.signature_url,
    };
    try {
      const res = existing?.id
        ? await apiPatch(`/api/leads/api/bookings/${existing.id}/`, payload)
        : await apiPost("/api/leads/api/bookings/", payload);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(JSON.stringify(err));
        return;
      }
      onSaved?.();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={overlay} onClick={() => !saving && onClose()}>
      <form onSubmit={save} style={modal} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 4px", fontFamily: "Cormorant Garamond, serif", fontSize: 22 }}>
          {existing ? "Edit Booking" : "New Booking"}
        </h3>
        <p style={{ color: "#666", fontSize: 13, marginTop: 0 }}>
          Capture KYC and payment details. All fields are persisted to the lead record.
        </p>

        <Section title="Applicant">
          <Row>
            <Field label="Applicant name">
              <input required value={form.applicant_name} onChange={(e) => update("applicant_name", e.target.value)} style={input} />
            </Field>
            <Field label="Father / spouse name">
              <input value={form.father_spouse_name} onChange={(e) => update("father_spouse_name", e.target.value)} style={input} />
            </Field>
          </Row>
          <Row>
            <Field label="Date of birth">
              <input type="date" value={form.dob} onChange={(e) => update("dob", e.target.value)} style={input} />
            </Field>
            <Field label="PAN number">
              <input value={form.pan_number} maxLength={10} onChange={(e) => update("pan_number", e.target.value.toUpperCase())} placeholder="ABCDE1234F" style={input} />
            </Field>
          </Row>
          <Field label="Aadhaar number">
            <input value={form.aadhar_number} maxLength={14} onChange={(e) => update("aadhar_number", e.target.value)} placeholder="1234 5678 9012" style={input} />
          </Field>
        </Section>

        <Section title="Property">
          <Field label="Inventory unit">
            <select value={form.inventory_unit || ""} onChange={(e) => update("inventory_unit", e.target.value || null)} style={input}>
              <option value="">— Select a unit —</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>{u.project} — {u.unit_number}</option>
              ))}
            </select>
          </Field>
        </Section>

        <Section title="Payment">
          <Row>
            <Field label="Booking amount (₹)">
              <input type="number" min={0} value={form.booking_amount} onChange={(e) => update("booking_amount", e.target.value)} style={input} />
            </Field>
            <Field label="Payment mode">
              <select value={form.payment_mode} onChange={(e) => update("payment_mode", e.target.value as BookingDetails["payment_mode"])} style={input}>
                <option value="ONLINE">Online</option>
                <option value="CHEQUE">Cheque</option>
                <option value="CASH">Cash</option>
              </select>
            </Field>
          </Row>
          <Row>
            <Field label="Transaction / cheque #">
              <input value={form.transaction_no} onChange={(e) => update("transaction_no", e.target.value)} style={input} />
            </Field>
            <Field label="Bank name">
              <input value={form.bank_name} onChange={(e) => update("bank_name", e.target.value)} style={input} />
            </Field>
          </Row>
          <Row>
            <Field label="Payment date">
              <input type="date" value={form.payment_date} onChange={(e) => update("payment_date", e.target.value)} style={input} />
            </Field>
            <Field label="Payment status">
              <select value={form.payment_status} onChange={(e) => update("payment_status", e.target.value as BookingDetails["payment_status"])} style={input}>
                <option value="PENDING">Pending</option>
                <option value="PAID">Paid</option>
              </select>
            </Field>
          </Row>
        </Section>

        <Section title="Declaration">
          <label style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: 12, background: "#fcf7eb", borderRadius: 6, cursor: "pointer", border: "1px solid #efe5cc" }}>
            <input type="checkbox" checked={form.declaration_confirmed} onChange={(e) => update("declaration_confirmed", e.target.checked)} style={{ marginTop: 3 }} />
            <span style={{ fontSize: 12, color: "#555", lineHeight: 1.5 }}>
              I declare that the information provided is true and accurate to the best of my knowledge.
              I authorise Uno Circle to use this information for the property booking process.
            </span>
          </label>
        </Section>

        {error && <div style={{ color: "#c0392b", fontSize: 13, marginTop: 8 }}>{error}</div>}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
          <button type="button" onClick={onClose} disabled={saving} style={ghost}>Cancel</button>
          <button type="submit" disabled={saving} style={primary}>
            {saving ? "Saving…" : existing ? "Update Booking" : "Save Booking"}
          </button>
        </div>
      </form>
    </div>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div style={{ marginTop: 16 }}>
    <h4 style={{ margin: "0 0 8px", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em", color: "#c9a84c", fontWeight: 700 }}>{title}</h4>
    {children}
  </div>
);
const Row = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{children}</div>
);
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label style={{ display: "block", marginBottom: 10 }}>
    <span style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#666", marginBottom: 4 }}>{label}</span>
    {children}
  </label>
);
const input: React.CSSProperties = { width: "100%", padding: "8px 12px", border: "1px solid #ddd", borderRadius: 6, fontSize: 14, background: "#fff" };
const primary: React.CSSProperties = { padding: "10px 18px", background: "#c9a84c", color: "#fff", border: "none", borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: "pointer" };
const ghost: React.CSSProperties = { padding: "10px 18px", background: "#fff", color: "#333", border: "1px solid #ddd", borderRadius: 6, fontSize: 13, fontWeight: 500, cursor: "pointer" };
const overlay: React.CSSProperties = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 };
const modal: React.CSSProperties = { background: "#fff", borderRadius: 12, padding: 24, width: "100%", maxWidth: 600, boxShadow: "0 20px 60px rgba(0,0,0,0.3)", maxHeight: "92vh", overflowY: "auto" };
