"use client";

import { cn } from "@/lib/utils";

interface ChatMessageProps {
  role: "user" | "assistant";
  children: React.ReactNode;
  className?: string;
}

export function ChatMessage({ role, children, className }: ChatMessageProps) {
  if (role === "user") {
    return (
      <div className={cn("flex justify-end", className)}>
        <div className="max-w-[85%] px-4 py-2.5 rounded-2xl bg-indigo-500/15 border border-indigo-500/20 text-white/90 text-sm leading-relaxed">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex justify-start", className)}>
      <div className="max-w-full text-sm text-white/80 leading-relaxed">
        {children}
      </div>
    </div>
  );
}
