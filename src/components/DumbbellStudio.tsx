import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Minus,
  Pause,
  Play,
  Plus,
  Square,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  calculateDumbbellCalories,
  DUMBBELL_DAILY_TARGET_SETS,
  DUMBBELL_ORDER,
  DUMBBELL_VARIATIONS,
  DUMBBELL_WEIGHT_OPTIONS,
  formatDumbbellNote,
  formatReminderTime12h,
  formatStopwatch,
  PushUpType,
  WorkoutSet,
} from '../types';
import { CalorieBurnEquivalents } from './CalorieBurnEquivalents';
import { DumbbellAnimation } from './DumbbellAnimation';
import { SetCompleteModal } from './SetCompleteModal';

interface DumbbellStudioProps {
  activeMuscleType: PushUpType;
  onChangeMuscleType: (type: PushUpType) => void;
  todayDumbbellSets: WorkoutSet[];
  todayTotalCalories: number;
  bodyWeightKg: number;
  reminderEnabled: boolean;
  reminderTime: string;
  onOpenReminder: () => void;
  onSaveCompletedSet: (payload: {
    pushUpType: PushUpType;
    reps: number;
    durationMs: number;
    notes: string;
    caloriesBurnedOverride?: number;
    selectedProteinFoods: Array<{
      foodName: string;
      serving: string;
      proteinGrams: number;
      calories: number;
    }>;
  }) => Promise<void>;
}

const DUMBBELL_TIMER_PRESETS = [
  { label: '60s', seconds: 60 },
  { label: '90s', seconds: 90 },
  { label: '2m', seconds: 120 },
  { label: 'Free', seconds: 0 },
] as const;

const DUMBBELL_REP_TARGETS = [
  { label: '10 / set', value: 10 },
  { label: '12 / set', value: 12 },
  { label: '15 / set', value: 15 },
  { label: '20 / set', value: 20 },
  { label: 'Free', value: 0 },
] as const;

