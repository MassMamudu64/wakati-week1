import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {readFileSync} from 'node:fs';
import {deliver} from '../scripts/mail.mjs';

const {API_URL,SERVICE_ROLE_KEY} = JSON.parse(readFileSync(0,'utf8'));
assert.equal(API_URL,'http://127.0.0.1:54321');
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,API_URL);
const db = createClient(API_URL,SERVICE_ROLE_KEY);
const site = 'http://localhost:3000';
const slug = crypto.randomUUID();
const email = slug+'@example.com',password = crypto.randomUUID()+'Ab1!';
const browser = await chromium.launch({channel:'msedge'});
const owner = await browser.newContext();
const customer = await browser.newContext({viewport:{width:375,height:812}});
const page = await owner.newPage(), mobile = await customer.newPage();
for(const p of [page,mobile]) p.setDefaultTimeout(15000);
const click = (p,name) => p.getByRole('button',{name,exact:true}).click();
async function audit(p) {
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
  const results = await new AxeBuilder({page:p}).analyze();
  assert.deepEqual(results.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id),[]);
}
let id;
try {
  await page.goto(site+'/register');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/Password/).fill(password);
  await click(page,'Create account');
  await page.waitForURL('**/register?*');
  const users = await db.auth.admin.listUsers({perPage:1000});
  assert.ifError(users.error);
  id = users.data.users.find(user=>user.email===email)?.id;
  assert.ok(id,'Local registration failed');
  const inbox = 'http://127.0.0.1:54324/api/v1/';
  let mail;
  for(let i=0;i<20 && !mail;i++) {
    const result = await (await fetch(inbox+'search?query=to:'+email)).json();
    mail = result.messages.find(m=>m.To.some(to=>to.Address===email));
    if(!mail) await new Promise(resolve=>setTimeout(resolve,250));
  }
  assert.ok(mail,'Missing local confirmation email');
  const message = await (await fetch(inbox+'message/'+mail.ID)).json();
  const href = message.HTML.match(/href="(http:\/\/localhost:3000\/auth\/confirm[^"]+)"/)?.[1];
  assert.ok(href,'Missing local confirmation link');
  const verified = await page.request.get(href.replaceAll('&amp;','&'),{maxRedirects:0});
  assert.equal(new URL(verified.headers().location,site).pathname,'/onboarding');
  console.log('Registration and local email confirmation passed');
  await page.goto(site+'/onboarding');
  await page.getByLabel('Business name').fill('Browser Studio');
  await page.getByLabel('Public URL slug').fill(slug);
  await page.getByLabel('Timezone').fill('UTC');
  await click(page,'Create business');
  await page.waitForURL('**/dashboard');
  await click(page,'Sign out');
  await page.waitForURL('**/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await click(page,'Sign in');
  await page.waitForURL('**/dashboard');
  await page.goto(site+'/dashboard/services');
  await page.getByLabel('Service name').fill('Consultation');
  await page.getByLabel('Duration (minutes)').fill('30');
  await page.locator('section form button').first().click();
  await page.getByText('Status: Active').waitFor();
  await page.goto(site+'/dashboard/appointments');
  const day = new Date(Date.now()+86400000);
  await page.locator('select[name=weekday]').selectOption(String(day.getUTCDay()));
  await click(page,'Save hours');
  await page.getByText(/09:00:00/).waitFor();
  await audit(page);
  console.log('Owner onboarding, service and hours passed');
  await mobile.goto(site+'/book/'+slug);
  await mobile.getByLabel('Date',{exact:true}).fill(day.toISOString().slice(0,10));
  await click(mobile,'Find times');
  await mobile.getByLabel('Name',{exact:true}).fill('Local Customer');
  await mobile.getByLabel('Email').fill(email);
  await audit(mobile);
  await click(mobile,'Confirm appointment');
  await mobile.getByText('Appointment confirmed').waitFor();
  await audit(mobile);
  const receipt = mobile.url().split('/').pop();
  const job = await db.from('notifications').select().eq('appointment',receipt).single();
  assert.ifError(job.error);
  // Scope delivery to this fixture. Never consume another local job.
  const fixture = {from:table=>db.from(table),rpc:async()=>({data:[job.data]})};
  await deliver(fixture,site,async message=>{
    assert.equal(message.to,email);
    assert.ok(message.text.includes(receipt));
    const sent = await fetch('http://127.0.0.1:54324/api/v1/send',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({From:{Email:'local@example.com'},To:[{Email:email}],Subject:message.subject,Text:message.text})
    });
    assert.equal(sent.ok,true);
  });
  console.log('Mobile booking, axe and Mailpit acceptance passed');
  await click(mobile,'Check in');
  await mobile.getByRole('alert').waitFor();
  // Move just this synthetic appointment into its arrival window.
  const moved = await db.from('appointments').update({starts:new Date(Date.now()-60000),
    ends:new Date(Date.now()+1740000)}).eq('id',receipt);
  assert.ifError(moved.error);
  await click(mobile,'Check in');
  await mobile.getByText(/Position 1/).waitFor();
  await mobile.reload();
  await mobile.getByText(/Position 1/).waitFor();
  await page.goto(site+'/dashboard/queue');
  await customer.setOffline(true);
  await click(page,'Call next');
  await page.getByRole('button',{name:'Complete'}).waitFor();
  await customer.setOffline(false);
  await mobile.getByText('Ticket: serving').waitFor({timeout:25000});
  await click(page,'Complete');
  await page.getByText('No customers waiting.').waitFor();
  await mobile.reload();
  await mobile.getByText('Ticket: done').waitFor();
  console.log('Arrival window, refresh, reconnect and completion passed');
} finally {
  await browser.close();
  if(id) {
    assert.ifError((await db.from('businesses').delete().eq('owner_id',id)).error);
    assert.ifError((await db.auth.admin.deleteUser(id)).error);
  }
}

