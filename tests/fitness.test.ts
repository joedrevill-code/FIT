import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { calculateBmi, goalProgress, occursOn, reminderRows } from '../lib/utils/fitness';
import { internalIdentifier, normalizeUsername, validUsername } from '../lib/validations/auth';
import { recommend, workouts } from '../data/workouts';
import type { Entry, Reminder } from '../types';
test('username normalization and internal identity', () => {
  assert.equal(normalizeUsername('  RUN_ner '), 'run_ner');
  assert.equal(internalIdentifier(' RUN_NER  '), 'run_ner@fittrack.invalid');
  assert.equal(validUsername('run_ner'), true);
  for (const name of ['ab', 'a'.repeat(25), 'a b', 'name@test']) assert.equal(validUsername(name), false);
});
test('BMI calculations and adult category boundaries', () => {
  assert.equal(calculateBmi(68.5, 175).bmi, 22.4);
  for (const [value, category] of [[18.4,'Underweight'], [18.5,'Normal weight'], [24.9,'Normal weight'], [25,'Overweight'], [30,'Obesity']] as const)
    assert.equal(calculateBmi(value, 100).classification, category);
  for (const value of [0, -1, Infinity, NaN]) assert.throws(() => calculateBmi(value, 175));
});
const row: Entry<Reminder> = { id: 'water', title: 'Water', description: '', category: 'Water intake', scheduledDate: '2026-12-01', scheduledTime: '18:00', repeatType: 'daily', repeatDays: [], interval: 1, enabled: true, completed: false };
test('weekly, selected-day and custom interval recurrences', () => {
  assert.equal(occursOn({ ...row, repeatType: 'weekly' }, '2026-12-08'), true);
  assert.equal(occursOn({ ...row, repeatType: 'weekly' }, '2026-12-09'), false);
  assert.equal(occursOn({ ...row, repeatType: 'days', repeatDays: [3] }, '2026-12-09'), true);
  assert.equal(occursOn({ ...row, repeatType: 'interval', interval: 3 }, '2026-12-07'), true);
  assert.equal(occursOn(row, '2026-11-30'), false);
});
test('completion stays scoped to the reminder occurrence', () => {
  const history = [{ reminderId: row.id, date: '2026-12-01' }];
  assert.equal(reminderRows([row], history, new Date(2026, 11, 1, 19))[0].status, 'Completed');
  assert.equal(reminderRows([row], history, new Date(2026, 11, 2, 10))[0].status, 'Today');
  assert.equal(reminderRows([row], history, new Date(2026, 11, 2, 19))[0].status, 'Overdue');
});
test('recommendations favor preferred equipment, experience and goals', () => {
  const profile = { fitnessGoal: 'Muscle building', experienceLevel: 'Intermediate', preferredWorkouts: ['Upper body'], availableEquipment: ['Dumbbells'], preferredWorkoutDuration: 30 };
  assert.equal(recommend(profile)[0].id, 'upper-strength');
  assert.ok(recommend({ ...profile, availableEquipment: [] }).every(workout => !workout.equipment.length));
});
test('each workout and movement has an illustration and one to two minutes of rest', () => {
  const coverImages = new Set(workouts.map(workout => workout.image));
  assert.equal(coverImages.size, workouts.length);
  const exercises = new Map(workouts.flatMap(workout => workout.exercises.map(exercise => [exercise.name, exercise] as const)));
  assert.equal(new Set([...exercises.values()].map(exercise => exercise.image)).size, exercises.size);
  for (const exercise of workouts.flatMap(workout => workout.exercises)) {
    assert.ok(exercise.rest >= 60 && exercise.rest <= 120, exercise.name);
    assert.ok(exercise.imageAlt.trim(), exercise.name);
    assert.ok(existsSync(`public${exercise.image}`), exercise.image);
  }
});
test('weight goal progress respects gain and loss targets', () => {
  const health = [{ date: '2026-01-01', weight: 75, steps: null, heartRate: null, caloriesBurned: null, notes: '' }];
  const goal = { title: 'Weight', goalType: 'weight', targetValue: 80, startingValue: 70, targetDate: '', status: 'active', unit: 'kg' };
  assert.equal(goalProgress(goal, health, []).percent, 50);
  assert.equal(goalProgress({ ...goal, targetValue: 70, startingValue: 80 }, health, []).percent, 50);
});
