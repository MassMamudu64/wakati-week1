'use client';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

type LiveProps =
  | {business:string; onQueueChange:()=>void; onConnection?:never; signal?:never}
  | {signal:string; onConnection?:(connected:boolean)=>void; business?:never; onQueueChange?:never};

export default function Live({business,signal,onQueueChange,onConnection}:LiveProps) {
  const router = useRouter();
  useEffect(()=>{
    let disposed = false;
    const refresh = () => {
      if (disposed) return;
      if (onQueueChange) onQueueChange();
      else router.refresh();
    };
    const timer = setInterval(refresh,15000);
    window.addEventListener('online',refresh);
    function subscribe(id:string) {
      const db = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      let channel: ReturnType<typeof db.channel> | undefined;
      async function connect() {
        const {data,error} = await db.auth.getSession();
        if (disposed || error || !data.session) return;
        await db.realtime.setAuth(data.session.access_token);
        if (disposed) return;
        // A socket join can precede Postgres replication. Re-read after the stream is
        // ready (including reconnects) to cover changes made during the gap.
        channel = db.channel('queue:'+id, {config:{postgres_changes_options:{wait:true}}})
          .on('postgres_changes',{
            schema:'public',table:'queue',event:'*',filter:'business_id=eq.'+id
          },refresh)
          .subscribe(state=>{if(state==='SUBSCRIBED') refresh();});
      }
      void connect().catch(()=>{
        if (!disposed) console.warn('Queue subscription unavailable; using periodic refresh.');
      });
      return () => { if (channel) void db.removeChannel(channel); };
    }
    function watch(token:string) {
      const db=createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const channel=db.channel('visit:'+token).on('broadcast',{event:'refresh'},refresh)
        .subscribe(state=>{
          if(disposed) return;
          onConnection?.(state==='SUBSCRIBED');
          if(state==='SUBSCRIBED') refresh();
        });
      return ()=>{void db.removeChannel(channel);};
    }
    const stop=signal && watch(signal);
    const unsubscribe = business && subscribe(business);
    return ()=>{
      disposed = true;
      clearInterval(timer);
      window.removeEventListener('online',refresh);
      if(stop) stop();
      if(unsubscribe) unsubscribe();
    };
  },[business,signal,onQueueChange,onConnection,router]);
  return null;
}
