import type { Timestamp } from 'firebase/firestore';
export type Profile = {
  uid: string; username: string; age: number | null; height: number | null; currentWeight: number | null;
  targetWeight: number | null; fitnessGoal: string; experienceLevel: string; preferredWorkouts: string[];
  availableEquipment: string[]; preferredWorkoutDuration: number; avatar: string;
  dailyStepGoal: number | null; weeklyWorkoutGoal: number | null; createdAt?: Timestamp; updatedAt?: Timestamp;
};
export type Health = { date: string; weight: number | null; caloriesBurned: number | null; steps: number | null; heartRate: number | null; notes: string };
export type Bmi = { weight: number; height: number; bmi: number; classification: string; createdAt?: Timestamp };
export type CompletedWorkout = { workoutId: string; workoutName: string; category: string; duration: number; difficulty: string; completedExercises: string[]; completedAt?: Timestamp };
export type Reminder = { title: string; description: string; category: string; scheduledDate: string; scheduledTime: string; repeatType: string; repeatDays: number[]; interval: number; enabled: boolean; completed: boolean };
export type Occurrence = { reminderId: string; date: string; completedAt?: Timestamp };
export type Goal = { title: string; goalType: string; targetValue: number; startingValue: number | null; unit: string; targetDate: string; status: string };
export type Entry<T> = T & { id: string };
export type Records = { healthMetrics: Health; bmiHistory: Bmi; workoutHistory: CompletedWorkout; reminders: Reminder; reminderOccurrences: Occurrence; goals: Goal };
