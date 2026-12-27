import React from "react";

export default function RightsCategoryCard({ category, isSelected, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(category.id)}
      className={`w-full text-left p-6 rounded-xl2 transition-all duration-300 border ${
        isSelected
          ? "bg-elevated border-coral shadow-glow ring-1 ring-coral/50 scale-[1.01]"
          : "bg-surface border-white/10 hover:border-coral/40 hover:bg-elevated/60"
      }`}
    >
      <div>
        <h3 className="text-lg font-bold text-offwhite tracking-tight mb-1">
          {category.title}
        </h3>
        <p className="text-sm text-white/70 leading-relaxed">
          {category.description}
        </p>
      </div>
    </button>
  );
}
