import Link from 'next/link';
import {signIn,signUp} from './actions';
export type AccessQuery={customer?:string;error?:string;notice?:string};
export default function Access({query,signup=false}:{query:AccessQuery;signup?:boolean}) {
  const customer=query.customer==='1';
  return <main id="main" tabIndex={-1} className="container narrow"><section className="card">
    <div className="eyebrow">{customer?'Personal bookings':'Business owners'}</div>
    <h1>{signup?'Create your account':'Sign in'}</h1>
    {query.error&&<p role="alert" className="warning">{query.error}</p>}
    {query.notice&&<p role="status" className="success">{query.notice}</p>}
    <form className="form" action={signup?signUp:signIn}>
      <input type="hidden" name="intent" value={customer?'customer':'owner'}/>
      <label>Email<input type="email" name="email" autoComplete="email" required/></label>
      <label>Password {signup?'(12+ characters)':''}<input type="password" name="password" minLength={signup?12:undefined} autoComplete={signup?'new-password':'current-password'} required/></label>
      <button>{signup?'Create account':'Sign in'}</button>
    </form>
    {!signup&&<p><Link href="/recover">Forgot password?</Link></p>}
    <p><Link href={(signup?'/login':'/register')+(customer?'?customer=1':'')}>{signup?'Already registered? Sign in':'Create an account'}</Link></p>
    <Link href={(signup?'/register':'/login')+(customer?'':'?customer=1')}>{customer?'For business owners':'For customers'}</Link>
  </section></main>;
}