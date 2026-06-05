import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { FoodLog } from "@/lib/types";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    if (!date) return NextResponse.json({ error: "date required" }, { status: 400 });
    const db = getDb();
    const logs = db
      .prepare("SELECT * FROM food_logs WHERE date = ? ORDER BY created_at ASC")
      .all(date) as FoodLog[];
    // coerce is_estimate to boolean
    return NextResponse.json(logs.map((l) => ({ ...l, is_estimate: !!l.is_estimate })));
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO food_logs (date, meal, food_name, brand, quantity, unit,
        calories, protein_g, carbs_g, fat_g, fibre_g,
        sodium_mg, potassium_mg, calcium_mg, iron_mg,
        vitamin_c_mg, vitamin_d_ug, vitamin_a_ug,
        source, source_id, is_estimate, notes)
      VALUES (@date,@meal,@food_name,@brand,@quantity,@unit,
        @calories,@protein_g,@carbs_g,@fat_g,@fibre_g,
        @sodium_mg,@potassium_mg,@calcium_mg,@iron_mg,
        @vitamin_c_mg,@vitamin_d_ug,@vitamin_a_ug,
        @source,@source_id,@is_estimate,@notes)
    `);
    const result = stmt.run({
      date: body.date,
      meal: body.meal,
      food_name: body.food_name,
      brand: body.brand ?? null,
      quantity: body.quantity ?? 1,
      unit: body.unit ?? "serving",
      calories: body.calories ?? null,
      protein_g: body.protein_g ?? null,
      carbs_g: body.carbs_g ?? null,
      fat_g: body.fat_g ?? null,
      fibre_g: body.fibre_g ?? null,
      sodium_mg: body.sodium_mg ?? null,
      potassium_mg: body.potassium_mg ?? null,
      calcium_mg: body.calcium_mg ?? null,
      iron_mg: body.iron_mg ?? null,
      vitamin_c_mg: body.vitamin_c_mg ?? null,
      vitamin_d_ug: body.vitamin_d_ug ?? null,
      vitamin_a_ug: body.vitamin_a_ug ?? null,
      source: body.source ?? "manual",
      source_id: body.source_id ?? null,
      is_estimate: body.is_estimate ? 1 : 0,
      notes: body.notes ?? null,
    });
    const log = db.prepare("SELECT * FROM food_logs WHERE id = ?").get(result.lastInsertRowid) as FoodLog;
    return NextResponse.json({ ...log, is_estimate: !!log.is_estimate }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
