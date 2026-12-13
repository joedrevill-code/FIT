'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { configured, firebase } from '@/lib/firebase/client';
const Auth = createContext<{ user: User | null; loading: boolean; configured: boolean }>({ user: null, loading: true, configured });
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ user: User | null; loading: boolean }>({ user: null, loading: configured });
  useEffect(() => {
    if (configured) return onAuthStateChanged(firebase().auth, user => setState({ user, loading: false }), () => setState({ user: null, loading: false }));
  }, []);
  return <Auth.Provider value={{ ...state, configured }}>{children}</Auth.Provider>;
}
export const useAuth = () => useContext(Auth);
