import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { exploreWorkers } from "../services/astitvaService";
import { getErrorMessage } from "../services/api";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import EmptyState from "../components/EmptyState";

const SKILL_FILTERS = ["Mason", "Carpenter", "Electrician", "Driver", "Welder", "Tailor", "Plumber"];

export default function Explore() {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeSkill, setActiveSkill] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    exploreWorkers({ search: search || undefined, skill: activeSkill || undefined })
      .then(setCards)
      .catch((e) => setError(getErrorMessage(e, "Could not load Astitva profiles.")))
      .finally(() => setLoading(false));
  }, [search, activeSkill]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl md:text-4xl font-extrabold text-offwhite">EXPLORE ASTITVA</h1>
        <p className="text-white/50 mt-2">People behind the work.</p>
      </div>

      <div className="max-w-xl mx-auto mb-6">
        <input
          className="input-field"
          placeholder="Search by name, skill, or city..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap justify-center gap-2 mb-10">
        <button
          onClick={() => setActiveSkill(null)}
          className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-colors ${
            !activeSkill ? "bg-sunset text-[#1a1213] border-transparent" : "border-white/10 text-white/60 hover:text-offwhite"
          }`}
        >
          All
        </button>
        {SKILL_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setActiveSkill(s === activeSkill ? null : s)}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-colors ${
              activeSkill === s ? "bg-sunset text-[#1a1213] border-transparent" : "border-white/10 text-white/60 hover:text-offwhite"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading && <LoadingState message="Finding Astitva profiles..." />}
      {!loading && error && <ErrorBanner message={error} onRetry={load} />}
      {!loading && !error && cards.length === 0 && (
        <EmptyState title="No Astitva profiles match your search." subtitle="Try a different search term or filter." />
      )}

      {!loading && !error && cards.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {cards.map((c) => (
            <Link
              key={c.public_id}
              to={`/explore/${c.public_id}`}
              className="card p-5 group hover:shadow-glow hover:border-coral/30 transition-all duration-300"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-elevated overflow-hidden shrink-0 border border-white/10">
                  {c.profile_photo_url ? (
                    <img src={c.profile_photo_url} alt={c.full_name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl text-white/30">👤</div>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-offwhite truncate group-hover:text-peach transition-colors">{c.full_name}</h3>
                  {c.primary_occupation && <p className="text-coral text-sm truncate">{c.primary_occupation}</p>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-3 text-xs text-white/40">
                {c.years_experience != null && <span>{c.years_experience} yrs experience</span>}
                {c.current_city && <span>• {c.current_city}</span>}
              </div>
              {c.introduction && <p className="text-white/50 text-sm mt-3 line-clamp-2 leading-relaxed">{c.introduction}</p>}
              {c.skills?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {c.skills.slice(0, 3).map((s) => (
                    <span key={s} className="text-[10px] bg-elevated border border-white/10 rounded-full px-2 py-0.5 text-white/60">
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
