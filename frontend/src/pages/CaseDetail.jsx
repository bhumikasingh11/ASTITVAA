import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  addCaseUpdate,
  downloadCaseEvidenceBlob,
  downloadCasePdfBlob,
  getCaseDetail,
  submitCase,
  updateCase,
  uploadCaseEvidence,
} from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import { STATUS_BADGE } from "./MyCases";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function CaseDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [note, setNote] = useState("");
  const [caption, setCaption] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    getCaseDetail(id)
      .then((d) => {
        setData(d);
        setEditForm({
          title: d.title,
          description: d.description,
          draft_text: d.draft_text || "",
          location_text: d.location_text || "",
          incident_date: d.incident_date || "",
          respondent_name: d.respondent_name || "",
          amount_disputed: d.amount_disputed || "",
        });
      })
      .catch((e) => setError(getErrorMessage(e, "Could not load case details.")))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(load, [load]);

  const handleSubmitDraft = async () => {
    setBusy(true); setError(""); setSuccess("");
    try {
      const updated = await submitCase(id);
      setData(updated);
      setSuccess("Case submitted for internal Astitva tracking.");
    } catch (e) {
      setError(getErrorMessage(e, "Could not submit case."));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    try {
      const updated = await updateCase(id, editForm);
      setData(updated);
      setEditing(false);
      setSuccess("Case details updated.");
    } catch (e2) {
      setError(getErrorMessage(e2, "Could not update case."));
    } finally {
      setBusy(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      await addCaseUpdate(id, { message: note.trim() });
      setNote("");
      setSuccess("Additional information added to timeline.");
      load();
    } catch (e2) {
      setError(getErrorMessage(e2, "Could not add update."));
    } finally {
      setBusy(false);
    }
  };

  const handleUploadEvidence = async (e) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      await uploadCaseEvidence(id, file, caption.trim());
      setFile(null);
      setCaption("");
      setSuccess("Evidence uploaded securely.");
      load();
    } catch (e2) {
      setError(getErrorMessage(e2, "Upload failed. Only JPG, PNG, WEBP, or PDF under 5 MB are allowed."));
    } finally {
      setBusy(false);
    }
  };

  const handlePdf = async () => {
    setBusy(true); setError("");
    try {
      const blob = await downloadCasePdfBlob(id);
      saveBlob(blob, `${data.case_code}.pdf`);
    } catch (e) {
      setError(getErrorMessage(e, "Could not download PDF report."));
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadEvidence = async (ev) => {
    try {
      const blob = await downloadCaseEvidenceBlob(id, ev.id);
      saveBlob(blob, ev.original_filename);
    } catch (e) {
      setError(getErrorMessage(e, "Could not download evidence file."));
    }
  };

  if (loading) return <div className="max-w-4xl mx-auto px-5 py-12"><LoadingState message="Loading case..." /></div>;
  if (error && !data) return <div className="max-w-4xl mx-auto px-5 py-12"><ErrorBanner message={error} onRetry={load} /></div>;
  if (!data) return null;

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/my-cases" className="text-sm text-white/50 hover:text-coral">← Back to My Cases</Link>
        <div className="flex flex-wrap gap-2">
          <button onClick={handlePdf} disabled={busy} className="btn-secondary !px-4 !py-2 text-xs">
            Download PDF Report
          </button>
          {data.status === "draft" && (
            <button onClick={handleSubmitDraft} disabled={busy} className="btn-primary !px-4 !py-2 text-xs">
              Submit Case
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-peach/25 bg-peach/5 px-4 py-2.5 text-xs text-white/75">
        {data.tracking_notice}
      </div>

      {error && <ErrorBanner message={error} />}
      {success && (
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          {success}
        </div>
      )}

      {/* Header card */}
      <div className="card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-mono font-bold text-peach">{data.case_code}</span>
            <span className={`text-xs font-bold px-3 py-0.5 rounded-full border ${STATUS_BADGE[data.status] || STATUS_BADGE.draft}`}>
              {data.status.replace("_", " ").toUpperCase()}
            </span>
            <span className="text-xs text-white/45 capitalize">{data.priority} priority</span>
          </div>
          {data.status !== "resolved" && (
            <button onClick={() => setEditing((v) => !v)} className="text-xs font-semibold text-coral hover:text-peach">
              {editing ? "Cancel Edit" : "Edit Details"}
            </button>
          )}
        </div>

        {!editing ? (
          <>
            <h1 className="text-2xl font-extrabold text-offwhite">{data.title}</h1>
            <p className="text-sm text-white/80 whitespace-pre-wrap leading-relaxed">{data.description}</p>
            <div className="grid sm:grid-cols-2 gap-3 text-xs pt-3 border-t border-white/5 text-white/60">
              <div>Category: <span className="text-offwhite">{data.category}</span></div>
              <div>Pathway: <span className="text-offwhite capitalize">{data.pathway}</span></div>
              <div>Location: <span className="text-offwhite">{data.location_text || "—"}</span></div>
              <div>Date / Period: <span className="text-offwhite">{data.incident_date || "—"}</span></div>
              <div>Employer / Party: <span className="text-offwhite">{data.respondent_name || "—"}</span></div>
              <div>Amount Disputed: <span className="text-offwhite">{data.amount_disputed || "—"}</span></div>
            </div>
            {data.draft_text && (
              <div className="pt-4 border-t border-white/5">
                <p className="text-xs font-bold text-peach mb-2 uppercase tracking-wider">Complaint Draft</p>
                <pre className="text-xs text-white/80 bg-elevated rounded-xl p-4 whitespace-pre-wrap font-mono leading-relaxed">
                  {data.draft_text}
                </pre>
              </div>
            )}
          </>
        ) : (
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} className="input-field text-sm" />
            <textarea rows={4} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} className="input-field text-sm" />
            <div className="grid sm:grid-cols-2 gap-3">
              <input placeholder="Location" value={editForm.location_text} onChange={(e) => setEditForm({ ...editForm, location_text: e.target.value })} className="input-field text-sm" />
              <input placeholder="Date/Period" value={editForm.incident_date} onChange={(e) => setEditForm({ ...editForm, incident_date: e.target.value })} className="input-field text-sm" />
              <input placeholder="Employer / Party" value={editForm.respondent_name} onChange={(e) => setEditForm({ ...editForm, respondent_name: e.target.value })} className="input-field text-sm" />
              <input placeholder="Amount Disputed" value={editForm.amount_disputed} onChange={(e) => setEditForm({ ...editForm, amount_disputed: e.target.value })} className="input-field text-sm" />
            </div>
            <textarea rows={6} placeholder="Complaint Draft" value={editForm.draft_text} onChange={(e) => setEditForm({ ...editForm, draft_text: e.target.value })} className="input-field text-xs font-mono" />
            <button type="submit" disabled={busy} className="btn-primary text-sm">Save Changes</button>
          </form>
        )}
      </div>

      {/* Private Evidence Vault */}
      <div className="card p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-offwhite">Private Supporting Evidence</h2>
          <p className="text-xs text-white/50 mt-0.5">
            Stored outside public URLs. Only you and authorized reviewers can access these files. SHA-256 checksums protect file integrity.
          </p>
        </div>

        {data.evidence?.length > 0 && (
          <div className="space-y-2">
            {data.evidence.map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-elevated/60 p-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-offwhite truncate">{ev.original_filename}</p>
                  <p className="text-[11px] text-white/45">
                    {ev.mime_type} • {(ev.file_size / 1024).toFixed(1)} KB • SHA-256: {ev.sha256_hash.slice(0, 12)}…
                    {ev.caption ? ` • ${ev.caption}` : ""}
                  </p>
                </div>
                <button onClick={() => handleDownloadEvidence(ev)} className="text-xs font-bold text-coral hover:text-peach">
                  Download →
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleUploadEvidence} className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/5">
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-xs text-white/70 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-elevated file:text-offwhite file:cursor-pointer"
          />
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Caption (optional)"
            className="input-field !py-2 text-xs flex-1 min-w-[160px]"
          />
          <button type="submit" disabled={!file || busy} className="btn-secondary !px-4 !py-2 text-xs disabled:opacity-40">
            Upload
          </button>
        </form>
      </div>

      {/* Timeline & Additional Info */}
      <div className="card p-6 space-y-4">
        <h2 className="text-lg font-bold text-offwhite">Case Timeline & Updates</h2>
        <div className="space-y-3">
          {data.updates?.map((u) => (
            <div key={u.id} className="border-l-2 border-coral/40 pl-4 py-1">
              <p className="text-xs font-bold text-peach">
                {u.update_type.replace("_", " ").toUpperCase()} ({u.author_role})
                {u.new_status ? ` → ${u.new_status.replace("_", " ").toUpperCase()}` : ""}
                <span className="text-white/35 font-normal ml-2">
                  {new Date(u.created_at).toLocaleString()}
                </span>
              </p>
              <p className="text-sm text-white/80 mt-0.5">{u.message}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddNote} className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-white/5">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add additional information or follow-up update..."
            className="input-field text-sm flex-1"
          />
          <button type="submit" disabled={!note.trim() || busy} className="btn-primary !px-5 !py-2.5 text-sm disabled:opacity-40">
            Add Update
          </button>
        </form>
      </div>
    </div>
  );
}
