import { NextRequest, NextResponse } from "next/server";
import { MOCK_RESULTS, MOCK_EXPLANATIONS } from "@/lib/mock-data";

export async function POST(req: NextRequest) {
  try {
    const { presetId, sql } = await req.json();

    await new Promise((r) => setTimeout(r, 800 + Math.random() * 1200));

    if (presetId && MOCK_RESULTS[presetId]) {
      return NextResponse.json({
        result: MOCK_RESULTS[presetId],
        explanation: MOCK_EXPLANATIONS[presetId] || "",
      });
    }

    const matchedKey = Object.keys(MOCK_RESULTS).find((key) => {
      const mockQuery = MOCK_RESULTS[key].query.toLowerCase();
      const inputSql = (sql || "").toLowerCase();
      return (
        inputSql.includes("sentry") && inputSql.includes("github") && key === "fatal-errors" ||
        inputSql.includes("pagerduty") && inputSql.includes("github") && key === "incident-deploys" ||
        inputSql.includes("slack") && inputSql.includes("sentry") && key === "slack-context" ||
        inputSql.includes("union") && key === "cross-source-timeline" ||
        inputSql.includes("claude") && key === "agent-history"
      );
    });

    if (matchedKey) {
      return NextResponse.json({
        result: MOCK_RESULTS[matchedKey],
        explanation: MOCK_EXPLANATIONS[matchedKey] || "",
      });
    }

    return NextResponse.json({
      result: MOCK_RESULTS["cross-source-timeline"],
      explanation: MOCK_EXPLANATIONS["cross-source-timeline"] || "",
    });
  } catch {
    return NextResponse.json({ error: "Demo query failed" }, { status: 500 });
  }
}
