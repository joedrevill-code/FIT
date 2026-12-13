'use client';
import { useEffect, useState } from 'react';
import { watchRecords } from '@/services/firestore';
import type { Entry, Records } from '@/types';
export function useRecords<K extends keyof Records>(uid: string, name: K) {
  const [state, setState] = useState<{ items: Entry<Records[K]>[]; loading: boolean; error: string }>({ items: [], loading: true, error: '' });
  useEffect(() => watchRecords(uid, name, items => setState({ items, loading: false, error: '' }), () => setState({ items: [], loading: false, error: 'Could not load your records. Check your connection and reload this page.' })), [uid, name]);
  return state;
}
