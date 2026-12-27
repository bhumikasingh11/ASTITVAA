import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import ErrorBanner from "../components/ErrorBanner";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get("expired")) {
      setError("Your session expired. Please sign in again.");
    }
  }, [searchParams]);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(form.email, form.password);
      const dest = location.state?.from?.pathname || "/my-astitva";
      navigate(dest, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Invalid email or password."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-5 py-16 relative">
      <div className="absolute inset-0 bg-sunset-radial pointer-events-none" />
      <div className="card w-full max-w-md p-8 relative">
        <h1 className="text-2xl font-extrabold text-offwhite mb-1">Welcome back</h1>
        <p className="text-white/50 text-sm mb-6">Sign in to continue your Astitva.</p>

        {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Email</label>
            <input required type="email" className="input-field" value={form.email} onChange={update("email")} placeholder="you@example.com" />
          </div>
          <div>
            <label className="label">Password</label>
            <input required type="password" className="input-field" value={form.password} onChange={update("password")} placeholder="••••••••" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full mt-2 disabled:opacity-50">
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-sm text-white/50 mt-6">
          New to Astitva?{" "}
          <Link to="/register" className="text-coral font-semibold hover:text-peach">Create your Astitva</Link>
        </p>
      </div>
    </div>
  );
}
