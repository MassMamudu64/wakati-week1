import { requireBusiness } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';

const path = '/dashboard/appointments';
const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
async function hours(form:FormData) {
  'use server';
  const {supabase,business} = await requireBusiness();
  const key = {business_id:business.id,weekday:Number(form.get('weekday'))};
  const table = supabase.from('hours');
  const {error} = form.get('close') ? await table.delete().match(key) :
    await table.upsert({...key,opens:form.get('opens'),closes:form.get('closes')});
  redirect(error ? path+'?error=1' : path);
}
async function change(form:FormData) {
  'use server';
  const {supabase} = await requireBusiness();
  const {error} = await supabase.rpc('change_booking',{
    ticket:form.get('ticket'),destination:form.get('cancel')?null:form.get('destination')||'invalid'
  });
  redirect(error ? path+'?error=1' : path);
}
export default async function Appointments({searchParams}:{searchParams:Promise<{error?:string}>}) {
  const {business,supabase} = await requireBusiness();
  const schedule = await supabase.from('hours').select().eq('business_id',business.id).order('weekday');
  const bookings = await supabase.from('appointments').select('*,services(name)').eq('business_id',business.id)
    .eq('cancelled',false).gte('starts',new Date().toISOString()).order('starts');
  const zone = business.timezone;
  return <>
    <h1>Appointments</h1>
    {(await searchParams).error && <p role="alert">Unable to save. Check hours or select an available future time.</p>}
    <Link href={'/book/'+business.slug}>Public booking page</Link>
    <h2>Weekly hours · {zone}</h2>
    <p>Saving hours publishes active services. Unlisted days are closed. Existing reservations are kept.</p>
    {schedule.error ? <p role="alert">Cannot load hours.</p> : schedule.data.map(h=>
      <p key={h.weekday}>{days[h.weekday]} {h.opens} – {h.closes}</p>)}
    <form action={hours}><label>Day<select name="weekday">{days.map((d,i)=><option key={d} value={i}>{d}</option>)}</select></label>
      <label>Open<input name="opens" type="time" required defaultValue="09:00"/></label>
      <label>Close<input name="closes" type="time" required defaultValue="17:00"/></label>
      <button>Save hours</button><button name="close" value="yes" formNoValidate>Close day</button>
    </form>
    <h2>Upcoming</h2>
    {bookings.error ? <p role="alert">Cannot load appointments.</p> : !bookings.data.length ? <p>No upcoming appointments.</p> :
    bookings.data.map(a=><article key={a.id}>
      <h3>{a.services.name} · {new Date(a.starts).toLocaleString('en-US',{timeZone:zone})}</h3>
      <p>{a.customer} · {a.email} · {a.id}</p>
      <form action={change}><input type="hidden" name="ticket" value={a.id}/>
        <label>New start (UTC)<input required name="destination" type="datetime-local"/></label>
        <button>Reschedule</button><button name="cancel" value="yes" formNoValidate>Cancel appointment</button>
      </form></article>)}
  </>;
}
