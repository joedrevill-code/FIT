import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

const emulator = process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === 'true';
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
export const configured = emulator || Object.values(config).every(Boolean);
export function firebase() {
  const existing = getApps().length > 0;
  const app = existing ? getApp() : initializeApp(emulator ? { apiKey: 'local-demo-key', projectId: 'demo-fittrack' } : config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (emulator && !existing) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  return { auth, db };
}
