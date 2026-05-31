"use client";

import { cn } from "@/lib/utils";

interface ThinkingIndicatorProps {
  text?: string;
  className?: string;
}

export function ThinkingIndicator({
  text = "Thinking...",
  className,
}: ThinkingIndicatorProps) {
  return (
    <div className={cn("flex items-center gap-3 py-3 px-1", className)}>
      <div className="flex items-center gap-1">
        <div
          className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce"
          style={{ animationDelay: "0ms", animationDuration: "0.8s" }}
        />
        <div
          className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce"
          style={{ animationDelay: "150ms", animationDuration: "0.8s" }}
        />
        <div
          className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce"
          style={{ animationDelay: "300ms", animationDuration: "0.8s" }}
        />
      </div>
      <span className="an-text-shimmer an-text-shimmer--active text-sm text-white/50 inline-block"
        style={{
          animationDuration: "1.2s",
          animationIterationCount: "infinite",
          animationTimingFunction: "linear",
        }}
      >
        {text}
      </span>
    </div>
  );
}
