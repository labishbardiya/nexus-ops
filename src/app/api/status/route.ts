import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

interface CoralSource {
  name: string;
  connected: boolean;
}

export async function GET() {
  try {
    const coralPath = process.env.CORAL_PATH || `${process.env.HOME}/bin/coral`;
    const { stdout } = await execAsync(`${coralPath} source list`, {
      timeout: 10000,
      env: { ...process.env, PATH: `${process.env.HOME}/bin:${process.env.PATH}` },
    });

    const sources: CoralSource[] = [];
    const lines = stdout.trim().split("\n");

    const knownSources = ["github", "sentry", "slack", "pagerduty", "claude"];

    for (const source of knownSources) {
      const isConnected = lines.some(
        (line) => line.toLowerCase().includes(source)
      );
      sources.push({ name: source, connected: isConnected });
    }

    return NextResponse.json({ sources, raw: stdout.trim() });
  } catch {
    return NextResponse.json({
      sources: [
        { name: "github", connected: false },
        { name: "sentry", connected: false },
        { name: "slack", connected: false },
        { name: "pagerduty", connected: false },
        { name: "claude", connected: false },
      ],
      error: "Coral CLI not available. Make sure coral is installed and in PATH.",
    });
  }
}
