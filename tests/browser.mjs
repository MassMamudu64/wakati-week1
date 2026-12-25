import {checkPublicPages,checkTargets} from './layout.mjs';
import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {readFileSync} from 'node:fs';
import {deliver} from '../scripts/mail.mjs';
import {checkEarlyHoliday} from './holiday.mjs';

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
for(const p of [page,mobile]) p.setDefaultTimeout(30000);
const click = (p,name) => p.getByRole('button',{name,exact:true}).click();
async function audit(p) {
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
  const results = await new AxeBuilder({page:p}).analyze();
  assert.deepEqual(results.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>v.id),[]);
}
async function capture(view,name) {
  if(!process.env.WAKATI_SHOTS) return;
  await view.locator('main h1').first().waitFor();
  const original=view.viewportSize();
  for(const width of [375,768,1024,1440]) {
    await view.setViewportSize({width,height:900});
    assert.ok(await view.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow '+width);
    await view.evaluate(()=>document.fonts.ready);
    await checkTargets(view,name,width);
    // Fixture addresses, receipt IDs and private URL slugs must stay out of review artifacts.
    const mask = [view.locator('input[type=email]:not(:placeholder-shown):valid,.review p:last-of-type,.contact')];
    await view.screenshot({fullPage:true,mask,maskColor:'lightgray',path:process.env.WAKATI_SHOTS+'/'+name+'-'+width+'.png',animations:'disabled'});
  }
  await view.setViewportSize(original);
}
// Hold only background server reads in a second tab. The first receipt remains live.
async function checkStaleTicket(context, url) {
  const stale = await context.newPage();
  await stale.clock.install();
  let resume;
  const held = new Promise(resolve => { resume=resolve; });
  try {
    await stale.route('**/*', async route => {
      if (route.request().headers().rsc) await held;
      await route.continue();
    });
    await stale.goto(url);
    await stale.getByText(/Last updated/).waitFor();
    await stale.getByRole('button',{name:'Refresh status'}).click();
    await stale.clock.fastForward(36000);
    await stale.getByText(/Updates delayed/).waitFor({timeout:5000});
    resume();
    await stale.getByText(/Updates delayed/).waitFor({state:'hidden',timeout:5000});
    console.log('Stale warning and successful read recovery passed');
  } finally {
    resume();
    await stale.close();
  }
}
async function verifyOwnerChanges(page,db,shop,day) {
  const menu = await db.rpc('catalog',{shop}).single();
  assert.ifError(menu.error);
  const item = menu.data.service;
  const available = await db.rpc('slots',{shop,item,day});
  assert.ifError(available.error);
  const chosen = available.data.at(-1).slot;
  const extra = await db.rpc('reserve',{shop,item,chosen,customer_name:'Move Fixture',contact:crypto.randomUUID()+'@example.com'});
  assert.ifError(extra.error);
  const row = page.getByRole('row').filter({hasText:'Move Fixture'});
  await page.reload();
  await row.getByText('Reschedule').click();
  await row.getByLabel('New date').fill(day);
  await row.getByRole('button',{name:'Find times'}).click();
  const select = row.getByLabel(/New time/);
  await select.waitFor();
  assert.match(await select.innerText(),/GMT-[56]/);
  const expected = await select.inputValue();
  assert.notEqual(Date.parse(expected),Date.parse(chosen));
  await row.getByRole('button',{name:'Confirm new time'}).click();
  await page.getByText('Appointment updated.').waitFor();
  const read = async () => {
    const result = await db.from('appointments').select('starts,cancelled').eq('id',extra.data).single();
    assert.ifError(result.error);
    return result.data;
  };
  assert.equal(Date.parse((await read()).starts),Date.parse(expected));
  await row.getByText('Cancel appointment').click();
  assert.equal((await read()).cancelled,false);
  await row.getByRole('button',{name:'Confirm cancellation'}).click();
  await row.waitFor({state:'detached'}).catch(async error => {
    console.log('Row still visible. Stored cancellation flag', (await read()).cancelled);
    throw error;
  });
  await page.getByText('Appointment cancelled.').waitFor();
  assert.equal((await read()).cancelled,true);
  console.log('Owner reschedule instant and explicit cancellation passed');
}
let id,customerId;
try {
  await checkPublicPages(browser,site);
  await page.goto(site+'/register');
  await capture(page,'register');
  await audit(page);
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
  assert.ok(message.HTML.includes('finish setting up your account'),'Local verification template was not loaded');
  const verified = await page.request.get(href.replaceAll('&amp;','&'),{maxRedirects:0});
  assert.equal(new URL(verified.headers().location,site).pathname,'/onboarding');
  console.log('Registration and local email confirmation passed');
  await page.goto(site+'/onboarding');
  await capture(page,'onboarding');
  await audit(page);
  await page.getByLabel('Business name').fill('Browser Studio');
  await page.getByLabel('Public URL slug').fill(slug);
  await page.getByLabel('Timezone').fill('America/Chicago');
  await click(page,'Create business');
  await page.waitForURL('**/dashboard');
  await click(page,'Sign out');
  await page.waitForURL('**/login');
  await capture(page,'login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await click(page,'Sign in');
  await page.waitForURL('**/dashboard');
  await page.getByText('Today’s bookings').waitFor();
  await capture(page,'overview');
  assert.equal(await page.locator('a[href="/book/'+slug+'"]').count(),0,'Unpublished shop offered a booking link');
  await audit(page);
  const dashboard = page.getByRole('main');
  await dashboard.getByRole('link',{name:'Services',exact:true}).click();
  await page.waitForURL(site+'/dashboard/services');
  await page.getByLabel('Service name').fill('Consultation');
  await page.getByLabel('Duration (minutes)').fill('30');
  await click(page,'Add service');
  await page.getByText('Service created',{exact:true}).waitFor();
  await page.getByText('Status: Active').waitFor();
  const service = page.getByRole('article');
  await service.getByLabel('Description').fill('Appointment only');
  await click(page,'Save changes');
  await page.getByRole('status').filter({hasText:'Service updated'}).waitFor();
  assert.equal(await service.getByLabel('Description').inputValue(),'Appointment only');
  await capture(page,'services');
  await dashboard.getByRole('link',{name:'Availability',exact:true}).click();
  await page.waitForURL(site+'/dashboard/availability').catch(async error=>{
    console.log('Hours navigation',new URL(page.url()).pathname,await page.locator('h1,[role=alert]').allTextContents());
    throw error;
  });
  const day = new Date(Date.now()+86400000);
  const weekday=day.toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'});
  await page.getByRole('checkbox',{name:weekday}).check();
  const holiday=new Date(day.getTime()+7*86400000).toISOString().slice(0,10);
  await page.getByLabel('Closed date',{exact:true}).fill(holiday);
  await click(page,'Add closed date');
  await page.getByLabel(/Days ahead/).fill('21');
  await click(page,'Save availability');
  await page.getByText('Availability saved.').waitFor();
  assert.equal(await page.getByLabel(/Days ahead/).inputValue(),'21');
  await page.getByLabel('Preview date').fill(day.toISOString().slice(0,10));
  await click(page,'Preview times');
  await page.getByText('31 available times').waitFor();
  await capture(page,'availability');
  await audit(page);
  console.log('Owner onboarding, service and hours passed');
  const calendar = await db.rpc('booking_calendar',{shop:slug}).single();
  assert.ifError(calendar.error);
  assert.deepEqual(calendar.data.closures,[holiday]);
  await checkEarlyHoliday(mobile,site+'/book/'+slug,holiday);
  console.log('Holiday selected before hydration passed');
  await mobile.goto(site+'/');
  await capture(mobile,'discover');
  const menu = mobile.getByRole('button',{name:'Menu'});
  await menu.focus();
  await mobile.keyboard.press('Enter');
  assert.ok(await mobile.getByRole('navigation').getByText('Business sign in').isVisible());
  assert.ok(await mobile.getByRole('link',{name:'Customer sign in'}).isVisible());
  await mobile.keyboard.press('Escape');
  assert.equal(await menu.getAttribute('aria-expanded'),'false');
  assert.ok(await menu.evaluate(el => el === document.activeElement));
  await audit(mobile);
  await mobile.goto(site+'/book/'+slug);
  const picker=mobile.getByLabel('Date',{exact:true});
  const max=new Date((await picker.getAttribute('min'))+'T00:00:00Z');
  max.setUTCDate(max.getUTCDate()+21);
  assert.equal(await picker.getAttribute('max'),max.toISOString().slice(0,10));
  await picker.fill(holiday);
  await mobile.getByText(/business is closed on this date/).waitFor();
  assert.ok(await mobile.getByRole('button',{name:'Find times'}).isDisabled());
  await picker.fill(new Date(day.getTime()+86400000).toISOString().slice(0,10));
  await mobile.getByText(/Closed on /).waitFor();
  await picker.fill(day.toISOString().slice(0,10));
  await capture(mobile,'booking');
  await click(mobile,'Find times');
  await mobile.getByLabel('Name',{exact:true}).fill('Local Customer');
  await mobile.getByLabel('Email').fill(email);
  await audit(mobile);
  await capture(mobile,'times');
  const selection = mobile.getByRole('complementary',{name:'Booking summary'});
  assert.match(await selection.innerText(),/9:00\s*AM GMT-[56]/);
  await mobile.locator('input[name=slot]').nth(1).check();
  assert.match(await selection.innerText(),/9:15\s*AM GMT-[56]/);
  await mobile.locator('input[name=slot]').first().check();
  const review=mobile.getByRole('button',{name:'Review booking'});
  await review.focus();
  await mobile.keyboard.press('Enter');
  const heading=mobile.getByRole('heading',{name:/Review your visit/});
  await heading.waitFor();
  assert.ok(await heading.evaluate(el=>el===document.activeElement));
  await capture(mobile,'review');
  const early = await db.from('appointments').select('id').eq('email',email);
  assert.ifError(early.error);
  assert.equal(early.data.length,0,'Review must not reserve');
  assert.match(await mobile.locator('.progress [aria-current]').innerText(),/Your details/);
  const summary=mobile.locator('.review');
  const text=await summary.innerText();
  for(const detail of ['Browser Studio','Consultation','30 min','America/Chicago',
    day.toLocaleDateString('en-US',{dateStyle:'full',timeZone:'UTC'})]) assert.ok(text.includes(detail));
  assert.match(text,/9:00\s*AM GMT-[56]/);
  for(const width of [320,768,1280,375]) {
    await mobile.setViewportSize({width,height:812});
    await audit(mobile);
  }
  await mobile.keyboard.press('Tab');
  await mobile.keyboard.press('Enter');
  await review.waitFor();
  assert.ok(await mobile.locator('input[name=slot]:checked').evaluate(el=>el===document.activeElement));
  assert.equal(await mobile.getByLabel('Email').inputValue(),email);
  await click(mobile,'Review booking');
  await click(mobile,'Confirm appointment');
  await mobile.getByRole('heading',{name:'Appointment confirmed',exact:true}).waitFor().catch(async e=>{
    console.log('Confirmation failed',await mobile.locator('h1,[role=alert]').allTextContents());
    throw e;
  });
  await audit(mobile);
  await capture(mobile,'confirmed');
  const receipt = mobile.url().split('/').pop();
  await page.goto(site+'/dashboard');
  await page.getByText(/Local Customer · Consultation/).waitFor();
  await page.getByRole('heading',{name:/^\d+ start times$/}).waitFor();
  await page.locator('a[href="/book/'+slug+'"]').waitFor();
  await audit(page);
  console.log('Publication state, next customer and service-specific openings passed');
  await page.goto(site+'/dashboard/appointments');
  const receiptRow = page.getByRole('row').filter({has:page.locator('input[name=ticket][value="'+receipt+'"]')});
  await receiptRow.getByRole('cell',{name:/^Local Customer/}).waitFor();
  assert.ok(!(await receiptRow.innerText()).includes(receipt),'Private ID visible in appointment table');
  assert.match(await receiptRow.innerText(),/9:00\s*AM GMT-[56]/);
  await capture(page,'appointments');
  await audit(page);
  console.log('Owner preview and dashboard confirmation passed');
  const job = await db.from('notifications').select().eq('appointment',receipt).single();
  assert.ifError(job.error);
  // Scope delivery to this fixture. Never consume another local job.
  const fixture = {from:table=>db.from(table),rpc:async()=>({data:[job.data]})};
  await deliver(fixture,site,async message=>{
    assert.equal(message.to,email);
    assert.ok(message.text.includes(receipt));
    for (const part of [message.text,message.html]) {
      assert.ok(part.includes('America/Chicago') && part.includes('Browser Studio') && part.includes('Consultation'));
      assert.ok(part.includes(site+'/confirmation/'+receipt));
    }
    const sent = await fetch('http://127.0.0.1:54324/api/v1/send',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({From:{Email:'local@example.com'},To:[{Email:email}],Subject:message.subject,Text:message.text,HTML:message.html})
    });
    assert.equal(sent.ok,true);
  });
  console.log('Mobile booking, axe and Mailpit acceptance passed');
  for (let repeat=0;repeat<2;repeat++) {
    await verifyOwnerChanges(page,db,slug,day.toISOString().slice(0,10));
  }
  await click(mobile,'Check in');
  await mobile.getByRole('main').getByRole('alert').filter({hasText:'Check-in unavailable'}).waitFor();
  const rejectedArrival = await db.from('queue').select('number').eq('appointment',receipt);
  assert.ifError(rejectedArrival.error);
  assert.equal(rejectedArrival.data.length,0);
  await page.goto(site+'/dashboard/queue');
  await page.getByText('No customers waiting.').waitFor();
  // Move just this synthetic appointment into its arrival window.
  const moved = await db.from('appointments').update({starts:new Date(Date.now()-60000),
    ends:new Date(Date.now()+1740000)}).eq('id',receipt);
  assert.ifError(moved.error);
  await click(mobile,'Check in');
  await mobile.getByText(/Position 1/).waitFor();
  await mobile.getByText('First in line').waitFor();
  await capture(mobile,'waiting');
  await capture(page,'queue');
  await mobile.reload();
  await mobile.getByText(/Position 1/).waitFor();
  // A healthy subscription should show this arrival before the 15-second fallback.
  await page.getByRole('button',{name:'Call next'}).waitFor({timeout:10000});
  await mobile.getByText(/Last updated/).waitFor();
  await mobile.getByText('Estimated wait',{exact:true}).waitFor();
  await mobile.getByText('About 0 min',{exact:true}).waitFor();
  assert.match(await mobile.getByRole('region',{name:'Visit progress'}).ariaSnapshot(),/Position 1/);
  await checkStaleTicket(customer,mobile.url());
  await customer.setOffline(true);
  await mobile.getByText(/Offline\. Status/).waitFor();
  await click(page,'Call next');
  await page.getByRole('button',{name:'Complete'}).waitFor({timeout:10000});
  await customer.setOffline(false);
  await mobile.getByRole('heading',{name:'Now serving',exact:true}).waitFor({timeout:25000});
  await click(page,'Complete');
  await page.getByText('No customers waiting.').waitFor();
  await mobile.reload();
  await mobile.getByRole('heading',{name:'Completed',exact:true}).waitFor();
  console.log('Arrival window, refresh, reconnect and completion passed');
  const personal=crypto.randomUUID()+'@example.com';
  await mobile.goto(site+'/register?customer=1');
  await capture(mobile,'personal');
  await audit(mobile);
  await mobile.getByLabel('Email').fill(personal);
  await mobile.getByLabel(/Password/).fill(password);
  await click(mobile,'Create account');
  await mobile.getByRole('heading',{name:'Check your email',exact:true}).waitFor();
  customerId=(await db.auth.admin.listUsers({perPage:1000})).data.users.find(u=>u.email===personal)?.id;
  assert.ok(customerId);
  async function latestMail(exclude) {
    for(let i=0;i<30;i++) {
      const result=await (await fetch(inbox+'search?query=to:'+personal)).json();
      const found=result.messages.find(m=>m.ID!==exclude&&m.To.some(t=>t.Address===personal));
      if(found) return (await fetch(inbox+'message/'+found.ID)).json();
      await new Promise(resolve=>setTimeout(resolve,300));
    }
    throw new Error('Missing customer email');
  }
  const confirm=await latestMail();
  const verification=confirm.HTML.match(/href="(http:\/\/localhost:3000\/auth\/confirm[^"]+)"/)?.[1];
  assert.ok(verification);
  await mobile.request.get(verification.replaceAll('&amp;','&'));
  await mobile.goto(site+'/dashboard');
  await mobile.waitForURL('**/account');
  await mobile.getByText(/No upcoming appointments/).waitFor();
  await mobile.locator('summary').click();
  await mobile.getByLabel('Display name').fill('Sample Customer');
  await click(mobile,'Save profile');
  await mobile.getByText('Profile saved.').waitFor();
  await mobile.locator('summary').click();
  await click(mobile,'Sign out');
  await mobile.waitForURL('**/login?customer=1');
  await mobile.getByLabel('Email').fill(personal);
  await mobile.getByLabel(/Password/).fill(password);
  await click(mobile,'Sign in');
  await mobile.waitForURL('**/account');
  console.log('Customer verification, owner redirect, profile, logout and login passed');
  await mobile.getByRole('link',{name:'Discover'}).click();
  await mobile.getByRole('searchbox').fill(slug);
  await click(mobile,'Search');
  await mobile.getByText(/No businesses found/).waitFor();
  await mobile.getByRole('searchbox').fill('Browser Studio');
  await click(mobile,'Search');
  const card=mobile.locator('a.shop[href="/book/'+slug+'"]');
  await card.waitFor();
  await audit(mobile);
  await card.click();
  const dateText=day.toISOString().slice(0,10);
  async function bookVisit(){
    await mobile.getByRole('radio',{name:/Consultation/}).check();
    await mobile.getByLabel('Date',{exact:true}).fill(dateText);
    await click(mobile,'Find times');
    await mobile.getByLabel('Name',{exact:true}).waitFor();
    assert.equal(await mobile.getByLabel('Name',{exact:true}).inputValue(),'Sample Customer');
    assert.equal(await mobile.getByLabel('Email').inputValue(),personal);
    await click(mobile,'Review booking');
    await click(mobile,'Confirm appointment');
    await mobile.getByRole('heading',{name:'Appointment confirmed',exact:true}).waitFor();
  }
  await bookVisit();
  await mobile.getByRole('link',{name:'My visits'}).first().click();
  await mobile.locator('a.visit').first().waitFor();
  await audit(mobile);
  await capture(mobile,'account');
  await mobile.locator('a.visit').first().click();
  await mobile.getByText('Reschedule appointment').click();
  await mobile.getByLabel('New date').fill(dateText);
  await click(mobile,'Show times');
  await click(mobile,'Confirm new time');
  await mobile.getByText('Appointment updated.').waitFor().catch(async error => {
    console.log('Reschedule state',await mobile.locator('h1,[role=alert]').allTextContents());
    throw error;
  });
  await mobile.getByText('Cancel appointment',{exact:true}).click();
  await click(mobile,'Confirm cancellation');
  await mobile.getByRole('heading',{name:'Cancelled'}).waitFor();
  await mobile.getByText('Book another visit').click();
  await bookVisit();
  const mine=mobile.url().split('/').pop();
  assert.ifError((await db.from('appointments').update({starts:new Date(Date.now()+1770000),
    ends:new Date(Date.now()+3570000)}).eq('id',mine)).error);
  await owner.setOffline(true);
  await click(mobile,'Check in');
  await mobile.getByText(/Position 1/).waitFor();
  assert.equal(await page.getByRole('button',{name:'Call next'}).count(),0);
  await owner.setOffline(false);
  await page.getByRole('button',{name:'Call next'}).waitFor({timeout:10000});
  await click(page,'Call next');
  await mobile.getByRole('heading',{name:'Now serving',exact:true}).waitFor();
  await click(page,'Complete');
  await mobile.getByRole('heading',{name:'Completed',exact:true}).waitFor();
  await mobile.goto(site+'/account');
  await mobile.locator('main').getByText('Completed').waitFor();
  await mobile.getByText('Cancelled').waitFor();
  console.log('Mobile discovery, authenticated booking, management, live visit and history passed');
  await mobile.locator('summary').click();
  await click(mobile,'Sign out');
  await mobile.waitForURL('**/login?customer=1');
  await page.goto(site+'/dashboard/services');
  await page.getByText('Deactivate service',{exact:true}).click();
  const listing=()=>db.rpc('catalog',{shop:slug});
  const before=await listing();
  assert.ifError(before.error);
  assert.equal(before.data.length,1);
  await click(page,'Confirm deactivation');
  await page.getByText('Status: Inactive').waitFor();
  const after=await listing();
  assert.ifError(after.error);
  assert.equal(after.data.length,0);
  console.log('Service remains listed until explicit deactivation passed');
} finally {
  await browser.close();
  if(id) {
    assert.ifError((await db.from('businesses').delete().eq('owner_id',id)).error);
    assert.ifError((await db.auth.admin.deleteUser(id)).error);
  }
  if(customerId) assert.ifError((await db.auth.admin.deleteUser(customerId)).error);
}
