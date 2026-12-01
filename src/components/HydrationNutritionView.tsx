import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  Clock,
  Droplets,
  Flame,
  Pencil,
  Plus,
  Send,
  Trash2,
  User,
  Utensils,
} from 'lucide-react';
import { BrowserNotificationState } from '../hooks/useDailyReminder';
import {
  ActivityLevel,
  BLUEPRINT_LIMITS,
  calculatePersonalizedTargets,
  formatReminderTime12h,
  getLocalDateKey,
  GoalMode,
  ProteinLog,
  UserProfile,
  WaterLog,
  WaterScheduleSlot,
  WorkoutSet,
} from '../types';

interface HydrationNutritionViewProps {
  profile: UserProfile;
  workoutSets: WorkoutSet[];
  proteinLogs: ProteinLog[];
  waterLogs: WaterLog[];
  waterSchedule: WaterScheduleSlot[];
  nextWaterSlot: WaterScheduleSlot;
  notificationPermission: BrowserNotificationState;
  onRequestNotificationPermission: () => Promise<BrowserNotificationState>;
  onSendTestWaterNotification: () => void;
  onUpdateAthleteProfile: (updates: {
    displayName: string;
    heightCm: number;
    bodyWeightKg: number;
    age: number;
    activityLevel: ActivityLevel;
    goalMode: GoalMode;
  }) => Promise<void>;
  onUpdateWaterSettings: (updates: {
    waterRemindersEnabled: boolean;
    waterWakeTime: string;
    dailyWaterGoalMl: number;
  }) => Promise<void>;
  onAddWaterLog: (input: {
    slotId: string;
    slotLabel: string;
    scheduledTime: string;
    amountMl: number;
  }) => Promise<WaterLog>;
  onDeleteWaterLog: (id: string) => Promise<void>;
  onAddProteinLog: (input: {
    foodName: string;
    serving: string;
    proteinGrams: number;
    calories: number;
  }) => Promise<ProteinLog>;
  onShowToast: (msg: string) => void;
}

const QUICK_WATER_AMOUNTS = [200, 250, 350, 500] as const;

const ACTIVITY_LABELS: Record<ActivityLevel, { title: string; subtitle: string }> = {
  moderate: { title: 'Moderate', subtitle: '3–4 workouts / wk' },
  active: { title: 'Active', subtitle: 'Daily push-ups + dumbbells' },
  athlete: { title: 'Athlete', subtitle: 'High-volume daily training' },
};

const GOAL_LABELS: Record<GoalMode, { title: string; subtitle: string }> = {
  cut: { title: 'Lean Cut', subtitle: '-350 kcal · 2.0g/kg protein' },
  maintain: { title: 'Maintain & Tone', subtitle: 'Balanced TDEE · 1.8g/kg' },
  lean_bulk: { title: 'Lean Muscle', subtitle: '+250 kcal · 1.9g/kg protein' },
};

