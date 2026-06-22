"use client";

import { useState } from "react";
import { apiPost } from "@/lib/api";
import styles from "../app/admin/page.module.css";

interface TaskCreationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTaskCreated: () => void;
  teamMembers: Array<{ id: number; name: string }>;
  projects: Array<{ id: string; project_name: string }>;
}

interface TaskForm {
  title: string;
  description: string;
  assigned_to: number | "";
  status: "TODO" | "IN_PROGRESS" | "BLOCKED" | "DONE";
  due_date: string;
  project_id: string;
}

const TASK_STATUSES = ["TODO", "IN_PROGRESS", "BLOCKED", "DONE"];
const STATUS_COLORS: Record<string, string> = {
  TODO: "#d1d5db",
  IN_PROGRESS: "#3b82f6",
  BLOCKED: "#ef4444",
  DONE: "#10b981",
};

export default function TaskCreationModal({
  isOpen,
  onClose,
  onTaskCreated,
  teamMembers,
  projects,
}: TaskCreationModalProps) {
  const [formData, setFormData] = useState<TaskForm>({
    title: "",
    description: "",
    assigned_to: "",
    status: "TODO",
    due_date: "",
    project_id: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validation
    if (!formData.title.trim()) {
      setError("Task title is required");
      return;
    }
    if (!formData.assigned_to) {
      setError("Please select an assignee");
      return;
    }
    if (!formData.project_id) {
      setError("Please select a project");
      return;
    }
    if (!formData.due_date) {
      setError("Please set a due date");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        assigned_to: formData.assigned_to,
        status: formData.status,
        due_date: formData.due_date,
        project_id: formData.project_id,
      };

      const res = await fetch(`/api/leads/tasks/create/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData?.error || "Failed to create task");
      }

      const createdTask = await res.json();

      // Reset form
      setFormData({
        title: "",
        description: "",
        assigned_to: "",
        status: "TODO",
        due_date: "",
        project_id: "",
      });

      setSuccess(true);
      setTimeout(() => {
        onTaskCreated();
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      title: "",
      description: "",
      assigned_to: "",
      status: "TODO",
      due_date: "",
      project_id: "",
    });
    setError(null);
    setSuccess(false);
    onClose();
  };

  // Get today's date for min attribute
  const today = new Date().toISOString().split("T")[0];

  return (
    <>
      {/* Overlay */}
      <div
        onClick={handleClose}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          zIndex: 999,
        }}
      />

      {/* Modal */}
      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          backgroundColor: "#fff",
          borderRadius: 16,
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
          zIndex: 1000,
          maxWidth: 600,
          width: "90%",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: 24,
            borderBottom: "1px solid #e5e7eb",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 600 }}>
            Create New Task
          </h2>
          <button
            onClick={handleClose}
            style={{
              background: "none",
              border: "none",
              fontSize: 24,
              cursor: "pointer",
              color: "#999",
            }}
          >
            ×
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: 24 }}>
          {error && (
            <div
              style={{
                backgroundColor: "#fee2e2",
                border: "1px solid #fecaca",
                borderRadius: 8,
                padding: 12,
                marginBottom: 16,
                color: "#dc2626",
                fontSize: 14,
              }}
            >
              {error}
            </div>
          )}

          {success && (
            <div
              style={{
                backgroundColor: "#dcfce7",
                border: "1px solid #86efac",
                borderRadius: 8,
                padding: 12,
                marginBottom: 16,
                color: "#16a34a",
                fontSize: 14,
              }}
            >
              Task created successfully!
            </div>
          )}

          {/* Task Title */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 6, fontWeight: 600 }}>
              Task Title *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Design floor plan, Client meeting"
              className="form-input"
              style={{ width: "100%" }}
            />
          </div>

          {/* Description */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", marginBottom: 6, fontWeight: 600 }}>
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Add task details..."
              className="form-input"
              rows={3}
              style={{ width: "100%" }}
            />
          </div>

          {/* Row: Assignee & Status */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            {/* Assignee */}
            <div>
              <label style={{ display: "block", marginBottom: 6, fontWeight: 600 }}>
                Assign To *
              </label>
              <div className="select-wrapper">
                <select
                  name="assigned_to"
                  value={formData.assigned_to}
                  onChange={handleChange}
                  className="form-select"
                >
                  <option value="">Select assignee</option>
                  {teamMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Status */}
            <div>
              <label style={{ display: "block", marginBottom: 6, fontWeight: 600 }}>
                Status
              </label>
              <div className="select-wrapper">
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="form-select"
                >
                  {TASK_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Row: Project & Due Date */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
            {/* Project */}
            <div>
              <label style={{ display: "block", marginBottom: 6, fontWeight: 600 }}>
                Project *
              </label>
              <div className="select-wrapper">
                <select
                  name="project_id"
                  value={formData.project_id}
                  onChange={handleChange}
                  className="form-select"
                >
                  <option value="">Select project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.project_name.substring(0, 30)}...
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Due Date */}
            <div>
              <label style={{ display: "block", marginBottom: 6, fontWeight: 600 }}>
                Due Date *
              </label>
              <input
                type="date"
                name="due_date"
                value={formData.due_date}
                onChange={handleChange}
                min={today}
                className="form-input"
              />
            </div>
          </div>

          {/* Status Preview */}
          {formData.status && (
            <div style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 12, color: "#666", marginBottom: 8 }}>Status Preview:</p>
              <div
                style={{
                  display: "inline-block",
                  padding: "6px 12px",
                  borderRadius: 6,
                  backgroundColor: STATUS_COLORS[formData.status],
                  color: "#fff",
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {formData.status.replace(/_/g, " ")}
              </div>
            </div>
          )}

          {/* Buttons */}
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={handleClose}
              className="btn btn-outline btn-sm"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-gold btn-sm"
              disabled={loading}
            >
              {loading ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
