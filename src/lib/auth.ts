import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
export async function requireUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/login');
  return { supabase, user };
}
export async function requireBusiness() {
  const { supabase, user } = await requireUser();
  const { data: business, error } = await supabase.from('businesses')
    .select('id, name, slug, timezone, created_at')
    .eq('owner_id', user.id).order('created_at', { ascending: true }).limit(1).maybeSingle();
    if (error) {
  console.error(
    "WAKATI_SUPABASE_ERROR:",
    JSON.stringify({
      code: error.code ?? null,
      message: error.message ?? null,
      details: error.details ?? null,
      hint: error.hint ?? null,
    })
  );

  throw new Error(
    `Business lookup failed [${error.code ?? "UNKNOWN"}]: ${error.message}`
  );
}
  // if (error) throw new Error('Could not load your business');
  if (!business) redirect('/onboarding');
  return { supabase, user, business };
}
