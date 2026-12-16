import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const {API_URL,SERVICE_ROLE_KEY}=JSON.parse(readFileSync(0,'utf8'));
assert.equal(API_URL,'http://127.0.0.1:54321');
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,API_URL);
const db=createClient(API_URL,SERVICE_ROLE_KEY);
const site='http://localhost:3000';
const personal=crypto.randomUUID()+'@example.com';
const browser=await chromium.launch({channel:'msedge'});
const mobile=await browser.newPage();
const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
const {data,error}=await db.auth.admin.createUser({email:personal,password:crypto.randomUUID()+'Ab1!',email_confirm:true,user_metadata:{intent:'customer'}});
assert.ifError(error);
async function latestMail(){
  const inbox='http://127.0.0.1:54324/api/v1/';
  for(let i=0;i<30;i++) {
    const result=await (await fetch(inbox+'search?query=to:'+personal)).json();
    const found=result.messages.find(m=>m.To.some(t=>t.Address===personal));
    if(found) return (await fetch(inbox+'message/'+found.ID)).json();
    await new Promise(resolve=>setTimeout(resolve,300));
  }
  throw new Error('Missing recovery email');
}
try {
  await mobile.goto(site+'/login?customer=1');
  mobile.on('response',r=>{if(r.request().method()==='POST')console.log('Form response',r.status());});
  await mobile.getByText('Forgot password?').click();
  await mobile.waitForURL('**/recover');
  await mobile.getByLabel('Email').fill(personal);
  await click(mobile,'Send reset link');
  await mobile.getByText(/If your account exists/).waitFor();
  const reset=await latestMail();
  const recovery=reset.HTML.match(/href="([^"]+)"/)?.[1].replaceAll('&amp;','&');
  assert.ok(recovery&&['http://127.0.0.1:54321','http://localhost:3000'].includes(new URL(recovery).origin));
  const response=await mobile.request.get(recovery);
  assert.equal(new URL(response.url()).pathname,'/recover');
  await mobile.goto(site+'/recover?reset=1');
  const replacement=crypto.randomUUID()+'A1!';
  await mobile.getByLabel('New password').fill(replacement);
  await click(mobile,'Set password');
  await mobile.waitForURL('**/login?customer=1');
  await mobile.getByLabel('Email').fill(personal);
  await mobile.getByLabel(/Password/).fill(replacement);
  await click(mobile,'Sign in');
  await mobile.waitForURL('**/account');
  console.log('Password recovery and new password login passed');

} finally {
  await browser.close();
  assert.ifError((await db.auth.admin.deleteUser(data.user.id)).error);
}
