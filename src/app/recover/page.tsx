import {createClient} from '@/lib/supabase/server';
import {redirect} from 'next/navigation';

async function requestLink(form:FormData) {
  'use server';
  const db=await createClient();
  await db.auth.resetPasswordForEmail(String(form.get('email')).trim(),{
    redirectTo:(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000')+'/auth/confirm?type=recovery'
  });
  redirect('/recover?sent=1');
}
async function reset(form:FormData) {
  'use server';
  const db=await createClient();
  const password=String(form.get('password')||'');
  if (!(await db.auth.getUser()).data.user || password.length<12 ||
      (await db.auth.updateUser({password})).error) redirect('/recover?error=1');
  await db.auth.signOut();
  redirect('/login?customer=1');
}
export default async function Recover({searchParams}:{searchParams:Promise<{sent?:string;reset?:string;error?:string}>}) {
  const q=await searchParams;
  return <main className="container narrow card"><h1>Reset password</h1>
    {q.sent?<p role="status">If your account exists, open the link in your email on this device.</p>:
    <form action={q.reset?reset:requestLink}>
      {q.error&&<p role="alert">Could not update your password. Request another link.</p>}
      {q.reset?<label>New password<input name="password" type="password" minLength={12} required autoComplete="new-password"/></label>:
      <label>Email<input name="email" type="email" required/></label>}
      <button>{q.reset?'Set password':'Send reset link'}</button>
    </form>}</main>;
}