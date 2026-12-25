import Link from 'next/link';
import {signIn,signUp} from './actions';
import Submit from './submit';
import './access.css';

export type AccessQuery = {customer?: string; error?: string; notice?: string};

export default function Access({query,signup=false}: {query: AccessQuery; signup?: boolean}) {
  const customer = query.customer==='1';
  const entry = signup ? '/register' : '/login';
  const alternate = signup ? '/login' : '/register';
  const login = '/login'+(customer ? '?customer=1' : '');
  const verify = signup && query.notice==='Check your email to confirm registration.';
  return <main id="main" tabIndex={-1} className="container access">
    <section className="card">
      <div className="eyebrow">{customer ? 'Personal bookings' : 'Business owners'}</div>
      <h1>{verify ? 'Check your email' : signup ? 'Create your account' : 'Sign in'}</h1>
      {verify ? <>
        <p role="status">Open the confirmation link in your email to finish setting up your account.</p>
        <p>Check your spam folder if it hasn’t arrived.</p>
        <Link className="button" href={login}>Return to sign in</Link>
      </> : <>
        <p>{customer ? 'See your visits and manage upcoming appointments.'
          : signup ? 'Set up your services, hours and booking page.' : 'Manage your appointments, queue and hours.'}</p>
        {query.error && <p role="alert">{query.error}</p>}
        <form className="form" action={signup ? signUp : signIn}>
          <input type="hidden" name="intent" value={customer ? 'customer' : 'owner'}/>
          <label>Email<input type="email" name="email" autoComplete="email" required/></label>
          <label>Password
            <input type="password" name="password" minLength={signup ? 12 : undefined}
              aria-describedby={signup ? 'rule' : undefined}
              autoComplete={signup ? 'new-password' : 'current-password'} required/>
          </label>
          {signup && <small id="rule">Use at least 12 characters.</small>}
          <Submit busy={signup ? 'Creating account…' : 'Signing in…'}>{signup ? 'Create account' : 'Sign in'}</Submit>
        </form>
        {!signup && <Link href="/recover">Forgot password?</Link>}
        <div className="entryLinks">
          <Link href={alternate+(customer ? '?customer=1' : '')}>
            {signup ? 'Already registered? Sign in' : 'Create an account'}
          </Link>
          <Link href={entry+(customer ? '' : '?customer=1')}>
            {customer ? 'For business owners' : 'For customers'}
          </Link>
        </div>
      </>}
    </section>
    <aside className="accessNote">
      <h2>{customer ? 'Book as a guest' : 'Your time. Your business.'}</h2>
      <p>{customer ? 'You can book without an account. Save your private link for check-in.'
        : 'Set your schedule once and let customers choose from available times.'}</p>
      {customer && <Link href="/#discover">Find a service →</Link>}
    </aside>
  </main>;
}
