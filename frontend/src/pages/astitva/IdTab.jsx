import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getMyExperiences, getMyId, getMySkills, getMyStory } from "../../services/astitvaService";
import { getErrorMessage } from "../../services/api";
import api from "../../services/api";
import LoadingState from "../../components/LoadingState";
import ErrorBanner from "../../components/ErrorBanner";
import AstitvaIdCard from "../../components/AstitvaIdCard";

export default function IdTab() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [story, setStory] = useState(null);
  const [skills, setSkills] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([getMyId(), getMyStory(), getMySkills(), getMyExperiences()])
      .then(([p, s, sk, exp]) => {
        setProfile(p);
        setStory(s);
        setSkills(sk.filter((x) => x.is_public).map((x) => x.name));
        setExperiences(exp.filter((x) => x.is_public));
      })
      .catch((e) => setError(getErrorMessage(e, "Could not load your Astitva ID.")))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDownload = async () => {
    if (!profile) return;
    setDownloading(true);
    setError("");
    try {
      const response = await api.get(`/api/id/${profile.public_id}/pdf`, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `${profile.astitva_id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, "Could not generate your Astitva ID PDF right now."));
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <LoadingState message="Preparing your Astitva ID..." />;
  if (error && !profile) return <ErrorBanner message={error} onRetry={load} />;

  const cardProfile = { ...profile, full_name: user?.full_name };

  return (
    <div className="grid md:grid-cols-2 gap-10 items-start">
      <div>
        {error && <div className="mb-4"><ErrorBanner message={error} /></div>}
        <AstitvaIdCard profile={cardProfile} story={story} skills={skills} experiences={experiences} />
      </div>
      <div className="card p-6 space-y-4">
        <div>
          <h3 className="font-bold text-offwhite text-lg mb-2">Your digital identity</h3>
          <p className="text-white/50 text-sm leading-relaxed">
            This is your Astitva ID — a portable digital identity you can share. The QR code links to your public
            profile at <span className="text-coral">/explore/{profile?.public_id}</span>.
          </p>
        </div>
        <button onClick={handleDownload} disabled={downloading} className="btn-primary w-full disabled:opacity-50">
          {downloading ? "Preparing PDF..." : "Download Astitva ID (PDF)"}
        </button>
        {profile?.public_id && (
          <Link
            to={`/explore/${profile.public_id}`}
            className="btn-secondary w-full text-center block text-sm"
          >
            View Complete Public Profile →
          </Link>
        )}
        <p className="text-white/30 text-xs">
          Only information marked public in your Identity, Skills, and Experience tabs will appear on your shared ID, PDF, and public profile.
        </p>
      </div>
    </div>
  );
}
