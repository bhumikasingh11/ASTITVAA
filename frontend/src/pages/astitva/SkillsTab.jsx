import { useState, useEffect } from "react";
import { getMySkills, createSkill, updateSkill, deleteSkill } from "../../services/astitvaService";
import { getErrorMessage } from "../../services/api";
import LoadingState from "../../components/LoadingState";
import ErrorBanner from "../../components/ErrorBanner";
import EmptyState from "../../components/EmptyState";

export default function SkillsTab() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [adding, setAdding] = useState(false);

  const load = () => {
    setLoading(true);
    getMySkills()
      .then(setSkills)
      .catch((e) => setError(getErrorMessage(e, "Could not load your skills.")))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    setAdding(true);
    setError("");
    try {
      const skill = await createSkill({ name: newSkill.trim(), is_public: true });
      setSkills((s) => [...s, skill]);
      setNewSkill("");
    } catch (err) {
      setError(getErrorMessage(err, "Could not add skill."));
    } finally {
      setAdding(false);
    }
  };

  const handleTogglePublic = async (skill) => {
    try {
      const updated = await updateSkill(skill.id, { is_public: !skill.is_public });
      setSkills((s) => s.map((sk) => (sk.id === skill.id ? updated : sk)));
    } catch (err) {
      setError(getErrorMessage(err, "Could not update skill."));
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteSkill(id);
      setSkills((s) => s.filter((sk) => sk.id !== id));
    } catch (err) {
      setError(getErrorMessage(err, "Could not remove skill."));
    }
  };

  if (loading) return <LoadingState message="Loading your skills..." />;

  return (
    <div className="card p-6">
      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

      <form onSubmit={handleAdd} className="flex gap-3 mb-6">
        <input
          className="input-field"
          value={newSkill}
          onChange={(e) => setNewSkill(e.target.value)}
          placeholder="e.g. Electrical Wiring, Tiling, Welding"
        />
        <button type="submit" disabled={adding} className="btn-primary shrink-0 disabled:opacity-50">
          {adding ? "Adding..." : "Add"}
        </button>
      </form>

      {skills.length === 0 ? (
        <EmptyState title="No skills yet" subtitle="Add the skills that define your work." />
      ) : (
        <div className="flex flex-wrap gap-3">
          {skills.map((skill) => (
            <div key={skill.id} className="chip group">
              <span>{skill.name}</span>
              <button
                type="button"
                onClick={() => handleTogglePublic(skill)}
                title={skill.is_public ? "Public — click to make private" : "Private — click to make public"}
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${skill.is_public ? "bg-coral/20 text-coral" : "bg-white/10 text-white/40"}`}
              >
                {skill.is_public ? "PUBLIC" : "PRIVATE"}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(skill.id)}
                className="text-white/30 hover:text-sunsetred transition-colors"
                aria-label={`Remove ${skill.name}`}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
