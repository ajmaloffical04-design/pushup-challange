import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, signInWithGoogle, signOutUser } from '../firebase';
import {
  ActivityLevel,
  BLUEPRINT_LIMITS,
  calculatePersonalizedTargets,
  calculatePushUpCalories,
  generateSafeDocId,
  getLocalDateKey,
  getPastDateKeys,
  GoalMode,
  ProteinLog,
  PushUpType,
  UserProfile,
  WaterLog,
  WorkoutSet,
} from '../types';

const LOCAL_STORAGE_KEY = 'pushr_guest_data_v1';

interface LocalStore {
  profile: Omit<UserProfile, 'userId'>;
  workoutSets: WorkoutSet[];
  proteinLogs: ProteinLog[];
  waterLogs: WaterLog[];
}

function buildDefaultProfile(): Omit<UserProfile, 'userId'> {
  const heightCm = 181;
  const bodyWeightKg = 74;
  const age = 24;
  const activityLevel: ActivityLevel = 'active';
  const goalMode: GoalMode = 'maintain';
  const computed = calculatePersonalizedTargets({
    heightCm,
    bodyWeightKg,
    age,
    activityLevel,
    goalMode,
  });
  return {
    displayName: 'Ajmal',
    heightCm,
    bodyWeightKg,
    age,
    activityLevel,
    goalMode,
    dailyRepGoal: 100,
    dailyProteinGoal: computed.dailyProteinGoal,
    dailyCalorieGoal: computed.dailyCalorieGoal,
    dailyWaterGoalMl: computed.dailyWaterGoalMl,
    waterRemindersEnabled: true,
    waterWakeTime: '07:00',
    reminderEnabled: false,
    reminderTime: '18:00',
    reminderPushUpType: 'shoulder',
  };
}

function normalizeProfileData(raw: Record<string, unknown>, fallback: Omit<UserProfile, 'userId'>): Omit<UserProfile, 'userId'> {
  const heightCm =
    typeof raw.heightCm === 'number' && raw.heightCm >= BLUEPRINT_LIMITS.minHeightCm && raw.heightCm <= BLUEPRINT_LIMITS.maxHeightCm
      ? Math.round(raw.heightCm)
      : fallback.heightCm;
  const bodyWeightKg =
    typeof raw.bodyWeightKg === 'number' && raw.bodyWeightKg >= BLUEPRINT_LIMITS.minBodyWeightKg && raw.bodyWeightKg <= BLUEPRINT_LIMITS.maxBodyWeightKg
      ? Math.round(raw.bodyWeightKg)
      : fallback.bodyWeightKg;
  const age =
    typeof raw.age === 'number' && raw.age >= BLUEPRINT_LIMITS.minAge && raw.age <= BLUEPRINT_LIMITS.maxAge
      ? Math.round(raw.age)
      : fallback.age;
  const activityLevel: ActivityLevel = (['moderate', 'active', 'athlete'] as ActivityLevel[]).includes(
    String(raw.activityLevel) as ActivityLevel
  )
    ? (raw.activityLevel as ActivityLevel)
    : fallback.activityLevel;
  const goalMode: GoalMode = (['cut', 'maintain', 'lean_bulk'] as GoalMode[]).includes(
    String(raw.goalMode) as GoalMode
  )
    ? (raw.goalMode as GoalMode)
    : fallback.goalMode;

  const computed = calculatePersonalizedTargets({
    heightCm,
    bodyWeightKg,
    age,
    activityLevel,
    goalMode,
  });

  const displayNameRaw = typeof raw.displayName === 'string' ? raw.displayName.trim() : '';
  const displayName = displayNameRaw
    ? displayNameRaw.slice(0, BLUEPRINT_LIMITS.displayNameMaxLength)
    : fallback.displayName;

  return {
    displayName,
    heightCm,
    bodyWeightKg,
    age,
    activityLevel,
    goalMode,
    dailyRepGoal: Number(raw.dailyRepGoal) || fallback.dailyRepGoal,
    dailyProteinGoal: Number(raw.dailyProteinGoal) || computed.dailyProteinGoal,
    dailyCalorieGoal: Number(raw.dailyCalorieGoal) || computed.dailyCalorieGoal,
    dailyWaterGoalMl: Number(raw.dailyWaterGoalMl) || computed.dailyWaterGoalMl,
    waterRemindersEnabled:
      typeof raw.waterRemindersEnabled === 'boolean' ? raw.waterRemindersEnabled : fallback.waterRemindersEnabled,
    waterWakeTime: BLUEPRINT_LIMITS.reminderTimePattern.test(String(raw.waterWakeTime || ''))
      ? String(raw.waterWakeTime)
      : fallback.waterWakeTime,
    reminderEnabled: Boolean(raw.reminderEnabled),
    reminderTime: BLUEPRINT_LIMITS.reminderTimePattern.test(String(raw.reminderTime || ''))
      ? String(raw.reminderTime)
      : fallback.reminderTime,
    reminderPushUpType: (['shoulder', 'bicep', 'tricep', 'wings'].includes(String(raw.reminderPushUpType))
      ? raw.reminderPushUpType
      : fallback.reminderPushUpType) as PushUpType,
  };
}

