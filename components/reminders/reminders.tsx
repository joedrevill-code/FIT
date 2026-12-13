'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarClock, CircleCheck, Droplet, Dumbbell, Moon, Pencil, Plus, Scale, Timer, Trash2, Waves } from 'lucide-react';
import { useProfile } from '@/components/layout/shell';
import { DeleteDialog, Empty, Feedback, Modal, Panel, SectionTitle, Skeleton, formValues, useSubmit } from '@/components/ui';
import { useRecords } from '@/hooks/use-data';
import { dateLabel, localDate, reminderCategories, reminderRows, weekdayLabels } from '@/lib/utils/fitness';
import { completeReminder, removeRecord, saveRecord } from '@/services/firestore';
import type { Entry, Reminder } from '@/types';
const icons = [Dumbbell, Droplet, Scale, Waves, Moon, Timer];
const repeatOptions = { once: 'Once', daily: 'Daily', weekly: 'Weekly', days: 'Selected weekdays', interval: 'Every few days' };
function ReminderForm({ item, close }: { item?: Entry<Reminder>; close: () => void }) {
  const { uid } = useProfile();
  const [repeatType, setRepeat] = useState(item?.repeatType || 'once');
  const status = useSubmit();
  return <Modal title={item ? 'Edit reminder' : 'Create reminder'} close={close}><form className="form-stack" onSubmit={event => {
    const data = formValues(event);
    void status.run(async () => {
      const repeatDays = repeatType === 'days' ? data.getAll('repeatDays').map(Number) : [];
      const title = String(data.get('title')).trim();
      if (!title) throw new Error('Enter a reminder title.');
      if (repeatType === 'days' && !repeatDays.length) throw new Error('Choose at least one day.');
      const scheduledDate = String(data.get('date'));
      const scheduledTime = String(data.get('time'));
      const sameOccurrence = item?.scheduledDate === scheduledDate && item.scheduledTime === scheduledTime && item.repeatType === repeatType;
      await saveRecord(uid, 'reminders', { title, description: String(data.get('description')).trim(), category: String(data.get('category')),
        scheduledDate, scheduledTime, repeatType, repeatDays, interval: repeatType === 'interval' ? Number(data.get('interval')) : 1,
        enabled: data.has('enabled'), completed: sameOccurrence ? item.completed : false }, item?.id);
      close();
    });
  }}>
    <label>Title<input name="title" required maxLength={100} defaultValue={item?.title}/></label>
    <label>Description <span className="muted">(optional)</span><textarea name="description" rows={2} maxLength={500} defaultValue={item?.description}/></label>
    <label>Category<select name="category" defaultValue={item?.category}>{reminderCategories.map(category => <option key={category}>{category}</option>)}</select></label>
    <div className="form-grid"><label>Date<input name="date" type="date" required defaultValue={item?.scheduledDate || localDate()}/></label><label>Time<input name="time" type="time" required defaultValue={item?.scheduledTime || '18:00'}/></label></div>
    <label>Repeat<select value={repeatType} onChange={event => setRepeat(event.target.value)}>{Object.entries(repeatOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    {repeatType === 'days' && <fieldset><legend>Repeat days</legend><div className="check-grid">{weekdayLabels.map((label, index) => <label className="check" key={label}><input name="repeatDays" type="checkbox" value={index} defaultChecked={item?.repeatDays.includes(index)}/>{label}</label>)}</div></fieldset>}
    {repeatType === 'interval' && <label>Repeat every (days)<input name="interval" type="number" min="1" max="365" required defaultValue={item?.interval || 2}/></label>}
    <label className="check"><input name="enabled" type="checkbox" defaultChecked={item?.enabled ?? true}/>Enabled</label>
    <Feedback {...status}/><button className="button primary" disabled={status.busy}>Save reminder</button>
  </form></Modal>;
}
function ReminderRow({ row, edit, remove }: { row: ReturnType<typeof reminderRows>[number]; edit?: () => void; remove?: () => void }) {
  const { uid } = useProfile();
  const { item, due, done, date, status } = row;
  const action = useSubmit();
  const Icon = icons[reminderCategories.indexOf(item.category)] || Timer;
  return <div className="reminder-entry"><div className="list-row reminder-row"><span className="tile-icon"><Icon size={20}/></span><div className="grow min-w-0"><strong>{item.title}</strong><p>{date === localDate() ? 'Today' : dateLabel(date)} · {due.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {status}</p>{edit && item.description && <p>{item.description}</p>}</div>
    {done && <CircleCheck className="accent shrink-0" size={18} aria-label="Completed"/>}
    <button role="switch" aria-checked={item.enabled} aria-label={`${item.title} enabled`} className="switch" disabled={action.busy} onClick={() => action.run(() => {
      const { id, ...values } = item;
      return saveRecord(uid, 'reminders', { ...values, enabled: !item.enabled }, id);
    })}><span/></button></div>
    {edit && <div className="actions reminder-actions"><button className="button secondary small" disabled={!item.enabled || done || action.busy || date > localDate()} onClick={() => action.run(() => completeReminder(uid, item.id, date, item.repeatType === 'once'), 'Reminder completed.')}><CircleCheck size={15}/>Complete</button><button className="icon-button" onClick={edit} aria-label="Edit reminder"><Pencil size={16}/></button><button className="icon-button" onClick={remove} aria-label="Delete reminder"><Trash2 size={16}/></button></div>}
    <Feedback {...action}/>
  </div>;
}
export function Reminders({ compact = false }: { compact?: boolean }) {
  const { uid } = useProfile();
  const reminders = useRecords(uid, 'reminders');
  const occurrences = useRecords(uid, 'reminderOccurrences');
  const [editing, setEditing] = useState<Entry<Reminder> | 'new' | null>(null);
  const [deleting, setDeleting] = useState('');
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const interval = window.setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(interval); window.removeEventListener('focus', refresh); };
  }, []);
  const rows = reminderRows(reminders.items, occurrences.items, now);
  const statuses = ['Today', 'Upcoming', 'Overdue', 'Completed', 'Paused'];
  const preview = [...rows].sort((a, b) => statuses.indexOf(a.status) - statuses.indexOf(b.status));
  const history = [...occurrences.items].sort((a, b) => b.date.localeCompare(a.date));
  return <Panel className="reminders-panel">
    <SectionTitle icon={<CalendarClock size={22}/>} end={compact ? <Link className="text-link" href="/reminders">View all</Link> : <button className="button primary small" onClick={() => setEditing('new')}><Plus size={16}/>New reminder</button>}>{compact ? 'Workout Reminders' : 'Personal Reminders'}</SectionTitle>
    <Feedback message={reminders.error || occurrences.error}/>
    {reminders.loading || occurrences.loading ? <Skeleton/> : !rows.length ? <Empty action={compact ? <Link className="text-link" href="/reminders">Set a reminder</Link> : undefined}>No reminders yet. Add one to plan your routine.</Empty> : compact ?
      <div className="list">{preview.slice(0, 3).map(row => <ReminderRow key={row.item.id} row={row}/>)}</div> :
      <div className="reminders-grid">{statuses.map(group => {
        const groupRows = rows.filter(row => row.status === group);
        const past = group === 'Completed' ? history.filter(item => !groupRows.some(row => row.item.id === item.reminderId && row.date === item.date)).filter(item => reminders.items.some(row => row.id === item.reminderId)) : [];
        return <section key={group}><h3>{group === 'Today' ? 'Today’s reminders' : `${group} reminders`}</h3>{groupRows.length || past.length ? <div className="list">{groupRows.map(row => <ReminderRow row={row} key={row.item.id} edit={() => setEditing(row.item)} remove={() => setDeleting(row.item.id)}/>)}{past.map(item => <div className="list-row" key={item.id}><CircleCheck className="accent" size={18}/><div><strong>{reminders.items.find(row => row.id === item.reminderId)?.title}</strong><p>{dateLabel(item.date)}</p></div></div>)}</div> : <Empty>No {group.toLowerCase()} reminders.</Empty>}</section>;
      })}</div>}
    {editing && <ReminderForm item={editing === 'new' ? undefined : editing} close={() => setEditing(null)}/>}
    {deleting && <DeleteDialog title="Delete reminder?" close={() => setDeleting('')} remove={() => removeRecord(uid, 'reminders', deleting)}/>}
  </Panel>;
}
