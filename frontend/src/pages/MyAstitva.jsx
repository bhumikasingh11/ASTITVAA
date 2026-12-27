import { NavLink, Outlet } from "react-router-dom";

const tabs = [
  { to: "/my-astitva", label: "Identity", end: true },
  { to: "/my-astitva/story", label: "My Story" },
  { to: "/my-astitva/skills", label: "Skills" },
  { to: "/my-astitva/experience", label: "Experience" },
  { to: "/my-astitva/id", label: "Astitva ID" },
];

export default function MyAstitva() {
  return (
    <div className="max-w-5xl mx-auto px-5 md:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-offwhite">My Astitva</h1>
        <p className="text-white/50 mt-1">Build and manage your digital identity.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-3 mb-8 border-b border-white/5">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                isActive ? "bg-sunset text-[#1a1213]" : "text-white/60 hover:text-offwhite hover:bg-elevated"
              }`
            }
          >
            {t.label}
          </NavLink>
        ))}
      </div>

      <Outlet />
    </div>
  );
}
