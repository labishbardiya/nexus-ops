"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ToolCardProps {
  icon: React.ReactNode;
  title: string;
  status: "running" | "complete" | "error";
  accentColor?: string;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  className?: string;
}

export function ToolCard({
  icon,
  title,
  status,
  accentColor = "rgb(99, 102, 241)",
  children,
  defaultExpanded = true,
  className,
}: ToolCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div
      className={cn(
        "relative rounded-xl border border-white/[0.08] overflow-hidden",
        "bg-[#111118]/80 backdrop-blur-sm",
        "shadow-[0_4px_24px_rgba(0,0,0,0.2)]",
        "transition-all duration-300",
        className,
      )}
    >
      <div
        className="absolute left-0 top-0 bottom-0 w-[3px] rounded-l-xl"
        style={{ backgroundColor: accentColor }}
      />

      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors"
      >
        <span className="flex items-center justify-center w-5 h-5 shrink-0 text-white/60">
          {icon}
        </span>

        <span className="flex-1 text-left">
          {status === "running" ? (
            <span className="an-text-shimmer an-text-shimmer--active text-sm font-medium inline-block"
              style={{
                animationDuration: "1.2s",
                animationIterationCount: "infinite",
                animationTimingFunction: "linear",
              }}
            >
              {title}
            </span>
          ) : (
            <span className="text-sm font-medium text-white/80">{title}</span>
          )}
        </span>

        <div className="flex items-center gap-2 shrink-0">
          {status === "running" && (
            <Loader2 size={14} className="text-white/40 animate-spin" />
          )}
          {status === "complete" && (
            <div className="w-4 h-4 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <Check size={10} className="text-emerald-400" />
            </div>
          )}
          {status === "error" && (
            <div className="w-4 h-4 rounded-full bg-red-500/20 flex items-center justify-center">
              <span className="text-red-400 text-[10px] font-bold">!</span>
            </div>
          )}
          {expanded ? (
            <ChevronDown size={14} className="text-white/30" />
          ) : (
            <ChevronRight size={14} className="text-white/30" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-white/[0.06] animate-slide-up">
          {children}
        </div>
      )}
    </div>
  );
}
