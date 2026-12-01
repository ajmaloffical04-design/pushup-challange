import React, { useEffect, useState } from 'react';
import {
  AlarmClock,
  Apple,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  HeartPulse,
  Moon,
  Pause,
  Play,
  Plus,
  Sparkles,
} from 'lucide-react';
import { ProteinLog, UserProfile } from '../types';

interface ThirtyDayPlanViewProps {
  profile: UserProfile;
  onAddProteinLog: (input: {
    foodName: string;
    serving: string;
    proteinGrams: number;
    calories: number;
  }) => Promise<ProteinLog>;
  onOpenReminder: () => void;
  onShowToast: (msg: string) => void;
}

type PlanSubTab = 'exercise' | 'food' | 'habits' | 'water';
type ExercisePoseId = 'reverse_plank' | 'belly_stretch' | 'yoga_pose' | 'arms_stretch';

interface RoutineExercise {
  id: ExercisePoseId;
  title: string;
  prescription: string;
  durationSec: number;
  kcalEstimate: number;
  cue: string;
}

const ROUTINE_EXERCISES: RoutineExercise[] = [
  {
    id: 'reverse_plank',
    title: 'Reverse Plank',
    prescription: '3 × 45 seconds',
    durationSec: 45,
    kcalEstimate: 18,
    cue: 'Drive hips high into a straight line, open shoulders, and squeeze glutes and posterior chain.',
  },
  {
    id: 'belly_stretch',
    title: 'Belly Stretch',
    prescription: '3 × 40 seconds',
    durationSec: 40,
    kcalEstimate: 10,
    cue: 'Press palms gently beneath shoulders, lengthen your abdomen, and relax shoulders away from ears.',
  },
  {
    id: 'yoga_pose',
    title: 'Core Boat Pose',
    prescription: '2 × 35 seconds',
    durationSec: 35,
    kcalEstimate: 16,
    cue: 'Balance on sit bones, keep chest lifted and spine neutral with arms extended forward.',
  },
  {
    id: 'arms_stretch',
    title: 'Arms & Side Stretch',
    prescription: '3 × 45 seconds',
    durationSec: 45,
    kcalEstimate: 12,
    cue: 'Open chest and lats after push-ups by extending one arm overhead while grounding your feet.',
  },
];

const DAILY_MEAL_PLAN = [
  {
    id: 'meal_1',
    slot: 'Morning Fuel',
    foodName: 'Greek Yogurt & Chia Bowl',
    serving: '200 g plain + berries',
    proteinGrams: 22,
    calories: 195,
  },
  {
    id: 'meal_2',
    slot: 'Post Push-Up Shake',
    foodName: 'Whey Isolate & Cold Water',
    serving: '1 scoop (30g)',
    proteinGrams: 25,
    calories: 120,
  },
  {
    id: 'meal_3',
    slot: 'Lean Lunch',
    foodName: 'Grilled Chicken & Greens',
    serving: '150 g chicken + salad',
    proteinGrams: 46,
    calories: 310,
  },
  {
    id: 'meal_4',
    slot: 'Light Recovery Dinner',
    foodName: 'Boiled Eggs & Spiced Lentils',
    serving: '2 eggs + 1 cup dal',
    proteinGrams: 28,
    calories: 365,
  },
];

const DEFAULT_HABITS = [
  { id: 'h_pushups', label: 'Complete daily 10-rep push-up sets' },
  { id: 'h_stretch', label: '5-minute reverse plank & mobility routine' },
  { id: 'h_protein', label: 'Hit post-workout protein within 45 mins' },
  { id: 'h_nosoda', label: 'Skip sugary soda (save 200 kcal)' },
  { id: 'h_sleep', label: 'Sleep 7.5+ hours for muscle recovery' },
];

const HEALTH_TIPS = [
  'Drinking 500 ml of water before meals naturally supports calorie control and workout stamina.',
  'Pair every 200 kcal burned in push-ups with 25g lean protein to protect muscle while leaning down.',
  'Holding a 45-second Reverse Plank opens tight push-up shoulders and balances upper-back posture.',
  'Consistent 10-rep push-up sets spread through the day beat occasional exhausting sessions.',
];

const PLAN_STORAGE_KEY = 'pushr_30day_plan_v1';

interface SavedPlanState {
  day: number;
  completedExercises: string[];
  checkedHabits: string[];
  waterGlasses: number;
  targetLossKg: number;
  lostSoFarKg: number;
  sleepHours: number;
}

