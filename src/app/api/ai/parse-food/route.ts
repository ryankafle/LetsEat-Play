import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type { ParsedFoodItem } from "@/lib/types";

const client = new Anthropic();

const SYSTEM = `You are a nutrition assistant. Parse natural-language meal descriptions into individual food items.
Return ONLY a JSON array — no prose, no markdown fences, no explanation.
Each element: { "name": string, "quantity": number, "unit": string, "search_query": string }
- name: concise lowercase description (e.g. "whole milk", "sourdough bread")
- quantity: numeric amount
- unit: natural unit (e.g. "cup", "slice", "egg", "tbsp", "g", "ml")
- search_query: best phrase to find this food in USDA or Open Food Facts`;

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
    let items: ParsedFoodItem[] = [];
    try {
      items = JSON.parse(raw);
    } catch {
      // Try to extract JSON array from the response
      const match = raw.match(/\[[\s\S]*\]/);
      if (match) items = JSON.parse(match[0]);
    }
    return NextResponse.json(items);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
