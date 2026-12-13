'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Panel, Feedback, fieldNumber, formValues, useSubmit } from '@/components/ui';
import { useProfile } from '@/components/layout/shell';
import { saveProfile } from '@/services/firestore';
import { categories, equipment, fitnessGoals, difficulty } from '@/data/workouts';
export function ProfilePage({ onboarding = false }: { onboarding?: boolean }) {
  const profile = useProfile();
  const router = useRouter();
  const status = useSubmit();
  return (
    <Panel className="max-w-3xl">
      <div className="profile-intro"><span className="avatar large">{profile.avatar}</span><div><strong>{profile.username}</strong><p className="muted">Joined {profile.createdAt?.toDate().toLocaleDateString() || 'today'}</p></div></div>
      <form className="form-stack" onSubmit={event => {
        const data = formValues(event);
        void status.run(async () => {
          await saveProfile(profile.uid, {
            age: fieldNumber(data, 'age'), height: fieldNumber(data, 'height'), currentWeight: fieldNumber(data, 'currentWeight'),
            targetWeight: fieldNumber(data, 'targetWeight'), dailyStepGoal: fieldNumber(data, 'dailyStepGoal'), weeklyWorkoutGoal: fieldNumber(data, 'weeklyWorkoutGoal'),
            fitnessGoal: String(data.get('fitnessGoal')), experienceLevel: String(data.get('experienceLevel')),
            preferredWorkoutDuration: Number(data.get('preferredWorkoutDuration')),
            preferredWorkouts: data.getAll('preferredWorkouts').map(String), availableEquipment: data.getAll('availableEquipment').map(String),
          });
          if (onboarding) router.replace('/dashboard');
        }, 'Profile updated.');
      }}>
        <div className="form-grid">{([
          ['age', 'Age', 120, '1'], ['height', 'Height (cm)', 300, '.1'], ['currentWeight', 'Current weight (kg)', 700, '.1'],
          ['targetWeight', 'Target weight (kg)', 700, '.1'], ['dailyStepGoal', 'Daily step goal', 200000, '1'], ['weeklyWorkoutGoal', 'Weekly workout goal', 100, '1'],
        ] as const).map(([field, label, max, step]) => <label key={field}>{label}<input name={field} type="number" min={step} max={max} step={step} defaultValue={profile[field] ?? ''}/></label>)}</div>
        <label>Primary fitness goal<select name="fitnessGoal" defaultValue={profile.fitnessGoal}>{fitnessGoals.map(goal => <option key={goal}>{goal}</option>)}</select></label>
        <div className="form-grid"><label>Experience level<select name="experienceLevel" defaultValue={profile.experienceLevel}>{difficulty.map(level => <option key={level}>{level}</option>)}</select></label><label>Preferred duration (min)<input required type="number" name="preferredWorkoutDuration" min="5" max="180" defaultValue={profile.preferredWorkoutDuration}/></label></div>
        <fieldset><legend>Preferred workout categories</legend><div className="check-grid">{categories.map(category => <label className="check" key={category}><input type="checkbox" name="preferredWorkouts" value={category} defaultChecked={profile.preferredWorkouts.includes(category)}/>{category}</label>)}</div></fieldset>
        <fieldset><legend>Available equipment</legend><div className="check-grid">{equipment.map(item => <label className="check" key={item}><input type="checkbox" name="availableEquipment" value={item} defaultChecked={profile.availableEquipment.includes(item)}/>{item}</label>)}</div></fieldset>
        <Feedback {...status}/><div className="actions"><button className="button primary" disabled={status.busy}>Save profile</button>{onboarding && <Link className="button secondary" href="/dashboard">Skip for now</Link>}</div>
      </form>
    </Panel>
  );
}
