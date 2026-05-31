import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const SYSTEM_PROMPT = `You are NexusOps, an AI SRE intelligence agent. Your job is to convert natural language questions about production incidents, deployments, errors, and team activity into Coral SQL queries.

Available schemas:
- github.pulls (number, title, state, user__login, merged_at, created_at, body, head_ref) — NOTE: nested fields use double underscores (e.g. user__login, user__avatar_url)
- github.issues (number, title, state, user__login, created_at, labels, body)
- github.commits (sha, message, author_name, committed_at, additions, deletions)
- github.deployments (id, ref, sha, environment, created_at, status)
- sentry.issues (id, title, level, first_seen, last_seen, count, culprit, short_id, status)
- sentry.events (id, title, message, timestamp, level, tags)
- slack.messages (text, ts, user, channel, thread_ts)
- slack.channels (id, name, topic, purpose)
- pagerduty.incidents (id, title, status, urgency, created_at, assigned_to, service_name)
- pagerduty.services (id, name, status, escalation_policy)
- claude.events (type, content, timestamp, session_id)

Rules:
1. Return ONLY valid SQL. No explanation. No markdown fences. No comments.
2. Use cross-source JOINs when the question involves correlating data from multiple sources.
3. Use datetime functions for time-based filtering: datetime('now', '-24 hours'), datetime('now', '-7 days')
4. Always add reasonable LIMIT clauses (default 20).
5. When correlating events by time, use reasonable windows (1-24 hours depending on context).
6. IMPORTANT: GitHub tables REQUIRE a WHERE clause with owner and repo filters. Example: WHERE owner = 'withcoral' AND repo = 'coral'. Default to owner='withcoral' AND repo='coral' if not specified.
7. Coral uses double underscores for nested JSON fields (e.g. user__login, user__avatar_url, head__ref, base__ref).`;

export async function POST(req: NextRequest) {
  try {
    const { question } = await req.json();

    if (!question || typeof question !== "string") {
      return NextResponse.json({ error: "Question is required" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY not configured" },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const result = await model.generateContent({
      contents: [
        { role: "user", parts: [{ text: SYSTEM_PROMPT + "\n\nUser question: " + question }] },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 500,
      },
    });

    const sql = result.response.text().trim();

    const sources: string[] = [];
    if (sql.includes("github.")) sources.push("github");
    if (sql.includes("sentry.")) sources.push("sentry");
    if (sql.includes("slack.")) sources.push("slack");
    if (sql.includes("pagerduty.")) sources.push("pagerduty");
    if (sql.includes("claude.")) sources.push("claude");

    return NextResponse.json({ sql, sources });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "NL-to-SQL conversion failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
