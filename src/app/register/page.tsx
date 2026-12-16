import Link from 'next/link';
import { signUp } from '@/app/actions';
export default async function Register({searchParams}:{searchParams:Promise<{error?:string;notice?:string}>}) {
 const {error,notice}=await searchParams;
 return <main className="container"><section className="card narrow"><h1>Create your account</h1><p>Create a business owner account.</p>{error&&<p className="warning">{error}</p>}{notice&&<p className="success">{notice}</p>}<form className="form" action={signUp}><label className="field">Email<input type="email" name="email" required autoComplete="email"/></label><label className="field">Password (12+ characters)<input type="password" name="password" required minLength={12} autoComplete="new-password"/></label><button>Create account</button></form><p>Already registered? <Link href="/login">Sign in</Link></p></section></main>;
}
