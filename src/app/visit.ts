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
  return new Date(v.starts).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:v.zone})+' · '+v.zone;
}