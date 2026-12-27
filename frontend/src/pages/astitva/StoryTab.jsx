import { useState, useEffect } from "react";
import { getMyStory, updateMyStory } from "../../services/astitvaService";
import { getErrorMessage } from "../../services/api";
import LoadingState from "../../components/LoadingState";
import ErrorBanner from "../../components/ErrorBanner";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "mr", label: "Marathi" },
  { code: "bn", label: "Bengali" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "kn", label: "Kannada" },
  { code: "gu", label: "Gujarati" },
];

const FIELDS = [
  { key: "introduction", label: "Introduction", placeholder: "Introduce yourself — who are you, what do you do?" },
  { key: "migration_story", label: "Migration Story", placeholder: "Did you move for work? Tell that story." },
  { key: "work_journey", label: "Work Journey", placeholder: "Describe your work journey over the years." },
  { key: "contributions", label: "Major Contributions", placeholder: "What projects or work are you proud of?" },
  { key: "achievements", label: "Achievements", placeholder: "Any milestones or recognitions?" },
];

export default function StoryTab() {
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState("");
  const [lang, setLang] = useState("en");

  const load = () => {
    setLoading(true);
    getMyStory()
      .then((s) => {
        setStory(s);
        setLang(s.introduction_language || "en");
      })
      .catch((e) => setError(getErrorMessage(e, "Could not load your story.")))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const update = (key) => (e) => setStory((s) => ({ ...s, [`${key}_original`]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaveState("");
    try {
      const payload = {
        reason_for_migration: story.reason_for_migration,
        is_public: story.is_public,
      };
      FIELDS.forEach((f) => {
        payload[f.key] = story[`${f.key}_original`] || "";
        payload[`${f.key}_language`] = lang;
      });
      const updated = await updateMyStory(payload);
      setStory(updated);
      setSaveState("Saved");
      setTimeout(() => setSaveState(""), 2000);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your story."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading your story..." />;
  if (error && !story) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <form onSubmit={handleSave} className="card p-6 space-y-6">
      {error && <ErrorBanner message={error} />}

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <label className="label mb-1">Write in your preferred language</label>
          <select className="input-field !w-auto" value={lang} onChange={(e) => setLang(e.target.value)}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </div>
        <p className="text-xs text-white/40 max-w-xs">
          You can write in the language you're most comfortable with. It will be translated for others where needed.
        </p>
      </div>

      {FIELDS.map((f) => (
        <div key={f.key}>
          <label className="label">{f.label}</label>
          <textarea
            className="input-field min-h-[100px] resize-y"
            value={story?.[`${f.key}_original`] || ""}
            onChange={update(f.key)}
            placeholder={f.placeholder}
          />
          {story?.[`${f.key}_english`] && lang !== "en" && (
            <p className="text-xs text-white/40 mt-1.5">
              <span className="text-peach font-semibold">English: </span>
              {story[`${f.key}_english`]}
            </p>
          )}
        </div>
      ))}

      <div>
        <label className="label">Reason for migration (optional)</label>
        <input
          className="input-field"
          value={story?.reason_for_migration || ""}
          onChange={(e) => setStory((s) => ({ ...s, reason_for_migration: e.target.value }))}
          placeholder="e.g. Seeking better opportunities"
        />
      </div>

      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={!!story?.is_public}
          onChange={(e) => setStory((s) => ({ ...s, is_public: e.target.checked }))}
          className="w-4 h-4 accent-[#F28B7B]"
        />
        <span className="text-sm text-white/70">Make my story visible on my public Astitva profile</span>
      </label>

      <div className="flex items-center gap-4">
        <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
          {saving ? "Saving..." : "Save story"}
        </button>
        {saveState && <span className="text-sm text-peach font-semibold">✓ {saveState}</span>}
      </div>
    </form>
  );
}
