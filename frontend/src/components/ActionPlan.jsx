import { useState } from "react";

export default function ActionPlan({
  result,
  onSelectChoice,
  onSpeak,
  speaking,
  onStopSpeak,
  onRetryTranslation,
  retryingTranslation,
  onGenerateDraft,
  generatingDraft,
}) {
  const { ai_response, original_language, translation } = result || {};
  const [checkedItems, setCheckedItems] = useState({});

  if (!ai_response) return null;

  const toggleChecklist = (index) => {
    setCheckedItems((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const urgency = ai_response.urgency || "normal";
  const spokenText = [
    ai_response.reply || ai_response.summary,
    ai_response.immediate_safety,
    ...(ai_response.support_checklist || []).slice(0, 4),
  ]
    .filter(Boolean)
    .join(". ");

  return (
    <div className="space-y-5">
      {/* Emergency Banner */}
      {urgency === "emergency" && (
        <div className="rounded-xl2 border border-sunsetred/50 bg-sunsetred/15 p-5">
          <p className="text-xs font-extrabold text-sunsetred tracking-wider uppercase mb-1">
            Immediate Safety Alert
          </p>
          <p className="text-sm text-offwhite leading-relaxed">
            If you or someone else is in immediate danger, please move to a safer place and contact{" "}
            <strong className="text-peach">Emergency 112</strong>{" "}
            (Women Helpline: <strong className="text-peach">181</strong> • Child Helpline:{" "}
            <strong className="text-peach">1098</strong>).
          </p>
        </div>
      )}

      {/* Header + TTS + Translation Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-peach tracking-[0.2em]">SAATHI SUPPORT PLAN</p>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            {ai_response.category && (
              <span className="text-xs bg-elevated border border-white/10 rounded-full px-3 py-1 text-coral font-semibold">
                {ai_response.category}
              </span>
            )}
            {original_language && original_language !== "unknown" && (
              <span className="text-xs bg-elevated border border-white/10 rounded-full px-3 py-1 text-white/55">
                Detected: {original_language === "hi" ? "Hindi" : original_language === "hi-Latn" ? "Hinglish" : "English"}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onSpeak && (
            <button
              type="button"
              onClick={() => (speaking ? onStopSpeak?.() : onSpeak(spokenText))}
              className="btn-secondary !px-3.5 !py-2 text-xs flex items-center gap-1.5"
            >
              <span>{speaking ? "■ Stop" : "🔊 Read Aloud"}</span>
            </button>
          )}
          {onGenerateDraft && (
            <button
              type="button"
              onClick={onGenerateDraft}
              disabled={generatingDraft}
              className="btn-primary !px-3.5 !py-2 text-xs disabled:opacity-50"
            >
              {generatingDraft ? "Drafting..." : "Draft Complaint"}
            </button>
          )}
        </div>
      </div>

      {/* Translation fallback / retry banner */}
      {translation?.failed && (
        <div className="rounded-xl border border-orange/40 bg-orange/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-offwhite/85">
            {translation.error || "Translation could not be completed. Showing available text."}
          </p>
          {onRetryTranslation && (
            <button
              type="button"
              onClick={onRetryTranslation}
              disabled={retryingTranslation}
              className="text-xs font-bold text-orange hover:text-peach underline disabled:opacity-50"
            >
              {retryingTranslation ? "Retrying..." : "Retry Translation"}
            </button>
          )}
        </div>
      )}

      {/* Support summary */}
      <div className="card p-5">
        <p className="text-xs font-bold text-peach tracking-wide mb-2">WHAT WE UNDERSTAND</p>
        <p className="text-offwhite/90 text-sm leading-relaxed">{ai_response.summary}</p>
        {ai_response.support_message && (
          <p className="text-coral/90 text-sm italic mt-3 pt-3 border-t border-white/5">
            "{ai_response.support_message}"
          </p>
        )}
      </div>

      {/* Immediate Safety */}
      {ai_response.immediate_safety && (
        <div className="card p-5 border-dustypink/25">
          <p className="text-xs font-bold text-dustypink tracking-wide mb-2">FIRST — YOUR SAFETY</p>
          <p className="text-white/80 text-sm leading-relaxed">{ai_response.immediate_safety}</p>
        </div>
      )}

      {/* Simple Rights Explanation */}
      {ai_response.rights_explanation && (
        <div className="card p-5 border-peach/20">
          <p className="text-xs font-bold text-peach tracking-wide mb-2">YOUR RIGHTS (SIMPLIFIED)</p>
          <p className="text-white/80 text-sm leading-relaxed">{ai_response.rights_explanation}</p>
        </div>
      )}

      {/* Action Checklist */}
      {ai_response.support_checklist?.length > 0 && (
        <div className="card p-5">
          <p className="text-xs font-bold text-peach tracking-wide mb-1">YOUR SUPPORT CHECKLIST</p>
          <p className="text-white/40 text-xs mb-3">Take it one step at a time.</p>
          <div className="space-y-2">
            {ai_response.support_checklist.map((step, i) => {
              const checked = !!checkedItems[i];
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleChecklist(i)}
                  className="w-full flex items-start gap-3 text-left rounded-xl p-2.5 hover:bg-white/[0.03] transition-colors"
                >
                  <span
                    className={`w-5 h-5 mt-0.5 shrink-0 rounded-md border flex items-center justify-center text-xs transition-colors ${
                      checked ? "bg-coral border-coral text-[#1a1213]" : "border-white/20 text-transparent"
                    }`}
                  >
                    ✓
                  </span>
                  <span className={`text-sm leading-relaxed ${checked ? "text-white/35 line-through" : "text-white/85"}`}>
                    {step}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Follow-up questions */}
      {ai_response.follow_up_questions?.length > 0 && onSelectChoice && (
        <div className="card p-5">
          <p className="text-xs font-bold text-peach tracking-wide mb-2">TO HELP YOU BETTER</p>
          <div className="space-y-2">
            {ai_response.follow_up_questions.map((q, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onSelectChoice(q)}
                className="w-full text-left rounded-xl border border-white/10 bg-white/[0.02] px-4 py-2.5 text-sm text-white/80 hover:text-offwhite hover:border-coral/40 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Evidence to preserve */}
      {ai_response.evidence_to_preserve?.length > 0 && (
        <div className="card p-5">
          <p className="text-xs font-bold text-peach tracking-wide mb-2">EVIDENCE TO KEEP SAFE</p>
          <ul className="space-y-1.5">
            {ai_response.evidence_to_preserve.map((ev, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-white/75">
                <span className="text-coral">•</span>
                <span>{ev}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Verified official references */}
      {ai_response.official_references?.length > 0 && (
        <div className="card p-5">
          <p className="text-xs font-bold text-peach tracking-wide mb-3">VERIFIED OFFICIAL SUPPORT</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {ai_response.official_references.map((ref, i) => (
              <div key={i} className="rounded-xl border border-white/10 bg-elevated/60 p-3.5">
                <p className="text-sm font-bold text-offwhite">{ref.name}</p>
                {ref.description && <p className="text-xs text-white/55 mt-1">{ref.description}</p>}
                <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs">
                  {ref.phone && (
                    <a href={`tel:${ref.phone}`} className="font-bold text-peach hover:underline">
                      Call {ref.phone}
                    </a>
                  )}
                  {ref.url && (
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-coral hover:text-peach"
                    >
                      Official Site →
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Next choices */}
      {ai_response.next_choices?.length > 0 && onSelectChoice && (
        <div className="flex flex-wrap gap-2">
          {ai_response.next_choices.map((choice, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onSelectChoice(choice)}
              className="text-xs font-semibold px-4 py-2 rounded-full border border-white/15 bg-elevated text-white/80 hover:border-coral/50 hover:text-offwhite transition-colors"
            >
              → {choice}
            </button>
          ))}
        </div>
      )}

      <p className="text-white/35 text-xs text-center leading-relaxed max-w-2xl mx-auto">
        {ai_response.safety_note}{" "}
        Astitva Saathi provides general information and support guidance, not legal representation.
      </p>
    </div>
  );
}
