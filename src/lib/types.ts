export interface QueryResult {
  columns: string[];
  rows: Record<string, string | number | null>[];
  query: string;
  executionTime?: number;
  sources: string[];
}

export interface TimelineEvent {
  id: string;
  source: "github" | "sentry" | "slack" | "pagerduty" | "claude";
  type: string;
  title: string;
  timestamp: string;
  metadata?: Record<string, string>;
}

export interface Investigation {
  id: string;
  query: string;
  sql: string;
  result: QueryResult;
  timeline: TimelineEvent[];
  explanation: string;
  createdAt: string;
}

export type SourceStatus = {
  name: string;
  connected: boolean;
  icon: string;
};
