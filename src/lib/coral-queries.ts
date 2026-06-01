export interface PresetQuery {
  id: string;
  name: string;
  description: string;
  icon: string;
  sql: string;
  sources: string[];
}

interface RepoContext {
  owner: string;
  repo: string;
}

export function getPresetQueries(ctx: RepoContext): PresetQuery[] {
  const { owner, repo } = ctx;

  return [
    {
      id: "fatal-errors",
      name: "Fatal Errors → Root PR",
      description: "Link fatal Sentry errors to the PR that caused them",
      icon: "🔥",
      sql: `SELECT s.id, s.title, s.level,
       g.number as pr_number, g.title as pr_title,
       g.merged_at, g.user__login as author
FROM sentry.issues s
JOIN github.pulls g
  ON g.merged_at >= datetime(s.first_seen, '-24 hours')
  AND g.merged_at <= s.first_seen
WHERE s.level = 'fatal'
  AND g.owner = '${owner}' AND g.repo = '${repo}'
ORDER BY s.first_seen DESC
LIMIT 20`,
      sources: ["sentry", "github"],
    },
    {
      id: "incident-deploys",
      name: "Incidents + Deployments",
      description: "Match PagerDuty incidents with recent deployments",
      icon: "🚨",
      sql: `SELECT p.title as incident, p.status, p.urgency,
       g.ref as branch, g.sha, g.created_at as deploy_time
FROM pagerduty.incidents p
JOIN github.deployments g
  ON g.created_at >= datetime(p.created_at, '-2 hours')
  AND g.created_at <= p.created_at
WHERE p.urgency = 'high'
  AND g.owner = '${owner}' AND g.repo = '${repo}'
ORDER BY p.created_at DESC`,
      sources: ["pagerduty", "github"],
    },
    {
      id: "slack-context",
      name: "Slack Thread + Error Context",
      description: "Correlate Slack incident threads with Sentry errors",
      icon: "💬",
      sql: `SELECT sl.text, sl.ts, s.title as error_title,
       s.culprit, s.short_id
FROM slack.messages sl
JOIN sentry.issues s
  ON sl.text LIKE '%' || s.short_id || '%'
WHERE sl.channel = 'incidents'
ORDER BY sl.ts DESC
LIMIT 30`,
      sources: ["slack", "sentry"],
    },
    {
      id: "cross-source-timeline",
      name: "Full Incident Timeline",
      description: "Cross-source timeline: PR → Deploy → Error → Alert → Response",
      icon: "📊",
      sql: `SELECT 'github' as source, g.title as event, g.merged_at as timestamp,
       g.user__login as actor
FROM github.pulls g
WHERE g.owner = '${owner}' AND g.repo = '${repo}'
  AND g.merged_at >= datetime('now', '-48 hours')
UNION ALL
SELECT 'sentry' as source, s.title as event, s.first_seen as timestamp,
       s.culprit as actor
FROM sentry.issues s
WHERE s.first_seen >= datetime('now', '-48 hours')
UNION ALL
SELECT 'pagerduty' as source, p.title as event, p.created_at as timestamp,
       p.assigned_to as actor
FROM pagerduty.incidents p
WHERE p.created_at >= datetime('now', '-48 hours')
ORDER BY timestamp DESC`,
      sources: ["github", "sentry", "pagerduty"],
    },
    {
      id: "agent-history",
      name: "Agent Investigation History",
      description: "Query this agent's own prior investigations via Claude source",
      icon: "🧠",
      sql: `SELECT e.type, e.content, e.timestamp
FROM claude.events e
WHERE e.type = 'tool_use'
  AND e.timestamp >= datetime('now', '-7 days')
ORDER BY e.timestamp DESC
LIMIT 20`,
      sources: ["claude"],
    },
  ];
}
