# NexusOps — AI SRE Investigator

> Diagnose production incidents in seconds, not hours. Cross-source SQL intelligence powered by [Coral](https://withcoral.com).

NexusOps is an AI-powered SRE investigator that joins data from GitHub, Sentry, Slack, PagerDuty, and Claude in a single SQL query — so engineering teams can diagnose production incidents and model regressions in under 60 seconds instead of 60 minutes.

## The Problem

When a production incident hits, engineers spend 60+ minutes context-switching between GitHub (what changed?), Sentry (what broke?), Slack (who noticed?), and PagerDuty (who's on call?). NexusOps eliminates that by joining all sources in one query.

## How It Works

1. **Ask in natural language** — "What caused last night's fatal error?"
2. **Groq (Llama 3.3 70B) converts to Coral SQL** — Cross-source JOINs across 5+ data sources
3. **Coral executes the query** — Auth, pagination, rate limits all handled
4. **AI analyzes the results** — Root cause timeline + explanation

## Key Features

- **Cross-source JOINs**: Link Sentry errors to the PR that caused them, match PagerDuty incidents with deployments, correlate Slack threads with error context
- **Root Cause Timeline**: Visual timeline showing causality across sources — the "blast radius window" between PR merge and first error
- **Natural Language Queries**: Ask questions in plain English, Groq generates the Coral SQL
- **5 Preset Investigations**: One-click queries for the most common SRE workflows
- **Agent Self-Reflection**: Query the agent's own investigation history via Claude source
- **Configurable from UI**: Set API keys, target repo, and view source status — no code changes needed
- **100% Local**: Coral keeps all credentials and data on your machine

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        Next.js 15 Frontend                        │
│  ┌──────────┐  ┌──────────────┐  ┌────────────┐  ┌───────────┐ │
│  │ Settings │  │ NL Input /   │  │  Preset    │  │ Results / │ │
│  │  Modal   │  │  SQL Editor  │  │  Queries   │  │ Timeline  │ │
│  └──────────┘  └──────┬───────┘  └─────┬──────┘  └───────────┘ │
└─────────────────────────┼───────────────┼────────────────────────┘
                          │               │
                          ▼               ▼
              ┌───────────────────────────────────┐
              │         API Routes (Next.js)       │
              │  /api/nl-to-sql  → Groq LLM       │
              │  /api/query      → Coral CLI      │
              │  /api/explain    → Groq LLM       │
              │  /api/status     → Coral sources  │
              │  /api/demo       → Mock data      │
              └──────────────────┬────────────────┘
                                 │
                    ┌────────────┼────────────┐
                    ▼            ▼            ▼
            ┌─────────────┐ ┌────────┐ ┌──────────────┐
            │  Groq API   │ │ Coral  │ │ localStorage │
            │ (Llama 3.3) │ │  CLI   │ │  (settings)  │
            └─────────────┘ └───┬────┘ └──────────────┘
                                │
          ┌─────────┬───────────┼───────────┬──────────┐
          ▼         ▼           ▼           ▼          ▼
      ┌───────┐ ┌───────┐ ┌─────────┐ ┌───────┐ ┌───────┐
      │GitHub │ │Sentry │ │PagerDuty│ │ Slack │ │Claude │
      └───────┘ └───────┘ └─────────┘ └───────┘ └───────┘
```

## Coral Sources Used

| Source | What it provides |
|--------|-----------------|
| **GitHub** | PRs, commits, deployments, issues |
| **Sentry** | Error issues, events, levels, culprits |
| **Slack** | Messages, channels, incident threads |
| **PagerDuty** | Incidents, services, urgency levels |
| **Claude** | Agent's own investigation history (self-reflection) |

## Quick Start

### Prerequisites

- [Coral CLI](https://withcoral.com/docs) installed and configured
- [Groq API key](https://console.groq.com) (free tier available)
- Node.js 18+

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/nexus-ops.git
cd nexus-ops

# 2. Install dependencies
npm install

# 3. Set up environment
cp .env.example .env.local
# Add your GROQ_API_KEY to .env.local

# 4. Configure Coral sources
coral source add github --token <GITHUB_TOKEN>
coral source add sentry --auth-token <SENTRY_TOKEN> --org <ORG>
coral source add slack --token <SLACK_BOT_TOKEN>
coral source add pagerduty --api-key <PAGERDUTY_KEY>

# 5. Run
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Configuration (No Code Changes Needed)

Click the **Settings** icon in the navbar to configure:

1. **API Keys** — Enter your Groq API key (or leave empty to use the server-side env var)
2. **Repository** — Set the GitHub owner/repo to query (defaults to `withcoral/coral`)
3. **Sources** — View connected Coral sources and setup commands

All settings are stored in your browser's localStorage.

## Deployment

### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard:
# GROQ_API_KEY=gsk_...
# CORAL_PATH=/path/to/coral (if non-standard)
```

Note: The `/api/query` route requires Coral CLI on the server. For serverless deployments, use Demo mode or deploy to a VM/container with Coral installed.

### Docker / VM

```bash
# Build
npm run build

# Start production server
npm start
```

Ensure the `coral` binary is available in PATH or set `CORAL_PATH` env var.

## Example Queries

**Fatal Errors → Root PR** (cross-source JOIN)
```sql
SELECT s.title, s.level, g.number as pr_number, g.title as pr_title, g.merged_at
FROM sentry.issues s
JOIN github.pulls g
  ON g.merged_at >= datetime(s.first_seen, '-24 hours')
  AND g.merged_at <= s.first_seen
WHERE s.level = 'fatal'
  AND g.owner = 'withcoral' AND g.repo = 'coral'
```

**Full Incident Timeline** (3-source UNION)
```sql
SELECT 'github' as source, g.title as event, g.merged_at as timestamp
FROM github.pulls g
WHERE g.owner = 'withcoral' AND g.repo = 'coral'
  AND g.merged_at >= datetime('now', '-48 hours')
UNION ALL
SELECT 'sentry', s.title, s.first_seen FROM sentry.issues s
WHERE s.first_seen >= datetime('now', '-48 hours')
UNION ALL
SELECT 'pagerduty', p.title, p.created_at FROM pagerduty.incidents p
WHERE p.created_at >= datetime('now', '-48 hours')
ORDER BY timestamp DESC
```

## Tech Stack

- **Frontend**: Next.js 15, React 19, Tailwind CSS v4, Framer Motion
- **AI**: Groq (Llama 3.3 70B Versatile) for NL→SQL + root cause explanation
- **Data Layer**: Coral CLI (cross-source SQL)
- **Deploy**: Vercel / Docker

## Built for

[WeMakeDevs x Coral Hackathon](https://www.wemakedevs.org/hackathons/coral) — May 2026

---

*Zero context switching. Zero glue code. One SQL query.*
