"use client";

import { PresetQuery } from "@/lib/coral-queries";

interface Props {
  queries: PresetQuery[];
  onSelect: (sql: string, sources: string[], presetId?: string) => void;
  isLoading: boolean;
}

export function PresetQueries({ queries, onSelect, isLoading }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
      {queries.map((query) => (
        <button
          key={query.id}
          onClick={() => onSelect(query.sql, [...query.sources], query.id)}
          disabled={isLoading}
          className="glass-card p-3 text-left hover:border-[var(--primary)]/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all group"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-base">{query.icon}</span>
            <span className="text-xs font-medium text-[var(--foreground)] group-hover:text-[var(--primary-hover)] transition-colors">
              {query.name}
            </span>
          </div>
          <p className="text-[10px] text-[var(--muted)] leading-relaxed">
            {query.description}
          </p>
          <div className="flex gap-1 mt-2">
            {query.sources.map((s) => (
              <span
                key={s}
                className="px-1.5 py-0.5 text-[8px] font-medium rounded bg-[var(--muted-bg)] text-[var(--muted)]"
              >
                {s}
              </span>
            ))}
          </div>
        </button>
      ))}
    </div>
  );
}
