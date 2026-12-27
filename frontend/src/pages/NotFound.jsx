import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-5 text-center">
      <h1 className="text-6xl font-extrabold bg-sunset bg-clip-text text-transparent mb-4">404</h1>
      <p className="text-white/60 mb-6">This page doesn't exist.</p>
      <Link to="/" className="btn-primary">Back home</Link>
    </div>
  );
}
