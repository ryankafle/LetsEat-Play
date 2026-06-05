import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Exercise, Workout } from "@/lib/types";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const db = getDb();
    const fields = ["title", "notes", "calories_burned", "duration_minutes"];
    const updates: string[] = [];
    const values: unknown[] = [];
    for (const f of fields) {
      if (body[f] !== undefined) {
        updates.push(`${f} = ?`);
        values.push(body[f]);
      }
    }
    if (updates.length) {
      values.push(id);
      db.prepare(`UPDATE workouts SET ${updates.join(", ")} WHERE id = ?`).run(...values);
    }
    const workout = db.prepare("SELECT * FROM workouts WHERE id = ?").get(id) as Workout;
    const exercises = db.prepare("SELECT * FROM exercises WHERE workout_id = ? ORDER BY created_at").all(id) as Exercise[];
    return NextResponse.json({ ...workout, exercises });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = getDb();
    db.prepare("DELETE FROM workouts WHERE id = ?").run(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