export const HydrationNutritionView: React.FC<HydrationNutritionViewProps> = ({
  profile,
  workoutSets,
  proteinLogs,
  waterLogs,
  waterSchedule,
  nextWaterSlot,
  notificationPermission,
  onRequestNotificationPermission,
  onSendTestWaterNotification,
  onUpdateAthleteProfile,
  onUpdateWaterSettings,
  onAddWaterLog,
  onDeleteWaterLog,
  onAddProteinLog,
  onShowToast,
}) => {
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [heightInput, setHeightInput] = useState(String(profile.heightCm));
  const [weightInput, setWeightInput] = useState(String(profile.bodyWeightKg));
  const [ageInput, setAgeInput] = useState(String(profile.age));
  const [activityInput, setActivityInput] = useState<ActivityLevel>(profile.activityLevel);
  const [goalInput, setGoalInput] = useState<GoalMode>(profile.goalMode);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setNameInput(profile.displayName);
    setHeightInput(String(profile.heightCm));
    setWeightInput(String(profile.bodyWeightKg));
    setAgeInput(String(profile.age));
    setActivityInput(profile.activityLevel);
    setGoalInput(profile.goalMode);
  }, [
    profile.displayName,
    profile.heightCm,
    profile.bodyWeightKg,
    profile.age,
    profile.activityLevel,
    profile.goalMode,
  ]);

  const todayKey = getLocalDateKey();

  const todayWaterLogs = useMemo(
    () => waterLogs.filter((w) => w.dateKey === todayKey),
    [waterLogs, todayKey]
  );
  const todayWaterMl = useMemo(
    () => todayWaterLogs.reduce((sum, w) => sum + w.amountMl, 0),
    [todayWaterLogs]
  );
  const todayProteinLogs = useMemo(
    () => proteinLogs.filter((p) => p.dateKey === todayKey),
    [proteinLogs, todayKey]
  );
  const todayProteinG = useMemo(
    () => todayProteinLogs.reduce((sum, p) => sum + p.proteinGrams, 0),
    [todayProteinLogs]
  );
  const todayFoodCalories = useMemo(
    () => todayProteinLogs.reduce((sum, p) => sum + p.calories, 0),
    [todayProteinLogs]
  );
  const todayBurnedCalories = useMemo(
    () => workoutSets.filter((s) => s.dateKey === todayKey).reduce((sum, s) => sum + s.caloriesBurned, 0),
    [workoutSets, todayKey]
  );

  const slotLogMap = useMemo(() => {
    const map = new Map<string, WaterLog>();
    for (const log of todayWaterLogs) {
      if (!map.has(log.slotId)) {
        map.set(log.slotId, log);
      }
    }
    return map;
  }, [todayWaterLogs]);

  // Live preview of personalized targets while editing vs saved profile
  const liveTargets = useMemo(
    () =>
      calculatePersonalizedTargets({
        heightCm: editingProfile ? Number(heightInput) || profile.heightCm : profile.heightCm,
        bodyWeightKg: editingProfile ? Number(weightInput) || profile.bodyWeightKg : profile.bodyWeightKg,
        age: editingProfile ? Number(ageInput) || profile.age : profile.age,
        activityLevel: editingProfile ? activityInput : profile.activityLevel,
        goalMode: editingProfile ? goalInput : profile.goalMode,
      }),
    [
      editingProfile,
      heightInput,
      weightInput,
      ageInput,
      activityInput,
      goalInput,
      profile.heightCm,
      profile.bodyWeightKg,
      profile.age,
      profile.activityLevel,
      profile.goalMode,
    ]
  );

  const waterGoalMl = profile.dailyWaterGoalMl || liveTargets.dailyWaterGoalMl;
  const calorieGoal = profile.dailyCalorieGoal || liveTargets.dailyCalorieGoal;
  const proteinGoal = profile.dailyProteinGoal || liveTargets.dailyProteinGoal;

  const waterPct = Math.min(100, Math.round((todayWaterMl / Math.max(1, waterGoalMl)) * 100));
  const proteinPct = Math.min(100, Math.round((todayProteinG / Math.max(1, proteinGoal)) * 100));
  const caloriePct = Math.min(100, Math.round((todayFoodCalories / Math.max(1, calorieGoal)) * 100));
  const remainingWaterMl = Math.max(0, waterGoalMl - todayWaterMl);

  // Personalized 4-meal blueprint dynamically scaled to Ajmal's exact calorie & protein targets
  const mealBlueprint = useMemo(() => {
    return [
      {
        id: 'breakfast',
        timing: 'Morning · Breakfast',
        foodName: '3 Whole Eggs + Oats & Banana',
        serving: '3 eggs + 60g oats',
        proteinGrams: Math.round(proteinGoal * 0.22),
        calories: Math.round(calorieGoal * 0.24),
        note: 'Steady morning carbs + complete egg protein.',
      },
      {
        id: 'lunch',
        timing: 'Midday · Lunch',
        foodName: 'Grilled Chicken / Fish + Rice & Dal',
        serving: '160g lean protein + rice',
        proteinGrams: Math.round(proteinGoal * 0.3),
        calories: Math.round(calorieGoal * 0.32),
        note: 'Fuels your evening push-up & 2-set dumbbell session.',
      },
      {
        id: 'post_workout',
        timing: 'Post-Workout · Recovery',
        foodName: 'Whey Shake / Greek Yogurt + Nuts',
        serving: '1 scoop whey + 200g curd',
        proteinGrams: Math.round(proteinGoal * 0.24),
        calories: Math.round(calorieGoal * 0.18),
        note: 'Fast-absorbing protein right after dumbbells & push-ups.',
      },
      {
        id: 'dinner',
        timing: 'Evening · Dinner',
        foodName: 'Paneer / Chicken Stir-Fry + 2 Chapati',
        serving: '150g protein + veggies',
        proteinGrams: Math.max(
          20,
          proteinGoal -
            Math.round(proteinGoal * 0.22) -
            Math.round(proteinGoal * 0.3) -
            Math.round(proteinGoal * 0.24)
        ),
        calories: Math.max(
          350,
          calorieGoal -
            Math.round(calorieGoal * 0.24) -
            Math.round(calorieGoal * 0.32) -
            Math.round(calorieGoal * 0.18)
        ),
        note: 'Overnight muscle repair without heavy late-night fat.',
      },
    ];
  }, [proteinGoal, calorieGoal]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateAthleteProfile({
        displayName: nameInput.trim() || 'Ajmal',
        heightCm: Number(heightInput) || 181,
        bodyWeightKg: Number(weightInput) || 74,
        age: Number(ageInput) || 24,
        activityLevel: activityInput,
        goalMode: goalInput,
      });
      setEditingProfile(false);
      onShowToast(
        `Saved ${nameInput.trim() || 'Ajmal'} (${Math.round(Number(heightInput) || 181)} cm · ${Math.round(
          Number(weightInput) || 74
        )} kg) & recalculated daily targets`
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleWaterReminders = async () => {
    const nextEnabled = !profile.waterRemindersEnabled;
    if (nextEnabled && notificationPermission === 'default') {
      await onRequestNotificationPermission();
    }
    await onUpdateWaterSettings({
      waterRemindersEnabled: nextEnabled,
      waterWakeTime: profile.waterWakeTime,
      dailyWaterGoalMl: waterGoalMl,
    });
    onShowToast(nextEnabled ? 'Daily water notifications enabled' : 'Daily water notifications paused');
  };

  const handleChangeWakeTime = async (nextTime: string) => {
    if (!BLUEPRINT_LIMITS.reminderTimePattern.test(nextTime)) return;
    await onUpdateWaterSettings({
      waterRemindersEnabled: profile.waterRemindersEnabled,
      waterWakeTime: nextTime,
      dailyWaterGoalMl: waterGoalMl,
    });
    onShowToast(`Hydration schedule anchored to ${formatReminderTime12h(nextTime)}`);
  };

  const handleToggleSlot = async (slot: WaterScheduleSlot) => {
    const existing = slotLogMap.get(slot.slotId);
    if (existing) {
      await onDeleteWaterLog(existing.id);
      onShowToast(`Removed ${slot.amountMl} ml (${slot.label})`);
    } else {
      await onAddWaterLog({
        slotId: slot.slotId,
        slotLabel: slot.label,
        scheduledTime: slot.scheduledTime,
        amountMl: slot.amountMl,
      });
      onShowToast(`Logged +${slot.amountMl} ml · ${slot.label}`);
    }
  };

  const handleQuickAddWater = async (amountMl: number) => {
    const now = new Date();
    const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    await onAddWaterLog({
      slotId: 'quick_add',
      slotLabel: 'Quick Glass',
      scheduledTime: nowHHMM,
      amountMl,
    });
    onShowToast(`Added +${amountMl} ml water`);
  };

  return (
    <div className="space-y-6">
      {/* Header + Editable Personal Profile Card (Ajmal · 181 cm · 74 kg) */}
      <section className="rounded-[32px] bg-white/95 dark:bg-[#17171B] border border-black/[0.06] dark:border-white/[0.08] p-5 sm:p-7 shadow-[0_14px_40px_-24px_rgba(0,0,0,0.12)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-[#0A0A0C] dark:bg-white text-white dark:text-[#0A0A0C] flex items-center justify-center shrink-0">
              <User className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0]">
                Personal Hydration & Fuel Plan · Synced to Database
              </p>
              <h1 className="font-sf-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0C] dark:text-white mt-0.5">
                {profile.displayName}&apos;s Daily Blueprint
              </h1>
              <div className="mt-1.5 flex items-center gap-2 flex-wrap text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] tabular-nums">
                <span className="px-2.5 py-1 rounded-full bg-[#F5F5F7] dark:bg-[#222228] text-[#0A0A0C] dark:text-white font-semibold">
                  Height: {profile.heightCm} cm
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#F5F5F7] dark:bg-[#222228] text-[#0A0A0C] dark:text-white font-semibold">
                  Weight: {profile.bodyWeightKg} kg
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-semibold">
                  BMI {liveTargets.bmi} · {liveTargets.bmiCategory}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#F5F5F7] dark:bg-[#222228]">
                  {GOAL_LABELS[profile.goalMode].title}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditingProfile((v) => !v)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#0A0A0C] dark:bg-white text-white dark:text-[#0A0A0C] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer self-start md:self-center min-h-[42px]"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{editingProfile ? 'Close Editor' : 'Edit Name, Height & Weight'}</span>
          </button>
        </div>

        {/* Inline Editable Body Metrics & Goal Form */}
        {editingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-5 pt-5 border-t border-black/[0.07] dark:border-white/[0.08] space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-[#6E6E73] dark:text-[#9898A0] mb-1.5">
                  Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.displayNameMaxLength}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#222228] border border-black/[0.08] dark:border-white/[0.08] text-sm font-semibold text-[#0A0A0C] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="profile-height" className="block text-xs font-medium text-[#6E6E73] dark:text-[#9898A0] mb-1.5">
                  Height (cm)
                </label>
                <input
                  id="profile-height"
                  type="number"
                  required
                  min={BLUEPRINT_LIMITS.minHeightCm}
                  max={BLUEPRINT_LIMITS.maxHeightCm}
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#222228] border border-black/[0.08] dark:border-white/[0.08] text-sm font-semibold tabular-nums text-[#0A0A0C] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="profile-weight" className="block text-xs font-medium text-[#6E6E73] dark:text-[#9898A0] mb-1.5">
                  Weight (kg)
                </label>
                <input
                  id="profile-weight"
                  type="number"
                  required
                  min={BLUEPRINT_LIMITS.minBodyWeightKg}
                  max={BLUEPRINT_LIMITS.maxBodyWeightKg}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#222228] border border-black/[0.08] dark:border-white/[0.08] text-sm font-semibold tabular-nums text-[#0A0A0C] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="profile-age" className="block text-xs font-medium text-[#6E6E73] dark:text-[#9898A0] mb-1.5">
                  Age (years)
                </label>
                <input
                  id="profile-age"
                  type="number"
                  required
                  min={BLUEPRINT_LIMITS.minAge}
                  max={BLUEPRINT_LIMITS.maxAge}
                  value={ageInput}
                  onChange={(e) => setAgeInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#222228] border border-black/[0.08] dark:border-white/[0.08] text-sm font-semibold tabular-nums text-[#0A0A0C] dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0] mb-2">Training Activity Level</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['moderate', 'active', 'athlete'] as ActivityLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setActivityInput(lvl)}
                      className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        activityInput === lvl
                          ? 'bg-[#0A0A0C] text-white border-[#0A0A0C] dark:bg-white dark:text-[#0A0A0C] dark:border-white'
                          : 'bg-[#F5F5F7] dark:bg-[#222228] border-transparent text-[#0A0A0C] dark:text-white'
                      }`}
                    >
                      <p className="text-xs font-semibold">{ACTIVITY_LABELS[lvl].title}</p>
                      <p className={`text-[10px] mt-0.5 ${activityInput === lvl ? 'opacity-80' : 'text-[#6E6E73] dark:text-[#9898A0]'}`}>
                        {ACTIVITY_LABELS[lvl].subtitle}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0] mb-2">Body Goal</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['cut', 'maintain', 'lean_bulk'] as GoalMode[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGoalInput(g)}
                      className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        goalInput === g
                          ? 'bg-[#0A0A0C] text-white border-[#0A0A0C] dark:bg-white dark:text-[#0A0A0C] dark:border-white'
                          : 'bg-[#F5F5F7] dark:bg-[#222228] border-transparent text-[#0A0A0C] dark:text-white'
                      }`}
                    >
                      <p className="text-xs font-semibold">{GOAL_LABELS[g].title}</p>
                      <p className={`text-[10px] mt-0.5 ${goalInput === g ? 'opacity-80' : 'text-[#6E6E73] dark:text-[#9898A0]'}`}>
                        {GOAL_LABELS[g].subtitle}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Auto-Calculation Preview */}
            <div className="rounded-2xl bg-[#F5F5F7] dark:bg-[#1F1F25] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-4 flex-wrap text-xs tabular-nums">
                <span className="text-[#6E6E73] dark:text-[#9898A0]">Auto-calculated for your stats:</span>
                <strong className="text-sky-600 dark:text-sky-400">
                  Water: {(liveTargets.dailyWaterGoalMl / 1000).toFixed(1)} L ({liveTargets.dailyWaterGoalMl} ml)
                </strong>
                <strong className="text-[#0A0A0C] dark:text-white">
                  Calories: {liveTargets.dailyCalorieGoal} kcal
                </strong>
                <strong className="text-emerald-600 dark:text-emerald-400">
                  Protein: {liveTargets.dailyProteinGoal} g
                </strong>
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 rounded-xl bg-[#0A0A0C] dark:bg-white text-white dark:text-[#0A0A0C] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save Profile & Apply Targets'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* 3 Personalized Daily Targets: Water, Calories, Protein */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Water Card */}
        <div className="rounded-3xl bg-white/95 dark:bg-[#17171B] border border-black/[0.06] dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0]">Daily Water Target</p>
              <p className="font-sf-display text-3xl font-bold tabular-nums text-[#0A0A0C] dark:text-white mt-1">
                {todayWaterMl}
                <span className="text-sm font-medium text-[#8E8E93]"> / {waterGoalMl} ml</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="h-2 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-[#6E6E73] dark:text-[#9898A0] tabular-nums">
              <span>{waterPct}% hydrated ({(waterGoalMl / 1000).toFixed(1)} L goal)</span>
              <span>{remainingWaterMl > 0 ? `${remainingWaterMl} ml left` : 'Goal hit!'}</span>
            </div>
          </div>
        </div>

        {/* Calories Card */}
        <div className="rounded-3xl bg-white/95 dark:bg-[#17171B] border border-black/[0.06] dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0]">Daily Calorie Target</p>
              <p className="font-sf-display text-3xl font-bold tabular-nums text-[#0A0A0C] dark:text-white mt-1">
                {calorieGoal}
                <span className="text-sm font-medium text-[#8E8E93]"> kcal</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-orange-500/12 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="h-2 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-orange-500 transition-all duration-300"
                style={{ width: `${caloriePct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-[#6E6E73] dark:text-[#9898A0] tabular-nums">
              <span>Intake: {todayFoodCalories} kcal</span>
              <span>Burned: {todayBurnedCalories.toFixed(0)} kcal · BMR {liveTargets.bmrKcal}</span>
            </div>
          </div>
        </div>

        {/* Protein Card */}
        <div className="rounded-3xl bg-white/95 dark:bg-[#17171B] border border-black/[0.06] dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0]">Daily Protein Target</p>
              <p className="font-sf-display text-3xl font-bold tabular-nums text-[#0A0A0C] dark:text-white mt-1">
                {Math.round(todayProteinG)}g
                <span className="text-sm font-medium text-[#8E8E93]"> / {proteinGoal}g</span>
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Utensils className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="h-2 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${proteinPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-[#6E6E73] dark:text-[#9898A0] tabular-nums">
              <span>{liveTargets.proteinPerKg.toFixed(1)} g/kg × {profile.bodyWeightKg} kg</span>
              <span>{Math.max(0, proteinGoal - Math.round(todayProteinG))}g remaining</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Split: Timed Water Schedule & Notifications + Personalized Calorie & Protein Meal Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT (7 cols): Morning-to-Night Water Schedule + Notification Controls */}
        <section className="lg:col-span-7 rounded-[32px] bg-white/95 dark:bg-[#17171B] border border-black/[0.06] dark:border-white/[0.08] p-5 sm:p-6 space-y-5">
          {/* Header & Notification Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
                Timed Hydration Schedule · {(waterGoalMl / 1000).toFixed(1)} L / Day
              </p>
              <h2 className="font-sf-display text-xl font-bold tracking-tight text-[#0A0A0C] dark:text-white mt-0.5">
                Morning to Night Water Reminders
              </h2>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => void handleToggleWaterReminders()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap min-h-[38px] ${
                  profile.waterRemindersEnabled
                    ? 'bg-sky-600 text-white hover:bg-sky-700'
                    : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#52525B] dark:text-[#A1A1AA]'
                }`}
              >
                {profile.waterRemindersEnabled ? (
                  <BellRing className="w-3.5 h-3.5" />
                ) : (
                  <BellOff className="w-3.5 h-3.5" />
                )}
                <span>{profile.waterRemindersEnabled ? 'Alerts ON' : 'Alerts OFF'}</span>
              </button>

              <button
                type="button"
                onClick={onSendTestWaterNotification}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/[0.06] dark:bg-white/[0.08] text-xs font-semibold text-[#0A0A0C] dark:text-white hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap min-h-[38px]"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Test Alert</span>
              </button>
            </div>
          </div>

          {/* Wake-Up Anchor + Permission Status Bar */}
          <div className="rounded-2xl bg-[#F5F5F7] dark:bg-[#1F1F25] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <label htmlFor="water-wake-time" className="text-xs font-medium text-[#52525B] dark:text-[#D4D4D8]">
                Morning Wake-Up Time:
              </label>
              <input
                id="water-wake-time"
                type="time"
                value={profile.waterWakeTime}
                onChange={(e) => void handleChangeWakeTime(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#2A2A32] border border-black/[0.08] dark:border-white/[0.1] text-xs font-sf-mono font-semibold text-[#0A0A0C] dark:text-white cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-2 text-xs">
              {notificationPermission === 'granted' ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  Next: {formatReminderTime12h(nextWaterSlot.scheduledTime)} ({nextWaterSlot.amountMl} ml)
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void onRequestNotificationPermission()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0A0A0C] dark:bg-white text-white dark:text-[#0A0A0C] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Bell className="w-3 h-3" />
                  <span>Enable Browser Alerts</span>
                </button>
              )}
            </div>
          </div>

          {/* 8 Timed Water Checkpoints */}
          <div className="space-y-2">
            {waterSchedule.map((slot) => {
              const logged = slotLogMap.get(slot.slotId);
              const isDone = Boolean(logged);
              const isNext = !isDone && nextWaterSlot.slotId === slot.slotId;

              return (
                <button
                  key={slot.slotId}
                  type="button"
                  onClick={() => void handleToggleSlot(slot)}
                  className={`w-full text-left rounded-2xl p-3.5 border transition-all flex items-center justify-between gap-3 cursor-pointer min-h-[60px] ${
                    isDone
                      ? 'bg-sky-500/10 border-sky-500/35 dark:bg-sky-500/15 dark:border-sky-400/35'
                      : isNext
                        ? 'bg-[#F5F5F7] dark:bg-[#222229] border-sky-500/40'
                        : 'bg-[#F5F5F7]/65 dark:bg-[#1E1E24] border-black/[0.05] dark:border-white/[0.06] hover:bg-[#F5F5F7] dark:hover:bg-[#24242B]'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 transition-colors ${
                        isDone
                          ? 'bg-sky-600 text-white'
                          : isNext
                            ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                            : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#6E6E73] dark:text-[#9898A0]'
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4 stroke-[2.8]" /> : <Droplets className="w-4 h-4" />}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-sf-mono text-xs font-bold tabular-nums text-sky-700 dark:text-sky-400">
                          {formatReminderTime12h(slot.scheduledTime)}
                        </span>
                        <span
                          className={`text-sm font-semibold ${
                            isDone
                              ? 'line-through text-[#6E6E73] dark:text-[#9898A0]'
                              : 'text-[#0A0A0C] dark:text-white'
                          }`}
                        >
                          {slot.label}
                        </span>
                        {isNext && (
                          <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-semibold">
                            Up Next
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#6E6E73] dark:text-[#9898A0] mt-0.5 leading-snug">
                        {slot.tip}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-sf-display text-base font-bold tabular-nums text-[#0A0A0C] dark:text-white">
                      {slot.amountMl}
                    </span>
                    <span className="text-xs text-[#6E6E73] dark:text-[#9898A0] ml-0.5">ml</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick-Add Extra Water Glass */}
          <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-xs font-semibold text-[#52525B] dark:text-[#A1A1AA]">
                Quick-Add Extra Water
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {QUICK_WATER_AMOUNTS.map((ml) => (
                  <button
                    key={ml}
                    type="button"
                    onClick={() => void handleQuickAddWater(ml)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sky-500/12 text-sky-700 dark:text-sky-300 text-xs font-semibold tabular-nums hover:bg-sky-500/20 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {ml} ml
                  </button>
                ))}
              </div>
            </div>

            {todayWaterLogs.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[11px] font-medium text-[#8E8E93]">
                  Today&apos;s Saved Water Logs ({todayWaterLogs.length} entries · {todayWaterMl} ml)
                </p>
                <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] max-h-44 overflow-y-auto pr-1">
                  {todayWaterLogs.map((entry) => (
                    <div key={entry.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-[#0A0A0C] dark:text-white">{entry.slotLabel}</span>
                        <span className="text-[#8E8E93] ml-2 font-sf-mono tabular-nums">
                          {formatReminderTime12h(entry.scheduledTime)} · {entry.amountMl} ml
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void onDeleteWaterLog(entry.id)}
                        aria-label={`Delete ${entry.slotLabel} water entry`}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#E53935] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT (5 cols): Personalized Daily Calorie, Macro & Protein Meal Guide */}
        <aside className="lg:col-span-5 space-y-5">
          {/* Macro Breakdown Card */}
          <div className="rounded-[32px] bg-white/95 dark:bg-[#17171B] border border-black/[0.06] dark:border-white/[0.08] p-5 sm:p-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0]">
                Calculated for {profile.heightCm} cm · {profile.bodyWeightKg} kg
              </p>
              <h2 className="font-sf-display text-xl font-bold tracking-tight text-[#0A0A0C] dark:text-white mt-0.5">
                Daily Calorie & Macro Split
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-emerald-500/10 p-3.5">
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">Protein</p>
                <p className="font-sf-display text-xl font-bold tabular-nums text-[#0A0A0C] dark:text-white mt-0.5">
                  {proteinGoal}g
                </p>
                <p className="text-[10px] text-[#6E6E73] dark:text-[#9898A0] tabular-nums">
                  {proteinGoal * 4} kcal
                </p>
              </div>
              <div className="rounded-2xl bg-amber-500/10 p-3.5">
                <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">Carbs</p>
                <p className="font-sf-display text-xl font-bold tabular-nums text-[#0A0A0C] dark:text-white mt-0.5">
                  {liveTargets.dailyCarbsGoalG}g
                </p>
                <p className="text-[10px] text-[#6E6E73] dark:text-[#9898A0] tabular-nums">
                  {liveTargets.dailyCarbsGoalG * 4} kcal
                </p>
              </div>
              <div className="rounded-2xl bg-sky-500/10 p-3.5">
                <p className="text-[11px] font-medium text-sky-700 dark:text-sky-300">Healthy Fats</p>
                <p className="font-sf-display text-xl font-bold tabular-nums text-[#0A0A0C] dark:text-white mt-0.5">
                  {liveTargets.dailyFatsGoalG}g
                </p>
                <p className="text-[10px] text-[#6E6E73] dark:text-[#9898A0] tabular-nums">
                  {liveTargets.dailyFatsGoalG * 9} kcal
                </p>
              </div>
            </div>

            <p className="text-xs text-[#6E6E73] dark:text-[#9898A0] leading-relaxed">
              Your BMR is <strong className="text-[#0A0A0C] dark:text-white">{liveTargets.bmrKcal} kcal</strong> and
              active maintenance TDEE is{' '}
              <strong className="text-[#0A0A0C] dark:text-white">{liveTargets.tdeeKcal} kcal</strong>. Edit your
              height, weight, or goal above anytime to auto-recalculate calories, protein, and daily water.
            </p>
          </div>

          {/* 4-Meal Practical Fuel Plan (One-Tap Log into Firestore Protein Logs) */}
          <div className="rounded-[32px] bg-white/95 dark:bg-[#17171B] border border-black/[0.06] dark:border-white/[0.08] p-5 sm:p-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                One-Tap Log to Daily Database
              </p>
              <h2 className="font-sf-display text-xl font-bold tracking-tight text-[#0A0A0C] dark:text-white mt-0.5">
                How to Hit {proteinGoal}g Protein Today
              </h2>
            </div>

            <div className="space-y-3">
              {mealBlueprint.map((meal) => (
                <div
                  key={meal.id}
                  className="rounded-2xl bg-[#F5F5F7] dark:bg-[#1F1F25] p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#9898A0]">
                      {meal.timing}
                    </p>
                    <p className="text-sm font-semibold text-[#0A0A0C] dark:text-white mt-0.5 leading-snug">
                      {meal.foodName}
                    </p>
                    <p className="text-xs text-[#6E6E73] dark:text-[#9898A0] mt-0.5 tabular-nums">
                      {meal.proteinGrams}g protein · {meal.calories} kcal
                    </p>
                    <p className="text-[11px] text-[#8E8E93] mt-1 leading-snug">{meal.note}</p>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      await onAddProteinLog({
                        foodName: meal.foodName,
                        serving: meal.serving,
                        proteinGrams: meal.proteinGrams,
                        calories: meal.calories,
                      });
                      onShowToast(`Logged ${meal.foodName} (+${meal.proteinGrams}g protein)`);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#0A0A0C] dark:bg-white text-white dark:text-[#0A0A0C] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
                  >
                    + Log
                  </button>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
