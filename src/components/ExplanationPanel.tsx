"use client";

import { useState, useEffect } from "react";
import { Brain, ChevronDown, ChevronUp } from "lucide-react";

interface Props {
  explanation: string;
  isLoading: boolean;
}

export function ExplanationPanel({ explanation, isLoading }: Props) {
  const [expanded, setExpanded] = useState(true);
  const [displayText, setDisplayText] = useState("");

  useEffect(() => {
    if (!explanation) {
      setDisplayText("");
      return;
    }

    let idx = 0;
    setDisplayText("");
    const interval = setInterval(() => {
      if (idx < explanation.length) {
        setDisplayText(explanation.slice(0, idx + 1));
        idx++;
      } else {
        clearInterval(interval);
      }
    }, 8);

    return () => clearInterval(interval);
  }, [explanation]);

  if (!explanation && !isLoading) return null;

  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 border-b border-[var(--card-border)] hover:bg-[var(--muted-bg)]/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Brain size={14} className="text-[var(--accent)]" />
          <span className="text-xs font-semibold text-[var(--accent)]">
            AI Root Cause Analysis
          </span>
        </div>
        {expanded ? (
          <ChevronUp size={14} className="text-[var(--muted)]" />
        ) : (
          <ChevronDown size={14} className="text-[var(--muted)]" />
        )}
      </button>

      {expanded && (
        <div className="px-4 py-3">
          {isLoading ? (
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
              <span className="text-xs text-[var(--muted)]">Analyzing root cause...</span>
            </div>
          ) : (
            <div className="text-sm text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">
              {displayText}
              {displayText.length < explanation.length && (
                <span className="inline-block w-1.5 h-4 bg-[var(--accent)] ml-0.5 animate-pulse" />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
