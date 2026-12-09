import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Camera,
  CircleCheck,
  Clock3,
  Leaf,
  Sprout,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { Crop, DashboardSummary } from "../types/models";
import { getDashboardSummary } from "../api/dashboard";
import { getCrops } from "../api/crops";
import { friendlyError } from "../api/client";
import {
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeading,
  SeverityBadge,
} from "../components/common/ui";
import { ButtonLink } from "../components/common/ButtonLink";
import { StatCard } from "../components/dashboard/StatCard";
import { formatConfidence, formatDate } from "../utils/display";

const severityOrder = ["Low", "Medium", "High", "Unknown"];
const severityTone: Record<string, string> = {
  Low: "bg-field-500",
  Medium: "bg-amber-500",
  High: "bg-red-500",
  Unknown: "bg-slate-400",
};

function cropDisplayLabel(crop?: Crop): string {
  if (!crop) return "Crop information unavailable";

  const name = crop.variety?.trim();
  const location = crop.location?.trim();

  if (name && location) return `${name} · ${location}`;
  if (name) return name;
  if (location) return location;

  return "Crop information unavailable";
}

export function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const dashboard = await getDashboardSummary();
      setSummary(dashboard);

      try {
        const cropData = await getCrops();
        setCrops(cropData);
      } catch {
        setCrops([]);
      }
    } catch (reason) {
      setError(
        friendlyError(reason, "We could not load the dashboard right now."),
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const recentCrop = summary?.recent_detection?.crop_id
    ? crops.find((crop) => crop.id === summary.recent_detection?.crop_id)
    : undefined;

  return (
    <>
      <PageHeading
        eyebrow="Field overview"
        title="Monitor your crops"
        description="Monitor your crops. Detect problems early. Take informed action."
        action={
          <ButtonLink to="/scan">
            <Camera size={16} />
            Scan a cotton leaf
          </ButtonLink>
        }
      />
      {loading ? (
        <LoadingState label="Gathering your field summary…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : summary ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatCard
              label="Total crops"
              value={summary.total_crops}
              detail="Cotton crop records"
              icon={<Sprout size={19} />}
            />
            <StatCard
              label="Leaf analyses"
              value={summary.total_scans}
              detail="Completed scans"
              icon={<Activity size={19} />}
              tone="blue"
            />
            <StatCard
              label="Healthy scans"
              value={summary.healthy_scans}
              detail="Marked healthy by model"
              icon={<CircleCheck size={19} />}
            />
            <StatCard
              label="Issues detected"
              value={summary.issue_scans}
              detail="Review verified guidance"
              icon={<AlertTriangle size={19} />}
              tone={summary.issue_scans > 0 ? "amber" : "green"}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-field-200 bg-field-50 px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-field-700">
                <Bell size={17} />
              </span>
              <div>
                <p className="text-sm font-bold text-ink">Field alerts</p>
                <p className="text-xs text-muted">
                  {summary.unread_alerts > 0
                    ? `${summary.unread_alerts} unread to review`
                    : "You are up to date"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted">
                {summary.total_alerts} total
              </span>
              <Link
                to="/alerts"
                className="inline-flex items-center gap-1 text-sm font-bold text-field-800 hover:underline"
              >
                Open alerts
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
          {summary.total_scans === 0 ? (
            <EmptyState
              icon={<Leaf size={22} />}
              title="No crop scans yet"
              description="Upload a cotton leaf image to begin crop health analysis."
              action={
                <ButtonLink to="/scan">
                  <Camera size={16} />
                  Start First Scan
                </ButtonLink>
              }
            />
          ) : (
            <>
              <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
                <Card>
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-field-600">
                        Latest field reading
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-ink">
                        Recent detection
                      </h2>
                    </div>
                    <Clock3 size={19} className="text-muted" />
                  </div>
                  {summary.recent_detection ? (
                    <div className="rounded-2xl bg-earth p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xl font-bold text-ink">
                            {summary.recent_detection.predicted_class ??
                              "Condition unavailable"}
                          </p>
                          <p className="mt-1 text-sm text-muted">
                            {cropDisplayLabel(recentCrop)}
                          </p>
                        </div>
                        <SeverityBadge
                          severity={summary.recent_detection.severity}
                        />
                      </div>
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                        <div className="flex gap-6">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                              Model confidence
                            </p>
                            <p className="mt-1 text-sm font-bold text-ink">
                              {formatConfidence(
                                summary.recent_detection.confidence,
                              )}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                              Detected
                            </p>
                            <p className="mt-1 text-sm font-bold text-ink">
                              {formatDate(summary.recent_detection.detected_at)}
                            </p>
                          </div>
                        </div>
                        {summary.recent_detection.detection_id ? (
                          <Link
                            to={`/detection/${encodeURIComponent(summary.recent_detection.detection_id)}`}
                            className="inline-flex items-center gap-1 text-sm font-bold text-field-700 hover:underline"
                          >
                            View result
                            <ArrowRight size={14} />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted">
                      No recent detection is available yet.
                    </p>
                  )}
                </Card>
                <Card>
                  <div className="mb-5">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-field-600">
                      What the model has seen
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-ink">
                      Disease breakdown
                    </h2>
                  </div>
                  {Object.keys(summary.disease_breakdown).length ? (
                    <div className="space-y-4">
                      {Object.entries(summary.disease_breakdown)
                        .sort((a, b) => b[1] - a[1])
                        .map(([label, count]) => {
                          const max = Math.max(
                            ...Object.values(summary.disease_breakdown),
                            1,
                          );
                          return (
                            <div key={label}>
                              <div className="mb-1.5 flex justify-between gap-3 text-sm">
                                <span className="truncate font-medium text-ink">
                                  {label}
                                </span>
                                <span className="font-semibold tabular-nums text-muted">
                                  {count}
                                </span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className="h-full rounded-full bg-field-500"
                                  style={{
                                    width: `${Math.max(3, (count / max) * 100)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted">
                      Disease breakdown is not available yet.
                    </p>
                  )}
                </Card>
              </div>
              <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
                <Card>
                  <div className="mb-5">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-field-600">
                      Severity at a glance
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-ink">
                      Severity breakdown
                    </h2>
                  </div>
                  <div className="space-y-3">
                    {severityOrder.map((severity) => (
                      <div key={severity} className="flex items-center gap-3">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${severityTone[severity]}`}
                        />
                        <span className="w-20 text-sm font-medium text-ink">
                          {severity}
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${severityTone[severity]}`}
                            style={{
                              width: `${summary.total_scans ? Math.min(100, ((summary.severity_breakdown[severity] ?? 0) / summary.total_scans) * 100) : 0}%`,
                            }}
                          />
                        </div>
                        <span className="w-7 text-right text-sm font-semibold tabular-nums text-muted">
                          {summary.severity_breakdown[severity] ?? 0}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
                <Card>
                  <div className="mb-4">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-field-600">
                      Choose your next step
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-ink">
                      Quick actions
                    </h2>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Link
                      to="/scan"
                      className="group flex min-h-[92px] items-center gap-4 rounded-2xl border border-line p-4 transition hover:border-field-300 hover:bg-field-50"
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-field-100 text-field-800">
                        <Camera size={20} />
                      </span>
                      <span>
                        <span className="block text-sm font-bold text-ink">
                          Scan new leaf
                        </span>
                        <span className="mt-1 block text-xs text-muted">
                          Analyze a cotton leaf
                        </span>
                      </span>
                      <ArrowRight
                        size={15}
                        className="ml-auto text-muted transition group-hover:translate-x-1"
                      />
                    </Link>
                    <Link
                      to="/crops"
                      className="group flex min-h-[92px] items-center gap-4 rounded-2xl border border-line p-4 transition hover:border-field-300 hover:bg-field-50"
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-field-100 text-field-800">
                        <Sprout size={20} />
                      </span>
                      <span>
                        <span className="block text-sm font-bold text-ink">
                          View crops
                        </span>
                        <span className="mt-1 block text-xs text-muted">
                          Manage your records
                        </span>
                      </span>
                      <ArrowRight
                        size={15}
                        className="ml-auto text-muted transition group-hover:translate-x-1"
                      />
                    </Link>
                    <Link
                      to="/history"
                      className="group flex min-h-[92px] items-center gap-4 rounded-2xl border border-line p-4 transition hover:border-field-300 hover:bg-field-50"
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700">
                        <Clock3 size={20} />
                      </span>
                      <span>
                        <span className="block text-sm font-bold text-ink">
                          View history
                        </span>
                        <span className="mt-1 block text-xs text-muted">
                          Review earlier analyses
                        </span>
                      </span>
                      <ArrowRight
                        size={15}
                        className="ml-auto text-muted transition group-hover:translate-x-1"
                      />
                    </Link>
                    <Link
                      to="/alerts"
                      className="group flex min-h-[92px] items-center gap-4 rounded-2xl border border-line p-4 transition hover:border-amber-300 hover:bg-amber-50"
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
                        <Bell size={20} />
                      </span>
                      <span>
                        <span className="block text-sm font-bold text-ink">
                          View alerts
                        </span>
                        <span className="mt-1 block text-xs text-muted">
                          {summary.unread_alerts} unread alerts
                        </span>
                      </span>
                      <ArrowRight
                        size={15}
                        className="ml-auto text-muted transition group-hover:translate-x-1"
                      />
                    </Link>
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      ) : null}
    </>
  );
}
