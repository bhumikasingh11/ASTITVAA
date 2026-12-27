import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listMyCases } from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import EmptyState from "../components/EmptyState";

const STATUS_FILTERS = [
  { id: "", label: "All" },
  { id: "draft", label: "Draft" },
  { id: "submitted", label: "Submitted" },
  { id: "under_review", label: "Under Review" },
  { id: "resolved", label: "Resolved" },
];

export const STATUS_BADGE = {
  draft: "bg-white/10 text-white/75 border-white/15",
  submitted: "bg-orange/15 text-orange border-orange/35",
  under_review: "bg-coral/15 text-coral border-coral/35",
  resolved: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
};

export default function MyCases() {
  const [cases, setCases] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    listMyCases(statusFilter ? { status: statusFilter } : {})
      .then(setCases)
      .catch((e) => setError(getErrorMessage(e, "Could not load your cases.")))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(load, [load]);

  return (
    <div className="max-w-5xl mx-auto px-5 md:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-peach tracking-[0.2em]">CASE MANAGEMENT</p>
          <h1 className="text-3xl font-extrabold text-offwhite mt-1">My Cases</h1>
          <p className="text-white/55 text-sm mt-1">
            Draft, submit, upload evidence, download PDF records, and track your complaints privately.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/saathi" className="btn-secondary !px-4 !py-2.5 text-sm">
            Draft with Saathi
          </Link>
          <Link to="/my-cases/new" className="btn-primary !px-4 !py-2.5 text-sm">
            + New Case
          </Link>
        </div>
      </div>

      {/* Transparent internal tracking disclaimer */}
      <div className="rounded-xl border border-peach/25 bg-peach/5 px-4 py-3 text-xs text-white/75 leading-relaxed">
        <strong className="text-peach">Note:</strong> Cases submitted here are tracked{" "}
        <strong>privately inside Astitva</strong>. They are <strong>NOT</strong> automatically filed with any
        government portal, labour office, or police station. Use{" "}
        <Link to="/find-help" className="text-coral font-semibold hover:underline">Find Help</Link>{" "}
        for official government grievance channels and verified helplines.
      </div>

      {/* Status filters */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s.id || "all"}
            type="button"
            onClick={() => setStatusFilter(s.id)}
            className={`text-xs font-semibold px-4 py-1.5 rounded-full border transition-colors ${
              statusFilter === s.id
                ? "bg-sunset text-[#1a1213] border-transparent"
                : "border-white/10 bg-elevated text-white/65 hover:text-offwhite"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {loading && <LoadingState message="Loading your cases..." />}
      {!loading && error && <ErrorBanner message={error} onRetry={load} />}
      {!loading && !error && cases.length === 0 && (
        <EmptyState
          title="No cases found"
          subtitle="Start a case directly or ask Saathi to prepare a complaint draft for you."
          action={<Link to="/my-cases/new" className="btn-primary text-sm">Create your first case</Link>}
        />
      )}

      {!loading && !error && cases.length > 0 && (
        <div className="space-y-3">
          {cases.map((c) => (
            <Link
              key={c.id}
              to={`/my-cases/${c.id}`}
              className="card p-5 block hover:border-coral/35 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-bold text-peach">{c.case_code}</span>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[c.status] || STATUS_BADGE.draft}`}>
                      {c.status.replace("_", " ").toUpperCase()}
                    </span>
                    <span className="text-[11px] text-white/45 capitalize">{c.pathway} pathway</span>
                  </div>
                  <h3 className="text-base font-bold text-offwhite truncate">{c.title}</h3>
                  <p className="text-xs text-white/50 mt-1">
                    {c.category}
                    {c.location_text ? ` • ${c.location_text}` : ""}
                    {` • ${c.evidence_count} evidence file${c.evidence_count === 1 ? "" : "s"}`}
                  </p>
                </div>
                <span className="text-xs text-white/40 shrink-0">
                  Updated {new Date(c.updated_at).toLocaleDateString()}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
