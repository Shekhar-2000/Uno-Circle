"use client";

import React from "react";
import { Gantt, Task, ViewMode } from "gantt-task-react";
import "gantt-task-react/dist/index.css";

interface ProjectPhase {
  id: string;
  phase_name: string;
  planned_start: string | null;
  planned_end: string | null;
  actual_start: string | null;
  actual_end: string | null;
  completion_percentage: number;
  status: string;
}

interface ProjectData {
  id: string;
  project_name: string;
  start_date: string | null;
  expected_completion: string | null;
  phases: ProjectPhase[];
}

interface GanttTask extends Task {
  id: string;
  name: string;
  start: Date;
  end: Date;
  progress: number;
  type: "project" | "task";
  dependencies?: string[];
  isDisabled?: boolean;
}

interface ProjectGanttProps {
  project: ProjectData;
}

const ProjectGantt: React.FC<ProjectGanttProps> = ({ project }) => {
  const tasks: GanttTask[] = [];

  if (!project || !project.phases || project.phases.length === 0) {
    return <div style={{ padding: "20px", color: "#999" }}>No phases defined for this project yet.</div>;
  }

  const projectStart = project.start_date ? new Date(project.start_date) : new Date();
  const projectEnd = project.expected_completion ? new Date(project.expected_completion) : new Date();

  tasks.push({
    id: `proj-${project.id}`,
    name: project.project_name,
    start: projectStart,
    end: projectEnd,
    progress: 0,
    type: "project",
    isDisabled: true,
  });

  project.phases.forEach((phase, index) => {
    const plannedStart = phase.planned_start ? new Date(phase.planned_start) : projectStart;
    const plannedEnd = phase.planned_end ? new Date(phase.planned_end) : projectEnd;
    const actualStart = phase.actual_start ? new Date(phase.actual_start) : null;
    const actualEnd = phase.actual_end ? new Date(phase.actual_end) : null;

    const statusColor =
      phase.status === "COMPLETED"
        ? "✓"
        : phase.status === "IN_PROGRESS"
          ? "⚡"
          : phase.status === "DELAYED"
            ? "⚠"
            : "○";

    // Planned phase
    tasks.push({
      id: `phase-${phase.id}-planned`,
      name: `${statusColor} ${phase.phase_name} (Planned)`,
      start: plannedStart,
      end: plannedEnd,
      progress: phase.completion_percentage,
      type: "task",
      dependencies: [`proj-${project.id}`],
    });

    // Actual phase (if started)
    if (actualStart && actualEnd) {
      tasks.push({
        id: `phase-${phase.id}-actual`,
        name: `↳ Actual Progress (${phase.completion_percentage}%)`,
        start: actualStart,
        end: actualEnd,
        progress: phase.completion_percentage,
        type: "task",
        dependencies: [`phase-${phase.id}-planned`],
      });
    }
  });

  const [view, setView] = React.useState<ViewMode>(ViewMode.Month);

  return (
    <div style={{ width: "100%", overflow: "auto", backgroundColor: "#f9f9f9", padding: "20px", borderRadius: "8px" }}>
      <div style={{ marginBottom: "20px" }}>
        <h3>{project.project_name}</h3>
        <p style={{ color: "#666", fontSize: "14px", marginBottom: "15px" }}>
          {project.phases.length} phases · {project.start_date ? new Date(project.start_date).toLocaleDateString() : "N/A"} → {project.expected_completion ? new Date(project.expected_completion).toLocaleDateString() : "N/A"}
        </p>
        <div style={{ display: "flex", gap: "10px", marginBottom: "15px" }}>
          <button
            onClick={() => setView(ViewMode.Week)}
            style={{
              padding: "6px 12px",
              fontSize: "12px",
              backgroundColor: view === ViewMode.Week ? "#007bff" : "#e9ecef",
              color: view === ViewMode.Week ? "white" : "black",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            Week
          </button>
          <button
            onClick={() => setView(ViewMode.Month)}
            style={{
              padding: "6px 12px",
              fontSize: "12px",
              backgroundColor: view === ViewMode.Month ? "#007bff" : "#e9ecef",
              color: view === ViewMode.Month ? "white" : "black",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            Month
          </button>
        </div>
        <div style={{ fontSize: "12px", color: "#666", marginBottom: "10px" }}>
          <span style={{ marginRight: "20px" }}>✓ Completed</span>
          <span style={{ marginRight: "20px" }}>⚡ In Progress</span>
          <span style={{ marginRight: "20px" }}>⚠ Delayed</span>
          <span>○ Not Started</span>
        </div>
      </div>
      <Gantt
        tasks={tasks}
        viewMode={view}
        onDateChange={() => {}}
        onTaskChange={() => {}}
        onSelect={() => {}}
        onExpanderClick={() => {}}
      />
    </div>
  );
};

export default ProjectGantt;
