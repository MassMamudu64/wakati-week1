import { requireBusiness } from '@/lib/auth';
import Live from '@/app/live';
import { redirect } from 'next/navigation';

async function advance(form:FormData) {
  'use server';
  const {supabase} = await requireBusiness();
  const {error} = await supabase.rpc('advance_queue',{ticket:form.get('ticket'),target:form.get('target')});
  redirect(error?'/dashboard/queue?error=1':'/dashboard/queue');
}
export default async function Queue({searchParams}:{searchParams:Promise<{error?:string}>}) {
  const {supabase,business} = await requireBusiness();
  const {data,error} = await supabase.from('queue').select('number,state,appointments(customer)')
    .eq('business_id',business.id).in('state',['waiting','serving']).order('number');
  const serving = data?.some(r=>r.state==='serving');
  return <>
    <Live business={business.id}/><h1>Live queue</h1>
    {(await searchParams).error && <p role="alert">Change failed. Check current ticket status.</p>}
    {error ? <p role="alert">Cannot load queue.</p> : !data.length ? <p>No customers waiting.</p> :
      data.map((r,i)=><form key={r.number} action={advance}>
        <h2>#{r.number} · {(Array.isArray(r.appointments) ? r.appointments[0] : r.appointments)?.customer} · {r.state}</h2>
        <input type="hidden" name="ticket" value={r.number}/>
        {r.state==='serving'?<button name="target" value="done">Complete</button>:
          !serving && i===0 && <button name="target" value="serving">Call next</button>}
        <button name="target" value="cancelled">Cancel ticket</button>
      </form>)}
  </>;
}
