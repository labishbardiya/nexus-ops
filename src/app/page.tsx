"use client";

import { useState, useCallback } from "react";
import { Header } from "@/components/Header";
import { QueryInput } from "@/components/QueryInput";
import { PresetQueries } from "@/components/PresetQueries";
import { SQLDisplay } from "@/components/SQLDisplay";
import { ResultsTable } from "@/components/ResultsTable";
import { RootCauseTimeline } from "@/components/RootCauseTimeline";
import { ExplanationPanel } from "@/components/ExplanationPanel";
import { QueryResult, TimelineEvent } from "@/lib/types";
import { MOCK_TIMELINE_EVENTS } from "@/lib/mock-data";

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

export default function Home() {
  const [currentSQL, setCurrentSQL] = useState("");
  const [currentSources, setCurrentSources] = useState<string[]>([]);
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>([]);
  const [explanation, setExplanation] = useState("");
  const [isQuerying, setIsQuerying] = useState(false);
  const [isExplaining, setIsExplaining] = useState(false);
  const [error, setError] = useState("");
  const [demoMode, setDemoMode] = useState(true);

  const executeDemoQuery = useCallback(
    async (sql: string, sources: string[], presetId?: string) => {
      setCurrentSQL(sql);
      setCurrentSources(sources);
      setIsQuerying(true);
      setError("");
      setExplanation("");
      setQueryResult(null);
      setTimelineEvents([]);

      try {
        const res = await fetch("/api/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ presetId, sql }),
        });
        const data = await res.json();

        if (data.error) {
          setError(data.error);
          setIsQuerying(false);
          return;
        }

        const result = data.result as QueryResult;
        result.query = sql;
        result.sources = sources;
        setQueryResult(result);

        if (presetId === "cross-source-timeline" || sql.includes("UNION")) {
          setTimelineEvents(MOCK_TIMELINE_EVENTS);
        } else {
          setTimelineEvents(extractTimelineEvents(result));
        }
        setIsQuerying(false);

        setIsExplaining(true);
        await new Promise((r) => setTimeout(r, 500));
        setExplanation(data.explanation || "");
        setIsExplaining(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Query failed");
        setIsQuerying(false);
        setIsExplaining(false);
      }
    },
    []
  );

  const executeLiveQuery = useCallback(
    async (sql: string, sources: string[]) => {
      setCurrentSQL(sql);
      setCurrentSources(sources);
      setIsQuerying(true);
      setError("");
      setExplanation("");
      setQueryResult(null);
      setTimelineEvents([]);

      try {
        const res = await fetch("/api/query", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sql }),
        });
        const data = await res.json();

        if (data.error) {
          setError(data.error);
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

        setQueryResult(result);
        setTimelineEvents(extractTimelineEvents(result));
        setIsQuerying(false);

        setIsExplaining(true);
        try {
          const explainRes = await fetch("/api/explain", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sql, results: result }),
          });
          const explainData = await explainRes.json();
          setExplanation(explainData.explanation || "");
        } catch {
          // explanation is optional
        }
        setIsExplaining(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Query failed");
        setIsQuerying(false);
        setIsExplaining(false);
      }
    },
    []
  );

  const handlePresetSelect = useCallback(
    (sql: string, sources: string[], presetId?: string) => {
      if (demoMode) {
        executeDemoQuery(sql, sources, presetId);
      } else {
        executeLiveQuery(sql, sources);
      }
    },
    [demoMode, executeDemoQuery, executeLiveQuery]
  );

  const handleSubmit = useCallback(
    async (query: string, isNL: boolean) => {
      if (demoMode) {
        const sql = isNL ? `-- NL: "${query}"\n` + query : query;
        executeDemoQuery(sql, ["github", "sentry", "pagerduty", "slack"]);
        return;
      }

      if (isNL) {
        setIsQuerying(true);
        setError("");
        setCurrentSQL("");
        try {
          const res = await fetch("/api/nl-to-sql", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: query }),
          });
          const data = await res.json();
          if (data.error) {
            setError(data.error);
            setIsQuerying(false);
            return;
          }
          await executeLiveQuery(data.sql, data.sources);
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Failed to convert question"
          );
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
    [demoMode, executeDemoQuery, executeLiveQuery]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Header demoMode={demoMode} onToggleDemo={() => setDemoMode(!demoMode)} />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 space-y-4">
        <div className="text-center py-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--foreground)] tracking-tight">
            Diagnose incidents in{" "}
            <span className="bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] bg-clip-text text-transparent">
              one query
            </span>
          </h2>
          <p className="text-sm text-[var(--muted)] mt-2 max-w-lg mx-auto">
            Cross-source SQL joins across GitHub, Sentry, Slack, PagerDuty
            &amp; more. Powered by{" "}
            <a
              href="https://withcoral.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent)] hover:underline"
            >
              Coral
            </a>
            .
          </p>
        </div>

        <PresetQueries onSelect={handlePresetSelect} isLoading={isQuerying} />

        <QueryInput onSubmit={handleSubmit} isLoading={isQuerying} />

        {error && (
          <div className="glass-card p-4 border-[var(--accent-red)]/30">
            <p className="text-sm text-[var(--accent-red)]">{error}</p>
          </div>
        )}

        {currentSQL && <SQLDisplay sql={currentSQL} sources={currentSources} />}

        {(isQuerying || queryResult) && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4">
              <ResultsTable result={queryResult} isLoading={isQuerying} />
              <ExplanationPanel
                explanation={explanation}
                isLoading={isExplaining}
              />
            </div>
            <div className="lg:col-span-1">
              <RootCauseTimeline events={timelineEvents} />
            </div>
          </div>
        )}

        {!isQuerying && !queryResult && !error && (
          <div className="glass-card p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--primary)]/20 to-[var(--accent)]/20 flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">🔍</span>
            </div>
            <h3 className="text-lg font-semibold text-[var(--foreground)] mb-2">
              Ready to investigate
            </h3>
            <p className="text-sm text-[var(--muted)] max-w-md mx-auto">
              Ask a question in natural language or run a preset query above.
              NexusOps will join data across your sources using Coral SQL and
              provide AI-powered root cause analysis.
            </p>
          </div>
        )}
      </main>

      <footer className="border-t border-[var(--card-border)] py-4">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-[10px] text-[var(--muted)]">
          <span>
            Built with{" "}
            <a
              href="https://withcoral.com"
              className="text-[var(--accent)] hover:underline"
            >
              Coral
            </a>{" "}
            + Gemini
          </span>
          <span>WeMakeDevs Hackathon 2026</span>
        </div>
      </footer>
    </div>
  );
}
