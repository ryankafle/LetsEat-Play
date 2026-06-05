"use client";

import { useState } from "react";
import { Loader2, Plus, Check, X, Search } from "lucide-react";
import type { ParsedFoodItem, FoodSearchResult, MealType } from "@/lib/types";

interface NLFoodProps {
  meal: MealType;
  date: string;
  onAdded: () => void;
}

interface ResolvedItem {
  parsed: ParsedFoodItem;
  match: FoodSearchResult | null;
  grams: number;
  overrideCalories?: number;
  overrideProtein?: number;
  overrideCarbs?: number;
  overrideFat?: number;
  confirmed: boolean;
}

function scaleTo(val: number | undefined, grams: number): number | undefined {
  if (val == null) return undefined;
  return Math.round((val * grams) / 100);
}

const EXAMPLE_PROMPTS = [
  "two eggs, slice of sourdough, flat white",
  "chicken breast 180g, brown rice 150g, broccoli",
  "protein shake with 2 scoops whey and 300ml milk",
];

export default function NaturalLanguageFood({ meal, date, onAdded }: NLFoodProps) {
  const [text, setText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [items, setItems] = useState<ResolvedItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function parse() {
    if (!text.trim()) return;
    setParsing(true);
    setError("");
    setItems([]);
    try {
      const res = await fetch("/api/ai/parse-food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Parse failed");
      }
      const parsed: ParsedFoodItem[] = await res.json();

      // Search for each item in parallel
      const resolved = await Promise.all(
        parsed.map(async (p): Promise<ResolvedItem> => {
          try {
            const sr = await fetch(`/api/food/search?q=${encodeURIComponent(p.search_query)}`);
            const results: FoodSearchResult[] = await sr.json();
            const match = results[0] ?? null;
            // Estimate grams from unit
            const grams = estimateGrams(p.quantity, p.unit, match?.serving_size_g);
            return { parsed: p, match, grams, confirmed: true };
          } catch {
            return { parsed: p, match: null, grams: 100, confirmed: true };
          }
        })
      );
      setItems(resolved);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setParsing(false);
    }
  }

  function estimateGrams(qty: number, unit: string, servingG?: number): number {
    if (servingG) return Math.round(servingG * qty);
    const u = unit.toLowerCase();
    if (u === "g" || u === "gram") return qty;
    if (u === "kg") return qty * 1000;
    if (u === "ml" || u === "cup" && qty <= 2) return qty * 240;
    if (u === "tbsp") return qty * 15;
    if (u === "tsp") return qty * 5;
    if (u === "slice") return qty * 30;
    if (u === "egg") return qty * 60;
    if (u === "cup") return qty * 240;
    return qty * 100;
  }

  function updateItem(i: number, updates: Partial<ResolvedItem>) {
    setItems((prev) => prev.map((item, idx) => idx === i ? { ...item, ...updates } : item));
  }

  async function logAll() {
    const confirmed = items.filter((i) => i.confirmed);
    if (!confirmed.length) return;
    setSaving(true);
    try {
      await Promise.all(
        confirmed.map((item) => {
          const { parsed, match, grams } = item;
          const cal = item.overrideCalories ?? scaleTo(match?.calories_per_100g, grams);
          return fetch("/api/food/logs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              date, meal,
              food_name: parsed.name,
              quantity: grams, unit: "g",
              calories: cal,
              protein_g: item.overrideProtein ?? scaleTo(match?.protein_per_100g, grams),
              carbs_g: item.overrideCarbs ?? scaleTo(match?.carbs_per_100g, grams),
              fat_g: item.overrideFat ?? scaleTo(match?.fat_per_100g, grams),
              fibre_g: scaleTo(match?.fibre_per_100g, grams),
              sodium_mg: scaleTo(match?.sodium_per_100g, grams),
              source: match ? match.source : "ai-text",
              source_id: match?.id,
              is_estimate: !match,
              notes: `Parsed from: "${text}"`,
            }),
          });
        })
      );
      setText("");
      setItems([]);
      onAdded();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <textarea
          className="input resize-none"
          rows={3}
          placeholder="e.g. two eggs, a slice of sourdough, and a flat white"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="flex flex-wrap gap-1.5 mt-2">
          {EXAMPLE_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => setText(p)}
              className="text-xs px-2 py-1 rounded-full border border-[#E8E4DD] text-[#6B6560] hover:border-accent hover:text-accent transition-colors"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 && (
        <button
          onClick={parse}
          disabled={!text.trim() || parsing}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {parsing ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
          {parsing ? "Parsing…" : "Parse with AI"}
        </button>
      )}

      {error && (
        <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-[8px] px-4 py-3">{error}</p>
      )}

      {items.length > 0 && (
        <div className="space-y-3">
          <div className="text-sm font-medium text-[#1F1D1A]">
            AI found {items.length} item{items.length !== 1 ? "s" : ""}. Review and confirm:
          </div>
          {items.map((item, i) => {
            const { parsed, match, grams } = item;
            const cal = item.overrideCalories ?? scaleTo(match?.calories_per_100g, grams);
            return (
              <div
                key={i}
                className={`card p-4 space-y-3 transition-opacity ${!item.confirmed ? "opacity-40" : ""}`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm font-medium text-[#1F1D1A] capitalize">{parsed.name}</div>
                    {match ? (
                      <div className="text-xs text-accent mt-0.5">Matched: {match.name}</div>
                    ) : (
                      <div className="text-xs text-[#6B6560] mt-0.5">No database match — AI estimate</div>
                    )}
                  </div>
                  <button
                    onClick={() => updateItem(i, { confirmed: !item.confirmed })}
                    className={`p-1.5 rounded-full transition-colors ${item.confirmed ? "bg-accent text-white" : "bg-[#E8E4DD] text-[#6B6560]"}`}
                  >
                    {item.confirmed ? <Check size={12} /> : <X size={12} />}
                  </button>
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="label block mb-1">Amount (g)</label>
                    <input
                      type="number"
                      className="input"
                      value={grams}
                      min={1}
                      onChange={(e) => updateItem(i, { grams: Math.max(1, Number(e.target.value)) })}
                    />
                  </div>
                  <div className="flex-1">
                    <label className="label block mb-1">kcal</label>
                    <input
                      type="number"
                      className="input"
                      value={cal ?? ""}
                      placeholder="—"
                      onChange={(e) => updateItem(i, { overrideCalories: e.target.value ? Number(e.target.value) : undefined })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: "Protein", key: "overrideProtein" as const, auto: scaleTo(match?.protein_per_100g, grams) },
                    { label: "Carbs", key: "overrideCarbs" as const, auto: scaleTo(match?.carbs_per_100g, grams) },
                    { label: "Fat", key: "overrideFat" as const, auto: scaleTo(match?.fat_per_100g, grams) },
                  ].map(({ label, key, auto }) => (
                    <div key={label}>
                      <label className="label block mb-1">{label} (g)</label>
                      <input
                        type="number"
                        className="input"
                        value={(item[key] ?? auto) ?? ""}
                        placeholder="—"
                        onChange={(e) => updateItem(i, { [key]: e.target.value ? Number(e.target.value) : undefined })}
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          <div className="flex gap-3 pt-1">
            <button
              onClick={() => { setItems([]); }}
              className="btn-secondary flex-1"
            >
              Start over
            </button>
            <button
              onClick={logAll}
              disabled={saving || !items.some((i) => i.confirmed)}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Log {items.filter((i) => i.confirmed).length} item{items.filter((i) => i.confirmed).length !== 1 ? "s" : ""}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
