import Link from 'next/link';
import Submit from '../submit';
import {createClient} from '@/lib/supabase/server';
import {redirect} from 'next/navigation';
import {endSession, readProfile} from '@/lib/auth';
import {z} from 'zod';

async function requestLink(form:FormData) {
  'use server';
  const db=await createClient();
  const email = z.string().trim().email().safeParse(form.get('email'));
  if (!email.success) redirect('/recover?error=email');
  const {error} = await db.auth.resetPasswordForEmail(email.data,{
    redirectTo:(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000')+'/auth/confirm?type=recovery'
  });
  // Do not distinguish a missing account from a successful request.
  if (error && error.code !== 'user_not_found') redirect('/recover?error=request');
  redirect('/recover?sent=1');
}
async function reset(form:FormData) {
  'use server';
  const db=await createClient();
  const password=String(form.get('password')||'');
  const {data:{user},error} = await db.auth.getUser();
  if (error || !user) redirect('/recover?error=link');
  const profile = await readProfile(db,user.id);
  if (!profile) redirect('/recover?reset=1&error=profile');
  if (password.length<12 || (await db.auth.updateUser({password})).error) {
    redirect('/recover?reset=1&error=password');
  }
  if (!await endSession(db)) redirect('/session?error=reset-logout');
  redirect(profile.customer_account ? '/login?customer=1' : '/login');
}
function recoveryError(code:string) {
  switch (code) {
    case 'email': return 'Enter a valid email address.';
    case 'request': return 'We couldn’t process the reset request. Please try again later.';
    case 'profile': return 'We couldn’t verify your profile. Your password was not changed. Try again.';
    case 'password': return 'Could not update your password. Try a different password of at least 12 characters.';
    default: return 'This reset link is invalid or expired. Request another link.';
  }
}
export default async function Recover({searchParams}:{searchParams:Promise<{sent?:string;reset?:string;error?:string}>}) {
  const q=await searchParams;
  return <main id="main" tabIndex={-1} className="container narrow"><section className="card">
    <div className="eyebrow">Account access</div>
    <h1>{q.reset?'Choose a password':'Reset password'}</h1>
    {q.sent?<p role="status">If your account exists, open the link in your email on this device.</p>:
    <form className="form" action={q.reset?reset:requestLink}>
      <p>{q.reset?'Use at least 12 characters.':'Enter your account email and open the link on this device.'}</p>
      {q.error&&<p role="alert">{recoveryError(q.error)}</p>}
      {q.reset?<label>New password<input name="password" type="password" minLength={12} required autoComplete="new-password"/></label>:
      <label>Email<input name="email" type="email" autoComplete="email" required/></label>}
      <Submit busy={q.reset?'Updating…':'Requesting link…'}>{q.reset?'Set password':'Send reset link'}</Submit>
    </form>}
    <div className="row"><Link href="/login?customer=1">Customer sign in</Link><Link href="/login">Business sign in</Link></div>
  </section></main>;
}
