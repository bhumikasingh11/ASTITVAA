import React from "react";
import { getConcernLevel } from "../../data/concernLevels";

export default function ConcernLevel({ selectedSituations }) {
  const level = getConcernLevel(selectedSituations);

  return (
    <div className="card p-6 md:p-8 space-y-6 relative overflow-hidden bg-surface">
      {/* Top Border Stripe matching level color */}
      <div className={`absolute top-0 left-0 right-0 h-1.5 ${level.borderStripe}`} />

      {/* Header with Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`chip text-xs font-bold uppercase tracking-wider ${level.badgeColor}`}>
            {level.badge}
          </span>
        </div>
      </div>

      {/* Main Guidance Text */}
      <div className="space-y-2">
        <h3 className="text-xl font-bold text-offwhite tracking-tight">
          {level.title}
        </h3>
        <p className="text-sm font-semibold text-offwhite/90 leading-relaxed">
          {level.summary}
        </p>
      </div>

      {/* Safety Notice Box */}
      <div className="p-4 rounded-xl bg-elevated/70 border border-white/10 text-sm text-white/80 leading-relaxed space-y-1">
        <span className="text-xs font-bold uppercase tracking-wider text-peach block">
          SAFETY GUIDANCE NOTE
        </span>
        <p className="italic">{level.guidanceNote}</p>
      </div>

      {/* Recommended Next Steps */}
      <div className="space-y-4 pt-2 border-t border-white/5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-white/50">
          POSSIBLE NEXT STEPS
        </h4>
        <div className="space-y-3">
          {level.nextSteps.map((step, idx) => (
            <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-elevated/40 border border-white/5">
              <span className="text-xs font-bold text-coral shrink-0 mt-0.5">{idx + 1}.</span>
              <div>
                {step.title && (
                  <h5 className="text-sm font-bold text-offwhite mb-0.5">
                    {step.title}
                  </h5>
                )}
                <p className="text-xs text-white/70 leading-relaxed">
                  {step.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
