export interface Profile {
  id: number;
  bodyweight_kg: number;
  calorie_target: number;
  protein_target_g: number;
  carbs_target_g: number;
  fat_target_g: number;
  fibre_target_g: number;
  updated_at: string;
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snacks";

export interface FoodLog {
  id: number;
  date: string;
  meal: MealType;
  food_name: string;
  brand?: string;
  quantity: number;
  unit: string;
  calories?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  fibre_g?: number;
  sodium_mg?: number;
  potassium_mg?: number;
  calcium_mg?: number;
  iron_mg?: number;
  vitamin_c_mg?: number;
  vitamin_d_ug?: number;
  vitamin_a_ug?: number;
  source: "usda" | "openfoodfacts" | "ai-text" | "ai-photo" | "manual";
  source_id?: string;
  is_estimate: boolean;
  notes?: string;
  created_at: string;
}

export type ExerciseType = "strength" | "cardio";

export interface Exercise {
  id: number;
  workout_id: number;
  name: string;
  exercise_type: ExerciseType;
  sets?: number;
  reps?: number;
  weight_kg?: number;
  distance_km?: number;
  duration_minutes?: number;
  calories_burned?: number;
  created_at: string;
}

export interface Workout {
  id: number;
  date: string;
  title?: string;
  notes?: string;
  calories_burned: number;
  duration_minutes?: number;
  exercises: Exercise[];
  created_at: string;
}

export interface FoodSearchResult {
  id: string;
  name: string;
  brand?: string;
  source: "usda" | "openfoodfacts";
  serving_size_g?: number;
  serving_size_label?: string;
  // all per 100 g
  calories_per_100g?: number;
  protein_per_100g?: number;
  carbs_per_100g?: number;
  fat_per_100g?: number;
  fibre_per_100g?: number;
  sodium_per_100g?: number;
  potassium_per_100g?: number;
  calcium_per_100g?: number;
  iron_per_100g?: number;
  vitamin_c_per_100g?: number;
  vitamin_d_per_100g?: number;
  vitamin_a_per_100g?: number;
}

export interface ParsedFoodItem {
  name: string;
  quantity: number;
  unit: string;
  search_query: string;
}

export interface ParsedExercise {
  name: string;
  type: ExerciseType;
  sets?: number;
  reps?: number;
  weight_kg?: number;
  distance_km?: number;
  duration_minutes?: number;
  intensity?: "low" | "moderate" | "high";
}

export interface DailyStats {
  date: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
  sodium_mg: number;
  calories_burned: number;
  net_calories: number;
  meal_calories: { breakfast: number; lunch: number; dinner: number; snacks: number };
}

export interface ExercisePR {
  name: string;
  best_1rm?: number;
  best_weight_kg?: number;
  best_reps?: number;
  best_distance_km?: number;
  best_pace_min_per_km?: number;
  last_performed: string;
}
