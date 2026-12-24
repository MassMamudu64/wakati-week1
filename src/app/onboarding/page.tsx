import {redirect} from 'next/navigation';
import {requireUser} from '@/lib/auth';
import {createBusiness} from '@/app/actions';
import Submit from '../submit';
import '../access.css';

export default async function Onboarding({searchParams}: {searchParams: Promise<{error?: string}>}) {
  const {supabase,user} = await requireUser();
  const existing = await supabase.from('businesses').select('id').eq('owner_id',user.id).limit(1).maybeSingle();
  if (existing.error) throw new Error('Could not check your business');
  if (existing.data) redirect('/dashboard');
  const {error} = await searchParams;
  return <main id="main" tabIndex={-1} className="container access">
    <section className="card">
      <div className="eyebrow">1 · Business details</div>
      <h1>Set up your business</h1>
      <p>Your business appears in search after you activate a service and save weekly hours.</p>
      {error && <p role="alert">{error}</p>}
      <form className="form" action={createBusiness}>
        <label>Business name<input name="name" autoComplete="organization" minLength={2} maxLength={100} required/></label>
        <label>Public URL slug<input name="slug" placeholder="example-salon" autoCapitalize="none" spellCheck={false}
          minLength={3} maxLength={48} pattern="[a-z0-9]+(-[a-z0-9]+)*" aria-describedby="slugHint" required/></label>
        <small id="slugHint">The last part of your booking link, like /book/example-salon. Use 3–48 lowercase letters, numbers and single hyphens.</small>
        <label>Timezone<input name="timezone" defaultValue="America/Chicago" required list="zones" aria-describedby="zoneHint"/></label>
        <datalist id="zones">{['UTC',...Intl.supportedValuesOf('timeZone')].map(zone=><option value={zone} key={zone}/>)}</datalist>
        <small id="zoneHint">For Minnesota, use America/Chicago. Your schedule follows local daylight saving changes.</small>
        <Submit busy="Creating business…">Create business</Submit>
      </form>
    </section>
    <aside className="accessNote">
      <h2>Next steps</h2>
      <ol start={2}>
        <li>Add a service and its duration.</li>
        <li>Set weekly hours and closed dates.</li>
        <li>Preview available times before sharing your booking link.</li>
      </ol>
    </aside>
  </main>;
}
