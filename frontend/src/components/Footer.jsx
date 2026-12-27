import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-white/5 mt-24">
      <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="text-lg font-extrabold bg-sunset bg-clip-text text-transparent">ASTITVA</span>
          <span className="text-white/40 text-sm">Know who you are.</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-5 text-sm text-white/50">
          <Link to="/explore" className="hover:text-offwhite transition-colors">Explore</Link>
          <Link to="/community" className="hover:text-offwhite transition-colors">Community</Link>
          <Link to="/know-your-rights" className="hover:text-offwhite transition-colors">Know Your Rights</Link>
          <Link to="/money-planner" className="hover:text-offwhite transition-colors">Money Planner</Link>
          <Link to="/saathi" className="hover:text-offwhite transition-colors">Saathi</Link>
          <Link to="/find-help" className="hover:text-offwhite transition-colors">Find Help</Link>
          <Link to="/sos" className="text-sunsetred/80 hover:text-sunsetred transition-colors">SOS</Link>
        </div>
        <p className="text-xs text-white/30">&copy; {new Date().getFullYear()} Astitva. Built with dignity.</p>
      </div>
    </footer>
  );
}
