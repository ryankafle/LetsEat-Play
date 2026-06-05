import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type { ParsedExercise } from "@/lib/types";

const client = new Anthropic();

const SYSTEM = `You are a fitness assistant. Parse natural-language workout descriptions into structured exercise data.
Return ONLY a JSON array — no prose, no markdown fences, no explanation.

For strength exercises:
{ "name": string, "type": "strength", "sets": number, "reps": number, "weight_kg": number }

For cardio exercises:
{ "name": string, "type": "cardio", "distance_km": number|null, "duration_minutes": number, "intensity": "low"|"moderate"|"high" }

Rules:
- Convert lbs to kg (1 lb = 0.4536 kg), round to 1 decimal
- Convert miles to km (1 mile = 1.609 km)
- "sets" and "reps" must be integers
- If reps not given for strength, default to null
- Capitalise exercise names properly (e.g. "Bench Press", "Running")`;

export async function POST(req: Request) {
  try {
    const { text } = await req.json();
    if (!text) return NextResponse.json({ error: "text required" }, { status: 400 });

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "ANTHROPIC_API_KEY not configured" }, { status: 503 });

    const msg = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system: SYSTEM,
      messages: [{ role: "user", content: text }],
    });

    const raw = msg.content[0].type === "text" ? msg.content[0].text.trim() : "";
    let exercises: ParsedExercise[] = [];
    try {
      exercises = JSON.parse(raw);
    } catch {
      const match = raw.match(/\[[\s\S]*\]/);
      if (match) exercises = JSON.parse(match[0]);
    }
    return NextResponse.json(exercises);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
