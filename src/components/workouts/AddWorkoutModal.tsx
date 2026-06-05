"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { Loader2, Plus, Trash2, Dumbbell, Timer } from "lucide-react";
import type { ParsedExercise, ExerciseType } from "@/lib/types";
import { estimateCaloriesBurned } from "@/lib/utils";

interface AddWorkoutModalProps {
  open: boolean;
  date: string;
  bodyweightKg: number;
  onClose: () => void;
  onAdded: () => void;
}

interface DraftExercise extends ParsedExercise {
  calories_burned?: number;
}

const TABS = [
  { key: "ai", label: "AI Text" },
  { key: "manual", label: "Manual" },
] as const;

type Tab = (typeof TABS)[number]["key"];

const EXAMPLE_PROMPTS = [
  "4 sets bench press 80kg 8 reps, 3 sets squat 100kg 5 reps",
  "ran 5k in 26 minutes",
  "30 min HIIT, 10 min rowing",
];

export default function AddWorkoutModal({ open, date, bodyweightKg, onClose, onAdded }: AddWorkoutModalProps) {
  const [tab, setTab] = useState<Tab>("ai");
  const [text, setText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [exercises, setExercises] = useState<DraftExercise[]>([]);
  const [workoutTitle, setWorkoutTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Manual entry state
  const [manualName, setManualName] = useState("");
  const [manualType, setManualType] = useState<ExerciseType>("strength");
  const [manualSets, setManualSets] = useState("");
  const [manualReps, setManualReps] = useState("");
  const [manualWeight, setManualWeight] = useState("");
  const [manualDistance, setManualDistance] = useState("");
  const [manualDuration, setManualDuration] = useState("");

  async function parseText() {
    if (!text.trim()) return;
    setParsing(true);
    setError("");
    try {
      const res = await fetch("/api/ai/parse-workout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Parse failed");
      }
      const parsed: ParsedExercise[] = await res.json();
      setExercises(parsed.map((ex) => ({
        ...ex,
        calories_burned: ex.duration_minutes
          ? estimateCaloriesBurned(ex.name, ex.duration_minutes, bodyweightKg, ex.distance_km ?? undefined)
          : 0,
      })));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setParsing(false);
    }
  }

  function addManualExercise() {
    if (!manualName.trim()) return;
    const ex: DraftExercise = {
      name: manualName,
      type: manualType,
      sets: manualSets ? Number(manualSets) : undefined,
      reps: manualReps ? Number(manualReps) : undefined,
      weight_kg: manualWeight ? Number(manualWeight) : undefined,
      distance_km: manualDistance ? Number(manualDistance) : undefined,
      duration_minutes: manualDuration ? Number(manualDuration) : undefined,
    };
    if (ex.duration_minutes) {
      ex.calories_burned = estimateCaloriesBurned(
        ex.name, ex.duration_minutes, bodyweightKg, ex.distance_km
      );
    }
    setExercises((prev) => [...prev, ex]);
    setManualName(""); setManualSets(""); setManualReps(""); setManualWeight("");
    setManualDistance(""); setManualDuration("");
  }

  function updateExercise(i: number, updates: Partial<DraftExercise>) {
    setExercises((prev) => prev.map((ex, idx) => idx === i ? { ...ex, ...updates } : ex));
  }

  function removeExercise(i: number) {
    setExercises((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function saveWorkout() {
    if (!exercises.length) return;
    setSaving(true);
    try {
      const totalCalories = exercises.reduce((s, ex) => s + (ex.calories_burned ?? 0), 0);
      const totalDuration = exercises.reduce((s, ex) => s + (ex.duration_minutes ?? 0), 0);
      await fetch("/api/workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          title: workoutTitle || undefined,
          calories_burned: totalCalories,
          duration_minutes: totalDuration || undefined,
          exercises: exercises.map((ex) => ({
            name: ex.name,
            exercise_type: ex.type,
            sets: ex.sets,
            reps: ex.reps,
            weight_kg: ex.weight_kg,
            distance_km: ex.distance_km,
            duration_minutes: ex.duration_minutes,
            calories_burned: ex.calories_burned,
          })),
        }),
      });
      setText(""); setExercises([]); setWorkoutTitle("");
      onAdded();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Log workout" wide>
      <div className="space-y-4">
        {/* Tabs */}
        <div className="flex gap-1 -mx-1 p-1 bg-[#F7F5F1] rounded-[8px]">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 py-1.5 text-xs font-medium rounded-[6px] transition-colors ${
                tab === key ? "bg-white text-[#1F1D1A] shadow-sm" : "text-[#6B6560] hover:text-[#1F1D1A]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* AI tab */}
        {tab === "ai" && exercises.length === 0 && (
          <div className="space-y-3">
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="e.g. 4 sets bench press 80kg 8 reps, ran 5k in 26 minutes"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="flex flex-wrap gap-1.5">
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
            <button
              onClick={parseText}
              disabled={!text.trim() || parsing}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {parsing ? <Loader2 size={14} className="animate-spin" /> : <Dumbbell size={14} />}
              {parsing ? "Parsing…" : "Parse with AI"}
            </button>
          </div>
        )}

        {/* Manual entry */}
        {tab === "manual" && (
          <div className="card p-4 space-y-3">
            <div>
              <label className="label block mb-1">Exercise name</label>
              <input className="input" value={manualName} onChange={(e) => setManualName(e.target.value)} placeholder="e.g. Bench Press" />
            </div>
            <div className="flex gap-2">
              {(["strength", "cardio"] as ExerciseType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setManualType(t)}
                  className={`flex-1 py-2 text-xs font-medium rounded-[6px] border transition-colors ${
                    manualType === t ? "border-accent bg-accent-muted text-accent-dark" : "border-[#E8E4DD] text-[#6B6560]"
                  }`}
                >
                  {t === "strength" ? "Strength" : "Cardio"}
                </button>
              ))}
            </div>
            {manualType === "strength" ? (
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Sets", val: manualSets, set: setManualSets },
                  { label: "Reps", val: manualReps, set: setManualReps },
                  { label: "Weight (kg)", val: manualWeight, set: setManualWeight },
                ].map(({ label, val, set }) => (
                  <div key={label}>
                    <label className="label block mb-1">{label}</label>
                    <input type="number" className="input" value={val} onChange={(e) => set(e.target.value)} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Distance (km)", val: manualDistance, set: setManualDistance },
                  { label: "Duration (min)", val: manualDuration, set: setManualDuration },
                ].map(({ label, val, set }) => (
                  <div key={label}>
                    <label className="label block mb-1">{label}</label>
                    <input type="number" className="input" value={val} onChange={(e) => set(e.target.value)} />
                  </div>
                ))}
              </div>
            )}
            <button onClick={addManualExercise} disabled={!manualName.trim()} className="btn-secondary w-full flex items-center justify-center gap-2">
              <Plus size={14} /> Add exercise
            </button>
          </div>
        )}

        {error && (
          <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-[8px] px-4 py-3">{error}</p>
        )}

        {/* Exercise list */}
        {exercises.length > 0 && (
          <div className="space-y-3">
            {tab === "ai" && (
              <div className="text-sm font-medium text-[#1F1D1A]">Review parsed exercises:</div>
            )}
            {exercises.map((ex, i) => (
              <div key={i} className="card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {ex.type === "strength" ? <Dumbbell size={14} className="text-accent" /> : <Timer size={14} className="text-accent" />}
                    <input
                      className="text-sm font-medium text-[#1F1D1A] bg-transparent border-b border-transparent hover:border-[#E8E4DD] focus:border-accent focus:outline-none"
                      value={ex.name}
                      onChange={(e) => updateExercise(i, { name: e.target.value })}
                    />
                  </div>
                  <button onClick={() => removeExercise(i)} className="p-1.5 rounded-[6px] text-[#6B6560] hover:text-red-500 hover:bg-red-50 transition-colors">
                    <Trash2 size={13} />
                  </button>
                </div>

                {ex.type === "strength" ? (
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: "Sets", key: "sets" as const },
                      { label: "Reps", key: "reps" as const },
                      { label: "Weight (kg)", key: "weight_kg" as const },
                    ].map(({ label, key }) => (
                      <div key={key}>
                        <label className="label block mb-1">{label}</label>
                        <input
                          type="number"
                          className="input"
                          value={ex[key] ?? ""}
                          onChange={(e) => updateExercise(i, { [key]: e.target.value ? Number(e.target.value) : undefined })}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: "Distance (km)", key: "distance_km" as const },
                      { label: "Duration (min)", key: "duration_minutes" as const },
                      { label: "Calories", key: "calories_burned" as const },
                    ].map(({ label, key }) => (
                      <div key={key}>
                        <label className="label block mb-1">{label}</label>
                        <input
                          type="number"
                          className="input"
                          value={ex[key] ?? ""}
                          onChange={(e) => updateExercise(i, { [key]: e.target.value ? Number(e.target.value) : undefined })}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {tab === "manual" && (
              <button onClick={() => setTab("manual")} className="btn-secondary w-full flex items-center justify-center gap-2">
                <Plus size={14} /> Add another exercise
              </button>
            )}

            <div>
              <label className="label block mb-1">Workout title (optional)</label>
              <input
                className="input"
                value={workoutTitle}
                onChange={(e) => setWorkoutTitle(e.target.value)}
                placeholder="e.g. Upper body, Leg day…"
              />
            </div>

            <div className="flex gap-3 pt-1">
              <button onClick={() => setExercises([])} className="btn-secondary flex-1">Clear</button>
              <button
                onClick={saveWorkout}
                disabled={saving}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                Save workout
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
