import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, SlidersHorizontal } from 'lucide-react';
import {
  ActivityLevel,
  getPastDateKeys,
  GoalMode,
  ProteinLog,
  PUSH_UP_VARIATIONS,
  PushUpType,
  UserProfile,
  WorkoutSet,
} from '../types';

interface BodyAnalysisViewProps {
  athleteName: string;
  profile: UserProfile;
  workoutSets: WorkoutSet[];
  proteinLogs: ProteinLog[];
  onUpdateTargets: (updates: {
    dailyRepGoal: number;
    dailyProteinGoal: number;
    bodyWeightKg: number;
  }) => Promise<void>;
  onUpdateAthleteProfile?: (updates: {
    displayName: string;
    heightCm: number;
    bodyWeightKg: number;
    age: number;
    activityLevel: ActivityLevel;
    goalMode: GoalMode;
  }) => Promise<void>;
  onTrainMuscle: (type: PushUpType) => void;
}

type MuscleHotspotId = 'shoulder' | 'chest' | 'bicep' | 'tricep' | 'wings' | 'core';

interface HotspotConfig {
  id: MuscleHotspotId;
  label: string;
  subtitle: string;
  mappedPushUp: PushUpType;
  x: number; // percentage on anatomical canvas
  y: number;
  sparkline: number[];
}

const HOTSPOTS: HotspotConfig[] = [
  {
    id: 'shoulder',
    label: 'Deltoids',
    subtitle: 'Pike Push-Up Focus',
    mappedPushUp: 'shoulder',
    x: 34,
    y: 34,
    sparkline: [32, 46, 40, 62, 54, 78, 65, 84, 72, 90],
  },
  {
    id: 'chest',
    label: 'Pectorals & Heart',
    subtitle: 'Cardio & Press Output',
    mappedPushUp: 'wings',
    x: 56,
    y: 38,
    sparkline: [48, 52, 80, 34, 62, 74, 44, 86, 58, 76],
  },
  {
    id: 'bicep',
    label: 'Biceps Brachii',
    subtitle: 'Reverse-Grip Tension',
    mappedPushUp: 'bicep',
    x: 26,
    y: 52,
    sparkline: [28, 38, 45, 42, 60, 56, 70, 68, 76, 82],
  },
  {
    id: 'tricep',
    label: 'Triceps Brachii',
    subtitle: 'Diamond Lockout Power',
    mappedPushUp: 'tricep',
    x: 73,
    y: 52,
    sparkline: [35, 50, 44, 68, 62, 80, 74, 88, 82, 92],
  },
  {
    id: 'wings',
    label: 'Latissimus (Wings)',
    subtitle: 'Wide-Grip Expansion',
    mappedPushUp: 'wings',
    x: 66,
    y: 48,
    sparkline: [40, 48, 58, 54, 72, 66, 82, 78, 88, 94],
  },
  {
    id: 'core',
    label: 'Core & Plank Stability',
    subtitle: 'Isometric Bracing',
    mappedPushUp: 'tricep',
    x: 50,
    y: 65,
    sparkline: [45, 50, 55, 52, 64, 68, 66, 75, 78, 85],
  },
];

const HEIGHT_STORAGE_KEY = 'pushr_body_height_cm_v1';

