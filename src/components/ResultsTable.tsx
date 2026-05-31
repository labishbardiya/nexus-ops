"use client";

import { QueryResult } from "@/lib/types";

interface Props {
  result: QueryResult | null;
  isLoading: boolean;
}

export function ResultsTable({ result, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-white/40">Executing Coral query across sources...</span>
        </div>
      </div>
    );
  }

  if (!result) return null;

  if (result.rows.length === 0) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm text-white/40">Query returned no results</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-white/[0.06]">
              {result.columns.map((col) => (
                <th
                  key={col}
                  className="px-4 py-2.5 text-left font-medium text-white/40 uppercase tracking-wider text-[10px]"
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
                className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors animate-slide-up"
                style={{ animationDelay: `${i * 30}ms` }}
              >
                {result.columns.map((col) => (
                  <td
                    key={col}
                    className="px-4 py-2 text-white/70 max-w-[200px] truncate"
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
