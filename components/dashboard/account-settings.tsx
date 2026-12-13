'use client';

import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { KeyRound } from 'lucide-react';
import { LogoutButton } from '@/components/auth/logout-button';
import { useProfile } from '@/components/layout/shell';
import { Feedback, Panel, SectionTitle, formValues, useSubmit } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { internalIdentifier } from '@/lib/validations/auth';

export function AccountSettingsPage() {
  const { username } = useProfile();
  const { user } = useAuth();
  const passwordStatus = useSubmit();

  return (
    <Panel className="max-w-xl">
      <SectionTitle icon={<KeyRound size={20}/>}>Password</SectionTitle>
      <form className="form-stack" onSubmit={event => {
        const form = event.currentTarget;
        const data = formValues(event);
        void passwordStatus.run(async () => {
          const next = String(data.get('next'));
          if (next.length < 8) throw new Error('Use at least 8 characters for the new password.');
          if (next !== data.get('confirm')) throw new Error('The new passwords do not match.');
          if (!user) throw new Error('Log in again to update your password.');
          const credential = EmailAuthProvider.credential(internalIdentifier(username), String(data.get('current')));
          await reauthenticateWithCredential(user, credential);
          await updatePassword(user, next);
          form.reset();
        }, 'Password updated.');
      }}>
        <label>Current password<input type="password" name="current" required autoComplete="current-password"/></label>
        <label>New password<input type="password" name="next" required minLength={8} autoComplete="new-password"/></label>
        <label>Confirm new password<input type="password" name="confirm" required autoComplete="new-password"/></label>
        <Feedback {...passwordStatus}/>
        <button className="button primary" disabled={passwordStatus.busy}>Change password</button>
      </form>
      <div className="divider"/>
      <LogoutButton/>
    </Panel>
  );
}
