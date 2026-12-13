import type { Bmi, CompletedWorkout, Entry, Goal, Health, Occurrence, Reminder } from '@/types';

export const metrics = {
  weight: { label: 'Body Weight', unit: 'kg' },
  caloriesBurned: { label: 'Calories Burned', unit: 'kcal' },
  steps: { label: 'Daily Steps', unit: 'steps' },
  heartRate: { label: 'Heart Rate', unit: 'bpm' },
};
export type Metric = keyof typeof metrics;
export const metricKeys = Object.keys(metrics) as Metric[];
export const localDate = (date = new Date()) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
export const dateFromKey = (date: string) => new Date(`${date}T00:00:00`);
export function offsetDate(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
export const dateLabel = (date: string) => dateFromKey(date).toLocaleDateString('en', { month: 'short', day: 'numeric' });
export const numberLabel = (value: number) => value.toLocaleString('en', { maximumFractionDigits: 1 });
export const sortHealth = <T extends Health>(items: T[]) => [...items].sort((a, b) => b.date.localeCompare(a.date));
export const dayCount = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
export const weekStart = (now = new Date()) => localDate(offsetDate(now, -((now.getDay() + 6) % 7)));
export const countWeek = (items: CompletedWorkout[]) => items.filter(item => item.completedAt && localDate(item.completedAt.toDate()) >= weekStart() && localDate(item.completedAt.toDate()) <= localDate()).length;
export function calculateBmi(weight: number, height: number): Bmi {
  if (!Number.isFinite(weight) || weight <= 0 || weight > 700 || !Number.isFinite(height) || height <= 0 || height > 300) throw new Error('Enter a positive weight up to 700 kg and height up to 300 cm.');
  const bmi = Math.round(weight / ((height / 100) ** 2) * 10) / 10;
  if (!Number.isFinite(bmi) || bmi <= 0 || bmi > 1000) throw new Error('Check the weight and height and try again.');
  return { weight, height, bmi, classification: bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal weight' : bmi < 30 ? 'Overweight' : 'Obesity' };
}
export const reminderCategories = ['Workout schedule', 'Water intake', 'Weight tracking', 'Stretching', 'Rest days', 'Custom'];
export const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function occursOn(item: Reminder, date: string) {
  const offset = dayCount(date, item.scheduledDate);
  if (offset < 0) return false;
  switch (item.repeatType) {
    case 'daily': return true;
    case 'weekly': return offset % 7 === 0;
    case 'days': return item.repeatDays.includes(dateFromKey(date).getDay());
    case 'interval': return offset % item.interval === 0;
    default: return offset === 0;
  }
}
export function reminderRows(items: Entry<Reminder>[], history: Occurrence[], now = new Date()) {
  const today = localDate(now);
  const completed = new Set(history.map(item => `${item.reminderId}_${item.date}`));
  return items.map(item => {
    const isDone = (date: string) => completed.has(`${item.id}_${date}`) || (item.repeatType === 'once' && item.completed);
    let date = item.scheduledDate;
    if (occursOn(item, today)) date = today;
    else if (item.repeatType !== 'once') {
      const start = dateFromKey(item.scheduledDate > today ? item.scheduledDate : today);
      for (let offset = 0; offset <= Math.max(7, item.interval); offset++) {
        const candidate = localDate(offsetDate(start, offset));
        if (occursOn(item, candidate)) { date = candidate; break; }
      }
      if (item.scheduledDate < today) {
        for (let offset = 1; offset <= Math.max(7, item.interval); offset++) {
          const candidate = localDate(offsetDate(now, -offset));
          if (occursOn(item, candidate)) {
            if (!isDone(candidate)) date = candidate;
            break;
          }
        }
      }
    }
    const done = isDone(date);
    const due = new Date(`${date}T${item.scheduledTime}`);
    const status = done ? 'Completed' : !item.enabled ? 'Paused' : due < now ? 'Overdue' : date === today ? 'Today' : 'Upcoming';
    return { item, date, status, done, due };
  }).sort((a, b) => a.due.getTime() - b.due.getTime());
}
export const goalTypes = {
  weight: { title: 'Target weight', unit: 'kg' },
  steps: { title: 'Daily steps', unit: 'steps' },
  caloriesBurned: { title: 'Daily calories burned', unit: 'kcal' },
  workouts: { title: 'Weekly workouts', unit: 'workouts' },
};
export function goalProgress(goal: Goal, health: Health[], workouts: CompletedWorkout[]) {
  const today = health.find(item => item.date === localDate());
  const weight = sortHealth(health).find(item => item.date <= localDate() && item.weight !== null)?.weight;
  const current = goal.goalType === 'workouts' ? countWeek(workouts) : goal.goalType === 'weight' ? weight : today?.[goal.goalType as 'steps' | 'caloriesBurned'];
  const start = goal.startingValue;
  const target = goal.targetValue;
  const fraction = current == null ? 0 : goal.goalType !== 'weight' ? current / target : start == null || start === target ? (current === target ? 1 : 0) : (current - start) / (target - start);
  return { current, percent: Math.round(Math.max(0, Math.min(1, fraction)) * 100) };
}
export function errorMessage(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === 'auth/email-already-in-use') return 'That username is already taken.';
  if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-login-credentials'].includes(code ?? '')) return 'The username or password is incorrect.';
  if (code === 'auth/too-many-requests') return 'Too many attempts. Wait a moment and try again.';
  if (code === 'auth/weak-password') return 'Choose a stronger password with at least 8 characters.';
  if (code) return 'Could not complete the request. Check your connection and try again.';
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
