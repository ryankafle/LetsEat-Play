import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { DailyStats } from "@/lib/types";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    if (!date) return NextResponse.json({ error: "date required" }, { status: 400 });

    const db = getDb();

    const foodRow = db.prepare(`
      SELECT
        COALESCE(SUM(calories), 0) AS calories,
        COALESCE(SUM(protein_g), 0) AS protein_g,
        COALESCE(SUM(carbs_g), 0) AS carbs_g,
        COALESCE(SUM(fat_g), 0) AS fat_g,
        COALESCE(SUM(fibre_g), 0) AS fibre_g,
        COALESCE(SUM(sodium_mg), 0) AS sodium_mg
      FROM food_logs WHERE date = ?
    `).get(date) as { calories: number; protein_g: number; carbs_g: number; fat_g: number; fibre_g: number; sodium_mg: number };

    const mealRows = db.prepare(`
      SELECT meal, COALESCE(SUM(calories), 0) AS cal FROM food_logs WHERE date = ? GROUP BY meal
    `).all(date) as { meal: string; cal: number }[];

    const mealCalories = { breakfast: 0, lunch: 0, dinner: 0, snacks: 0 };
    for (const r of mealRows) {
      (mealCalories as Record<string, number>)[r.meal] = r.cal;
    }

    const burnRow = db.prepare(`
      SELECT COALESCE(SUM(calories_burned), 0) AS burned FROM workouts WHERE date = ?
    `).get(date) as { burned: number };

    const stats: DailyStats = {
      date,
      calories: Math.round(foodRow.calories),
      protein_g: Math.round(foodRow.protein_g),
      carbs_g: Math.round(foodRow.carbs_g),
      fat_g: Math.round(foodRow.fat_g),
      fibre_g: Math.round(foodRow.fibre_g),
      sodium_mg: Math.round(foodRow.sodium_mg),
      calories_burned: Math.round(burnRow.burned),
      net_calories: Math.round(foodRow.calories - burnRow.burned),
      meal_calories: mealCalories,
    };

    return NextResponse.json(stats);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
