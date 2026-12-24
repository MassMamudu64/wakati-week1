'use client';
import {closedReason,days,nextOpen,formatTime,formatDay,type Calendar} from '@/lib/calendar';
import {useEffect,useRef,useState} from 'react';
import Submit from '@/app/submit';
import Progress from './progress';
import {Summary, Review} from './summary';
import './booking.css';

export type Service={title:string;zone:string;service:string;label:string;minutes:number};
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
  const [editingDetails,setEditingDetails]=useState(false);
  const current=list.find(s=>s.service===selected)!;
  const reason=date ? closedReason(calendar,date) : '';
  const suggestion=nextOpen(calendar,date);
  const searched=!!day && !reason && selected===service && date===day;
  const showSlots=searched && slots.length>0;
  const selection={service:current,day:date,slot:showSlots ? time : undefined};
  return <>
    <Progress step={review || (showSlots && editingDetails) ? 3 : (date || selected!==service) ? 2 : 1}/>
    <div className="bookingLayout">
      <div>
        <form className="form card" hidden={review} action="#times" onSubmit={()=>setSearching(true)}>
          <fieldset>
            <legend>Choose a service</legend>
            <div className="choices">
              {list.map(s=><label key={s.service}>
                <input type="radio" name="item" value={s.service}
                  checked={selected===s.service} onChange={()=>select(s.service)}/>
                <span>{s.label}<small>{s.minutes} min</small></span>
              </label>)}
            </div>
          </fieldset>
          <details><summary>Weekly hours</summary>
            {calendar.weekly.map(h=><div key={h.day}>{days[h.day]} · {h.opens.slice(0,5)}–{h.closes.slice(0,5)}</div>)}
          </details>
          <label>Date<input ref={dateInput} name="day" type="date" min={calendar.today}
            max={calendar.last_day} value={date} onChange={e=>setDate(e.target.value)} required/></label>
          {!date && suggestion && <button type="button" className="secondary" onClick={()=>setDate(suggestion)}>
            Use next working day · {formatDay(suggestion)}
          </button>}
          {reason && <div className="warning" role="status">{reason} {suggestion &&
            <button className="secondary" type="button" onClick={()=>setDate(suggestion)}>Use {formatDay(suggestion)}</button>}
          </div>}
          <button disabled={!!reason || searching}>{searching?'Finding times…':'Find times'}</button>
        </form>
        {searched && !showSlots && <p id="times" tabIndex={-1} role="status" className="card">
          {availabilityMessage(calendar,date,current.minutes,failed)}
        </p>}
        {showSlots && <form className="form card" id="times" tabIndex={-1} action={reserve}
          onSubmit={event=>{
            if(!review) {
              event.preventDefault();
              setReview(true);
            }
          }}>
          <div className="details" hidden={review}>
            <fieldset onFocus={()=>setEditingDetails(false)}>
              <legend>Choose a time</legend>
              <p className="selection">{current.label} · {current.minutes} min<br/>
                <strong>{formatDay(day)}</strong> · {current.zone}</p>
              <div className="choices times">
                {slots.map(({slot})=><label key={slot}>
                  <input type="radio" ref={time===slot?chosen:null} name="slot" value={slot}
                    checked={time===slot} onChange={()=>setTime(slot)}/>
                  {formatTime(slot,current.zone)}
                </label>)}
              </div>
            </fieldset>
            <div className="row"><h2>Your details</h2><a className="summaryLink" href="#summary">View summary</a></div>
            <label>Name<input name="name" autoComplete="name" pattern=".*\S.*\S.*"
              title="Enter at least two non-space characters" minLength={2} maxLength={100}
              required value={person} onFocus={()=>setEditingDetails(true)} onChange={e=>setPerson(e.target.value)}/></label>
            <label>Email<input name="email" autoComplete="email" type="email" maxLength={254}
              required readOnly={!!email} value={contact} onFocus={()=>setEditingDetails(true)} onChange={e=>setContact(e.target.value)}/></label>
          </div>
          {review ? <>
            <Review {...selection} person={person} contact={contact}/>
            <button type="button" className="secondary" onClick={()=>{editing.current=true;setReview(false);}}>Edit details</button>
            <Submit name="confirm" value="yes" busy="Confirming…">Confirm appointment</Submit>
          </> : <button>Review booking</button>}
        </form>}
      </div>
      {!review && <Summary {...selection}/>}
    </div>
  </>;
}

function availabilityMessage(calendar: Calendar, date: string, duration: number, failed: boolean) {
  if(failed) return 'Could not load availability. Try again.';
  const schedule=calendar.weekly.find(h=>h.day===new Date(date+'T12:00:00Z').getUTCDay());
  const minutes=(time:string)=>Number(time.slice(0,2))*60+Number(time.slice(3,5));
  if(schedule && minutes(schedule.closes)-minutes(schedule.opens)<duration)
    return 'This service needs a longer opening. Choose another day.';
  if(date===calendar.today) return 'No remaining times today. Try a later date.';
  return 'No available times for this service. This day is fully booked or has no gap long enough.';
}
