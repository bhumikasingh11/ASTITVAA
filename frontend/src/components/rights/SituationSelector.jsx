import React from "react";

export default function SituationSelector({
  category,
  selectedSituations,
  onToggleSituation,
  userDescription,
  onDescriptionChange,
  onBack,
  onSubmit
}) {
  const isFormValid = selectedSituations.length > 0;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Category header indicator & back button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-elevated border border-white/10">
        <div>
          <span className="text-xs uppercase tracking-wider text-coral font-semibold">
            Selected Domain
          </span>
          <h2 className="text-lg font-bold text-offwhite">
            {category.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="btn-secondary text-xs !px-4 !py-2 self-start sm:self-auto"
        >
          ← Change Domain
        </button>
      </div>

      {/* Situation Checkboxes */}
      <div>
        <h3 className="text-xl font-bold text-offwhite mb-2">
          SELECT SITUATION(S)
        </h3>
        <p className="text-sm text-white/60 mb-4">
          Select all categories that apply to your concern. You can pick multiple.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {category.situations.map((sit) => {
            const isChecked = selectedSituations.includes(sit.id);
            return (
              <label
                key={sit.id}
                className={`flex items-center gap-3 p-4 rounded-xl border transition-all cursor-pointer select-none ${
                  isChecked
                    ? "bg-elevated border-coral/60 text-offwhite shadow-sm"
                    : "bg-surface border-white/5 text-white/70 hover:border-white/20 hover:text-offwhite"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleSituation(sit.id)}
                  className="w-5 h-5 rounded border-white/20 bg-elevated text-coral focus:ring-coral/40 focus:ring-offset-bg accent-[#F28B7B]"
                />
                <span className="text-sm font-medium">{sit.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Optional Description */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="user-description" className="section-heading !text-lg">
            TELL US WHAT HAPPENED <span className="text-white/40 text-sm font-normal">(OPTIONAL)</span>
          </label>
          <span className="text-xs text-white/40">Local state only — never sent to AI</span>
        </div>
        <textarea
          id="user-description"
          rows={4}
          value={userDescription}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder="Describe the situation in your own words..."
          className="input-field resize-none"
        />
        <p className="text-xs text-white/40 italic">
          Note: This description stays strictly on your device to keep your context visible on your screen. It is never transmitted to any AI service.
        </p>
      </div>

      {/* Action buttons */}
      <div className="flex items-center justify-end gap-4 pt-4 border-t border-white/10">
        <button
          type="button"
          onClick={onBack}
          className="btn-secondary"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={!isFormValid}
          className={`btn-primary ${
            !isFormValid ? "opacity-40 cursor-not-allowed hover:scale-100 hover:brightness-100" : ""
          }`}
        >
          View Matching Rights & Legal Info →
        </button>
      </div>
    </div>
  );
}
