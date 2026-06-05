"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ArrowRight, Flame, TrendingDown, Settings } from "lucide-react";
import ProgressRing from "@/components/ui/ProgressRing";
import MacroBar from "@/components/ui/MacroBar";
import type { DailyStats, Profile } from "@/lib/types";
import { todayISO } from "@/lib/utils";
import ProfileModal from "@/components/dashboard/ProfileModal";

export default function DashboardView() {
  const today = todayISO();
  const [stats, setStats] = useState<DailyStats | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, p] = await Promise.all([
        fetch(`/api/stats/daily?date=${today}`).then((r) => r.json()),
        fetch("/api/profile").then((r) => r.json()),
      ]);
      setStats(s);
      setProfile(p);
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => { load(); }, [load]);

  const dateLabel = format(new Date(), "EEEE, d MMMM");

  if (loading || !stats || !profile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-6 space-y-4">
        <div className="h-6 w-48 bg-[#E8E4DD] rounded animate-pulse" />
        {[...Array(3)].map((_, i) => <div key={i} className="card h-32 bg-[#F7F5F1] animate-pulse" />)}
      </div>
    );
  }

  const calorieTarget = profile.calorie_target;
  const caloriePct = calorieTarget > 0 ? Math.min(stats.calories / calorieTarget, 1) : 0;
  const netLabel = stats.net_calories > 0 ? `+${stats.net_calories}` : String(stats.net_calories);
  const remaining = Math.max(0, calorieTarget - stats.calories);

  return (
    <div className="max-w-xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-[#6B6560] uppercase tracking-wide font-medium">Today</div>
          <h1 className="text-xl font-semibold text-[#1F1D1A] mt-0.5">{dateLabel}</h1>
        </div>
        <button
          onClick={() => setProfileOpen(true)}
          className="p-2 rounded-[8px] text-[#6B6560] hover:bg-[#E8E4DD] transition-colors"
        >
          <Settings size={16} />
        </button>
      </div>

      {/* Calorie ring + summary */}
      <div className="card p-5">
        <div className="flex items-center gap-6">
          <ProgressRing
            value={stats.calories}
            max={calorieTarget}
            size={110}
            label={String(Math.round(stats.calories))}
            sublabel="kcal"
          />
          <div className="flex-1 space-y-4">
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-[#6B6560]">Target</span>
                <span className="font-medium text-[#1F1D1A]">{calorieTarget} kcal</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#6B6560]">Remaining</span>
                <span className="font-medium text-[#1F1D1A]">{remaining} kcal</span>
              </div>
              {stats.calories_burned > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-[#6B6560]">Burned</span>
                  <span className="font-medium text-accent">{stats.calories_burned} kcal</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Macro breakdown */}
      <div className="card p-4 space-y-4">
        <div className="section-title">Macros</div>
        <MacroBar label="Protein" value={stats.protein_g} target={profile.protein_target_g} />
        <MacroBar label="Carbohydrates" value={stats.carbs_g} target={profile.carbs_target_g} color="#9BAD8C" />
        <MacroBar label="Fat" value={stats.fat_g} target={profile.fat_target_g} color="#B8C4AD" />
        <MacroBar label="Fibre" value={stats.fibre_g} target={profile.fibre_target_g} color="#C8D4C0" />
      </div>

      {/* Net calories card */}
      <div className="card p-4">
        <div className="section-title mb-3">Net calories</div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-lg font-semibold text-[#1F1D1A]">{stats.calories}</div>
              <div className="text-xs text-[#6B6560]">eaten</div>
            </div>
            <span className="text-[#6B6560]">−</span>
            <div className="text-center">
              <div className="text-lg font-semibold text-[#1F1D1A]">{stats.calories_burned}</div>
              <div className="text-xs text-[#6B6560]">burned</div>
            </div>
            <span className="text-[#6B6560]">=</span>
            <div className="text-center">
              <div className={`text-lg font-semibold ${stats.net_calories > calorieTarget ? "text-red-500" : "text-[#1F1D1A]"}`}>
                {netLabel}
              </div>
              <div className="text-xs text-[#6B6560]">net kcal</div>
            </div>
          </div>
          <TrendingDown size={22} strokeWidth={1.5} className="text-[#6B6560]" />
        </div>
      </div>

      {/* Meal breakdown */}
      <div className="card p-4 space-y-3">
        <div className="section-title">Meals today</div>
        {(["breakfast", "lunch", "dinner", "snacks"] as const).map((meal) => {
          const cal = stats.meal_calories[meal];
          return (
            <div key={meal} className="flex items-center justify-between">
              <span className="text-sm capitalize text-[#6B6560]">{meal}</span>
              <span className="text-sm font-medium text-[#1F1D1A]">
                {cal > 0 ? `${Math.round(cal)} kcal` : <span className="text-[#C8C3BB]">—</span>}
              </span>
            </div>
          );
        })}
        <Link
          href="/food"
          className="flex items-center justify-between text-sm text-accent hover:text-accent-dark transition-colors pt-1"
        >
          <span>Open food log</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      <ProfileModal
        open={profileOpen}
        profile={profile}
        onClose={() => setProfileOpen(false)}
        onSaved={load}
      />
    </div>
  );
}
