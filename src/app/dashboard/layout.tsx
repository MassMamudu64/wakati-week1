import Link from 'next/link';
import { signOut } from '@/app/actions';
import { requireUser } from '@/lib/auth';
export default async function DashboardLayout({children}:{children:React.ReactNode}) {
 await requireUser();
 return <main className="container"><div className="navlinks" style={{marginBottom:22}}><Link href="/dashboard">Overview</Link><Link href="/dashboard/services">Services</Link><Link href="/dashboard/appointments">Appointments</Link><Link href="/dashboard/availability">Availability</Link><Link href="/dashboard/queue">Queue</Link><form action={signOut}><button className="secondary">Sign out</button></form></div>{children}</main>;
}
