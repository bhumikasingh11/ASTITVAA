import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const linkClass = ({ isActive }) =>
  `text-sm font-semibold transition-colors ${
    isActive ? "text-peach" : "text-white/70 hover:text-offwhite"
  }`;

function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const isAdmin = (user?.role || "").toLowerCase() === "admin";

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 bg-bg/85 backdrop-blur-md border-b border-white/5">
      <nav className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-2 shrink-0"
          onClick={() => setMenuOpen(false)}
        >
          <span className="text-xl font-extrabold tracking-tight bg-sunset bg-clip-text text-transparent">
            ASTITVA
          </span>
        </Link>

        {/* Primary desktop navigation: Home, Saathi, My Cases, Find Help, Profile (+ Admin if authorised) */}
        <div className="hidden md:flex items-center gap-7">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/saathi" className={linkClass}>
            Saathi
          </NavLink>
          <NavLink to="/my-cases" className={linkClass}>
            My Cases
          </NavLink>
          <NavLink to="/find-help" className={linkClass}>
            Find Help
          </NavLink>
          <NavLink
            to="/sos"
            className={({ isActive }) =>
              `text-xs font-extrabold px-3 py-1 rounded-full border transition-colors ${
                isActive
                  ? "bg-sunsetred text-[#1a1213] border-sunsetred"
                  : "border-sunsetred/50 text-sunsetred hover:bg-sunsetred/15"
              }`
            }
          >
            SOS
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/my-astitva" className={linkClass}>
              Profile
            </NavLink>
          )}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `text-sm font-semibold px-3 py-1 rounded-full border transition-colors ${
                  isActive
                    ? "bg-coral/20 border-coral text-peach"
                    : "border-coral/30 text-coral hover:text-peach"
                }`
              }
            >
              Admin
            </NavLink>
          )}
        </div>

        {/* Desktop authentication */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                to="/my-astitva/id"
                className="text-sm font-semibold text-white/70 hover:text-offwhite transition-colors"
              >
                {user?.full_name?.split(" ")[0] || "Profile"}
              </Link>
              <button
                onClick={handleLogout}
                className="btn-secondary !px-4 !py-2 text-sm"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-semibold text-white/70 hover:text-offwhite transition-colors"
              >
                Sign In
              </Link>
              <Link to="/register" className="btn-primary !px-4 !py-2 text-sm">
                Create Account
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden text-offwhite p-2"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            {menuOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </nav>

      {/* Mobile navigation */}
      {menuOpen && (
        <div className="md:hidden border-t border-white/5 bg-bg px-5 py-4 flex flex-col gap-4">
          <NavLink to="/" end className={linkClass} onClick={() => setMenuOpen(false)}>
            Home
          </NavLink>
          <NavLink to="/saathi" className={linkClass} onClick={() => setMenuOpen(false)}>
            Saathi
          </NavLink>
          <NavLink to="/my-cases" className={linkClass} onClick={() => setMenuOpen(false)}>
            My Cases
          </NavLink>
          <NavLink to="/find-help" className={linkClass} onClick={() => setMenuOpen(false)}>
            Find Help
          </NavLink>
          <NavLink to="/sos" className="text-sm font-extrabold text-sunsetred" onClick={() => setMenuOpen(false)}>
            Emergency SOS
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/my-astitva" className={linkClass} onClick={() => setMenuOpen(false)}>
              Profile
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={linkClass} onClick={() => setMenuOpen(false)}>
              Admin Dashboard
            </NavLink>
          )}

          <div className="h-px bg-white/10 my-1" />

          <div className="flex flex-wrap gap-3 text-xs text-white/45">
            <Link to="/know-your-rights" onClick={() => setMenuOpen(false)}>Know Your Rights</Link>
            <Link to="/explore" onClick={() => setMenuOpen(false)}>Explore</Link>
            <Link to="/community" onClick={() => setMenuOpen(false)}>Community</Link>
            <Link to="/money-planner" onClick={() => setMenuOpen(false)}>Money Planner</Link>
          </div>

          <div className="h-px bg-white/10 my-1" />

          {isAuthenticated ? (
            <button onClick={handleLogout} className="btn-secondary text-sm text-left">
              Logout
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              <Link to="/login" className="btn-secondary text-sm text-center" onClick={() => setMenuOpen(false)}>
                Sign In
              </Link>
              <Link to="/register" className="btn-primary text-sm text-center" onClick={() => setMenuOpen(false)}>
                Create Account
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

export default Navbar;
