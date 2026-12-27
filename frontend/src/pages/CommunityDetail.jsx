import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  getCommunityIssue,
  listCommunityResponses,
  createCommunityResponse,
  reportCommunity,
} from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import EmptyState from "../components/EmptyState";

export default function CommunityDetail() {
  const { id } = useParams();

  const [issue, setIssue] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Response form
  const [content, setContent] = useState("");
  const [respError, setRespError] = useState("");
  const [respSubmitting, setRespSubmitting] = useState(false);

  // Report
  const [reportTarget, setReportTarget] = useState(null); // { issue_id } or { response_id }
  const [reportReason, setReportReason] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportMsg, setReportMsg] = useState("");

  const loadIssue = useCallback(() => {
    setLoading(true);
    setError("");
    Promise.all([getCommunityIssue(id), listCommunityResponses(id)])
      .then(([issueData, respData]) => {
        setIssue(issueData);
        setResponses(respData);
      })
      .catch((e) => setError(getErrorMessage(e, "Could not load this issue.")))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => { loadIssue(); }, [loadIssue]);

  const loadResponses = () => {
    listCommunityResponses(id)
      .then(setResponses)
      .catch(() => {});
  };

  const RESPONSE_MAX_WORDS = 150;
  const respWordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  const handleRespond = (e) => {
    e.preventDefault();
    setRespError("");
    if (content.trim().length < 5) {
      setRespError("Please write a response.");
      return;
    }
    if (respWordCount > RESPONSE_MAX_WORDS) {
      setRespError(`Response must be ${RESPONSE_MAX_WORDS} words or fewer.`);
      return;
    }
    setRespSubmitting(true);
    createCommunityResponse(id, { content })
      .then(() => {
        setContent("");
        setIssue((prev) => (prev ? { ...prev, response_count: (prev.response_count ?? 0) + 1 } : prev));
        loadResponses();
      })
      .catch((e) => setRespError(getErrorMessage(e, "Could not submit response.")))
      .finally(() => setRespSubmitting(false));
  };

  const handleReport = (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    setReportSubmitting(true);
    reportCommunity({ ...reportTarget, reason: reportReason })
      .then(() => {
        setReportMsg("Report submitted. Thank you.");
        setTimeout(() => { setReportTarget(null); setReportReason(""); setReportMsg(""); }, 1500);
      })
      .catch(() => setReportMsg("Could not submit report."))
      .finally(() => setReportSubmitting(false));
  };

  if (loading) return <div className="max-w-3xl mx-auto px-5 md:px-8 py-12"><LoadingState message="Loading issue..." /></div>;
  if (error) return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12">
      <ErrorBanner message={error} onRetry={loadIssue} />
      <Link to="/community" className="inline-block mt-4 text-sm text-coral hover:text-peach transition-colors">← Back to Community</Link>
    </div>
  );
  if (!issue) return null;

  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12">
      {/* Back link */}
      <Link to="/community" className="inline-block mb-6 text-sm text-coral hover:text-peach transition-colors">
        ← Back to Community
      </Link>

      {/* Issue card */}
      <div className="card p-6 mb-8">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className="text-xs font-semibold bg-elevated border border-white/10 rounded-full px-2.5 py-0.5 text-peach">
            {issue.category}
          </span>
          <span className="text-xs text-white/40">
            {new Date(issue.created_at).toLocaleDateString()}
          </span>
        </div>

        <p className="text-white/80 leading-relaxed mb-4">{issue.description}</p>

        <div className="flex items-center gap-4 pt-3 border-t border-white/5">
          <span className="text-xs text-white/40">
            {issue.response_count ?? 0} response{issue.response_count !== 1 ? "s" : ""}
          </span>
          <button
            onClick={() => { setReportTarget({ issue_id: issue.id }); setReportReason(""); setReportMsg(""); }}
            className="text-xs text-white/30 hover:text-sunsetred transition-colors"
          >
            ⚑ Report Issue
          </button>
        </div>
      </div>

      {/* Responses section */}
      <h2 className="text-lg font-bold text-offwhite mb-4">Responses</h2>

      {responses.length === 0 ? (
        <EmptyState title="No responses yet" subtitle="Be the first to respond to this issue." />
      ) : (
        <div className="flex flex-col gap-4 mb-8">
          {responses.map((r) => (
            <div key={r.id} className="card p-4">
              <p className="text-white/80 text-sm leading-relaxed mb-2">{r.content}</p>
              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                <span className="text-xs text-white/40">
                  {new Date(r.created_at).toLocaleDateString()}
                </span>
                <button
                  onClick={() => { setReportTarget({ response_id: r.id }); setReportReason(""); setReportMsg(""); }}
                  className="text-xs text-white/30 hover:text-sunsetred transition-colors"
                >
                  ⚑ Report
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Respond form */}
      <form onSubmit={handleRespond} className="card p-6 mt-6">
        <h3 className="text-base font-bold text-offwhite mb-3">Add a Response</h3>

        <label className="block text-sm text-white/60 mb-1">
          Your response{" "}
          <span className={`text-white/30 ${respWordCount > RESPONSE_MAX_WORDS ? "text-sunsetred" : ""}`}>
            ({respWordCount}/{RESPONSE_MAX_WORDS} words)
          </span>
        </label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={1500}
          rows={3}
          className="input-field mb-3 resize-none"
          placeholder={`Share your thoughts or experience (up to ${RESPONSE_MAX_WORDS} words)...`}
        />

        {respError && <ErrorBanner message={respError} />}

        <button
          type="submit"
          disabled={respSubmitting || respWordCount > RESPONSE_MAX_WORDS}
          className="btn-primary w-full mt-2 !py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          {respSubmitting ? "Submitting..." : "Submit Response"}
        </button>
      </form>

      {/* Report modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <form onSubmit={handleReport} className="card p-6 w-full max-w-sm">
            <h3 className="text-lg font-bold text-offwhite mb-3">Report Content</h3>
            {reportMsg ? (
              <p className="text-sm text-white/60">{reportMsg}</p>
            ) : (
              <>
                <label className="block text-sm text-white/60 mb-1">Reason</label>
                <input
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="input-field mb-4"
                  placeholder="Why is this inappropriate?"
                  maxLength={200}
                />
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setReportTarget(null)}
                    className="btn-secondary flex-1 !py-2 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reportSubmitting || !reportReason.trim()}
                    className="btn-primary flex-1 !py-2 text-sm disabled:opacity-50"
                  >
                    {reportSubmitting ? "Sending..." : "Submit Report"}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
