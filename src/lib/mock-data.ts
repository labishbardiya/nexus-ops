import { QueryResult, TimelineEvent } from "./types";

export const MOCK_RESULTS: Record<string, QueryResult> = {
  "fatal-errors": {
    columns: [
      "id", "title", "level", "pr_number", "pr_title", "merged_at", "author",
    ],
    rows: [
      {
        id: "PROJ-4821",
        title: "TypeError: Cannot read properties of undefined (reading 'user')",
        level: "fatal",
        pr_number: 342,
        pr_title: "refactor: migrate auth middleware to v2 API",
        merged_at: "2026-05-31T02:14:00Z",
        author: "sarah-dev",
      },
      {
        id: "PROJ-4819",
        title: "ConnectionError: Redis connection pool exhausted",
        level: "fatal",
        pr_number: 339,
        pr_title: "feat: add session caching layer",
        merged_at: "2026-05-30T18:32:00Z",
        author: "alex-k",
      },
      {
        id: "PROJ-4815",
        title: "OutOfMemoryError: heap space exceeded in worker",
        level: "fatal",
        pr_number: 336,
        pr_title: "perf: batch process analytics events",
        merged_at: "2026-05-30T14:05:00Z",
        author: "mike-ops",
      },
    ],
    query: "SELECT s.id, s.title, s.level, g.number as pr_number...",
    executionTime: 1247,
    sources: ["sentry", "github"],
  },
  "incident-deploys": {
    columns: ["incident", "status", "urgency", "branch", "sha", "deploy_time"],
    rows: [
      {
        incident: "API latency spike — p99 > 5s",
        status: "resolved",
        urgency: "high",
        branch: "release/v2.8.1",
        sha: "a3f2b1c",
        deploy_time: "2026-05-31T01:45:00Z",
      },
      {
        incident: "Payment webhook failures — Stripe 502",
        status: "acknowledged",
        urgency: "high",
        branch: "hotfix/stripe-retry",
        sha: "d7e9f4a",
        deploy_time: "2026-05-30T22:12:00Z",
      },
    ],
    query: "SELECT p.title as incident, p.status, p.urgency...",
    executionTime: 892,
    sources: ["pagerduty", "github"],
  },
  "slack-context": {
    columns: ["text", "ts", "error_title", "culprit", "short_id"],
    rows: [
      {
        text: "🚨 seeing PROJ-4821 spike in prod, anyone looking at this?",
        ts: "2026-05-31T03:02:00Z",
        error_title: "TypeError: Cannot read properties of undefined",
        culprit: "middleware/auth.ts",
        short_id: "PROJ-4821",
      },
      {
        text: "confirmed — rolled back PR #342, errors dropping now",
        ts: "2026-05-31T03:28:00Z",
        error_title: "TypeError: Cannot read properties of undefined",
        culprit: "middleware/auth.ts",
        short_id: "PROJ-4821",
      },
      {
        text: "postmortem scheduled for tomorrow 10am, adding to incident doc",
        ts: "2026-05-31T03:45:00Z",
        error_title: "TypeError: Cannot read properties of undefined",
        culprit: "middleware/auth.ts",
        short_id: "PROJ-4821",
      },
    ],
    query: "SELECT sl.text, sl.ts, s.title as error_title...",
    executionTime: 1534,
    sources: ["slack", "sentry"],
  },
  "cross-source-timeline": {
    columns: ["source", "event", "timestamp", "actor"],
    rows: [
      {
        source: "github",
        event: "refactor: migrate auth middleware to v2 API",
        timestamp: "2026-05-31T02:14:00Z",
        actor: "sarah-dev",
      },
      {
        source: "github",
        event: "Deployment to production (release/v2.8.1)",
        timestamp: "2026-05-31T02:18:00Z",
        actor: "CI/CD",
      },
      {
        source: "sentry",
        event: "TypeError: Cannot read properties of undefined (reading 'user')",
        timestamp: "2026-05-31T02:21:00Z",
        actor: "middleware/auth.ts",
      },
      {
        source: "sentry",
        event: "ConnectionError: Redis connection pool exhausted",
        timestamp: "2026-05-31T02:35:00Z",
        actor: "services/cache.ts",
      },
      {
        source: "pagerduty",
        event: "API latency spike — p99 > 5s",
        timestamp: "2026-05-31T02:38:00Z",
        actor: "on-call: mike-ops",
      },
      {
        source: "slack",
        event: "🚨 seeing PROJ-4821 spike in prod, anyone looking at this?",
        timestamp: "2026-05-31T03:02:00Z",
        actor: "alex-k",
      },
      {
        source: "slack",
        event: "confirmed — rolled back PR #342, errors dropping now",
        timestamp: "2026-05-31T03:28:00Z",
        actor: "sarah-dev",
      },
      {
        source: "pagerduty",
        event: "Incident resolved — API latency nominal",
        timestamp: "2026-05-31T03:35:00Z",
        actor: "mike-ops",
      },
    ],
    query: "SELECT 'github' as source, g.title as event...",
    executionTime: 2103,
    sources: ["github", "sentry", "pagerduty", "slack"],
  },
  "agent-history": {
    columns: ["type", "content", "timestamp"],
    rows: [
      {
        type: "tool_use",
        content: "Investigated PROJ-4821: identified auth middleware regression from PR #342",
        timestamp: "2026-05-31T04:00:00Z",
      },
      {
        type: "tool_use",
        content: "Cross-referenced Sentry error rate with deployment timeline — 7min blast radius",
        timestamp: "2026-05-31T03:55:00Z",
      },
      {
        type: "tool_use",
        content: "Queried Slack #incidents for team response timeline",
        timestamp: "2026-05-31T03:50:00Z",
      },
    ],
    query: "SELECT e.type, e.content, e.timestamp FROM claude.events e...",
    executionTime: 340,
    sources: ["claude"],
  },
};