function createInitialGuestData(): LocalStore {
  const days = getPastDateKeys(7);
  const defaultProfile = buildDefaultProfile();
  const sampleSets: WorkoutSet[] = [
    {
      id: 'sample_set_1',
      userId: 'guest',
      dateKey: days[0],
      setNumber: 1,
      pushUpType: 'shoulder',
      reps: 18,
      durationMs: 24500,
      caloriesBurned: calculatePushUpCalories(18, 'shoulder', 24500, 74),
      notes: 'Pike push-ups warm-up',
      createdAtMs: Date.now() - 6 * 86400000,
    },
    {
      id: 'sample_set_2',
      userId: 'guest',
      dateKey: days[1],
      setNumber: 1,
      pushUpType: 'tricep',
      reps: 22,
      durationMs: 28200,
      caloriesBurned: calculatePushUpCalories(22, 'tricep', 28200, 74),
      notes: 'Diamond close-grip focus',
      createdAtMs: Date.now() - 5 * 86400000,
    },
    {
      id: 'sample_set_3',
      userId: 'guest',
      dateKey: days[2],
      setNumber: 1,
      pushUpType: 'wings',
      reps: 26,
      durationMs: 31400,
      caloriesBurned: calculatePushUpCalories(26, 'wings', 31400, 74),
      notes: 'Wide-grip lat stretch',
      createdAtMs: Date.now() - 4 * 86400000,
    },
    {
      id: 'sample_set_4',
      userId: 'guest',
      dateKey: days[3],
      setNumber: 1,
      pushUpType: 'bicep',
      reps: 24,
      durationMs: 29000,
      caloriesBurned: calculatePushUpCalories(24, 'bicep', 29000, 74),
      notes: 'Reverse-grip slow tempo',
      createdAtMs: Date.now() - 3 * 86400000,
    },
    {
      id: 'sample_set_5',
      userId: 'guest',
      dateKey: days[4],
      setNumber: 1,
      pushUpType: 'shoulder',
      reps: 30,
      durationMs: 36000,
      caloriesBurned: calculatePushUpCalories(30, 'shoulder', 36000, 74),
      notes: 'Strong shoulder lockout',
      createdAtMs: Date.now() - 2 * 86400000,
    },
    {
      id: 'sample_set_6',
      userId: 'guest',
      dateKey: days[5],
      setNumber: 1,
      pushUpType: 'wings',
      reps: 35,
      durationMs: 41200,
      caloriesBurned: calculatePushUpCalories(35, 'wings', 41200, 74),
      notes: 'Deep chest touch',
      createdAtMs: Date.now() - 1 * 86400000,
    },
  ];

  const sampleProtein: ProteinLog[] = [
    {
      id: 'sample_pro_1',
      userId: 'guest',
      dateKey: days[3],
      foodName: 'Whey Protein Shake',
      serving: '1 scoop (30g)',
      proteinGrams: 25,
      calories: 120,
      relatedSetId: 'sample_set_4',
      createdAtMs: Date.now() - 3 * 86400000 + 600000,
    },
    {
      id: 'sample_pro_2',
      userId: 'guest',
      dateKey: days[4],
      foodName: 'Grilled Chicken Breast',
      serving: '150 g cooked',
      proteinGrams: 46,
      calories: 248,
      relatedSetId: 'sample_set_5',
      createdAtMs: Date.now() - 2 * 86400000 + 900000,
    },
    {
      id: 'sample_pro_3',
      userId: 'guest',
      dateKey: days[5],
      foodName: 'Boiled Eggs',
      serving: '2 large eggs',
      proteinGrams: 12,
      calories: 155,
      relatedSetId: 'sample_set_6',
      createdAtMs: Date.now() - 1 * 86400000 + 800000,
    },
    {
      id: 'sample_pro_4',
      userId: 'guest',
      dateKey: days[5],
      foodName: 'Greek Yogurt Bowl',
      serving: '200 g plain',
      proteinGrams: 20,
      calories: 130,
      relatedSetId: 'sample_set_6',
      createdAtMs: Date.now() - 1 * 86400000 + 1800000,
    },
  ];

  return {
    profile: defaultProfile,
    workoutSets: sampleSets,
    proteinLogs: sampleProtein,
    waterLogs: [],
  };
}

