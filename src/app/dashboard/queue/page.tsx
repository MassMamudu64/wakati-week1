import { requireBusiness } from '@/lib/auth';
import Tickets from './tickets';
import {readQueue} from './rows';
import { redirect } from 'next/navigation';

async function advance(form:FormData) {
  'use server';
  const {supabase} = await requireBusiness();
  const {error} = await supabase.rpc('advance_queue',{ticket:form.get('ticket'),target:form.get('target')});
  redirect(error?'/dashboard/queue?error=1':'/dashboard/queue');
}
export default async function Queue({searchParams}:{searchParams:Promise<{error?:string}>}) {
  const {supabase,business} = await requireBusiness();
  const rows = await readQueue(supabase, business.id);
  return <>
    <h1>Live queue</h1>
    {(await searchParams).error && <p role="alert">Change failed. Check current ticket status.</p>}
    <Tickets key={business.id} business={business.id} initial={rows} advance={advance}/>
  </>;
}
