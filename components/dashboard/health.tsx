'use client';
import { useEffect, useState } from 'react';
import { Activity, Footprints, Flame, Heart, Pencil, Plus, Scale, Target, Trash2 } from 'lucide-react';
import { animate, motion, useReducedMotion } from 'framer-motion';
import { useProfile } from '@/components/layout/shell';
import { DeleteDialog, Empty, Feedback, Modal, Panel, SectionTitle, Skeleton, fieldNumber, formValues, useSubmit } from '@/components/ui';
import { useRecords } from '@/hooks/use-data';
import { dateLabel, goalProgress, goalTypes, localDate, metricKeys, metrics, numberLabel, offsetDate, sortHealth, type Metric } from '@/lib/utils/fitness';
import { removeRecord, saveHealth, saveRecord } from '@/services/firestore';
import type { CompletedWorkout, Entry, Goal, Health } from '@/types';
const icons = { caloriesBurned: Flame, steps: Footprints, heartRate: Heart, weight: Scale };
const bounds = { weight: [.1, 700, '.1'], caloriesBurned: [0, 30000, '1'], steps: [0, 200000, '1'], heartRate: [1, 350, '1'] } as const;
function MetricNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const animation = animate(0, value, { duration: .38, ease: 'easeOut', onUpdate: setDisplay });
    return () => animation.stop();
  }, [value, reduce]);
  return <>{numberLabel(reduce ? value : display)}</>;
}
export function HealthForm({ item, records, close }: { item?: Entry<Health>; records: Entry<Health>[]; close: () => void }) {
  const { uid } = useProfile();
  const status = useSubmit();
  const today = localDate();
  return <Modal title={item ? 'Edit health record' : 'Add health record'} close={close}><form className="form-stack" onSubmit={event => {
    const data = formValues(event);
    void status.run(async () => {
      const date = String(data.get('date'));
      const other = records.find(record => record.date === date && record.id !== item?.id);
      if (other) throw new Error('A record already exists for this date. Edit it from Progress.');
      const values = Object.fromEntries(metricKeys.map(key => [key, fieldNumber(data, key)])) as Pick<Health, Metric>;
      if (metricKeys.every(key => values[key] === null)) throw new Error('Enter at least one health metric.');
      await saveHealth(uid, { ...values, date, notes: String(data.get('notes')).trim() }, item?.id);
      close();
    });
  }}>
    <label>Date<input name="date" type="date" required max={today} defaultValue={item?.date || today}/></label>
    <div className="form-grid">{metricKeys.map(key => <label key={key}>{metrics[key].label}{key !== 'steps' && ` (${metrics[key].unit})`}<input name={key} type="number" min={bounds[key][0]} max={bounds[key][1]} step={bounds[key][2]} defaultValue={item?.[key] ?? ''}/></label>)}</div>
    <label>Notes <span className="muted">(optional)</span><textarea rows={3} name="notes" maxLength={1000} defaultValue={item?.notes}/></label>
    <Feedback {...status}/><button className="button primary" disabled={status.busy}>Save health record</button>
  </form></Modal>;
}
export function Stats({ items, stepGoal, loading, onAdd }: { items: Health[]; stepGoal?: number | null; loading: boolean; onAdd: () => void }) {
  const reduce = useReducedMotion();
  const today = localDate();
  const sorted = sortHealth(items).filter(item => item.date <= today);
  return <div className="stats-grid">{(['caloriesBurned', 'steps', 'heartRate', 'weight'] as const).map((key, index) => {
    const Icon = icons[key];
    const daily = key === 'steps' || key === 'caloriesBurned';
    const record = sorted.find(item => (!daily || item.date === today) && item[key] !== null);
    const previous = sorted.find(item => item.date < (record?.date ?? today) && item[key] !== null);
    const value = record?.[key];
    const delta = value == null || previous?.[key] == null ? null : value - previous[key];
    return <motion.button initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : index * .045 }} key={key} className="stat-card" onClick={onAdd} aria-label={`Log ${metrics[key].label.toLowerCase()}`}>
      <span className="stat-icon"><Icon size={24}/></span><span className="stat-content"><span className="stat-label">{metrics[key].label}</span><strong>{loading ? '…' : value == null ? '—' : <MetricNumber value={value}/>} {key !== 'steps' && <small>{metrics[key].unit}</small>}</strong><span className="stat-note">{key === 'steps' && stepGoal ? `${Math.min(100, Math.round((value ?? 0) / stepGoal * 100))}% of ${numberLabel(stepGoal)} goal` : delta !== null ? `${delta >= 0 ? '+' : '−'}${numberLabel(Math.abs(delta))} ${metrics[key].unit} vs previous` : record ? dateLabel(record.date) : 'No record yet'}</span></span>
    </motion.button>;
  })}</div>;
}
function GoalForm({ item, health, close }: { item?: Entry<Goal>; health: Health[]; close: () => void }) {
  const { uid } = useProfile();
  const status = useSubmit();
  const [type, setType] = useState<keyof typeof goalTypes>((item?.goalType as keyof typeof goalTypes) || 'steps');
  return <Modal title={item ? 'Edit fitness goal' : 'Create fitness goal'} close={close}><form className="form-stack" onSubmit={event => {
    const data = formValues(event);
    const startingValue = type === 'weight' ? fieldNumber(data, 'startingValue') : 0;
    void status.run(() => saveRecord(uid, 'goals', {
      title: String(data.get('title')).trim() || goalTypes[type].title, goalType: type, targetValue: Number(data.get('targetValue')),
      startingValue, unit: goalTypes[type].unit, targetDate: String(data.get('targetDate')), status: String(data.get('status')),
    }, item?.id).then(close));
  }}>
    <label>Goal type<select value={type} onChange={event => setType(event.target.value as keyof typeof goalTypes)}>{Object.entries(goalTypes).map(([key, goal]) => <option value={key} key={key}>{goal.title}</option>)}</select></label>
    <label>Title <span className="muted">(optional)</span><input name="title" maxLength={100} defaultValue={item?.title} placeholder={goalTypes[type].title}/></label>
    <div className="form-grid"><label>Target ({goalTypes[type].unit})<input name="targetValue" type="number" min={type === 'weight' ? '.1' : 1} max={type === 'weight' ? '700' : type === 'workouts' ? '100' : '200000'} step={type === 'weight' ? '.1' : '1'} required defaultValue={item?.targetValue}/></label>
    {type === 'weight' && <label>Starting weight (kg)<input type="number" name="startingValue" min=".1" max={700} step=".1" required defaultValue={item?.startingValue ?? sortHealth(health).find(record => record.weight != null)?.weight ?? ''}/></label>}</div>
    <div className="form-grid"><label>Target date <span className="muted">(optional)</span><input type="date" name="targetDate" defaultValue={item?.targetDate}/></label><label>Status<select name="status" defaultValue={item?.status || 'active'}><option value="active">Active</option><option value="paused">Paused</option><option value="completed">Completed</option></select></label></div>
    <Feedback {...status}/><button className="button primary" disabled={status.busy}>Save goal</button>
  </form></Modal>;
}
export function Goals({ health, workouts, compact = false }: { health: Health[]; workouts: CompletedWorkout[]; compact?: boolean }) {
  const profile = useProfile();
  const records = useRecords(profile.uid, 'goals');
  const [form, setForm] = useState<Entry<Goal> | 'new' | null>(null);
  const [deleting, setDeleting] = useState('');
  const reduce = useReducedMotion();
  const preferences = [{ type: 'steps', value: profile.dailyStepGoal }, { type: 'workouts', value: profile.weeklyWorkoutGoal }, { type: 'weight', value: profile.targetWeight }] as const;
  const derived: Entry<Goal>[] = preferences.flatMap(({ type, value }) => value && !records.items.some(goal => goal.goalType === type && goal.status === 'active') ? [{
    id: `profile-${type}`, title: goalTypes[type].title, goalType: type, unit: goalTypes[type].unit, targetValue: value,
    startingValue: type === 'weight' ? [...sortHealth(health)].reverse().find(item => item.weight != null)?.weight ?? profile.currentWeight : 0, status: 'active', targetDate: '',
  }] : []);
  const items = [...records.items.filter(goal => !compact || goal.status === 'active'), ...derived];
  return <Panel><SectionTitle icon={<Target size={21}/>} end={<button className="button secondary small" onClick={() => setForm('new')}><Plus size={15}/>Add goal</button>}>{compact ? 'Fitness Goals' : 'Personal Goals'}</SectionTitle>
    <Feedback message={records.error}/>{records.loading ? <Skeleton/> : items.length ? <div className="goal-list">{items.map(goal => {
      const { current, percent } = goalProgress(goal, health, workouts);
      return <div className="goal-row" key={goal.id}><div className="goal-heading"><div><strong>{goal.title}</strong><p>{current == null ? '—' : numberLabel(current)} / {numberLabel(goal.targetValue)} {goal.unit}{goal.targetDate && ` · Target ${dateLabel(goal.targetDate)}`}{goal.status !== 'active' && ` · ${goal.status}`}</p></div><span className="accent font-semibold">{percent}%</span>{!compact && !goal.id.startsWith('profile-') && <><button className="icon-button" aria-label="Edit goal" onClick={() => setForm(goal)}><Pencil size={15}/></button><button className="icon-button" aria-label="Delete goal" onClick={() => setDeleting(goal.id)}><Trash2 size={15}/></button></>}</div>
      <div className="progress-track" role="progressbar" aria-label={goal.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><motion.span initial={reduce ? false : { width: 0 }} animate={{ width: `${percent}%` }}/></div></div>;
    })}</div> : <Empty>Set a goal to start tracking your progress.</Empty>}
    {form && <GoalForm item={form === 'new' ? undefined : form} health={health} close={() => setForm(null)}/>}
    {deleting && <DeleteDialog title="Delete fitness goal?" close={() => setDeleting('')} remove={() => removeRecord(profile.uid, 'goals', deleting)}/>}
  </Panel>;
}
export function HealthHistory({ records, compact = false, loading = false }: { records: Entry<Health>[]; compact?: boolean; loading?: boolean }) {
  const { uid } = useProfile();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [range, setRange] = useState(7);
  const [editing, setEditing] = useState<Entry<Health> | 'new' | null>(null);
  const [deleting, setDeleting] = useState('');
  const sorted = sortHealth(records);
  const filtered = sorted.filter(record => (!from || record.date >= from) && (!to || record.date <= to));
  const summary = sorted.filter(record => record.date >= localDate(offsetDate(new Date(), 1 - range)) && record.date <= localDate());
  return <Panel><SectionTitle icon={<Activity size={20}/>} end={compact ? undefined : <button className="button primary small" onClick={() => setEditing('new')}><Plus size={16}/>Add record</button>}>{compact ? 'Recent Health Activity' : 'Health Record History'}</SectionTitle>
    {!compact && <><div className="form-grid range-fields"><label>From<input type="date" value={from} onChange={event => setFrom(event.target.value)}/></label><label>To<input type="date" value={to} onChange={event => setTo(event.target.value)}/></label><label>Summary<select value={range} onChange={event => setRange(Number(event.target.value))}><option value={1}>Today</option><option value={7}>This week</option><option value={30}>Last 30 days</option></select></label></div>
    <div className="summary-pills">{metricKeys.map(key => {
      const values = summary.flatMap(item => item[key] ?? []);
      const total = values.reduce((a, b) => a + b, 0);
      const average = key === 'weight' || key === 'heartRate';
      return <span key={key}>{metrics[key].label} {average ? 'avg' : 'total'} · {values.length ? `${numberLabel(average ? total / values.length : total)} ${metrics[key].unit}` : '—'}</span>;
    })}</div></>}
    {loading ? <Skeleton/> : !filtered.length ? <Empty>{records.length ? 'No records match this date range.' : 'No health records yet.'}</Empty> : <div className="list">{(compact ? filtered.slice(0, 3) : filtered).map(item => <div className="list-row" key={item.id}><div className="grow min-w-0"><strong>{dateLabel(item.date)}, {item.date.slice(0, 4)}</strong><p>{metricKeys.flatMap(key => item[key] == null ? [] : [`${numberLabel(item[key])} ${metrics[key].unit}`]).join(' · ')}</p>{item.notes && <p>{item.notes}</p>}</div>{!compact && <><button className="icon-button" onClick={() => setEditing(item)} aria-label="Edit health record"><Pencil size={17}/></button><button className="icon-button" onClick={() => setDeleting(item.id)} aria-label="Delete health record"><Trash2 size={17}/></button></>}</div>)}</div>}
    {editing && <HealthForm item={editing === 'new' ? undefined : editing} records={records} close={() => setEditing(null)}/>}
    {deleting && <DeleteDialog title="Delete health record?" close={() => setDeleting('')} remove={() => removeRecord(uid, 'healthMetrics', deleting)}/>}
  </Panel>;
}