function loadLocalStore(): LocalStore {
  const defaultProfile = buildDefaultProfile();
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalStore>;
      if (parsed && parsed.profile && Array.isArray(parsed.workoutSets) && Array.isArray(parsed.proteinLogs)) {
        const rawProfile = parsed.profile as Record<string, unknown>;
        // Migrate old default 72kg guest seed to Ajmal's 74kg/181cm if displayName wasn't set yet
        const normalized = normalizeProfileData(
          {
            ...rawProfile,
            bodyWeightKg: !rawProfile.displayName && rawProfile.bodyWeightKg === 72 ? 74 : rawProfile.bodyWeightKg,
          },
          defaultProfile
        );
        return {
          profile: normalized,
          workoutSets: parsed.workoutSets,
          proteinLogs: parsed.proteinLogs,
          waterLogs: Array.isArray(parsed.waterLogs) ? parsed.waterLogs : [],
        };
      }
    }
  } catch {
    // fallback to initial seed
  }
  const initial = createInitialGuestData();
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // ignore storage quota errors
  }
  return initial;
}

function saveLocalStore(store: LocalStore) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

function toTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export function usePushrData() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profileReady, setProfileReady] = useState(false);

  const [localStore, setLocalStore] = useState<LocalStore>(() => loadLocalStore());
  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudSets, setCloudSets] = useState<WorkoutSet[]>([]);
  const [cloudProtein, setCloudProtein] = useState<ProteinLog[]>([]);
  const [cloudWater, setCloudWater] = useState<WaterLog[]>([]);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfileReady(false);
        setCloudProfile(null);
        setCloudSets([]);
        setCloudProtein([]);
        setCloudWater([]);
      }
    });
    return () => unsub();
  }, []);

  // Bootstrap parent /users/{userId} document on sign-in (Master Gate requirement)
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    async function ensureUserProfile(uid: string) {
      const profilePath = `users/${uid}`;
      const profileRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          await setDoc(profileRef, {
            userId: uid,
            displayName: localStore.profile.displayName || 'Ajmal',
            heightCm: localStore.profile.heightCm || 181,
            bodyWeightKg: localStore.profile.bodyWeightKg || 74,
            age: localStore.profile.age || 24,
            activityLevel: localStore.profile.activityLevel || 'active',
            goalMode: localStore.profile.goalMode || 'maintain',
            dailyRepGoal: localStore.profile.dailyRepGoal,
            dailyProteinGoal: localStore.profile.dailyProteinGoal,
            dailyCalorieGoal: localStore.profile.dailyCalorieGoal,
            dailyWaterGoalMl: localStore.profile.dailyWaterGoalMl,
            waterRemindersEnabled: localStore.profile.waterRemindersEnabled,
            waterWakeTime: localStore.profile.waterWakeTime,
            reminderEnabled: localStore.profile.reminderEnabled,
            reminderTime: localStore.profile.reminderTime,
            reminderPushUpType: localStore.profile.reminderPushUpType,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (!cancelled) {
          setProfileReady(true);
        }
      } catch (error) {
        if (!cancelled) {
          handleFirestoreError(error, OperationType.WRITE, profilePath);
        }
      }
    }

    void ensureUserProfile(user.uid);
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Attach real-time Firestore listeners once authenticated and profile exists
  useEffect(() => {
    if (!authReady || !user || !profileReady) return;
    const uid = user.uid;
    const defaultProfile = buildDefaultProfile();

    const profilePath = `users/${uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Record<string, unknown>;
          const normalized = normalizeProfileData(data, defaultProfile);
          setCloudProfile({
            userId: uid,
            ...normalized,
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, profilePath);
      }
    );

    const setsPath = `users/${uid}/workoutSets`;
    const setsQuery = query(collection(db, 'users', uid, 'workoutSets'), where('userId', '==', uid));
    const unsubSets = onSnapshot(
      setsQuery,
      (snapshot) => {
        const rows: WorkoutSet[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            dateKey: String(data.dateKey),
            setNumber: Number(data.setNumber) || 1,
            pushUpType: data.pushUpType as PushUpType,
            reps: Number(data.reps) || 0,
            durationMs: Number(data.durationMs) || 0,
            caloriesBurned: Number(data.caloriesBurned) || 0,
            notes: String(data.notes || ''),
            createdAtMs: toTimestampMs(data.createdAt),
          };
        });
        rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudSets(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, setsPath);
      }
    );

    const proteinPath = `users/${uid}/proteinLogs`;
    const proteinQuery = query(collection(db, 'users', uid, 'proteinLogs'), where('userId', '==', uid));
    const unsubProtein = onSnapshot(
      proteinQuery,
      (snapshot) => {
        const rows: ProteinLog[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            dateKey: String(data.dateKey),
            foodName: String(data.foodName),
            serving: String(data.serving),
            proteinGrams: Number(data.proteinGrams) || 0,
            calories: Number(data.calories) || 0,
            relatedSetId: String(data.relatedSetId || ''),
            createdAtMs: toTimestampMs(data.createdAt),
          };
        });
        rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudProtein(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, proteinPath);
      }
    );

    const waterPath = `users/${uid}/waterLogs`;
    const waterQuery = query(collection(db, 'users', uid, 'waterLogs'), where('userId', '==', uid));
    const unsubWater = onSnapshot(
      waterQuery,
      (snapshot) => {
        const rows: WaterLog[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId),
            dateKey: String(data.dateKey),
            slotId: String(data.slotId || 'quick_add'),
            slotLabel: String(data.slotLabel || 'Water Intake'),
            scheduledTime: String(data.scheduledTime || '07:00'),
            amountMl: Number(data.amountMl) || 250,
            createdAtMs: toTimestampMs(data.createdAt),
          };
        });
        rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudWater(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, waterPath);
      }
    );

    return () => {
      unsubProfile();
      unsubSets();
      unsubProtein();
      unsubWater();
    };
  }, [authReady, user, profileReady]);

  const activeProfile: UserProfile =
    user && cloudProfile
      ? cloudProfile
      : {
          userId: user?.uid || 'guest',
          ...localStore.profile,
        };

  const workoutSets = user ? cloudSets : localStore.workoutSets;
  const proteinLogs = user ? cloudProtein : localStore.proteinLogs;
  const waterLogs = user ? cloudWater : localStore.waterLogs;

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    setSyncing(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in right now.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setSyncing(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    await signOutUser();
  }, []);

  const updateProfileTargets = useCallback(
    async (updates: { dailyRepGoal: number; dailyProteinGoal: number; bodyWeightKg: number }) => {
      const dailyRepGoal = Math.max(
        BLUEPRINT_LIMITS.minDailyRepGoal,
        Math.min(BLUEPRINT_LIMITS.maxDailyRepGoal, Math.round(updates.dailyRepGoal))
      );
      const dailyProteinGoal = Math.max(
        BLUEPRINT_LIMITS.minDailyProteinGoal,
        Math.min(BLUEPRINT_LIMITS.maxDailyProteinGoal, Math.round(updates.dailyProteinGoal))
      );
      const bodyWeightKg = Math.max(
        BLUEPRINT_LIMITS.minBodyWeightKg,
        Math.min(BLUEPRINT_LIMITS.maxBodyWeightKg, Math.round(updates.bodyWeightKg))
      );

      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            dailyRepGoal,
            dailyProteinGoal,
            bodyWeightKg,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setLocalStore((prev) => {
          const next: LocalStore = {
            ...prev,
            profile: {
              ...prev.profile,
              dailyRepGoal,
              dailyProteinGoal,
              bodyWeightKg,
            },
          };
          saveLocalStore(next);
          return next;
        });
      }
    },
    [user]
  );

  const updateAthleteProfile = useCallback(
    async (updates: {
      displayName: string;
      heightCm: number;
      bodyWeightKg: number;
      age: number;
      activityLevel: ActivityLevel;
      goalMode: GoalMode;
      dailyProteinGoal?: number;
      dailyCalorieGoal?: number;
      dailyWaterGoalMl?: number;
    }) => {
      const displayName =
        updates.displayName.trim().slice(0, BLUEPRINT_LIMITS.displayNameMaxLength) || 'Ajmal';
      const heightCm = Math.max(
        BLUEPRINT_LIMITS.minHeightCm,
        Math.min(BLUEPRINT_LIMITS.maxHeightCm, Math.round(updates.heightCm))
      );
      const bodyWeightKg = Math.max(
        BLUEPRINT_LIMITS.minBodyWeightKg,
        Math.min(BLUEPRINT_LIMITS.maxBodyWeightKg, Math.round(updates.bodyWeightKg))
      );
      const age = Math.max(
        BLUEPRINT_LIMITS.minAge,
        Math.min(BLUEPRINT_LIMITS.maxAge, Math.round(updates.age))
      );
      const activityLevel: ActivityLevel = (['moderate', 'active', 'athlete'] as ActivityLevel[]).includes(
        updates.activityLevel
      )
        ? updates.activityLevel
        : 'active';
      const goalMode: GoalMode = (['cut', 'maintain', 'lean_bulk'] as GoalMode[]).includes(updates.goalMode)
        ? updates.goalMode
        : 'maintain';

      const computed = calculatePersonalizedTargets({
        heightCm,
        bodyWeightKg,
        age,
        activityLevel,
        goalMode,
      });

      const dailyProteinGoal = Math.max(
        BLUEPRINT_LIMITS.minDailyProteinGoal,
        Math.min(
          BLUEPRINT_LIMITS.maxDailyProteinGoal,
          Math.round(updates.dailyProteinGoal ?? computed.dailyProteinGoal)
        )
      );
      const dailyCalorieGoal = Math.max(
        BLUEPRINT_LIMITS.minDailyCalorieGoal,
        Math.min(
          BLUEPRINT_LIMITS.maxDailyCalorieGoal,
          Math.round(updates.dailyCalorieGoal ?? computed.dailyCalorieGoal)
        )
      );
      const dailyWaterGoalMl = Math.max(
        BLUEPRINT_LIMITS.minDailyWaterGoalMl,
        Math.min(
          BLUEPRINT_LIMITS.maxDailyWaterGoalMl,
          Math.round(updates.dailyWaterGoalMl ?? computed.dailyWaterGoalMl)
        )
      );

      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            displayName,
            heightCm,
            bodyWeightKg,
            age,
            activityLevel,
            goalMode,
            dailyProteinGoal,
            dailyCalorieGoal,
            dailyWaterGoalMl,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setLocalStore((prev) => {
          const next: LocalStore = {
            ...prev,
            profile: {
              ...prev.profile,
              displayName,
              heightCm,
              bodyWeightKg,
              age,
              activityLevel,
              goalMode,
              dailyProteinGoal,
              dailyCalorieGoal,
              dailyWaterGoalMl,
            },
          };
          saveLocalStore(next);
          return next;
        });
      }
    },
    [user]
  );

  const updateWaterSettings = useCallback(
    async (updates: {
      waterRemindersEnabled: boolean;
      waterWakeTime: string;
      dailyWaterGoalMl: number;
    }) => {
      const waterRemindersEnabled = Boolean(updates.waterRemindersEnabled);
      const waterWakeTime = BLUEPRINT_LIMITS.reminderTimePattern.test(updates.waterWakeTime)
        ? updates.waterWakeTime
        : '07:00';
      const dailyWaterGoalMl = Math.max(
        BLUEPRINT_LIMITS.minDailyWaterGoalMl,
        Math.min(BLUEPRINT_LIMITS.maxDailyWaterGoalMl, Math.round(updates.dailyWaterGoalMl))
      );

      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            waterRemindersEnabled,
            waterWakeTime,
            dailyWaterGoalMl,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setLocalStore((prev) => {
          const next: LocalStore = {
            ...prev,
            profile: {
              ...prev.profile,
              waterRemindersEnabled,
              waterWakeTime,
              dailyWaterGoalMl,
            },
          };
          saveLocalStore(next);
          return next;
        });
      }
    },
    [user]
  );

  const updateReminderSettings = useCallback(
    async (updates: {
      reminderEnabled: boolean;
      reminderTime: string;
      reminderPushUpType: PushUpType;
    }) => {
      const reminderEnabled = Boolean(updates.reminderEnabled);
      const reminderTime = BLUEPRINT_LIMITS.reminderTimePattern.test(updates.reminderTime)
        ? updates.reminderTime
        : '18:00';
      const reminderPushUpType: PushUpType = (['shoulder', 'bicep', 'tricep', 'wings'] as PushUpType[]).includes(
        updates.reminderPushUpType
      )
        ? updates.reminderPushUpType
        : 'shoulder';

      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            reminderEnabled,
            reminderTime,
            reminderPushUpType,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setLocalStore((prev) => {
          const next: LocalStore = {
            ...prev,
            profile: {
              ...prev.profile,
              reminderEnabled,
              reminderTime,
              reminderPushUpType,
            },
          };
          saveLocalStore(next);
          return next;
        });
      }
    },
    [user]
  );

  const addWorkoutSet = useCallback(
    async (input: {
      pushUpType: PushUpType;
      reps: number;
      durationMs: number;
      notes?: string;
      dateKey?: string;
      caloriesBurnedOverride?: number;
    }): Promise<WorkoutSet> => {
      const dateKey =
        input.dateKey && BLUEPRINT_LIMITS.dateKeyPattern.test(input.dateKey)
          ? input.dateKey
          : getLocalDateKey();
      const reps = Math.max(1, Math.min(BLUEPRINT_LIMITS.maxReps, Math.round(input.reps)));
      const durationMs = Math.max(0, Math.min(BLUEPRINT_LIMITS.maxDurationMs, Math.round(input.durationMs)));
      const computedCalories =
        typeof input.caloriesBurnedOverride === 'number' && Number.isFinite(input.caloriesBurnedOverride)
          ? Math.max(0, Math.round(input.caloriesBurnedOverride * 10) / 10)
          : calculatePushUpCalories(reps, input.pushUpType, durationMs, activeProfile.bodyWeightKg);
      const caloriesBurned = Math.min(BLUEPRINT_LIMITS.maxCaloriesBurned, computedCalories);
      const notes = (input.notes || '').trim().slice(0, BLUEPRINT_LIMITS.notesMaxLength);
      const existingTodayCount = workoutSets.filter((s) => s.dateKey === dateKey).length;
      const setNumber = Math.min(100, existingTodayCount + 1);
      const setId = generateSafeDocId('set');

      if (user) {
        const path = `users/${user.uid}/workoutSets/${setId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'workoutSets', setId), {
            userId: user.uid,
            dateKey,
            setNumber,
            pushUpType: input.pushUpType,
            reps,
            durationMs,
            caloriesBurned,
            notes,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
        return {
          id: setId,
          userId: user.uid,
          dateKey,
          setNumber,
          pushUpType: input.pushUpType,
          reps,
          durationMs,
          caloriesBurned,
          notes,
          createdAtMs: Date.now(),
        };
      }

      const newSet: WorkoutSet = {
        id: setId,
        userId: 'guest',
        dateKey,
        setNumber,
        pushUpType: input.pushUpType,
        reps,
        durationMs,
        caloriesBurned,
        notes,
        createdAtMs: Date.now(),
      };
      setLocalStore((prev) => {
        const next: LocalStore = {
          ...prev,
          workoutSets: [newSet, ...prev.workoutSets],
        };
        saveLocalStore(next);
        return next;
      });
      return newSet;
    },
    [user, workoutSets, activeProfile.bodyWeightKg]
  );

  const deleteWorkoutSet = useCallback(
    async (setId: string) => {
      if (user) {
        const path = `users/${user.uid}/workoutSets/${setId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'workoutSets', setId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else {
        setLocalStore((prev) => {
          const next: LocalStore = {
            ...prev,
            workoutSets: prev.workoutSets.filter((s) => s.id !== setId),
          };
          saveLocalStore(next);
          return next;
        });
      }
    },
    [user]
  );

  const addProteinLog = useCallback(
    async (input: {
      foodName: string;
      serving: string;
      proteinGrams: number;
      calories: number;
      relatedSetId?: string;
      dateKey?: string;
    }): Promise<ProteinLog> => {
      const dateKey =
        input.dateKey && BLUEPRINT_LIMITS.dateKeyPattern.test(input.dateKey)
          ? input.dateKey
          : getLocalDateKey();
      const foodName = input.foodName.trim().slice(0, BLUEPRINT_LIMITS.foodNameMaxLength) || 'Protein Meal';
      const serving = input.serving.trim().slice(0, BLUEPRINT_LIMITS.servingMaxLength) || '1 serving';
      const proteinGrams = Math.max(
        0,
        Math.min(BLUEPRINT_LIMITS.maxProteinGrams, Math.round(input.proteinGrams * 10) / 10)
      );
      const calories = Math.max(0, Math.min(BLUEPRINT_LIMITS.maxFoodCalories, Math.round(input.calories)));
      const rawRelated = (input.relatedSetId || '').trim().slice(0, BLUEPRINT_LIMITS.idMaxLength);
      const relatedSetId = BLUEPRINT_LIMITS.idPattern.test(rawRelated) ? rawRelated : '';
      const logId = generateSafeDocId('pro');

      if (user) {
        const path = `users/${user.uid}/proteinLogs/${logId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'proteinLogs', logId), {
            userId: user.uid,
            dateKey,
            foodName,
            serving,
            proteinGrams,
            calories,
            relatedSetId,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
        return {
          id: logId,
          userId: user.uid,
          dateKey,
          foodName,
          serving,
          proteinGrams,
          calories,
          relatedSetId,
          createdAtMs: Date.now(),
        };
      }

      const newLog: ProteinLog = {
        id: logId,
        userId: 'guest',
        dateKey,
        foodName,
        serving,
        proteinGrams,
        calories,
        relatedSetId,
        createdAtMs: Date.now(),
      };
      setLocalStore((prev) => {
        const next: LocalStore = {
          ...prev,
          proteinLogs: [newLog, ...prev.proteinLogs],
        };
        saveLocalStore(next);
        return next;
      });
      return newLog;
    },
    [user]
  );

  const deleteProteinLog = useCallback(
    async (logId: string) => {
      if (user) {
        const path = `users/${user.uid}/proteinLogs/${logId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'proteinLogs', logId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else {
        setLocalStore((prev) => {
          const next: LocalStore = {
            ...prev,
            proteinLogs: prev.proteinLogs.filter((p) => p.id !== logId),
          };
          saveLocalStore(next);
          return next;
        });
      }
    },
    [user]
  );

  const addWaterLog = useCallback(
    async (input: {
      slotId: string;
      slotLabel: string;
      scheduledTime: string;
      amountMl: number;
      dateKey?: string;
    }): Promise<WaterLog> => {
      const dateKey =
        input.dateKey && BLUEPRINT_LIMITS.dateKeyPattern.test(input.dateKey)
          ? input.dateKey
          : getLocalDateKey();
      const rawSlot = input.slotId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, BLUEPRINT_LIMITS.slotIdMaxLength);
      const slotId = rawSlot || 'quick_add';
      const slotLabel =
        input.slotLabel.trim().slice(0, BLUEPRINT_LIMITS.slotLabelMaxLength) || 'Water Intake';
      const scheduledTime = BLUEPRINT_LIMITS.reminderTimePattern.test(input.scheduledTime)
        ? input.scheduledTime
        : '07:00';
      const amountMl = Math.max(
        BLUEPRINT_LIMITS.minWaterAmountMl,
        Math.min(BLUEPRINT_LIMITS.maxWaterAmountMl, Math.round(input.amountMl))
      );
      const logId = generateSafeDocId('water');

      if (user) {
        const path = `users/${user.uid}/waterLogs/${logId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'waterLogs', logId), {
            userId: user.uid,
            dateKey,
            slotId,
            slotLabel,
            scheduledTime,
            amountMl,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
        return {
          id: logId,
          userId: user.uid,
          dateKey,
          slotId,
          slotLabel,
          scheduledTime,
          amountMl,
          createdAtMs: Date.now(),
        };
      }

      const newLog: WaterLog = {
        id: logId,
        userId: 'guest',
        dateKey,
        slotId,
        slotLabel,
        scheduledTime,
        amountMl,
        createdAtMs: Date.now(),
      };
      setLocalStore((prev) => {
        const next: LocalStore = {
          ...prev,
          waterLogs: [newLog, ...prev.waterLogs],
        };
        saveLocalStore(next);
        return next;
      });
      return newLog;
    },
    [user]
  );

  const deleteWaterLog = useCallback(
    async (logId: string) => {
      if (user) {
        const path = `users/${user.uid}/waterLogs/${logId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'waterLogs', logId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else {
        setLocalStore((prev) => {
          const next: LocalStore = {
            ...prev,
            waterLogs: prev.waterLogs.filter((w) => w.id !== logId),
          };
          saveLocalStore(next);
          return next;
        });
      }
    },
    [user]
  );

  return {
    user,
    authReady,
    authError,
    syncing,
    profile: activeProfile,
    workoutSets,
    proteinLogs,
    waterLogs,
    signIn: handleSignIn,
    signOut: handleSignOut,
    updateProfileTargets,
    updateAthleteProfile,
    updateWaterSettings,
    updateReminderSettings,
    addWorkoutSet,
    deleteWorkoutSet,
    addProteinLog,
    deleteProteinLog,
    addWaterLog,
    deleteWaterLog,
  };
}
