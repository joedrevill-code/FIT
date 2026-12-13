import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import './globals.css';
import { AuthProvider } from '@/context/auth';
export const metadata: Metadata = { title: 'Fitness Tracker', description: 'Your personal fitness dashboard and training log.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><AuthProvider>{children}</AuthProvider></body></html>;
}
