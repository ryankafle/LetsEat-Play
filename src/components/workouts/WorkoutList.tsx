"use client";

import { useState } from "react";
import { Trash2, ChevronDown, ChevronUp, Dumbbell, Timer, Flame } from "lucide-react";
import type { Workout } from "@/lib/types";
import { epley1RM } from "@/lib/utils";

interface WorkoutListProps {
  workouts: Workout[];
  onDelete: (id: number) => void;
  showDate?: boolean;
}

export default function WorkoutList({ workouts, onDelete, showDate }: WorkoutListProps) {
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});

  if (!workouts.length) {
    return (
      <div className="text-center py-12 text-[#6B6560]">
        <Dumbbell size={28} strokeWidth={1.5} className="mx-auto mb-3 opacity-40" />
        <p className="text-sm">No workouts logged yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {workouts.map((w) => {
        const open = expanded[w.id] ?? false;
        return (
          <div key={w.id} className="card overflow-hidden">
            <button
              onClick={() => setExpanded((p) => ({ ...p, [w.id]: !open }))}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#F7F5F1] transition-colors text-left"
            >
              <div>
                <div className="text-sm font-semibold text-[#1F1D1A]">
                  {w.title || "Workout"}
                </div>
                <div className="flex items-center gap-3 text-xs text-[#6B6560] mt-0.5">
                  {showDate && <span>{w.date}</span>}
                  <span>{w.exercises.length} exercise{w.exercises.length !== 1 ? "s" : ""}</span>
                  {w.duration_minutes ? <span>{w.duration_minutes} min</span> : null}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {w.calories_burned > 0 && (
                  <div className="flex items-center gap-1 text-sm font-medium text-[#1F1D1A]">
                    <Flame size={13} className="text-accent" />
                    {Math.round(w.calories_burned)}
                  </div>
                )}
                {open ? <ChevronUp size={14} className="text-[#6B6560]" /> : <ChevronDown size={14} className="text-[#6B6560]" />}
              </div>
            </button>

            {open && (
              <div className="border-t border-[#E8E4DD] px-4 py-3 space-y-2">
                {w.exercises.map((ex) => (
                  <div key={ex.id} className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 min-w-0">
                      {ex.exercise_type === "strength"
                        ? <Dumbbell size={12} className="text-[#6B6560] shrink-0" />
                        : <Timer size={12} className="text-[#6B6560] shrink-0" />
                      }
                      <span className="text-sm text-[#1F1D1A] truncate">{ex.name}</span>
                    </div>
                    <div className="text-xs text-[#6B6560] shrink-0">
                      {ex.exercise_type === "strength" ? (
                        <>
                          {ex.sets && ex.reps && ex.weight_kg
                            ? `${ex.sets}×${ex.reps} @ ${ex.weight_kg}kg`
                            : ex.sets && ex.reps
                            ? `${ex.sets}×${ex.reps}`
                            : null
                          }
                          {ex.weight_kg && ex.reps && (
                            <span className="ml-2 text-accent">{epley1RM(ex.weight_kg, ex.reps)}kg 1RM~</span>
                          )}
                        </>
                      ) : (
                        <>
                          {ex.distance_km && `${ex.distance_km}km`}
                          {ex.duration_minutes && ` ${ex.duration_minutes}min`}
                          {ex.distance_km && ex.duration_minutes && (
                            <span className="ml-2 text-accent">
                              {Math.round(ex.duration_minutes / ex.distance_km * 10) / 10}min/km
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}

                {w.notes && (
                  <p className="text-xs text-[#6B6560] pt-1 border-t border-[#F7F5F1]">{w.notes}</p>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    onClick={() => onDelete(w.id)}
                    className="flex items-center gap-1.5 text-xs text-[#6B6560] hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={12} /> Delete workout
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
