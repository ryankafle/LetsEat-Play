"use client";

import { useState, useEffect, useCallback } from "react";
import DateNav from "@/components/ui/DateNav";
import FoodLogSection from "./FoodLogSection";
import type { FoodLog, Profile } from "@/lib/types";
import { todayISO, MEALS } from "@/lib/utils";
import MacroBar from "@/components/ui/MacroBar";

export default function FoodPage() {
  const [date, setDate] = useState(todayISO());
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const [logsRes, profileRes] = await Promise.all([
        fetch(`/api/food/logs?date=${date}`),
        fetch("/api/profile"),
      ]);
      setLogs(await logsRes.json());
      setProfile(await profileRes.json());
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const totals = {
    calories: logs.reduce((s, l) => s + (l.calories ?? 0), 0),
    protein: logs.reduce((s, l) => s + (l.protein_g ?? 0), 0),
    carbs: logs.reduce((s, l) => s + (l.carbs_g ?? 0), 0),
    fat: logs.reduce((s, l) => s + (l.fat_g ?? 0), 0),
    fibre: logs.reduce((s, l) => s + (l.fibre_g ?? 0), 0),
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-[#1F1D1A]">Food</h1>
        <DateNav date={date} onChange={setDate} />
      </div>

      {/* Daily totals summary */}
      {profile && (
        <div className="card p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-semibold text-[#1F1D1A]">{Math.round(totals.calories)}</div>
              <div className="text-xs text-[#6B6560]">of {profile.calorie_target} kcal target</div>
            </div>
            <div className="text-right">
              <div className="text-sm font-medium text-[#1F1D1A]">
                {Math.max(0, profile.calorie_target - Math.round(totals.calories))} kcal
              </div>
              <div className="text-xs text-[#6B6560]">remaining</div>
            </div>
          </div>
          <div className="space-y-3">
            <MacroBar label="Protein" value={totals.protein} target={profile.protein_target_g} />
            <MacroBar label="Carbs" value={totals.carbs} target={profile.carbs_target_g} color="#9BAD8C" />
            <MacroBar label="Fat" value={totals.fat} target={profile.fat_target_g} color="#B8C4AD" />
            <MacroBar label="Fibre" value={totals.fibre} target={profile.fibre_target_g} color="#C8D4C0" />
          </div>
        </div>
      )}

      {/* Meal sections */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-16 animate-pulse bg-[#F7F5F1]" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {MEALS.map((meal) => (
            <FoodLogSection
              key={meal}
              meal={meal}
              logs={logs.filter((l) => l.meal === meal)}
              date={date}
              onRefresh={fetchLogs}
            />
          ))}
        </div>
      )}

      {/* Micronutrient summary */}
      {logs.length > 0 && (
        <div className="card p-4 space-y-2">
          <div className="section-title mb-3">Micronutrients</div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            {[
              { label: "Sodium", val: Math.round(logs.reduce((s, l) => s + (l.sodium_mg ?? 0), 0)), unit: "mg" },
              { label: "Potassium", val: Math.round(logs.reduce((s, l) => s + (l.potassium_mg ?? 0), 0)), unit: "mg" },
              { label: "Calcium", val: Math.round(logs.reduce((s, l) => s + (l.calcium_mg ?? 0), 0)), unit: "mg" },
              { label: "Iron", val: Math.round(logs.reduce((s, l) => s + (l.iron_mg ?? 0), 0) * 10) / 10, unit: "mg" },
              { label: "Vitamin C", val: Math.round(logs.reduce((s, l) => s + (l.vitamin_c_mg ?? 0), 0)), unit: "mg" },
              { label: "Vitamin D", val: Math.round(logs.reduce((s, l) => s + (l.vitamin_d_ug ?? 0), 0) * 10) / 10, unit: "µg" },
            ].map(({ label, val, unit }) => (
              <div key={label} className="flex justify-between text-sm">
                <span className="text-[#6B6560]">{label}</span>
                <span className="font-medium text-[#1F1D1A]">{val} {unit}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
