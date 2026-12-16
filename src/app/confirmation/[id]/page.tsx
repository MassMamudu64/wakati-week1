import Live from '@/app/live';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export const metadata = {referrer:'no-referrer',robots:{index:false}};
export default async function Confirmation({params,searchParams}:{
  params:Promise<{id:string}>; searchParams:Promise<{error?:string}>;
}) {
  const {id} = await params;
  const db = await createClient();
  const {data} = await db.rpc('wait_status',{receipt:id});
  const info = data?.[0];
  if (!info) return <main className="container">Appointment unavailable.</main>;
  async function arrive() {
    'use server';
    const db = await createClient();
    const {error} = await db.rpc('check_in',{receipt:id});
    redirect('/confirmation/'+id+(error?'?error=1':''));
  }
  return <main className="container">
    <h1>{info.status==='booked'?'Appointment confirmed':'Ticket: '+info.status}</h1>
    <p>{new Date(info.starts).toUTCString()}</p>
    <p>Save this private link. Anyone with it can check in. Contact the business for changes before arrival.</p>
    {info.status==='booked' && <form action={arrive}>
      <p>Check in from 30 minutes before your appointment until it ends.</p>
      {(await searchParams).error && <p role="alert">Check-in unavailable. Check your time or ask staff.</p>}
      <button>Check in</button></form>}
    {['waiting','serving'].includes(info.status) && <Live/>}
    {info.status==='waiting' && <p role="status">Position {info.place} · About {info.estimate} minutes</p>}
  </main>;
}
