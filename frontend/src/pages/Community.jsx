import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { listCommunityIssues, createCommunityIssue, reportCommunity, transcribeAudio } from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import { useAudioRecorder } from "../hooks/useAudioRecorder";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import EmptyState from "../components/EmptyState";

const CATEGORIES = [
  "Workplace Harassment",
  "Wage & Payment Issues",
  "Inequality",
  "Discrimination",
  "Unsafe Working Conditions",
  "Exploitation",
  "Identity-Related Problems",
  "Employment Difficulties",
  "Other",
];

export default function Community() {
  const [issues, setIssues] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const handleVoiceRecorded = useCallback(async (blob, filename) => {
    setTranscribing(true);
    setFormError("");
    try {
      const res = await transcribeAudio(blob, "", filename);
      const text = (res?.transcript || res?.text || "").trim();
      if (text) {
        setDescription((prev) => `${prev ? `${prev} ` : ""}${text}`.slice(0, 300));
      } else {
        setFormError("Could not transcribe speech clearly. Please type or try again.");
      }
    } catch (err) {
      setFormError(getErrorMessage(err, "Voice transcription is unavailable right now. Please type your message."));
    } finally {
      setTranscribing(false);
    }
  }, []);

  const recorder = useAudioRecorder({ maxSeconds: 45, onRecorded: handleVoiceRecorded });

  // Report state
  const [reportIssueId, setReportIssueId] = useState(null);
  const [reportReason, setReportReason] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    listCommunityIssues()
      .then(setIssues)
      .catch((e) => setError(getErrorMessage(e, "Could not load community issues.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");

    if (!category) { setFormError("Please select a category."); return; }
    if (description.length < 10 || description.length > 300) {
      setFormError("Description must be 10–300 characters."); return;
    }

    setSubmitting(true);
    createCommunityIssue({ category, description })
      .then(() => {
        setCategory("");
        setDescription("");
        setShowForm(false);
        load();
      })
      .catch((e) => setFormError(getErrorMessage(e, "Could not submit issue.")))
      .finally(() => setSubmitting(false));
  };

  const handleReport = (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    setReportSubmitting(true);
    reportCommunity({ issue_id: reportIssueId, reason: reportReason })
      .then(() => {
        setReportSuccess("Report submitted. Thank you.");
        setTimeout(() => { setReportIssueId(null); setReportReason(""); setReportSuccess(""); }, 1500);
      })
      .catch(() => setReportSuccess("Could not submit report."))
      .finally(() => setReportSubmitting(false));
  };

  return (
    <div className="max-w-5xl mx-auto px-5 md:px-8 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl md:text-4xl font-extrabold text-offwhite">Community</h1>
        <p className="text-white/50 mt-2">
          Share and discuss community issues anonymously. Everyone can read and respond.
        </p>
      </div>

      {/* Share an Issue toggle */}
      <div className="flex justify-center mb-8">
        <button
          onClick={() => setShowForm((v) => !v)}
          className="btn-primary !px-6 !py-2.5 text-sm font-semibold"
        >
          {showForm ? "Cancel" : "Share an Issue"}
        </button>
      </div>

      {/* Issue creation form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="card p-6 mb-8 max-w-xl mx-auto">
          <h2 className="text-lg font-bold text-offwhite mb-4">New Community Issue</h2>

          <label className="block text-sm text-white/60 mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-field mb-4"
          >
            <option value="">Select a category</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm text-white/60">
              Description <span className="text-white/30">({description.length}/300)</span>
            </label>
            {recorder.supported && (
              <button
                type="button"
                onClick={recorder.recording ? recorder.stop : recorder.start}
                disabled={transcribing}
                className="text-xs font-semibold text-coral hover:text-peach disabled:opacity-50"
              >
                {recorder.recording
                  ? `⏹ Stop (${recorder.seconds}s)`
                  : transcribing
                  ? "Transcribing..."
                  : "🎤 Speak to write"}
              </button>
            )}
          </div>
          {recorder.error && <p className="text-xs text-orange mb-2">{recorder.error}</p>}
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={300}
            rows={4}
            className="input-field mb-4 resize-none"
            placeholder="Describe the issue affecting your community (10–300 characters)..."
          />

          {formError && <ErrorBanner message={formError} />}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full mt-3 !py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Issue"}
          </button>
        </form>
      )}

      {/* Category filter */}
      <div className="flex flex-wrap justify-center gap-2 mb-8">
        <button
          type="button"
          onClick={() => setSelectedCategory("")}
          className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-colors ${
            !selectedCategory ? "bg-sunset text-[#1a1213] border-transparent" : "border-white/10 text-white/60 hover:text-offwhite"
          }`}
        >
          All ({issues.length})
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setSelectedCategory(c === selectedCategory ? "" : c)}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-colors ${
              selectedCategory === c ? "bg-sunset text-[#1a1213] border-transparent" : "border-white/10 text-white/60 hover:text-offwhite"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Issue list */}
      {loading && <LoadingState message="Loading community issues..." />}
      {!loading && error && <ErrorBanner message={error} onRetry={load} />}
      {!loading && !error && issues.length === 0 && (
        <EmptyState
          title="No community issues yet"
          subtitle="Be the first to share an issue affecting your community."
        />
      )}

      {!loading && !error && issues.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {issues
            .filter((issue) => !selectedCategory || issue.category === selectedCategory)
            .map((issue) => (
            <div key={issue.id} className="card p-5 flex flex-col">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-semibold bg-elevated border border-white/10 rounded-full px-2.5 py-0.5 text-peach">
                  {issue.category}
                </span>
                <span className="text-xs text-white/40">
                  {new Date(issue.created_at).toLocaleDateString()}
                </span>
              </div>

              <p className="text-white/80 text-sm mb-3 line-clamp-3 leading-relaxed flex-1">
                {issue.description}
              </p>

              <div className="flex items-center justify-between mt-auto pt-3 border-t border-white/5">
                <span className="text-xs text-white/40">
                  {issue.response_count ?? 0} response{issue.response_count !== 1 ? "s" : ""}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => { setReportIssueId(issue.id); setReportReason(""); setReportSuccess(""); }}
                    className="text-xs text-white/30 hover:text-sunsetred transition-colors"
                    title="Report"
                  >
                    ⚑ Report
                  </button>
                  <Link
                    to={`/community/${issue.id}`}
                    className="text-xs font-semibold text-coral hover:text-peach transition-colors"
                  >
                    View Details →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Report modal */}
      {reportIssueId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <form onSubmit={handleReport} className="card p-6 w-full max-w-sm">
            <h3 className="text-lg font-bold text-offwhite mb-3">Report Issue</h3>
            {reportSuccess ? (
              <p className="text-sm text-white/60">{reportSuccess}</p>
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
                    onClick={() => setReportIssueId(null)}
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
