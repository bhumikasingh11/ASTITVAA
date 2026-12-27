import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getSaathiHistory } from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import EmptyState from "../components/EmptyState";

export default function SaathiHistory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    getSaathiHistory()
      .then(setItems)
      .catch((e) => setError(getErrorMessage(e, "Could not load your Saathi history.")))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-offwhite">Saathi History</h1>
        <p className="text-white/50 mt-1">Your previously saved action plans.</p>
      </div>

      {loading && <LoadingState message="Loading your history..." />}
      {!loading && error && <ErrorBanner message={error} onRetry={load} />}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="Your previous support plans will appear here."
          subtitle="Once you save a Saathi conversation, it'll show up in this list."
          action={<Link to="/saathi" className="btn-primary text-sm">Talk to Saathi</Link>}
        />
      )}

      {!loading && !error && items.length > 0 && (
        <div className="space-y-3">
          {items.map((item) => (
            <Link key={item.id} to={`/saathi/history/${item.id}`} className="card p-5 flex items-center justify-between gap-4 hover:border-coral/30 transition-colors block">
              <div className="min-w-0">
                <p className="text-xs text-white/40">{new Date(item.created_at).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</p>
                <p className="font-semibold text-offwhite mt-1 truncate">{item.summary || "Saathi conversation"}</p>
              </div>
              <span className="text-xs bg-elevated border border-white/10 rounded-full px-3 py-1 text-coral font-semibold shrink-0">
                {item.category || "General"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
