import {deliver} from '../scripts/mail.mjs';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {readFileSync} from 'node:fs';

const {API_URL,ANON_KEY,SERVICE_ROLE_KEY}=JSON.parse(readFileSync(0,'utf8'));
assert.equal(API_URL,'http://127.0.0.1:54321');
const client=(key=ANON_KEY)=>createClient(API_URL,key,{auth:{persistSession:false,autoRefreshToken:false}});
const admin=client(SERVICE_ROLE_KEY),guest=client(),users=[];
function ok({data,error}) {assert.ifError(error);return data;}
async function identity(intent) {
  const db=client(), email=crypto.randomUUID()+'@example.com',password=crypto.randomUUID()+'A1!';
  const {user}=ok(await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{intent}}));
  users.push(user.id);
  ok(await db.auth.signInWithPassword({email,password}));
  return {db,email,id:user.id};
}
try {
  const owner=await identity('owner'),a=await identity('customer'),b=await identity('customer');
  const shop=crypto.randomUUID();
  const business={name:'Test '+shop,slug:shop,owner_id:a.id};
  assert.equal((await a.db.from('businesses').insert(business)).error?.code,'42501');
  assert.equal((await a.db.from('profiles').update({customer_account:false}).eq('id',a.id)).error?.code,'42501');
  const {id}=ok(await owner.db.from('businesses').insert({...business,owner_id:owner.id}).select().single());
  const {id:item}=ok(await owner.db.from('services').insert({business_id:id,name:'Consultation',duration_minutes:30}).select().single());
  assert.deepEqual(ok(await guest.rpc('discover',{term:shop})),[]);
  const date=new Date(Date.now()+86400000);
  ok(await owner.db.from('hours').insert({business_id:id,weekday:date.getUTCDay(),opens:'09:00',closes:'17:00'}));
  assert.deepEqual(ok(await guest.rpc('discover',{term:shop})),[{title:business.name,slug:shop,services:['Consultation']}]);
  const query={shop,item,day:date.toISOString().slice(0,10)};
  const slots=ok(await guest.rpc('slots',query)).map(r=>r.slot);
  const book=(db,i)=>db.rpc('reserve',{shop,item,chosen:slots[i],customer_name:'Example',contact:b.email});
  const receipt=ok(await book(a.db,0));
  assert.ok((await book(b.db,1)).error);
  const row=ok(await owner.db.from('appointments').select().single());
  assert.equal(row.customer_id,a.id);
  assert.equal(row.email,a.email);
  const link=ok(await book(guest,4));
  assert.deepEqual(ok(await b.db.rpc('my_visits')),[]);
  assert.equal(ok(await a.db.rpc('my_visits'))[0].id,receipt);
  const move=(db,ticket,destination)=>db.rpc('change_booking',{ticket,destination});
  for(const db of [guest,b.db]) {
    assert.deepEqual(ok(await db.rpc('wait_status',{receipt})),[]);
    assert.ok((await db.rpc('check_in',{receipt})).error);
    assert.ok((await db.rpc('queue_snapshot',{receipt})).error);
    assert.ok((await db.rpc('enqueue_arrival',{receipt})).error);
    assert.ok((await move(db,receipt,null)).error);
    assert.ok((await move(db,receipt,slots[8])).error);
  }
  assert.ok((await move(b.db,link,null)).error);
  assert.ok((await move(a.db,receipt,slots[4])).error);
  ok(await move(a.db,receipt,slots[1]));
  assert.ok((await move(a.db,receipt,slots[1])).error);
  ok(await move(a.db,receipt,slots[8]));
  assert.equal(ok(await a.db.rpc('wait_status',{receipt}).single()).starts,slots[8]);
  ok(await move(a.db,receipt,null));
  assert.ok((await move(a.db,receipt,null)).error);
  assert.equal(ok(await a.db.rpc('my_visits'))[0].details.status,'cancelled');
  const kinds=ok(await admin.from('notifications').select('kind').eq('appointment',receipt)).map(r=>r.kind);
  assert.deepEqual(kinds.sort(),['cancelled','confirmed','rescheduled','rescheduled']);
  console.log('Customer identity, discovery, isolation, overlap, reschedule and cancellation passed');
  const arrival=ok(await book(a.db,10));
  ok(await admin.from('appointments').update({starts:new Date(Date.now()-60000),ends:new Date(Date.now()+600000)}).eq('id',arrival));
  const signal=ok(await a.db.rpc('wait_status',{receipt:arrival}).single()).signal;
  const events=[];
  const channel=a.db.channel('visit:'+signal).on('broadcast',{event:'refresh'},()=>events.push(true));
  try {
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Subscribe timeout')),10000);
      channel.subscribe(state=>{if(state==='SUBSCRIBED'){clearTimeout(timer);resolve();}});
    });
    assert.ok((await b.db.rpc('check_in',{receipt:arrival})).error);
    for(let i=0;i<2;i++) ok(await a.db.rpc('check_in',{receipt:arrival}));
    const visit=ok(await a.db.rpc('wait_status',{receipt:arrival}).single());
    assert.equal(visit.place,1);
    assert.ok((await a.db.rpc('advance_queue',{ticket:visit.number,target:'serving'})).error);
    for(const target of ['serving','done']) ok(await owner.db.rpc('advance_queue',{ticket:visit.number,target}));
    for(let i=0;i<60&&events.length<3;i++) await new Promise(resolve=>setTimeout(resolve,100));
    assert.equal(events.length,3);
    assert.equal(ok(await a.db.rpc('wait_status',{receipt:arrival}).single()).status,'done');
    const notices=ok(await admin.from('notifications').select('kind').eq('appointment',arrival).like('kind','queue-%'));
    assert.deepEqual(notices.map(n=>n.kind).sort(),['queue-done','queue-serving','queue-waiting']);
    const job=ok(await admin.from('notifications').select().eq('appointment',arrival).eq('kind','queue-done').single());
    const scoped={rpc:async()=>({data:[job]}),from:t=>admin.from(t)};
    let sent=0;
    const attempt=()=>deliver(scoped,'http://localhost:3000',async msg=>{
      assert.match(msg.subject,/Visit completed/);
      sent++;
    });
    await Promise.all([attempt(),attempt()]);
    await attempt();
    assert.equal(sent,1);
    const serving=ok(await admin.from('notifications').select().eq('appointment',arrival).eq('kind','queue-serving').single());
    scoped.rpc=async()=>({data:[serving]});
    await assert.rejects(deliver(scoped,'http://localhost:3000',async()=>{throw new Error('ambiguous');}),/ambiguous/);
    await attempt();
    assert.equal(sent,1);
    console.log('Concurrent delivery and ambiguous retry suppression passed');
    console.log('Private check-in, customer Realtime and unique queue events passed');
  } finally {
    await a.db.removeChannel(channel);
    a.db.realtime.disconnect();
  }
  for(const i of [12,14,16,18,20]) ok(await book(guest,i));
  assert.match((await book(guest,22)).error.message,/limit reached/);
  console.log('Database booking quota passed');
} finally {
  for(const id of users) {
    ok(await admin.from('businesses').delete().eq('owner_id',id));
    ok(await admin.auth.admin.deleteUser(id));
  }
}
