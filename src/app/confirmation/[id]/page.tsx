import {closedReason,formatTime,type Calendar} from '@/lib/calendar';
import SaveForm from '@/app/save-form';
import Progress from '@/app/book/[slug]/progress';
import '@/app/book/[slug]/booking.css';
import QueueStatus from './queue-status';
import {status,when,type Visit} from '@/app/visit';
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
  if(readError) return <main id="main" tabIndex={-1} className="container narrow">
    <h1>Could not refresh your visit</h1>
    <p role="alert">Your status is unknown. Check your connection or ask staff.</p>
    <Link href={'/confirmation/'+id}>Try again</Link>
  </main>;
  const info:Visit=data?.[0];
  if(!info) return <main id="main" tabIndex={-1} className="container narrow"><h1>Appointment unavailable</h1>
    <p>Sign in to the account used to book, or check your private link.</p><Link href="/account">My visits</Link></main>;
  const path='/confirmation/'+id;
  const calendar:Calendar|undefined=info.can_manage?(await db.rpc('booking_calendar',{shop:info.shop})).data?.[0]:undefined;
  const times=info.can_manage&&day?await db.rpc('slots',{shop:info.shop,item:info.item,day,moving:id}):null;
  const slots:{slot:string}[]=(times?.data??[]).filter((r:{slot:string})=>Date.parse(r.slot)!==Date.parse(info.starts));
  async function arrive() {
    'use server';
    const db=await createClient();
    const {error}=await db.rpc('check_in',{receipt:id});
    return error
      ? {ok:false, message:'Check-in unavailable. Check your arrival time or ask staff.'}
      : {ok:true, message:'You’re checked in.'};
  }
  async function change(_previous:unknown, form:FormData) {
    'use server';
    const db=await createClient();
    if(!(await db.auth.getUser()).data.user) redirect('/login?customer=1');
    const destination=form.get('action')==='cancel'?null:form.get('slot')||'invalid';
    const {error}=await db.rpc('change_booking',{ticket:id,destination});
    return error
      ? {ok:false, message:'Unable to change this visit. Check the appointment or choose another time.'}
      : {ok:true, message:'Appointment updated.'};
  }
  return <main id="main" tabIndex={-1} className="container customer"><div className="column">
    <div className="kicker">{info.title}</div>
    <div aria-live="polite" aria-atomic="true">
      <h1>{info.status==='booked' && status(info)==='Confirmed' ? 'Appointment confirmed' : status(info)}</h1>
    </div>
    <QueueStatus visit={info} checkedAt={checkedAt}/>
    {status(info)==='Confirmed' && <Progress step={4}/>}
    <section className="card visitDetails">
      <h2>{info.label}</h2>
      <p><time dateTime={info.starts}>{when(info)}</time> · {Math.round((Date.parse(info.ends)-Date.parse(info.starts))/60000)} min</p>
    </section>
    {error&&<p className="warning" role="alert">{error==='arrival'?'Check-in unavailable. Check your arrival time or ask staff.':'Unable to change this visit. Choose another available time.'}</p>}
    {changed&&<p role="status">Appointment updated.</p>}
    {info.status==='booked'&&Date.parse(info.ends)>=Date.now()&&<>
      <SaveForm className="card form" action={arrive} successPath={path} submit="Check in" busy="Checking in…">
        <p>Your appointment is booked. Check in to enter the queue from 30 minutes before your appointment until it ends.</p>
      </SaveForm>
      {info.can_manage?<><details open={!!day}><summary>Reschedule appointment</summary>
        <form><label>New date<input name="day" type="date" min={calendar?.today} max={calendar?.last_day} defaultValue={day} required/></label><button>Show times</button></form>
        {day&&(slots.length?<SaveForm className="card form" action={change} submit="Confirm new time" successPath={path+'?changed=1'}>
          <label>New time<select name="slot" required>{slots.map(({slot})=>
          <option key={slot} value={slot}>{formatTime(slot,info.zone)}</option>)}</select></label></SaveForm>:<p role="status">{times?.error?'Could not load times. Try again.':(calendar&&closedReason(calendar,day))||'No available times. Choose another date.'}</p>)}
      </details><details><summary>Cancel appointment</summary><SaveForm className="card form" action={change} successPath={path} destructive submit="Confirm cancellation" busy="Cancelling…">
        <input type="hidden" name="action" value="cancel"/>
        <p>This will release your time. You cannot undo this action.</p>
      </SaveForm></details></>:<p>Keep this link private. Contact the business for appointment changes.</p>}
    </>}
    <div className="row"><Link href="/account">My visits</Link><Link href={'/book/'+info.shop}>Book another visit</Link></div>
  </div></main>;
}
