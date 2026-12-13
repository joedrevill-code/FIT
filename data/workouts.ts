import type { Profile } from '@/types';
export const categories = ['Full body', 'Upper body', 'Lower body', 'Cardio', 'Strength', 'Core', 'Stretching', 'Bodyweight'];
export const equipment = ['Dumbbells', 'Exercise mat', 'Treadmill'];
export const fitnessGoals = ['Weight management', 'Muscle building', 'Strength improvement', 'Endurance improvement', 'General fitness', 'Maintaining current fitness'];
export const difficulty = ['Beginner', 'Intermediate', 'Advanced'];
type RestSeconds = 60 | 90 | 120;
type Exercise = { name: string; instructions: string; sets: number; reps: string; rest: RestSeconds; image: string; imageAlt: string };
export type Workout = { id: string; title: string; category: string; duration: number; difficulty: string; equipment: string[]; image: string; description: string; goals: string[]; exercises: Exercise[] };
function exercise(slug: string, name: string, instructions: string, sets: number, reps: string, rest: RestSeconds, imageAlt: string): Exercise {
  return { name, instructions, sets, reps, rest, image: `/images/exercises/${slug}.webp`, imageAlt };
}
const squat = exercise('bodyweight-squat', 'Bodyweight squat',
  'Stand with feet about shoulder width apart. Bend your hips and knees, keep your heels grounded, then stand tall.',
  3, '10 reps', 90, 'A standing position followed by a squat with hips back and heels planted.');
const lunge = exercise('reverse-lunge', 'Reverse lunge',
  'Step back and bend both knees. Press through your front foot to stand, then alternate sides.',
  3, '8 per side', 90, 'Standing tall, then stepping back and lowering the rear knee toward the floor.');
const plank = exercise('forearm-plank', 'Forearm plank',
  'Place your elbows below your shoulders. Brace your abdomen and keep a straight line from head to heels.',
  3, '25 seconds', 60, 'Side view of a forearm plank with elbows under shoulders and a straight line from head to heels.');
const bridge = exercise('glute-bridge', 'Glute bridge',
  'Lie face up with knees bent. Press through your heels to raise your hips and lower them slowly.',
  3, '12 reps', 60, 'Two bridge positions showing the hips resting on the mat, then lifted with feet and shoulders planted.');
const push = exercise('incline-push-up', 'Incline push-up',
  'Place your hands on a stable bench or countertop. Lower your chest toward it while keeping your body in a straight line, then press away.',
  3, '8 reps', 90, 'Two incline push-up positions showing straight arms, then bent elbows with the chest closer to the bench.');
const curl = exercise('dumbbell-curl', 'Dumbbell curl',
  'Stand tall with elbows close to your sides. Curl the weights without swinging and lower them slowly.',
  3, '10 reps', 90, 'Dumbbells at the thighs, followed by dumbbells curled toward the shoulders.');
const row = exercise('bent-over-dumbbell-row', 'Bent-over dumbbell row',
  'Hinge at your hips with soft knees. Draw the dumbbells toward your ribs, then lower with control.',
  3, '10 reps', 120, 'Two hip-hinged positions showing dumbbells hanging below the shoulders, then drawn toward the ribs.');
const press = exercise('dumbbell-overhead-press', 'Dumbbell overhead press',
  'Start with dumbbells at shoulder height. Press up while keeping your ribs stacked over your hips.',
  3, '8 reps', 120, 'Dumbbells held at shoulder height, then pressed overhead while standing upright.');
const walk = exercise('brisk-walk', 'Brisk walk',
  'Start at an easy pace. Gradually increase your speed while keeping your shoulders relaxed.',
  3, '3 minutes', 60, 'Side view of a person walking upright on a treadmill with a natural arm swing.');
const jog = exercise('steady-jog', 'Steady jog',
  'Set a comfortable pace. Use short, controlled strides and slow to a walk between sets.',
  3, '2 minutes', 90, 'Side view of a person jogging on a treadmill with a relaxed, short stride.');
const hip = exercise('half-kneeling-hip-stretch', 'Half-kneeling hip stretch',
  'Kneel on one knee, gently tuck your pelvis, and shift forward until you feel a light stretch.',
  2, '30 seconds per side', 60, 'Upright position with one foot flat in front and the opposite knee resting on the mat.');
