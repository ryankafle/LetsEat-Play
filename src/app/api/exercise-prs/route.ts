import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { ExercisePR } from "@/lib/types";

export async function GET() {
  try {
    const db = getDb();

    // Strength PRs: best estimated 1RM per exercise
    const strengthRows = db.prepare(`
      SELECT
        e.name,
        MAX(e.weight_kg * (1.0 + COALESCE(e.reps, 1) / 30.0)) AS best_1rm,
        (SELECT e2.weight_kg FROM exercises e2 JOIN workouts w2 ON e2.workout_id = w2.id
         WHERE e2.name = e.name AND e2.weight_kg IS NOT NULL
         ORDER BY w2.date DESC LIMIT 1) AS best_weight_kg,
        MAX(e.weight_kg) AS max_weight_kg,
        MAX(e.reps) AS best_reps,
        (SELECT w3.date FROM exercises e3 JOIN workouts w3 ON e3.workout_id = w3.id
         WHERE e3.name = e.name ORDER BY w3.date DESC LIMIT 1) AS last_performed
      FROM exercises e
      JOIN workouts w ON e.workout_id = w.id
      WHERE e.exercise_type = 'strength' AND e.weight_kg IS NOT NULL
      GROUP BY e.name
      ORDER BY last_performed DESC
    `).all() as { name: string; best_1rm: number; best_weight_kg: number; max_weight_kg: number; best_reps: number; last_performed: string }[];

    // Cardio PRs: best pace and longest distance per exercise
    const cardioRows = db.prepare(`
      SELECT
        e.name,
        MAX(e.distance_km) AS best_distance_km,
        MIN(CASE WHEN e.distance_km > 0 THEN e.duration_minutes / e.distance_km ELSE NULL END) AS best_pace_min_per_km,
        (SELECT w3.date FROM exercises e3 JOIN workouts w3 ON e3.workout_id = w3.id
         WHERE e3.name = e.name ORDER BY w3.date DESC LIMIT 1) AS last_performed
      FROM exercises e
      JOIN workouts w ON e.workout_id = w.id
      WHERE e.exercise_type = 'cardio'
      GROUP BY e.name
      ORDER BY last_performed DESC
    `).all() as { name: string; best_distance_km: number; best_pace_min_per_km: number; last_performed: string }[];

    const prs: ExercisePR[] = [
      ...strengthRows.map((r) => ({
        name: r.name,
        best_1rm: r.best_1rm ? Math.round(r.best_1rm) : undefined,
        best_weight_kg: r.best_weight_kg ?? r.max_weight_kg,
        best_reps: r.best_reps,
        last_performed: r.last_performed,
      })),
      ...cardioRows.map((r) => ({
        name: r.name,
        best_distance_km: r.best_distance_km,
        best_pace_min_per_km: r.best_pace_min_per_km ? Math.round(r.best_pace_min_per_km * 10) / 10 : undefined,
        last_performed: r.last_performed,
      })),
    ];

    return NextResponse.json(prs);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
