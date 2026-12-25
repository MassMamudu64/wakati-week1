import {formatTime} from '@/lib/calendar';

export type Visit={
  starts:string;ends:string;title:string;label:string;zone:string;shop:string;item:string;
  status:'waiting'|'serving'|'booked'|'cancelled'|'done';place:number|null;estimate:number|null;
  signal:string;number:number|null;can_manage:boolean;
};
export const active=(v:Visit)=>v.status==='waiting'||v.status==='serving';
export function status(v:Visit) {
  if(v.status==='booked'&&Date.parse(v.ends)<Date.now()) return 'Past appointment';
  return {waiting:'Waiting',serving:'Now serving',booked:'Confirmed',cancelled:'Cancelled',done:'Completed'}[v.status];
}
export function when(v:Visit) {
  const day = new Date(v.starts).toLocaleDateString('en-US',{dateStyle:'medium',timeZone:v.zone});
  return day+' · '+formatTime(v.starts,v.zone)+' · '+v.zone;
}