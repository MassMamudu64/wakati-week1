import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {readFileSync} from 'node:fs';

const {API_URL, ANON_KEY, SERVICE_ROLE_KEY} = JSON.parse(readFileSync(0,'utf8'));
assert.match(API_URL, /^http:\/\/(127\.0\.0\.1|localhost):\d+$/);
const client = (key=ANON_KEY) => createClient(API_URL,key,{auth:{persistSession:false,autoRefreshToken:false}});
const admin = client(SERVICE_ROLE_KEY);
const anon = client();
const ids = [];
function ok({data,error}) {
  assert.ifError(error);
  return data;
}
async function tenant() {
  const db = client();
  const slug = crypto.randomUUID();
  const credentials = {email:slug+'@example.com',password:crypto.randomUUID()+'A1!'};
  const id = ok(await admin.auth.admin.createUser({...credentials,email_confirm:true})).user.id;
  ids.push(id);
  ok(await db.auth.signInWithPassword(credentials));
  assert.equal(ok(await db.auth.getUser()).user.id,id);
  const business = ok(await db.from('businesses').insert({owner_id:id,name:'Test',slug}).select().single());
  const service = ok(await db.from('services').insert({business_id:business.id,name:'Test',duration_minutes:30}).select().single());
  return {db,id,business,service};
}
try {
  const a = await tenant(), b = await tenant();
  assert.notEqual(a.id,b.id);
  for (const [self,other] of [[a,b],[b,a]]) {
    const {db,business,service,id} = self;
    for (const [table,column,value] of [['profiles','id',id],['businesses','id',business.id],
      ['business_memberships','business_id',business.id],['services','id',service.id]]) {
      assert.deepEqual(ok(await db.from(table).select(column)),[{[column]:value}]);
      const result = await anon.from(table).select();
      if (result.error) assert.equal(result.error.code,'42501');
      else assert.deepEqual(result.data,[]);
    }
    const services = () => db.from('services');
    assert.deepEqual(ok(await services().update({name:'Denied'}).eq('id',other.service.id).select()),[]);
    assert.deepEqual(ok(await db.from('businesses').update({name:'Denied'}).eq('id',other.business.id).select()),[]);
    assert.equal((await services().insert({business_id:other.business.id,name:'Denied',duration_minutes:30})).error?.code,'42501');
    assert.equal((await services().update({business_id:other.business.id}).eq('id',service.id)).error?.code,'42501');
    assert.equal(ok(await services().update({active:false}).eq('id',service.id).select().single()).name,'Test');
  }
  console.log('Tenant isolation passed');
  const day = new Date(Date.now()+172800000);
  const hours = {business_id:a.business.id,weekday:day.getUTCDay(),opens:'09:00',closes:'12:00'};
  const shop = a.business.slug, item = a.service.id;
  ok(await a.db.from('services').update({active:true}).eq('id',item));
  assert.deepEqual(ok(await anon.rpc('catalog',{shop})),[]);
  assert.equal((await b.db.from('hours').insert(hours)).error?.code,'42501');
  ok(await a.db.from('hours').insert(hours));
  assert.equal(ok(await anon.rpc('catalog',{shop}))[0].service,item);
  const query = {shop,item,day:day.toISOString().slice(0,10)};
  const slots = ok(await anon.rpc('slots',query));
  assert.equal(slots.length,11);
  const book = chosen => anon.rpc('reserve',{shop,item,chosen,customer_name:'Local Test',contact:'test@example.com'});
  const race = await Promise.all([book(slots[0].slot),book(slots[1].slot)]);
  assert.equal(race.filter(r=>r.data).length,1);
  assert.ok(['23P01','P0002'].includes(race.find(r=>r.error).error.code));
  const ticket = race.find(r=>r.data).data;
  assert.deepEqual(ok(await b.db.from('appointments').select()),[]);
  assert.equal(ok(await a.db.from('appointments').select().single()).id,ticket);
  const change = (db,destination) => db.rpc('change_booking',{ticket,destination});
  assert.equal((await change(b.db,null)).error?.code,'P0001');
  assert.ok((await change(anon,null)).error);
  ok(await change(a.db,slots[5].slot));
  assert.equal(ok(await a.db.from('appointments').select().single()).starts,slots[5].slot);
  ok(await change(a.db,null));
  assert.equal(ok(await anon.rpc('slots',query)).length,11);
  console.log('Booking tests passed');
  // Seed a currently valid arrival window without depending on wall-clock slots.
  const arrival = async offset => ok(await admin.from('appointments').insert({
    business_id:a.business.id,service_id:item,customer:'Fixture',email:'test@example.com',
    starts:new Date(Date.now()+offset*60000),ends:new Date(Date.now()+(offset+10)*60000)
  }).select('id').single()).id;
  const first = await arrival(-2), second = await arrival(10);
  const check = receipt => anon.rpc('check_in',{receipt});
  const status = async receipt => ok(await anon.rpc('wait_status',{receipt}).single());
  const advance = (db,ticket,target) => db.rpc('advance_queue',{ticket,target});
  await a.db.realtime.setAuth(ok(await a.db.auth.getSession()).session.access_token);
  await b.db.realtime.setAuth(ok(await b.db.auth.getSession()).session.access_token);
  // A successful channel join alone does not guarantee that INSERTs are streaming.
  const streamOptions = {config:{postgres_changes_options:{wait:true}}};
  const foreign = [];
  const outsider = b.db.channel("foreign",streamOptions).on("postgres_changes",{
    event:"INSERT",schema:"public",table:"queue"
  },event=>foreign.push(event.new.number));
  const events = [];
  const channel = a.db.channel('queue-test',streamOptions).on('postgres_changes',{
    event:'INSERT',schema:'public',table:'queue',filter:'business_id=eq.'+a.business.id
  },event=>events.push(event.new.appointment));

  try {
    const connect = subscription => new Promise((resolve,reject)=>{
      const timer = setTimeout(()=>reject(new Error('Realtime readiness timeout')),20000);
      subscription.subscribe(state=>{
        clearTimeout(timer);
        if(state==='SUBSCRIBED') resolve();
        else reject(new Error('Queue subscription failed: '+state));
      });
    });
    await Promise.all([connect(channel),connect(outsider)]);
    (await Promise.all([check(first),check(first)])).forEach(ok);
    ok(await check(second));
    for(let i=0;i<50 && events.length<2;i++) await new Promise(resolve=>setTimeout(resolve,100));

  } finally {
    await b.db.removeChannel(outsider);
    b.db.realtime.disconnect();
    await a.db.removeChannel(channel);
    a.db.realtime.disconnect();
  }
  const rows = ok(await a.db.from('queue').select().order('number'));
  assert.equal(rows.length,2);
  const [one,two] = rows.map(r=>r.number);
  assert.deepEqual(ok(await b.db.from('queue').select()),[]);
  assert.equal((await status(second)).place,2);
  assert.equal((await status(second)).estimate,10);
  assert.ok((await advance(b.db,one,'serving')).error);
  assert.ok((await advance(anon,one,'serving')).error);
  assert.ok((await advance(a.db,two,'serving')).error);
  assert.ok((await change(a.db,second,null)).error);
  const starts = await Promise.all([advance(a.db,one,'serving'),advance(a.db,one,'serving')]);
  assert.equal(starts.filter(r=>!r.error).length,1);
  ok(await advance(a.db,one,'done'));
  assert.equal((await status(second)).estimate,0);
  ok(await advance(a.db,two,'cancelled'));
  assert.equal((await status(second)).status,'cancelled');
  console.log('Queue transitions passed');
  assert.deepEqual(foreign,[]);
  assert.deepEqual(events,[first,second]);
  console.log('Realtime passed');
} finally {
  for (const id of ids) {
    ok(await admin.from('businesses').delete().eq('owner_id',id));
    ok(await admin.auth.admin.deleteUser(id));
  }
}




