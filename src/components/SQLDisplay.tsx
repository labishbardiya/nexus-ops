"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

interface Props {
  sql: string;
  sources: string[];
}

export function SQLDisplay({ sql, sources }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="glass-card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--card-border)]">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Generated SQL
          </span>
          {sources.map((s) => (
            <span
              key={s}
              className="px-1.5 py-0.5 text-[9px] rounded bg-[var(--muted-bg)] text-[var(--muted)]"
            >
              {s}
            </span>
          ))}
        </div>
        <button
          onClick={handleCopy}
          className="p-1 text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
        </button>
      </div>
      <pre className="px-4 py-3 text-xs text-[var(--foreground)] overflow-x-auto font-mono leading-relaxed">
        {sql}
      </pre>
    </div>
  );
}
