import {requireBusiness} from '@/lib/auth';
import {formatTime} from '@/lib/calendar';
import {revalidatePath} from 'next/cache';
import Link from 'next/link';
import SaveForm from '@/app/save-form';
import Reschedule, {type Options} from './reschedule';

const path = '/dashboard/appointments';

async function change(_previous: unknown, form: FormData) {
  'use server';
  const {supabase} = await requireBusiness();
  const {error} = await supabase.rpc('change_booking',{
    ticket:form.get('ticket'), destination:form.get('cancel') ? null : form.get('destination') || 'invalid'
  });
  if (error) return {ok:false, message:'Unable to save. Check the visit status and choose an available future time.'};
  revalidatePath(path);
  return {ok:true, message:'Appointment updated.'};
}

async function loadTimes(_previous: Options | null, form: FormData): Promise<Options> {
  'use server';
  const {business,supabase} = await requireBusiness();
  const day = String(form.get('day') || '');
  const ticket = String(form.get('ticket') || '');
  const {data: visit, error} = await supabase.from('appointments').select('starts,service_id')
    .eq('business_id',business.id).eq('id',ticket).eq('cancelled',false).single();
  if (error || !visit) return {day, slots:[], error:'Cannot load this appointment. Refresh to check its status.'};
  // Only the authorized moving visit can be ignored by the existing slot RPC.
  const response = await supabase.rpc('slots',{shop:business.slug,item:visit.service_id,day,moving:ticket});
  if (response.error) return {day, slots:[], error:'Could not load times. Try again.'};
  const rows: {slot: string}[] = response.data;
  return {day, slots:rows.map(row=>row.slot).filter(slot=>Date.parse(slot)!==Date.parse(visit.starts))};
}

export default async function Appointments({searchParams}: {searchParams: Promise<{error?:string; saved?:string}>}) {
  const {business,supabase} = await requireBusiness();
  const {error,saved} = await searchParams;
  const bookings = await supabase.from('appointments')
    .select('id,starts,customer,email,services(name),queue(state)')
    .eq('business_id',business.id).eq('cancelled',false).gte('starts',new Date().toISOString()).order('starts');
  const zone = business.timezone;
  return <>
    <div className="eyebrow">Upcoming · {zone}</div>
    <h1>Appointments</h1>
    <Link href="/dashboard/availability">Manage hours and closures →</Link>
    {error && <p role="alert">Unable to save. Check the visit status and choose an available future time.</p>}
    {saved==='1' && <p className="success" role="status">Appointment updated.</p>}
    {saved==='cancelled' && <p className="success" role="status">Appointment cancelled.</p>}
    {bookings.error ? <p role="alert">Cannot load appointments.</p>
      : !bookings.data.length ? <p className="card">No upcoming appointments. Check your services and hours before sharing your booking page.</p>
      : <table className="bookings">
        <caption className="srOnly">Upcoming appointments in {zone}</caption>
        <thead><tr><th scope="col">Start</th><th scope="col">Customer</th><th scope="col">Service</th><th scope="col">Manage</th></tr></thead>
        <tbody>{bookings.data.map(visit => {
          const service = Array.isArray(visit.services) ? visit.services[0] : visit.services;
          const ticket = Array.isArray(visit.queue) ? visit.queue[0] : visit.queue;
          return <tr key={visit.id}>
            <th scope="row"><time dateTime={visit.starts}>
              {new Date(visit.starts).toLocaleDateString('en-US',{timeZone:zone,dateStyle:'medium'})}
              <small>{formatTime(visit.starts,zone)}</small>
            </time></th>
            <td>{visit.customer}<small className="contact">{visit.email}</small></td>
            <td>{service?.name}</td>
            <td>{ticket ? <Link href="/dashboard/queue">View queue</Link> : <>
              <Reschedule id={visit.id} zone={zone} load={loadTimes} change={change}/>
              <details>
                <summary>Cancel appointment</summary>
                <SaveForm action={change} destructive submit="Confirm cancellation" successPath={path+'?saved=cancelled'}>
                  <input type="hidden" name="cancel" value="yes"/>
                  <input type="hidden" name="ticket" value={visit.id}/>
                  <p>Release this time for {visit.customer}? This cannot be undone.</p>
                </SaveForm>
              </details>
            </>}</td>
          </tr>;
        })}</tbody>
      </table>}
  </>;
}
