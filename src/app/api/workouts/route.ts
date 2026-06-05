import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Workout, Exercise } from "@/lib/types";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    const db = getDb();
    const workouts = date
      ? (db.prepare("SELECT * FROM workouts WHERE date = ? ORDER BY created_at ASC").all(date) as Workout[])
      : (db.prepare("SELECT * FROM workouts ORDER BY date DESC, created_at DESC LIMIT 30").all() as Workout[]);

    const result = workouts.map((w) => ({
      ...w,
      exercises: db.prepare("SELECT * FROM exercises WHERE workout_id = ? ORDER BY created_at ASC").all(w.id) as Exercise[],
    }));
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const db = getDb();

    const wResult = db.prepare(`
      INSERT INTO workouts (date, title, notes, calories_burned, duration_minutes)
      VALUES (@date, @title, @notes, @calories_burned, @duration_minutes)
    `).run({
      date: body.date,
      title: body.title ?? null,
      notes: body.notes ?? null,
      calories_burned: body.calories_burned ?? 0,
      duration_minutes: body.duration_minutes ?? null,
    });

    const workoutId = wResult.lastInsertRowid;
    const exercises: Exercise[] = [];

    if (Array.isArray(body.exercises)) {
      const insertEx = db.prepare(`
        INSERT INTO exercises (workout_id, name, exercise_type, sets, reps, weight_kg,
          distance_km, duration_minutes, calories_burned)
        VALUES (@workout_id, @name, @exercise_type, @sets, @reps, @weight_kg,
          @distance_km, @duration_minutes, @calories_burned)
      `);
      for (const ex of body.exercises) {
        const exResult = insertEx.run({
          workout_id: workoutId,
          name: ex.name,
          exercise_type: ex.exercise_type ?? ex.type ?? "strength",
          sets: ex.sets ?? null,
          reps: ex.reps ?? null,
          weight_kg: ex.weight_kg ?? null,
          distance_km: ex.distance_km ?? null,
          duration_minutes: ex.duration_minutes ?? null,
          calories_burned: ex.calories_burned ?? null,
        });
        exercises.push(db.prepare("SELECT * FROM exercises WHERE id = ?").get(exResult.lastInsertRowid) as Exercise);
      }
    }

    const workout = db.prepare("SELECT * FROM workouts WHERE id = ?").get(workoutId) as Workout;
    return NextResponse.json({ ...workout, exercises }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
