import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
export const metadata: Metadata = { title: 'Wakati — Business Dashboard', description: 'Bookings made easy, waiting made clear' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><header className="nav"><Link className="brand" href="/">wakati.</Link><nav className="navlinks"><Link href="/dashboard">Dashboard</Link><Link href="/login">Sign in</Link></nav></header>{children}</body></html>;
}
