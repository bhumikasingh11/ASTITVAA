export default function LoadingState({ message = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-2 border-white/10" />
        <div className="absolute inset-0 rounded-full border-2 border-t-coral border-r-peach border-b-transparent border-l-transparent animate-spin" />
      </div>
      <p className="text-white/50 text-sm">{message}</p>
    </div>
  );
}
