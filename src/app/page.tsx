"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QueryResult, TimelineEvent } from "@/lib/types";
import { getPresetQueries, PresetQuery } from "@/lib/coral-queries";
import { AppSettings, loadSettings } from "@/lib/settings";
import { MOCK_TIMELINE_EVENTS } from "@/lib/mock-data";
import { ResultsTable } from "@/components/ResultsTable";
import { RootCauseTimeline } from "@/components/RootCauseTimeline";
import { SettingsModal } from "@/components/SettingsModal";
import { ToolCard } from "@/components/ui/ToolCard";
import { ThinkingIndicator } from "@/components/ui/ThinkingIndicator";
import { ChatMessage } from "@/components/ui/ChatMessage";
import { StreamingText } from "@/components/ui/StreamingText";
import { ShaderAnimation } from "@/components/ui/shader-animation";
import { SparklesText } from "@/components/ui/sparkles-text";

import {
  Radio,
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
  Search,
  Settings,
} from "lucide-react";

const SOURCES = [
  { name: "GitHub", color: "#8b5cf6" },
  { name: "Sentry", color: "#f87171" },
  { name: "Slack", color: "#38bdf8" },
  { name: "PagerDuty", color: "#34d399" },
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
    <div className="rounded-xl border border-white/[0.06] overflow-hidden bg-white/[0.02]">
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
            Coral SQL
          </span>
          {sources.map((s) => (
            <span
              key={s}
              className="px-1.5 py-0.5 text-[9px] rounded-md bg-white/[0.05] text-white/40"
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
      <pre className="px-4 py-3 text-xs text-white/70 overflow-x-auto font-mono leading-relaxed">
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    groqApiKey: "",
    githubOwner: "withcoral",
    githubRepo: "coral",
  });

  useEffect(() => {
    setSettings(loadSettings());
  }, []);

  const presetQueries = useMemo<PresetQuery[]>(
    () => getPresetQueries({ owner: settings.githubOwner, repo: settings.githubRepo }),
    [settings.githubOwner, settings.githubRepo]
  );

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

  function getApiHeaders(): Record<string, string> {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (settings.groqApiKey) {
      headers["x-groq-api-key"] = settings.groqApiKey;
    }
    return headers;
  }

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
            headers: getApiHeaders(),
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [addStep, updateLastStep, settings.groqApiKey]
  );

  const handlePresetSelect = useCallback(
    (presetId: string) => {
      const preset = presetQueries.find((p) => p.id === presetId);
      if (!preset) return;

      setActivePreset(presetId);
      const queryLabel = `${preset.icon} ${preset.name}: ${preset.description}`;

      if (demoMode) {
        executeDemoQuery(preset.sql, [...preset.sources], preset.id, queryLabel);
      } else {
        executeLiveQuery(preset.sql, [...preset.sources], queryLabel);
      }
    },
    [demoMode, executeDemoQuery, executeLiveQuery, presetQueries]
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
            headers: getApiHeaders(),
            body: JSON.stringify({
              question: query,
              owner: settings.githubOwner,
              repo: settings.githubRepo,
            }),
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [inputValue, inputMode, isQuerying, demoMode, addStep, executeDemoQuery, executeLiveQuery, settings]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const hasResults = steps.length > 0;

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Shader background */}
      <div className="fixed inset-0 z-0 opacity-15 pointer-events-none">
        <ShaderAnimation />
      </div>

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSave={(newSettings) => setSettings(newSettings)}
      />

      {/* Pill Navbar */}
      <nav className="sticky top-0 z-50 flex justify-center pt-4 px-4">
        <div className="flex items-center gap-4 px-5 py-2.5 rounded-full backdrop-blur-xl bg-white/[0.04] border border-white/[0.1] shadow-2xl shadow-black/30 max-w-2xl w-full">
          <span className="text-sm font-bold tracking-tight text-white shrink-0">
            NexusOps
          </span>

          <div className="flex-1 flex items-center justify-center gap-3">
            {SOURCES.map((s) => (
              <div key={s.name} className="flex items-center gap-1.5 group" title={s.name}>
                <div
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-[10px] text-white/30 font-medium hidden sm:inline">
                  {s.name}
                </span>
              </div>
            ))}
          </div>

          <button
            onClick={() => setSettingsOpen(true)}
            className="shrink-0 p-2 rounded-full text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition-all"
            title="Settings"
          >
            <Settings size={14} />
          </button>

          <button
            onClick={() => setDemoMode(!demoMode)}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all ${
              demoMode
                ? "bg-amber-500/15 text-amber-300 border border-amber-500/20"
                : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/20"
            }`}
          >
            <Radio size={10} className={demoMode ? "" : "animate-pulse"} />
            {demoMode ? "Demo" : "Live"}
          </button>
        </div>
      </nav>

      {/* Hero */}
      <div className={`relative z-10 text-center transition-all duration-500 ${hasResults ? "pt-12 pb-8" : "pt-24 pb-12"}`}>
        <SparklesText text="NexusOps" className="text-4xl md:text-5xl" colors={{ first: "#6366f1", second: "#22d3ee" }} />
        <p className="mt-2 text-white/50 text-sm">
          Cross-source incident intelligence powered by Coral
        </p>
        {(settings.githubOwner !== "withcoral" || settings.githubRepo !== "coral") && (
          <p className="mt-1 text-xs text-indigo-400/60">
            Querying: {settings.githubOwner}/{settings.githubRepo}
          </p>
        )}
      </div>

      {/* Query Input */}
      <div className="relative z-10 max-w-2xl mx-auto px-4">
        <div className="rounded-2xl backdrop-blur-xl bg-white/[0.03] border border-white/[0.08] p-5 shadow-2xl shadow-black/20">
          {/* NL / SQL toggle */}
          <div className="flex items-center gap-1.5 mb-4">
            <button
              type="button"
              onClick={() => setInputMode("nl")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-all ${
                inputMode === "nl"
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                  : "text-white/30 hover:text-white/50 border border-transparent"
              }`}
            >
              <Sparkles size={11} />
              Natural Language
            </button>
            <button
              type="button"
              onClick={() => setInputMode("sql")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-all ${
                inputMode === "sql"
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                  : "text-white/30 hover:text-white/50 border border-transparent"
              }`}
            >
              <Terminal size={11} />
              Raw SQL
            </button>
          </div>

          {/* Input area */}
          <form onSubmit={handleSubmit}>
            <div className="relative flex items-end rounded-xl border border-white/[0.08] bg-white/[0.02] focus-within:border-indigo-500/30 focus-within:shadow-lg focus-within:shadow-indigo-500/5 transition-all">
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  inputMode === "nl"
                    ? "What caused last night's fatal error spike?"
                    : "Enter Coral SQL query..."
                }
                rows={1}
                className="flex-1 bg-transparent text-white/90 text-sm rounded-xl px-4 py-3.5 pr-14 resize-none outline-none placeholder:text-white/20 leading-relaxed"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isQuerying}
                className="absolute right-2 bottom-2 p-2.5 rounded-lg bg-indigo-500 text-white
                  disabled:opacity-20 disabled:cursor-not-allowed
                  hover:bg-indigo-400 transition-all
                  active:scale-95"
              >
                <Send size={14} />
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Preset Investigation Pills */}
      <div className="relative z-10 max-w-2xl mx-auto px-4 mt-5">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {presetQueries.map((q) => (
            <button
              key={q.id}
              onClick={() => handlePresetSelect(q.id)}
              disabled={isQuerying}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-all
                disabled:opacity-30 disabled:cursor-not-allowed ${
                activePreset === q.id
                  ? "bg-indigo-500/15 border border-indigo-500/30 text-indigo-300"
                  : "bg-white/[0.04] border border-white/[0.06] text-white/50 hover:border-indigo-500/30 hover:text-white/70"
              }`}
            >
              <span>{q.icon}</span>
              <span className="whitespace-nowrap">{q.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Results Area */}
      <div ref={scrollRef} className="relative z-10 max-w-4xl mx-auto px-4 mt-10 pb-16 space-y-4">
        <AnimatePresence mode="popLayout">
          {steps.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <StepRenderer step={step} />
            </motion.div>
          ))}
        </AnimatePresence>

        {isQuerying && steps.length > 0 && steps[steps.length - 1]?.type !== "thinking" && (
          <ThinkingIndicator text="Processing..." />
        )}
      </div>

      {/* Footer */}
      <footer className="relative z-10 text-center py-8">
        <p className="text-xs text-white/30">
          Built with{" "}
          <a
            href="https://withcoral.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-400/50 hover:text-cyan-400/80 transition-colors"
          >
            Coral
          </a>{" "}
          + Groq
        </p>
      </footer>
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

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
