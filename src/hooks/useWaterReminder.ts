import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildDailyWaterSchedule,
  formatReminderTime12h,
  getLocalDateKey,
  WaterScheduleSlot,
} from '../types';
import { BrowserNotificationState } from './useDailyReminder';

const WATER_LAST_FIRED_KEY = 'pushr_water_reminder_last_fired_v1';

function readBrowserPermission(): BrowserNotificationState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

function playWaterDropChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + idx * 0.1;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.065, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.27);
    });
    window.setTimeout(() => {
      void ctx.close();
    }, 700);
  } catch {
    // ignore WebAudio restrictions
  }
}

export interface ActiveWaterAlert {
  slotId: string;
  slotLabel: string;
  scheduledTime: string;
  amountMl: number;
  title: string;
  body: string;
  isTest?: boolean;
}

interface UseWaterReminderOptions {
  athleteName: string;
  enabled: boolean;
  wakeTime: string;
  dailyWaterGoalMl: number;
  todayWaterMl: number;
  completedSlotIds: Set<string>;
  onOpenHydration: () => void;
}

export function useWaterReminder({
  athleteName,
  enabled,
  wakeTime,
  dailyWaterGoalMl,
  todayWaterMl,
  completedSlotIds,
  onOpenHydration,
}: UseWaterReminderOptions) {
  const [permission, setPermission] = useState<BrowserNotificationState>(() => readBrowserPermission());
  const [activeWaterAlert, setActiveWaterAlert] = useState<ActiveWaterAlert | null>(null);

  const schedule: WaterScheduleSlot[] = useMemo(
    () => buildDailyWaterSchedule(dailyWaterGoalMl, wakeTime),
    [dailyWaterGoalMl, wakeTime]
  );

  // Determine next upcoming scheduled water slot
  const nextSlot = useMemo(() => {
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const upcoming = schedule.find((slot) => {
      const [h, m] = slot.scheduledTime.split(':').map(Number);
      const slotMins = (h || 0) * 60 + (m || 0);
      return slotMins >= nowMins && !completedSlotIds.has(slot.slotId);
    });
    return upcoming || schedule.find((s) => !completedSlotIds.has(s.slotId)) || schedule[0];
  }, [schedule, completedSlotIds]);

  const requestPermission = useCallback(async (): Promise<BrowserNotificationState> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result;
    } catch {
      const current = readBrowserPermission();
      setPermission(current);
      return current;
    }
  }, []);

  const triggerSlotNotification = useCallback(
    (slot: WaterScheduleSlot, isTest = false) => {
      const remainingMl = Math.max(0, dailyWaterGoalMl - todayWaterMl);
      const firstName = athleteName.trim().split(/\s+/)[0] || 'Ajmal';
      const title = isTest
        ? `Hydration Reminder Preview · ${slot.amountMl} ml`
        : `Time to Drink Water, ${firstName} (${slot.amountMl} ml)`;
      const body = `${slot.label} (${formatReminderTime12h(slot.scheduledTime)}) · ${slot.tip} ${
        remainingMl > 0 ? `${remainingMl} ml left today.` : 'Daily water target reached!'
      }`;

      setActiveWaterAlert({
        slotId: slot.slotId,
        slotLabel: slot.label,
        scheduledTime: slot.scheduledTime,
        amountMl: slot.amountMl,
        title,
        body,
        isTest,
      });
      playWaterDropChime();

      const currentPerm = readBrowserPermission();
      setPermission(currentPerm);

      if (currentPerm === 'granted') {
        try {
          const notif = new Notification(title, {
            body,
            tag: isTest
              ? `pushr-water-test-${Date.now()}`
              : `pushr-water-${getLocalDateKey()}-${slot.slotId}`,
            requireInteraction: false,
          });
          notif.onclick = () => {
            window.focus();
            onOpenHydration();
            notif.close();
          };
        } catch {
          // Sandboxed iframe fallback: in-app banner still fires
        }
      }
    },
    [athleteName, dailyWaterGoalMl, todayWaterMl, onOpenHydration]
  );

  // Check scheduled water checkpoints every 15 seconds
  useEffect(() => {
    const checkWaterSchedule = () => {
      const now = new Date();
      setPermission(readBrowserPermission());

      if (!enabled) return;

      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const matchedSlot = schedule.find((slot) => slot.scheduledTime === currentHHMM);
      if (!matchedSlot) return;
      if (completedSlotIds.has(matchedSlot.slotId)) return;

      const todayKey = getLocalDateKey(now);
      const fireToken = `${todayKey}_${matchedSlot.slotId}_${currentHHMM}`;
      try {
        if (localStorage.getItem(WATER_LAST_FIRED_KEY) === fireToken) return;
        localStorage.setItem(WATER_LAST_FIRED_KEY, fireToken);
      } catch {
        // ignore storage restrictions
      }

      triggerSlotNotification(matchedSlot, false);
    };

    checkWaterSchedule();
    const intervalId = window.setInterval(checkWaterSchedule, 15000);
    return () => window.clearInterval(intervalId);
  }, [enabled, schedule, completedSlotIds, triggerSlotNotification]);

  const dismissWaterAlert = useCallback(() => {
    setActiveWaterAlert(null);
  }, []);

  const sendTestWaterNotification = useCallback(() => {
    triggerSlotNotification(nextSlot, true);
  }, [nextSlot, triggerSlotNotification]);

  return {
    permission,
    schedule,
    nextSlot,
    activeWaterAlert,
    requestPermission,
    sendTestWaterNotification,
    dismissWaterAlert,
  };
}
