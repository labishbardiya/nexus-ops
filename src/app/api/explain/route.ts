import { NextRequest, NextResponse } from "next/server";

const EXPLAIN_PROMPT = `You are NexusOps, an AI SRE intelligence agent. Given a SQL query and its results from Coral (a cross-source data layer), provide a concise root cause analysis.

Rules:
1. Be concise and actionable. Max 3-4 sentences.
2. Identify the root cause if the data suggests one.
3. Highlight cross-source correlations (e.g., "PR #42 merged 3 hours before the first Sentry error appeared").
4. Suggest a next step if obvious.
5. Use plain language, not jargon.`;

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
    const { sql, results } = await req.json();

    const apiKey =
      req.headers.get("x-groq-api-key") ||
      process.env.GROQ_API_KEY ||
      process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "No AI API key configured" },
        { status: 500 }
      );
    }

    const resultsSummary = JSON.stringify(results?.rows?.slice(0, 10) ?? [], null, 2);

    const messages: GroqMessage[] = [
      { role: "system", content: EXPLAIN_PROMPT },
      {
        role: "user",
        content: `SQL Query:\n${sql}\n\nResults (first 10 rows):\n${resultsSummary}\n\nProvide your root cause analysis:`,
      },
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
        temperature: 0.3,
        max_tokens: 300,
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

    const explanation = data.choices[0]?.message?.content?.trim() ?? "";

    return NextResponse.json({ explanation });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Explanation generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
