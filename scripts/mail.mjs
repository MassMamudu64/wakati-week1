import {createClient} from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

export async function deliver(db,origin,send) {
  const {data,error} = await db.rpc('claim_notification');
  if(error) throw new Error('Unable to claim mail');
  const job = data[0];
  if(!job) return false;
  const {data:booking,error:lookup} = await db.from('appointments')
    .select('email,starts,cancelled').eq('id',job.appointment).single();
  if(lookup) throw new Error('Booking lookup failed');
  if(booking.starts===job.starts && booking.cancelled===(job.kind==='cancelled')) {
    const titles={
      'queue-waiting':'Checked in',
      'queue-serving':'Your turn — please see the team',
      'queue-done':'Visit completed',
      'queue-cancelled':'Queue ticket cancelled'
    };
    const title=titles[job.kind]||'Appointment '+job.kind;
    // Only one worker may hand a given event to SMTP, even after a lease timeout.
    const claim=await db.from('notifications').update({dispatch_started:new Date().toISOString()})
      .eq('id',job.id).eq('attempts',job.attempts).is('dispatch_started',null).select('id').maybeSingle();
    if(claim.error) throw new Error('Mail handoff failed');
    if(!claim.data) return true;
    try {
      await send({
      messageId:'<'+job.id+'@'+new URL(origin).hostname+'>',
      to:booking.email,subject:'Wakati · '+title,
      text:title+' · '+new Date(job.starts).toUTCString()+
        '\nPrivate appointment link: '+origin+'/confirmation/'+job.appointment
      });
    } catch(error) {
      // A negative SMTP response is definitive. Ambiguous disconnects need review.
      if(error.responseCode>=400&&error.responseCode<600) {
        await db.from('notifications').update({dispatch_started:null}).eq('id',job.id).eq('attempts',job.attempts);
      }
      throw error;
    }
  }
  const result = await db.from('notifications').delete().eq('id',job.id);
  if(result.error) throw new Error('Mail acknowledgement failed');
  return true;
}

if(import.meta.main) {
  const {NEXT_PUBLIC_SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key,NEXT_PUBLIC_SITE_URL:site,
    SMTP_URL:smtp,MAIL_FROM:from} = process.env;
  if(!smtp?.startsWith('smtps://') || !from || !site?.startsWith('https://')) throw new Error('Missing secure mail configuration');
  const db = createClient(url,key,{auth:{persistSession:false}});
  const transport = nodemailer.createTransport(smtp);
  for(let n=0;n<25;n++) {
    try {
      if(!await deliver(db,new URL(site).origin,message=>transport.sendMail({...message,from}))) break;
    } catch {
      console.error('Mail delivery failed; inspect attempts and dispatch_started');
      process.exitCode=1;
      break;
    }
  }
}
