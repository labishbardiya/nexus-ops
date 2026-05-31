import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export async function GET() {
  try {
    const { stdout } = await execAsync("coral --version", { timeout: 5000 });
    const version = stdout.trim();

    let sources: string[] = [];
    try {
      const { stdout: sourceOut } = await execAsync(
        'coral sql "SELECT DISTINCT schema_name FROM coral.tables" --output json',
        { timeout: 10000 }
      );
      const parsed = JSON.parse(sourceOut);
      sources = (parsed.rows || parsed || []).map(
        (r: Record<string, string>) => r.schema_name || Object.values(r)[0]
      );
    } catch {
      // sources query failed, Coral is installed but no sources configured
    }

    return NextResponse.json({
      coralInstalled: true,
      version,
      sources,
      geminiConfigured: !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "your_gemini_api_key_here",
    });
  } catch {
    return NextResponse.json({
      coralInstalled: false,
      version: null,
      sources: [],
      geminiConfigured: !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "your_gemini_api_key_here",
    });
  }
}
