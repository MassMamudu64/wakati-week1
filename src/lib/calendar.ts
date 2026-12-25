export const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export type Calendar={
  today:string;last_day:string;weekdays:number[];closures:string[];
  weekly:{day:number;opens:string;closes:string}[];
};
export function closedReason(calendar:Calendar,date:string) {
  if(date<calendar.today) return 'This date has passed.';
  if(date>calendar.last_day) return 'This date is outside the booking window.';
  if(calendar.closures.includes(date)) return 'The business is closed on this date.';
  const weekday=new Date(date+'T12:00:00Z').getUTCDay();
  if(!calendar.weekdays.includes(weekday)) return 'Closed on '+days[weekday]+'s.';
  return '';
}
export function nextOpen(calendar:Calendar,after:string) {
  const d=new Date((after<calendar.today?calendar.today:after)+'T12:00:00Z');
  if(!Number.isFinite(d.getTime())) return '';
  for(let i=0;i<=365;i++,d.setUTCDate(d.getUTCDate()+1)) {
    const date=d.toISOString().slice(0,10);
    if(date>calendar.last_day) break;
    if(date!==after&&!closedReason(calendar,date)) return date;
  }
  return '';
}
// Calendar days are business-local. Format as an inert civil date, even in a different browser zone.
export function formatDay(day: string) {
  return new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',dateStyle:'full'});
}

export function formatTime(slot:string,zone:string) {
  return new Date(slot).toLocaleTimeString('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit',timeZoneName:'shortOffset'});
}
