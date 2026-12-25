import {useEffect, useRef} from 'react';
import {formatDay, formatTime} from '@/lib/calendar';
import type {Service} from './form';

type Selection = {service: Service; day: string; slot?: string};

function SelectionDetails({service, day, slot}: Selection) {
  return <>
    <h3>{service.title}</h3>
    <p>{service.label} · {service.minutes} min</p>
    <time dateTime={slot || day || undefined}>
      {day ? formatDay(day) : 'Choose a date'}
      <strong>{slot ? formatTime(slot,service.zone) : 'No time selected'}</strong>
      {service.zone}
    </time>
  </>;
}

export function Summary(props: Selection) {
  return <aside className="card summary" id="summary" tabIndex={-1} aria-label="Booking summary">
    <h2 className="eyebrow">Booking summary</h2>
    <SelectionDetails {...props}/>
    <p>We’ll check the time again when you confirm.</p>
  </aside>;
}

export function Review({person, contact, ...selection}: Selection & {person: string; contact: string}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return <section className="review">
    <h2 ref={heading} tabIndex={-1}>Review your visit</h2>
    <SelectionDetails {...selection}/>
    <p>{person}<br/>{contact}</p>
    <small>Your time is reserved only after confirmation.</small>
  </section>;
}
