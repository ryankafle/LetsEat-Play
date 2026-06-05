import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { FoodLog } from "@/lib/types";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const db = getDb();
    const fields = ["food_name","brand","quantity","unit","calories","protein_g","carbs_g","fat_g","fibre_g",
      "sodium_mg","potassium_mg","calcium_mg","iron_mg","vitamin_c_mg","vitamin_d_ug","vitamin_a_ug","notes"];
    const updates: string[] = [];
    const values: unknown[] = [];
    for (const f of fields) {
      if (body[f] !== undefined) {
        updates.push(`${f} = ?`);
        values.push(body[f]);
      }
    }
    if (updates.length === 0) return NextResponse.json({ error: "nothing to update" }, { status: 400 });
    values.push(id);
    db.prepare(`UPDATE food_logs SET ${updates.join(", ")} WHERE id = ?`).run(...values);
    const log = db.prepare("SELECT * FROM food_logs WHERE id = ?").get(id) as FoodLog;
    return NextResponse.json({ ...log, is_estimate: !!log.is_estimate });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = getDb();
    db.prepare("DELETE FROM food_logs WHERE id = ?").run(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
