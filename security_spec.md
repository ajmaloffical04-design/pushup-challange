# Security Specification (Phase 0 — Payload-First Security TDD)

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`. Listing `/users` is strictly forbidden.
2. A `WorkoutSet` at `/users/{userId}/workoutSets/{setId}` cannot exist without an existing parent `/users/{userId}` document belonging to `request.auth.uid`.
3. A `ProteinLog` at `/users/{userId}/proteinLogs/{logId}` cannot exist without an existing parent `/users/{userId}` document belonging to `request.auth.uid`.
4. A `WaterLog` at `/users/{userId}/waterLogs/{logId}` cannot exist without an existing parent `/users/{userId}` document belonging to `request.auth.uid`, and `amountMl` must stay within `50..2000`.
5. All `createdAt` timestamps must equal `request.time` on create and remain strictly immutable on update.
6. All `pushUpType`, `activityLevel`, and `goalMode` values must belong to their closed allowlist enums.
7. All string fields must enforce explicit `.size()` bounds and ID/date/time regex patterns; all numeric fields must enforce domain min/max limits (`heightCm: 100..240`, `bodyWeightKg: 30..250`, `dailyWaterGoalMl: 1000..8000`, `dailyCalorieGoal: 1000..6000`).
8. Shadow/extra fields (e.g., `role`, `isAdmin`, `isVerified`) must be rejected via strict `hasOnly()` checks on both create and update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Profile**: Create `/users/userA` with `{ userId: "userB", ... }`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` creating `/users/userA` or `/users/userA/waterLogs/w1`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection (Privilege Escalation)**: Create `/users/userA` with `{ ..., isAdmin: true }`. Expected: `PERMISSION_DENIED`.
4. **Cross-User Read (PII/Data Isolation)**: `userB` attempting `get` on `/users/userA`, `/users/userA/workoutSets/set1`, or `/users/userA/waterLogs/w1`. Expected: `PERMISSION_DENIED`.
5. **User Collection Enumeration**: Any signed-in user attempting `list` on `/users`. Expected: `PERMISSION_DENIED`.
6. **Orphaned Subcollection Write**: Creating `/users/userA/waterLogs/w1` when `/users/userA` does not exist. Expected: `PERMISSION_DENIED`.
7. **Invalid Enum Poisoning**: Creating/updating `UserProfile` with `activityLevel: "superhuman"` or `WorkoutSet` with `pushUpType: "chest_hack"`. Expected: `PERMISSION_DENIED`.
8. **Timestamp Forgery**: Creating a `WaterLog` or `WorkoutSet` with client-backdated `createdAt` instead of `request.time`. Expected: `PERMISSION_DENIED`.
9. **ID Poisoning**: Creating a document with a 200-character or special-character document ID (`logId = "a".repeat(200)`). Expected: `PERMISSION_DENIED`.
10. **Value Poisoning on Update**: Updating `UserProfile.heightCm` to `999` or updating `displayName` to a 500-character string. Expected: `PERMISSION_DENIED`.
11. **Immutable Field Tampering**: Updating `UserProfile` or `WaterLog` and attempting to alter `userId` or `createdAt`. Expected: `PERMISSION_DENIED`.
12. **Resource Exhaustion / Out-of-Bounds Hydration**: Creating `WaterLog` with `amountMl: 50000` or `scheduledTime: "99:99"`. Expected: `PERMISSION_DENIED`.
