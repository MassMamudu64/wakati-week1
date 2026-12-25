'use client';

import {createBrowserClient} from '@supabase/ssr';
import {useCallback, useEffect, useRef, useState} from 'react';
import Submit from '@/app/submit';
import Live from '@/app/live';
import {readQueue, type QueueRows} from './rows';

type Props = {
  business: string;
  initial: QueueRows;
  advance: (form: FormData) => Promise<void>;
};

export default function Tickets({business, initial, advance}: Props) {
  const [rows, setRows] = useState(initial);
  const request = useRef(0);
  useEffect(() => () => { request.current++; }, []);

  // Refresh only this list, not the entire dashboard route. A poll and a change
  // event can race; never replace a newer read with a late response.
  const refresh = useCallback(async () => {
    const current = ++request.current;
    const db = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const next = await readQueue(db, business);
    if (current === request.current) setRows(next);
  }, [business]);

  const serving = rows?.some(row => row.state === 'serving');
  return <>
    <Live business={business} onQueueChange={refresh}/>
    {rows === null ? <p role="alert">Cannot load queue. <button onClick={refresh}>Retry</button></p> :
      !rows.length ? <p className="card" role="status">No customers waiting.</p> :
      rows.map((row,index) => <section className="card queueRow" key={row.number}>
        <div>
          <div className="eyebrow">{row.state==='serving' ? 'In service' : 'Waiting'} · Ticket #{row.number}</div>
          <h2>{row.customer}</h2>
        </div>
        {(row.state==='serving' || (!serving && index===0)) && <form className="form" action={advance}>
          <input type="hidden" name="ticket" value={row.number}/>
          <input type="hidden" name="target" value={row.state==='serving' ? 'done' : 'serving'}/>
          <Submit>{row.state==='serving' ? 'Complete' : 'Call next'}</Submit>
        </form>}
        <details>
          <summary>Cancel ticket</summary>
          <form className="form" action={advance}>
            <input type="hidden" name="ticket" value={row.number}/>
            <input type="hidden" name="target" value="cancelled"/>
            <p>Remove {row.customer} from the queue? This ticket cannot be restored.</p>
            <Submit className="danger">Confirm removal</Submit>
          </form>
        </details>
      </section>)}
  </>;
}
