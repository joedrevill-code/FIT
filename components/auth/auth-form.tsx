'use client';

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Dumbbell, Eye, EyeOff, LoaderCircle, LockKeyhole, UserRound } from 'lucide-react';
import { browserLocalPersistence, browserSessionPersistence, createUserWithEmailAndPassword, setPersistence, signInWithEmailAndPassword } from 'firebase/auth';
import { firebase } from '@/lib/firebase/client';
import { internalIdentifier, normalizeUsername, validUsername } from '@/lib/validations/auth';
import { useAuth } from '@/context/auth';
import { createProfile } from '@/services/firestore';
import { Feedback, Logo, formValues, useSubmit } from '@/components/ui';
import styles from './auth.module.css';

const strengthLabels = ['Use at least 8 characters.', 'Fair password', 'Good password', 'Strong password'];
const loginLoadingMs = 3000;

function LoginLoading({ startedAt }: { startedAt: number }) {
  const [seconds, setSeconds] = useState(Math.ceil(loginLoadingMs / 1000));

  useEffect(() => {
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((loginLoadingMs - (performance.now() - startedAt)) / 1000));
      setSeconds(remaining);
      if (remaining === 0) window.clearInterval(timer);
    }, 100);
    return () => window.clearInterval(timer);
  }, [startedAt]);

  return (
    <div className={styles.loginLoading} role="status" aria-label="Signing in">
      <div className={styles.loadingOrbit} aria-hidden="true">
        <span className={styles.loadingRipple}/>
        <span className={styles.loadingRing}/>
        <div className={styles.loadingEmblem}>
          <Dumbbell size={37} strokeWidth={2.5}/>
        </div>
      </div>
      <p>Signing in…</p>
      <div className={styles.loadingTrack} style={{ '--loading-duration': `${loginLoadingMs}ms` } as CSSProperties} aria-hidden="true"><span/></div>
      <span className={styles.loadingCountdown} aria-hidden="true">
        {seconds > 0 ? `${seconds}s` : 'Finishing sign-in…'}
      </span>
    </div>
  );
}

function moveSpotlight(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== 'mouse') return;
  const card = event.currentTarget;
  const { left, top } = card.getBoundingClientRect();
  card.style.setProperty('--spotlight-x', `${event.clientX - left}px`);
  card.style.setProperty('--spotlight-y', `${event.clientY - top}px`);
}

