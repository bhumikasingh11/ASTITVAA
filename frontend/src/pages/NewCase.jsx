import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createCase } from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import ErrorBanner from "../components/ErrorBanner";

const CATEGORIES = [
  "Unpaid Wages / Payment",
  "Workplace Exploitation",
  "Unsafe Workplace / Accident",
  "Employment Dispute / Termination",
  "Workplace Harassment",
  "Harassment / Abuse",
  "Physical Assault / Violence",
  "Threats / Bullying",
  "Child Safety / Exploitation",
  "Discrimination",
  "Other",
];

function makeIdempotencyKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `ast-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function NewCase() {
  const location = useLocation();
  const navigate = useNavigate();
  const prefill = location.state?.prefill || {};
  const idempotencyKey = useMemo(() => makeIdempotencyKey(), []);

  const [form, setForm] = useState({
    saathi_request_id: prefill.saathi_request_id || null,
    pathway: prefill.pathway || "worker",
    category: prefill.category || CATEGORIES[0],
    title: prefill.title || "",
    description: prefill.description || "",
    draft_text: prefill.draft_text || "",
    original_transcript: prefill.original_transcript || null,
    original_language: prefill.original_language || "en",
    incident_date: prefill.incident_date || "",
    location_text: prefill.location_text || "",
    respondent_name: prefill.respondent_name || "",
    amount_disputed: prefill.amount_disputed || "",
    priority: "normal",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSave = async (submitImmediately) => {
    setError("");
    if (form.title.trim().length < 3) {
      setError("Please enter a short title (at least 3 characters).");
      return;
    }
    if (form.description.trim().length < 10) {
      setError("Please describe what happened (at least 10 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createCase({
        ...form,
        idempotency_key: idempotencyKey,
        submit_immediately: submitImmediately,
      });
      navigate(`/my-cases/${created.id}`, { state: { created: true } });
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your case."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-10 space-y-6">
      <div>
        <Link to="/my-cases" className="text-sm text-white/50 hover:text-coral">← Back to My Cases</Link>
        <h1 className="text-3xl font-extrabold text-offwhite mt-2">New Case</h1>
        <p className="text-white/55 text-sm mt-1">
          Review every field carefully before saving or submitting. Only you and authorized administrators can view it.
        </p>
      </div>

      <div className="rounded-xl border border-orange/30 bg-orange/10 px-4 py-3 text-xs text-white/80">
        Submitting inside Astitva creates an internal case tracking ID only. It does <strong>not</strong> file an
        official complaint with any government office, labour department, or police station.
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="card p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Pathway</label>
            <select value={form.pathway} onChange={set("pathway")} className="input-field text-sm">
              <option value="worker">Worker</option>
              <option value="woman">Woman</option>
              <option value="child">Child</option>
              <option value="unsure">Not Sure</option>
            </select>
          </div>
          <div>
            <label className="label">Category</label>
            <select value={form.category} onChange={set("category")} className="input-field text-sm">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Case Title *</label>
          <input
            value={form.title}
            onChange={set("title")}
            placeholder="e.g., 3 months unpaid wages at construction site"
            className="input-field text-sm"
          />
        </div>

        <div>
          <label className="label">What Happened? *</label>
          <textarea
            value={form.description}
            onChange={set("description")}
            rows={5}
            placeholder="Write factual details: dates, location, what happened, amounts involved..."
            className="input-field text-sm resize-y"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Location (City / State)</label>
            <input value={form.location_text} onChange={set("location_text")} placeholder="e.g., Indore, MP" className="input-field text-sm" />
          </div>
          <div>
            <label className="label">Date / Period</label>
            <input value={form.incident_date} onChange={set("incident_date")} placeholder="e.g., Oct–Dec 2026" className="input-field text-sm" />
          </div>
          <div>
            <label className="label">Employer / Contractor / Party</label>
            <input value={form.respondent_name} onChange={set("respondent_name")} placeholder="Optional" className="input-field text-sm" />
          </div>
          <div>
            <label className="label">Amount Disputed (if applicable)</label>
            <input value={form.amount_disputed} onChange={set("amount_disputed")} placeholder="e.g., ₹24,000" className="input-field text-sm" />
          </div>
        </div>

        <div>
          <label className="label">Priority</label>
          <select value={form.priority} onChange={set("priority")} className="input-field text-sm">
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
            <option value="critical">Critical / Urgent Safety</option>
          </select>
        </div>

        <div>
          <label className="label">Application / Complaint Draft (optional, editable)</label>
          <textarea
            value={form.draft_text}
            onChange={set("draft_text")}
            rows={7}
            placeholder="Paste or edit your Saathi-generated complaint letter here..."
            className="input-field text-xs font-mono resize-y"
          />
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSave(false)}
            className="btn-secondary flex-1 disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Save as Draft"}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSave(true)}
            className="btn-primary flex-1 disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Case"}
          </button>
        </div>
      </div>
    </div>
  );
}
