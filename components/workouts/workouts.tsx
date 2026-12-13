'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Clock3, Dumbbell, Play, Timer } from 'lucide-react';
import { useProfile } from '@/components/layout/shell';
import { Empty, Feedback, Modal, Panel, SectionTitle, Skeleton, useSubmit } from '@/components/ui';
import { categories, recommend, workouts, type Workout } from '@/data/workouts';
import { useRecords } from '@/hooks/use-data';
import { countWeek } from '@/lib/utils/fitness';
import { newRecordId, saveWorkout } from '@/services/firestore';
import type { CompletedWorkout } from '@/types';
type Mode = 'details' | 'session';
function clock(seconds: number) { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; }

function ExerciseGuide({ exercise }: { exercise: Workout['exercises'][number] }) {
  return (
    <div className="exercise-guide">
      <h3>{exercise.name}</h3>
      <Image
        src={exercise.image}
        alt={exercise.imageAlt}
        width={1200}
        height={800}
        sizes="(max-width: 630px) 90vw, 560px"
        className="exercise-illustration"
      />
      <p className="muted">{exercise.instructions}</p>
      <p className="exercise-prescription">{exercise.sets} sets · {exercise.reps} · {clock(exercise.rest)} rest between sets</p>
    </div>
  );
}

function WorkoutDialog({ workout, initialMode, close }: { workout: Workout; initialMode: Mode; close: () => void }) {
  const { uid } = useProfile();
  const [mode, setMode] = useState(initialMode);
  const [index, setIndex] = useState(0);
  const [visited, setVisited] = useState<number[]>([0]);
  const [elapsed, setElapsed] = useState(0);
  const [rest, setRest] = useState(0);
  const [running, setRunning] = useState(initialMode === 'session');
  const [complete, setComplete] = useState(false);
  const id = useRef('');
  const lastRestTick = useRef(0);
  const status = useSubmit();
  const exercise = workout.exercises[index];
  useEffect(() => {
    if (!running || mode !== 'session' || complete) return;
    let last = Date.now();
    lastRestTick.current = last;
    const tick = window.setInterval(() => {
      const time = Date.now();
      const seconds = Math.floor((time - last) / 1000);
      if (seconds > 0) {
        last += seconds * 1000;
        setElapsed(value => value + seconds);
      }
      const restSeconds = Math.floor((time - lastRestTick.current) / 1000);
      if (restSeconds > 0) {
        lastRestTick.current += restSeconds * 1000;
        setRest(value => Math.max(0, value - restSeconds));
      }
    }, 250);
    return () => window.clearInterval(tick);
  }, [running, mode, complete]);
  function move(next: number) {
    setIndex(next); setRest(0);
    setVisited(items => items.includes(next) ? items : [...items, next]);
  }
  function startRest() {
    lastRestTick.current = Date.now();
    setRest(exercise.rest);
  }
  function finish() {
    setRunning(false);
    void status.run(async () => {
      id.current ||= newRecordId(uid, 'workoutHistory');
      const exercises = mode === 'details' ? workout.exercises : visited.map(item => workout.exercises[item]);
      await saveWorkout(uid, { workoutId: workout.id, workoutName: workout.title, category: workout.category,
        duration: mode === 'details' ? workout.duration : Math.max(1, Math.ceil(elapsed / 60)), difficulty: workout.difficulty,
        completedExercises: exercises.map(item => item.name) }, id.current);
      setComplete(true);
    }, 'Workout saved to your history.');
  }
  return <Modal title={workout.title} close={close} dismissOnBackdrop={mode === 'details' && !complete && !status.busy}>
    {complete ? <><Feedback {...status}/><button className="button primary mt-4" onClick={close}>Done</button></> : mode === 'details' ? <>
      <p className="muted">{workout.description}</p><div className="workout-meta"><span><Clock3 size={16}/>{workout.duration} min</span><span><Dumbbell size={16}/>{workout.equipment.join(', ') || 'No equipment'}</span></div>
      <div className="actions wrap mt-4"><button className="button primary" disabled={status.busy} onClick={() => { setMode('session'); setRunning(true); }}>Start workout</button><button className="button secondary" disabled={status.busy} onClick={finish}>Mark as completed</button></div>
      <div className="exercise-list">{workout.exercises.map((item, position) => <ExerciseGuide key={position} exercise={item}/>)}</div>
    </> : <>
      <p className="accent mb-2 text-sm font-semibold">Exercise {index + 1} of {workout.exercises.length}</p>
      <ExerciseGuide exercise={exercise}/>
      <div className="form-grid session-timers"><div><span>Workout time</span><strong>{clock(elapsed)}</strong></div><div><span>Rest time</span><strong role="timer" aria-label="Rest time">{clock(rest)}</strong></div></div>
      <div className="actions wrap"><button className="button secondary" disabled={status.busy} onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Resume'}</button><button className="button secondary" disabled={status.busy} onClick={startRest}>Start rest</button><button className="button secondary" disabled={status.busy || index === 0} onClick={() => move(index - 1)}>Previous</button><button className="button secondary" disabled={status.busy || index === workout.exercises.length - 1} onClick={() => move(index + 1)}>Next exercise</button><button className="button primary" disabled={status.busy} onClick={finish}>Finish workout</button></div>
    </>}<Feedback message={status.success ? '' : status.message}/>
  </Modal>;
}
export function WorkoutPreview() {
  const profile = useProfile();
  const items = recommend(profile).slice(0, 3);
  const [index, setIndex] = useState(0);
  const [start, setStart] = useState(false);
  const workout = items[index % items.length];
  return <Panel className="workout-preview">
    <SectionTitle icon={<Dumbbell size={23}/>}>Workout Recommendation</SectionTitle>
    <div className="featured-workout"><div className="featured-image"><Image src={workout.image} alt="" fill sizes="(max-width: 720px) 25vw, 200px"/></div><div className="featured-copy"><h3>{workout.title}</h3><p>{workout.description}</p><div className="workout-meta"><span><Clock3 size={15}/>{workout.duration} min</span><span><Dumbbell size={15}/>{workout.difficulty}</span></div></div><button className="play-button" aria-label={`Start ${workout.title}`} onClick={() => setStart(true)}><Play size={18} fill="currentColor"/></button></div>
    <div className="carousel-controls"><button className="icon-button" aria-label="Previous recommendation" onClick={() => setIndex((index - 1 + items.length) % items.length)}><ChevronLeft size={20}/></button><div className="dots">{items.map((item, position) => <button className={position === index % items.length ? 'dot active' : 'dot'} key={item.id} aria-label={item.title} aria-pressed={position === index % items.length} onClick={() => setIndex(position)}/>)}</div><button className="icon-button" aria-label="Next recommendation" onClick={() => setIndex((index + 1) % items.length)}><ChevronRight size={20}/></button></div>
    {start && <WorkoutDialog workout={workout} initialMode="session" close={() => setStart(false)}/>}
  </Panel>;
}
export function WorkoutHistory({ limit }: { limit?: number }) {
  const { uid } = useProfile();
  const history = useRecords(uid, 'workoutHistory');
  const sorted = [...history.items].sort((a, b) => (b.completedAt?.toMillis() ?? 0) - (a.completedAt?.toMillis() ?? 0));
  function row(item: CompletedWorkout & { id: string }) {
    return <div className="list-row" key={item.id}><span className="tile-icon"><Dumbbell size={18}/></span><div className="grow"><strong>{item.workoutName}</strong><p>{item.category} · {item.difficulty} · {item.duration} min</p></div><span className="muted text-sm">{item.completedAt?.toDate().toLocaleDateString()}</span></div>;
  }
  return <Panel><SectionTitle icon={<Timer size={21}/>}>{limit ? 'Completed Workouts' : 'Workout History'}</SectionTitle><Feedback message={history.error}/>
    {!limit && <div className="summary-pills"><span>{countWeek(sorted)} this week</span><span>{sorted.length} total</span></div>}
    {history.loading ? <Skeleton/> : sorted.length ? <div className="list">{sorted.slice(0, limit).map(row)}</div> : <Empty>Your completed workouts will appear here.</Empty>}
  </Panel>;
}
export function WorkoutsPage() {
  const profile = useProfile();
  const [filter, setFilter] = useState('All workouts');
  const [open, setOpen] = useState<{ workout: Workout; mode: Mode } | null>(null);
  const items = filter === 'Recommended' ? recommend(profile) : filter === 'All workouts' ? workouts : workouts.filter(item => item.category === filter);
  return <div className="form-stack gap-5"><div className="tabs wrap">{['All workouts', 'Recommended', ...categories].map(item => <button key={item} aria-pressed={item === filter} className={item === filter ? 'selected' : ''} onClick={() => setFilter(item)}>{item}</button>)}</div>
    <div className="workout-grid">{items.map(workout => <Panel className="workout-card" key={workout.id}><div className="workout-image"><Image src={workout.image} alt="" fill sizes="(max-width: 670px) 90vw, 350px"/></div><div className="workout-card-body"><span className="badge">{workout.category}</span><h2>{workout.title}</h2><p className="muted">{workout.description}</p><div className="workout-meta"><span><Clock3 size={16}/>{workout.duration} min</span><span><Dumbbell size={16}/>{workout.difficulty}</span></div><p className="muted text-sm">{workout.equipment.join(', ') || 'No equipment required'}</p><div className="actions wrap"><button className="button secondary small" onClick={() => setOpen({ workout, mode: 'details' })}>View workout</button><button className="button primary small" onClick={() => setOpen({ workout, mode: 'session' })}><Play size={14}/>Start workout</button></div></div></Panel>)}</div>
    <WorkoutHistory/>{open && <WorkoutDialog workout={open.workout} initialMode={open.mode} close={() => setOpen(null)}/>}
  </div>;
}
