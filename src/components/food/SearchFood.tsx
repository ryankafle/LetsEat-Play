"use client";

import { useState, useRef } from "react";
import { Search, Loader2, Plus, ChevronDown } from "lucide-react";
import type { FoodSearchResult, MealType } from "@/lib/types";

interface SearchFoodProps {
  meal: MealType;
  date: string;
  onAdded: () => void;
}

function scaleTo(val: number | undefined, grams: number): number | undefined {
  if (val == null) return undefined;
  return Math.round((val * grams) / 100);
}

function formatSource(s: string) {
  return s === "usda" ? "USDA" : "Open Food Facts";
}

export default function SearchFood({ meal, date, onAdded }: SearchFoodProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<FoodSearchResult | null>(null);
  const [grams, setGrams] = useState(100);
  const [saving, setSaving] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  async function search(q: string) {
    if (q.trim().length < 2) { setResults([]); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/food/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setResults(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }

  function handleQueryChange(q: string) {
    setQuery(q);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(q), 400);
  }

  function pick(r: FoodSearchResult) {
    setSelected(r);
    setGrams(r.serving_size_g ?? 100);
    setResults([]);
    setQuery(r.name);
  }

  async function log() {
    if (!selected) return;
    setSaving(true);
    try {
      const g = grams;
      await fetch("/api/food/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          meal,
          food_name: selected.name,
          brand: selected.brand,
          quantity: g,
          unit: "g",
          calories: scaleTo(selected.calories_per_100g, g),
          protein_g: scaleTo(selected.protein_per_100g, g),
          carbs_g: scaleTo(selected.carbs_per_100g, g),
          fat_g: scaleTo(selected.fat_per_100g, g),
          fibre_g: scaleTo(selected.fibre_per_100g, g),
          sodium_mg: scaleTo(selected.sodium_per_100g, g),
          potassium_mg: scaleTo(selected.potassium_per_100g, g),
          calcium_mg: scaleTo(selected.calcium_per_100g, g),
          iron_mg: scaleTo(selected.iron_per_100g, g),
          vitamin_c_mg: scaleTo(selected.vitamin_c_per_100g, g),
          vitamin_d_ug: scaleTo(selected.vitamin_d_per_100g, g),
          vitamin_a_ug: scaleTo(selected.vitamin_a_per_100g, g),
          source: selected.source,
          source_id: selected.id,
          is_estimate: false,
        }),
      });
      setSelected(null);
      setQuery("");
      setGrams(100);
      onAdded();
    } finally {
      setSaving(false);
    }
  }

  const calPreview = selected && scaleTo(selected.calories_per_100g, grams);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B6560]" />
        <input
          className="input pl-9"
          placeholder="Search foods (e.g. chicken breast, oats…)"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          autoFocus
        />
        {loading && <Loader2 size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6560] animate-spin" />}
      </div>

      {/* Results dropdown */}
      {results.length > 0 && !selected && (
        <div className="border border-[#E8E4DD] rounded-[8px] divide-y divide-[#E8E4DD] overflow-hidden">
          {results.map((r) => (
            <button
              key={r.id}
              onClick={() => pick(r)}
              className="w-full text-left px-4 py-3 hover:bg-[#F7F5F1] transition-colors flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-[#1F1D1A] truncate">{r.name}</div>
                {r.brand && <div className="text-xs text-[#6B6560] truncate">{r.brand}</div>}
                <div className="text-xs text-[#6B6560] mt-0.5">{formatSource(r.source)}</div>
              </div>
              {r.calories_per_100g != null && (
                <div className="shrink-0 text-right">
                  <div className="text-sm font-medium text-[#1F1D1A]">{Math.round(r.calories_per_100g)}</div>
                  <div className="text-xs text-[#6B6560]">kcal/100g</div>
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Selected food & quantity */}
      {selected && (
        <div className="space-y-4">
          <div className="card p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-sm font-medium text-[#1F1D1A]">{selected.name}</div>
                {selected.brand && <div className="text-xs text-[#6B6560]">{selected.brand}</div>}
              </div>
              <button
                onClick={() => { setSelected(null); setQuery(""); }}
                className="text-xs text-[#6B6560] hover:text-[#1F1D1A]"
              >
                Change
              </button>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1">
                <label className="label block mb-1">Quantity (g)</label>
                <input
                  type="number"
                  className="input"
                  value={grams}
                  min={1}
                  onChange={(e) => setGrams(Math.max(1, Number(e.target.value)))}
                />
              </div>
              {selected.serving_size_g && (
                <button
                  onClick={() => setGrams(selected.serving_size_g!)}
                  className="btn-secondary mt-5 text-xs whitespace-nowrap"
                >
                  1 serving ({selected.serving_size_g}g)
                </button>
              )}
            </div>

            {/* Macro preview */}
            {selected.calories_per_100g != null && (
              <div className="grid grid-cols-4 gap-2 pt-1">
                {[
                  { label: "kcal", val: calPreview },
                  { label: "Protein", val: scaleTo(selected.protein_per_100g, grams) },
                  { label: "Carbs", val: scaleTo(selected.carbs_per_100g, grams) },
                  { label: "Fat", val: scaleTo(selected.fat_per_100g, grams) },
                ].map(({ label, val }) => (
                  <div key={label} className="text-center bg-[#F7F5F1] rounded-[6px] py-2">
                    <div className="text-sm font-semibold text-[#1F1D1A]">{val ?? "—"}</div>
                    <div className="text-xs text-[#6B6560]">{label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button onClick={log} disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            Add to {meal}
          </button>
        </div>
      )}
    </div>
  );
}
