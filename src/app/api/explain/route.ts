import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const EXPLAIN_PROMPT = `You are NexusOps, an AI SRE intelligence agent. Given a SQL query and its results from Coral (a cross-source data layer), provide a concise root cause analysis.

Rules:
1. Be concise and actionable. Max 3-4 sentences.
2. Identify the root cause if the data suggests one.
3. Highlight cross-source correlations (e.g., "PR #42 merged 3 hours before the first Sentry error appeared").
4. Suggest a next step if obvious.
5. Use plain language, not jargon.`;

export async function POST(req: NextRequest) {
  try {
    const { sql, results } = await req.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY not configured" },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const resultsSummary = JSON.stringify(results?.rows?.slice(0, 10) ?? [], null, 2);

    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${EXPLAIN_PROMPT}\n\nSQL Query:\n${sql}\n\nResults (first 10 rows):\n${resultsSummary}\n\nProvide your root cause analysis:`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 300,
      },
    });

    const explanation = result.response.text().trim();

    return NextResponse.json({ explanation });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Explanation generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
