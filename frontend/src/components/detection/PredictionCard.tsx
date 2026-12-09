import {
  BarChart3,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";

import type { Prediction } from "../../types/models";
import {
  Card,
  ConfidenceMeter,
  SeverityBadge,
} from "../common/ui";
import { formatConfidence } from "../../utils/display";

export function PredictionCard({
  prediction,
}: {
  prediction: Prediction;
}) {
  const isRejected =
    prediction.accepted === false ||
    prediction.status?.toLowerCase() === "rejected";

  const top = prediction.top_predictions ?? [];

  // ----------------------------------------------------------
  // Rejected input: show validation feedback, not a diagnosis.
  // ----------------------------------------------------------

  if (isRejected) {
    return (
      <Card className="border-amber-200 bg-amber-50/50">
        <div className="flex items-start gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-amber-700">
            <ShieldAlert size={22} />
          </span>

          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-800">
              Input validation
            </p>

            <h2 className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-ink">
              Image rejected
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-700">
              {prediction.message ??
                "This image may not be a valid cotton-leaf image. Please upload a clear image of a cotton leaf for disease analysis."}
            </p>

            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white p-4">
              <ShieldAlert
                size={20}
                className="shrink-0 text-amber-700"
              />

              <div>
                <p className="text-xs font-semibold text-muted">
                  Analysis status
                </p>

                <p className="mt-1 text-sm font-bold text-amber-800">
                  Rejected
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-5 text-muted">
              Disease classification was not performed. No
              disease-specific recommendation is available for
              this image.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  // ----------------------------------------------------------
  // Normal result: preserve the existing disease display.
  // ----------------------------------------------------------

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden !p-0">
        <div className="border-b border-line bg-gradient-to-r from-field-50 to-white p-5 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-field-700">
            Detected condition
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              {prediction.predicted_class}
            </h2>

            <SeverityBadge severity={prediction.severity} />
          </div>
        </div>

        <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
          <div>
            <ConfidenceMeter value={prediction.confidence} />

            <p className="mt-3 text-xs leading-5 text-muted">
              Model confidence is a measure of model output,
              not a guaranteed agricultural diagnosis.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-earth p-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-field-700">
              <CheckCircle2 size={19} />
            </span>

            <div>
              <p className="text-xs font-semibold text-muted">
                Analysis status
              </p>

              <p className="mt-1 text-sm font-bold capitalize text-ink">
                {prediction.status ?? "Completed"}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {top.length ? (
        <Card>
          <div className="mb-5 flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-field-50 text-field-700">
              <BarChart3 size={18} />
            </span>

            <div>
              <h3 className="font-bold text-ink">
                Top predictions
              </h3>

              <p className="text-xs text-muted">
                Other likely conditions considered by the model
              </p>
            </div>
          </div>

          <ol className="space-y-3">
            {top.slice(0, 5).map((item, index) => (
              <li
                key={`${item.class_name}-${index}`}
                className="flex items-center gap-3"
              >
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-bold ${
                    index === 0
                      ? "bg-field-700 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {index + 1}
                </span>

                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                  {item.class_name}
                </span>

                <span className="text-sm font-bold tabular-nums text-muted">
                  {formatConfidence(item.confidence)}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      ) : null}
    </div>
  );
}