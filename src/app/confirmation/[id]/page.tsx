import {closedReason,formatTime,type Calendar} from '@/lib/calendar';
import Freshness from './freshness';
import Live from '@/app/live';
import {active,status,when,type Visit} from '@/app/visit';
import {createClient} from '@/lib/supabase/server';
import {redirect} from 'next/navigation';
import Link from 'next/link';

export const metadata={referrer:'no-referrer',robots:{index:false}};
export default async function Confirmation({params,searchParams}:{
  params:Promise<{id:string}>;searchParams:Promise<{error?:string;day?:string;changed?:string}>;
}) {
  const {id}=await params;
  const {day,error,changed}=await searchParams;
  const db=await createClient();
  const {data,error:readError}=await db.rpc('wait_status',{receipt:id});
  const checkedAt=Date.now();
  if(readError) return <main className="container narrow">
    <h1>Could not refresh your visit</h1>
    <p role="alert">Your status is unknown. Check your connection or ask staff.</p>
    <Link href={'/confirmation/'+id}>Try again</Link>
  </main>;
  const info:Visit=data?.[0];
  if(!info) return <main className="container narrow"><h1>Appointment unavailable</h1>
    <p>Sign in to the account used to book, or check your private link.</p><Link href="/account">My visits</Link></main>;
  const path='/confirmation/'+id;
  const calendar:Calendar|undefined=info.can_manage?(await db.rpc('booking_calendar',{shop:info.shop})).data?.[0]:undefined;
  const times=info.can_manage&&day?await db.rpc('slots',{shop:info.shop,item:info.item,day,moving:id}):null;
  const slots:{slot:string}[]=(times?.data??[]).filter((r:{slot:string})=>Date.parse(r.slot)!==Date.parse(info.starts));
  async function arrive() {
    'use server';
    const db=await createClient();
    const {error}=await db.rpc('check_in',{receipt:id});
    redirect(path+(error?'?error=arrival':''));
  }
  async function change(form:FormData) {
    'use server';
    const db=await createClient();
    if(!(await db.auth.getUser()).data.user) redirect('/login?customer=1');
    const destination=form.get('action')==='cancel'?null:form.get('slot')||'invalid';
    const {error}=await db.rpc('change_booking',{ticket:id,destination});
    redirect(path+(error?'?error=change':'?changed=1'));
  }
  return <main className="container customer"><div className="column">
    <div className="kicker">{info.title}</div>
    <h1>{info.status==='booked'&&status(info)==='Confirmed'?'Appointment confirmed':status(info)}</h1>
    <h2>{info.label}</h2><p>{when(info)}</p>
    {error&&<p className="warning" role="alert">{error==='arrival'?'Check-in unavailable. Check your arrival time or ask staff.':'Unable to change this visit. Choose another available time.'}</p>}
    {changed&&<p role="status">Appointment updated.</p>}
    {info.status==='booked'&&Date.parse(info.ends)>=Date.now()&&<>
      <form action={arrive}><p>You’re booked, not yet in line. Check in from 30 minutes before your appointment until it ends.</p><button>Check in</button></form>
      {info.can_manage?<><details open={!!day}><summary>Reschedule appointment</summary>
        <form><label>New date<input name="day" type="date" min={calendar?.today} max={calendar?.last_day} defaultValue={day} required/></label><button>Show times</button></form>
        {day&&(slots.length?<form action={change}><label>New time<select name="slot" required>{slots.map(({slot})=>
          <option key={slot} value={slot}>{formatTime(slot,info.zone)}</option>)}</select></label><button>Confirm new time</button></form>:<p role="status">{times?.error?'Could not load times. Try again.':(calendar&&closedReason(calendar,day))||'No available times. Choose another date.'}</p>)}
      </details><details><summary>Cancel appointment</summary><form action={change}>
        <p>This will release your time. You cannot undo this action.</p><button name="action" value="cancel" className="danger">Confirm cancellation</button>
      </form></details></>:<p>Keep this link private. Contact the business for appointment changes.</p>}
    </>}
    {active(info)&&<><Live signal={info.signal}/><section className="card"><div role="status">
      <div className="kicker">Ticket #{info.number}</div>
      {info.status==='waiting'?<>{info.place!=null&&<div className="metric">Position {info.place}</div>}
        <p>Stay nearby. Watch for the team to call you.</p></>:<h2>Please see the team now.</h2>}
      </div>
      {info.status==='waiting'&&info.estimate!=null&&<p>Estimated wait: about {info.estimate} minutes</p>}
      <Freshness checkedAt={checkedAt} zone={info.zone}/>
    </section></>}
    <div className="row"><Link href="/account">My visits</Link><Link href={'/book/'+info.shop}>Book another visit</Link></div>
  </div></main>;
}
