import Link from 'next/link';
import { requireBusiness } from '@/lib/auth';
export default async function Dashboard() {
 const {supabase,business}=await requireBusiness();
 const {count,error}=await supabase.from('services').select('*',{count:'exact',head:true}).eq('business_id',business.id);
 return <><div className="eyebrow">Business admin / Week 1</div><h1>{business.name}</h1><p>Business URL: <strong>{business.slug}</strong> · Timezone: {business.timezone}</p><div className="grid"><section className="card"><div className="eyebrow">Configured services</div><h2>{error?'—':count??0}</h2><Link href="/dashboard/services">Manage services →</Link></section><section className="card"><div className="eyebrow">Appointment bookings</div><h2>Coming Week 2</h2><p>Customer bookings and availability are next.</p></section><section className="card"><div className="eyebrow">Live queue</div><h2>Coming Week 3</h2><p>Walk-ins, tickets, and queue tracking.</p></section></div></>;
}