function loadPlanState(): SavedPlanState {
  try {
    const raw = localStorage.getItem(PLAN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedPlanState>;
      return {
        day: Math.max(1, Math.min(30, Number(parsed.day) || 1)),
        completedExercises: Array.isArray(parsed.completedExercises) ? parsed.completedExercises : [],
        checkedHabits: Array.isArray(parsed.checkedHabits) ? parsed.checkedHabits : ['h_pushups'],
        waterGlasses: Math.max(0, Math.min(16, Number(parsed.waterGlasses) || 4)),
        targetLossKg: Math.max(1, Math.min(30, Number(parsed.targetLossKg) || 5)),
        lostSoFarKg: Math.max(0, Math.min(30, Number(parsed.lostSoFarKg) || 1.8)),
        sleepHours: Math.max(5, Math.min(11, Number(parsed.sleepHours) || 8)),
      };
    }
  } catch {
    // fallback
  }
  return {
    day: 1,
    completedExercises: [],
    checkedHabits: ['h_pushups'],
    waterGlasses: 4,
    targetLossKg: 5,
    lostSoFarKg: 1.8,
    sleepHours: 8,
  };
}

const AnatomicalPoseIllustration: React.FC<{ pose: ExercisePoseId; compact?: boolean }> = ({
  pose,
  compact = false,
}) => {
  return (
    <svg
      viewBox="0 0 360 155"
      className={compact ? 'w-full h-20 block' : 'w-full max-w-[440px] h-auto block mx-auto'}
      role="img"
      aria-label={`${pose.replace('_', ' ')} anatomical pose illustration`}
    >
      <defs>
        <linearGradient id="poseMuscle" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#D69A8A" />
          <stop offset="55%" stopColor="#B87060" />
          <stop offset="100%" stopColor="#9A594B" />
        </linearGradient>
      </defs>

      {/* Soft Studio Floor Shadow */}
      <ellipse cx="180" cy="138" rx={compact ? 95 : 132} ry="7" className="fill-black/[0.08] dark:fill-black/45" />

      {pose === 'reverse_plank' && (
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Torso & Thighs elevated bridge */}
          <line x1="94" y1="112" x2="178" y2="68" stroke="url(#poseMuscle)" strokeWidth="22" />
          <line x1="178" y1="68" x2="262" y2="54" stroke="url(#poseMuscle)" strokeWidth="18" />
          {/* Lower leg down to foot */}
          <line x1="262" y1="54" x2="274" y2="128" stroke="url(#poseMuscle)" strokeWidth="14" />
          <line x1="274" y1="128" x2="300" y2="128" stroke="#A66557" strokeWidth="10" />
          {/* Extended arms resting / bracing */}
          <line x1="112" y1="108" x2="164" y2="126" stroke="#C58272" strokeWidth="12" />
          <line x1="164" y1="126" x2="212" y2="126" stroke="#B67262" strokeWidth="10" />
          {/* Head */}
          <circle cx="72" cy="116" r="15" fill="url(#poseMuscle)" />
          {/* Highlighted shoulder & glute activation */}
          <circle cx="108" cy="102" r="8" fill="#7C5CFF" opacity="0.55" />
          <circle cx="192" cy="68" r="9" fill="#7C5CFF" opacity="0.45" />
        </g>
      )}

      {pose === 'belly_stretch' && (
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Legs flat on mat */}
          <line x1="292" y1="126" x2="196" y2="124" stroke="url(#poseMuscle)" strokeWidth="16" />
          {/* Arched cobra torso */}
          <path d="M 196 124 Q 144 120 116 66" stroke="url(#poseMuscle)" strokeWidth="21" />
          {/* Straight supporting arms */}
          <line x1="116" y1="68" x2="112" y2="126" stroke="#B67262" strokeWidth="11" />
          <line x1="112" y1="126" x2="96" y2="126" stroke="#A66557" strokeWidth="8" />
          {/* Head lifted */}
          <circle cx="106" cy="44" r="14" fill="url(#poseMuscle)" />
          <circle cx="152" cy="108" r="9" fill="#7C5CFF" opacity="0.45" />
        </g>
      )}

      {pose === 'yoga_pose' && (
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* V-sit torso & extended legs */}
          <line x1="176" y1="120" x2="126" y2="66" stroke="url(#poseMuscle)" strokeWidth="20" />
          <line x1="176" y1="120" x2="254" y2="68" stroke="url(#poseMuscle)" strokeWidth="15" />
          {/* Arms reaching forward parallel to floor */}
          <line x1="132" y1="74" x2="216" y2="74" stroke="#B67262" strokeWidth="11" />
          {/* Head */}
          <circle cx="116" cy="48" r="14" fill="url(#poseMuscle)" />
          <circle cx="164" cy="102" r="9" fill="#7C5CFF" opacity="0.5" />
        </g>
      )}

      {pose === 'arms_stretch' && (
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Wide triangle stance legs */}
          <line x1="180" y1="84" x2="126" y2="130" stroke="url(#poseMuscle)" strokeWidth="14" />
          <line x1="180" y1="84" x2="232" y2="130" stroke="url(#poseMuscle)" strokeWidth="14" />
          {/* Side-tilted torso */}
          <line x1="180" y1="84" x2="194" y2="48" stroke="url(#poseMuscle)" strokeWidth="20" />
          {/* Overhead & grounded arms */}
          <line x1="194" y1="48" x2="196" y2="14" stroke="#B67262" strokeWidth="10" />
          <line x1="194" y1="54" x2="152" y2="116" stroke="#C58272" strokeWidth="10" />
          {/* Head */}
          <circle cx="212" cy="42" r="13" fill="url(#poseMuscle)" />
          <circle cx="194" cy="46" r="8" fill="#7C5CFF" opacity="0.5" />
        </g>
      )}
    </svg>
  );
};

