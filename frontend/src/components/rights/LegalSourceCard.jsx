import React from "react";

export default function LegalSourceCard({ resource }) {
  return (
    <div className="card p-6 md:p-8 space-y-6 relative overflow-hidden">
      {/* Accent top border stripe */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-sunset" />

      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="chip text-xs font-semibold !py-0.5 !px-2.5 text-peach border-peach/30">
              LEGISLATION / RESOURCE
            </span>
            {resource.year && (
              <span className="text-xs text-white/50 font-medium">
                Year: {resource.year}
              </span>
            )}
          </div>
          <h3 className="text-xl font-bold text-offwhite tracking-tight">
            {resource.actName}
          </h3>
          {resource.section && (
            <p className="text-sm font-semibold text-coral mt-1">
              Section: {resource.section}
            </p>
          )}
        </div>
      </div>

      {/* What it covers */}
      <div className="space-y-1 bg-elevated/50 p-4 rounded-xl border border-white/5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-white/50">
          WHAT IT COVERS
        </h4>
        <p className="text-sm text-offwhite/90 leading-relaxed">
          {resource.explanation}
        </p>
      </div>

      {/* Why it may be relevant */}
      <div className="space-y-1 bg-elevated/50 p-4 rounded-xl border border-white/5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-coral">
          WHY IT MAY BE RELEVANT
        </h4>
        <p className="text-sm text-white/80 leading-relaxed">
          {resource.relevance}
        </p>
      </div>

      {/* Official Source Prominent Box */}
      <div className="p-5 rounded-xl bg-elevated border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-peach">
            OFFICIAL SOURCE
          </div>
          <p className="text-sm font-bold text-offwhite">
            {resource.sourceName}
          </p>
          <p className="text-xs text-white/50">
            Authority: {resource.authority}
          </p>
        </div>

        <a
          href={resource.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary text-xs font-bold !px-4 !py-2.5 text-center shrink-0 flex items-center justify-center gap-2 hover:text-peach"
        >
          View official legislation →
        </a>
      </div>
    </div>
  );
}
