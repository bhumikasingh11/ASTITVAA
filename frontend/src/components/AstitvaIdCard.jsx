import { useState } from "react";
import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../services/api";

export default function AstitvaIdCard({ profile, story, skills = [], experiences = [], interactive = true }) {
  const [flipped, setFlipped] = useState(false);

  const photo = resolveMediaUrl(profile?.profile_photo_url);
  const name = profile?.full_name || "Astitva Member";
  const occupation = profile?.primary_occupation || "Astitva Worker";
  const years = profile?.years_experience;
  const city = profile?.current_city;
  const astitvaId = profile?.astitva_id || "AST-IND-00000";
  const publicId = profile?.public_id;
  const hasRealProfile = Boolean(publicId && publicId !== "demo");

  const qrUrl = hasRealProfile
    ? resolveMediaUrl(`/api/id/${publicId}/qr`)
    : publicId
    ? `https://api.qrserver.com/v1/create-qr-code/?size=140x140&bgcolor=F5A27F&color=0F0D0E&data=${encodeURIComponent(
        `${window.location.origin}/explore/${publicId}`
      )}`
    : null;

  return (
    <div className="w-full max-w-sm mx-auto" style={{ perspective: "1600px" }}>
      <div
        className="relative w-full aspect-[3/4.2] transition-transform duration-700"
        style={{ transformStyle: "preserve-3d", transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
      >
        {/* FRONT */}
        <div
          className="absolute inset-0 rounded-xl2 card p-6 flex flex-col shadow-glow overflow-hidden"
          style={{ backfaceVisibility: "hidden" }}
        >
          <div className="absolute -top-16 -right-16 w-48 h-48 bg-sunset opacity-20 rounded-full blur-3xl" />
          <div className="flex items-center justify-between mb-6 relative">
            <div>
              <p className="text-xs tracking-widest text-peach font-bold">ASTITVA</p>
              <p className="text-[10px] text-white/40 tracking-wider">DIGITAL IDENTITY</p>
            </div>
            <div className="h-1.5 w-10 rounded-full bg-sunset" />
          </div>

          <div className="flex items-center gap-4 relative">
            <div className="w-20 h-20 rounded-2xl bg-elevated overflow-hidden shrink-0 border border-white/10">
              {photo ? (
                <img src={photo} alt={name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl text-white/30">👤</div>
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-extrabold text-offwhite truncate">{name}</h3>
              <p className="text-coral text-sm font-semibold truncate">{occupation}</p>
              {years != null && <p className="text-white/50 text-xs">{years} years experience</p>}
            </div>
          </div>

          <div className="mt-5 space-y-1.5 relative">
            {city && (
              <p className="text-xs text-white/50 flex items-center gap-1.5">
                <span>📍</span> {city}
              </p>
            )}
            {skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {skills.slice(0, 3).map((s) => (
                  <span key={s} className="text-[10px] bg-elevated border border-white/10 rounded-full px-2 py-0.5 text-white/70">
                    {s}
                  </span>
                ))}
              </div>
            )}
            {experiences.length > 0 && (
              <div className="pt-1 space-y-0.5">
                {experiences.slice(0, 2).map((exp, idx) => (
                  <p key={exp.id || idx} className="text-[11px] text-white/60 truncate">
                    💼 {exp.job_title}{exp.organization ? ` · ${exp.organization}` : ""}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="mt-auto pt-5 flex items-end justify-between relative">
            <div>
              <p className="text-[10px] text-white/40">ASTITVA ID</p>
              <p className="text-sm font-bold text-orange tracking-wide">{astitvaId}</p>
            </div>
            {qrUrl && (
              hasRealProfile ? (
                <Link
                  to={`/explore/${publicId}`}
                  title="Open public worker profile"
                  className="w-14 h-14 rounded-lg bg-peach p-1 shrink-0 block hover:scale-105 transition-transform"
                >
                  <img src={qrUrl} alt="QR code to public profile" className="w-full h-full object-contain rounded" />
                </Link>
              ) : (
                <div className="w-14 h-14 rounded-lg bg-peach p-1 shrink-0">
                  <img src={qrUrl} alt="QR code to public profile" className="w-full h-full object-contain rounded" />
                </div>
              )
            )}
          </div>

          {interactive && (
            <div className="mt-4 flex items-center justify-between gap-2 relative">
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="text-xs font-semibold text-coral hover:text-peach transition-colors flex items-center gap-1"
              >
                Flip to see my story →
              </button>
              {hasRealProfile && (
                <Link
                  to={`/explore/${publicId}`}
                  className="text-xs font-semibold text-white/65 hover:text-peach transition-colors"
                >
                  Full profile ↗
                </Link>
              )}
            </div>
          )}
        </div>

        {/* BACK */}
        <div
          className="absolute inset-0 rounded-xl2 card p-6 flex flex-col shadow-glow overflow-y-auto"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <p className="text-xs tracking-widest text-peach font-bold mb-4">MY STORY</p>
          <div className="space-y-4 text-sm flex-1">
            {story?.introduction_original ? (
              <div>
                <p className="text-white/40 text-[10px] uppercase tracking-wide mb-1">Introduction</p>
                <p className="text-offwhite/90 leading-relaxed">{story.introduction_original}</p>
              </div>
            ) : (
              <p className="text-white/40 italic">This worker hasn't shared their story yet.</p>
            )}
            {story?.work_journey_original && (
              <div>
                <p className="text-white/40 text-[10px] uppercase tracking-wide mb-1">Work Journey</p>
                <p className="text-offwhite/90 leading-relaxed">{story.work_journey_original}</p>
              </div>
            )}
            {story?.achievements_original && (
              <div>
                <p className="text-white/40 text-[10px] uppercase tracking-wide mb-1">Achievements</p>
                <p className="text-offwhite/90 leading-relaxed">{story.achievements_original}</p>
              </div>
            )}
          </div>
          {interactive && (
            <button
              onClick={() => setFlipped(false)}
              className="mt-4 text-xs font-semibold text-coral hover:text-peach transition-colors flex items-center gap-1 justify-center"
            >
              ← Back to ID
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
