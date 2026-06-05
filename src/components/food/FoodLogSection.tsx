"use client";

import { useState } from "react";
import { Plus, Trash2, Pencil, ChevronDown, ChevronUp, AlertCircle } from "lucide-react";
import type { FoodLog, MealType } from "@/lib/types";
import { MEAL_LABELS } from "@/lib/utils";
import AddFoodModal from "./AddFoodModal";
import Modal from "@/components/ui/Modal";

interface FoodLogSectionProps {
  meal: MealType;
  logs: FoodLog[];
  date: string;
  onRefresh: () => void;
}

export default function FoodLogSection({ meal, logs, date, onRefresh }: FoodLogSectionProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [editItem, setEditItem] = useState<FoodLog | null>(null);
  const [expanded, setExpanded] = useState(true);

  const total = logs.reduce((s, l) => s + (l.calories || 0), 0);

  async function deleteLog(id: number) {
    await fetch(`/api/food/logs/${id}`, { method: "DELETE" });
    onRefresh();
  }

  async function saveEdit() {
    if (!editItem) return;
    await fetch(`/api/food/logs/${editItem.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        food_name: editItem.food_name,
        quantity: editItem.quantity,
        unit: editItem.unit,
        calories: editItem.calories,
        protein_g: editItem.protein_g,
        carbs_g: editItem.carbs_g,
        fat_g: editItem.fat_g,
        fibre_g: editItem.fibre_g,
        notes: editItem.notes,
      }),
    });
    setEditItem(null);
    onRefresh();
  }

  return (
    <>
      <div className="card overflow-hidden">
        {/* Meal header */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#F7F5F1] transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-[#1F1D1A]">{MEAL_LABELS[meal]}</span>
            {logs.length > 0 && (
              <span className="text-xs text-[#6B6560]">{logs.length} item{logs.length !== 1 ? "s" : ""}</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {total > 0 && <span className="text-sm font-medium text-[#1F1D1A]">{Math.round(total)} kcal</span>}
            {expanded ? <ChevronUp size={14} className="text-[#6B6560]" /> : <ChevronDown size={14} className="text-[#6B6560]" />}
          </div>
        </button>

        {expanded && (
          <div className="border-t border-[#E8E4DD]">
            {/* Food items */}
            {logs.map((log) => (
              <div key={log.id} className="flex items-center gap-3 px-4 py-3 border-b border-[#F7F5F1] last:border-0">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm text-[#1F1D1A]">{log.food_name}</span>
                    {log.is_estimate && (
                      <span title="AI estimate">
                        <AlertCircle size={11} className="text-accent shrink-0" />
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#6B6560] mt-0.5">
                    {log.quantity}{log.unit}
                    {log.brand && ` · ${log.brand}`}
                    <span className="ml-2 text-[#9BAD8C]">
                      P {Math.round(log.protein_g ?? 0)}g · C {Math.round(log.carbs_g ?? 0)}g · F {Math.round(log.fat_g ?? 0)}g
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-medium text-[#1F1D1A]">{Math.round(log.calories ?? 0)}</span>
                  <span className="text-xs text-[#6B6560]">kcal</span>
                  <button
                    onClick={() => setEditItem({ ...log })}
                    className="p-1.5 rounded-[6px] text-[#6B6560] hover:bg-[#F7F5F1] transition-colors"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => deleteLog(log.id)}
                    className="p-1.5 rounded-[6px] text-[#6B6560] hover:bg-red-50 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}

            {/* Add button */}
            <button
              onClick={() => setAddOpen(true)}
              className="w-full flex items-center gap-2 px-4 py-3 text-sm text-accent hover:bg-accent-muted transition-colors"
            >
              <Plus size={14} />
              Add to {MEAL_LABELS[meal].toLowerCase()}
            </button>
          </div>
        )}
      </div>

      <AddFoodModal
        open={addOpen}
        meal={meal}
        date={date}
        onClose={() => setAddOpen(false)}
        onAdded={onRefresh}
      />

      {/* Edit modal */}
      {editItem && (
        <Modal open={!!editItem} onClose={() => setEditItem(null)} title="Edit food entry">
          <div className="space-y-4">
            <div>
              <label className="label block mb-1">Food name</label>
              <input
                className="input"
                value={editItem.food_name}
                onChange={(e) => setEditItem({ ...editItem, food_name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label block mb-1">Quantity</label>
                <input
                  type="number"
                  className="input"
                  value={editItem.quantity}
                  onChange={(e) => setEditItem({ ...editItem, quantity: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className="label block mb-1">Unit</label>
                <input
                  className="input"
                  value={editItem.unit}
                  onChange={(e) => setEditItem({ ...editItem, unit: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(["calories", "protein_g", "carbs_g", "fat_g", "fibre_g"] as const).map((f) => (
                <div key={f}>
                  <label className="label block mb-1">
                    {f === "calories" ? "kcal" : f.replace("_g", "").replace("_", " ") + " (g)"}
                  </label>
                  <input
                    type="number"
                    className="input"
                    value={editItem[f] ?? ""}
                    onChange={(e) => setEditItem({ ...editItem, [f]: e.target.value ? Number(e.target.value) : undefined })}
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-3 pt-1">
              <button onClick={() => setEditItem(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={saveEdit} className="btn-primary flex-1">Save</button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
