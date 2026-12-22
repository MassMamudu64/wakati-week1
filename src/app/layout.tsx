import type {Metadata} from 'next';
import Link from 'next/link';
import {createClient} from '@/lib/supabase/server';
import {accountPath, readProfile} from '@/lib/auth';
import './globals.css';
import './customer.css';

export const metadata:Metadata={title:'Wakati — Bookings Made Easy, Waiting Made Clear.',referrer:'no-referrer'};
export default async function RootLayout({children}:{children:React.ReactNode}) {
  const db=await createClient();
  const user=(await db.auth.getUser()).data.user;
  const profile=user ? await readProfile(db,user.id) : null;
  return <html lang="en"><body>
    <header className="nav"><Link href="/" className="brand">wakati.</Link>
      <nav className="navlinks" aria-label="Main">
        <Link href="/#discover">Discover</Link>
        {!user&&<Link className="ownerLink" href="/login">For businesses</Link>}
        <Link className="pill" href={user ? accountPath(profile) : '/login?customer=1'}>
          {!user ? 'Sign in' : !profile ? 'Account help' : profile.customer_account ? 'My visits' : 'Dashboard'}
        </Link>
      </nav>
    </header>{children}
  </body></html>;
}
