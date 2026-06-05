import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Profile } from "@/lib/types";

export async function GET() {
  try {
    const db = getDb();
    const profile = db.prepare("SELECT * FROM profile WHERE id = 1").get() as Profile;
    return NextResponse.json(profile);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const db = getDb();
    const fields = ["bodyweight_kg", "calorie_target", "protein_target_g", "carbs_target_g", "fat_target_g", "fibre_target_g"];
    const updates: string[] = [];
    const values: unknown[] = [];
    for (const f of fields) {
      if (body[f] !== undefined) {
        updates.push(`${f} = ?`);
        values.push(body[f]);
      }
    }
    if (updates.length === 0) return NextResponse.json({ error: "No fields to update" }, { status: 400 });
    updates.push("updated_at = datetime('now')");
    db.prepare(`UPDATE profile SET ${updates.join(", ")} WHERE id = 1`).run(...values);
    const profile = db.prepare("SELECT * FROM profile WHERE id = 1").get() as Profile;
    return NextResponse.json(profile);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
