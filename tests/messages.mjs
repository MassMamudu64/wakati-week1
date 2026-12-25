import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {appointmentMessage, welcomeMessage} from '../scripts/message.mjs';

const origin = 'https://example.test';
const job = {kind:'confirmed',appointment:crypto.randomUUID(),starts:'2026-11-01T06:30:00Z'};
const fixture = {businesses:{name:'North & South <Studio>',timezone:'America/Chicago'},
  services:{name:'Cut "A" <script>alert(0)</script>'}};
for(const kind of ['confirmed','rescheduled','cancelled','reminder','queue-waiting','queue-next','queue-serving','queue-done','queue-cancelled']) {
  const {subject,html,text} = appointmentMessage({...job,kind},fixture,origin);
  assert.ok(subject.startsWith('Wakati') && !subject.includes(fixture.businesses.name));
  assert.ok(html.includes('North &amp; South &lt;Studio&gt;'));
  assert.ok(!html.includes('<script>'));
  assert.ok(text.includes(fixture.services.name));
  for (const body of [html,text]) {
    assert.ok(body.includes('America/Chicago') && body.includes('GMT-5'));
    assert.ok(body.includes(origin+'/confirmation/'+job.appointment));
    assert.ok(body.includes('November 1, 2026'));
  }
}
assert.match(appointmentMessage({...job,starts:'2026-11-01T07:30:00Z'},fixture,origin).text,/GMT-6/);
assert.throws(()=>appointmentMessage(job,fixture,'http://example.test'));
assert.throws(()=>appointmentMessage({...job,appointment:'../../other'},fixture,origin));
const welcome = welcomeMessage();
assert.match(welcome.text,/token_hash={{ .TokenHash }}&type=email/);
const source = readFileSync(new URL('../supabase/templates/confirmation.html',import.meta.url),'utf8');
assert.equal(source.replaceAll('\r','').trim(),welcome.html);
const message = appointmentMessage(job,{businesses:{...fixture.businesses,name:'Browser Studio'},
  services:{name:'Consultation'}},origin);
const browser = await chromium.launch({channel:'msedge'});
try {
  const page = await browser.newPage();
  await page.route('**/*', route=>route.abort());
  for(const [name,html] of [['confirmation-email',message.html],['welcome-email',welcome.html]]) {
    await page.setContent(html);
    for(const width of [375,768,1024,1440]) {
      await page.setViewportSize({width,height:600});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      const link = page.getByRole('link');
      assert.ok((await link.boundingBox()).height>=44);
      if(process.env.WAKATI_SHOTS) await page.screenshot({path:process.env.WAKATI_SHOTS+'/'+name+'-'+width+'.png'});
    }
  }
} finally {await browser.close();}
console.log('Message escaping, receipt targets, DST offsets, local Auth template and responsive layouts passed');
