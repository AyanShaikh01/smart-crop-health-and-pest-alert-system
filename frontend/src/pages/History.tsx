import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Clock3, Leaf } from "lucide-react";
import { Link } from "react-router-dom";
import type { Crop, DetectionHistoryItem } from "../types/models";
import { getHistory } from "../api/history";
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
import { formatConfidence, formatDate } from "../utils/display";

// ==========================================================
// STATUS LABEL
// ==========================================================

function statusLabel(value?: string): string {
  return value
    ? value
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "—";
}

// ==========================================================
// CROP DISPLAY LABEL
// ==========================================================

function cropDisplayLabel(crop?: Crop): string {
  if (!crop) {
    return "Crop information unavailable";
  }

  const name = crop.variety?.trim();
  const location = crop.location?.trim();

  if (name && location) {
    return `${name} · ${location}`;
  }

  if (name) {
    return name;
  }

  if (location) {
    return location;
  }

  return "Crop information unavailable";
}

// ==========================================================
// HISTORY ROW — DESKTOP
// ==========================================================

function HistoryRow({
  item,
  crop,
}: {
  item: DetectionHistoryItem;
  crop?: Crop;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(90px,.7fr)_minmax(90px,.55fr)_minmax(90px,.6fr)_minmax(110px,.8fr)_auto] items-center gap-4 border-t border-line px-5 py-4 first:border-0">
      {/* CONDITION */}
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-ink">
          {item.predicted_class ?? "Condition unavailable"}
        </p>

        <p className="mt-1 flex items-center gap-1 text-xs text-muted">
          <Leaf size={12} className="shrink-0" />

          <span className="truncate">{cropDisplayLabel(crop)}</span>
        </p>
      </div>

      {/* CONFIDENCE */}
      <span className="text-sm font-semibold tabular-nums text-slate-700">
        {formatConfidence(item.confidence)}
      </span>

      {/* SEVERITY */}
      <SeverityBadge severity={item.severity} />

      {/* STATUS */}
      <span className="text-xs font-medium text-slate-600">
        {statusLabel(item.status)}
      </span>

      {/* DATE */}
      <span className="text-xs text-muted">{formatDate(item.detected_at)}</span>

      {/* RESULT */}
      <Link
        to={`/detection/${encodeURIComponent(item.detection_id)}`}
        className="inline-flex items-center gap-1 text-sm font-bold text-field-700 hover:underline"
      >
        View
        <ArrowUpRight size={14} />
      </Link>
    </div>
  );
}

// ==========================================================
// HISTORY PAGE
// ==========================================================

export function History() {
  const [items, setItems] = useState<DetectionHistoryItem[]>([]);

  const [crops, setCrops] = useState<Crop[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  // ========================================================
  // LOAD HISTORY + CROP INFORMATION
  // ========================================================

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [historyItems, cropItems] = await Promise.all([
        getHistory(),
        getCrops(),
      ]);

      setItems(historyItems);
      setCrops(cropItems);
    } catch (reason) {
      setError(friendlyError(reason, "Detection history could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, []);

  // ========================================================
  // INITIAL LOAD
  // ========================================================

  useEffect(() => {
    void load();
  }, [load]);

  // ========================================================
  // FIND CROP FOR DETECTION
  // ========================================================

  function findCrop(cropId?: string): Crop | undefined {
    if (!cropId) {
      return undefined;
    }

    return crops.find((crop) => crop.id === cropId);
  }

  // ========================================================
  // RENDER
  // ========================================================

  return (
    <>
      {/* ====================================================
          PAGE HEADER
      ==================================================== */}

      <PageHeading
        eyebrow="Your analysis records"
        title="Detection History"
        description="Review previous leaf analyses, compare findings, and open a result for more detail."
        action={<ButtonLink to="/scan">Scan a new leaf</ButtonLink>}
      />

      {/* ====================================================
          LOADING
      ==================================================== */}

      {loading ? (
        <LoadingState label="Loading detection history…" />
      ) : error ? (
        /* ==================================================
           ERROR
        ================================================== */
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        /* ==================================================
           EMPTY STATE
        ================================================== */
        <EmptyState
          icon={<Clock3 size={21} />}
          title="No crop scans yet"
          description="Leaf analyses completed for your crops will appear here."
          action={<ButtonLink to="/scan">Upload a leaf image</ButtonLink>}
        />
      ) : (
        /* ==================================================
           HISTORY CARD
        ================================================== */
        <Card className="!overflow-hidden !p-0">
          {/* ==================================================
              DESKTOP TABLE HEADER
          ================================================== */}

          <div className="hidden grid-cols-[minmax(0,1.35fr)_minmax(90px,.7fr)_minmax(90px,.55fr)_minmax(90px,.6fr)_minmax(110px,.8fr)_auto] gap-4 bg-earth px-5 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted md:grid">
            <span>Condition</span>
            <span>Confidence</span>
            <span>Severity</span>
            <span>Status</span>
            <span>Date</span>
            <span>Result</span>
          </div>

          {/* ==================================================
              DESKTOP HISTORY
          ================================================== */}

          <div className="hidden md:block">
            {items.map((item) => (
              <HistoryRow
                key={item.detection_id}
                item={item}
                crop={findCrop(item.crop_id)}
              />
            ))}
          </div>

          {/* ==================================================
              MOBILE HISTORY
          ================================================== */}

          <div className="divide-y divide-line md:hidden">
            {items.map((item) => {
              const crop = findCrop(item.crop_id);

              return (
                <article key={item.detection_id} className="p-4">
                  {/* ==========================================
                      TOP SECTION
                  ========================================== */}

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-bold text-ink">
                        {item.predicted_class ?? "Condition unavailable"}
                      </h2>

                      {/* CROP / LOCATION */}
                      <p className="mt-2 flex items-center gap-1 text-xs text-muted">
                        <Leaf size={12} className="shrink-0" />

                        <span className="truncate">
                          {cropDisplayLabel(crop)}
                        </span>
                      </p>

                      {/* DATE */}
                      <p className="mt-2 text-xs text-muted">
                        {formatDate(item.detected_at)}
                      </p>
                    </div>

                    {/* SEVERITY */}
                    <SeverityBadge severity={item.severity} />
                  </div>

                  {/* ==========================================
                      DETAILS + RESULT BUTTON
                  ========================================== */}

                  <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                        Model confidence
                      </p>

                      <p className="mt-1 text-sm font-semibold text-ink">
                        {formatConfidence(item.confidence)}
                      </p>

                      {item.status ? (
                        <p className="mt-2 text-xs text-muted">
                          Status:{" "}
                          <span className="font-semibold text-slate-700">
                            {statusLabel(item.status)}
                          </span>
                        </p>
                      ) : null}
                    </div>

                    <ButtonLink
                      to={`/detection/${encodeURIComponent(item.detection_id)}`}
                      variant="secondary"
                    >
                      View result
                      <ArrowUpRight size={14} />
                    </ButtonLink>
                  </div>
                </article>
              );
            })}
          </div>
        </Card>
      )}
    </>
  );
}
