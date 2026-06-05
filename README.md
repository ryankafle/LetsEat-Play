# LetsEat — Personal Calorie & Workout Tracker

A mobile-first personal nutrition and fitness tracker built with Next.js, SQLite, and the Anthropic API.

---

## Quick start

```bash
# 1. Install dependencies (compiles better-sqlite3 native bindings)
npm install

# 2. Copy the env template and fill in your API keys
cp .env.example .env

# 3. Start the development server
npm run dev
```

Open http://localhost:3000 in your browser (or phone browser on the same network).

---

## Environment variables

Copy `.env.example` to `.env` and set the following values:

### Required for AI features
| Variable | Description | Where to get it |
|---|---|---|
| `ANTHROPIC_API_KEY` | Powers natural-language parsing and photo recognition | [console.anthropic.com](https://console.anthropic.com/) |

### Required for USDA food search
| Variable | Description | Where to get it |
|---|---|---|
| `USDA_API_KEY` | USDA FoodData Central API key | [fdc.nal.usda.gov/api-key-signup.html](https://fdc.nal.usda.gov/api-key-signup.html) — free, instant email delivery |

### No key needed
- **Open Food Facts** — fully open database used for packaged/branded items and barcode lookups. No registration required.

The app still works without keys, but AI features return an error and food search falls back to Open Food Facts only.

---

## Features

### Dashboard
- Calorie ring showing consumed vs. daily target
- Macro progress bars (protein, carbs, fat, fibre)
- Net calorie calculation (eaten − burned)
- Meal breakdown for today
- Settings gear to update your profile (bodyweight, all daily targets)

### Food & Calories page
Four ways to add food:

1. **Search** — searches both USDA FoodData Central (great for whole foods) and Open Food Facts (great for packaged items) simultaneously. Pick a result, choose quantity in grams, and log.

2. **Barcode** — tap *Start scanning* to use the device camera for real-time barcode detection. Or upload a photo of a barcode. Looks up the product in Open Food Facts automatically.

3. **AI Text** — type anything natural (e.g. *"two eggs, a slice of sourdough, and a flat white"*). Claude parses it into individual items, auto-searches the databases, and shows you a confirmation screen to adjust quantities before logging.

4. **Photo** — take or upload a photo of a meal. Claude Vision analyses it and returns estimated foods, portions, calories, and macros. All photo entries are flagged as estimates and are fully editable before saving.

Full nutrient tracking per entry: calories, protein, carbs, fat, fibre, sodium, potassium, calcium, iron, vitamins C/D/A.

### Workouts page
Two entry modes:

1. **AI Text** — type anything (e.g. *"4 sets bench press 80kg 8 reps, ran 5k in 26 minutes"*). Claude structures it and estimates calories burned using MET values and your bodyweight.

2. **Manual** — structured form for strength (sets/reps/weight) or cardio (distance/duration).

- **Today** tab: logs for the selected date
- **History** tab: last 30 workouts across all dates
- **Progress** tab: personal bests — estimated 1RM per strength exercise (Epley formula), best pace and distance per cardio exercise

Calories burned flow into the dashboard's net calorie calculation.

---

## Data storage

Data is stored in `letseat.db` (SQLite) in the project root. This file is excluded from git. To start fresh, delete the file and restart the dev server.

---

## Tech stack

- **Next.js 14** (App Router, TypeScript)
- **Tailwind CSS** — custom warm editorial theme
- **better-sqlite3** — embedded SQLite, no external database needed
- **Anthropic SDK** — food/workout parsing and photo recognition via `claude-haiku-4-5-20251001`
- **USDA FoodData Central API** — detailed nutrition data for whole foods
- **Open Food Facts** — open database for packaged/branded items and barcodes
- **@zxing/browser** — real-time barcode scanning via device camera
- **lucide-react** — monochrome icon set
