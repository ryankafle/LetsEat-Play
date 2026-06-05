"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, History } from "lucide-react";
import DateNav from "@/components/ui/DateNav";
import WorkoutList from "./WorkoutList";
import ProgressView from "./ProgressView";
import AddWorkoutModal from "./AddWorkoutModal";
import type { Workout, Profile } from "@/lib/types";
import { todayISO } from "@/lib/utils";

type ViewTab = "today" | "history" | "progress";

export default function WorkoutsPage() {
  const [date, setDate] = useState(todayISO());
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [history, setHistory] = useState<Workout[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [viewTab, setViewTab] = useState<ViewTab>("today");

  const fetchToday = useCallback(async () => {
    setLoading(true);
    try {
      const [wRes, pRes] = await Promise.all([
        fetch(`/api/workouts?date=${date}`),
        fetch("/api/profile"),
      ]);
      setWorkouts(await wRes.json());
      setProfile(await pRes.json());
    } finally {
      setLoading(false);
    }
  }, [date]);

  const fetchHistory = useCallback(async () => {
    const res = await fetch("/api/workouts");
    setHistory(await res.json());
  }, []);

  useEffect(() => { fetchToday(); }, [fetchToday]);
  useEffect(() => { if (viewTab === "history") fetchHistory(); }, [viewTab, fetchHistory]);

  async function deleteWorkout(id: number) {
    await fetch(`/api/workouts/${id}`, { method: "DELETE" });
    fetchToday();
    if (viewTab === "history") fetchHistory();
  }

  const VIEW_TABS: { key: ViewTab; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "history", label: "History" },
    { key: "progress", label: "Progress" },
  ];

  return (
    <div className="max-w-xl mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-[#1F1D1A]">Workouts</h1>
        <button
          onClick={() => setAddOpen(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={14} /> Log workout
        </button>
      </div>

      {/* View tabs */}
      <div className="flex gap-1 p-1 bg-[#F7F5F1] rounded-[8px]">
        {VIEW_TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setViewTab(key)}
            className={`flex-1 py-1.5 text-xs font-medium rounded-[6px] transition-colors ${
              viewTab === key ? "bg-white text-[#1F1D1A] shadow-sm" : "text-[#6B6560] hover:text-[#1F1D1A]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {viewTab === "today" && (
        <>
          <DateNav date={date} onChange={setDate} />
          {loading ? (
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="card h-16 animate-pulse bg-[#F7F5F1]" />
              ))}
            </div>
          ) : (
            <WorkoutList workouts={workouts} onDelete={deleteWorkout} />
          )}
        </>
      )}

      {viewTab === "history" && (
        <WorkoutList workouts={history} onDelete={deleteWorkout} showDate />
      )}

      {viewTab === "progress" && <ProgressView />}

      {profile && (
        <AddWorkoutModal
          open={addOpen}
          date={date}
          bodyweightKg={profile.bodyweight_kg}
          onClose={() => setAddOpen(false)}
          onAdded={fetchToday}
        />
      )}
    </div>
  );
}
