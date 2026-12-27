import { useState, useEffect } from "react";
import { getMyExperiences, createExperience, updateExperience, deleteExperience } from "../../services/astitvaService";
import { getErrorMessage } from "../../services/api";
import LoadingState from "../../components/LoadingState";
import ErrorBanner from "../../components/ErrorBanner";
import EmptyState from "../../components/EmptyState";

const emptyForm = { job_title: "", organization: "", duration: "", description: "", is_public: true };

export default function ExperienceTab() {
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    getMyExperiences()
      .then(setExperiences)
      .catch((e) => setError(getErrorMessage(e, "Could not load your experience.")))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const startAdd = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  };

  const startEdit = (exp) => {
    setForm({ job_title: exp.job_title, organization: exp.organization || "", duration: exp.duration || "", description: exp.description || "", is_public: exp.is_public });
    setEditingId(exp.id);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editingId) {
        const updated = await updateExperience(editingId, form);
        setExperiences((exps) => exps.map((x) => (x.id === editingId ? updated : x)));
      } else {
        const created = await createExperience(form);
        setExperiences((exps) => [created, ...exps]);
      }
      setShowForm(false);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save experience."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteExperience(id);
      setExperiences((exps) => exps.filter((x) => x.id !== id));
    } catch (err) {
      setError(getErrorMessage(err, "Could not remove experience."));
    }
  };

  if (loading) return <LoadingState message="Loading your experience..." />;

  return (
    <div className="space-y-5">
      {error && <ErrorBanner message={error} />}

      <div className="flex justify-end">
        <button onClick={startAdd} className="btn-primary text-sm !px-4 !py-2">+ Add experience</button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Job title</label>
              <input required className="input-field" value={form.job_title} onChange={(e) => setForm((f) => ({ ...f, job_title: e.target.value }))} />
            </div>
            <div>
              <label className="label">Organization / employer (optional)</label>
              <input className="input-field" value={form.organization} onChange={(e) => setForm((f) => ({ ...f, organization: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Duration / years</label>
            <input className="input-field" placeholder="e.g. 2018 - Present" value={form.duration} onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))} />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input-field min-h-[80px]" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={form.is_public} onChange={(e) => setForm((f) => ({ ...f, is_public: e.target.checked }))} className="w-4 h-4 accent-[#F28B7B]" />
            <span className="text-sm text-white/70">Show this experience publicly</span>
          </label>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">{saving ? "Saving..." : "Save"}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      {experiences.length === 0 && !showForm ? (
        <EmptyState title="No experience yet" subtitle="Tell the world about the work you've done." />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {experiences.map((exp) => (
            <div key={exp.id} className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-offwhite">{exp.job_title}</h4>
                  {exp.organization && <p className="text-coral text-sm">{exp.organization}</p>}
                  {exp.duration && <p className="text-white/40 text-xs mt-0.5">{exp.duration}</p>}
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold shrink-0 ${exp.is_public ? "bg-coral/20 text-coral" : "bg-white/10 text-white/40"}`}>
                  {exp.is_public ? "PUBLIC" : "PRIVATE"}
                </span>
              </div>
              {exp.description && <p className="text-white/60 text-sm mt-3 leading-relaxed">{exp.description}</p>}
              <div className="flex gap-4 mt-4 text-xs font-semibold">
                <button onClick={() => startEdit(exp)} className="text-coral hover:text-peach">Edit</button>
                <button onClick={() => handleDelete(exp.id)} className="text-white/40 hover:text-sunsetred">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
