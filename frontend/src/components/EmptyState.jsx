export default function EmptyState({ title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 card">
      <div className="w-14 h-14 rounded-full bg-elevated flex items-center justify-center mb-4">
        <span className="text-2xl">🌅</span>
      </div>
      <h3 className="text-lg font-bold text-offwhite mb-1">{title}</h3>
      {subtitle && <p className="text-white/50 text-sm max-w-sm mb-4">{subtitle}</p>}
      {action}
    </div>
  );
}
