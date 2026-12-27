import { Link } from "react-router-dom";
import AstitvaIdCard from "../components/AstitvaIdCard";
import { useAuth } from "../context/AuthContext";

const PRIMARY_ACTIONS = [
  {
    to: "/saathi",
    title: "Speak to Saathi",
    desc: "Hindi, English & Hinglish guidance for workers, women, and children with voice & draft support.",
    cta: "Open Saathi →",
  },
  {
    to: "/my-cases",
    title: "My Cases",
    desc: "Draft complaints, upload private evidence, download PDF records, and track case status.",
    cta: "View My Cases →",
  },
  {
    to: "/find-help",
    title: "Find Help",
    desc: "Search verified Indian labour offices, legal aid (15100), women (181) & child (1098) helplines.",
    cta: "Search Directory →",
  },
  {
    to: "/my-astitva/id",
    title: "My Astitva ID",
    desc: "Carry your portable digital worker identity card with QR code and downloadable PDF.",
    cta: "Open Profile & ID →",
  },
];

const demoProfile = {
  full_name: "Ramesh Kumar",
  primary_occupation: "Mason",
  years_experience: 14,
  current_city: "Pune, Maharashtra",
  astitva_id: "AST-IND-10492",
  public_id: "demo",
};
const demoStory = {
  introduction_original: "I have spent over a decade building homes for families across Pune, one wall at a time.",
};

export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-sunset-radial pointer-events-none" />
        <div className="max-w-7xl mx-auto px-5 md:px-8 pt-14 md:pt-20 pb-14 grid md:grid-cols-2 gap-10 items-center relative">
          <div>
            <span className="chip text-[11px] font-bold text-peach border-peach/25 mb-4">
              WORKER RIGHTS • SAFETY • PROTECTION
            </span>
            <h1 className="text-4xl md:text-6xl font-extrabold leading-[1.08] tracking-tight text-offwhite">
              Your work has <span className="bg-sunset bg-clip-text text-transparent">a voice.</span>
            </h1>
            <h2 className="text-xl md:text-2xl font-bold text-white/80 mt-3">
              Astitva protects your identity, rights, and safety.
            </h2>
            <p className="text-white/55 mt-4 text-sm md:text-base leading-relaxed max-w-lg">
              Speak in Hindi, English, or Hinglish. Understand your rights, prepare complaints, keep evidence safe, and reach verified official support across India.
            </p>
            <div className="flex flex-wrap gap-3 mt-7">
              <Link to="/saathi" className="btn-primary">
                Speak to Saathi
              </Link>
              <Link to={isAuthenticated ? "/my-cases" : "/register"} className="btn-secondary">
                {isAuthenticated ? "Open My Cases" : "Create Account"}
              </Link>
            </div>
            <div className="flex flex-wrap gap-4 mt-5 text-xs font-bold text-white/60">
              <span>Emergency: <a href="tel:112" className="text-sunsetred hover:underline">112</a></span>
              <span>Women: <a href="tel:181" className="text-peach hover:underline">181</a></span>
              <span>Child: <a href="tel:1098" className="text-coral hover:underline">1098</a></span>
              <span>Legal Aid: <a href="tel:15100" className="text-orange hover:underline">15100</a></span>
            </div>
          </div>
          <div className="relative">
            <div className="absolute inset-0 bg-sunset opacity-20 blur-[100px] rounded-full" />
            <AstitvaIdCard profile={demoProfile} story={demoStory} skills={["Brickwork", "Plastering", "Tile Fitting"]} />
          </div>
        </div>
      </section>

      {/* Four Primary Actions */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PRIMARY_ACTIONS.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="card p-6 flex flex-col justify-between hover:border-coral/40 transition-all group"
            >
              <div>
                <h3 className="text-lg font-extrabold text-offwhite group-hover:text-peach transition-colors">
                  {a.title}
                </h3>
                <p className="text-sm text-white/55 mt-2 leading-relaxed">{a.desc}</p>
              </div>
              <span className="text-xs font-bold text-coral mt-5 inline-block">{a.cta}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Secondary Tools Strip */}
      <section className="max-w-7xl mx-auto px-5 md:px-8 py-10">
        <div className="card p-6 md:p-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-offwhite">Explore more Astitva tools</h2>
            <p className="text-sm text-white/50 mt-1">
              Public legal reference, worker directory, anonymous community sharing, and planning tools.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-semibold">
            <Link to="/know-your-rights" className="btn-secondary !px-4 !py-2">Know Your Rights</Link>
            <Link to="/explore" className="btn-secondary !px-4 !py-2">Explore Workers</Link>
            <Link to="/community" className="btn-secondary !px-4 !py-2">Community</Link>
            <Link to="/money-planner" className="btn-secondary !px-4 !py-2">Money Planner</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
