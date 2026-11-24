import Link from 'next/link';
import { signIn } from '@/app/actions';
export default async function Login({searchParams}:{searchParams:Promise<{error?:string}>}) {
 const {error}=await searchParams;
 return <main className="container"><section className="card narrow"><h1>Sign in</h1><p>Access your Wakati business dashboard.</p>{error&&<p className="warning">{error}</p>}<form className="form" action={signIn}><label className="field">Email<input type="email" name="email" required autoComplete="email"/></label><label className="field">Password<input type="password" name="password" required autoComplete="current-password"/></label><button>Sign in</button></form><p>New business? <Link href="/register">Create an account</Link></p></section></main>;
}