const reach = exercise('thoracic-rotation', 'Thoracic rotation',
  'Lie on your side with your knees bent and stacked. Start with both arms reaching forward, then open the top arm toward the floor behind you.',
  2, '8 per side', 60, 'Side-lying open-book stretch showing the top arm rotating away as the bent knees stay together.');
const deadBug = exercise('dead-bug', 'Dead bug',
  'Lie face up with arms reaching toward the ceiling and knees bent at 90 degrees. Slowly extend one arm and the opposite leg, then switch sides.',
  3, '8 per side', 60, 'A face-up position with arms and knees raised, followed by an opposite arm and leg extension.');
export const workouts: Workout[] = [
  { id: 'upper-strength', title: 'Upper Body Strength', category: 'Upper body', duration: 30, difficulty: 'Intermediate', equipment: ['Dumbbells'], image: curl.image, description: 'Build strength and improve muscle endurance with controlled upper-body movements.', goals: ['Muscle building', 'Strength improvement'], exercises: [curl, row, press] },
  { id: 'cardio-intervals', title: 'Cardio Intervals', category: 'Cardio', duration: 35, difficulty: 'Intermediate', equipment: ['Treadmill'], image: jog.image, description: 'Alternate brisk walking and easy jogging to practice pacing and build endurance.', goals: ['Weight management', 'Endurance improvement'], exercises: [walk, jog, walk] },
  { id: 'daily-mobility', title: 'Daily Mobility Flow', category: 'Stretching', duration: 15, difficulty: 'Beginner', equipment: [], image: hip.image, description: 'Move through gentle hip and upper-back stretches to break up a sedentary day.', goals: ['General fitness', 'Maintaining current fitness'], exercises: [hip, reach, bridge] },
  { id: 'foundation', title: 'Full Body Foundation', category: 'Full body', duration: 25, difficulty: 'Beginner', equipment: [], image: squat.image, description: 'Train basic squat, push, and brace patterns in a compact full-body session.', goals: ['General fitness', 'Strength improvement'], exercises: [squat, push, plank] },
  { id: 'lower-body', title: 'Lower Body Balance', category: 'Lower body', duration: 25, difficulty: 'Beginner', equipment: [], image: lunge.image, description: 'Work on single-leg control and lower-body strength with three simple exercises.', goals: ['General fitness', 'Strength improvement'], exercises: [lunge, bridge, squat] },
  { id: 'power', title: 'Dumbbell Power Circuit', category: 'Strength', duration: 40, difficulty: 'Advanced', equipment: ['Dumbbells'], image: press.image, description: 'Pair controlled presses and rows with lower-body work in a longer strength session.', goals: ['Muscle building', 'Strength improvement'], exercises: [{ ...press, sets: 4 }, { ...row, sets: 4 }, { ...lunge, sets: 4 }, curl] },
  { id: 'core', title: 'Core Stability', category: 'Core', duration: 20, difficulty: 'Beginner', equipment: ['Exercise mat'], image: deadBug.image, description: 'Practice midsection control with slow, deliberate movements and short holds.', goals: ['General fitness', 'Strength improvement'], exercises: [deadBug, plank, bridge] },
  { id: 'bodyweight', title: 'Bodyweight Express', category: 'Bodyweight', duration: 25, difficulty: 'Intermediate', equipment: [], image: push.image, description: 'Fit a short workout without weights around a busy schedule.', goals: ['Maintaining current fitness', 'Endurance improvement'], exercises: [push, lunge, squat, plank] },
];
export function recommend(profile: Pick<Profile, 'fitnessGoal' | 'experienceLevel' | 'preferredWorkouts' | 'availableEquipment' | 'preferredWorkoutDuration'>) {
  const score = (workout: Workout) =>
    (workout.goals.includes(profile.fitnessGoal) ? 5 : 0) +
    (workout.difficulty === profile.experienceLevel ? 4 : 0) +
    (profile.preferredWorkouts.includes(workout.category) ? 5 : 0) -
    Math.abs(workout.duration - profile.preferredWorkoutDuration) / 10;
  return workouts.filter(workout => workout.equipment.every(item => profile.availableEquipment.includes(item))).sort((a, b) => score(b) - score(a));
}
