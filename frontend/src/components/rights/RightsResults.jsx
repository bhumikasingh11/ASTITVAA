import React from "react";
import LegalSourceCard from "./LegalSourceCard";
import ConcernLevel from "./ConcernLevel";
import { officialSupportResources, legalDisclaimer } from "../../data/rightsData";

export default function RightsResults({
  category,
  selectedSituations,
  userDescription,
  matchedResources,
  onEditSelection,
  onReset
}) {
  // Get labels for selected situation IDs
  const situationLabels = selectedSituations.map((sitId) => {
    const found = category?.situations.find((s) => s.id === sitId);
    return found ? found.label : sitId;
  });

  const domainSupport = officialSupportResources[category?.id] || [];

  return (
    <div className="space-y-10 animate-fadeIn">
      {/* Top Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <span className="text-xs uppercase tracking-wider text-coral font-bold">
            {category?.title}
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-offwhite tracking-tight">
            POSSIBLE RIGHTS & LEGAL INFORMATION
          </h1>
          <p className="text-sm text-white/70 mt-1">
            Based on the situations you selected, these laws or official resources MAY be relevant.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onEditSelection}
            className="btn-secondary text-xs !px-4 !py-2"
          >
            ← Edit Selection
          </button>
          <button
            type="button"
            onClick={onReset}
            className="btn-secondary text-xs !px-4 !py-2"
          >
            Start Over
          </button>
        </div>
      </div>

      {/* Selected Context summary */}
      <div className="card p-5 space-y-3 bg-surface/80">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-white/50 uppercase tracking-wider">
            Selected Situations:
          </span>
          {situationLabels.map((label, i) => (
            <span key={i} className="chip text-xs !py-1 text-peach border-peach/20">
              {label}
            </span>
          ))}
        </div>

        {userDescription && userDescription.trim() && (
          <div className="pt-2 border-t border-white/5">
            <span className="text-xs font-bold text-white/50 uppercase tracking-wider block mb-1">
              Your Notes (Local Context):
            </span>
            <p className="text-xs text-white/70 italic bg-elevated/40 p-3 rounded-lg border border-white/5">
              "{userDescription}"
            </p>
          </div>
        )}
      </div>

      {/* CONCERN LEVEL & SAFETY GUIDANCE */}
      <ConcernLevel selectedSituations={selectedSituations} />

      {/* Matched Resources List */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-offwhite">
          Relevant Legal Information & Codes
        </h2>

        {matchedResources.length > 0 ? (
          <div className="grid grid-cols-1 gap-6">
            {matchedResources.map((resource) => (
              <LegalSourceCard key={resource.id} resource={resource} />
            ))}
          </div>
        ) : (
          <div className="card p-8 text-center space-y-4 border-dashed border-white/20">
            <h3 className="text-lg font-bold text-offwhite">
              We couldn't find a verified legal resource for this selection in our current information set.
            </h3>
            <p className="text-sm text-white/70 max-w-lg mx-auto">
              Please check the official government sources or consider seeking qualified legal assistance.
            </p>
          </div>
        )}
      </div>

      {/* OFFICIAL SUPPORT RESOURCES */}
      <div className="card p-6 md:p-8 space-y-4">
        <h2 className="text-xl font-bold text-offwhite">
          OFFICIAL SUPPORT RESOURCES
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {domainSupport.map((sup, i) => (
            <a
              key={i}
              href={sup.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-4 rounded-xl bg-elevated border border-white/10 hover:border-coral/40 transition-all flex flex-col justify-between gap-2 group"
            >
              <div>
                <h4 className="text-sm font-bold text-offwhite group-hover:text-peach transition-colors">
                  {sup.title}
                </h4>
                <p className="text-xs text-white/60 mt-1">{sup.note}</p>
              </div>
              <span className="text-xs font-semibold text-coral flex items-center gap-1">
                Visit Official Website →
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* MANDATORY LEGAL DISCLAIMER */}
      <div className="p-5 rounded-xl bg-elevated/60 border border-white/10 text-center space-y-2">
        <p className="text-xs text-white/60 leading-relaxed max-w-4xl mx-auto">
          <strong className="text-white/80">LEGAL DISCLAIMER:</strong> {legalDisclaimer}
        </p>
      </div>
    </div>
  );
}
