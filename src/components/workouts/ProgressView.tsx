"use client";

import { useEffect, useState } from "react";
import type { ExercisePR } from "@/lib/types";
import { Dumbbell, Timer, TrendingUp } from "lucide-react";

export default function ProgressView() {
  const [prs, setPrs] = useState<ExercisePR[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/exercise-prs")
      .then((r) => r.json())
      .then((d) => setPrs(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, []);

  const strength = prs.filter((p) => p.best_1rm !== undefined || p.best_weight_kg !== undefined);
  const cardio = prs.filter((p) => p.best_distance_km !== undefined || p.best_pace_min_per_km !== undefined);

  if (loading) {
    return <div className="card animate-pulse h-24 bg-[#F7F5F1]" />;
  }

  if (!prs.length) {
    return (
      <div className="card p-6 text-center text-[#6B6560]">
        <TrendingUp size={24} strokeWidth={1.5} className="mx-auto mb-2 opacity-40" />
        <p className="text-sm">Log workouts to see your personal bests.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {strength.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E8E4DD] flex items-center gap-2">
            <Dumbbell size={14} className="text-accent" />
            <span className="section-title">Strength PRs</span>
          </div>
          <div className="divide-y divide-[#F7F5F1]">
            {strength.map((pr) => (
              <div key={pr.name} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-[#1F1D1A]">{pr.name}</span>
                <div className="text-right">
                  {pr.best_1rm && (
                    <div className="text-sm font-semibold text-[#1F1D1A]">{pr.best_1rm} kg</div>
                  )}
                  <div className="text-xs text-[#6B6560]">
                    {pr.best_weight_kg && `${pr.best_weight_kg}kg`}
                    {pr.best_reps && ` × ${pr.best_reps} reps`}
                    {pr.best_1rm && " (est. 1RM)"}
                  </div>
                  <div className="text-xs text-[#6B6560]">{pr.last_performed}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {cardio.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E8E4DD] flex items-center gap-2">
            <Timer size={14} className="text-accent" />
            <span className="section-title">Cardio PRs</span>
          </div>
          <div className="divide-y divide-[#F7F5F1]">
            {cardio.map((pr) => (
              <div key={pr.name} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-[#1F1D1A]">{pr.name}</span>
                <div className="text-right">
                  {pr.best_distance_km && (
                    <div className="text-sm font-semibold text-[#1F1D1A]">{pr.best_distance_km} km</div>
                  )}
                  {pr.best_pace_min_per_km && (
                    <div className="text-xs text-[#6B6560]">{pr.best_pace_min_per_km} min/km best pace</div>
                  )}
                  <div className="text-xs text-[#6B6560]">{pr.last_performed}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
