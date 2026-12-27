export default function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="bg-sunsetred/10 border border-sunsetred/30 text-offwhite rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-sm">
      <span>{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="text-coral font-semibold shrink-0 hover:underline">
          Retry
        </button>
      )}
    </div>
  );
}
