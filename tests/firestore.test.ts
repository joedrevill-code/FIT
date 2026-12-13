import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';

let env: RulesTestEnvironment;
const profile = (uid: string, username: string) => ({ uid, username, age: null, height: null, currentWeight: null, targetWeight: null,
  fitnessGoal: 'General fitness', experienceLevel: 'Beginner', preferredWorkouts: [], availableEquipment: [], preferredWorkoutDuration: 30,
  avatar: 'AL', dailyStepGoal: null, weeklyWorkoutGoal: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
const health = () => ({ date: '2026-01-01', weight: 70, steps: 5432, heartRate: 72, caloriesBurned: 300, notes: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
const alice = () => env.authenticatedContext('alice', { email: 'alice@fittrack.invalid' }).firestore();
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-fittrack', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  await env.clearFirestore();
  await assertSucceeds(setDoc(doc(alice(), 'users/alice'), profile('alice', 'alice')));
});
after(async () => { await env?.cleanup(); });
test('private profile and subcollections deny other and anonymous users', async () => {
  const record = 'users/alice/healthMetrics/2026-01-01';
  await assertSucceeds(setDoc(doc(alice(), record), health()));
  for (const client of [env.authenticatedContext('bob', { email: 'bob@fittrack.invalid' }), env.unauthenticatedContext()]) {
    const db = client.firestore();
    await assertFails(getDoc(doc(db, 'users/alice')));
    await assertFails(getDoc(doc(db, record)));
    await assertFails(getDocs(collection(db, 'users/alice/healthMetrics')));
    await assertFails(setDoc(doc(db, record), health()));
    await assertFails(deleteDoc(doc(db, record)));
    for (const name of ['bmiHistory','workoutHistory','goals','reminders','reminderOccurrences']) {
      await assertFails(getDocs(collection(db, `users/alice/${name}`)));
      await assertFails(setDoc(doc(db, `users/alice/${name}/example`), {}));
    }
  }
});
test('owner CRUD and immutable identity with schema validation', async () => {
  const db = alice();
  const ref = doc(db, 'users/alice/healthMetrics/2026-01-01');
  await assertSucceeds(getDoc(ref));
  await assertSucceeds(updateDoc(ref, { steps: 7000, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(ref, { steps: '7000', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(ref, { password: 'forbidden', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(db, 'users/alice'), { username: 'renamed', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(db, 'users/alice'), { preferredWorkouts: ['invalid'], updatedAt: serverTimestamp() }));
  await assertSucceeds(deleteDoc(ref));
});
test('owner can store BMI, workout, goals, reminders and recurring completion', async () => {
  const db = alice();
  await assertSucceeds(setDoc(doc(db, 'users/alice/bmiHistory/example'), { weight: 68.5, height: 175, bmi: 22.4, classification: 'Normal weight', createdAt: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(db, 'users/alice/workoutHistory/example'), { workoutId: 'upper-strength', workoutName: 'Upper Body Strength', category: 'Upper body', duration: 30, difficulty: 'Intermediate', completedExercises: ['Dumbbell curl'], completedAt: serverTimestamp() }));
  await assertSucceeds(setDoc(doc(db, 'users/alice/goals/steps'), { title: 'Steps', goalType: 'steps', targetValue: 10000, startingValue: 0, targetDate: '', unit: 'steps', status: 'active', createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  const reminder = doc(db, 'users/alice/reminders/workout');
  await assertSucceeds(setDoc(reminder, { title: 'Workout', description: '', category: 'Workout schedule', scheduledDate: '2026-01-01', scheduledTime: '18:00', repeatType: 'daily', repeatDays: [], interval: 1, enabled: true, completed: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  const batch = writeBatch(db);
  batch.set(doc(db, 'users/alice/reminderOccurrences/workout_2026-01-01'), { reminderId: 'workout', date: '2026-01-01', completedAt: serverTimestamp() });
  await assertSucceeds(batch.commit());
  await assertFails(setDoc(doc(db, 'users/alice/reminderOccurrences/missing_2026-01-01'), { reminderId: 'missing', date: '2026-01-01', completedAt: serverTimestamp() }));
});
