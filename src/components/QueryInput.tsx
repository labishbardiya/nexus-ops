"use client";

import { useState, useRef, useEffect } from "react";
import { Search, Sparkles, Terminal } from "lucide-react";

interface Props {
  onSubmit: (query: string, isNL: boolean) => void;
  isLoading: boolean;
}

export function QueryInput({ onSubmit, isLoading }: Props) {
  const [value, setValue] = useState("");
  const [mode, setMode] = useState<"nl" | "sql">("nl");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + "px";
    }
  }, [value]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim() || isLoading) return;
    onSubmit(value.trim(), mode === "nl");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <button
          type="button"
          onClick={() => setMode("nl")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            mode === "nl"
              ? "bg-[var(--primary)] text-white"
              : "text-[var(--muted)] hover:text-[var(--foreground)]"
          }`}
        >
          <Sparkles size={12} />
          Natural Language
        </button>
        <button
          type="button"
          onClick={() => setMode("sql")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            mode === "sql"
              ? "bg-[var(--primary)] text-white"
              : "text-[var(--muted)] hover:text-[var(--foreground)]"
          }`}
        >
          <Terminal size={12} />
          Raw SQL
        </button>
      </div>

      <div className="relative">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            mode === "nl"
              ? "Ask: What caused last night's fatal error?"
              : "Enter Coral SQL query..."
          }
          rows={1}
          className="w-full bg-[var(--muted-bg)] text-[var(--foreground)] text-sm rounded-lg px-4 py-3 pr-12 resize-none outline-none border border-transparent focus:border-[var(--primary)]/50 placeholder:text-[var(--muted)] transition-all"
        />
        <button
          type="submit"
          disabled={!value.trim() || isLoading}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md bg-[var(--primary)] text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[var(--primary-hover)] transition-all"
        >
          <Search size={14} />
        </button>
      </div>
    </form>
  );
}
