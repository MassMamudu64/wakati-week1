import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

type Service = {title:string; zone:string; service:string; label:string; minutes:number};
export default async function Booking({params,searchParams}:{
  params:Promise<{slug:string}>;
  searchParams:Promise<{item?:string; day?:string; error?:string}>;
}) {
  const {slug} = await params;
  const {item,day,error} = await searchParams;
  const db = await createClient();
  const menu = await db.rpc('catalog',{shop:slug});
  const list:Service[] = menu.data ?? [];
  const current = list.find(s=>s.service===item) ?? list[0];
  if (!current) return <main className="container">Online booking is unavailable.</main>;
  const zone = current.zone;
  const result = day ? await db.rpc('slots',{shop:slug,item:current.service,day}) : null;
  const slots:{slot:string}[] = result?.data ?? [];

  async function reserve(form:FormData) {
    'use server';
    const db = await createClient();
    const {data,error} = await db.rpc('reserve',{shop:slug,item:current.service,
      chosen:form.get('slot'),customer_name:form.get('name'),contact:form.get('email')});
    if (error || !data) redirect('/book/'+slug+'?error=1');
    redirect('/confirmation/'+data);
  }
  return <main className="container"><h1>{current.title}</h1>
    <p>Book within the next 90 days. All times in {zone}.</p>
    {error && <p role="alert">Check your details and choose an available time again.</p>}
    <form><label>Service<select name="item" defaultValue={current.service}>
      {list.map(s=><option key={s.service} value={s.service}>{s.label} · {s.minutes} min</option>)}
    </select></label><label>Date<input name="day" type="date" defaultValue={day} required/></label>
    <button>Find times</button></form>
    {day && (!slots.length ? <p>{result?.error?'Unable to load times.':'No openings on this date.'}</p> :
    <form action={reserve}><h2>{current.label} · {day}</h2>
      <label>Start time<select name="slot">{slots.map(({slot})=>
        <option key={slot} value={slot}>{new Date(slot).toLocaleTimeString('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit',timeZoneName:'short'})}</option>)}</select></label>
      <label>Name<input name="name" required minLength={2} maxLength={100}/></label>
      <label>Email<input type="email" name="email" required maxLength={254}/></label>
      <button>Confirm appointment</button></form>)}
  </main>;
}
