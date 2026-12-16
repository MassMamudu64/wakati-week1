import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
export async function requireUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/login');
  const profile = await supabase.from('profiles').select('customer_account').eq('id',user.id).single();
  if (profile.error) throw new Error('Profile unavailable');
  if (profile.data.customer_account) redirect('/account');
  return { supabase, user };
}
export async function requireBusiness() {
  const { supabase, user } = await requireUser();
  const { data: business, error } = await supabase.from('businesses')
    .select('id, name, slug, timezone, created_at')
    .eq('owner_id', user.id).order('created_at', { ascending: true }).limit(1).maybeSingle();
  if (error) {
    console.error('Business lookup failed', error.code);
    throw new Error('Could not load your business');
  }
  if (!business) redirect('/onboarding');
  return { supabase, user, business };
}
