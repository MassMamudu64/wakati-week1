import {signOut} from '@/app/actions';
import {requireUser} from '@/lib/auth';
import Submit from '../submit';
import Tasks from './tasks';
import './workspace.css';

export default async function DashboardLayout({children}: {children: React.ReactNode}) {
  await requireUser();
  return <main id="main" tabIndex={-1} className="container owner">
    <nav className="workspace" aria-label="Business">
      <Tasks/>
      <form action={signOut}><Submit busy="Signing out…">Sign out</Submit></form>
    </nav>
    <div className="workArea">{children}</div>
  </main>;
}
