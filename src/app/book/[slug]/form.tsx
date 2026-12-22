'use client';
import {closedReason,days,nextOpen,formatTime,type Calendar} from '@/lib/calendar';
import {useEffect,useRef,useState} from 'react';
import {useFormStatus} from 'react-dom';

export type Service={title:string;zone:string;service:string;label:string;minutes:number};
function Confirm() {
  const {pending}=useFormStatus();
  return <button disabled={pending}>{pending?'Confirming…':'Confirm appointment'}</button>;
}
export default function BookingForm({calendar,list,service,day,slots,email,name,reserve,failed}:{
  calendar:Calendar;list:Service[];service:string;day:string;slots:{slot:string}[];email?:string;name:string;
  reserve:(form:FormData)=>Promise<void>;failed:boolean;
}) {
  const [searching,setSearching]=useState(false);
  const [selected,select]=useState(service);
  const [date,setDate]=useState(day);
  const dateInput=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    const restore=()=>setSearching(false);
    window.addEventListener('pageshow',restore);
    // A native picker can change the server-rendered field before React attaches onChange.
    // Keep the business-local YYYY-MM-DD as entered, without a browser timezone conversion.
    if(dateInput.current) setDate(dateInput.current.value);
    return ()=>window.removeEventListener('pageshow',restore);
  },[]);
  const [review,setReview]=useState(false);
  const chosen=useRef<HTMLInputElement>(null);
  const editing=useRef(false);
  useEffect(()=>{
    if(!review && editing.current) {
      chosen.current?.focus();
      editing.current=false;
    }
  },[review]);
  const [person,setPerson]=useState(name);
  const [contact,setContact]=useState(email||'');
  const [time,setTime]=useState(slots[0]?.slot||'');
  const current=list.find(s=>s.service===service)!;
  const format=(value:string)=>formatTime(value,current.zone);
  const reason=closedReason(calendar,date);
  const suggestion=nextOpen(calendar,date||'');
  const schedule=calendar.weekly.find(h=>h.day===new Date(day+'T12:00:00Z').getUTCDay());
  const minutes=(time:string)=>Number(time.slice(0,2))*60+Number(time.slice(3,5));
  const shortDay=schedule&&minutes(schedule.closes)-minutes(schedule.opens)<current.minutes;
  return <>
    <form className="form card" hidden={review} onSubmit={()=>setSearching(true)}>
      <fieldset><legend className="kicker">01 · Choose a service</legend><div className="choices">
        {list.map(s=><label key={s.service}><input type="radio" name="item" value={s.service} checked={selected===s.service} onChange={()=>select(s.service)}/>
          <span>{s.label}<small>{s.minutes} min</small></span></label>)}
      </div></fieldset>
      <details><summary>Weekly hours</summary>{calendar.weekly.map(h=><div key={h.day}>{days[h.day]} · {h.opens.slice(0,5)}–{h.closes.slice(0,5)}</div>)}</details>
      <label>Date<input ref={dateInput} name="day" type="date" min={calendar.today} max={calendar.last_day} value={date} onChange={e=>setDate(e.target.value)} required/></label>
      {!date&&suggestion&&<button type="button" className="secondary" onClick={()=>setDate(suggestion)}>Use next working day · {suggestion}</button>}
      {date && reason&&<p role="status">{reason} {suggestion&&<button className="secondary" type="button" onClick={()=>setDate(suggestion)}>Use {suggestion}</button>}</p>}
      <button disabled={!!date&&!!reason}>{searching?'Finding times…':'Find times'}</button>
    </form>
    {day&&!reason&&selected===service&&date===day&&(!slots.length?
      <p role="status" className="card">{failed?'Could not load availability. Try again.':shortDay?'This service needs a longer opening. Choose another day.':date===calendar.today?'No remaining times today. Try a later date.':'No available times for this service. This day is fully booked or has no gap long enough.'}</p>:
      <form className="form card" action={reserve} onSubmit={e=>{if(!review){e.preventDefault();setReview(true);}}}>
        <div hidden={review}>
          <fieldset><legend className="kicker">02 · Choose a time</legend><p className="selection">{current.label} · {current.minutes} min<br/>
            <strong>{day}</strong> · {current.zone}</p>
            <div className="choices times">
            {slots.map(({slot})=><label key={slot}><input type="radio" ref={time===slot?chosen:null} name="slot" value={slot} checked={time===slot} onChange={()=>setTime(slot)}/>{format(slot)}</label>)}
          </div></fieldset>
          <h2>Your details</h2>
          <label>Name<input name="name" autoComplete="name" pattern=".*\S.*\S.*" title="Enter at least two non-space characters" minLength={2} maxLength={100} required value={person} onChange={e=>setPerson(e.target.value)}/></label>
          <label>Email<input name="email" autoComplete="email" type="email" maxLength={254} required readOnly={!!email} value={contact} onChange={e=>setContact(e.target.value)}/></label>
        </div>
        {review?<><Review service={current} slot={time} person={person} contact={contact}/>
          <button type="button" className="secondary" onClick={()=>{editing.current=true;setReview(false);}}>Edit details</button><Confirm/></>:<button>Review booking</button>}
      </form>)}
  </>;
}

function Review({service,slot,person,contact}:{
  service:Service;slot:string;person:string;contact:string;
}) {
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus();},[]);
  const date=new Date(slot).toLocaleDateString('en-US',{
    timeZone:service.zone,dateStyle:'full'
  });
  return <section className="review">
    <h2 ref={heading} tabIndex={-1} className="kicker">03 · Review your visit</h2>
    <h3>{service.title}</h3>
    <p>{service.label} · {service.minutes} min</p>
    <time dateTime={slot}>
      {date}
      <strong>{formatTime(slot,service.zone)}</strong>
      {service.zone}
    </time>
    <p>{person}<br/>{contact}</p>
    <small>Your time is reserved only after confirmation.</small>
  </section>;
}
