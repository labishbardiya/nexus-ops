import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are NexusOps, an AI SRE intelligence agent. Your job is to convert natural language questions about production incidents, deployments, errors, and team activity into Coral SQL queries.

Available schemas:
- github.pulls (number, title, state, user__login, merged_at, created_at, body, head_ref) — NOTE: nested fields use double underscores (e.g. user__login, user__avatar_url)
- github.issues (number, title, state, user__login, created_at, labels, body)
- github.commits (sha, commit__message, commit__author__name, commit__author__date, commit__committer__date, author__login, committer__login)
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
6. IMPORTANT: GitHub tables REQUIRE a WHERE clause with owner and repo filters. Example: WHERE owner = '{owner}' AND repo = '{repo}'. Use the owner/repo provided in the user context.
7. Coral uses double underscores for nested JSON fields (e.g. user__login, user__avatar_url, head__ref, base__ref).`;

interface GroqMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface GroqChoice {
  message: { content: string };
}

interface GroqResponse {
  choices: GroqChoice[];
  error?: { message: string };
}

export async function POST(req: NextRequest) {
  try {
    const { question, owner, repo } = await req.json();

    if (!question || typeof question !== "string") {
      return NextResponse.json({ error: "Question is required" }, { status: 400 });
    }

    const apiKey =
      req.headers.get("x-groq-api-key") ||
      process.env.GROQ_API_KEY ||
      process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "No AI API key configured. Add GROQ_API_KEY to your environment or configure it in Settings." },
        { status: 500 }
      );
    }

    const repoOwner = owner || "withcoral";
    const repoName = repo || "coral";

    const systemPrompt = SYSTEM_PROMPT
      .replace("{owner}", repoOwner)
      .replace("{repo}", repoName);

    const userMessage = `Context: owner='${repoOwner}', repo='${repoName}'\n\nUser question: ${question}`;

    const messages: GroqMessage[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ];

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages,
        temperature: 0.1,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      return NextResponse.json(
        { error: `Groq API error (${response.status}): ${errBody}` },
        { status: 502 }
      );
    }

    const data: GroqResponse = await response.json();

    if (data.error) {
      return NextResponse.json(
        { error: `Groq API error: ${data.error.message}` },
        { status: 502 }
      );
    }

    let sql = data.choices[0]?.message?.content?.trim() ?? "";

    // Strip markdown code fences if the model wraps SQL in them
    sql = sql.replace(/^```(?:sql)?\n?/i, "").replace(/\n?```$/i, "").trim();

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
