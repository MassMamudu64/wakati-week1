'use client';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Live({business,signal}:{business?:string;signal?:string}) {
  const router = useRouter();
  useEffect(()=>{
    const refresh = () => router.refresh();
    const timer = setInterval(refresh,15000);
    window.addEventListener('online',refresh);
    function subscribe(id:string) {
      const db = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const channel = db.channel('queue:'+id).on('postgres_changes',{
        schema:'public',table:'queue',event:'*',filter:'business_id=eq.'+id
      },refresh);
      let disposed = false;
      void db.auth.getSession().then(async ({data})=>{
        if (!data.session || disposed) return;
        await db.realtime.setAuth(data.session.access_token);
        if (!disposed) channel.subscribe(state=>{if(state==='SUBSCRIBED') refresh();});
      });
      return () => { disposed = true; void db.removeChannel(channel); };
    }
    function watch(token:string) {
      const db=createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const channel=db.channel('visit:'+token).on('broadcast',{event:'refresh'},refresh)
        .subscribe(state=>{if(state==='SUBSCRIBED') refresh();});
      return ()=>{void db.removeChannel(channel);};
    }
    const stop=signal && watch(signal);
    const unsubscribe = business && subscribe(business);
    return ()=>{
      clearInterval(timer);
      window.removeEventListener('online',refresh);
      if(stop) stop();
      if(unsubscribe) unsubscribe();
    };
  },[business,signal,router]);
  return null;
}
