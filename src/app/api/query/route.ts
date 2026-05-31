import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export async function POST(req: NextRequest) {
  try {
    const { sql } = await req.json();

    if (!sql || typeof sql !== "string") {
      return NextResponse.json({ error: "SQL query is required" }, { status: 400 });
    }

    const startTime = Date.now();

    const escapedSql = sql.replace(/"/g, '\\"');
    const { stdout, stderr } = await execAsync(
      `coral sql "${escapedSql}" --output json`,
      { timeout: 30000 }
    );

    const executionTime = Date.now() - startTime;

    if (stderr && !stdout) {
      return NextResponse.json({ error: stderr.trim() }, { status: 500 });
    }

    let result;
    try {
      result = JSON.parse(stdout);
    } catch {
      const lines = stdout.trim().split("\n").filter(Boolean);
      if (lines.length === 0) {
        return NextResponse.json({
          columns: [],
          rows: [],
          query: sql,
          executionTime,
        });
      }

      const columns = lines[0].split("|").map((c: string) => c.trim());
      const rows = lines.slice(1).map((line: string) => {
        const values = line.split("|").map((v: string) => v.trim());
        const row: Record<string, string> = {};
        columns.forEach((col: string, i: number) => {
          row[col] = values[i] || "";
        });
        return row;
      });

      result = { columns, rows };
    }

    return NextResponse.json({
      ...result,
      query: sql,
      executionTime,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Query execution failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
