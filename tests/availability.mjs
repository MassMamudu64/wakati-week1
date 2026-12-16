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
const iso=d=>d.toISOString().slice(0,10);
const plus=n=>new Date(Date.now()+n*86400000);
try {
  const owner=await identity('owner'),other=await identity('owner'),customer=await identity('customer');
  const shop=crypto.randomUUID();
  const create=async (o,slug)=>ok(await o.db.from('businesses').insert({name:'Scheduling fixture',owner_id:o.id,slug}).select().single()).id;
  const shop_id=await create(owner,shop);
  const second=await create(other,crypto.randomUUID());
  const item=ok(await owner.db.from('services').insert({business_id:shop_id,name:'Visit',duration_minutes:30}).select().single()).id;
  const date=plus(3),day=iso(date),weekday=date.getUTCDay();
  const base={shop_id,zone:'UTC',horizon:30,gap:0,holidays:[],week:[{weekday,opens:'09:00',closes:'10:00'}]};
  const save=async (changes={})=>ok(await owner.db.rpc('save_availability',{...base,...changes}));
  const slots=async (d=day)=>ok(await guest.rpc('slots',{shop,item,day:d})).map(r=>new Date(r.slot).toISOString());
  const book=chosen=>guest.rpc('reserve',{shop,item,chosen,customer_name:'Test visitor',contact:crypto.randomUUID()+'@example.com'});
  await save();
  assert.equal((await slots()).length,3);
  assert.deepEqual(await slots(iso(plus(4))),[]);
  assert.deepEqual(await slots(iso(plus(-4))),[]);
  assert.ok((await book(iso(plus(-4))+'T09:00:00Z')).error);
  for(const db of [other.db,customer.db,guest]) {
    assert.equal((await db.rpc('save_availability',{...base,week:[]})).error?.code,'42501');
  }
  assert.deepEqual(ok(await other.db.from('businesses').update({window_days:0}).eq('id',shop_id).select()),[]);
  assert.deepEqual(ok(await owner.db.from('businesses').update({gap_minutes:42}).eq('id',second).select()),[]);
  assert.ok((await owner.db.rpc('save_availability',{...base,week:[{weekday,opens:'12:00',closes:'11:00'}]})).error);
  assert.equal((await slots()).length,3);
  console.log('Recurring hours, past/closed dates, isolation and transactional rollback passed');
  await save({horizon:1});
  assert.deepEqual(await slots(),[]);
  assert.ok((await book(day+'T09:00Z')).error);
  await save({holidays:[day]});
  assert.deepEqual(await slots(),[]);
  assert.ok((await book(day+'T09:00Z')).error);
  await save({week:[{weekday,opens:'10:00',closes:'10:25'}]});
  assert.deepEqual(await slots(),[]);
  await save({zone:'Asia/Kathmandu'});
  assert.equal((await slots())[0],day+'T03:15:00.000Z');
  console.log('Booking window, holidays, duration, edits and non-hour timezone passed');

  // Find both Chicago transitions inside the rolling booking year.
  const offset=d=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',timeZoneName:'shortOffset'})
    .formatToParts(d).find(p=>p.type==='timeZoneName').value;
  const seen=new Set();
  for(let i=1;i<=365;i++) {
    const d=plus(i);
    d.setUTCHours(6,0,0,0);
    const before=offset(d);
    d.setUTCHours(12);
    if(before===offset(d)) continue;
    const spring=before==='GMT-6';
    await save({zone:'America/Chicago',horizon:365,week:[{weekday:d.getUTCDay(),opens:'00:00',closes:'04:00'}]});
    const times=await slots(iso(d));
    assert.equal(times.length,spring?11:19);
    assert.equal(new Set(times).size,times.length);
    const hours=times.map(t=>new Date(t).toLocaleTimeString('en-GB',{timeZone:'America/Chicago',hour:'2-digit'}));
    if(spring) assert.ok(!hours.includes('02'));
    else assert.equal(hours.filter(h=>h==='01').length,8);
    seen.add(spring);
  }
  assert.equal(seen.size,2);
  console.log('Spring gap and repeated fall hour passed');

  await save({gap:15});
  const open=await slots();
  const race=await Promise.all([book(open[0]),book(open[2])]);
  assert.equal(race.filter(r=>!r.error).length,1);
  assert.deepEqual(await slots(),[]);
  ok(await owner.db.rpc('change_booking',{ticket:race.find(r=>r.data).data,destination:null}));
  await save();
  const same=await Promise.all([book(open[0]),book(open[0])]);
  assert.equal(same.filter(r=>!r.error).length,1);
  assert.deepEqual(await slots(),[open[2]]);
  ok(await book(open[2]));
  assert.deepEqual(await slots(),[]);
  assert.ok((await book(open[1])).error);
  assert.equal(ok(await owner.db.from('appointments').select().eq('cancelled',false)).length,2);
  console.log('Concurrent gap and same-slot reservations, existing bookings and fully booked day passed');
} finally {
  for(const id of users) {
    ok(await admin.from('businesses').delete().eq('owner_id',id));
    ok(await admin.auth.admin.deleteUser(id));
  }
}
