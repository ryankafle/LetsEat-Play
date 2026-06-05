import { NextResponse } from "next/server";
import type { FoodSearchResult } from "@/lib/types";

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await params;
    const url = `https://world.openfoodfacts.org/api/v2/product/${code}.json`;
    const res = await fetch(url);
    if (!res.ok) return NextResponse.json({ error: "not found" }, { status: 404 });
    const data = await res.json();
    if (data.status !== 1) return NextResponse.json({ error: "product not found" }, { status: 404 });
    const p = data.product;
    const n = p.nutriments ?? {};
    const result: FoodSearchResult = {
      id: `off-${code}`,
      name: p.product_name || p.product_name_en || "Unknown product",
      brand: p.brands || undefined,
      source: "openfoodfacts",
      serving_size_g: p.serving_quantity ?? undefined,
      serving_size_label: p.serving_size ?? undefined,
      calories_per_100g: n["energy-kcal_100g"],
      protein_per_100g: n["proteins_100g"],
      carbs_per_100g: n["carbohydrates_100g"],
      fat_per_100g: n["fat_100g"],
      fibre_per_100g: n["fiber_100g"],
      sodium_per_100g: n["sodium_100g"] != null ? n["sodium_100g"] * 1000 : undefined,
      potassium_per_100g: n["potassium_100g"],
      calcium_per_100g: n["calcium_100g"],
      iron_per_100g: n["iron_100g"],
      vitamin_c_per_100g: n["vitamin-c_100g"],
      vitamin_d_per_100g: n["vitamin-d_100g"],
      vitamin_a_per_100g: n["vitamin-a_100g"],
    };
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
