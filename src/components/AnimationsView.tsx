import React, { useState } from 'react';
import { ArrowRight, Dumbbell, Flame, Pause, Play } from 'lucide-react';
import {
  calculateDumbbellCalories,
  calculatePushUpCalories,
  DUMBBELL_ORDER,
  DUMBBELL_VARIATIONS,
  PUSH_UP_ORDER,
  PUSH_UP_VARIATIONS,
  PushUpType,
  WorkoutMode,
} from '../types';
import { DumbbellAnimation } from './DumbbellAnimation';
import { PushUpAnimation } from './PushUpAnimation';

interface AnimationsViewProps {
  selectedType: PushUpType;
  workoutMode: WorkoutMode;
  bodyWeightKg: number;
  onChangeMode: (mode: WorkoutMode) => void;
  onSelectType: (type: PushUpType) => void;
  onStartTraining: (type: PushUpType, mode: WorkoutMode) => void;
}

const SPEED_OPTIONS = [
  { label: '0.6× Slow', value: 0.6 },
  { label: '1.0× Normal', value: 1 },
  { label: '1.4× Fast', value: 1.4 },
];

export const AnimationsView: React.FC<AnimationsViewProps> = ({
  selectedType,
  workoutMode,
  bodyWeightKg,
  onChangeMode,
  onSelectType,
  onStartTraining,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [scrubValue, setScrubValue] = useState<number | null>(null);
  const [previewWeightKg, setPreviewWeightKg] = useState<number>(7.5);

  const isDumbbell = workoutMode === 'dumbbell';
  const pushUpMeta = PUSH_UP_VARIATIONS[selectedType];
  const dumbbellMeta = DUMBBELL_VARIATIONS[selectedType];

  const order = isDumbbell ? DUMBBELL_ORDER : PUSH_UP_ORDER;
  const activeTitle = isDumbbell ? dumbbellMeta.exerciseName : pushUpMeta.variationName;
  const activeLabel = isDumbbell ? dumbbellMeta.label : pushUpMeta.label;
  const activeMuscles = isDumbbell ? dumbbellMeta.targetMuscles : pushUpMeta.targetMuscles;
  const activeSetupLabel = isDumbbell ? 'Grip & Stance' : 'Hand Placement';
  const activeSetupText = isDumbbell ? dumbbellMeta.gripAndStance : pushUpMeta.handPosition;
  const activeCues = isDumbbell ? dumbbellMeta.cues : pushUpMeta.cues;
  const activeProteinTip = isDumbbell ? dumbbellMeta.recommendedProteinTip : pushUpMeta.recommendedProteinTip;

  const sampleReps = isDumbbell ? 24 : 20; // 2 sets × 12 reps for dumbbells vs 20 reps for push-ups
  const sampleKcal = isDumbbell
    ? calculateDumbbellCalories(sampleReps, selectedType, 60000, previewWeightKg, bodyWeightKg)
    : calculatePushUpCalories(sampleReps, selectedType, 25000, bodyWeightKg);
  const repsFor200KcalCoke = Math.round(200 / Math.max(0.1, sampleKcal / sampleReps));

  return (
    <div className="space-y-6">
      {/* Header Row + Push-Up / Dumbbell Form Mode Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0]">
            Biomechanical Form Studio
          </p>
          <h1 className="font-sf-display text-3xl font-bold tracking-tight text-[#0A0A0C] dark:text-white mt-0.5 text-balance">
            {isDumbbell ? 'Dumbbell Form Animations (2 Sets)' : 'Push-Up Animations by Muscle Focus'}
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Exercise Equipment Switcher */}
          <div
            role="tablist"
            aria-label="Animation equipment category"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-full bg-black/[0.06] dark:bg-white/[0.08]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isDumbbell}
              onClick={() => {
                onChangeMode('pushup');
                setScrubValue(null);
                setIsPlaying(true);
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                !isDumbbell
                  ? 'bg-white dark:bg-[#2C2C32] text-[#0A0A0C] dark:text-white shadow-sm'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0A0A0C] dark:hover:text-white'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Push-Ups</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isDumbbell}
              onClick={() => {
                onChangeMode('dumbbell');
                setScrubValue(null);
                setIsPlaying(true);
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                isDumbbell
                  ? 'bg-[#141519] text-[#D4F51D] dark:bg-[#D4F51D] dark:text-[#0B0C0E] shadow-sm'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0A0A0C] dark:hover:text-white'
              }`}
            >
              <Dumbbell className="w-3.5 h-3.5" />
              <span>Dumbbells</span>
            </button>
          </div>

          {/* Muscle Type Switcher */}
          <div
            role="tablist"
            aria-label="Choose muscle variation"
            className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 rounded-full bg-black/[0.06] dark:bg-white/[0.08] w-full sm:w-auto"
          >
            {order.map((key) => {
              const active = key === selectedType;
              const label = isDumbbell ? DUMBBELL_VARIATIONS[key].label : PUSH_UP_VARIATIONS[key].label;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    onSelectType(key);
                    setScrubValue(null);
                    setIsPlaying(true);
                  }}
                  className={`px-2 sm:px-3.5 py-2 rounded-full text-xs font-semibold text-center transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? isDumbbell
                        ? 'bg-[#141519] text-[#D4F51D] dark:bg-[#D4F51D] dark:text-[#0B0C0E] shadow-sm'
                        : 'bg-white dark:bg-[#2C2C32] text-[#0A0A0C] dark:text-white shadow-sm'
                      : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0A0A0C] dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 2-Column Split: Large Studio Stage + Coaching & Burn Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive Animation Stage */}
        <div
          className={`lg:col-span-7 rounded-[32px] border p-6 sm:p-8 flex flex-col justify-between ${
            isDumbbell
              ? 'bg-[#141519] text-white border-white/[0.08]'
              : 'pushr-spotlight border-black/[0.08] dark:border-white/[0.08]'
          }`}
        >
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <p className={`text-xs font-medium ${isDumbbell ? 'text-[#A1A1AA]' : 'text-[#6E6E73] dark:text-[#9898A0]'}`}>
                {activeLabel} Target · {activeMuscles}
              </p>
              <h2
                className={`font-sf-display text-2xl font-bold tracking-tight mt-0.5 ${
                  isDumbbell ? 'text-white' : 'text-[#0A0A0C] dark:text-white'
                }`}
              >
                {activeTitle}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                setScrubValue(null);
                setIsPlaying((p) => !p);
              }}
              aria-label={isPlaying && scrubValue === null ? 'Pause animation' : 'Play animation'}
              className={`w-11 h-11 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0 ${
                isDumbbell
                  ? 'bg-[#D4F51D] text-[#0B0C0E]'
                  : 'pushr-pill text-[#0A0A0C] dark:text-white'
              }`}
            >
              {isPlaying && scrubValue === null ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
          </div>

          <div className="my-2">
            {isDumbbell ? (
              <DumbbellAnimation
                type={selectedType}
                weightKg={previewWeightKg}
                autoPlay={isPlaying && scrubValue === null}
                speed={speed}
                manualProgress={scrubValue}
                darkSurface
              />
            ) : (
              <PushUpAnimation
                type={selectedType}
                autoPlay={isPlaying && scrubValue === null}
                speed={speed}
                manualProgress={scrubValue}
              />
            )}
          </div>

          {/* Playback Tempo + Depth Scrubber */}
          <div
            className={`mt-5 pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              isDumbbell ? 'border-white/[0.1]' : 'border-black/[0.08] dark:border-white/[0.08]'
            }`}
          >
            <div className="flex items-center gap-1.5 flex-wrap">
              {SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setSpeed(opt.value);
                    setScrubValue(null);
                    setIsPlaying(true);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    speed === opt.value && scrubValue === null
                      ? isDumbbell
                        ? 'bg-[#D4F51D] text-[#0B0C0E] font-semibold'
                        : 'bg-[#0A0A0C] text-white dark:bg-white dark:text-[#0A0A0C]'
                      : isDumbbell
                        ? 'bg-white/[0.08] text-[#D4D4D8] hover:bg-white/[0.14]'
                        : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#52525B] dark:text-[#D4D4D8] hover:bg-black/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}

              {isDumbbell && (
                <select
                  aria-label="Preview dumbbell weight"
                  value={previewWeightKg}
                  onChange={(e) => setPreviewWeightKg(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-full bg-white/[0.08] text-xs font-semibold text-[#D4F51D] border border-white/[0.1] cursor-pointer"
                >
                  {[3, 5, 7.5, 10, 12.5, 15, 20].map((kg) => (
                    <option key={kg} value={kg} className="bg-[#141519] text-white">
                      {kg} kg
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-3 flex-1 sm:max-w-[230px]">
              <label
                htmlFor="depth-scrubber"
                className={`text-xs whitespace-nowrap ${
                  isDumbbell ? 'text-[#A1A1AA]' : 'text-[#6E6E73] dark:text-[#9898A0]'
                }`}
              >
                {isDumbbell ? 'Inspect lift' : 'Inspect depth'}
              </label>
              <input
                id="depth-scrubber"
                type="range"
                min={0}
                max={100}
                value={scrubValue !== null ? Math.round(scrubValue * 100) : 0}
                onChange={(e) => {
                  setIsPlaying(false);
                  setScrubValue(Number(e.target.value) / 100);
                }}
                className={`w-full cursor-pointer ${
                  isDumbbell ? 'accent-[#D4F51D]' : 'accent-[#0A0A0C] dark:accent-white'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Right: Biomechanical Cues, Calorie Math & Start CTA */}
        <div className="lg:col-span-5 rounded-[32px] bg-white/90 dark:bg-[#17171B]/90 border border-black/[0.06] dark:border-white/[0.08] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0]">{activeSetupLabel}</p>
              <p className="mt-1 text-sm font-semibold text-[#0A0A0C] dark:text-white leading-snug">
                {activeSetupText}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#F5F5F7] dark:bg-[#1F1F25] p-3.5">
                <p className="text-xs text-[#6E6E73] dark:text-[#9898A0]">
                  {isDumbbell ? `2 Sets (24 reps · ${previewWeightKg}kg)` : '20 Reps Burn'}
                </p>
                <p className="font-sf-display text-xl font-bold tabular-nums text-[#0A0A0C] dark:text-white mt-0.5">
                  {sampleKcal.toFixed(1)} <span className="text-xs font-medium text-[#6E6E73]">kcal</span>
                </p>
              </div>
              <div className="rounded-2xl bg-[#F5F5F7] dark:bg-[#1F1F25] p-3.5">
                <p className="text-xs text-[#6E6E73] dark:text-[#9898A0]">Burn 1 Coke (200 kcal)</p>
                <p className="font-sf-display text-xl font-bold tabular-nums text-[#E53935] mt-0.5">
                  ~{repsFor200KcalCoke} <span className="text-xs font-medium text-[#6E6E73]">reps</span>
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0] mb-2.5">
                Proper Technique Steps
              </p>
              <ol className="space-y-2.5">
                {activeCues.map((cue, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-[#3A3A40] dark:text-[#D4D4D8] leading-relaxed">
                    <span className="font-sf-mono text-xs font-semibold text-[#6E6E73] dark:text-[#8E8E93] mt-0.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{cue}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
              <p className="text-xs font-medium text-[#6E6E73] dark:text-[#9898A0]">
                Post-Set Protein Pairing
              </p>
              <p className="mt-1 text-xs text-[#3A3A40] dark:text-[#D4D4D8] leading-relaxed">
                {activeProteinTip}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onStartTraining(selectedType, workoutMode)}
            className={`w-full py-3.5 px-5 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer ${
              isDumbbell
                ? 'bg-[#141519] text-[#D4F51D] dark:bg-[#D4F51D] dark:text-[#0B0C0E]'
                : 'bg-[#0A0A0C] dark:bg-white text-white dark:text-[#0A0A0C]'
            }`}
          >
            <span>
              {isDumbbell
                ? `Start 2 Sets · Dumbbell ${activeLabel}`
                : `Train ${activeLabel} in Timer Studio`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* All 4 Variations Side-by-Side Quick Switcher Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {order.map((typeKey) => {
          const active = typeKey === selectedType;
          const label = isDumbbell ? DUMBBELL_VARIATIONS[typeKey].label : PUSH_UP_VARIATIONS[typeKey].label;
          const name = isDumbbell
            ? DUMBBELL_VARIATIONS[typeKey].exerciseName
            : PUSH_UP_VARIATIONS[typeKey].variationName;
          const muscles = isDumbbell
            ? DUMBBELL_VARIATIONS[typeKey].targetMuscles
            : PUSH_UP_VARIATIONS[typeKey].targetMuscles;
          return (
            <button
              key={typeKey}
              type="button"
              onClick={() => {
                onSelectType(typeKey);
                setScrubValue(null);
                setIsPlaying(true);
              }}
              className={`text-left rounded-3xl p-4 border transition-all cursor-pointer ${
                isDumbbell
                  ? active
                    ? 'bg-[#141519] text-white border-[#D4F51D] shadow-sm'
                    : 'bg-[#141519]/90 text-white border-white/[0.08] hover:border-white/25'
                  : active
                    ? 'bg-white dark:bg-[#1C1C22] border-[#0A0A0C] dark:border-white shadow-sm'
                    : 'bg-white/75 dark:bg-[#151519] border-black/[0.06] dark:border-white/[0.07] hover:bg-white dark:hover:bg-[#1B1B20]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`font-sf-display text-sm font-bold ${
                    isDumbbell ? 'text-[#D4F51D]' : 'text-[#0A0A0C] dark:text-white'
                  }`}
                >
                  {label}
                </span>
                <span className={`text-[11px] truncate ${isDumbbell ? 'text-[#A1A1AA]' : 'text-[#6E6E73] dark:text-[#9898A0]'}`}>
                  {name}
                </span>
              </div>
              {isDumbbell ? (
                <DumbbellAnimation type={typeKey} weightKg={previewWeightKg} autoPlay={active} compact darkSurface />
              ) : (
                <PushUpAnimation type={typeKey} autoPlay={active} compact />
              )}
              <p className={`mt-2 text-xs truncate ${isDumbbell ? 'text-[#A1A1AA]' : 'text-[#6E6E73] dark:text-[#9898A0]'}`}>
                {muscles}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
