import { useCallback, useEffect, useRef, useState } from "react";

import {
  ArrowLeft,
  Bell,
  Camera,
  Clock3,
  ExternalLink,
  Leaf,
  MapPin,
} from "lucide-react";

import { Link, useLocation, useParams } from "react-router-dom";

import type { Crop, Prediction } from "../types/models";

import { getDetection } from "../api/detections";
import { getCrop } from "../api/crops";
import { friendlyError } from "../api/client";

import {
  Card,
  ErrorState,
  LoadingState,
  PageHeading,
  SeverityBadge,
} from "../components/common/ui";

import { ButtonLink } from "../components/common/ButtonLink";

import { PredictionCard } from "../components/detection/PredictionCard";
import { RecommendationPanels } from "../components/detection/RecommendationPanels";

import { formatDate } from "../utils/display";

export function DetectionResult() {
  const { detectionId = "" } = useParams();

  const location = useLocation();

  const stateResult =
    (location.state as { result?: Prediction } | null)?.result ?? null;

  const [prediction, setPrediction] = useState<Prediction | null>(stateResult);

  const [crop, setCrop] = useState<Crop | null>(null);

  const [loading, setLoading] = useState(!stateResult);

  const [error, setError] = useState("");

  const [zoomed, setZoomed] = useState(false);

  const imageTriggerRef = useRef<HTMLButtonElement>(null);

  const imageCloseRef = useRef<HTMLButtonElement>(null);

  // ==========================================================
  // LOAD DETECTION
  // ==========================================================

  const load = useCallback(async () => {
    setLoading(true);

    setError("");

    try {
      const result = stateResult ?? (await getDetection(detectionId));

      if (!result) {
        throw new Error(
          "This result is not available in the current session or in backend history.",
        );
      }

      setPrediction(result);

      // ------------------------------------------------------
      // Load crop information
      // ------------------------------------------------------

      if (result.crop_id) {
        try {
          const cropResult = await getCrop(result.crop_id);

          setCrop(cropResult);
        } catch {
          setCrop(null);
        }
      } else {
        setCrop(null);
      }
    } catch (reason) {
      setError(
        reason instanceof Error && !("response" in reason)
          ? reason.message
          : friendlyError(reason, "This detection result could not be loaded."),
      );
    } finally {
      setLoading(false);
    }
  }, [detectionId, stateResult]);

  useEffect(() => {
    void load();
  }, [load]);

  // ==========================================================
  // IMAGE ZOOM ACCESSIBILITY
  // ==========================================================

  useEffect(() => {
    if (!zoomed) {
      return;
    }

    imageCloseRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();

        setZoomed(false);
      } else if (event.key === "Tab") {
        event.preventDefault();

        imageCloseRef.current?.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);


    return () => {
      document.removeEventListener("keydown", onKeyDown);

      imageTriggerRef.current?.focus();
    };
  }, [zoomed]);

  // ==========================================================
  // LOADING / ERROR STATES
  // ==========================================================

  if (loading) {
    return <LoadingState label="Opening detection result…" />;
  }

  if (error || !prediction) {
    return (
      <ErrorState
        message={error || "Detection result not found."}
        onRetry={() => void load()}
      />
    );
  }

  // ==========================================================
  // RENDER
  // ==========================================================
       
  const isRejected =
  prediction?.accepted === false ||
  prediction?.status?.toLowerCase() === "rejected";

  return (
    <>
      {/* ======================================================
          BACK TO HISTORY
      ====================================================== */}

      <div className="mb-5">
        <Link
          to="/history"
          className="inline-flex items-center gap-2 text-sm font-semibold text-field-700 hover:underline"
        >
          <ArrowLeft size={16} />
          Back to history
        </Link>
      </div>

      {/* ======================================================
          PAGE HEADER
      ====================================================== */}

      <PageHeading
       eyebrow={
    isRejected
      ? "Image validation result"
      : "Leaf analysis result"
  }
       title={
    isRejected
      ? "Image could not be analyzed"
      : "Your detection result"
  }
description={
    isRejected
      ? prediction.message ??
        "Please upload a clear image of a cotton leaf for disease analysis."
      : "Review the model finding, confidence, and the guidance returned by your crop-health system."
  }       
   action={
          <ButtonLink
            to={`/scan${
              prediction.crop_id
                ? `?cropId=${encodeURIComponent(prediction.crop_id)}`
                : ""
            }`}
          >
            <Camera size={16} />
            Scan another leaf
          </ButtonLink>
        }
      />

      {/* ======================================================
          MAIN GRID
      ====================================================== */}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(370px,.95fr)]">
        {/* ====================================================
            LEFT COLUMN
        ==================================================== */}

        <div className="space-y-5">
          <PredictionCard prediction={prediction} />

          {!isRejected && (
  <RecommendationPanels
    recommendation={prediction.recommendation}
    severity={prediction.severity}
  />
)}
        </div>

        {/* ====================================================
            RIGHT COLUMN
        ==================================================== */}

        <div className="space-y-5">
          {/* ==================================================
              IMAGE
          ================================================== */}

          {prediction.image_url ? (
            <Card className="!p-3">
              <button
                ref={imageTriggerRef}
                type="button"
                onClick={() => setZoomed(true)}
                className="group block w-full overflow-hidden rounded-xl bg-earth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-field-500"
                aria-label="Zoom leaf image"
              >
                <img
                  src={prediction.image_url}
                  alt={`Cotton leaf image analyzed as ${prediction.predicted_class}`}
                  className="max-h-[430px] w-full object-contain transition group-hover:scale-[1.015]"
                />

                <span className="flex items-center justify-center gap-2 py-3 text-xs font-semibold text-muted">
                  <ExternalLink size={14} />
                  View image
                </span>
              </button>
            </Card>
          ) : null}

          {/* ==================================================
              ANALYSIS RECORD
          ================================================== */}

          <Card>
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-field-50 text-field-700">
                <Clock3 size={17} />
              </span>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-field-700">
                  Analysis record
                </p>

                <h2 className="mt-0.5 font-bold text-ink">Detection details</h2>
              </div>
            </div>

            <dl className="space-y-3 text-sm">
              {/* ==================================================
                  DATE
              ================================================== */}

        {!isRejected && (
  <div className="flex justify-between gap-4">
    <dt className="text-muted">Date</dt>

    <dd className="text-right font-semibold text-ink">
      {formatDate(prediction.detected_at ?? prediction.created_at)}
    </dd>
  </div>
)}

              {/* ==================================================
                  CROP
              ================================================== */}

              {prediction.crop_id ? (
                <div className="flex justify-between gap-4">
                  <dt className="inline-flex items-center gap-1.5 text-muted">
                    <Leaf size={14} />
                    Crop
                  </dt>

                  <dd className="text-right font-semibold text-ink">
                    <Link
                      to={`/crops/${encodeURIComponent(prediction.crop_id)}`}
                      className="text-field-700 hover:underline"
                    >
                      {crop?.crop_name ?? "View crop"}
                    </Link>
                  </dd>
                </div>
              ) : null}

              {/* ==================================================
                  LOCATION
              ================================================== */}

              {crop?.location ? (
                <div className="flex justify-between gap-4">
                  <dt className="inline-flex items-center gap-1.5 text-muted">
                    <MapPin size={14} />
                    Location
                  </dt>

                  <dd className="text-right font-semibold text-ink">
                    {crop.location}
                  </dd>
                </div>
              ) : null}

              {/* ==================================================
                  VARIETY
              ================================================== */}

              {crop?.variety ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Variety</dt>

                  <dd className="text-right font-semibold text-ink">
                    {crop.variety}
                  </dd>
                </div>
              ) : null}

              {/* ==================================================
                  SEVERITY
              ================================================== */}

             {!isRejected && prediction.severity ? (
  <div className="flex items-center justify-between gap-4">
    <dt className="text-muted">Severity</dt>
    <dd>
      <SeverityBadge severity={prediction.severity} />
    </dd>
  </div>
) : null}

              {/* ==================================================
                  ALERT
              ================================================== */}

              {!isRejected && prediction.alert_id  ? (
                <div className="flex justify-between gap-4">
                  <dt className="inline-flex items-center gap-1.5 text-muted">
                    <Bell size={14} />
                    Alert
                  </dt>

                  <dd className="text-right">
                    <Link
                      to="/alerts"
                      className="font-semibold text-field-700 hover:underline"
                    >
                      Created by backend
                    </Link>
                  </dd>
                </div>
              ) : null}
            </dl>
          </Card>

          {/* ==================================================
              ALERT CARD
          ================================================== */}

          {prediction.alert_id ? (
            <Card className="!border-amber-200 !bg-amber-50">
              <div className="flex items-start gap-3">
                <Bell size={18} className="mt-0.5 text-amber-700" />

                <div>
                  <h3 className="font-bold text-amber-950">
                    Crop alert created
                  </h3>

                  <p className="mt-1 text-sm leading-6 text-amber-900">
                    The backend generated an alert for this detection based on
                    its severity.
                  </p>

                  <Link
                    to="/alerts"
                    className="mt-3 inline-block text-sm font-bold text-amber-900 underline"
                  >
                    View alerts
                  </Link>
                </div>
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      {/* ======================================================
          ACTIONS
      ====================================================== */}

      <nav
        aria-label="Detection result actions"
        className="mt-6 flex flex-wrap gap-2"
      >
        <ButtonLink to="/history" variant="secondary">
          <Clock3 size={15} />
          View History
        </ButtonLink>

        <ButtonLink to="/alerts" variant="secondary">
          <Bell size={15} />
          View Alerts
        </ButtonLink>

        {prediction.crop_id ? (
          <ButtonLink
            to={`/crops/${encodeURIComponent(prediction.crop_id)}`}
            variant="secondary"
          >
            <Leaf size={15} />
            Back to Crop
          </ButtonLink>
        ) : null}
      </nav>

      {/* ======================================================
          IMAGE ZOOM
      ====================================================== */}

      {zoomed && prediction.image_url ? (
        <div
          className="fixed inset-0 z-[70] grid place-items-center bg-ink/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Leaf image zoom"
          onClick={() => setZoomed(false)}
        >
          <button
            ref={imageCloseRef}
            type="button"
            onClick={() => setZoomed(false)}
            className="absolute right-4 top-4 rounded-xl bg-white/10 p-3 text-white"
            aria-label="Close image"
          >
            <span aria-hidden="true">×</span>
          </button>

          <img
            src={prediction.image_url}
            alt={`Zoomed analyzed cotton leaf: ${prediction.predicted_class}`}
            className="max-h-[90vh] max-w-full object-contain"
          />
        </div>
      ) : null}
    </>
  );
}
