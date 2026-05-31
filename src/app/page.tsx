"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { QueryResult, TimelineEvent } from "@/lib/types";
import { PRESET_QUERIES } from "@/lib/coral-queries";
import { MOCK_TIMELINE_EVENTS } from "@/lib/mock-data";
import { ResultsTable } from "@/components/ResultsTable";
import { RootCauseTimeline } from "@/components/RootCauseTimeline";
import { ToolCard } from "@/components/ui/ToolCard";
import { ThinkingIndicator } from "@/components/ui/ThinkingIndicator";
import { ChatMessage } from "@/components/ui/ChatMessage";
import { StreamingText } from "@/components/ui/StreamingText";

import {
  Radio,
  Github,
  Zap,
  Search,
  Sparkles,
  Terminal,
  Database,
  Table2,
  Brain,
  Clock,
  Copy,
  Check,
  Send,
  AlertTriangle,
} from "lucide-react";

const SOURCES = [
  { name: "GitHub", icon: "GH" },
  { name: "Sentry", icon: "SN" },
  { name: "Slack", icon: "SL" },
  { name: "PagerDuty", icon: "PD" },
  { name: "Claude", icon: "AI" },
];

type InvestigationStep =
  | { type: "user-query"; query: string }
  | { type: "thinking"; text: string }
  | { type: "sql"; sql: string; sources: string[]; status: "running" | "complete" }
  | { type: "results"; result: QueryResult; status: "running" | "complete" }
  | { type: "timeline"; events: TimelineEvent[]; status: "running" | "complete" }
  | { type: "explanation"; text: string; status: "running" | "complete" }
  | { type: "error"; message: string };

function extractTimelineEvents(result: QueryResult): TimelineEvent[] {
  if (!result?.rows?.length) return [];

  const events: TimelineEvent[] = [];
  const timestampColumns = [
    "timestamp", "merged_at", "first_seen", "created_at",
    "deploy_time", "ts",
  ];
  const titleColumns = [
    "title", "event", "incident", "error_title", "text",
    "pr_title", "content",
  ];

  for (const row of result.rows) {
    let source = "github" as TimelineEvent["source"];

    if (row.source) {
      const val = String(row.source).toLowerCase();
      if (
        val === "sentry" || val === "github" ||
        val === "slack" || val === "pagerduty" || val === "claude"
      ) {
        source = val;
      }
    } else {
      for (const col of Object.keys(row)) {
        if (col.includes("error") || col === "level" || col === "culprit") {
          source = "sentry"; break;
        }
        if (col === "text" || col === "channel") {
          source = "slack"; break;
        }
        if (col === "urgency" || col === "service_name") {
          source = "pagerduty"; break;
        }
      }
    }

    let timestamp = "";
    for (const col of timestampColumns) {
      if (row[col]) { timestamp = String(row[col]); break; }
    }

    let title = "";
    for (const col of titleColumns) {
      if (row[col]) { title = String(row[col]).slice(0, 120); break; }
    }

    if (timestamp && title) {
      events.push({
        id: `${events.length}`,
        source,
        type: source,
        title,
        timestamp,
      });
    }
  }

  return events.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
}

function SQLCodeBlock({ sql, sources }: { sql: string; sources: string[] }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-lg border border-white/[0.06] overflow-hidden bg-[#0a0a0f]">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/[0.06] bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
            Coral SQL
          </span>
          {sources.map((s) => (
            <span
              key={s}
              className="px-1.5 py-0.5 text-[9px] rounded bg-white/[0.05] text-white/40"
            >
              {s}
            </span>
          ))}
        </div>
        <button
          onClick={handleCopy}
          className="p-1 text-white/30 hover:text-white/60 transition-colors"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
        </button>
      </div>
      <pre className="px-3 py-2.5 text-xs text-white/70 overflow-x-auto font-mono leading-relaxed">
        <code>{sql}</code>
      </pre>
    </div>
  );
}

