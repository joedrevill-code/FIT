import { collection, deleteDoc, doc, onSnapshot, runTransaction, serverTimestamp, setDoc, updateDoc, writeBatch, type FirestoreError } from 'firebase/firestore';
import { firebase } from '@/lib/firebase/client';
import type { CompletedWorkout, Entry, Profile, Records } from '@/types';

const userDoc = (uid: string) => doc(firebase().db, 'users', uid);
const entries = (uid: string, name: keyof Records) => collection(userDoc(uid), name);
export const watchProfile = (uid: string, next: (profile: Profile | null) => void, error: (error: FirestoreError) => void) =>
  onSnapshot(userDoc(uid), (snapshot) => next(snapshot.exists() ? snapshot.data() as Profile : null), error);
export const watchRecords = <K extends keyof Records>(uid: string, name: K, next: (items: Entry<Records[K]>[]) => void, error: (error: FirestoreError) => void) =>
  onSnapshot(entries(uid, name), snapshot => next(snapshot.docs.map(item => ({ ...item.data(), id: item.id }) as Entry<Records[K]>)), error);
export const createProfile = (uid: string, username: string) => setDoc(userDoc(uid), {
  uid, username, age: null, height: null, currentWeight: null, targetWeight: null, fitnessGoal: 'General fitness',
  experienceLevel: 'Beginner', preferredWorkouts: [], availableEquipment: [], preferredWorkoutDuration: 30,
  avatar: username.slice(0, 2).toUpperCase(), dailyStepGoal: null, weeklyWorkoutGoal: null,
  createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
});
export const saveProfile = (uid: string, values: Partial<Profile>) => updateDoc(userDoc(uid), { ...values, updatedAt: serverTimestamp() });
export const newRecordId = (uid: string, name: keyof Records) => doc(entries(uid, name)).id;
export async function saveRecord<K extends 'reminders' | 'goals'>(uid: string, name: K, values: Records[K], id?: string) {
  const ref = id ? doc(entries(uid, name), id) : doc(entries(uid, name));
  if (id) await updateDoc(ref, { ...values, updatedAt: serverTimestamp() });
  else await setDoc(ref, { ...values, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
}
export function saveHealth(uid: string, values: Records['healthMetrics'], id?: string) {
  const target = doc(entries(uid, 'healthMetrics'), values.date);
  const source = id ? doc(entries(uid, 'healthMetrics'), id) : null;
  return runTransaction(firebase().db, async transaction => {
    const current = source ? await transaction.get(source) : null;
    if (source && !current?.exists()) throw new Error('This record has been deleted. Close the form and refresh your records.');
    if (source?.id === target.id) {
      transaction.update(target, { ...values, updatedAt: serverTimestamp() });
      return;
    }
    if ((await transaction.get(target)).exists()) throw new Error('A health record already exists for this date.');
    transaction.set(target, { ...values, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    if (source) transaction.delete(source);
  });
}
export const saveBmi = (uid: string, values: Records['bmiHistory'], id: string) => setDoc(doc(entries(uid, 'bmiHistory'), id), { ...values, createdAt: serverTimestamp() });
export const saveWorkout = (uid: string, values: CompletedWorkout, id: string) => setDoc(doc(entries(uid, 'workoutHistory'), id), { ...values, completedAt: serverTimestamp() });
export const removeRecord = (uid: string, name: keyof Records, id: string) => deleteDoc(doc(entries(uid, name), id));
export function completeReminder(uid: string, id: string, date: string, once: boolean) {
  const batch = writeBatch(firebase().db);
  batch.set(doc(entries(uid, 'reminderOccurrences'), `${id}_${date}`), { reminderId: id, date, completedAt: serverTimestamp() });
  if (once) batch.update(doc(entries(uid, 'reminders'), id), { completed: true, updatedAt: serverTimestamp() });
  return batch.commit();
}