function buildSparklinePoints(values: number[], width: number, height: number): string {
  if (values.length === 0) return '';
  const max = Math.max(...values, 100);
  const min = Math.min(...values, 0);
  const span = Math.max(1, max - min);
  return values
    .map((v, idx) => {
      const x = (idx / Math.max(1, values.length - 1)) * width;
      const y = height - ((v - min) / span) * (height - 8) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export const BodyAnalysisView: React.FC<BodyAnalysisViewProps> = ({
  athleteName,
  profile,
  workoutSets,
  proteinLogs,
  onUpdateTargets,
  onUpdateAthleteProfile,
  onTrainMuscle,
}) => {
  const [heightCm, setHeightCm] = useState<number>(() => profile.heightCm || 181);

  useEffect(() => {
    if (profile.heightCm) {
      setHeightCm(profile.heightCm);
      setHeightInput(String(profile.heightCm));
    }
  }, [profile.heightCm]);

  useEffect(() => {
    setWeightInput(String(profile.bodyWeightKg));
  }, [profile.bodyWeightKg]);

  const [zoom, setZoom] = useState<number>(1);
  const [activeHotspotId, setActiveHotspotId] = useState<MuscleHotspotId>('chest');
  const [editingMetrics, setEditingMetrics] = useState(false);
  const [heightInput, setHeightInput] = useState(String(profile.heightCm || 181));
  const [weightInput, setWeightInput] = useState(String(profile.bodyWeightKg));

  const last7Keys = useMemo(() => new Set(getPastDateKeys(7)), []);

  const muscleMetrics = useMemo(() => {
    const recentSets = workoutSets.filter((s) => last7Keys.has(s.dateKey));
    const recentProtein = proteinLogs.filter((p) => last7Keys.has(p.dateKey));

    const repsByType: Record<PushUpType, number> = {
      shoulder: 0,
      bicep: 0,
      tricep: 0,
      wings: 0,
    };

    let totalReps7d = 0;
    let totalKcal7d = 0;

    for (const s of recentSets) {
      totalReps7d += s.reps;
      totalKcal7d += s.caloriesBurned;
      if (repsByType[s.pushUpType] !== undefined) {
        repsByType[s.pushUpType] += s.reps;
      }
    }

    const totalProtein7d = recentProtein.reduce((sum, p) => sum + p.proteinGrams, 0);
    const activeDays = new Set(recentSets.map((s) => s.dateKey)).size;

    const scoreFor = (reps: number) => Math.min(100, Math.max(24, Math.round(30 + (reps / 120) * 70)));

    const shoulderScore = scoreFor(repsByType.shoulder);
    const bicepScore = scoreFor(repsByType.bicep);
    const tricepScore = scoreFor(repsByType.tricep);
    const wingsScore = scoreFor(repsByType.wings);
    const chestScore = Math.min(100, Math.max(40, Math.round(38 + (totalReps7d / 300) * 62)));
    const coreScore = Math.min(100, Math.max(45, Math.round(45 + (activeDays / 7) * 55)));

    return {
      repsByType,
      totalReps7d,
      totalKcal7d,
      totalProtein7d,
      activeDays,
      scores: {
        shoulder: shoulderScore,
        chest: chestScore,
        bicep: bicepScore,
        tricep: tricepScore,
        wings: wingsScore,
        core: coreScore,
      },
    };
  }, [workoutSets, proteinLogs, last7Keys]);

  const bmi = useMemo(() => {
    const hMeters = heightCm / 100;
    return hMeters > 0 ? profile.bodyWeightKg / (hMeters * hMeters) : 22.5;
  }, [heightCm, profile.bodyWeightKg]);

  const bmiCategory =
    bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy Lean' : bmi < 30 ? 'Athletic / Over' : 'High BMI';

  const activeHotspot = HOTSPOTS.find((h) => h.id === activeHotspotId) || HOTSPOTS[1];
  const activeScore = muscleMetrics.scores[activeHotspot.id];

  const handleSaveMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    const clampedH = Math.max(100, Math.min(240, Math.round(Number(heightInput) || heightCm)));
    const clampedW = Math.max(30, Math.min(250, Math.round(Number(weightInput) || profile.bodyWeightKg)));
    setHeightCm(clampedH);
    try {
      localStorage.setItem(HEIGHT_STORAGE_KEY, String(clampedH));
    } catch {
      // ignore
    }
    if (onUpdateAthleteProfile) {
      await onUpdateAthleteProfile({
        displayName: profile.displayName || athleteName || 'Ajmal',
        heightCm: clampedH,
        bodyWeightKg: clampedW,
        age: profile.age || 24,
        activityLevel: profile.activityLevel || 'active',
        goalMode: profile.goalMode || 'maintain',
      });
    } else {
      await onUpdateTargets({
        dailyRepGoal: profile.dailyRepGoal,
        dailyProteinGoal: profile.dailyProteinGoal,
        bodyWeightKg: clampedW,
      });
    }
    setEditingMetrics(false);
  };

  // Ruler marks centered around user's height
  const rulerMarks = [205, 200, 195, 190, 185, 180, 175, 170, 165];

  const vitalWaveCards = [
    {
      label: 'Readiness',
      value: `${muscleMetrics.scores.chest}%`,
      color: '#1F6F5B',
      data: [40, 44, 38, 78, 22, 62, 48, 52, 74, 42, 50],
    },
    {
      label: 'Burn Pace',
      value: `${Math.round(muscleMetrics.totalKcal7d)} kcal`,
      color: '#D97706',
      data: [35, 52, 48, 70, 42, 68, 54, 76, 60, 82, 66],
    },
    {
      label: 'Protein Fuel',
      value: `${Math.round(muscleMetrics.totalProtein7d / Math.max(1, muscleMetrics.activeDays || 1))}g/d`,
      color: '#2563EB',
      data: [44, 48, 66, 36, 72, 50, 58, 78, 46, 62, 56],
    },
    {
      label: 'Weekly Vol',
      value: `${muscleMetrics.totalReps7d} reps`,
      color: '#DC2626',
      data: [30, 46, 34, 84, 28, 74, 44, 80, 52, 68, 58],
    },
  ];

  const compositionRows = [
    { label: 'Shoulders', value: `${muscleMetrics.scores.shoulder}%`, detail: `${muscleMetrics.repsByType.shoulder} reps`, color: '#E53935' },
    { label: 'Biceps', value: `${muscleMetrics.scores.bicep}%`, detail: `${muscleMetrics.repsByType.bicep} reps`, color: '#EA580C' },
    { label: 'Triceps', value: `${muscleMetrics.scores.tricep}%`, detail: `${muscleMetrics.repsByType.tricep} reps`, color: '#2563EB' },
    { label: 'Wings (Lats)', value: `${muscleMetrics.scores.wings}%`, detail: `${muscleMetrics.repsByType.wings} reps`, color: '#0D9488' },
    { label: 'Core Stability', value: `${muscleMetrics.scores.core}%`, detail: `${muscleMetrics.activeDays}/7 days`, color: '#1F6F5B' },
    { label: 'Body Mass Index', value: bmi.toFixed(1), detail: bmiCategory, color: '#52525B' },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0]">
            Pushr Diagnostics · Body Analysis
          </p>
          <h1 className="font-sf-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0C] dark:text-white mt-0.5">
            Upper-Body Muscle & Biometrics
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setHeightInput(String(heightCm));
            setWeightInput(String(profile.bodyWeightKg));
            setEditingMetrics((v) => !v);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/90 dark:bg-[#19191E] border border-black/[0.08] dark:border-white/[0.09] text-xs font-semibold text-[#0A0A0C] dark:text-white hover:bg-white dark:hover:bg-[#222228] transition-colors self-start sm:self-auto cursor-pointer whitespace-nowrap"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Edit Body Metrics ({heightCm} cm · {profile.bodyWeightKg} kg)
        </button>
      </div>

      {editingMetrics && (
        <form
          onSubmit={handleSaveMetrics}
          className="rounded-3xl bg-white dark:bg-[#17171B] border border-black/[0.08] dark:border-white/[0.09] p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
        >
          <div>
            <label htmlFor="body-height-input" className="block text-xs font-medium text-[#6E6E73] dark:text-[#9898A0] mb-1.5">
              Body Height (cm)
            </label>
            <input
              id="body-height-input"
              type="number"
              min={140}
              max={220}
              value={heightInput}
              onChange={(e) => setHeightInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#222228] text-sm font-semibold tabular-nums text-[#0A0A0C] dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="body-weight-analysis" className="block text-xs font-medium text-[#6E6E73] dark:text-[#9898A0] mb-1.5">
              Body Weight (kg)
            </label>
            <input
              id="body-weight-analysis"
              type="number"
              min={30}
              max={250}
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#222228] text-sm font-semibold tabular-nums text-[#0A0A0C] dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="py-2.5 px-5 rounded-xl bg-[#1F4239] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Update Biometrics
          </button>
        </form>
      )}

      {/* Main 2-Column Split matching Body Analysis Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        {/* LEFT COLUMN: Interactive Anatomical Muscle Studio + Height Ruler */}
        <section
          aria-label="Interactive Anatomical Muscle Map"
          className="lg:col-span-6 relative overflow-hidden rounded-[32px] bg-white dark:bg-[#141519] border border-black/[0.07] dark:border-white/[0.08] p-5 sm:p-6 flex flex-col justify-between min-h-[490px] sm:min-h-[580px]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(120,130,130,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(120,130,130,0.06) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        >
          {/* Top Bar inside Anatomy Canvas */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#0A0A0C] dark:text-white tabular-nums">
                Body Height ({heightCm} Centimeter)
              </p>
              <p className="text-[11px] text-[#6E6E73] dark:text-[#9898A0]">
                Tap any muscle node to inspect readiness
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.18, Number((z + 0.08).toFixed(2))))}
                aria-label="Zoom in anatomy view"
                className="w-9 h-9 rounded-full bg-white/90 dark:bg-[#22242A] border border-black/10 dark:border-white/10 flex items-center justify-center text-[#0A0A0C] dark:text-white hover:bg-[#F5F5F7] dark:hover:bg-[#2B2D35] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.92, Number((z - 0.08).toFixed(2))))}
                aria-label="Zoom out anatomy view"
                className="w-9 h-9 rounded-full bg-white/90 dark:bg-[#22242A] border border-black/10 dark:border-white/10 flex items-center justify-center text-[#0A0A0C] dark:text-white hover:bg-[#F5F5F7] dark:hover:bg-[#2B2D35] transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center Viewport: Left Height Scale + Sculpted Anatomical SVG Figure + Floating Callout */}
          <div className="relative flex-1 flex items-center justify-center my-3">
            {/* Vertical Height Ruler (Left Edge) */}
            <div
              aria-hidden="true"
              className="hidden sm:flex flex-col justify-between h-[370px] absolute left-0 top-1/2 -translate-y-1/2 select-none"
            >
              {rulerMarks.map((cm) => {
                const isClose = Math.abs(cm - heightCm) <= 3;
                return (
                  <div key={cm} className="flex items-center gap-2">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isClose ? 'bg-[#1F4239] dark:bg-emerald-400 scale-125' : 'bg-black/20 dark:bg-white/20'
                      }`}
                    />
                    <span
                      className={`font-sf-mono text-[10px] tabular-nums ${
                        isClose
                          ? 'font-bold text-[#0A0A0C] dark:text-white'
                          : 'text-[#8E8E93] dark:text-[#63636A]'
                      }`}
                    >
                      {cm} cm
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Anatomical Upper-Body Muscle Map */}
            <div
              className="relative w-[260px] sm:w-[300px] h-[380px] sm:h-[410px] transition-transform duration-200 ease-out"
              style={{ transform: `scale(${zoom})` }}
            >
              <svg
                viewBox="0 0 300 410"
                className="w-full h-full block"
                role="img"
                aria-label="Upper-body anatomical muscle diagram"
              >
                <defs>
                  <linearGradient id="muscleBase" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D69F8F" />
                    <stop offset="55%" stopColor="#BC7868" />
                    <stop offset="100%" stopColor="#9C5D50" />
                  </linearGradient>
                  <linearGradient id="muscleActive" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#EF4444" />
                    <stop offset="100%" stopColor="#B91C1C" />
                  </linearGradient>
                  <linearGradient id="tendonSheen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F3E5E0" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#D9C5BE" stopOpacity="0.85" />
                  </linearGradient>
                </defs>

                {/* Head & Neck */}
                <ellipse cx="150" cy="48" rx="23" ry="30" fill="url(#muscleBase)" />
                <path d="M136 74 L132 104 L168 104 L164 74 Z" fill="url(#muscleBase)" opacity="0.92" />
                {/* Trapezius */}
                <path d="M132 98 Q112 106 88 122 L126 126 Z" fill="url(#muscleBase)" opacity="0.88" />
                <path d="M168 98 Q188 106 212 122 L174 126 Z" fill="url(#muscleBase)" opacity="0.88" />

                {/* Left & Right Deltoids (Shoulders) */}
                <path
                  d="M90 120 C72 124 64 146 70 168 C82 170 96 158 104 142 Z"
                  fill={activeHotspotId === 'shoulder' ? 'url(#muscleActive)' : 'url(#muscleBase)'}
                  className="transition-colors duration-200 cursor-pointer"
                  onClick={() => setActiveHotspotId('shoulder')}
                />
                <path
                  d="M210 120 C228 124 236 146 230 168 C218 170 204 158 196 142 Z"
                  fill={activeHotspotId === 'shoulder' ? 'url(#muscleActive)' : 'url(#muscleBase)'}
                  className="transition-colors duration-200 cursor-pointer"
                  onClick={() => setActiveHotspotId('shoulder')}
                />

                {/* Left & Right Pectorals (Chest) */}
                <path
                  d="M148 122 L104 124 C98 144 102 168 124 176 L148 174 Z"
                  fill={activeHotspotId === 'chest' ? 'url(#muscleActive)' : 'url(#muscleBase)'}
                  className="transition-colors duration-200 cursor-pointer"
                  onClick={() => setActiveHotspotId('chest')}
                />
                <path
                  d="M152 122 L196 124 C202 144 198 168 176 176 L152 174 Z"
                  fill={activeHotspotId === 'chest' ? 'url(#muscleActive)' : 'url(#muscleBase)'}
                  className="transition-colors duration-200 cursor-pointer"
                  onClick={() => setActiveHotspotId('chest')}
                />

                {/* Latissimus Dorsi (Wings flaring behind ribcage) */}
                <path
                  d="M104 170 L94 214 L112 240 L122 184 Z"
                  fill={activeHotspotId === 'wings' ? 'url(#muscleActive)' : '#A46457'}
                  className="transition-colors duration-200 cursor-pointer"
                  onClick={() => setActiveHotspotId('wings')}
                />
                <path
                  d="M196 170 L206 214 L188 240 L178 184 Z"
                  fill={activeHotspotId === 'wings' ? 'url(#muscleActive)' : '#A46457'}
                  className="transition-colors duration-200 cursor-pointer"
                  onClick={() => setActiveHotspotId('wings')}
                />

                {/* Left Arm — Biceps & Forearm */}
                <path
                  d="M72 168 C64 196 64 224 72 246 L94 242 C98 218 96 190 92 168 Z"
                  fill={activeHotspotId === 'bicep' ? 'url(#muscleActive)' : 'url(#muscleBase)'}
                  className="transition-colors duration-200 cursor-pointer"
                  onClick={() => setActiveHotspotId('bicep')}
                />
                <path d="M70 248 C62 284 54 322 50 356 L68 358 C78 322 88 286 94 246 Z" fill="url(#muscleBase)" opacity="0.88" />

                {/* Right Arm — Triceps & Forearm */}
                <path
                  d="M228 168 C236 196 236 224 228 246 L206 242 C202 218 204 190 208 168 Z"
                  fill={activeHotspotId === 'tricep' ? 'url(#muscleActive)' : 'url(#muscleBase)'}
                  className="transition-colors duration-200 cursor-pointer"
                  onClick={() => setActiveHotspotId('tricep')}
                />
                <path d="M230 248 C238 284 246 322 250 356 L232 358 C222 322 212 286 206 246 Z" fill="url(#muscleBase)" opacity="0.88" />

                {/* Core / Rectus Abdominis + Obliques */}
                <rect x="116" y="182" width="68" height="114" rx="18" fill="url(#tendonSheen)" />
                <g
                  fill={activeHotspotId === 'core' ? 'url(#muscleActive)' : 'url(#muscleBase)'}
                  opacity="0.9"
                  className="cursor-pointer transition-colors duration-200"
                  onClick={() => setActiveHotspotId('core')}
                >
                  <rect x="128" y="190" width="19" height="22" rx="6" />
                  <rect x="153" y="190" width="19" height="22" rx="6" />
                  <rect x="128" y="218" width="19" height="22" rx="6" />
                  <rect x="153" y="218" width="19" height="22" rx="6" />
                  <rect x="129" y="246" width="18" height="22" rx="6" />
                  <rect x="153" y="246" width="18" height="22" rx="6" />
                  <path d="M132 274 L147 274 L147 294 L138 294 Z" />
                  <path d="M153 274 L168 274 L162 294 L153 294 Z" />
                </g>

                {/* Pelvis / Upper Quads */}
                <path d="M114 302 L186 302 L192 388 L156 388 L150 340 L144 388 L108 388 Z" fill="url(#muscleBase)" opacity="0.85" />

                {/* Subtle 360 waist orbit line */}
                <ellipse
                  cx="150"
                  cy="296"
                  rx="78"
                  ry="11"
                  fill="none"
                  stroke="currentColor"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                  className="text-black/20 dark:text-white/20"
                />
              </svg>

              {/* Clickable Anatomical Hotspot Dots */}
              {HOTSPOTS.map((spot) => {
                const selected = spot.id === activeHotspotId;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setActiveHotspotId(spot.id)}
                    aria-label={`Inspect ${spot.label}`}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                      selected
                        ? 'bg-[#1F4239] ring-4 ring-[#1F4239]/25 scale-115'
                        : 'bg-white/95 border-2 border-[#1F4239]/60 hover:scale-110'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        selected ? 'bg-emerald-300' : 'bg-[#1F4239]'
                      }`}
                    />
                  </button>
                );
              })}

              {/* Floating Dark-Emerald Callout Card (like Archealth Heartbeat widget) */}
              <div className="absolute right-0 sm:-right-4 top-6 w-[156px] rounded-2xl bg-white/95 dark:bg-[#1C1E24]/95 border border-black/10 dark:border-white/10 shadow-xl p-2.5 backdrop-blur-md">
                <div className="flex items-center justify-between gap-1.5 mb-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#0A0A0C] dark:text-white truncate">
                      {activeHotspot.label}
                    </p>
                    <p className="text-[10px] text-[#6E6E73] dark:text-[#9898A0] tabular-nums">
                      Score: {activeScore}%
                    </p>
                  </div>
                </div>
                <div className="rounded-xl bg-[#1F4239] p-2">
                  <svg viewBox="0 0 120 34" className="w-full h-8 block" aria-hidden="true">
                    <polyline
                      fill="none"
                      stroke="#D9F99D"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={buildSparklinePoints(activeHotspot.sparkline, 120, 34)}
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Muscle Selector Bar */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex flex-wrap gap-1.5">
              {HOTSPOTS.map((spot) => {
                const active = spot.id === activeHotspotId;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setActiveHotspotId(spot.id)}
                    className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#1F4239] text-white'
                        : 'bg-black/[0.05] dark:bg-white/[0.07] text-[#52525B] dark:text-[#D4D4D8] hover:bg-black/10'
                    }`}
                  >
                    {spot.label.split(' ')[0]}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onTrainMuscle(activeHotspot.mappedPushUp)}
              className="text-xs font-semibold text-[#1F4239] dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Train {PUSH_UP_VARIATIONS[activeHotspot.mappedPushUp].label} →
            </button>
          </div>
        </section>

        {/* RIGHT COLUMN: Emerald Biometric Summary + 4 Waveform Cards + Body Composition */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          {/* Deep Forest Emerald Athlete Biometrics Card (matching Archealth dark emerald panel) */}
          <div className="rounded-[28px] bg-gradient-to-br from-[#274B41] via-[#1F3F36] to-[#17302A] text-white p-5 sm:p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-emerald-200/80 font-medium">Athlete Biometrics</p>
                <h2 className="font-sf-display text-xl font-bold tracking-tight mt-0.5">
                  {athleteName}
                </h2>
              </div>
              <span className="font-sf-mono text-xs text-emerald-100/90 tabular-nums">
                BMI {bmi.toFixed(1)} · {bmiCategory}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 pt-4 border-t border-white/15">
              <div>
                <p className="text-[11px] text-emerald-200/75">Height</p>
                <p className="font-sf-display text-xl font-bold tabular-nums mt-0.5">
                  {heightCm} <span className="text-xs font-normal opacity-80">cm</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] text-emerald-200/75">Weight</p>
                <p className="font-sf-display text-xl font-bold tabular-nums mt-0.5">
                  {profile.bodyWeightKg} <span className="text-xs font-normal opacity-80">kg</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] text-emerald-200/75">Daily Goal</p>
                <p className="font-sf-display text-xl font-bold tabular-nums mt-0.5">
                  {profile.dailyRepGoal} <span className="text-xs font-normal opacity-80">reps</span>
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs text-emerald-100/80 leading-relaxed">
              Focus insight: {activeHotspot.label} ({activeHotspot.subtitle}) is at{' '}
              <strong className="text-white">{activeScore}% readiness</strong> based on your last 7 days of Pushr sessions.
            </p>
          </div>

          {/* 4 Live Waveform Metric Cards (2x2 on mobile, 4-col on sm+) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {vitalWaveCards.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl bg-white/95 dark:bg-[#17171B] border border-black/[0.06] dark:border-white/[0.08] p-3.5"
              >
                <p className="text-[11px] font-medium text-[#6E6E73] dark:text-[#9898A0] truncate">
                  {card.label}
                </p>
                <p className="font-sf-display text-sm font-bold tabular-nums text-[#0A0A0C] dark:text-white mt-0.5 truncate">
                  {card.value}
                </p>
                <svg viewBox="0 0 100 32" className="w-full h-7 mt-2 block" aria-hidden="true">
                  <polyline
                    fill="none"
                    stroke={card.color}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={buildSparklinePoints(card.data, 100, 32)}
                  />
                </svg>
              </div>
            ))}
          </div>

          {/* Body Composition & Muscle Readiness Breakdown */}
          <div className="rounded-[28px] bg-white/95 dark:bg-[#17171B] border border-black/[0.06] dark:border-white/[0.08] p-5 flex-1">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-sf-display text-base font-bold text-[#0A0A0C] dark:text-white">
                  Body Composition & Muscle Load
                </h3>
                <p className="text-xs text-[#6E6E73] dark:text-[#9898A0]">
                  7-day Pushr activation index
                </p>
              </div>
              <span className="font-sf-mono text-xs text-[#6E6E73] dark:text-[#9898A0] tabular-nums">
                {muscleMetrics.activeDays}/7 active days
              </span>
            </div>

            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
              {compositionRows.map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: row.color }}
                    />
                    <span className="text-sm font-medium text-[#0A0A0C] dark:text-white truncate">
                      {row.label}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                    <span className="font-sf-display text-sm font-bold text-[#0A0A0C] dark:text-white">
                      {row.value}
                    </span>
                    <span className="text-xs text-[#8E8E93]">{row.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
