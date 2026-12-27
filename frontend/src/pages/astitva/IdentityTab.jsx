import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getMyProfile, updateMyProfile, uploadProfilePhoto } from "../../services/astitvaService";
import { deleteAccount } from "../../services/authService";
import { getErrorMessage, resolveMediaUrl } from "../../services/api";
import LoadingState from "../../components/LoadingState";
import ErrorBanner from "../../components/ErrorBanner";

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
      <span className="text-sm text-white/70">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${checked ? "bg-sunset" : "bg-elevated border border-white/10"}`}
        aria-pressed={checked}
      >
        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-offwhite transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
      </button>
    </label>
  );
}

export default function IdentityTab() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState("");
  const fileRef = useRef();

  const load = () => {
    setLoading(true);
    setError("");
    getMyProfile()
      .then(setProfile)
      .catch((e) => setError(getErrorMessage(e, "Could not load your profile.")))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const update = (key) => (e) => setProfile((p) => ({ ...p, [key]: e.target.type === "number" ? Number(e.target.value) : e.target.value }));
  const toggle = (key) => (val) => setProfile((p) => ({ ...p, [key]: val }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveState("");
    setError("");
    try {
      const updated = await updateMyProfile({
        primary_occupation: profile.primary_occupation,
        years_experience: profile.years_experience,
        current_city: profile.current_city,
        native_place: profile.native_place,
        languages: profile.languages,
        location_public: profile.location_public,
        experience_public: profile.experience_public,
        languages_public: profile.languages_public,
        photo_public: profile.photo_public,
      });
      setProfile(updated);
      setSaveState("Saved");
      setTimeout(() => setSaveState(""), 2000);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes."));
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const { profile_photo_url } = await uploadProfilePhoto(file);
      setProfile((p) => ({ ...p, profile_photo_url }));
    } catch (err) {
      setError(getErrorMessage(err, "Could not upload photo."));
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setError("");
    try {
      await deleteAccount();
      logout();
      navigate("/", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete your profile. Please try again."));
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  if (loading) return <LoadingState message="Loading your identity..." />;
  if (error && !profile) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="grid md:grid-cols-3 gap-6">
        <div className="card p-6 md:col-span-1 flex flex-col items-center text-center">
          <div className="w-28 h-28 rounded-2xl bg-elevated overflow-hidden border border-white/10 mb-4">
            {profile?.profile_photo_url ? (
              <img src={resolveMediaUrl(profile.profile_photo_url)} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-3xl text-white/30">👤</div>
            )}
          </div>
          <button type="button" onClick={() => fileRef.current?.click()} className="btn-secondary text-sm !px-4 !py-2">
            Change photo
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhotoChange} />
          <h3 className="font-bold text-offwhite mt-4">{user?.full_name}</h3>
          <p className="text-white/40 text-xs mt-1">{profile?.astitva_id}</p>
        </div>

        <div className="card p-6 md:col-span-2 space-y-5">
          {error && <ErrorBanner message={error} />}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Primary occupation</label>
              <input className="input-field" value={profile?.primary_occupation || ""} onChange={update("primary_occupation")} placeholder="e.g. Mason" />
            </div>
            <div>
              <label className="label">Years of experience</label>
              <input type="number" min="0" className="input-field" value={profile?.years_experience ?? ""} onChange={update("years_experience")} placeholder="0" />
            </div>
            <div>
              <label className="label">Current city</label>
              <input className="input-field" value={profile?.current_city || ""} onChange={update("current_city")} placeholder="e.g. Pune, Maharashtra" />
            </div>
            <div>
              <label className="label">Native place</label>
              <input className="input-field" value={profile?.native_place || ""} onChange={update("native_place")} placeholder="e.g. Gaya, Bihar" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Languages you speak</label>
              <input className="input-field" value={profile?.languages || ""} onChange={update("languages")} placeholder="e.g. Hindi, English" />
            </div>
          </div>

          <div className="border-t border-white/5 pt-4">
            <h4 className="text-sm font-bold text-offwhite mb-2">Visibility on Explore</h4>
            <Toggle label="Show my location publicly" checked={!!profile?.location_public} onChange={toggle("location_public")} />
            <Toggle label="Show my years of experience publicly" checked={!!profile?.experience_public} onChange={toggle("experience_public")} />
            <Toggle label="Show my languages publicly" checked={!!profile?.languages_public} onChange={toggle("languages_public")} />
            <Toggle label="Show my photo publicly" checked={!!profile?.photo_public} onChange={toggle("photo_public")} />
          </div>

          <div className="flex items-center gap-4">
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
              {saving ? "Saving..." : "Save changes"}
            </button>
            {saveState && <span className="text-sm text-peach font-semibold">✓ {saveState}</span>}
          </div>
        </div>
      </form>

      {/* Danger Zone Section */}
      <div className="card p-6 border border-red-500/20 bg-red-500/5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-red-400">Danger Zone</h4>
            <p className="text-xs text-white/50 mt-0.5">
              Permanently delete your profile, work story, skills, and account history.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-red-300 border border-red-500/30 hover:bg-red-500/20 transition-all self-start sm:self-auto"
          >
            Delete my profile
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal Dialog */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="card w-full max-w-md p-6 space-y-4 border-red-500/30 bg-surface shadow-2xl relative">
            <h3 className="text-xl font-bold text-offwhite">Delete your profile?</h3>
            <p className="text-sm text-white/70 leading-relaxed">
              This will permanently remove your Astitva profile, including your profile information, story, skills, work experience, profile photo, Astitva ID, and public profile.
            </p>
            <p className="text-sm font-semibold text-red-400">
              This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                className="btn-secondary text-xs !px-4 !py-2 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition-all disabled:opacity-50"
              >
                {deleting ? "Deleting profile..." : "Delete permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}