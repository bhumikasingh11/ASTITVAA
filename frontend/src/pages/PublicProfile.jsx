import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { getPublicProfile } from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import AstitvaIdCard from "../components/AstitvaIdCard";

export default function PublicProfile() {
  const { publicId } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    getPublicProfile(publicId)
      .then(setProfile)
      .catch((e) => setError(getErrorMessage(e, "This Astitva profile could not be found.")))
      .finally(() => setLoading(false));
  };

  useEffect(load, [publicId]);

  if (loading) return <LoadingState message="Loading Astitva profile..." />;
  if (error) return (
    <div className="max-w-2xl mx-auto px-5 py-16">
      <ErrorBanner message={error} onRetry={load} />
      <Link to="/explore" className="text-coral text-sm font-semibold mt-4 inline-block">← Back to Explore</Link>
    </div>
  );

  const idCardProfile = {
    full_name: profile.full_name,
    profile_photo_url: profile.profile_photo_url,
    primary_occupation: profile.primary_occupation,
    years_experience: profile.years_experience,
    current_city: profile.current_city,
    astitva_id: profile.astitva_id,
    public_id: profile.public_id,
  };
  const storyForCard = profile.story
    ? { introduction_original: profile.story.introduction, work_journey_original: profile.story.work_journey, achievements_original: profile.story.achievements }
    : null;

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-12">
      <Link to="/explore" className="text-white/40 text-sm font-semibold hover:text-coral mb-6 inline-block">← Back to Explore</Link>

      <div className="grid md:grid-cols-5 gap-10">
        <div className="md:col-span-2">
          <AstitvaIdCard
            profile={idCardProfile}
            story={storyForCard}
            skills={profile.skills.map((s) => s.name)}
            experiences={profile.experiences || []}
          />
        </div>

        <div className="md:col-span-3 space-y-6">
          {profile.story?.introduction && (
            <div className="card p-6">
              <h3 className="font-bold text-offwhite mb-2">Introduction</h3>
              <p className="text-white/70 leading-relaxed">{profile.story.introduction}</p>
              {profile.story.introduction_english && (
                <p className="text-white/40 text-sm mt-2 italic">English: {profile.story.introduction_english}</p>
              )}
            </div>
          )}

          {profile.story?.migration_story && (
            <div className="card p-6">
              <h3 className="font-bold text-offwhite mb-2">Migration Story</h3>
              <p className="text-white/70 leading-relaxed">{profile.story.migration_story}</p>
            </div>
          )}

          {profile.story?.work_journey && (
            <div className="card p-6">
              <h3 className="font-bold text-offwhite mb-2">Work Journey</h3>
              <p className="text-white/70 leading-relaxed">{profile.story.work_journey}</p>
            </div>
          )}

          {profile.story?.contributions && (
            <div className="card p-6">
              <h3 className="font-bold text-offwhite mb-2">Contributions</h3>
              <p className="text-white/70 leading-relaxed">{profile.story.contributions}</p>
            </div>
          )}

          {profile.experiences?.length > 0 && (
            <div className="card p-6">
              <h3 className="font-bold text-offwhite mb-4">Work Experience</h3>
              <div className="space-y-4">
                {profile.experiences.map((e, i) => (
                  <div key={i} className="border-l-2 border-coral/40 pl-4">
                    <p className="font-semibold text-offwhite">{e.job_title}</p>
                    {e.organization && <p className="text-coral text-sm">{e.organization}</p>}
                    {e.duration && <p className="text-white/40 text-xs">{e.duration}</p>}
                    {e.description && <p className="text-white/60 text-sm mt-1">{e.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {profile.skills?.length > 0 && (
            <div className="card p-6">
              <h3 className="font-bold text-offwhite mb-3">Skills</h3>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((s) => (
                  <span key={s.name} className="chip">{s.name}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
