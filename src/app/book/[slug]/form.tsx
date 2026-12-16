'use client';
import {useState} from 'react';
import {useFormStatus} from 'react-dom';

export type Service={title:string;zone:string;service:string;label:string;minutes:number};
function Confirm() {
  const {pending}=useFormStatus();
  return <button disabled={pending}>{pending?'Confirming…':'Confirm appointment'}</button>;
}
export default function BookingForm({list,service,day,slots,email,name,reserve,failed}:{
  list:Service[];service:string;day:string;slots:{slot:string}[];email?:string;name:string;
  reserve:(form:FormData)=>Promise<void>;failed:boolean;
}) {
  const [selected,select]=useState(service);
  const [date,setDate]=useState(day);
  const [review,setReview]=useState(false);
  const [person,setPerson]=useState(name);
  const [contact,setContact]=useState(email||'');
  const [time,setTime]=useState(slots[0]?.slot||'');
  const current=list.find(s=>s.service===service)!;
  const format=(value:string)=>new Date(value).toLocaleTimeString('en-US',{timeZone:current.zone,hour:'numeric',minute:'2-digit',timeZoneName:'short'});
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:current.zone}).format(new Date());
  return <>
    <form className="form" hidden={review}>
      <fieldset><legend className="kicker">01 · Choose a service</legend><div className="choices">
        {list.map(s=><label key={s.service}><input type="radio" name="item" value={s.service} checked={selected===s.service} onChange={()=>select(s.service)}/>
          <span>{s.label}<small>{s.minutes} min</small></span></label>)}
      </div></fieldset>
      <label>Date<input name="day" type="date" min={today} value={date} onChange={e=>setDate(e.target.value)} required/></label>
      <button>Find times</button>
    </form>
    {day&&selected===service&&date===day&&(!slots.length?
      <p role="status" className="card">{failed?'Could not load availability. Try again.':'No openings on this date. Try another day.'}</p>:
      <form className="form card" action={reserve} onSubmit={e=>{if(!review){e.preventDefault();setReview(true);}}}>
        <div hidden={review}>
          <fieldset><legend className="kicker">02 · Choose a time</legend><div className="choices">
            {slots.map(({slot})=><label key={slot}><input type="radio" name="slot" value={slot} checked={time===slot} onChange={()=>setTime(slot)}/>{format(slot)}</label>)}
          </div></fieldset>
          <h2>Your details</h2>
          <label>Name<input name="name" autoComplete="name" minLength={2} maxLength={100} required value={person} onChange={e=>setPerson(e.target.value)}/></label>
          <label>Email<input name="email" autoComplete="email" type="email" maxLength={254} required readOnly={!!email} value={contact} onChange={e=>setContact(e.target.value)}/></label>
        </div>
        {review?<><div role="status"><div className="kicker">03 · Review your visit</div>
          <h2>{current.label} · {current.minutes} min</h2><p>{day} · {format(time)}</p><p>{person}<br/>{contact}</p>
          <p>Your time is reserved only after confirmation.</p></div>
          <button type="button" className="secondary" onClick={()=>setReview(false)}>Edit details</button><Confirm/></>:<button>Review booking</button>}
      </form>)}
  </>;
}