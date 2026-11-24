import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { createBusiness } from '@/app/actions';
export default async function Onboarding({searchParams}:{searchParams:Promise<{error?:string}>}) {
 const {supabase,user}=await requireUser();
 const existing=await supabase.from('businesses').select('id').eq('owner_id',user.id).limit(1).maybeSingle();
 if(existing.data) redirect('/dashboard');
 const {error}=await searchParams;
 return <main className="container"><section className="card narrow"><div className="eyebrow">Step 1 of 1</div><h1>Set up your business</h1>{error&&<p className="warning">{error}</p>}<form className="form" action={createBusiness}><label className="field">Business name<input name="name" placeholder="Example Salon" minLength={2} maxLength={100} required/></label><label className="field">Public URL slug<input name="slug" placeholder="example-salon" pattern="[a-z0-9]+(-[a-z0-9]+)*" required/></label><label className="field">Timezone<input name="timezone" defaultValue="America/Chicago" required placeholder="America/Chicago"/></label><button>Create business</button></form><p className="muted">Public booking pages are introduced in Week 2.</p></section></main>;
}
