import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const {API_URL,SERVICE_ROLE_KEY}=JSON.parse(readFileSync(0,'utf8'));
assert.equal(API_URL,'http://127.0.0.1:54321');
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,API_URL);
const db=createClient(API_URL,SERVICE_ROLE_KEY);
const site='http://localhost:3000';
const browser=await chromium.launch({channel:'msedge'});
const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
async function latestMail(personal){
  const inbox='http://127.0.0.1:54324/api/v1/';
  for(let i=0;i<30;i++) {
    const result=await (await fetch(inbox+'search?query=to:'+personal)).json();
    const found=result.messages.find(m=>m.To.some(t=>t.Address===personal));
    if(found) return (await fetch(inbox+'message/'+found.ID)).json();
    await new Promise(resolve=>setTimeout(resolve,300));
  }
  throw new Error('Missing recovery email');
}
async function recover(mobile, personal, intent) {
  const customer = intent === 'customer';
  const login = customer ? '/login?customer=1' : '/login';
  await mobile.goto(site+login);
  await mobile.getByText('Forgot password?').click();
  await mobile.waitForURL('**/recover');
  await mobile.getByLabel('Email').fill(personal);
  await click(mobile,'Send reset link');
  await mobile.getByText(/If your account exists/).waitFor();
  const reset=await latestMail(personal);
  const recovery=reset.HTML.match(/href="([^"]+)"/)?.[1].replaceAll('&amp;','&');
  assert.ok(recovery&&['http://127.0.0.1:54321','http://localhost:3000'].includes(new URL(recovery).origin));
  const response=await mobile.request.get(recovery);
  assert.equal(new URL(response.url()).pathname,'/recover');
  await mobile.goto(site+'/recover?reset=1');
  const replacement=crypto.randomUUID()+'A1!';
  await mobile.getByLabel('New password').fill(replacement);
  await click(mobile,'Set password');
  await mobile.waitForURL(site+login);
  await mobile.getByText(customer ? 'Personal bookings' : 'Business owners',{exact:true}).waitFor();
  // The entry form is only a hint. A valid login must follow the stored role.
  await mobile.goto(site+(customer ? '/login' : '/login?customer=1'));
  await mobile.getByLabel('Email').fill(personal);
  await mobile.getByLabel(/Password/).fill(replacement);
  await click(mobile,'Sign in');
  await mobile.waitForURL(site+(customer ? '/account' : '/onboarding'));
  console.log(intent,'password recovery, sign-out destination and opposite-form login passed');
  return replacement;
}

async function checkMissingProfile(page, id, email, password) {
  // Remove only the throwaway user's profile, not their authenticated session.
  const removed = await db.from('profiles').delete().eq('id',id).select('id').single();
  assert.ifError(removed.error);
  for (const path of ['/account','/dashboard','/onboarding']) {
    await page.goto(site+path);
    await page.waitForURL(site+'/session');
    await page.getByRole('alert').filter({hasText:'load your profile'}).waitFor();
    assert.equal(await page.locator('a[href^="/dashboard"]').count(),0);
  }
  await click(page,'Sign out');
  await page.waitForURL(site+'/login');
  await page.goto(site+'/account');
  await page.waitForURL(site+'/login?customer=1');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await click(page,'Sign in');
  await page.waitForURL(site+'/session');
  await page.getByRole('alert').filter({hasText:'load your profile'}).waitFor();
  assert.equal(await page.locator('a[href^="/dashboard"]').count(),0);
  console.log('Missing profile: no owner navigation, protected routes closed, sign-out and sign-in passed');
}

try {
  for (const intent of ['owner','customer']) {
    const page = await browser.newPage({viewport:{width:375,height:812}});
    const email = crypto.randomUUID()+'@example.com';
    const {data,error} = await db.auth.admin.createUser({
      email,password:crypto.randomUUID()+'Ab1!',email_confirm:true,user_metadata:{intent}
    });
    assert.ifError(error);
    try {
      await page.goto(site+'/recover?reset=1');
      await page.getByLabel('New password').fill(crypto.randomUUID()+'Ab1!');
      await click(page,'Set password');
      await page.getByRole('alert').filter({hasText:'invalid or expired'}).waitFor();
      const password = await recover(page,email,intent);
      if (intent === 'customer') await checkMissingProfile(page,data.user.id,email,password);
    } finally {
      await page.close();
      assert.ifError((await db.auth.admin.deleteUser(data.user.id)).error);
    }
  }
} finally {
  await browser.close();
}
