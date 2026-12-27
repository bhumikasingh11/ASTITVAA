import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import ErrorBanner from "../components/ErrorBanner";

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

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", confirm_password: "", preferred_language: "en" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate("/my-astitva", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Could not create your account. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-5 py-16 relative">
      <div className="absolute inset-0 bg-sunset-radial pointer-events-none" />
      <div className="card w-full max-w-md p-8 relative">
        <h1 className="text-2xl font-extrabold text-offwhite mb-1">Create your identity</h1>
        <p className="text-white/50 text-sm mb-6">Your identity, your story, your journey.</p>

        {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Full name</label>
            <input required className="input-field" value={form.full_name} onChange={update("full_name")} placeholder="Your full name" />
          </div>
          <div>
            <label className="label">Email</label>
            <input required type="email" className="input-field" value={form.email} onChange={update("email")} placeholder="you@example.com" />
          </div>
          <div>
            <label className="label">Preferred language</label>
            <select className="input-field" value={form.preferred_language} onChange={update("preferred_language")}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Password</label>
              <input required type="password" className="input-field" value={form.password} onChange={update("password")} placeholder="••••••••" />
            </div>
            <div>
              <label className="label">Confirm</label>
              <input required type="password" className="input-field" value={form.confirm_password} onChange={update("confirm_password")} placeholder="••••••••" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full mt-2 disabled:opacity-50">
            {loading ? "Creating your identity..." : "Create my identity"}
          </button>
        </form>

        <p className="text-center text-sm text-white/50 mt-6">
          Already have an Astitva?{" "}
          <Link to="/login" className="text-coral font-semibold hover:text-peach">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
