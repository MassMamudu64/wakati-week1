'use client';
import {useState} from 'react';
import {useFormStatus} from 'react-dom';
import {days} from '@/lib/calendar';

type Hours={weekday:number;opens:string;closes:string};
function Day({day,hours}:{day:number;hours?:Hours}) {
  const [open,setOpen]=useState(!!hours);
  const name=days[day];
  return <fieldset className="weekday">
    <label><input type="checkbox" name={'day'+day} checked={open} onChange={e=>setOpen(e.target.checked)}/>{name}</label>
    {open?<><label>Opens<input type="time" aria-label={name+' opens'} name={'from'+day} required defaultValue={hours?.opens||'09:00'}/></label>
      <label>Closes<input type="time" aria-label={name+' closes'} name={'to'+day} required defaultValue={hours?.closes||'17:00'}/></label></>:<span>Closed</span>}
  </fieldset>;
}
function Save(){
  const {pending}=useFormStatus();
  return <button disabled={pending}>{pending?'Saving…':'Save availability'}</button>;
}
export default function Editor({zones,hours,zone,gap,horizon,holidays,save}:{
  zones:string[];hours:Hours[];zone:string;gap:number;horizon:number;holidays:string[];save:(form:FormData)=>Promise<void>;
}) {
  const [dates,setDates]=useState(holidays);
  const [date,setDate]=useState('');
  return <form action={save} className="form card schedule">
    <h2>Weekly hours</h2>
    <p>Check each working day. Unchecked days are closed. Active services are published when you save open hours.</p>
    {[1,2,3,4,5,6,0].map(day=><Day key={day} day={day} hours={hours.find(h=>h.weekday===day)}/>)}
    <h2>Booking rules</h2>
    <label>Business timezone<select name="zone" defaultValue={zone}>{zones.map(z=><option key={z}>{z}</option>)}</select></label>
    <div className="grid">
      <label>Days ahead (0–365)<input type="number" name="horizon" required min={0} max={365} defaultValue={horizon}/></label>
      <label>Break between visits (minutes)<input type="number" name="gap" required min={0} max={240} defaultValue={gap}/></label>
    </div>
    <p>Zero days means today only. Breaks apply between appointments, not after closing.</p>
    <h2>Holidays & exceptions</h2>
    {dates.map(d=><div key={d} className="row"><input type="hidden" name="holiday" value={d}/><time>{d}</time>
      <button className="secondary" type="button" aria-label={'Remove '+d} onClick={()=>setDates(dates.filter(x=>x!==d))}>Remove</button></div>)}
    <label>Closed date<input type="date" name="holiday" value={date} onChange={e=>setDate(e.target.value)}/></label>
    <button className="secondary" type="button" disabled={!date||dates.includes(date)} onClick={()=>{setDates([...dates,date].sort());setDate('');}}>Add closed date</button>
    <p>Changes affect future availability only. Existing bookings keep their original instant.</p>
    <Save/>
  </form>;
}
