"use client";

import { useState, useRef } from "react";
import { Camera, Upload, Loader2, Plus, AlertCircle } from "lucide-react";
import type { MealType } from "@/lib/types";
import { resizeImage } from "@/lib/utils";

interface PhotoFoodProps {
  meal: MealType;
  date: string;
  onAdded: () => void;
}

interface PhotoFoodItem {
  name: string;
  quantity: number;
  unit: string;
  estimated_calories: number;
  estimated_protein_g: number;
  estimated_carbs_g: number;
  estimated_fat_g: number;
  estimated_fibre_g: number;
  // editable copies
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export default function PhotoFood({ meal, date, onAdded }: PhotoFoodProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState("");
  const [mediaType, setMediaType] = useState("image/jpeg");
  const [analyzing, setAnalyzing] = useState(false);
  const [items, setItems] = useState<PhotoFoodItem[]>([]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError("");
    setItems([]);
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    const base64 = await resizeImage(file, 1024);
    setImageBase64(base64);
    setMediaType(file.type || "image/jpeg");
  }

  async function analyze() {
    if (!imageBase64) return;
    setAnalyzing(true);
    setError("");
    try {
      const res = await fetch("/api/ai/parse-photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mediaType }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Analysis failed");
      }
      const data = await res.json();
      setNotes(data.notes ?? "");
      setItems(
        (data.foods ?? []).map((f: PhotoFoodItem) => ({
          ...f,
          calories: f.estimated_calories,
          protein_g: f.estimated_protein_g,
          carbs_g: f.estimated_carbs_g,
          fat_g: f.estimated_fat_g,
        }))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setAnalyzing(false);
    }
  }

  function updateItem(i: number, updates: Partial<PhotoFoodItem>) {
    setItems((prev) => prev.map((item, idx) => (idx === i ? { ...item, ...updates } : item)));
  }

  async function logAll() {
    if (!items.length) return;
    setSaving(true);
    try {
      await Promise.all(
        items.map((item) =>
          fetch("/api/food/logs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              date, meal,
              food_name: item.name,
              quantity: item.quantity,
              unit: item.unit,
              calories: item.calories,
              protein_g: item.protein_g,
              carbs_g: item.carbs_g,
              fat_g: item.fat_g,
              fibre_g: item.estimated_fibre_g,
              source: "ai-photo",
              is_estimate: true,
              notes: notes ? `Photo: ${notes}` : "Logged from photo",
            }),
          })
        )
      );
      setItems([]);
      setPreview(null);
      setImageBase64("");
      onAdded();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Upload area */}
      {!items.length && (
        <>
          <div
            className="border-2 border-dashed border-[#E8E4DD] rounded-[10px] overflow-hidden cursor-pointer hover:border-accent transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="meal" className="w-full max-h-64 object-cover" />
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-[#6B6560]">
                <Camera size={28} strokeWidth={1.5} />
                <div className="text-sm text-center">
                  <div className="font-medium text-[#1F1D1A]">Take or upload a photo</div>
                  <div className="text-xs mt-1">AI will identify foods and estimate portions</div>
                </div>
              </div>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />

          {preview && !items.length && (
            <button
              onClick={analyze}
              disabled={analyzing}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              {analyzing ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
              {analyzing ? "Analysing photo…" : "Analyse with AI"}
            </button>
          )}
        </>
      )}

      {error && (
        <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-[8px] px-4 py-3">{error}</p>
      )}

      {items.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-start gap-2 bg-accent-muted border border-accent/20 rounded-[8px] px-4 py-3">
            <AlertCircle size={14} className="text-accent shrink-0 mt-0.5" />
            <p className="text-xs text-accent-dark">
              These are AI estimates from the photo. Review and edit before logging.
              {notes && ` — ${notes}`}
            </p>
          </div>

          {items.map((item, i) => (
            <div key={i} className="card p-4 space-y-3">
              <div className="text-sm font-medium text-[#1F1D1A] capitalize">{item.name}</div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "kcal", field: "calories" as const },
                  { label: "Protein (g)", field: "protein_g" as const },
                  { label: "Carbs (g)", field: "carbs_g" as const },
                  { label: "Fat (g)", field: "fat_g" as const },
                ].map(({ label, field }) => (
                  <div key={field}>
                    <label className="label block mb-1">{label}</label>
                    <input
                      type="number"
                      className="input"
                      value={item[field]}
                      min={0}
                      onChange={(e) => updateItem(i, { [field]: Number(e.target.value) })}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="flex gap-3 pt-1">
            <button onClick={() => { setItems([]); setPreview(null); setImageBase64(""); }} className="btn-secondary flex-1">
              Retake
            </button>
            <button
              onClick={logAll}
              disabled={saving}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Log {items.length} item{items.length !== 1 ? "s" : ""}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
