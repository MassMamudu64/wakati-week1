import {readFileSync,writeFileSync} from 'node:fs';

// Email clients need literal inline colors. Resolve the app's palette once per worker.
const source = readFileSync(new URL('../src/app/tokens.css',import.meta.url),'utf8');
function color(name) {
  const value = source.match(new RegExp('--wakati-'+name+':\\s*(#[a-f0-9]{6});','i'))?.[1];
  if (!value) throw new Error('Missing Wakati mail color '+name);
  return value;
}
const ink = color('deep-teal');
const mist = color('mist');
const mint = color('mint');
const action = color('signature-teal');

const events = new Map([
  ['confirmed','Your booking is confirmed.'],
  ['rescheduled','Your appointment has moved.'],
  ['cancelled','Your appointment was cancelled.'],
  ['queue-waiting','You’re checked in.'],
  ['queue-serving','Your turn. Please see the team.'],
  ['queue-done','Visit completed'],
  ['queue-cancelled','Your queue ticket was cancelled.'],
  // Preview copy only. There are no reminder or next-in-line triggers.
  ['reminder','Your appointment is coming up.'],
  ['queue-next','You’re first in line. Stay nearby.'],
]);

const entities = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const escape = text => text.replace(/[&<>"']/g, char=>entities[char]);
const singleLine = text => text.replace(/[\r\n]+/g,' ').trim();

function letter({title, lines, url, label, note}) {
  const text = [title,...lines,'',label+'  '+url,'',note].join('\n');
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title></head>
<body style="margin:0;background:${mist};color:${ink};font:16px/24px Inter,Arial,sans-serif">
  <main style="max-width:560px;margin:0 auto;background:white;overflow-wrap:anywhere">
    <div style="padding:24px;background:${ink};color:${mint};font-size:24px;font-weight:bold">Wakati</div>
    <div style="padding:24px">
      <h1 style="font:700 28px/36px Manrope,Arial,sans-serif;margin:0 0 16px">${escape(title)}</h1>
      <p style="background:${mist};padding:16px;border-radius:8px">${lines.map(escape).join('<br>')}</p>
      <a style="display:inline-block;padding:12px 16px;background:${action};color:white;border-radius:8px;font-weight:bold" href="${escape(url)}">${escape(label)}</a>
      <p style="font-size:14px;line-height:20px">${escape(note)}</p>
    </div>
  </main>
</body>
</html>`;
  return {subject:'Wakati · '+title,text,html};
}

export function appointmentMessage(job, booking, origin) {
  const base = new URL(origin);
  const local = base.protocol==='http:' && ['localhost','127.0.0.1'].includes(base.hostname);
  if ((!local && base.protocol!=='https:') || base.username || base.password ||
      base.pathname!=='/' || base.search || base.hash ||
      !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(job.appointment)) {
    throw new Error('Invalid appointment link');
  }
  const title = events.get(job.kind);
  if (!title) throw new Error('Unknown notification');
  const timeZone = booking.businesses.timezone;
  const start = new Date(job.starts).toLocaleString('en-US',{
    timeZone,weekday:'long',month:'long',day:'numeric',year:'numeric',
    hour:'numeric',minute:'2-digit',timeZoneName:'shortOffset'
  });
  return letter({
    title, lines:[singleLine(booking.businesses.name), singleLine(booking.services.name), start, timeZone],
    url:base.origin+'/confirmation/'+job.appointment,
    label:'View appointment',
    note:'Keep this link private. For an account booking, sign in with the account you used to book.'
  });
}

export function welcomeMessage() {
  return letter({
    title:'Welcome to Wakati.',
    lines:['Confirm your email address to finish setting up your account.'],
    url:'{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email',
    label:'Confirm my Wakati account',
    note:'If you didn’t create this account, you can ignore this email.'
  });
}

// Generate only the repository's local Auth template. No delivery or provider calls.
if (import.meta.main) {
  writeFileSync(new URL('../supabase/templates/confirmation.html', import.meta.url),welcomeMessage().html+'\n');
}
