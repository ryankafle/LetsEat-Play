import { NextResponse } from "next/server";
import type { FoodSearchResult } from "@/lib/types";

const USDA_BASE = "https://api.nal.usda.gov/fdc/v1";
const OFF_BASE = "https://world.openfoodfacts.org";

// Key USDA nutrient IDs
const NID = {
  energy: 1008,
  protein: 1003,
  carbs: 1005,
  fat: 1004,
  fibre: 1079,
  sodium: 1093,
  potassium: 1092,
  calcium: 1087,
  iron: 1089,
  vitC: 1162,
  vitD: 1114,
  vitA: 1106,
} as const;

function getNutrient(nutrients: { nutrientId: number; value: number }[], id: number): number | undefined {
  return nutrients.find((n) => n.nutrientId === id)?.value;
}

async function searchUSDA(query: string, apiKey: string): Promise<FoodSearchResult[]> {
  try {
    const url = `${USDA_BASE}/foods/search?query=${encodeURIComponent(query)}&pageSize=8&api_key=${apiKey}`;
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.foods ?? []).map((f: {
      fdcId: number;
      description: string;
      brandOwner?: string;
      servingSize?: number;
      servingSizeUnit?: string;
      householdServingFullText?: string;
      foodNutrients: { nutrientId: number; value: number }[];
    }) => ({
      id: `usda-${f.fdcId}`,
      name: f.description,
      brand: f.brandOwner || undefined,
      source: "usda" as const,
      serving_size_g: f.servingSize ?? undefined,
      serving_size_label: f.householdServingFullText ?? undefined,
      calories_per_100g: getNutrient(f.foodNutrients, NID.energy),
      protein_per_100g: getNutrient(f.foodNutrients, NID.protein),
      carbs_per_100g: getNutrient(f.foodNutrients, NID.carbs),
      fat_per_100g: getNutrient(f.foodNutrients, NID.fat),
      fibre_per_100g: getNutrient(f.foodNutrients, NID.fibre),
      sodium_per_100g: getNutrient(f.foodNutrients, NID.sodium),
      potassium_per_100g: getNutrient(f.foodNutrients, NID.potassium),
      calcium_per_100g: getNutrient(f.foodNutrients, NID.calcium),
      iron_per_100g: getNutrient(f.foodNutrients, NID.iron),
      vitamin_c_per_100g: getNutrient(f.foodNutrients, NID.vitC),
      vitamin_d_per_100g: getNutrient(f.foodNutrients, NID.vitD),
      vitamin_a_per_100g: getNutrient(f.foodNutrients, NID.vitA),
    }));
  } catch {
    return [];
  }
}

async function searchOFF(query: string): Promise<FoodSearchResult[]> {
  try {
    const fields = "code,product_name,brands,nutriments,serving_size,serving_quantity";
    const url = `${OFF_BASE}/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=8&fields=${fields}`;
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const data = await res.json();
    return ((data.products ?? []) as {
      code: string;
      product_name?: string;
      brands?: string;
      serving_size?: string;
      serving_quantity?: number;
      nutriments?: Record<string, number>;
    }[])
      .filter((p) => p.product_name)
      .map((p) => {
        const n = p.nutriments ?? {};
        return {
          id: `off-${p.code}`,
          name: p.product_name!,
          brand: p.brands || undefined,
          source: "openfoodfacts" as const,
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
      });
  } catch {
    return [];
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q");
  if (!query) return NextResponse.json({ error: "q required" }, { status: 400 });

  const usdaKey = process.env.USDA_API_KEY;
  const [usdaResults, offResults] = await Promise.all([
    usdaKey ? searchUSDA(query, usdaKey) : Promise.resolve([]),
    searchOFF(query),
  ]);

  // Interleave results: one USDA, one OFF, alternating
  const merged: FoodSearchResult[] = [];
  const maxLen = Math.max(usdaResults.length, offResults.length);
  for (let i = 0; i < maxLen; i++) {
    if (usdaResults[i]) merged.push(usdaResults[i]);
    if (offResults[i]) merged.push(offResults[i]);
  }

  return NextResponse.json(merged);
}