export const ThirtyDayPlanView: React.FC<ThirtyDayPlanViewProps> = ({
  profile,
  onAddProteinLog,
  onOpenReminder,
  onShowToast,
}) => {
  const [plan, setPlan] = useState<SavedPlanState>(() => loadPlanState());
  const [subTab, setSubTab] = useState<PlanSubTab>('exercise');
  const [activeExerciseIdx, setActiveExerciseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(ROUTINE_EXERCISES[0].durationSec);
  const [timerRunning, setTimerRunning] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalLossInput, setGoalLossInput] = useState(String(plan.targetLossKg));
  const [lostSoFarInput, setLostSoFarInput] = useState(String(plan.lostSoFarKg));

  useEffect(() => {
    try {
      localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
    } catch {
      // ignore
    }
  }, [plan]);

  const activeExercise = ROUTINE_EXERCISES[activeExerciseIdx];

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setPlan((curr) =>
            curr.completedExercises.includes(activeExercise.id)
              ? curr
              : { ...curr, completedExercises: [...curr.completedExercises, activeExercise.id] }
          );
          onShowToast(`${activeExercise.title} completed (+${activeExercise.kcalEstimate} kcal burned)`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, activeExercise, onShowToast]);

  const selectExercise = (idx: number) => {
    setActiveExerciseIdx(idx);
    setSecondsLeft(ROUTINE_EXERCISES[idx].durationSec);
    setTimerRunning(false);
  };

  const toggleExerciseComplete = (id: string) => {
    setPlan((curr) => ({
      ...curr,
      completedExercises: curr.completedExercises.includes(id)
        ? curr.completedExercises.filter((x) => x !== id)
        : [...curr.completedExercises, id],
    }));
  };

  const toggleHabit = (id: string) => {
    setPlan((curr) => ({
      ...curr,
      checkedHabits: curr.checkedHabits.includes(id)
        ? curr.checkedHabits.filter((x) => x !== id)
        : [...curr.checkedHabits, id],
    }));
  };

  const progressRatio =
    activeExercise.durationSec > 0 ? secondsLeft / activeExercise.durationSec : 0;
  const ringCircumference = 2 * Math.PI * 22;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const goalPct = Math.min(100, Math.round((plan.lostSoFarKg / Math.max(0.5, plan.targetLossKg)) * 100));
  const arcLength = 157; // semicircle radius 50
  const arcOffset = arcLength * (1 - goalPct / 100);
  const needleAngle = -90 + (goalPct / 100) * 180;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Top Sub-Navigation & 30-Day Header */}
      <div className="rounded-[32px] bg-white/95 dark:bg-[#15161B] border border-black/[0.06] dark:border-white/[0.08] p-5 sm:p-7 shadow-xs space-y-6">
        {/* Clean Sub-Nav Bar (Exercise / Food Plan / Daily Habits / Water Intake) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div
            role="tablist"
            aria-label="30-day plan sections"
            className="grid grid-cols-4 sm:inline-flex items-center gap-1 sm:gap-6"
          >
            {[
              { id: 'exercise', label: 'Exercise' },
              { id: 'food', label: 'Food Plan' },
              { id: 'habits', label: 'Habits' },
              { id: 'water', label: 'Water' },
            ].map((tab) => {
              const active = subTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSubTab(tab.id as PlanSubTab)}
                  className={`pb-2 text-xs sm:text-sm font-semibold text-center border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'text-[#0A0A0C] dark:text-white border-[#7C5CFF]'
                      : 'text-[#8E8E93] border-transparent hover:text-[#0A0A0C] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Day Stepper */}
          <div className="flex items-center justify-between sm:justify-end gap-3">
            <span className="font-sf-mono text-xs font-semibold text-[#6E6E73] dark:text-[#9898A0] tabular-nums">
              Day {plan.day} of 30
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlan((p) => ({ ...p, day: Math.max(1, p.day - 1) }))}
                aria-label="Previous day"
                className="w-9 h-9 rounded-xl bg-[#F5F5F7] dark:bg-[#22232B] flex items-center justify-center text-[#0A0A0C] dark:text-white hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPlan((p) => ({ ...p, day: Math.min(30, p.day + 1) }))}
                aria-label="Next day"
                className="w-9 h-9 rounded-xl bg-[#F5F5F7] dark:bg-[#22232B] flex items-center justify-center text-[#0A0A0C] dark:text-white hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Main 2-Column Plan Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT / MAIN PANEL */}
          <div className="lg:col-span-8 space-y-6">
            <div>
              <h1 className="font-sf-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0C] dark:text-white text-balance">
                30 Days to Slim Down ({plan.targetLossKg} kg Goal)
              </h1>
              <p className="text-sm text-[#6E6E73] dark:text-[#9898A0] mt-1">
                Day {plan.day} · {plan.completedExercises.length}/{ROUTINE_EXERCISES.length} routines done · Target weight{' '}
                {Math.max(40, profile.bodyWeightKg - plan.targetLossKg)} kg
              </p>
            </div>

            {/* SUB-TAB 1: EXERCISE ROUTINE */}
            {subTab === 'exercise' && (
              <div className="space-y-6">
                {/* Circular Violet Countdown Ring + Exercise Title */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        if (secondsLeft === 0) setSecondsLeft(activeExercise.durationSec);
                        setTimerRunning((r) => !r);
                      }}
                      aria-label={timerRunning ? 'Pause exercise timer' : 'Start exercise timer'}
                      className="relative w-14 h-14 flex items-center justify-center cursor-pointer group shrink-0"
                    >
                      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 52 52">
                        <circle
                          cx="26"
                          cy="26"
                          r="22"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3.5"
                          className="text-[#7C5CFF]/15"
                        />
                        <circle
                          cx="26"
                          cy="26"
                          r="22"
                          fill="none"
                          stroke="#7C5CFF"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringOffset}
                          className="transition-all duration-300"
                        />
                      </svg>
                      <span className="absolute font-sf-mono text-xs font-bold tabular-nums text-[#0A0A0C] dark:text-white">
                        {`${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`}
                      </span>
                    </button>

                    <div>
                      <h2 className="font-sf-display text-lg font-bold text-[#0A0A0C] dark:text-white">
                        {activeExercise.title}
                      </h2>
                      <p className="text-xs text-[#6E6E73] dark:text-[#9898A0]">
                        {activeExercise.prescription} · ~{activeExercise.kcalEstimate} kcal burn
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (secondsLeft === 0) setSecondsLeft(activeExercise.durationSec);
                        setTimerRunning((r) => !r);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C5CFF] text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                    >
                      {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {timerRunning ? 'Pause' : 'Start Timer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleExerciseComplete(activeExercise.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        plan.completedExercises.includes(activeExercise.id)
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#F5F5F7] dark:bg-[#22232B] text-[#0A0A0C] dark:text-white hover:bg-black/10'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {plan.completedExercises.includes(activeExercise.id) ? 'Done' : 'Mark Done'}
                    </button>
                  </div>
                </div>

                {/* Anatomical Pose Illustration Stage */}
                <div className="rounded-3xl bg-[#FAFAFC] dark:bg-[#1B1C22] border border-black/[0.04] dark:border-white/[0.06] px-4 py-6 sm:py-8">
                  <AnatomicalPoseIllustration pose={activeExercise.id} />
                  <p className="mt-4 text-center text-xs text-[#6E6E73] dark:text-[#9898A0] max-w-md mx-auto leading-relaxed">
                    {activeExercise.cue}
                  </p>
                </div>

                {/* Segmented Step Progress Line (matching Slim Down screenshot) */}
                <div className="grid grid-cols-4 gap-2.5">
                  {ROUTINE_EXERCISES.map((ex, idx) => {
                    const isDone = plan.completedExercises.includes(ex.id);
                    const isCurrent = idx === activeExerciseIdx;
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => selectExercise(idx)}
                        aria-label={`Select ${ex.title}`}
                        className="py-1.5 cursor-pointer"
                      >
                        <div
                          className={`h-1.5 rounded-full transition-colors ${
                            isDone
                              ? 'bg-[#7C5CFF]'
                              : isCurrent
                                ? 'bg-[#7C5CFF]/55'
                                : 'bg-black/[0.08] dark:bg-white/[0.1]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* "Next" Exercise Cards */}
                <div>
                  <h3 className="font-sf-display text-sm font-bold text-[#0A0A0C] dark:text-white mb-3">
                    Next in Routine
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {ROUTINE_EXERCISES.filter((_, idx) => idx !== activeExerciseIdx).map((ex) => {
                      const originalIndex = ROUTINE_EXERCISES.findIndex((item) => item.id === ex.id);
                      const isDone = plan.completedExercises.includes(ex.id);
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => selectExercise(originalIndex)}
                          className="text-left rounded-2xl bg-[#F8F8FB] dark:bg-[#1C1D24] border border-black/[0.05] dark:border-white/[0.07] p-3.5 hover:border-[#7C5CFF]/50 transition-colors cursor-pointer"
                        >
                          <AnatomicalPoseIllustration pose={ex.id} compact />
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#0A0A0C] dark:text-white truncate">
                              {ex.title}
                            </p>
                            {isDone && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-[#6E6E73] dark:text-[#9898A0] mt-0.5">
                            {ex.prescription}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* SUB-TAB 2: HIGH-PROTEIN SLIM-DOWN FOOD PLAN */}
            {subTab === 'food' && (
              <div className="space-y-3">
                {DAILY_MEAL_PLAN.map((meal) => (
                  <div
                    key={meal.id}
                    className="rounded-2xl bg-[#F8F8FB] dark:bg-[#1C1D24] border border-black/[0.05] dark:border-white/[0.07] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#7C5CFF]">{meal.slot}</p>
                      <p className="font-sf-display text-sm font-bold text-[#0A0A0C] dark:text-white mt-0.5">
                        {meal.foodName}
                      </p>
                      <p className="text-xs text-[#6E6E73] dark:text-[#9898A0] tabular-nums mt-0.5">
                        {meal.serving} · {meal.proteinGrams}g protein · {meal.calories} kcal
                      </p>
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
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#0A0A0C] dark:bg-white text-white dark:text-[#0A0A0C] text-xs font-semibold hover:opacity-90 transition-opacity shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Log to Daily Protein
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* SUB-TAB 3: DAILY HABITS */}
            {subTab === 'habits' && (
              <div className="space-y-2.5">
                {DEFAULT_HABITS.map((habit) => {
                  const checked = plan.checkedHabits.includes(habit.id);
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => toggleHabit(habit.id)}
                      className="w-full text-left rounded-2xl bg-[#F8F8FB] dark:bg-[#1C1D24] border border-black/[0.05] dark:border-white/[0.07] px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <span
                        className={`text-sm font-medium ${
                          checked
                            ? 'line-through text-[#8E8E93]'
                            : 'text-[#0A0A0C] dark:text-white'
                        }`}
                      >
                        {habit.label}
                      </span>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-[#7C5CFF] text-white'
                            : 'border border-black/20 dark:border-white/25'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* SUB-TAB 4: WATER INTAKE */}
            {subTab === 'water' && (
              <div className="rounded-3xl bg-[#F5F9FF] dark:bg-[#18202C] border border-sky-500/15 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                      Hydration Target
                    </p>
                    <p className="font-sf-display text-2xl font-bold tabular-nums text-[#0A0A0C] dark:text-white mt-0.5">
                      {plan.waterGlasses} / 8 glasses{' '}
                      <span className="text-sm font-normal text-[#6E6E73] dark:text-[#9898A0]">
                        ({(plan.waterGlasses * 0.3).toFixed(1)} L)
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPlan((p) => ({ ...p, waterGlasses: Math.min(12, p.waterGlasses + 1) }))
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Glass
                  </button>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {Array.from({ length: 8 }).map((_, idx) => {
                    const filled = idx < plan.waterGlasses;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPlan((p) => ({ ...p, waterGlasses: idx + 1 }))}
                        aria-label={`Set water intake to ${idx + 1} glasses`}
                        className={`h-14 rounded-2xl flex flex-col items-center justify-center transition-all cursor-pointer ${
                          filled
                            ? 'bg-sky-500 text-white shadow-xs'
                            : 'bg-white/80 dark:bg-white/5 text-sky-600/50 border border-sky-500/15'
                        }`}
                      >
                        <Droplets className="w-4 h-4" />
                        <span className="text-[10px] font-sf-mono mt-0.5">{idx + 1}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT SIDEBAR: 6 Pastel Routine Cards + Weight Loss Goal Semicircle Gauge */}
          <aside className="lg:col-span-4 space-y-5">
            {/* 6 Pastel Feature Tiles (2×3 Grid matching Slim Down screenshot) */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onOpenReminder}
                className="text-left rounded-2xl p-4 bg-[#EBF9EE] dark:bg-emerald-950/40 border border-emerald-500/15 hover:scale-[1.01] transition-transform cursor-pointer min-h-[92px] flex flex-col justify-between"
              >
                <AlarmClock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="text-xs font-bold text-[#0A0A0C] dark:text-white">Wake Up Alarm</p>
                  <p className="text-[11px] text-emerald-800/75 dark:text-emerald-300/80 tabular-nums">
                    {profile.reminderEnabled ? profile.reminderTime : 'Set time'}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setPlan((p) => ({ ...p, sleepHours: p.sleepHours >= 9 ? 7 : p.sleepHours + 0.5 }))
                }
                className="text-left rounded-2xl p-4 bg-[#EAF6FC] dark:bg-sky-950/40 border border-sky-500/15 hover:scale-[1.01] transition-transform cursor-pointer min-h-[92px] flex flex-col justify-between"
              >
                <Moon className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <div>
                  <p className="text-xs font-bold text-[#0A0A0C] dark:text-white">Sleep Schedule</p>
                  <p className="text-[11px] text-sky-800/75 dark:text-sky-300/80 tabular-nums">
                    {plan.sleepHours}h nightly target
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSubTab('food')}
                className="text-left rounded-2xl p-4 bg-[#F1EEFD] dark:bg-violet-950/40 border border-violet-500/15 hover:scale-[1.01] transition-transform cursor-pointer min-h-[92px] flex flex-col justify-between"
              >
                <Apple className="w-5 h-5 text-[#7C5CFF] dark:text-violet-400" />
                <div>
                  <p className="text-xs font-bold text-[#0A0A0C] dark:text-white">Healthy Diet Plan</p>
                  <p className="text-[11px] text-violet-900/70 dark:text-violet-300/80">
                    4 high-protein meals
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSubTab('habits')}
                className="text-left rounded-2xl p-4 bg-[#FFF1EB] dark:bg-orange-950/40 border border-orange-500/15 hover:scale-[1.01] transition-transform cursor-pointer min-h-[92px] flex flex-col justify-between"
              >
                <HeartPulse className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                <div>
                  <p className="text-xs font-bold text-[#0A0A0C] dark:text-white">Habit Tracker</p>
                  <p className="text-[11px] text-orange-900/70 dark:text-orange-300/80 tabular-nums">
                    {plan.checkedHabits.length}/{DEFAULT_HABITS.length} checked today
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSubTab('water')}
                className="text-left rounded-2xl p-4 bg-[#EDF4FF] dark:bg-blue-950/40 border border-blue-500/15 hover:scale-[1.01] transition-transform cursor-pointer min-h-[92px] flex flex-col justify-between"
              >
                <Droplets className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <div>
                  <p className="text-xs font-bold text-[#0A0A0C] dark:text-white">Water Intake</p>
                  <p className="text-[11px] text-blue-900/70 dark:text-blue-300/80 tabular-nums">
                    {plan.waterGlasses} / 8 glasses
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextIdx = (tipIndex + 1) % HEALTH_TIPS.length;
                  setTipIndex(nextIdx);
                  onShowToast(HEALTH_TIPS[nextIdx]);
                }}
                className="text-left rounded-2xl p-4 bg-[#E9FAF7] dark:bg-teal-950/40 border border-teal-500/15 hover:scale-[1.01] transition-transform cursor-pointer min-h-[92px] flex flex-col justify-between"
              >
                <Sparkles className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                <div>
                  <p className="text-xs font-bold text-[#0A0A0C] dark:text-white">Health Tips</p>
                  <p className="text-[11px] text-teal-900/70 dark:text-teal-300/80">
                    Tap for tip #{tipIndex + 1}
                  </p>
                </div>
              </button>
            </div>

            {/* Weight Loss Goal Semicircle Gauge Card (matching bottom-right of Slim Down screenshot) */}
            <div className="rounded-3xl bg-[#F8F8FB] dark:bg-[#1B1C22] border border-black/[0.06] dark:border-white/[0.08] p-5 text-center">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold text-[#0A0A0C] dark:text-white">
                  Weight Loss Goal
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setGoalLossInput(String(plan.targetLossKg));
                    setLostSoFarInput(String(plan.lostSoFarKg));
                    setEditingGoal((v) => !v);
                  }}
                  className="text-[11px] font-semibold text-[#7C5CFF] hover:underline cursor-pointer"
                >
                  {editingGoal ? 'Close' : 'Edit'}
                </button>
              </div>

              <p className="font-sf-display text-lg font-bold tabular-nums text-[#0A0A0C] dark:text-white">
                {plan.targetLossKg} kg{' '}
                <span className="text-sm font-medium text-[#8E8E93]">
                  / {plan.lostSoFarKg.toFixed(1)} kg lost
                </span>
              </p>

              {/* Semicircle Progress Dial */}
              <div className="mt-2 flex justify-center">
                <svg viewBox="0 0 140 82" className="w-44 h-24 block" aria-hidden="true">
                  {/* Track */}
                  <path
                    d="M 20 72 A 50 50 0 0 1 120 72"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="14"
                    strokeLinecap="round"
                    className="text-black/[0.08] dark:text-white/[0.1]"
                  />
                  {/* Active Violet Arc */}
                  <path
                    d="M 20 72 A 50 50 0 0 1 120 72"
                    fill="none"
                    stroke="#7C5CFF"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={arcLength}
                    strokeDashoffset={arcOffset}
                    className="transition-all duration-300"
                  />
                  {/* Pointer Needle */}
                  <g transform={`translate(70, 72) rotate(${needleAngle})`}>
                    <line x1="0" y1="0" x2="0" y2="-28" stroke="#7C5CFF" strokeWidth="2.5" strokeLinecap="round" />
                    <circle cx="0" cy="0" r="4" fill="#7C5CFF" />
                  </g>
                </svg>
              </div>

              {editingGoal && (
                <div className="mt-3 grid grid-cols-2 gap-2 text-left">
                  <div>
                    <label htmlFor="goal-loss-kg" className="block text-[10px] text-[#6E6E73] mb-1">
                      Target Loss (kg)
                    </label>
                    <input
                      id="goal-loss-kg"
                      type="number"
                      step="0.5"
                      min={1}
                      max={30}
                      value={goalLossInput}
                      onChange={(e) => setGoalLossInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#24262F] text-xs font-semibold tabular-nums text-[#0A0A0C] dark:text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="lost-so-far-kg" className="block text-[10px] text-[#6E6E73] mb-1">
                      Lost So Far (kg)
                    </label>
                    <input
                      id="lost-so-far-kg"
                      type="number"
                      step="0.1"
                      min={0}
                      max={30}
                      value={lostSoFarInput}
                      onChange={(e) => setLostSoFarInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#24262F] text-xs font-semibold tabular-nums text-[#0A0A0C] dark:text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPlan((p) => ({
                        ...p,
                        targetLossKg: Math.max(1, Number(goalLossInput) || 5),
                        lostSoFarKg: Math.max(0, Number(lostSoFarInput) || 0),
                      }));
                      setEditingGoal(false);
                    }}
                    className="col-span-2 py-2 rounded-xl bg-[#7C5CFF] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Goal
                  </button>
                </div>
              )}

              <div className="mt-3 rounded-xl bg-[#E9FAF7] dark:bg-teal-950/40 px-3 py-2 text-[11px] font-medium text-teal-800 dark:text-teal-300">
                Good work — {goalPct}% on track toward your {plan.targetLossKg} kg goal
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
