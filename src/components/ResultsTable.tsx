"use client";

import { QueryResult } from "@/lib/types";

interface Props {
  result: QueryResult | null;
  isLoading: boolean;
}

export function ResultsTable({ result, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="glass-card p-6">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-[var(--muted)]">Executing Coral query across sources...</span>
        </div>
      </div>
    );
  }

  if (!result) return null;

  if (result.rows.length === 0) {
    return (
      <div className="glass-card p-6 text-center">
        <p className="text-sm text-[var(--muted)]">Query returned no results</p>
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--card-border)]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--accent-green)]">
            {result.rows.length} rows
          </span>
          {result.executionTime && (
            <span className="text-xs text-[var(--muted)]">
              in {result.executionTime}ms
            </span>
          )}
        </div>
        <div className="flex gap-1.5">
          {result.sources.map((s) => (
            <span
              key={s}
              className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-[var(--primary)]/10 text-[var(--primary)]"
            >
              {s}
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[var(--card-border)]">
              {result.columns.map((col) => (
                <th
                  key={col}
                  className="px-4 py-2.5 text-left font-medium text-[var(--muted)] uppercase tracking-wider"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row, i) => (
              <tr
                key={i}
                className="border-b border-[var(--card-border)]/50 hover:bg-[var(--muted-bg)] transition-colors animate-slide-up"
                style={{ animationDelay: `${i * 30}ms` }}
              >
                {result.columns.map((col) => (
                  <td
                    key={col}
                    className="px-4 py-2.5 text-[var(--foreground)] max-w-[200px] truncate"
                  >
                    {row[col] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
