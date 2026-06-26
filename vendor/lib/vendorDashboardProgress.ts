export type ProgressStepStatus = "completed" | "active" | "pending";

export interface ProgressStepRow {
  id: number;
  label: string;
  status: ProgressStepStatus;
  responsibility: string;
}

export interface ProgressActionRow {
  activity: string;
  status: "Done" | "Pending";
  responsibility: string;
  activitiesId?: number;
  updatedAt?: string;
}

export interface ProgressTimelineRow {
  activitiesId: number;
  activity: string;
  activityStatus: number;
  responsibility: string;
  nextActivity: string | null;
  nextResponsibility: string | null;
  nextActivitiesId: number | null;
  createdAt: string | null;
}

export interface ProgressTracking {
  urnNo: string | null;
  urnStatus: number | null;
  activeStepIndex: number;
  progressSteps: ProgressStepRow[];
  timeline: ProgressTimelineRow[];
  latestStepCompleted: ProgressActionRow | null;
  nextStep: ProgressActionRow | null;
  percentComplete: number;
}

export const EMPTY_PROGRESS_TRACKING: ProgressTracking = {
  urnNo: null,
  urnStatus: null,
  activeStepIndex: 0,
  progressSteps: [],
  timeline: [],
  latestStepCompleted: null,
  nextStep: null,
  percentComplete: 0,
};

export function formatProgressResponsibility(value: string): string {
  const v = value.trim();
  if (!v || v === "—") return v;
  if (/^cii$/i.test(v)) return "GreenPro";
  return v;
}

function parseActionRow(raw: unknown): ProgressActionRow | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const activity = String(r.activity ?? "").trim();
  if (!activity) return null;
  const statusRaw = String(r.status ?? "Pending").trim();
  const status: ProgressActionRow["status"] = statusRaw === "Done" ? "Done" : "Pending";
  const responsibility = String(r.responsibility ?? "").trim() || "—";
  const row: ProgressActionRow = { activity, status, responsibility };
  const activitiesId = Number(r.activitiesId ?? r.activities_id);
  if (Number.isFinite(activitiesId)) row.activitiesId = activitiesId;
  const updatedAt = r.updatedAt ?? r.updated_at;
  if (updatedAt != null && String(updatedAt).trim()) {
    row.updatedAt = String(updatedAt).trim();
  }
  return row;
}

function parseStepRow(raw: unknown, index: number): ProgressStepRow | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const label = String(r.label ?? r.name ?? r.step ?? "").trim();
  if (!label) return null;
  const id = Number(r.id ?? index);
  const statusRaw = String(r.status ?? "pending").trim().toLowerCase();
  let status: ProgressStepStatus = "pending";
  if (statusRaw === "completed" || statusRaw === "done" || statusRaw === "complete") {
    status = "completed";
  } else if (statusRaw === "active" || statusRaw === "current") {
    status = "active";
  }
  const responsibility = String(r.responsibility ?? "").trim();
  return {
    id: Number.isFinite(id) ? id : index,
    label,
    status,
    responsibility,
  };
}

function parseTimelineRow(raw: unknown): ProgressTimelineRow | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const activity = String(r.activity ?? "").trim();
  if (!activity) return null;
  const activitiesId = Number(r.activitiesId ?? r.activities_id ?? 0);
  const activityStatus = Number(r.activityStatus ?? r.activity_status ?? 0);
  const nextRaw = r.nextActivity ?? r.next_activity;
  const nextRespRaw = r.nextResponsibility ?? r.next_responsibility;
  const nextIdRaw = r.nextActivitiesId ?? r.next_activities_id;
  const createdRaw = r.createdAt ?? r.created_at;
  return {
    activitiesId: Number.isFinite(activitiesId) ? activitiesId : 0,
    activity,
    activityStatus: Number.isFinite(activityStatus) ? activityStatus : 0,
    responsibility: String(r.responsibility ?? "").trim() || "—",
    nextActivity: nextRaw == null || String(nextRaw).trim() === "" ? null : String(nextRaw).trim(),
    nextResponsibility:
      nextRespRaw == null || String(nextRespRaw).trim() === ""
        ? null
        : String(nextRespRaw).trim(),
    nextActivitiesId:
      nextIdRaw == null || nextIdRaw === ""
        ? null
        : Number.isFinite(Number(nextIdRaw))
          ? Number(nextIdRaw)
          : null,
    createdAt:
      createdRaw == null || String(createdRaw).trim() === "" ? null : String(createdRaw).trim(),
  };
}

function clampPercent(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, Math.round(n)));
}

/** Reads `data.progressTracking` from GET /vendor/dashboard. */
export function parseProgressTracking(raw: unknown): ProgressTracking {
  if (!raw || typeof raw !== "object") return { ...EMPTY_PROGRESS_TRACKING };

  const r = raw as Record<string, unknown>;
  const stepsRaw = r.progressSteps ?? r.progress_steps;
  const progressSteps = Array.isArray(stepsRaw)
    ? stepsRaw
        .map((step, i) => parseStepRow(step, i))
        .filter((s): s is ProgressStepRow => s != null)
    : [];

  const timelineRaw = r.timeline;
  const timeline = Array.isArray(timelineRaw)
    ? timelineRaw
        .map(parseTimelineRow)
        .filter((t): t is ProgressTimelineRow => t != null)
        .sort((a, b) => {
          const ta = a.createdAt ? Date.parse(a.createdAt) : 0;
          const tb = b.createdAt ? Date.parse(b.createdAt) : 0;
          return ta - tb;
        })
    : [];

  const urnNoRaw = r.urnNo ?? r.urn_no ?? r.urn;
  const urnNo =
    urnNoRaw == null || String(urnNoRaw).trim() === "" ? null : String(urnNoRaw).trim();

  const urnStatusRaw = r.urnStatus ?? r.urn_status;
  const urnStatus =
    urnStatusRaw === undefined || urnStatusRaw === null ? null : Number(urnStatusRaw);

  const activeStepIndex = Number(r.activeStepIndex ?? r.active_step_index ?? 0);
  const percentComplete = clampPercent(Number(r.percentComplete ?? r.percent_complete ?? 0));

  return {
    urnNo,
    urnStatus: Number.isFinite(urnStatus) ? urnStatus : null,
    activeStepIndex: Number.isFinite(activeStepIndex) ? activeStepIndex : 0,
    progressSteps,
    timeline,
    latestStepCompleted: parseActionRow(r.latestStepCompleted ?? r.latest_step_completed),
    nextStep: parseActionRow(r.nextStep ?? r.next_step),
    percentComplete,
  };
}

export function isVendorProfileIncomplete403(message: string): boolean {
  return (
    /please enter your account details|complete your account details|account details to access|access all options/i.test(
      message
    ) || /account details.*forbidden/i.test(message)
  );
}
