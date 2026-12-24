import Submit from '../submit';
import Link from 'next/link';
import {redirect} from 'next/navigation';
import {createClient} from '@/lib/supabase/server';
import {accountPath, readProfile} from '@/lib/auth';
import {signOut} from '../actions';
import {active,status,when,type Visit} from '../visit';
import Live from '../live';

async function customer() {
  const db=await createClient();
  const user=(await db.auth.getUser()).data.user;
  if(!user) redirect('/login?customer=1');
  const profile=await readProfile(db,user.id);
  if(!profile?.customer_account) redirect(accountPath(profile));
  return {db,user,profile};
}
async function save(form:FormData) {
  'use server';
  const {db,user}=await customer();
  const display_name=String(form.get('name')||'').trim();
  if(display_name.length<2||display_name.length>100) redirect('/account?error=1');
  const {error}=await db.from('profiles').update({display_name}).eq('id',user.id).select('id').single();
  redirect(error?'/account?error=1':'/account?saved=1');
}
type Entry={id:string;details:Visit};
function Card({entry}:{entry:Entry}) {
  const {id,details:v}=entry;
  return <Link className="card visit" href={'/confirmation/'+id}>
    <span className="status" data-state={v.status}>{status(v)}</span><h3>{v.title} · {v.label}</h3>
    <p>{when(v)}</p>
    {v.status==='waiting' && <p>
      {v.place != null && v.place>0 ? 'Position '+v.place : 'Position unavailable'}
      {v.estimate != null && v.estimate>=0 && ' · Estimated wait about '+v.estimate+' min'}
    </p>}
    <strong>{active(v)?'Track ticket':'View appointment'} →</strong>
  </Link>;
}
export default async function Account({searchParams}:{searchParams:Promise<{error?:string;saved?:string}>}) {
  const {db,user,profile}=await customer();
  const {data,error}=await db.rpc('my_visits');
  const rows:Entry[]=data??[];
  const queue=rows.filter(r=>active(r.details));
  const next=rows.filter(r=>r.details.status==='booked'&&Date.parse(r.details.ends)>=Date.now());
  const past=rows.filter(r=>!queue.includes(r)&&!next.includes(r)).reverse();
  const q=await searchParams;
  return <main id="main" tabIndex={-1} className="container customer"><div className="column">
    <div className="row"><h1>My visits</h1><Link href="/#discover" className="button">Book a visit</Link></div>
    {q.error&&<p role="alert">Could not save your name.</p>}{q.saved&&<p role="status">Profile saved.</p>}
    <details><summary>Profile · {profile.display_name||user.email}</summary>
      <form action={save}><p>{user.email}</p><label>Display name<input name="name" minLength={2} maxLength={100} required defaultValue={profile.display_name||''}/></label><Submit>Save profile</Submit></form>
      <form action={signOut}><input type="hidden" name="intent" value="customer"/><Submit className="secondary" busy="Signing out…">Sign out</Submit></form>
    </details>
    {error?<p role="alert">Could not load visits. Please refresh.</p>:<>
      {queue.length>0&&<h2>Live tickets</h2>}
      {queue.map(r=><div key={r.id}><Live signal={r.details.signal}/><Card entry={r}/></div>)}
      <h2>Next appointment</h2>
      {next.length?<Card entry={next[0]}/>:<p className="card">No upcoming appointments. <Link href="/">Find a service</Link></p>}
      {next.length>1&&<h2>Upcoming</h2>}{next.slice(1).map(r=><Card key={r.id} entry={r}/>)}
      <h2>History</h2>{past.length?past.map(r=><Card key={r.id} entry={r}/>):<p>No past visits yet.</p>}
      <p>Open a visit to see its latest status. Guest bookings stay on their private links.</p>
    </>}
  </div></main>;
}
