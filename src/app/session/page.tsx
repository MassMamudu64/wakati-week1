import Submit from '../submit';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { accountPath, readProfile } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { signOut } from '../actions';

export default async function SessionHelp({searchParams}: {searchParams: Promise<{error?: string}>}) {
  const { error } = await searchParams;
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  const profile = user ? await readProfile(db, user.id) : null;
  const logoutFailed = error === 'logout' || error === 'reset-logout';
  if (!logoutFailed && !user) redirect('/login');

  return <main id="main" tabIndex={-1} className="container narrow card">
    <h1>Account help</h1>
    {logoutFailed ? <p role="alert">
      {error === 'reset-logout' && 'Your password was changed. '}
      We couldn’t confirm sign-out. Try again before leaving this device.
    </p> : profile ?
      <p><Link href={accountPath(profile)}>Continue to your account</Link></p> :
      <p role="alert">We couldn’t load your profile. <a href="/session">Try again</a></p>}
    <form className="form" action={signOut}>
      {profile?.customer_account && <input type="hidden" name="intent" value="customer"/>}
      <Submit busy="Signing out…">Sign out</Submit>
    </form>
  </main>;
}