export default function Home() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [steps, setSteps] = useState<InvestigationStep[]>([]);
  const [demoMode, setDemoMode] = useState(true);
  const [isQuerying, setIsQuerying] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [inputMode, setInputMode] = useState<"nl" | "sql">("nl");
  const [activePreset, setActivePreset] = useState<string | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [steps]);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 120) + "px";
    }
  }, [inputValue]);

  const addStep = useCallback((step: InvestigationStep) => {
    setSteps((prev) => [...prev, step]);
  }, []);

  const updateLastStep = useCallback(
    (updater: (step: InvestigationStep) => InvestigationStep) => {
      setSteps((prev) => {
        const copy = [...prev];
        if (copy.length > 0) {
          copy[copy.length - 1] = updater(copy[copy.length - 1]);
        }
        return copy;
      });
    },
    []
  );

  const executeDemoQuery = useCallback(
    async (sql: string, sources: string[], presetId?: string, queryLabel?: string) => {
      setIsQuerying(true);

      addStep({ type: "user-query", query: queryLabel || sql });

      await delay(300);
      addStep({ type: "thinking", text: "Generating SQL query..." });

      await delay(800);
      addStep({ type: "sql", sql, sources, status: "running" });

      await delay(400);
      updateLastStep((s) => ({ ...s, status: "complete" } as InvestigationStep));

      addStep({ type: "thinking", text: "Executing query across sources..." });

      try {
        const res = await fetch("/api/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ presetId, sql }),
        });
        const data = await res.json();

        if (data.error) {
          addStep({ type: "error", message: data.error });
          setIsQuerying(false);
          return;
        }

        const result = data.result as QueryResult;
        result.query = sql;
        result.sources = sources;

        addStep({ type: "results", result, status: "complete" });

        let timelineEvents: TimelineEvent[];
        if (presetId === "cross-source-timeline" || sql.includes("UNION")) {
          timelineEvents = MOCK_TIMELINE_EVENTS;
        } else {
          timelineEvents = extractTimelineEvents(result);
        }

        if (timelineEvents.length > 0) {
          addStep({ type: "timeline", events: timelineEvents, status: "complete" });
        }

        if (data.explanation) {
          addStep({ type: "explanation", text: data.explanation, status: "complete" });
        }
      } catch (err) {
        addStep({
          type: "error",
          message: err instanceof Error ? err.message : "Query failed",
        });
      }

      setIsQuerying(false);
    },
    [addStep, updateLastStep]
  );

  const executeLiveQuery = useCallback(
    async (sql: string, sources: string[], queryLabel?: string) => {
      setIsQuerying(true);

      addStep({ type: "user-query", query: queryLabel || sql });

      await delay(300);
      addStep({ type: "thinking", text: "Generating SQL query..." });

      await delay(600);
      addStep({ type: "sql", sql, sources, status: "running" });

      await delay(300);
      updateLastStep((s) => ({ ...s, status: "complete" } as InvestigationStep));

      addStep({ type: "thinking", text: "Executing query across sources..." });

      try {
        const res = await fetch("/api/query", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sql }),
        });
        const data = await res.json();

        if (data.error) {
          addStep({ type: "error", message: data.error });
          setIsQuerying(false);
          return;
        }

        const result: QueryResult = {
          columns: data.columns || Object.keys(data.rows?.[0] || {}),
          rows: data.rows || [],
          query: sql,
          executionTime: data.executionTime,
          sources,
        };

        addStep({ type: "results", result, status: "complete" });

        const timelineEvents = extractTimelineEvents(result);
        if (timelineEvents.length > 0) {
          addStep({ type: "timeline", events: timelineEvents, status: "complete" });
        }

        try {
          const explainRes = await fetch("/api/explain", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sql, results: result }),
          });
          const explainData = await explainRes.json();
          if (explainData.explanation) {
            addStep({
              type: "explanation",
              text: explainData.explanation,
              status: "complete",
            });
          }
        } catch {
          // explanation is optional
        }
      } catch (err) {
        addStep({
          type: "error",
          message: err instanceof Error ? err.message : "Query failed",
        });
      }

      setIsQuerying(false);
    },
    [addStep, updateLastStep]
  );

  const handlePresetSelect = useCallback(
    (presetId: string) => {
      const preset = PRESET_QUERIES.find((p) => p.id === presetId);
      if (!preset) return;

      setActivePreset(presetId);
      const queryLabel = `${preset.icon} ${preset.name}: ${preset.description}`;

      if (demoMode) {
        executeDemoQuery(preset.sql, [...preset.sources], preset.id, queryLabel);
      } else {
        executeLiveQuery(preset.sql, [...preset.sources], queryLabel);
      }
    },
    [demoMode, executeDemoQuery, executeLiveQuery]
  );

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      const query = inputValue.trim();
      if (!query || isQuerying) return;

      setInputValue("");
      setActivePreset(null);

      if (demoMode) {
        const isNL = inputMode === "nl";
        const sql = isNL ? `-- NL: "${query}"\n` + query : query;
        executeDemoQuery(sql, ["github", "sentry", "pagerduty", "slack"], undefined, query);
        return;
      }

      if (inputMode === "nl") {
        setIsQuerying(true);
        addStep({ type: "user-query", query });
        addStep({ type: "thinking", text: "Converting natural language to SQL..." });

        try {
          const res = await fetch("/api/nl-to-sql", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: query }),
          });
          const data = await res.json();
          if (data.error) {
            addStep({ type: "error", message: data.error });
            setIsQuerying(false);
            return;
          }
          setIsQuerying(false);
          await executeLiveQuery(data.sql, data.sources, query);
        } catch (err) {
          addStep({
            type: "error",
            message: err instanceof Error ? err.message : "Failed to convert question",
          });
          setIsQuerying(false);
        }
      } else {
        const sources: string[] = [];
        if (query.includes("github.")) sources.push("github");
        if (query.includes("sentry.")) sources.push("sentry");
        if (query.includes("slack.")) sources.push("slack");
        if (query.includes("pagerduty.")) sources.push("pagerduty");
        if (query.includes("claude.")) sources.push("claude");
        await executeLiveQuery(query, sources);
      }
    },
    [inputValue, inputMode, isQuerying, demoMode, addStep, executeDemoQuery, executeLiveQuery]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="h-screen flex flex-col bg-[#0a0a0f]">
      {/* ── Sticky Header ── */}
      <header className="shrink-0 border-b border-white/[0.06] bg-[#0a0a0f]/90 backdrop-blur-xl z-50">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Zap size={16} className="text-white" />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-[#0a0a0f]" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-white/90 tracking-tight">
                NexusOps
              </h1>
              <p className="text-[10px] text-white/35">AI SRE Investigator</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5">
              {SOURCES.map((source) => (
                <div
                  key={source.name}
                  className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/[0.03] border border-white/[0.04]"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] text-white/40 font-medium">
                    {source.name}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setDemoMode(!demoMode)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                demoMode
                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                  : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
              }`}
            >
              <Radio size={10} className={demoMode ? "" : "animate-pulse"} />
              {demoMode ? "Demo" : "Live"}
            </button>

            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg text-white/25 hover:text-white/60 hover:bg-white/[0.04] transition-all"
            >
              <Github size={16} />
            </a>
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <div className="flex-1 flex min-h-0">
        {/* ── Left Sidebar: Preset Investigations ── */}
        <aside className="hidden lg:flex w-[320px] shrink-0 flex-col border-r border-white/[0.06] bg-[#0a0a0f]/60">
          <div className="px-4 py-4">
            <h2 className="text-[10px] font-semibold text-white/40 uppercase tracking-[0.15em] mb-3">
              Investigations
            </h2>
            <div className="space-y-2">
              {PRESET_QUERIES.map((query) => (
                <button
                  key={query.id}
                  onClick={() => handlePresetSelect(query.id)}
                  disabled={isQuerying}
                  className={`group w-full text-left rounded-xl border transition-all duration-200 overflow-hidden ${
                    activePreset === query.id
                      ? "border-indigo-500/30 bg-indigo-500/[0.06]"
                      : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12] hover:bg-white/[0.04]"
                  } disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                  <div className="flex items-start gap-3 px-3.5 py-3">
                    <span className="text-lg mt-0.5 shrink-0">{query.icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-white/80 group-hover:text-white/95 transition-colors leading-tight">
                        {query.name}
                      </p>
                      <p className="text-[11px] text-white/35 mt-1 leading-snug">
                        {query.description}
                      </p>
                      <div className="flex gap-1 mt-2">
                        {query.sources.map((s) => (
                          <span
                            key={s}
                            className="px-1.5 py-0.5 text-[9px] font-medium rounded bg-white/[0.04] text-white/30"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-auto px-4 py-3 border-t border-white/[0.04]">
            <p className="text-[10px] text-white/20 text-center">
              Built with{" "}
              <a href="https://withcoral.com" className="text-cyan-400/50 hover:underline">
                Coral
              </a>{" "}
              + Gemini &middot; WeMakeDevs 2026
            </p>
          </div>
        </aside>

        {/* ── Right Main Area: Investigation Flow ── */}
        <main className="flex-1 flex flex-col min-h-0 min-w-0">
          {/* Scrollable conversation area */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto"
          >
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-4">
              {steps.length === 0 && (
                <EmptyState onPresetSelect={handlePresetSelect} isQuerying={isQuerying} />
              )}

              {steps.map((step, i) => (
                <StepRenderer key={i} step={step} />
              ))}

              {isQuerying && steps.length > 0 && (
                <div className="pb-4">
                  {steps[steps.length - 1]?.type !== "thinking" && (
                    <ThinkingIndicator text="Processing..." />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── Bottom Chat Input ── */}
          <div className="shrink-0 border-t border-white/[0.06] bg-[#0a0a0f]/90 backdrop-blur-xl">
            {/* Mobile preset chips */}
            <div className="lg:hidden max-w-3xl mx-auto px-4 pt-3">
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                {PRESET_QUERIES.map((q) => (
                  <button
                    key={q.id}
                    onClick={() => handlePresetSelect(q.id)}
                    disabled={isQuerying}
                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                      bg-white/[0.04] border border-white/[0.06] text-white/50
                      hover:bg-white/[0.08] hover:text-white/70 transition-all
                      disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <span>{q.icon}</span>
                    <span className="whitespace-nowrap">{q.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="max-w-3xl mx-auto px-4 sm:px-6 py-3"
            >
              <div className="flex items-center gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => setInputMode("nl")}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                    inputMode === "nl"
                      ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                      : "text-white/30 hover:text-white/50"
                  }`}
                >
                  <Sparkles size={11} />
                  Natural Language
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("sql")}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                    inputMode === "sql"
                      ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                      : "text-white/30 hover:text-white/50"
                  }`}
                >
                  <Terminal size={11} />
                  Raw SQL
                </button>
              </div>

              <div className="relative flex items-end rounded-xl border border-white/[0.08] bg-white/[0.03] focus-within:border-indigo-500/30 transition-colors">
                <textarea
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    inputMode === "nl"
                      ? "Ask: What caused last night's fatal error spike?"
                      : "Enter Coral SQL query..."
                  }
                  rows={1}
                  className="flex-1 bg-transparent text-white/90 text-sm rounded-xl px-4 py-3 pr-12 resize-none outline-none placeholder:text-white/25 leading-relaxed"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isQuerying}
                  className="absolute right-2 bottom-2 p-2 rounded-lg bg-indigo-500 text-white
                    disabled:opacity-20 disabled:cursor-not-allowed
                    hover:bg-indigo-400 transition-all shadow-lg shadow-indigo-500/20"
                >
                  <Send size={14} />
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

function StepRenderer({ step }: { step: InvestigationStep }) {
  switch (step.type) {
    case "user-query":
      return (
        <ChatMessage role="user">
          <div className="flex items-start gap-2">
            <Search size={14} className="mt-0.5 shrink-0 text-indigo-300" />
            <span>{step.query}</span>
          </div>
        </ChatMessage>
      );

    case "thinking":
      return <ThinkingIndicator text={step.text} />;

    case "sql":
      return (
        <ChatMessage role="assistant">
          <ToolCard
            icon={<Database size={14} />}
            title={step.status === "running" ? "Generating SQL..." : "Generated SQL"}
            status={step.status}
            accentColor="rgb(99, 102, 241)"
          >
            <div className="p-3">
              <SQLCodeBlock sql={step.sql} sources={step.sources} />
            </div>
          </ToolCard>
        </ChatMessage>
      );

    case "results":
      return (
        <ChatMessage role="assistant">
          <ToolCard
            icon={<Table2 size={14} />}
            title={
              step.status === "running"
                ? "Fetching results..."
                : `Query Results — ${step.result.rows.length} rows${
                    step.result.executionTime
                      ? ` in ${step.result.executionTime}ms`
                      : ""
                  }`
            }
            status={step.status}
            accentColor="rgb(52, 211, 153)"
          >
            <div className="max-h-[400px] overflow-auto">
              <ResultsTable result={step.result} isLoading={false} />
            </div>
          </ToolCard>
        </ChatMessage>
      );

    case "timeline":
      return (
        <ChatMessage role="assistant">
          <ToolCard
            icon={<Clock size={14} />}
            title="Root Cause Timeline"
            status={step.status}
            accentColor="rgb(139, 92, 246)"
          >
            <div className="p-2">
              <RootCauseTimeline events={step.events} />
            </div>
          </ToolCard>
        </ChatMessage>
      );

    case "explanation":
      return (
        <ChatMessage role="assistant">
          <ToolCard
            icon={<Brain size={14} />}
            title="AI Root Cause Analysis"
            status={step.status}
            accentColor="rgb(251, 191, 36)"
          >
            <div className="px-4 py-3">
              <div className="text-sm text-white/75 leading-relaxed">
                <StreamingText text={step.text} speed={6} />
              </div>
            </div>
          </ToolCard>
        </ChatMessage>
      );

    case "error":
      return (
        <ChatMessage role="assistant">
          <div className="flex items-start gap-2 px-4 py-3 rounded-xl border border-red-500/20 bg-red-500/[0.06]">
            <AlertTriangle size={16} className="text-red-400 mt-0.5 shrink-0" />
            <p className="text-sm text-red-300">{step.message}</p>
          </div>
        </ChatMessage>
      );

    default:
      return null;
  }
}

function EmptyState({
  onPresetSelect,
  isQuerying,
}: {
  onPresetSelect: (id: string) => void;
  isQuerying: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 sm:py-24 space-y-8">
      <div className="text-center space-y-3">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 flex items-center justify-center mx-auto border border-white/[0.06] shadow-lg shadow-indigo-500/10">
          <Zap size={28} className="text-indigo-400" />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-white/90 tracking-tight">
          Diagnose incidents in{" "}
          <span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            one query
          </span>
        </h2>
        <p className="text-sm text-white/35 max-w-md mx-auto leading-relaxed">
          Cross-source SQL joins across GitHub, Sentry, Slack, PagerDuty & more.
          Powered by{" "}
          <a
            href="https://withcoral.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-400/70 hover:underline"
          >
            Coral
          </a>
          .
        </p>
      </div>

      <div className="w-full max-w-lg space-y-2 lg:hidden">
        {PRESET_QUERIES.map((query) => (
          <button
            key={query.id}
            onClick={() => onPresetSelect(query.id)}
            disabled={isQuerying}
            className="group w-full text-left rounded-xl border border-white/[0.06] bg-white/[0.02]
              hover:border-indigo-500/20 hover:bg-indigo-500/[0.04] transition-all
              disabled:opacity-40 disabled:cursor-not-allowed px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <span className="text-lg">{query.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium text-white/70 group-hover:text-white/90 transition-colors">
                  {query.name}
                </p>
                <p className="text-[11px] text-white/30 mt-0.5 truncate">
                  {query.description}
                </p>
              </div>
              <Send size={14} className="text-white/15 group-hover:text-indigo-400/50 transition-colors shrink-0" />
            </div>
          </button>
        ))}
      </div>

      <div className="hidden lg:block text-center">
        <p className="text-xs text-white/25">
          Select an investigation from the sidebar or type a question below
        </p>
      </div>
    </div>
  );
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
