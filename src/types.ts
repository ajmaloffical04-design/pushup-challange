export type PushUpType = 'shoulder' | 'bicep' | 'tricep' | 'wings';

export type WorkoutMode = 'pushup' | 'dumbbell';

export type NavTab = 'workout' | 'animations' | 'hydration' | 'body' | 'plan' | 'log' | 'dashboard';

export type ActivityLevel = 'moderate' | 'active' | 'athlete';

export type GoalMode = 'cut' | 'maintain' | 'lean_bulk';

export interface UserProfile {
  userId: string;
  displayName: string;
  heightCm: number;
  bodyWeightKg: number;
  age: number;
  activityLevel: ActivityLevel;
  goalMode: GoalMode;
  dailyRepGoal: number;
  dailyProteinGoal: number;
  dailyCalorieGoal: number;
  dailyWaterGoalMl: number;
  waterRemindersEnabled: boolean;
  waterWakeTime: string; // 24h HH:MM
  reminderEnabled: boolean;
  reminderTime: string; // 24h HH:MM
  reminderPushUpType: PushUpType;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkoutSet {
  id: string;
  userId: string;
  dateKey: string; // YYYY-MM-DD
  setNumber: number;
  pushUpType: PushUpType;
  reps: number;
  durationMs: number;
  caloriesBurned: number;
  notes: string;
  createdAtMs: number;
}

export interface ProteinLog {
  id: string;
  userId: string;
  dateKey: string; // YYYY-MM-DD
  foodName: string;
  serving: string;
  proteinGrams: number;
  calories: number;
  relatedSetId: string;
  createdAtMs: number;
}

export interface WaterLog {
  id: string;
  userId: string;
  dateKey: string; // YYYY-MM-DD
  slotId: string;
  slotLabel: string;
  scheduledTime: string; // 24h HH:MM
  amountMl: number;
  createdAtMs: number;
}

export interface WaterScheduleSlot {
  slotId: string;
  label: string;
  tip: string;
  offsetMinutes: number;
  scheduledTime: string; // 24h HH:MM
  amountMl: number;
}

export interface PushUpVariationMeta {
  id: PushUpType;
  label: string;
  variationName: string;
  targetMuscles: string;
  kcalMultiplier: number; // relative metabolic demand vs standard push-up
  accentColor: string;
  handPosition: string;
  cues: string[];
  recommendedProteinTip: string;
}

export const PUSH_UP_VARIATIONS: Record<PushUpType, PushUpVariationMeta> = {
  shoulder: {
    id: 'shoulder',
    label: 'Shoulder',
    variationName: 'Pike Push-Up',
    targetMuscles: 'Anterior & Lateral Deltoids',
    kcalMultiplier: 1.18,
    accentColor: '#E53935',
    handPosition: 'Shoulder-width, hips high in inverted V',
    cues: [
      'Hinge hips high so your torso forms a steep angle over your shoulders.',
      'Lower the crown of your head forward between your hands, not straight down.',
      'Drive powerfully through your palms to lock out overhead without shrugging.',
    ],
    recommendedProteinTip: 'Pair shoulder sessions with 25g fast-digesting whey or 3 eggs within 45 min.',
  },
  bicep: {
    id: 'bicep',
    label: 'Bicep',
    variationName: 'Reverse-Grip Push-Up',
    targetMuscles: 'Biceps Brachii & Forearms',
    kcalMultiplier: 1.12,
    accentColor: '#EA580C',
    handPosition: 'Fingers rotated outward/back, hands lower by ribs',
    cues: [
      'Rotate fingers outward at 45°–90° and shift weight slightly forward over wrists.',
      'Keep elbows close to your torso to load the biceps under tension on the descent.',
      'Control a 2-second lowering tempo and squeeze your arms at the top.',
    ],
    recommendedProteinTip: 'Greek yogurt with almonds or a scoop of whey supports arm fiber repair.',
  },
  tricep: {
    id: 'tricep',
    label: 'Tricep',
    variationName: 'Diamond Close-Grip',
    targetMuscles: 'Triceps Brachii (Long & Lateral Heads)',
    kcalMultiplier: 1.15,
    accentColor: '#2563EB',
    handPosition: 'Thumbs and index fingers forming a tight diamond under sternum',
    cues: [
      'Place hands directly beneath your chest so thumbs and index fingers touch.',
      'Tuck elbows backward along your ribs—avoid flaring them outward.',
      'Press to full elbow extension and pause briefly at peak tricep contraction.',
    ],
    recommendedProteinTip: 'Lean chicken breast or tuna gives high leucine for dense tricep recovery.',
  },
  wings: {
    id: 'wings',
    label: 'Wings',
    variationName: 'Wide Lat-Stretch Push-Up',
    targetMuscles: 'Latissimus Dorsi (Wings) & Serratus',
    kcalMultiplier: 1.22,
    accentColor: '#0D9488',
    handPosition: 'Extra-wide stance (1.5× shoulder width), slight outward hand angle',
    cues: [
      'Set palms wide and depress your shoulder blades down toward your back pockets.',
      'Lower deep until your chest nearly brushes the floor to stretch the lats.',
      'Push through the floor and protract your shoulder blades fully at the top.',
    ],
    recommendedProteinTip: 'Wide-grip volume taxes large back muscles—aim for 30g+ complete protein.',
  },
};

export const PUSH_UP_ORDER: PushUpType[] = ['shoulder', 'bicep', 'tricep', 'wings'];

export interface DumbbellExerciseMeta {
  id: PushUpType;
  label: string;
  exerciseName: string;
  targetMuscles: string;
  kcalMultiplier: number;
  accentColor: string;
  gripAndStance: string;
  recommendedWeightKg: number;
  defaultRepsPerSet: number;
  cues: string[];
  recommendedProteinTip: string;
}

export const DUMBBELL_VARIATIONS: Record<PushUpType, DumbbellExerciseMeta> = {
  bicep: {
    id: 'bicep',
    label: 'Bicep',
    exerciseName: 'Dumbbell Bicep Curl',
    targetMuscles: 'Biceps Brachii & Brachialis',
    kcalMultiplier: 1.14,
    accentColor: '#D4F51D',
    gripAndStance: 'Stand tall, palms forward, elbows pinned tight to your ribs',
    recommendedWeightKg: 7.5,
    defaultRepsPerSet: 12,
    cues: [
      'Keep your shoulders down and elbows locked at your sides—do not swing your torso.',
      'Curl both dumbbells smoothly up toward your shoulders and squeeze hard for 1 second.',
      'Lower slowly on a controlled 2-second count to keep constant tension on the biceps.',
    ],
    recommendedProteinTip: 'Take 25g whey or 3 boiled eggs after 2 dumbbell curl sets for fast arm recovery.',
  },
  shoulder: {
    id: 'shoulder',
    label: 'Shoulder',
    exerciseName: 'Dumbbell Overhead Press',
    targetMuscles: 'Anterior & Medial Deltoids',
    kcalMultiplier: 1.24,
    accentColor: '#D4F51D',
    gripAndStance: 'Dumbbells at ear height, palms facing forward, core braced',
    recommendedWeightKg: 7.5,
    defaultRepsPerSet: 12,
    cues: [
      'Brace your abs and glutes so your lower back stays neutral as you press upward.',
      'Drive the dumbbells straight overhead until arms extend without clanking weights together.',
      'Lower with control back to ear level before initiating the next repetition.',
    ],
    recommendedProteinTip: 'Pair overhead pressing with Greek yogurt or chicken breast for shoulder strength.',
  },
  tricep: {
    id: 'tricep',
    label: 'Tricep',
    exerciseName: 'Overhead Tricep Extension',
    targetMuscles: 'Triceps Brachii (Long & Medial Heads)',
    kcalMultiplier: 1.16,
    accentColor: '#D4F51D',
    gripAndStance: 'Hold dumbbell overhead with elbows tucked close beside your head',
    recommendedWeightKg: 7.5,
    defaultRepsPerSet: 12,
    cues: [
      'Keep upper arms vertical and elbows pointing forward rather than flaring wide.',
      'Lower the weight behind your head until you feel a deep stretch along the back of your arms.',
      'Extend cleanly back overhead and contract the triceps tightly at full lockout.',
    ],
    recommendedProteinTip: 'Lean protein (tuna, eggs, or whey) accelerates dense tricep recovery.',
  },
  wings: {
    id: 'wings',
    label: 'Wings',
    exerciseName: 'Bent-Over Dumbbell Row',
    targetMuscles: 'Latissimus Dorsi (Wings) & Rhomboids',
    kcalMultiplier: 1.28,
    accentColor: '#D4F51D',
    gripAndStance: 'Hinge hips back 45° with flat spine, neutral palms facing each other',
    recommendedWeightKg: 10,
    defaultRepsPerSet: 12,
    cues: [
      'Maintain a flat back and chest proud while letting the dumbbells hang below your shoulders.',
      'Drive your elbows back toward your hips—pull with your back, not your wrists.',
      'Pause and pinch your shoulder blades together before lowering smoothly.',
    ],
    recommendedProteinTip: 'Heavy lat rows use large back muscles—aim for 30g+ complete protein afterward.',
  },
};

export const DUMBBELL_ORDER: PushUpType[] = ['bicep', 'shoulder', 'tricep', 'wings'];

export const DUMBBELL_WEIGHT_OPTIONS = [3, 5, 7.5, 10, 12.5, 15, 20] as const;

export const DUMBBELL_DAILY_TARGET_SETS = 2;

export function isDumbbellSet(set: Pick<WorkoutSet, 'notes'>): boolean {
  return set.notes.trim().startsWith('[Dumbbell');
}

export function formatDumbbellNote(
  exerciseName: string,
  weightKg: number,
  setIndex: number,
  totalSets: number,
  extraNotes = ''
): string {
  const prefix = `[Dumbbell · ${weightKg}kg · Set ${setIndex}/${totalSets}] ${exerciseName}`;
  const trimmed = extraNotes.trim();
  return (trimmed ? `${prefix} — ${trimmed}` : prefix).slice(0, BLUEPRINT_LIMITS.notesMaxLength);
}

export interface CalorieEquivalentItem {
  id: string;
  name: string;
  serving: string;
  kcal: number;
  category: 'drink' | 'snack' | 'meal';
}

export const CALORIE_EQUIVALENTS: CalorieEquivalentItem[] = [
  { id: 'coke_bottle', name: 'Coca-Cola Bottle', serving: '500 ml', kcal: 200, category: 'drink' },
  { id: 'coke_can', name: 'Coca-Cola Can', serving: '355 ml', kcal: 140, category: 'drink' },
  { id: 'glazed_donut', name: 'Glazed Donut', serving: '1 medium', kcal: 200, category: 'snack' },
  { id: 'boiled_egg', name: 'Boiled Egg', serving: '1 large', kcal: 78, category: 'snack' },
  { id: 'banana', name: 'Medium Banana', serving: '1 fruit', kcal: 105, category: 'snack' },
  { id: 'chocolate_bar', name: 'Milk Chocolate Bar', serving: '45 g', kcal: 235, category: 'snack' },
  { id: 'pizza_slice', name: 'Cheese Pizza Slice', serving: '1 slice', kcal: 285, category: 'meal' },
];

export interface ProteinFoodPreset {
  id: string;
  foodName: string;
  serving: string;
  proteinGrams: number;
  calories: number;
  category: string;
}

export const PROTEIN_FOOD_PRESETS: ProteinFoodPreset[] = [
  { id: 'whey', foodName: 'Whey Protein Shake', serving: '1 scoop (30g)', proteinGrams: 25, calories: 120, category: 'Shake' },
  { id: 'eggs', foodName: 'Boiled Eggs', serving: '2 large eggs', proteinGrams: 12, calories: 155, category: 'Whole Food' },
  { id: 'chicken', foodName: 'Grilled Chicken Breast', serving: '150 g cooked', proteinGrams: 46, calories: 248, category: 'Lean Meat' },
  { id: 'yogurt', foodName: 'Greek Yogurt Bowl', serving: '200 g plain', proteinGrams: 20, calories: 130, category: 'Dairy' },
  { id: 'paneer', foodName: 'Paneer / Cottage Cheese', serving: '100 g', proteinGrams: 18, calories: 265, category: 'Vegetarian' },
  { id: 'tuna', foodName: 'Tuna / Salmon Fillet', serving: '120 g', proteinGrams: 28, calories: 220, category: 'Seafood' },
  { id: 'peanut_butter', foodName: 'Peanut Butter & Oats', serving: '2 tbsp + 40g', proteinGrams: 14, calories: 330, category: 'Plant' },
  { id: 'lentils', foodName: 'Spiced Lentil & Chickpea Bowl', serving: '1 cup cooked', proteinGrams: 16, calories: 230, category: 'Plant' },
];

/**
 * Computes estimated kcal burned for a push-up set based on reps, variation metabolic multiplier,
 * duration, and body weight (default 72kg).
 * Standard vigorous push-ups burn ~0.45–0.65 kcal per rep for a 72kg adult, plus active plank time.
 */
export function calculatePushUpCalories(
  reps: number,
  pushUpType: PushUpType,
  durationMs: number,
  bodyWeightKg = 72
): number {
  if (reps <= 0 && durationMs <= 0) return 0;
  const weightFactor = Math.max(0.5, Math.min(2.5, bodyWeightKg / 72));
  const multiplier = PUSH_UP_VARIATIONS[pushUpType].kcalMultiplier;
  const repCalories = reps * 0.52 * multiplier * weightFactor;
  const activeMinutes = Math.min(durationMs / 60000, Math.max(reps * 0.08, 0.25));
  const isometricBonus = activeMinutes * 1.4 * weightFactor;
  const total = repCalories + isometricBonus;
  return Math.round(total * 10) / 10;
}

/**
 * Computes estimated kcal burned for a dumbbell strength set factoring in dumbbell load,
 * exercise metabolic multiplier, active duration, and user body weight.
 */
export function calculateDumbbellCalories(
  reps: number,
  muscleType: PushUpType,
  durationMs: number,
  dumbbellWeightKg = 7.5,
  bodyWeightKg = 72
): number {
  if (reps <= 0 && durationMs <= 0) return 0;
  const bodyFactor = Math.max(0.5, Math.min(2.5, bodyWeightKg / 72));
  const loadFactor = 1 + Math.min(25, Math.max(1, dumbbellWeightKg)) * 0.055;
  const multiplier = DUMBBELL_VARIATIONS[muscleType].kcalMultiplier;
  const repCalories = reps * 0.44 * multiplier * loadFactor * bodyFactor;
  const activeMinutes = Math.min(durationMs / 60000, Math.max(reps * 0.09, 0.3));
  const tensionBonus = activeMinutes * 1.8 * bodyFactor;
  return Math.round((repCalories + tensionBonus) * 10) / 10;
}

export function formatStopwatch(ms: number): string {
  const safeMs = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(safeMs / 60000);
  const seconds = Math.floor((safeMs % 60000) / 1000);
  const centiseconds = Math.floor((safeMs % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPastDateKeys(days: number): string[] {
  const result: string[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    result.push(getLocalDateKey(d));
  }
  return result;
}

export function formatShortDate(dateKey: string): { weekday: string; day: string; full: string } {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  const todayKey = getLocalDateKey();
  const weekday = dateKey === todayKey ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });
  const day = String(date.getDate());
  const full = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return { weekday, day, full };
}

export function describeCalorieEquivalent(kcal: number, item: CalorieEquivalentItem = CALORIE_EQUIVALENTS[0]): {
  ratio: number;
  percent: number;
  summary: string;
} {
  const ratio = item.kcal > 0 ? kcal / item.kcal : 0;
  const percent = Math.round(ratio * 100);
  if (ratio >= 1) {
    const formatted = ratio >= 10 ? Math.round(ratio).toString() : ratio.toFixed(1).replace(/\.0$/, '');
    return {
      ratio,
      percent,
      summary: `${formatted}× ${item.name} (${item.serving}) burned`,
    };
  }
  return {
    ratio,
    percent,
    summary: `${percent}% of 1 ${item.name} (${item.kcal} kcal)`,
  };
}

export function formatTime12Hour(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export const formatReminderTime12h = formatTime12Hour;

export function getNextReminderCountdown(time24: string, now: Date = new Date()): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return '';

  const target = new Date(now);
  target.setHours(h, m, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  const diffMin = Math.max(1, Math.round((target.getTime() - now.getTime()) / 60000));
  const hours = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (hours === 0) return `in ${mins}m`;
  if (mins === 0) return `in ${hours}h`;
  return `in ${hours}h ${mins}m`;
}

export const getTimeUntilReminder = getNextReminderCountdown;

export function addMinutesToTime24(baseTime24: string, offsetMinutes: number): string {
  const [hStr, mStr] = baseTime24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const baseMins = (Number.isNaN(h) ? 7 : h) * 60 + (Number.isNaN(m) ? 0 : m);
  const totalMins = ((baseMins + offsetMinutes) % 1440 + 1440) % 1440;
  const outH = Math.floor(totalMins / 60);
  const outM = totalMins % 60;
  return `${String(outH).padStart(2, '0')}:${String(outM).padStart(2, '0')}`;
}

export interface PersonalizedTargets {
  bmi: number;
  bmiCategory: string;
  bmrKcal: number;
  tdeeKcal: number;
  dailyCalorieGoal: number;
  dailyProteinGoal: number;
  proteinPerKg: number;
  dailyWaterGoalMl: number;
  dailyCarbsGoalG: number;
  dailyFatsGoalG: number;
}

/**
 * Computes personalized daily calories (Mifflin-St Jeor + activity TDEE),
 * protein target (1.8–2.0 g/kg for push-up & dumbbell resistance training),
 * and hydration goal (35 ml/kg + workout sweat replenishment).
 */
export function calculatePersonalizedTargets(input: {
  heightCm: number;
  bodyWeightKg: number;
  age?: number;
  activityLevel?: ActivityLevel;
  goalMode?: GoalMode;
}): PersonalizedTargets {
  const heightCm = Math.max(100, Math.min(240, input.heightCm || 181));
  const weightKg = Math.max(30, Math.min(250, input.bodyWeightKg || 74));
  const age = Math.max(13, Math.min(100, input.age || 24));
  const activityLevel = input.activityLevel || 'active';
  const goalMode = input.goalMode || 'maintain';

  const heightM = heightCm / 100;
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  const bmiCategory =
    bmi < 18.5 ? 'Lean / Underweight' : bmi < 25 ? 'Healthy Athletic' : bmi < 30 ? 'Overweight' : 'High BMI';

  // Mifflin-St Jeor BMR
  const bmrKcal = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + 5);
  const activityMultiplier = activityLevel === 'moderate' ? 1.45 : activityLevel === 'athlete' ? 1.72 : 1.58;
  const tdeeKcal = Math.round((bmrKcal * activityMultiplier) / 10) * 10;

  const calorieDelta = goalMode === 'cut' ? -350 : goalMode === 'lean_bulk' ? 250 : 0;
  const dailyCalorieGoal = Math.max(1200, Math.min(6000, Math.round((tdeeKcal + calorieDelta) / 10) * 10));

  const proteinPerKg = goalMode === 'cut' ? 2.0 : goalMode === 'lean_bulk' ? 1.9 : 1.8;
  const dailyProteinGoal = Math.max(40, Math.min(400, Math.round(weightKg * proteinPerKg)));

  // Hydration: 35 ml/kg baseline + workout sweat replenishment
  const workoutWaterBonus = activityLevel === 'moderate' ? 300 : activityLevel === 'athlete' ? 650 : 450;
  const rawWaterMl = weightKg * 35 + workoutWaterBonus;
  const dailyWaterGoalMl = Math.max(1500, Math.min(8000, Math.round(rawWaterMl / 100) * 100));

  const dailyFatsGoalG = Math.round((dailyCalorieGoal * 0.25) / 9);
  const remainingCarbsKcal = Math.max(0, dailyCalorieGoal - dailyProteinGoal * 4 - dailyFatsGoalG * 9);
  const dailyCarbsGoalG = Math.round(remainingCarbsKcal / 4);

  return {
    bmi,
    bmiCategory,
    bmrKcal,
    tdeeKcal,
    dailyCalorieGoal,
    dailyProteinGoal,
    proteinPerKg,
    dailyWaterGoalMl,
    dailyCarbsGoalG,
    dailyFatsGoalG,
  };
}

const WATER_SLOT_TEMPLATES: Array<{
  slotId: string;
  label: string;
  tip: string;
  offsetMinutes: number;
  ratio: number;
}> = [
  {
    slotId: 'morning_wake',
    label: 'Morning Wake-Up',
    tip: 'Drink immediately after waking up to kickstart metabolism and rehydrate after sleep.',
    offsetMinutes: 0,
    ratio: 0.15,
  },
  {
    slotId: 'mid_morning',
    label: 'Mid-Morning Sip',
    tip: 'Steadies morning energy and focus 2 hours after waking.',
    offsetMinutes: 120,
    ratio: 0.12,
  },
  {
    slotId: 'pre_lunch',
    label: 'Pre-Lunch Glass',
    tip: 'Drink 20–30 minutes before lunch to support smooth digestion.',
    offsetMinutes: 270,
    ratio: 0.13,
  },
  {
    slotId: 'afternoon_boost',
    label: 'Afternoon Refill',
    tip: 'Prevents the midday fatigue dip and keeps muscle cells hydrated.',
    offsetMinutes: 420,
    ratio: 0.13,
  },
  {
    slotId: 'pre_workout',
    label: 'Pre-Workout Hydration',
    tip: 'Drink 30–45 minutes before your push-up & dumbbell workout.',
    offsetMinutes: 570,
    ratio: 0.13,
  },
  {
    slotId: 'post_workout',
    label: 'Post-Workout Rehydrate',
    tip: 'Replenish fluids lost during push-ups and dumbbell sets alongside your protein meal.',
    offsetMinutes: 660,
    ratio: 0.17,
  },
  {
    slotId: 'evening_dinner',
    label: 'Evening / Dinner',
    tip: 'Light hydration around dinner without overloading before sleep.',
    offsetMinutes: 750,
    ratio: 0.1,
  },
  {
    slotId: 'night_winddown',
    label: 'Night Wind-Down',
    tip: 'Final small glass 60–90 minutes before bed for overnight muscle recovery.',
    offsetMinutes: 840,
    ratio: 0.07,
  },
];

/**
 * Splits dailyWaterGoalMl into 8 timed hydration checkpoints anchored to wakeTime (e.g. 07:00).
 * Ensures the sum of all slots equals dailyWaterGoalMl cleanly.
 */
export function buildDailyWaterSchedule(
  dailyWaterGoalMl: number,
  wakeTime = '07:00'
): WaterScheduleSlot[] {
  const safeGoal = Math.max(1000, Math.min(8000, Math.round(dailyWaterGoalMl / 50) * 50));
  const rawAmounts = WATER_SLOT_TEMPLATES.map((tpl) =>
    Math.max(100, Math.round((safeGoal * tpl.ratio) / 50) * 50)
  );
  const currentSum = rawAmounts.reduce((sum, ml) => sum + ml, 0);
  const diff = safeGoal - currentSum;
  // Adjust post-workout slot (index 5) so the schedule adds up cleanly to the daily goal
  rawAmounts[5] = Math.max(150, rawAmounts[5] + diff);

  return WATER_SLOT_TEMPLATES.map((tpl, idx) => ({
    slotId: tpl.slotId,
    label: tpl.label,
    tip: tpl.tip,
    offsetMinutes: tpl.offsetMinutes,
    scheduledTime: addMinutesToTime24(wakeTime, tpl.offsetMinutes),
    amountMl: rawAmounts[idx],
  }));
}

// Validation helpers synchronized verbatim with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  idMaxLength: 128,
  slotIdMaxLength: 32,
  slotLabelMaxLength: 60,
  displayNameMaxLength: 60,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  dateKeyPattern: /^\d{4}-\d{2}-\d{2}$/,
  reminderTimePattern: /^([01]\d|2[0-3]):[0-5]\d$/,
  notesMaxLength: 200,
  foodNameMaxLength: 80,
  servingMaxLength: 60,
  minHeightCm: 100,
  maxHeightCm: 240,
  minAge: 13,
  maxAge: 100,
  minDailyRepGoal: 10,
  maxDailyRepGoal: 2000,
  minDailyProteinGoal: 20,
  maxDailyProteinGoal: 400,
  minDailyCalorieGoal: 1000,
  maxDailyCalorieGoal: 6000,
  minDailyWaterGoalMl: 1000,
  maxDailyWaterGoalMl: 8000,
  minWaterAmountMl: 50,
  maxWaterAmountMl: 2000,
  minBodyWeightKg: 30,
  maxBodyWeightKg: 250,
  maxReps: 2000,
  maxDurationMs: 7200000,
  maxCaloriesBurned: 5000,
  maxProteinGrams: 300,
  maxFoodCalories: 3000,
} as const;

export function generateSafeDocId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, BLUEPRINT_LIMITS.idMaxLength);
}