export const MOCK_EXPLANATIONS: Record<string, string> = {
  "fatal-errors":
    "Root cause identified: PR #342 ('refactor: migrate auth middleware to v2 API') by sarah-dev, merged at 2:14 AM, introduced a breaking change in the auth middleware. The TypeError in middleware/auth.ts began appearing 7 minutes after merge. The Redis connection pool exhaustion (PROJ-4819) is a secondary cascade — the auth failures triggered excessive retry logic that saturated the connection pool. Recommended action: revert PR #342 and add integration tests for the v2 auth middleware before re-merging.",
  "incident-deploys":
    "Two high-urgency incidents correlate with recent deployments. The API latency spike directly followed the v2.8.1 release deployment at 1:45 AM. The Stripe webhook failures appear related to the hotfix/stripe-retry branch, which likely introduced a regression in the retry logic. Both incidents share a 2-hour window with their respective deployments.",
  "slack-context":
    "The incident thread shows a 26-minute response time from first alert (3:02 AM) to confirmed rollback (3:28 AM). The team correctly identified PROJ-4821 as the root issue and rolled back PR #342. A postmortem is scheduled. The Slack conversation confirms the Sentry error correlation — the team referenced the exact Sentry short_id in their discussion.",
  "cross-source-timeline":
    "Clear causal chain visible: PR #342 merged → production deployment 4 minutes later → first Sentry error 3 minutes after deploy (7-minute blast radius). PagerDuty alerted 17 minutes after first error. Slack response started 24 minutes after PagerDuty. Total time from cause (PR merge) to resolution (rollback confirmed): 1 hour 14 minutes. The 7-minute gap between deploy and first error is the 'blast radius window' — this is where canary deployments would catch the issue.",
  "agent-history":
    "This agent has already investigated the PROJ-4821 incident in prior sessions. Previous analysis identified the same auth middleware regression and 7-minute blast radius. This self-referential capability means the agent builds institutional knowledge over time — it won't re-investigate the same root cause twice.",
};

export const MOCK_TIMELINE_EVENTS: TimelineEvent[] = [
  {
    id: "1",
    source: "github",
    type: "pr_merge",
    title: "refactor: migrate auth middleware to v2 API (#342)",
    timestamp: "2026-05-31T02:14:00Z",
  },
  {
    id: "2",
    source: "github",
    type: "deployment",
    title: "Deployment to production (release/v2.8.1)",
    timestamp: "2026-05-31T02:18:00Z",
  },
  {
    id: "3",
    source: "sentry",
    type: "error",
    title: "TypeError: Cannot read properties of undefined (reading 'user')",
    timestamp: "2026-05-31T02:21:00Z",
  },
  {
    id: "4",
    source: "sentry",
    type: "error",
    title: "ConnectionError: Redis connection pool exhausted",
    timestamp: "2026-05-31T02:35:00Z",
  },
  {
    id: "5",
    source: "pagerduty",
    type: "incident",
    title: "API latency spike — p99 > 5s",
    timestamp: "2026-05-31T02:38:00Z",
  },
  {
    id: "6",
    source: "slack",
    type: "message",
    title: "🚨 seeing PROJ-4821 spike in prod",
    timestamp: "2026-05-31T03:02:00Z",
  },
  {
    id: "7",
    source: "slack",
    type: "message",
    title: "confirmed — rolled back PR #342, errors dropping",
    timestamp: "2026-05-31T03:28:00Z",
  },
  {
    id: "8",
    source: "pagerduty",
    type: "resolved",
    title: "Incident resolved — API latency nominal",
    timestamp: "2026-05-31T03:35:00Z",
  },
];