function formatCompactClock(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const DumbbellStudio: React.FC<DumbbellStudioProps> = ({
  activeMuscleType,
  onChangeMuscleType,
  todayDumbbellSets,
  todayTotalCalories,
  bodyWeightKg,
  reminderEnabled,
  reminderTime,
  onOpenReminder,
  onSaveCompletedSet,
}) => {
  const [reps, setReps] = useState(0);
  const [repsPerSet, setRepsPerSet] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('pushr_db_reps_per_set'));
      if ([0, 10, 12, 15, 20].includes(saved) && localStorage.getItem('pushr_db_reps_per_set') !== null) {
        return saved;
      }
    } catch {
      // default 12 reps per dumbbell set
    }
    return 12;
  });
  const [weightKg, setWeightKg] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('pushr_db_weight_kg'));
      if (saved >= 1 && saved <= 50) return saved;
    } catch {
      // default 7.5 kg
    }
    return 7.5;
  });
  const [timerPresetIndex, setTimerPresetIndex] = useState<number>(0); // 60s default
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [muted, setMuted] = useState(false);
  const [repPulseCount, setRepPulseCount] = useState(0);
  const [showInstructions, setShowInstructions] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [finishReason, setFinishReason] = useState<'rep_target' | 'timer_end' | 'manual_stop'>('manual_stop');
  const lastTickRef = useRef<number | null>(null);

  const completedSetsCount = todayDumbbellSets.length;
  const activeSetNumber = completedSetsCount + 1;
  const isDailyTwoSetsComplete = completedSetsCount >= DUMBBELL_DAILY_TARGET_SETS;
  const currentSetPlanLabel =
    activeSetNumber <= DUMBBELL_DAILY_TARGET_SETS
      ? `Set ${activeSetNumber} of ${DUMBBELL_DAILY_TARGET_SETS}`
      : `Bonus Set ${activeSetNumber}`;

  const timerPreset = DUMBBELL_TIMER_PRESETS[timerPresetIndex];
  const timerPresetSec = timerPreset.seconds;
  const exerciseMeta = DUMBBELL_VARIATIONS[activeMuscleType];

  const playTone = useCallback(
    (freq: number, durationSec: number, gainPeak = 0.08) => {
      if (muted) return;
      try {
        const AudioCtx =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + durationSec + 0.02);
        setTimeout(() => {
          void ctx.close();
        }, (durationSec + 0.1) * 1000);
      } catch {
        // ignore audio context restrictions
      }
    },
    [muted]
  );

  const incrementRep = useCallback(() => {
    setReps((prev) => {
      const next = prev + 1;
      if (repsPerSet > 0 && next >= repsPerSet) {
        setIsRunning(false);
        setFinishReason('rep_target');
        setModalOpen(true);
        playTone(784, 0.18, 0.09);
        return repsPerSet;
      }
      setIsRunning(true);
      playTone(540, 0.07, 0.06);
      return next;
    });
    setRepPulseCount((c) => c + 1);
  }, [playTone, repsPerSet]);

  const decrementRep = useCallback(() => {
    setReps((prev) => Math.max(0, prev - 1));
  }, []);

  const handleSelectWeight = (kg: number) => {
    setWeightKg(kg);
    try {
      localStorage.setItem('pushr_db_weight_kg', String(kg));
    } catch {
      // ignore
    }
  };

  const handleSelectRepsPerSet = (target: number) => {
    setRepsPerSet(target);
    try {
      localStorage.setItem('pushr_db_reps_per_set', String(target));
    } catch {
      // ignore
    }
    if (target > 0 && reps >= target) {
      setIsRunning(false);
      setReps(target);
      setFinishReason('rep_target');
      setModalOpen(true);
    }
  };

  const handleCycleTimer = () => {
    setIsRunning(false);
    setElapsedMs(0);
    setTimerPresetIndex((idx) => (idx + 1) % DUMBBELL_TIMER_PRESETS.length);
  };

  // Precision 60fps timer loop
  useEffect(() => {
    if (!isRunning) {
      lastTickRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;

      setElapsedMs((prev) => {
        const next = prev + delta;
        if (timerPresetSec > 0 && next >= timerPresetSec * 1000) {
          setIsRunning(false);
          setFinishReason('timer_end');
          setModalOpen(true);
          playTone(880, 0.22, 0.1);
          return timerPresetSec * 1000;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isRunning, timerPresetSec, playTone]);

  // Keyboard shortcut: Spacebar to count a dumbbell rep
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modalOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        incrementRep();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [incrementRep, modalOpen]);

  const handleStopOrFinish = () => {
    setIsRunning(false);
    if (reps > 0) {
      setFinishReason('manual_stop');
      setModalOpen(true);
    } else {
      setElapsedMs(0);
    }
  };

  const displayTimeMs = timerPresetSec > 0 ? Math.max(0, timerPresetSec * 1000 - elapsedMs) : elapsedMs;
  const liveSetCalories = calculateDumbbellCalories(reps, activeMuscleType, elapsedMs, weightKg, bodyWeightKg);
  const modalReps = Math.max(1, reps);
  const modalSetCalories = calculateDumbbellCalories(modalReps, activeMuscleType, elapsedMs, weightKg, bodyWeightKg);

  // Ordered oldest -> newest so Set 1 and Set 2 cards correspond chronologically
  const chronologicalTodayDbSets = [...todayDumbbellSets].sort((a, b) => a.createdAtMs - b.createdAtMs);
  const set1Record = chronologicalTodayDbSets[0];
  const set2Record = chronologicalTodayDbSets[1];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
      {/* LEFT / DOMINANT FOCAL ANCHOR: Weight Lifting 2-Set Dumbbell Studio (Carbon + Electric Lime) */}
      <section
        aria-label="Dumbbell 2-Set Workout Studio"
        className="lg:col-span-7 relative overflow-hidden rounded-[32px] sm:rounded-[36px] bg-[#141519] text-white border border-white/[0.08] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)] flex flex-col justify-between gap-4 sm:gap-5 min-h-[540px] sm:min-h-[640px] px-4 py-5 sm:p-7 select-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 24%, rgba(212, 245, 29, 0.09) 0%, rgba(20, 21, 25, 0) 60%)',
        }}
      >
        {/* Top Controls Row: Muscle Focus Tabs + Utility Buttons */}
        <div className="relative z-10 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
          <div
            role="tablist"
            aria-label="Dumbbell muscle focus"
            className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.07] w-full sm:w-auto"
          >
            {DUMBBELL_ORDER.map((typeKey) => {
              const active = typeKey === activeMuscleType;
              return (
                <button
                  key={typeKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeMuscleType(typeKey)}
                  className={`px-2 sm:px-3.5 py-2 sm:py-1.5 rounded-full text-xs font-semibold text-center transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#D4F51D] text-[#0B0C0E] shadow-sm'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {DUMBBELL_VARIATIONS[typeKey].label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <span className="sm:hidden inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-[#D4F51D] uppercase">
              <Dumbbell className="w-3.5 h-3.5" />
              Weight Lifting
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenReminder}
                aria-label={
                  reminderEnabled
                    ? `Daily reminder set for ${formatReminderTime12h(reminderTime)}`
                    : 'Set daily workout reminder'
                }
                title={
                  reminderEnabled
                    ? `Daily reminder · ${formatReminderTime12h(reminderTime)}`
                    : 'Set daily workout reminder'
                }
                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/[0.08] border border-white/[0.1] flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer ${
                  reminderEnabled ? 'text-[#D4F51D] ring-1 ring-[#D4F51D]/50' : 'text-white'
                }`}
              >
                {reminderEnabled ? (
                  <BellRing className="w-[18px] h-[18px]" />
                ) : (
                  <Bell className="w-[18px] h-[18px]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                title={muted ? 'Unmute audio cues' : 'Mute audio cues'}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/[0.08] border border-white/[0.1] flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-transform cursor-pointer"
              >
                {muted ? <VolumeX className="w-[18px] h-[18px]" /> : <Volume2 className="w-[18px] h-[18px]" />}
              </button>
            </div>
          </div>
        </div>

        {/* Dedicated 2-Set Daily Tracker Strip (Set 1 & Set 2) */}
        <div className="relative z-10 grid grid-cols-2 gap-2.5 sm:gap-3">
          {[
            { idx: 1, record: set1Record },
            { idx: 2, record: set2Record },
          ].map(({ idx, record }) => {
            const isDone = Boolean(record);
            const isCurrent = !isDone && activeSetNumber === idx;
            return (
              <div
                key={idx}
                className={`rounded-2xl px-3.5 py-2.5 border transition-all flex items-center justify-between gap-2 ${
                  isDone
                    ? 'bg-[#D4F51D]/12 border-[#D4F51D]/45'
                    : isCurrent
                      ? 'bg-white/[0.08] border-white/25'
                      : 'bg-white/[0.03] border-white/[0.07] opacity-70'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold tracking-[0.1em] uppercase text-[#A1A1AA]">
                    Dumbbell Set {idx}
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-white truncate tabular-nums mt-0.5">
                    {isDone
                      ? `${record.reps} reps · ${record.caloriesBurned.toFixed(1)} kcal`
                      : isCurrent
                        ? `${reps}${repsPerSet > 0 ? ` / ${repsPerSet}` : ''} reps · ${weightKg} kg`
                        : `${repsPerSet > 0 ? `${repsPerSet} reps` : 'Open'} · ${weightKg} kg`}
                  </p>
                </div>
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    isDone
                      ? 'bg-[#D4F51D] text-[#0B0C0E]'
                      : isCurrent
                        ? 'bg-white/15 text-[#D4F51D]'
                        : 'bg-white/[0.06] text-[#71717A]'
                  }`}
                >
                  {isDone ? <Check className="w-4 h-4 stroke-[2.8]" /> : idx}
                </span>
              </div>
            );
          })}
        </div>

        {/* CENTERPIECE: Weight Lifting Rep Counter + Bold Screenshot-Style Clock */}
        <div
          role="button"
          tabIndex={0}
          onClick={incrementRep}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              incrementRep();
            }
          }}
          aria-label="Count one dumbbell repetition"
          className="relative z-10 flex-1 flex flex-col items-center justify-center py-2 sm:py-4 cursor-pointer group focus:outline-none"
        >
          <div className="flex flex-col items-center gap-1.5 mb-2">
            <span className="font-sf-display text-xs font-semibold tracking-[0.16em] uppercase text-[#D4F51D] tabular-nums">
              {isDailyTwoSetsComplete
                ? `2/2 SETS DONE · BONUS SET ${activeSetNumber}`
                : `WEIGHT LIFTING · ${currentSetPlanLabel}`}
            </span>
            <p className="text-xs text-[#A1A1AA] font-medium">
              {exerciseMeta.exerciseName} · {weightKg} kg
            </p>
            {repsPerSet > 0 && (
              <div
                aria-label={`${currentSetPlanLabel} progress: ${reps} of ${repsPerSet} reps`}
                className="w-40 h-1.5 rounded-full bg-white/[0.1] overflow-hidden mt-1"
              >
                <div
                  className="h-full rounded-full bg-[#D4F51D] transition-all duration-200"
                  style={{ width: `${Math.min(100, Math.round((reps / repsPerSet) * 100))}%` }}
                />
              </div>
            )}
          </div>

          {/* Giant Tabular Rep Numeral + Live Timer */}
          <div className="flex flex-col items-center my-1">
            <span
              key={reps}
              className="font-sf-display font-bold tabular-nums leading-[0.9] tracking-[-0.04em] text-white transition-transform duration-150 group-active:scale-[0.96]"
              style={{ fontSize: 'clamp(4.5rem, 17vw, 7.75rem)' }}
            >
              {reps}
            </span>

            <div className="mt-2 inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.07] border border-white/[0.08]">
              <Timer className="w-3.5 h-3.5 text-[#D4F51D]" />
              <span className="font-sf-display text-lg sm:text-xl font-bold tabular-nums tracking-tight text-white">
                {formatCompactClock(displayTimeMs)}
              </span>
              <span className="text-[11px] font-sf-mono text-[#A1A1AA] tabular-nums">
                ({formatStopwatch(displayTimeMs)})
              </span>
            </div>
          </div>

          {/* - / + Tactile Rep Controls */}
          <div className="mt-3 flex items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                decrementRep();
              }}
              aria-label="Subtract 1 rep"
              className="w-10 h-10 rounded-full bg-white/[0.08] border border-white/[0.1] flex items-center justify-center text-[#D4D4D8] hover:bg-white/[0.15] transition-colors cursor-pointer shrink-0"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-xs font-medium text-[#A1A1AA] tabular-nums text-center">
              {repsPerSet > 0
                ? `${Math.max(0, repsPerSet - reps)} reps left · ${liveSetCalories.toFixed(1)} kcal`
                : `Tap counter or Space · ${liveSetCalories.toFixed(1)} kcal`}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                incrementRep();
              }}
              aria-label="Add 1 rep"
              className="w-10 h-10 rounded-full bg-white/[0.08] border border-white/[0.1] flex items-center justify-center text-[#D4D4D8] hover:bg-white/[0.15] transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weight Selector & Reps/Set Presets */}
        <div className="relative z-10 flex flex-col items-center gap-2.5">
          {/* Dumbbell Weight Picker */}
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            {DUMBBELL_WEIGHT_OPTIONS.map((kg) => {
              const active = weightKg === kg;
              return (
                <button
                  key={kg}
                  type="button"
                  onClick={() => handleSelectWeight(kg)}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#D4F51D] text-[#0B0C0E]'
                      : 'bg-white/[0.07] text-[#A1A1AA] hover:text-white hover:bg-white/[0.12]'
                  }`}
                >
                  {kg} kg
                </button>
              );
            })}
          </div>

          {/* Reps per Set Selector */}
          <div
            role="group"
            aria-label="Dumbbell reps per set"
            className="grid grid-cols-5 sm:inline-flex items-center gap-0.5 p-1 rounded-full bg-white/[0.06] w-full max-w-[330px] sm:w-auto"
          >
            {DUMBBELL_REP_TARGETS.map((opt) => {
              const active = repsPerSet === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => handleSelectRepsPerSet(opt.value)}
                  className={`px-1.5 sm:px-2.5 py-1.5 sm:py-1 rounded-full text-[11px] font-medium text-center transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'bg-white text-[#0B0C0E] font-semibold' : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Screenshot-Inspired Circular Action Cluster (TIME — Neon Lime PLAY/PAUSE — FINISH SET) */}
        <div className="relative z-10 flex flex-col items-center gap-3 pt-1">
          <div className="flex items-center justify-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={handleCycleTimer}
              className="w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full bg-white/[0.08] border border-white/[0.12] flex flex-col items-center justify-center hover:bg-white/[0.14] active:scale-95 transition-all cursor-pointer shrink-0"
              title="Tap to change timer preset"
            >
              <span className="text-[9px] font-semibold tracking-[0.12em] uppercase text-[#A1A1AA]">TIME</span>
              <span className="font-sf-display text-xs sm:text-sm font-bold text-white tabular-nums mt-0.5">
                {timerPreset.label}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              aria-label={isRunning ? 'Pause dumbbell timer' : 'Start dumbbell timer'}
              className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-[#D4F51D] text-[#0B0C0E] flex items-center justify-center shadow-[0_0_32px_rgba(212,245,29,0.35)] hover:brightness-105 active:scale-95 transition-all cursor-pointer shrink-0"
            >
              {isRunning ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleStopOrFinish}
              aria-label={reps > 0 ? 'Complete dumbbell set and log calories' : 'Reset timer'}
              className="w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full bg-white/[0.08] border border-white/[0.12] flex flex-col items-center justify-center hover:bg-white/[0.14] active:scale-95 transition-all cursor-pointer shrink-0"
              title={reps > 0 ? 'Save this dumbbell set & log protein' : 'Reset timer'}
            >
              <Square className="w-3.5 h-3.5 text-[#D4F51D] fill-current mb-0.5" />
              <span className="text-[9px] font-semibold tracking-[0.1em] uppercase text-white">
                {reps > 0 ? 'SAVE' : 'RESET'}
              </span>
            </button>
          </div>

          {/* Expandable Form Instructions Drawer Trigger (matching screenshot's bottom instruction cue) */}
          <button
            type="button"
            onClick={() => setShowInstructions((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[#A1A1AA] hover:text-[#D4F51D] transition-colors py-1 cursor-pointer"
          >
            {showInstructions ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{showInstructions ? 'Hide Form Instructions' : 'Tap for Form Instructions'}</span>
          </button>

          {showInstructions && (
            <div className="w-full rounded-2xl bg-white/[0.05] border border-white/[0.08] p-4 text-left space-y-2">
              <p className="text-xs font-semibold text-[#D4F51D]">
                Proper Grip & Stance · {exerciseMeta.exerciseName}
              </p>
              <p className="text-xs text-[#D4D4D8] leading-relaxed">{exerciseMeta.gripAndStance}</p>
              <ol className="space-y-1.5 pt-1">
                {exerciseMeta.cues.map((cue, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-[#A1A1AA] leading-relaxed">
                    <span className="font-sf-mono text-[11px] font-semibold text-[#D4F51D] shrink-0">
                      0{idx + 1}.
                    </span>
                    <span>{cue}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>

      {/* RIGHT COLUMN: Live Synced Dumbbell Proper-Form Animation + Real-Time Calorie Burn */}
      <aside className="lg:col-span-5 flex flex-col gap-5 justify-between">
        {/* Live Dumbbell Form Guide Card */}
        <div className="rounded-3xl bg-[#141519] text-white border border-white/[0.08] p-5 flex-1 flex flex-col justify-between shadow-[0_18px_40px_-24px_rgba(0,0,0,0.4)]">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <p className="text-xs font-medium text-[#A1A1AA]">
                Proper Form Animation · {exerciseMeta.label}
              </p>
              <h2 className="font-sf-display text-xl font-bold tracking-tight text-white">
                {exerciseMeta.exerciseName}
              </h2>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#D4F51D]/15 text-[#D4F51D] text-xs font-sf-mono font-semibold tabular-nums shrink-0">
              {weightKg} kg
            </span>
          </div>

          <DumbbellAnimation
            type={activeMuscleType}
            weightKg={weightKg}
            autoPlay={!isRunning}
            repTrigger={repPulseCount}
            speed={1}
            darkSurface
          />

          <p className="mt-3 pt-3 border-t border-white/[0.08] text-xs text-[#A1A1AA] leading-relaxed">
            {exerciseMeta.cues[0]}
          </p>
        </div>

        {/* Live Calorie Burn Equivalent Widget (Combined Push-Ups + Dumbbells) */}
        <CalorieBurnEquivalents
          totalKcal={todayTotalCalories + liveSetCalories}
          setKcal={liveSetCalories}
        />
      </aside>

      {/* Post-Set Calorie Burn & Protein Log Modal */}
      <SetCompleteModal
        isOpen={modalOpen}
        setNumber={activeSetNumber}
        pushUpType={activeMuscleType}
        reps={modalReps}
        durationMs={elapsedMs}
        setCalories={modalSetCalories}
        todayTotalCaloriesAfterSet={todayTotalCalories + modalSetCalories}
        targetReps={repsPerSet}
        reason={finishReason}
        exerciseMode="dumbbell"
        exerciseName={exerciseMeta.exerciseName}
        dumbbellWeightKg={weightKg}
        planSetLabel={currentSetPlanLabel}
        proteinTipOverride={exerciseMeta.recommendedProteinTip}
        onSaveAndClose={async ({ notes, selectedProteinFoods }) => {
          const formattedNotes = formatDumbbellNote(
            exerciseMeta.exerciseName,
            weightKg,
            Math.min(activeSetNumber, DUMBBELL_DAILY_TARGET_SETS),
            DUMBBELL_DAILY_TARGET_SETS,
            notes
          );
          await onSaveCompletedSet({
            pushUpType: activeMuscleType,
            reps: modalReps,
            durationMs: elapsedMs,
            notes: formattedNotes,
            caloriesBurnedOverride: modalSetCalories,
            selectedProteinFoods,
          });
          setModalOpen(false);
          setReps(0);
          setElapsedMs(0);
          setIsRunning(false);
        }}
        onDiscard={() => {
          setModalOpen(false);
          setReps(0);
          setElapsedMs(0);
          setIsRunning(false);
        }}
      />
    </div>
  );
};
