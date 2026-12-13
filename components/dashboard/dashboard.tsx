'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useProfile } from '@/components/layout/shell';
import { ProgressChart } from '@/components/charts/progress-chart';
import { Feedback } from '@/components/ui';
import { useRecords } from '@/hooks/use-data';
import { localDate, sortHealth } from '@/lib/utils/fitness';
import { Reminders } from '@/components/reminders/reminders';
import { WorkoutHistory, WorkoutPreview } from '@/components/workouts/workouts';
import { BmiCalculator } from './bmi';
import { Goals, HealthForm, HealthHistory, Stats } from './health';
export function Dashboard({ progress = false }: { progress?: boolean }) {
  const { uid, dailyStepGoal } = useProfile();
  const health = useRecords(uid, 'healthMetrics');
  const workouts = useRecords(uid, 'workoutHistory');
  const goals = useRecords(uid, 'goals');
  const [form, setForm] = useState(false);
  const today = localDate();
  const todaysRecord = health.items.find(item => item.date === today);
  const latest = sortHealth(health.items).find(item => item.date <= today && item.weight !== null);
  return <div className="dashboard">
    <div className="dashboard-tools"><h2>{progress ? 'Health Metrics' : 'Today’s Snapshot'}</h2><button className="button primary small" onClick={() => setForm(true)}><Plus size={17}/>{todaysRecord ? 'Update health record' : 'Add health record'}</button></div>
    <Feedback message={health.error || workouts.error || goals.error}/>
    <Stats items={health.items} loading={health.loading} stepGoal={goals.items.find(goal => goal.goalType === 'steps' && goal.status === 'active')?.targetValue ?? dailyStepGoal} onAdd={() => setForm(true)}/>
    {progress ? <>
      <ProgressChart records={health.items} extended/>
      <Goals health={health.items} workouts={workouts.items}/>
      <HealthHistory records={health.items} loading={health.loading}/>
    </> : <>
      <div className="dashboard-middle"><ProgressChart records={health.items}/><BmiCalculator key={health.loading ? 'loading' : 'ready'} weight={latest?.weight} compact/></div>
      <div className="dashboard-lower"><WorkoutPreview/><Reminders compact/></div>
      <div className="dashboard-lower"><Goals health={health.items} workouts={workouts.items} compact/><HealthHistory records={health.items} loading={health.loading} compact/></div>
      <WorkoutHistory limit={4}/>
    </>}
    {form && <HealthForm item={todaysRecord} records={health.items} close={() => setForm(false)}/>}
  </div>;
}
