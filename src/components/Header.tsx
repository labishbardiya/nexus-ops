"use client";

import { Activity, Github, Zap } from "lucide-react";

const SOURCES = [
  { name: "GitHub", connected: true },
  { name: "Sentry", connected: true },
  { name: "Slack", connected: true },
  { name: "PagerDuty", connected: true },
  { name: "Claude", connected: true },
];

export function Header() {
  return (
    <header className="border-b border-[var(--card-border)] bg-[var(--background)]/80 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] flex items-center justify-center">
              <Zap size={16} className="text-white" />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-[var(--accent-green)] rounded-full border-2 border-[var(--background)]" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-[var(--foreground)] tracking-tight">
              NexusOps
            </h1>
            <p className="text-[10px] text-[var(--muted)]">AI SRE Investigator</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2">
            {SOURCES.map((source) => (
              <div
                key={source.name}
                className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[var(--muted-bg)]"
              >
                <div
                  className={`w-1.5 h-1.5 rounded-full ${
                    source.connected ? "bg-[var(--accent-green)]" : "bg-[var(--accent-red)]"
                  }`}
                />
                <span className="text-[10px] text-[var(--muted)]">{source.name}</span>
              </div>
            ))}
          </div>

          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-lg text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--muted-bg)] transition-all"
          >
            <Github size={16} />
          </a>
        </div>
      </div>
    </header>
  );
}
