import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "letseat.db");

declare global {
  // eslint-disable-next-line no-var
  var __db: Database.Database | undefined;
}

function initSchema(db: Database.Database) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY DEFAULT 1,
      bodyweight_kg REAL NOT NULL DEFAULT 75,
      calorie_target INTEGER NOT NULL DEFAULT 2000,
      protein_target_g INTEGER NOT NULL DEFAULT 150,
      carbs_target_g INTEGER NOT NULL DEFAULT 250,
      fat_target_g INTEGER NOT NULL DEFAULT 67,
      fibre_target_g INTEGER NOT NULL DEFAULT 30,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    INSERT OR IGNORE INTO profile (id) VALUES (1);

    CREATE TABLE IF NOT EXISTS food_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      meal TEXT NOT NULL CHECK (meal IN ('breakfast','lunch','dinner','snacks')),
      food_name TEXT NOT NULL,
      brand TEXT,
      quantity REAL NOT NULL DEFAULT 1,
      unit TEXT NOT NULL DEFAULT 'serving',
      calories REAL,
      protein_g REAL,
      carbs_g REAL,
      fat_g REAL,
      fibre_g REAL,
      sodium_mg REAL,
      potassium_mg REAL,
      calcium_mg REAL,
      iron_mg REAL,
      vitamin_c_mg REAL,
      vitamin_d_ug REAL,
      vitamin_a_ug REAL,
      source TEXT NOT NULL DEFAULT 'manual',
      source_id TEXT,
      is_estimate INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS workouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      title TEXT,
      notes TEXT,
      calories_burned REAL NOT NULL DEFAULT 0,
      duration_minutes INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      exercise_type TEXT NOT NULL DEFAULT 'strength',
      sets INTEGER,
      reps INTEGER,
      weight_kg REAL,
      distance_km REAL,
      duration_minutes REAL,
      calories_burned REAL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_food_logs_date ON food_logs(date);
    CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(date);
    CREATE INDEX IF NOT EXISTS idx_exercises_workout ON exercises(workout_id);
    CREATE INDEX IF NOT EXISTS idx_exercises_name ON exercises(name);
  `);
}

export function getDb(): Database.Database {
  if (!global.__db) {
    global.__db = new Database(DB_PATH);
    initSchema(global.__db);
  }
  return global.__db;
}
