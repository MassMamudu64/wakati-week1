'use client';

import {useActionState, useState} from 'react';
import SaveForm, {type SaveFormProps} from '@/app/save-form';
import Submit from '@/app/submit';
import {formatTime} from '@/lib/calendar';

export type Options = {day: string; slots: string[]; error?: string};

type Props = {
  id: string;
  zone: string;
  load: (previous: Options | null, form: FormData) => Promise<Options>;
  change: SaveFormProps['action'];
};

export default function Reschedule({id, zone, load, change}: Props) {
  const [result, search, loading] = useActionState(load, null);
  const [day, setDay] = useState('');
  return <details>
    <summary>Reschedule</summary>
    <form className="form" action={search}>
      <input type="hidden" name="ticket" value={id}/>
      <label>New date<input required name="day" type="date" value={day} onChange={e=>setDay(e.target.value)}/></label>
      <Submit busy="Finding times…">Find times</Submit>
    </form>
    {!loading && result && result.day===day && (result.error ? <p role="alert">{result.error}</p>
      : !result.slots.length ? <p role="status">No other openings. Try another day.</p>
      : <SaveForm action={change} submit="Confirm new time" successPath="/dashboard/appointments?saved=1">
        <input type="hidden" name="ticket" value={id}/>
        <label>New time · {zone}
          <select required name="destination">{result.slots.map(slot =>
            <option key={slot} value={slot}>{formatTime(slot,zone)}</option>)}</select>
        </label>
      </SaveForm>)}
  </details>;
}
