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
} finally {
  for (const id of ids) {
    ok(await admin.from('businesses').delete().eq('owner_id',id));
    ok(await admin.auth.admin.deleteUser(id));
  }
}
