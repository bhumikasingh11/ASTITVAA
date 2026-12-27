import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { getSaathiDetail } from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import ActionPlan from "../components/ActionPlan";

export default function SaathiHistoryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    getSaathiDetail(id)
      .then(setDetail)
      .catch((e) => setError(getErrorMessage(e, "Could not load this saved plan.")))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  if (loading) return <LoadingState message="Loading your saved plan..." />;
  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-16">
        <ErrorBanner message={error} onRetry={load} />
        <Link to="/saathi/history" className="text-coral text-sm font-semibold mt-4 inline-block">← Back to history</Link>
      </div>
    );
  }

  const result = {
    ai_response: detail.ai_response,
    original_language: detail.original_language,
    target_language: detail.target_language,
  };

  const handleCreateCase = () => {
    const d = detail.complaint_draft || {};
    navigate("/my-cases/new", {
      state: {
        prefill: {
          saathi_request_id: detail.id,
          pathway: detail.pathway || "unsure",
          category: d.category || detail.ai_response?.category || "Other",
          title: d.title || `${detail.ai_response?.category || "Support"} Case`,
          description: detail.ai_response?.summary || detail.original_text,
          draft_text: d.body || "",
          original_language: detail.original_language || "en",
        },
      },
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/saathi/history" className="text-white/50 text-sm font-semibold hover:text-coral">
          ← Back to history
        </Link>
        <button onClick={handleCreateCase} className="btn-primary !px-4 !py-2 text-xs">
          Create Case in My Cases →
        </button>
      </div>

      <ActionPlan result={result} />

      {detail.complaint_draft?.body && (
        <div className="card p-5 space-y-2 border-coral/30">
          <p className="text-xs font-bold text-coral uppercase tracking-wider">Saved Draft</p>
          <pre className="text-xs text-white/80 whitespace-pre-wrap font-mono leading-relaxed">
            {detail.complaint_draft.body}
          </pre>
        </div>
      )}
    </div>
  );
}
