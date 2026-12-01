import React, { useEffect, useRef, useState } from 'react';
import { DUMBBELL_VARIATIONS, PushUpType } from '../types';

interface DumbbellAnimationProps {
  type: PushUpType;
  weightKg?: number;
  autoPlay?: boolean;
  speed?: number; // 0.6 | 1 | 1.4
  manualProgress?: number | null; // 0..1 when scrubbing
  repTrigger?: number; // increment to trigger a crisp single rep
  compact?: boolean;
  darkSurface?: boolean;
  className?: string;
}

interface DumbbellPose {
  ankle: [number, number];
  knee: [number, number];
  hip: [number, number];
  shoulder: [number, number];
  head: [number, number];
  elbow: [number, number];
  wrist: [number, number];
  backElbow: [number, number];
  backWrist: [number, number];
  dumbbellAngleDeg: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPoint(p1: [number, number], p2: [number, number], t: number): [number, number] {
  return [lerp(p1[0], p2[0], t), lerp(p1[1], p2[1], t)];
}

function lerpPose(start: DumbbellPose, peak: DumbbellPose, t: number): DumbbellPose {
  return {
    ankle: lerpPoint(start.ankle, peak.ankle, t),
    knee: lerpPoint(start.knee, peak.knee, t),
    hip: lerpPoint(start.hip, peak.hip, t),
    shoulder: lerpPoint(start.shoulder, peak.shoulder, t),
    head: lerpPoint(start.head, peak.head, t),
    elbow: lerpPoint(start.elbow, peak.elbow, t),
    wrist: lerpPoint(start.wrist, peak.wrist, t),
    backElbow: lerpPoint(start.backElbow, peak.backElbow, t),
    backWrist: lerpPoint(start.backWrist, peak.backWrist, t),
    dumbbellAngleDeg: lerp(start.dumbbellAngleDeg, peak.dumbbellAngleDeg, t),
  };
}

// Biomechanically accurate start -> peak contraction poses for each dumbbell exercise (viewBox 360 x 240)
const DUMBBELL_POSES: Record<PushUpType, { start: DumbbellPose; peak: DumbbellPose }> = {
  // 1. Bicep Curl: Upright athletic stance, elbows pinned to torso, forearms curl smoothly up to chest/shoulder
  bicep: {
    start: {
      ankle: [158, 214],
      knee: [164, 168],
      hip: [160, 124],
      shoulder: [164, 68],
      head: [170, 40],
      elbow: [164, 108],
      wrist: [176, 144],
      backElbow: [150, 107],
      backWrist: [162, 142],
      dumbbellAngleDeg: 8,
    },
    peak: {
      ankle: [158, 214],
      knee: [164, 168],
      hip: [160, 124],
      shoulder: [164, 68],
      head: [170, 40],
      elbow: [168, 107],
      wrist: [198, 76],
      backElbow: [154, 106],
      backWrist: [184, 76],
      dumbbellAngleDeg: -22,
    },
  },
  // 2. Overhead Shoulder Press: Dumbbells racked at ear height -> pressed cleanly straight overhead
  shoulder: {
    start: {
      ankle: [162, 214],
      knee: [168, 168],
      hip: [164, 124],
      shoulder: [168, 68],
      head: [174, 40],
      elbow: [176, 98],
      wrist: [186, 62],
      backElbow: [154, 96],
      backWrist: [160, 62],
      dumbbellAngleDeg: 0,
    },
    peak: {
      ankle: [162, 214],
      knee: [168, 168],
      hip: [164, 124],
      shoulder: [168, 66],
      head: [174, 40],
      elbow: [176, 42],
      wrist: [180, 18],
      backElbow: [158, 42],
      backWrist: [162, 18],
      dumbbellAngleDeg: 0,
    },
  },
  // 3. Overhead Tricep Extension: Upper arms locked vertically beside head, forearms dip behind neck then extend up
  tricep: {
    start: {
      ankle: [166, 214],
      knee: [172, 168],
      hip: [168, 124],
      shoulder: [172, 70],
      head: [178, 44],
      elbow: [176, 36],
      wrist: [144, 56],
      backElbow: [164, 38],
      backWrist: [138, 56],
      dumbbellAngleDeg: -35,
    },
    peak: {
      ankle: [166, 214],
      knee: [172, 168],
      hip: [168, 124],
      shoulder: [172, 68],
      head: [178, 44],
      elbow: [176, 40],
      wrist: [178, 14],
      backElbow: [164, 40],
      backWrist: [168, 15],
      dumbbellAngleDeg: 0,
    },
  },
  // 4. Bent-Over Dumbbell Row (Wings / Lats): 45° athletic hip hinge, arms pull straight back toward ribs/hips
  wings: {
    start: {
      ankle: [132, 214],
      knee: [150, 170],
      hip: [134, 122],
      shoulder: [196, 86],
      head: [224, 72],
      elbow: [198, 126],
      wrist: [200, 164],
      backElbow: [184, 124],
      backWrist: [186, 162],
      dumbbellAngleDeg: 6,
    },
    peak: {
      ankle: [132, 214],
      knee: [150, 170],
      hip: [134, 122],
      shoulder: [196, 86],
      head: [224, 72],
      elbow: [158, 92],
      wrist: [174, 126],
      backElbow: [148, 94],
      backWrist: [164, 126],
      dumbbellAngleDeg: -10,
    },
  },
};

function renderDumbbellGraphic(
  cx: number,
  cy: number,
  angleDeg: number,
  accent: string,
  scale = 1,
  dimmed = false
) {
  const plateW = 7 * scale;
  const plateH = 19 * scale;
  const barW = 14 * scale;
  return (
    <g
      transform={`translate(${cx}, ${cy}) rotate(${angleDeg})`}
      opacity={dimmed ? 0.55 : 1}
    >
      {/* Knurled steel bar */}
      <rect
        x={-barW / 2 - plateW}
        y={-2.5 * scale}
        width={barW + plateW * 2}
        height={5 * scale}
        rx={2.5 * scale}
        fill={dimmed ? '#52525B' : '#A1A1AA'}
      />
      {/* Left hex plate */}
      <rect
        x={-barW / 2 - plateW}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx={2.4 * scale}
        fill={dimmed ? '#27272A' : '#18181B'}
        stroke={dimmed ? '#52525B' : accent}
        strokeWidth={1.3 * scale}
      />
      {/* Right hex plate */}
      <rect
        x={barW / 2}
        y={-plateH / 2}
        width={plateW}
        height={plateH}
        rx={2.4 * scale}
        fill={dimmed ? '#27272A' : '#18181B'}
        stroke={dimmed ? '#52525B' : accent}
        strokeWidth={1.3 * scale}
      />
    </g>
  );
}

export const DumbbellAnimation: React.FC<DumbbellAnimationProps> = ({
  type,
  weightKg = 7.5,
  autoPlay = true,
  speed = 1,
  manualProgress = null,
  repTrigger = 0,
  compact = false,
  darkSurface = true,
  className = '',
}) => {
  const [progress, setProgress] = useState(0); // 0 = start stance, 1 = peak contraction
  const [phaseLabel, setPhaseLabel] = useState<'Ready Stance' | 'Lifting' | 'Peak Squeeze' | 'Controlled Lower'>(
    'Ready Stance'
  );
  const prevTriggerRef = useRef(repTrigger);
  const pulseStartRef = useRef<number | null>(null);
  const loopPhaseRef = useRef(0);

  useEffect(() => {
    if (repTrigger !== prevTriggerRef.current) {
      prevTriggerRef.current = repTrigger;
      pulseStartRef.current = performance.now();
    }
  }, [repTrigger]);

  useEffect(() => {
    if (manualProgress !== null) {
      const clamped = Math.max(0, Math.min(1, manualProgress));
      setProgress(clamped);
      if (clamped < 0.15) setPhaseLabel('Ready Stance');
      else if (clamped > 0.85) setPhaseLabel('Peak Squeeze');
      else setPhaseLabel('Lifting');
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(64, now - lastTime);
      lastTime = now;

      if (pulseStartRef.current !== null) {
        const elapsed = now - pulseStartRef.current;
        const duration = 760;
        if (elapsed >= duration) {
          pulseStartRef.current = null;
          setProgress(0);
          setPhaseLabel('Ready Stance');
        } else {
          const p = elapsed / duration;
          const eased = Math.sin(p * Math.PI);
          setProgress(eased);
          if (p < 0.42) setPhaseLabel('Lifting');
          else if (p < 0.6) setPhaseLabel('Peak Squeeze');
          else setPhaseLabel('Controlled Lower');
        }
      } else if (autoPlay) {
        const angularVelocity = (Math.PI * 2 * speed) / 2400;
        loopPhaseRef.current = (loopPhaseRef.current + dt * angularVelocity) % (Math.PI * 2);
        const theta = loopPhaseRef.current;
        const raw = (1 - Math.cos(theta)) / 2;
        const eased = raw * raw * (3 - 2 * raw);
        setProgress(eased);

        if (eased < 0.12) setPhaseLabel('Ready Stance');
        else if (eased > 0.88) setPhaseLabel('Peak Squeeze');
        else if (theta < Math.PI) setPhaseLabel('Lifting');
        else setPhaseLabel('Controlled Lower');
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [autoPlay, speed, manualProgress]);

  const meta = DUMBBELL_VARIATIONS[type];
  const poses = DUMBBELL_POSES[type];
  const pose = lerpPose(poses.start, poses.peak, progress);

  const upperArmMid: [number, number] = [
    (pose.shoulder[0] + pose.elbow[0]) / 2,
    (pose.shoulder[1] + pose.elbow[1]) / 2,
  ];
  const latMid: [number, number] = [
    lerp(pose.shoulder[0], pose.hip[0], 0.42),
    lerp(pose.shoulder[1], pose.hip[1], 0.42) + 4,
  ];
  const muscleIntensity = 0.34 + progress * 0.62;

  const accentColor = darkSurface ? '#D4F51D' : '#65A30D';
  const primaryLimbStroke = darkSurface ? '#F4F4F5' : '#18181B';
  const torsoStroke = darkSurface ? '#D4D4D8' : '#3F3F46';
  const backArmStroke = darkSurface ? '#52525B' : '#A1A1AA';

  return (
    <div className={`relative select-none ${className}`}>
      <svg
        viewBox="0 0 360 236"
        className="w-full h-auto block overflow-visible"
        role="img"
        aria-label={`${meta.exerciseName} proper form animation`}
      >
        <defs>
          <radialGradient id={`dbMuscleGlow-${type}-${darkSurface ? 'd' : 'l'}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.95" />
            <stop offset="55%" stopColor={accentColor} stopOpacity="0.4" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`dbFloorFade-${darkSurface ? 'd' : 'l'}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={darkSurface ? '#FFFFFF' : '#000000'} stopOpacity="0" />
            <stop offset="25%" stopColor={darkSurface ? '#FFFFFF' : '#000000'} stopOpacity="0.2" />
            <stop offset="75%" stopColor={darkSurface ? '#FFFFFF' : '#000000'} stopOpacity="0.2" />
            <stop offset="100%" stopColor={darkSurface ? '#FFFFFF' : '#000000'} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Subtle athletic spotlight backdrop ring */}
        <circle
          cx="176"
          cy="118"
          r="92"
          fill={darkSurface ? 'rgba(212,245,29,0.045)' : 'rgba(101,163,13,0.06)'}
        />

        {/* Floor plane */}
        <line
          x1="44"
          y1="219"
          x2="316"
          y2="219"
          stroke={`url(#dbFloorFade-${darkSurface ? 'd' : 'l'})`}
          strokeWidth="1.5"
        />

        {/* Floor Contact Shadow */}
        <ellipse
          cx="166"
          cy="220"
          rx="52"
          ry="5"
          fill={darkSurface ? 'rgba(0,0,0,0.65)' : 'rgba(0,0,0,0.1)'}
        />

        {/* Trajectory Motion Guide */}
        {!compact && (
          <g opacity="0.5">
            {type === 'bicep' && (
              <path
                d="M 186 144 Q 214 112 204 74"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.8"
                strokeDasharray="4 4"
                strokeLinecap="round"
              />
            )}
            {type === 'shoulder' && (
              <line
                x1="196"
                y1="62"
                x2="196"
                y2="16"
                stroke={accentColor}
                strokeWidth="1.8"
                strokeDasharray="4 4"
                strokeLinecap="round"
              />
            )}
            {type === 'tricep' && (
              <path
                d="M 142 54 Q 152 22 178 14"
                fill="none"
                stroke={accentColor}
                strokeWidth="1.8"
                strokeDasharray="4 4"
                strokeLinecap="round"
              />
            )}
            {type === 'wings' && (
              <line
                x1="206"
                y1="164"
                x2="178"
                y2="124"
                stroke={accentColor}
                strokeWidth="1.8"
                strokeDasharray="4 4"
                strokeLinecap="round"
              />
            )}
          </g>
        )}

        {/* Back Arm + Far Dumbbell */}
        <g stroke={backArmStroke} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path
            d={`M ${pose.shoulder[0] - 8} ${pose.shoulder[1] + 2} L ${pose.backElbow[0]} ${pose.backElbow[1]} L ${pose.backWrist[0]} ${pose.backWrist[1]}`}
          />
        </g>
        {renderDumbbellGraphic(
          pose.backWrist[0],
          pose.backWrist[1],
          pose.dumbbellAngleDeg,
          accentColor,
          0.9,
          true
        )}

        {/* Back Leg */}
        <g stroke={backArmStroke} strokeWidth="12.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <line x1={pose.hip[0] - 8} y1={pose.hip[1]} x2={pose.knee[0] - 12} y2={pose.knee[1]} />
          <line x1={pose.knee[0] - 12} y1={pose.knee[1]} x2={pose.ankle[0] - 14} y2={pose.ankle[1]} strokeWidth="11" />
          <line x1={pose.ankle[0] - 14} y1={pose.ankle[1]} x2={pose.ankle[0] - 2} y2={216} strokeWidth="8.5" />
        </g>

        {/* Sculpted Front Leg & Torso */}
        <g stroke={torsoStroke} strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Thigh */}
          <line x1={pose.hip[0]} y1={pose.hip[1]} x2={pose.knee[0]} y2={pose.knee[1]} strokeWidth="15.5" />
          {/* Shin */}
          <line x1={pose.knee[0]} y1={pose.knee[1]} x2={pose.ankle[0]} y2={pose.ankle[1]} strokeWidth="12.5" />
          {/* Shoe / Foot */}
          <line x1={pose.ankle[0]} y1={pose.ankle[1]} x2={pose.ankle[0] + 14} y2={216} strokeWidth="9" />
          {/* Torso */}
          <line x1={pose.hip[0]} y1={pose.hip[1]} x2={pose.shoulder[0]} y2={pose.shoulder[1]} strokeWidth="23" />
        </g>

        {/* Wings (Lats) Glow on Torso */}
        {type === 'wings' && (
          <g>
            <ellipse
              cx={latMid[0]}
              cy={latMid[1]}
              rx={26 + progress * 6}
              ry={14 + progress * 4}
              transform={`rotate(${
                Math.atan2(pose.shoulder[1] - pose.hip[1], pose.shoulder[0] - pose.hip[0]) * (180 / Math.PI)
              }, ${latMid[0]}, ${latMid[1]})`}
              fill={`url(#dbMuscleGlow-${type}-${darkSurface ? 'd' : 'l'})`}
              opacity={muscleIntensity}
            />
            <path
              d={`M ${pose.shoulder[0] - 8} ${pose.shoulder[1] + 5} Q ${latMid[0] - 4} ${latMid[1] + 8} ${pose.hip[0] + 12} ${pose.hip[1] + 2}`}
              stroke={accentColor}
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
              opacity={0.55 + progress * 0.45}
            />
          </g>
        )}

        {/* Head */}
        <circle
          cx={pose.head[0]}
          cy={pose.head[1]}
          r="14.5"
          fill={primaryLimbStroke}
        />

        {/* Front Primary Lifting Arm */}
        <g stroke={primaryLimbStroke} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <line
            x1={pose.shoulder[0]}
            y1={pose.shoulder[1]}
            x2={pose.elbow[0]}
            y2={pose.elbow[1]}
            strokeWidth="13.5"
          />
          <line
            x1={pose.elbow[0]}
            y1={pose.elbow[1]}
            x2={pose.wrist[0]}
            y2={pose.wrist[1]}
            strokeWidth="11.5"
          />
        </g>

        {/* Front Dumbbell */}
        {renderDumbbellGraphic(
          pose.wrist[0],
          pose.wrist[1],
          pose.dumbbellAngleDeg,
          accentColor,
          1.08,
          false
        )}

        {/* Target Muscle Anatomical Glow */}
        {type === 'bicep' && (
          <g>
            <circle
              cx={upperArmMid[0] + 4}
              cy={upperArmMid[1]}
              r={19 + progress * 6}
              fill={`url(#dbMuscleGlow-${type}-${darkSurface ? 'd' : 'l'})`}
              opacity={muscleIntensity}
            />
            <line
              x1={lerp(pose.shoulder[0], pose.elbow[0], 0.24) + 4}
              y1={lerp(pose.shoulder[1], pose.elbow[1], 0.24)}
              x2={lerp(pose.shoulder[0], pose.elbow[0], 0.78) + 4}
              y2={lerp(pose.shoulder[1], pose.elbow[1], 0.78)}
              stroke={accentColor}
              strokeWidth="5.5"
              strokeLinecap="round"
              opacity={0.7 + progress * 0.3}
            />
          </g>
        )}

        {type === 'shoulder' && (
          <g>
            <circle
              cx={pose.shoulder[0]}
              cy={pose.shoulder[1]}
              r={21 + progress * 6}
              fill={`url(#dbMuscleGlow-${type}-${darkSurface ? 'd' : 'l'})`}
              opacity={muscleIntensity}
            />
            <circle
              cx={pose.shoulder[0]}
              cy={pose.shoulder[1]}
              r="7"
              fill={accentColor}
              opacity={0.75 + progress * 0.25}
            />
          </g>
        )}

        {type === 'tricep' && (
          <g>
            <circle
              cx={upperArmMid[0] - 4}
              cy={upperArmMid[1]}
              r={19 + progress * 6}
              fill={`url(#dbMuscleGlow-${type}-${darkSurface ? 'd' : 'l'})`}
              opacity={muscleIntensity}
            />
            <line
              x1={lerp(pose.shoulder[0], pose.elbow[0], 0.22) - 4}
              y1={lerp(pose.shoulder[1], pose.elbow[1], 0.22)}
              x2={lerp(pose.shoulder[0], pose.elbow[0], 0.78) - 4}
              y2={lerp(pose.shoulder[1], pose.elbow[1], 0.78)}
              stroke={accentColor}
              strokeWidth="5.5"
              strokeLinecap="round"
              opacity={0.7 + progress * 0.3}
            />
          </g>
        )}

        {/* Weight & Tempo Vertical Gauge */}
        {!compact && (
          <g>
            <text
              x="314"
              y="32"
              textAnchor="end"
              fill={accentColor}
              fontSize="11"
              fontWeight="700"
              fontFamily="SF Mono, ui-monospace, monospace"
            >
              {weightKg} KG
            </text>
            <line
              x1="310"
              y1="48"
              x2="310"
              y2="148"
              stroke={darkSurface ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'}
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <circle
              cx="310"
              cy={148 - progress * 100}
              r="4.5"
              fill={accentColor}
            />
          </g>
        )}
      </svg>

      {!compact && (
        <div
          className={`mt-1 flex items-center justify-between text-xs ${
            darkSurface ? 'text-[#A1A1AA]' : 'text-[#6E6E73] dark:text-[#9898A0]'
          }`}
        >
          <span>
            Target:{' '}
            <strong className={`font-semibold ${darkSurface ? 'text-white' : 'text-[#0A0A0C] dark:text-white'}`}>
              {meta.targetMuscles}
            </strong>
          </span>
          <span
            className={`font-sf-mono tabular-nums font-semibold ${
              darkSurface ? 'text-[#D4F51D]' : 'text-[#4D7C0F] dark:text-[#D4F51D]'
            }`}
          >
            {phaseLabel}
          </span>
        </div>
      )}
    </div>
  );
};
