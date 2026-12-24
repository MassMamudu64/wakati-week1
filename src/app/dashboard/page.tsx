import Link from 'next/link';
import {requireBusiness} from '@/lib/auth';
import {closedReason,days,type Calendar} from '@/lib/calendar';

function hours(calendar:Calendar|undefined,clock:string) {
  if(!calendar) return 'Hours unavailable';
  if(!calendar.weekly.length) return 'Set weekly hours';
  const day=new Date(calendar.today+'T12:00Z').getUTCDay();
  const shift=calendar.weekly.find(row=>row.day===day);
  if(!shift || closedReason(calendar,calendar.today)) return 'Closed today';
  return clock>=shift.opens.slice(0,5) && clock<shift.closes.slice(0,5)
    ? 'Open until '+shift.closes.slice(0,5)
    : 'Closed now · '+days[day]+' '+shift.opens.slice(0,5)+'–'+shift.closes.slice(0,5);
}

export default async function Dashboard() {
  const {supabase,business}=await requireBusiness();
  const {id,timezone:timeZone,slug}=business;
  const now=new Date();
  const clock=now.toLocaleTimeString('en-GB',{timeZone,hour:'2-digit',minute:'2-digit'});
  const countQueue=(state:string)=>supabase.from('queue').select('number',{count:'exact',head:true})
    .eq('business_id',id).eq('state',state);
  const bookings=()=>supabase.from('appointments').select('starts')
    .eq('business_id',id).eq('cancelled',false);
  // Cover even a 25-hour day, then compare local calendar dates rather than UTC days.
  const bound=(offset:number)=>new Date(now.getTime()+offset*3600000).toISOString();
  const [calendar,nearby,next,waiting,serving,services,menu]=await Promise.all([
    supabase.rpc('booking_calendar',{shop:slug}),
    bookings().gte('starts',bound(-30)).lte('starts',bound(30)),
    supabase.from('appointments').select('starts,customer,services(name)')
      .eq('business_id',id).eq('cancelled',false).gte('starts',now.toISOString()).order('starts').limit(1),
    countQueue('waiting'),countQueue('serving'),
    supabase.from('services').select('id',{count:'exact',head:true}).eq('business_id',id).eq('active',true),
    supabase.rpc('catalog',{shop:slug})
  ]);
  const date=new Intl.DateTimeFormat('en-US',{timeZone,dateStyle:'short'});
  const today=nearby.data?.filter(row=>date.format(new Date(row.starts))===date.format(now)).length;
  const schedule: Calendar | undefined = calendar.data?.[0];
  const service = menu.data?.[0];
  const openings = schedule && service ? await supabase.rpc('slots',{
    shop:slug, item:service.service, day:schedule.today
  }) : null;
  const failed=[calendar,nearby,next,waiting,serving,services,menu,openings].some(result=>result?.error);
  const published = !!schedule && !!service;
  const visit = next.data?.[0];
  const visitService = Array.isArray(visit?.services) ? visit.services[0] : visit?.services;
  return <>
    <div className="eyebrow">Overview · {business.name}</div>
    <h1>Clarity for every working day.</h1>
    <p>{now.toLocaleDateString('en-US',{timeZone,weekday:'long',month:'short',day:'numeric'})}
      {' · '}{clock} {timeZone}{schedule && ' · '+hours(schedule,clock)}</p>
    {failed && <p className="warning" role="alert">Some details could not load. Refresh before acting.</p>}
    <div className="operations">
      <Link href="/dashboard/appointments">Today’s bookings<strong>{today??'—'}</strong></Link>
      <Link href="/dashboard/queue">Waiting<strong>{waiting.count??'—'}</strong></Link>
      <Link href="/dashboard/queue">Being served<strong>{serving.count??'—'}</strong></Link>
    </div>
    <div className="grid">
      <section className="card">
        <div className="eyebrow">Next appointment</div>
        <h2>{next.error ? 'Unavailable' : visit ?
          new Date(visit.starts).toLocaleString('en-US',{timeZone,dateStyle:'medium',timeStyle:'short'})
          : 'No upcoming bookings'}</h2>
        {visit && <p>{visit.customer} · {visitService?.name}</p>}
        <Link href="/dashboard/appointments">Manage appointments →</Link>
      </section>
      <section className="card">
        <div className="eyebrow">Today’s openings</div>
        {!published ? <>
          <h2>{failed ? 'Check availability' : 'Finish setup'}</h2>
          <p>Activate a service and save weekly hours to appear in search.</p>
        </> : <>
          <h2>{openings?.error ? 'Unavailable' : openings?.data ? openings.data.length+' start times' : 'Unavailable'}</h2>
          <p>{service.label} · {service.minutes} min</p>
          {schedule.closures.includes(schedule.today) && <p className="warning">Closed by date exception.</p>}
        </>}
        <Link href="/dashboard/availability">Set hours and preview times →</Link>
      </section>
    </div>
    <div className="row">
      <Link href="/dashboard/services" className="button">{services.count===0?'Add your first active service':'Manage services'}</Link>
      {published && <Link href={'/book/'+slug}>View booking page →</Link>}
      {!!waiting.count && <Link href="/dashboard/queue">Open queue →</Link>}
    </div>
  </>;
}
