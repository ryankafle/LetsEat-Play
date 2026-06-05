import { format, parseISO } from "date-fns";
import type { FoodLog, Exercise } from "./types";

export function todayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function formatDate(iso: string): string {
  return format(parseISO(iso), "EEEE, d MMMM yyyy");
}

export function formatShortDate(iso: string): string {
  return format(parseISO(iso), "d MMM");
}

/** Scale nutrition for a given quantity (g) vs the reference 100 g. */
export function scale(valuePer100g: number | undefined, grams: number): number | undefined {
  if (valuePer100g == null) return undefined;
  return (valuePer100g * grams) / 100;
}

/** Epley 1RM estimate from weight × (1 + reps / 30). */
export function epley1RM(weightKg: number, reps: number): number {
  return Math.round(weightKg * (1 + reps / 30));
}

/**
 * Estimate calories burned for an exercise using MET values.
 * calories = MET × bodyweight_kg × duration_hours
 */
export function estimateCaloriesBurned(
  exerciseName: string,
  durationMinutes: number,
  bodyweightKg: number,
  distanceKm?: number
): number {
  const name = exerciseName.toLowerCase();
  let met = 4; // default moderate activity

  if (/run|jog/.test(name)) {
    if (distanceKm && durationMinutes > 0) {
      const kmPerHour = (distanceKm / durationMinutes) * 60;
      met = kmPerHour < 8 ? 8 : kmPerHour < 10 ? 10 : kmPerHour < 13 ? 11.5 : 14;
    } else {
      met = 9.8;
    }
  } else if (/walk/.test(name)) {
    met = 3.5;
  } else if (/cycl|bike|biking/.test(name)) {
    met = 8;
  } else if (/swim/.test(name)) {
    met = 7;
  } else if (/row/.test(name)) {
    met = 7;
  } else if (/squat|deadlift|bench|press|pull|push|curl|lunge|dip/.test(name)) {
    met = 5;
  } else if (/hiit|circuit/.test(name)) {
    met = 8;
  } else if (/yoga|stretch/.test(name)) {
    met = 2.5;
  }

  return Math.round((met * bodyweightKg * durationMinutes) / 60);
}

export function sumNutrient(
  logs: FoodLog[],
  field: keyof Pick<FoodLog, "calories" | "protein_g" | "carbs_g" | "fat_g" | "fibre_g" | "sodium_mg">
): number {
  return logs.reduce((acc, l) => acc + (Number(l[field]) || 0), 0);
}

export function roundNum(n: number, decimals = 1): number {
  return Math.round(n * 10 ** decimals) / 10 ** decimals;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Convert image File/Blob to base64 data-URL string (browser only). */
export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/** Resize an image to max 1024 px on the longest side (browser only). */
export async function resizeImage(file: File, maxPx = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(maxPx / img.width, maxPx / img.height, 1);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.85).split(",")[1]);
    };
    img.onerror = reject;
    img.src = url;
  });
}

export const MEAL_LABELS: Record<string, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snacks: "Snacks",
};

export const MEALS = ["breakfast", "lunch", "dinner", "snacks"] as const;
