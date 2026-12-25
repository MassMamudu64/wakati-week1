import {requireBusiness} from '@/lib/auth';
import {closedReason,nextOpen,formatTime,type Calendar} from '@/lib/calendar';
import Link from 'next/link';
import {revalidatePath} from 'next/cache';
import SaveForm from '@/app/save-form';
import Editor from './editor';

const path='/dashboard/availability';
async function save(_previous:unknown, form:FormData) {
  'use server';
  const {supabase,business}=await requireBusiness();
  const week=Array.from({length:7},(_,weekday)=>({
    weekday,opens:form.get('from'+weekday),closes:form.get('to'+weekday)
  })).filter(row=>form.has('day'+row.weekday));
  const {error}=await supabase.rpc('save_availability',{
    shop_id:business.id,zone:form.get('zone'),week,
    horizon:form.get('horizon'),gap:form.get('gap'),
    holidays:[...new Set(form.getAll('holiday').filter(Boolean))]
  });
  if(error) return {ok:false, message:'Not saved. Check that each closing time is after opening on the same day.'};
  revalidatePath('/book/'+business.slug);
  revalidatePath(path);
  return {ok:true, message:'Availability saved.'};
}

export default async function Availability({searchParams}:{searchParams:Promise<{day?:string;item?:string;saved?:string}>}) {
  const {business,supabase}=await requireBusiness();
  const q=await searchParams;
  const [settings,hours,menu,dates]=await Promise.all([
    supabase.from('businesses').select('gap_minutes,window_days,closed_dates').eq('id',business.id).single(),
    supabase.from('hours').select('weekday,opens,closes').eq('business_id',business.id),
    supabase.rpc('catalog',{shop:business.slug}),supabase.rpc('booking_calendar',{shop:business.slug})
  ]);
  if(settings.error||hours.error||menu.error||dates.error) throw new Error('Unable to load availability');
  const services:{service:string;label:string;minutes:number}[]=menu.data;
  const item=services.find(s=>s.service===q.item)?.service||services[0]?.service;
  const calendar:Calendar=dates.data[0];
  const day=q.day||(calendar&&closedReason(calendar,calendar.today)?nextOpen(calendar,calendar.today):'')||calendar?.today;
  const result=item&&day?await supabase.rpc('slots',{shop:business.slug,item,day}):null;
  const slots:{slot:string}[]=result?.data??[];
  return <>
    <div className="eyebrow">Business setup · 3 · Save hours, then preview a date</div>
    <div className="row"><h1>Availability</h1><a href="#preview">Preview saved hours ↓</a></div>
    {q.saved==='1'&&<p role="status" className="success">Availability saved.</p>}
    <div className="scheduleLayout">
      <SaveForm action={save} className="form card schedule" submit="Save availability" successPath={path+'?saved=1'}>
        <Editor key={JSON.stringify([hours.data,settings.data,business.timezone])} zones={Array.from(new Set(['UTC',business.timezone,...Intl.supportedValuesOf('timeZone')]))} hours={hours.data} zone={business.timezone} gap={settings.data.gap_minutes}
          horizon={settings.data.window_days} holidays={settings.data.closed_dates}/>
      </SaveForm>
      <section className="card" id="preview" tabIndex={-1}><h2>Preview saved hours</h2>
        {!item||!calendar?<p>Save at least one working day and activate a service to preview slots.</p>:<>
          <Link href={'/book/'+business.slug}>View booking page →</Link>
          <p>{business.timezone} · Through {calendar.last_day}</p>
          <form className="form"><label>Service<select name="item" defaultValue={item}>
            {services.map(s=><option key={s.service} value={s.service}>{s.label} · {s.minutes} min</option>)}
          </select></label><label>Preview date<input type="date" name="day" min={calendar.today} max={calendar.last_day} required key={day} defaultValue={day}/></label>
          <button>Preview times</button></form>
          <p role="status">{result?.error?'Cannot load times.':closedReason(calendar,day)||(slots.length?slots.length+' available times':'No remaining times for this service.')}</p>
          <div className="previewTimes">{slots.map(({slot})=><time key={slot} dateTime={slot}>{formatTime(slot,business.timezone)}</time>)}</div>
        </>}
      </section>
    </div>
  </>;
}
