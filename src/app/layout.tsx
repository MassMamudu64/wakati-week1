import type {Metadata} from 'next';
import Link from 'next/link';
import {createClient} from '@/lib/supabase/server';
import {accountPath, readProfile} from '@/lib/auth';
import Brand from './brand';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import './tokens.css';
import './globals.css';
import './customer.css';

export const metadata:Metadata={title:'Wakati — Bookings Made Easy, Waiting Made Clear.',referrer:'no-referrer',icons:{icon:'/brand/favicon.ico',apple:'/brand/icon-180.png'}};
export default async function RootLayout({children}:{children:React.ReactNode}) {
  const db=await createClient();
  const user=(await db.auth.getUser()).data.user;
  const profile=user ? await readProfile(db,user.id) : null;
  return <html lang="en"><body>
    <a className="button skip" href="#main">Skip to content</a>
    <header className="nav"><Brand/>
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
