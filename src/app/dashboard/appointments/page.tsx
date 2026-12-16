import { requireBusiness } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';

const path = '/dashboard/appointments';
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
  const bookings = await supabase.from('appointments').select('*,services(name)').eq('business_id',business.id)
    .eq('cancelled',false).gte('starts',new Date().toISOString()).order('starts');
  const zone = business.timezone;
  return <>
    <h1>Appointments</h1>
    {(await searchParams).error && <p role="alert">Unable to save. Select an available future time.</p>}
    <Link href={'/book/'+business.slug}>Public booking page</Link>
    <p><Link href="/dashboard/availability">Manage weekly hours and closures →</Link></p>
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
