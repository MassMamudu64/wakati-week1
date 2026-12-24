'use client';

import {useRouter} from 'next/navigation';
import Live from '@/app/live';
import {useEffect,useState} from 'react';

export default function Freshness({checkedAt,zone,signal}:{signal:string;checkedAt:number;zone:string}) {
  const router = useRouter();
  const [connected,setConnected]=useState<boolean>();
  const [message,setMessage]=useState('');
  useEffect(()=>{
    // Only a new successful server read clears the warning, never a socket join.
    const offline=()=>setMessage('Offline. Status may have changed.');
    const online=()=>setMessage('Reconnecting. Check with staff if needed.');
    if(navigator.onLine) setMessage('');
    else offline();
    window.addEventListener('offline',offline);
    window.addEventListener('online',online);
    const timer=setTimeout(()=>{
      if(navigator.onLine) setMessage('Updates delayed. Refresh or ask staff.');
    },35000);
    return ()=>{
      clearTimeout(timer);
      window.removeEventListener('offline',offline);
      window.removeEventListener('online',online);
    };
  },[checkedAt]);
  const date=new Date(checkedAt);
  return <>
    <Live signal={signal} onConnection={setConnected}/>
    <small>Last updated <time dateTime={date.toISOString()}>
      {date.toLocaleString('en-US',{timeZone:zone,dateStyle:'short',timeStyle:'medium'})}
    </time> · {zone}</small>
    <div role="status" className="connection">
      {message || (connected===false ? 'Live connection interrupted. Checking periodically. Status may be outdated.' : '')}
    </div>
    <button className="secondary refresh" onClick={()=>router.refresh()}>Refresh status</button>
  </>;
}