export function AuthForm({ register = false }: { register?: boolean }) {
  const router = useRouter();
  const { user, loading, configured } = useAuth();
  const [show, setShow] = useState(false);
  const [password, setPassword] = useState('');
  const [signInStartedAt, setSignInStartedAt] = useState<number | null>(null);
  const signingIn = signInStartedAt !== null;
  const status = useSubmit();
  const authenticating = useRef(false);
  const strength = password.length < 8 ? 0 : 1 + Number(/[0-9]/.test(password) && /[a-z]/i.test(password)) + Number(/[^a-z0-9]/i.test(password) || password.length >= 14);
  const submitLabel = status.busy
    ? register ? 'Creating account…' : 'Signing in…'
    : register ? 'Create account' : 'Log in';

  useEffect(() => {
    if (user && !authenticating.current) router.replace('/dashboard');
  }, [user, router]);

  function submit(event: FormEvent<HTMLFormElement>) {
    const data = formValues(event);
    if (authenticating.current || !configured || loading) return;
    void status.run(async () => {
      const username = normalizeUsername(String(data.get('username')));
      const submittedPassword = String(data.get('password'));
      if (!validUsername(username)) throw new Error('Use 3–24 letters, numbers, or underscores for your username.');
      if (submittedPassword.length < 8) throw new Error('Enter a password with at least 8 characters.');
      if (register && data.get('confirm') !== submittedPassword) throw new Error('The passwords do not match.');
      const { auth } = firebase();
      authenticating.current = true;
      const startedAt = performance.now();
      if (!register) setSignInStartedAt(startedAt);
      try {
        await setPersistence(auth, data.has('remember') ? browserLocalPersistence : browserSessionPersistence);
        if (register) {
          const credentials = await createUserWithEmailAndPassword(auth, internalIdentifier(username), submittedPassword);
          try { await createProfile(credentials.user.uid, username); }
          finally { router.replace('/onboarding'); }
          return;
        }
        await signInWithEmailAndPassword(auth, internalIdentifier(username), submittedPassword);
        const remaining = loginLoadingMs - (performance.now() - startedAt);
        if (remaining > 0) await new Promise<void>(resolve => window.setTimeout(resolve, remaining));
        router.replace('/dashboard');
      } catch (error) {
        setSignInStartedAt(null);
        throw error;
      } finally {
        authenticating.current = false;
      }
    });
  }

  return (
    <main className={styles.shell}>
      <div className={styles.ambient} aria-hidden="true"/>
      {signInStartedAt !== null && <LoginLoading startedAt={signInStartedAt}/>}
      <section className={styles.main} aria-labelledby="auth-heading" inert={signingIn}>
        <div className={styles.card} onPointerMove={moveSpotlight}>
          <header className={styles.brand}><Logo/></header>
          <nav className={styles.modeNav} aria-label="Account access" data-mode={register ? 'register' : 'login'}>
            <Link href="/login" aria-current={register ? undefined : 'page'}>Log in</Link>
            <Link href="/register" aria-current={register ? 'page' : undefined}>Create an account</Link>
          </nav>
          <div className={styles.modeContent} data-mode={register ? 'register' : 'login'}>
            <div className={styles.heading}>
              <h1 id="auth-heading">{register ? 'Create your account' : 'Welcome back'}</h1>
              <p>{register ? 'Set up your account to track workouts and fitness goals.' : 'Sign in to pick up where you left off.'}</p>
            </div>
            <form className={styles.form} onSubmit={submit} aria-busy={status.busy}>
              <div className={styles.field}>
                <label htmlFor="auth-username">Username</label>
                <div className={styles.inputWrap}>
                  <UserRound size={17} className={styles.inputIcon} aria-hidden="true"/>
                  <input id="auth-username" name="username" autoComplete="username" required maxLength={64} placeholder="Your username" disabled={loading}/>
                </div>
              </div>
              <div className={styles.field}>
                <label htmlFor="auth-password">Password</label>
                <div className={`${styles.inputWrap} ${styles.passwordWrap}`}>
                  <LockKeyhole size={17} className={styles.inputIcon} aria-hidden="true"/>
                  <input
                    id="auth-password"
                    name="password"
                    type={show ? 'text' : 'password'}
                    autoComplete={register ? 'new-password' : 'current-password'}
                    aria-describedby={register ? 'auth-strength' : undefined}
                    required
                    onInput={register ? event => setPassword(event.currentTarget.value) : undefined}
                    placeholder={register ? 'Create a password' : 'Your password'}
                    disabled={loading}
                  />
                  <button type="button" className={`icon-button ${styles.togglePassword}`} aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(value => !value)}>
                    {show ? <EyeOff key="hide" size={17} aria-hidden="true"/> : <Eye key="show" size={17} aria-hidden="true"/>}
                  </button>
                </div>
                {register && (
                  <div className={styles.strength} data-strength={strength}>
                    <div className={styles.strengthTrack} aria-hidden="true">
                      {[1, 2, 3].map(segment => <span key={segment} data-filled={segment <= strength}/>)}
                    </div>
                    <small id="auth-strength">{strengthLabels[strength]}</small>
                  </div>
                )}
              </div>
              {register ? (
                <div className={styles.field}>
                  <label htmlFor="auth-confirm">Confirm password</label>
                  <div className={styles.inputWrap}>
                    <LockKeyhole size={17} className={styles.inputIcon} aria-hidden="true"/>
                    <input id="auth-confirm" name="confirm" autoComplete="new-password" type={show ? 'text' : 'password'} placeholder="Repeat your password" required disabled={loading}/>
                  </div>
                </div>
              ) : (
                <label className={`check ${styles.remember}`}><input type="checkbox" name="remember" disabled={loading}/>Remember me</label>
              )}
              <Feedback message={!configured ? 'Firebase setup is required. See the README for local emulator or cloud configuration.' : status.message}/>
              <button className={`button primary ${styles.submit}`} disabled={status.busy || signingIn || loading || !configured}>
                {submitLabel}
                {status.busy ? <LoaderCircle className={styles.spinner} size={19} aria-hidden="true"/> : <ArrowRight className={styles.arrow} size={19} aria-hidden="true"/>}
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
