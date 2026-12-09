import { Bot, ShieldCheck, TriangleAlert } from "lucide-react";

import type { Recommendation } from "../../types/models";

import { Card, Notice, SeverityBadge } from "../common/ui";

import { listText } from "../../utils/display";

export function RecommendationPanels({
  recommendation,
  severity,
}: {
  recommendation?: Recommendation | null;
  severity?: string;
}) {
  const rule = recommendation?.rule_engine;
  const ai = recommendation?.ai_enhanced;

  const actions = listText(rule?.actions);
  const steps = listText(ai?.action_steps);

  return (
    <div className="space-y-5">
      {/* =====================================================
          VERIFIED GUIDANCE
      ===================================================== */}

      <Card>
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-field-50 text-field-700">
              <ShieldCheck size={19} />
            </span>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-field-700">
                Verified Guidance
              </p>

              <h2 className="mt-0.5 text-lg font-bold text-ink">
                {rule?.title ?? "Recommended actions"}
              </h2>
            </div>
          </div>

          <SeverityBadge severity={rule?.severity ?? severity} />
        </div>

        {/* =================================================
            VERIFIED ACTIONS
        ================================================= */}

        {actions.length ? (
          <ul className="space-y-3">
            {actions.map((action, index) => (
              <li
                key={`${index}-${action}`}
                className="flex gap-3 text-sm leading-6 text-slate-700"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-field-600" />

                {action}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm leading-6 text-muted">
            No rule-based actions were included in this result.
          </p>
        )}

        {/* =================================================
            VERIFIED WARNING
        ================================================= */}

        {rule?.warning ? (
          <div className="mt-4">
            <Notice tone="warning">
              <span className="inline-flex items-start gap-2">
                <TriangleAlert size={16} className="mt-0.5 shrink-0" />

                {rule.warning}
              </span>
            </Notice>
          </div>
        ) : null}

        {/* =================================================
            NO GUIDANCE
        ================================================= */}

        {!rule && !ai ? (
          <p className="text-sm text-muted">
            Verified guidance is unavailable in this result.
          </p>
        ) : null}
      </Card>

      {/* =====================================================
          AI-ENHANCED EXPLANATION
          
          This entire card is shown ONLY when the backend
          successfully returns an AI-enhanced recommendation.
      ===================================================== */}

      {ai ? (
        <Card className="!border-sky-100 !bg-sky-50/50">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-sky-700">
              <Bot size={19} />
            </span>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-sky-800">
                AI-Enhanced Explanation
              </p>

              <p className="mt-0.5 text-xs text-sky-900">
                An explanation of the predefined verified guidance
              </p>
            </div>
          </div>

          {/* =================================================
              FARMER MESSAGE
          ================================================= */}

          {ai.farmer_message ? (
            <p className="text-sm font-semibold leading-6 text-ink">
              {ai.farmer_message}
            </p>
          ) : null}

          {/* =================================================
              EXPLANATION
          ================================================= */}

          {ai.explanation ? (
            <p className="mt-3 text-sm leading-6 text-slate-700">
              {ai.explanation}
            </p>
          ) : null}

          {/* =================================================
              ACTION STEPS
          ================================================= */}

          {steps.length ? (
            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Action steps
              </p>

              <ol className="mt-2 space-y-2">
                {steps.map((step, index) => (
                  <li
                    key={`${index}-${step}`}
                    className="flex gap-3 text-sm leading-6 text-slate-700"
                  >
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white text-[11px] font-bold text-sky-800">
                      {index + 1}
                    </span>

                    {step}
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {/* =================================================
              AI CAUTION
          ================================================= */}

          {ai.caution ? (
            <div className="mt-4">
              <Notice tone="warning">{ai.caution}</Notice>
            </div>
          ) : null}

          {/* =================================================
              AI DISCLAIMER
          ================================================= */}

          <p className="mt-4 text-xs leading-5 text-muted">
            AI helps explain the predefined recommendation; it is not a
            definitive diagnosis.
          </p>
        </Card>
      ) : null}
    </div>
  );
}
