'use client';
import { useEffect, useRef, useState, createContext, useContext } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CalendarDays, Calculator, ChartNoAxesColumnIncreasing, Dumbbell, House, LogOut, Menu, Timer, X } from 'lucide-react';
import { LogoutButton } from '@/components/auth/logout-button';
import { useAuth } from '@/context/auth';
import { normalizeUsername } from '@/lib/validations/auth';
import { createProfile, watchProfile } from '@/services/firestore';
import { Feedback, Logo, Skeleton, useSubmit } from '@/components/ui';
import type { Profile } from '@/types';
import { AccountMenu } from './account-menu';
const nav = [
  ['/dashboard', 'Dashboard', House], ['/progress', 'Progress', ChartNoAxesColumnIncreasing], ['/workouts', 'Workouts', Dumbbell],
  ['/bmi-calculator', 'BMI Calculator', Calculator], ['/reminders', 'Reminders', Timer],
] as const;
const accountTitles: Record<string, string> = {
  '/profile': 'Fitness Profile',
  '/account-settings': 'Account Settings',
  '/onboarding': 'Set up your fitness profile',
};
const ProfileContext = createContext<Profile | null>(null);
export const useProfile = () => useContext(ProfileContext)!;
export function Shell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const [drawerPath, setDrawerPath] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState(false);
  const drawerToggle = useRef<HTMLButtonElement>(null);
  const drawerClose = useRef<HTMLButtonElement>(null);
  const status = useSubmit();
  const drawer = drawerPath === path;
  useEffect(() => { if (!loading && !user) router.replace('/login'); }, [loading, user, router]);
  useEffect(() => {
    if (!user) return;
    return watchProfile(user.uid, value => { setProfile(value); setMissing(!value); setError(''); }, () => setError('Could not load your profile. Check your connection and reload the page.'));
  }, [user]);
  useEffect(() => {
    if (!drawer) return;
    const toggle = drawerToggle.current;
    drawerClose.current?.focus();
    const mobile = window.matchMedia('(max-width: 960px)');
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setDrawerPath(''); };
    const resize = () => { if (!mobile.matches) setDrawerPath(''); };
    window.addEventListener('keydown', close);
    mobile.addEventListener('change', resize);
    return () => {
      window.removeEventListener('keydown', close);
      mobile.removeEventListener('change', resize);
      toggle?.focus();
    };
  }, [drawer]);
  if (!user) return <main className="gate"><Logo/><Skeleton/></main>;
  if (!profile || profile.uid !== user.uid) return <main className="gate"><Logo/>{error || missing ? <><Feedback message={error || status.message}/>{missing && <><p className="muted">Your fitness profile is ready to be initialized.</p><button className="button primary" disabled={status.busy} onClick={() => status.run(() => createProfile(user.uid, normalizeUsername(user.email?.split('@')[0] || 'member')))}>Set up profile</button></>}<LogoutButton/></> : <Skeleton/>}</main>;
  const title = nav.find(([href]) => href === path)?.[1] ?? accountTitles[path];
  return <ProfileContext.Provider value={profile}>
    <div className="app-layout">
      {drawer && <button className="drawer-scrim" aria-label="Close navigation" onClick={() => setDrawerPath('')}/>}
      <aside className={`sidebar ${drawer ? 'open' : ''}`} id="main-navigation">
        <div className="sidebar-brand"><Link href="/dashboard" onClick={() => setDrawerPath('')}><Logo/></Link><button ref={drawerClose} className="icon-button mobile-only" aria-label="Close navigation" onClick={() => setDrawerPath('')}><X size={20}/></button></div>
        <nav aria-label="Main navigation">{nav.map(([href, label, Icon]) => <Link key={href} href={href} onClick={() => setDrawerPath('')} aria-current={path === href ? 'page' : undefined} className={path === href ? 'nav-link active' : 'nav-link'}><Icon size={19}/>{label}</Link>)}</nav>
        <div className="sidebar-bottom"><div className="sidebar-art" aria-hidden="true"/><LogoutButton className="nav-link logout"><LogOut size={19} aria-hidden="true"/>Log Out</LogoutButton></div>
      </aside>
      <main className="main-content" id="main-content" inert={drawer}>
        <a className="skip-link" href="#page-content">Skip to content</a>
        <header className="page-header">
          <button ref={drawerToggle} className="icon-button mobile-only menu-button" aria-label="Toggle navigation" aria-expanded={drawer} aria-controls="main-navigation" onClick={() => setDrawerPath(path)}><Menu size={22}/></button>
          <div className="heading">
          <h1>{path === '/dashboard' ? <>Welcome back, {profile.username}<span className="wave"> 👋</span></> : title}</h1>
          <p>{path === '/dashboard' ? 'Track your fitness, stay consistent, and reach your goals.' : {
            '/progress': 'Log health metrics and see how they change over time.',
            '/workouts': 'Find your next workout and keep track of your sessions.',
            '/bmi-calculator': 'Calculate and track your body mass index.',
            '/reminders': 'Make time for the habits that support your goals.',
            '/profile': 'Update your fitness information and workout preferences.',
            '/account-settings': 'Change your password or sign out of your account.',
            '/onboarding': 'Set your preferences now or finish later from your profile.',
          }[path]}</p></div>
          <div className="header-actions">
            <span className="date-pill"><CalendarDays size={16}/>{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            <AccountMenu key={path} initials={profile.avatar}/>
          </div>
        </header>
        <div id="page-content" key={path} className="page-content">{children}</div>
      </main>
    </div>
  </ProfileContext.Provider>;
}
