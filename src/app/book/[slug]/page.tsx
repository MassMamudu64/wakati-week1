import Link from 'next/link';
import {redirect} from 'next/navigation';
import {createClient} from '@/lib/supabase/server';
import {readProfile} from '@/lib/auth';
import BookingForm,{type Service} from './form';
import {formatDay, type Calendar} from '@/lib/calendar';
import {z} from 'zod';

export default async function Booking({params,searchParams}:{
  params:Promise<{slug:string}>;searchParams:Promise<{item?:string;day?:string;error?:string}>;
}) {
  const {slug}=await params;
  const {item,day:requested,error}=await searchParams;
  const day = z.iso.date().safeParse(requested).data;
  const db=await createClient();
  const menu=await db.rpc('catalog',{shop:slug});
  const list:Service[]=menu.data??[];
  const current=list.find(s=>s.service===item)??list[0];
  if(menu.error) return <main id="main" tabIndex={-1} className="container"><p role="alert">Could not load services.</p><Link href={'/book/'+slug}>Try again</Link></main>;
  if(!current) return <main id="main" tabIndex={-1} className="container"><h1>Online booking is unavailable</h1><Link href="/">Find another business</Link></main>;
  const user=(await db.auth.getUser()).data.user;
  const profile=user && await readProfile(db,user.id);
  if(user && !profile) redirect('/session');
  const account=profile?.customer_account?user:null;
  const dates=await db.rpc('booking_calendar',{shop:slug});
  const calendar:Calendar=dates.data?.[0];
  if(!calendar) return <main id="main" tabIndex={-1} className="container"><p role="alert">Unable to load the booking calendar.</p><a href={'/book/'+slug}>Try again</a></main>;
  const result=day?await db.rpc('slots',{shop:slug,item:current.service,day}):null;
  const service=current.service;
  const identity=account?.id;
  async function reserve(form:FormData) {
    'use server';
    const db=await createClient();
    const signed=(await db.auth.getUser()).data.user;
    const person=signed && await readProfile(db,signed.id);
    if(signed && !person) redirect('/session');
    const parsed=z.object({name:z.string().trim().min(2).max(100),email:z.string().email().max(254),
      slot:z.string().datetime({offset:true})}).safeParse(Object.fromEntries(form));
    const retry='/book/'+slug+'?error=1&item='+service+'&day='+encodeURIComponent(day||'');
    if(form.get('confirm')!=='yes' || !parsed.success || (person?.customer_account?signed?.id:undefined)!==identity) redirect(retry);
    const {data,error}=await db.rpc('reserve',{shop:slug,item:service,chosen:parsed.data.slot,
      customer_name:parsed.data.name,contact:parsed.data.email});
    if(error||!data) redirect(retry);
    redirect('/confirmation/'+data);
  }
  return <main id="main" tabIndex={-1} className="container customer booking">
    <Link href="/#discover">← All businesses</Link>
    <div className="eyebrow">{current.title}</div>
    <h1>Book an appointment</h1>
    <p>Times in {current.zone} · Book through {formatDay(calendar.last_day)}</p>
    {!user&&<p>Book as a guest or <Link href="/login?customer=1">sign in</Link> to manage visits later.</p>}
    {error&&<p className="warning" role="alert">Booking not confirmed. The time may have been taken. Check your details and choose an available time.</p>}
    <BookingForm calendar={calendar} key={service+day+error} list={list} service={service} day={day||''} slots={result?.data??[]}
      failed={!!result?.error} email={account?.email} name={profile?.display_name||''} reserve={reserve}/>
  </main>;
}
