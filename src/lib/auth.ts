import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

type SessionClient = Awaited<ReturnType<typeof createClient>>;
const profileSchema = z.object({
  customer_account: z.boolean(),
  display_name: z.string().nullable(),
});

// Only a stored, explicit false identifies an owner. Unknown is never an owner.
export async function readProfile(db: SessionClient, userId: string) {
  const { data, error } = await db.from('profiles')
    .select('customer_account,display_name').eq('id', userId).single();
  const result = profileSchema.safeParse(data);
  if (error || !result.success) return null;
  return result.data;
}

export function accountPath(profile: z.infer<typeof profileSchema> | null) {
  if (!profile) return '/session';
  return profile.customer_account ? '/account' : '/dashboard';
}

export async function endSession(db: SessionClient) {
  const { error } = await db.auth.signOut();
  if (error) return false;
  const current = await db.auth.getSession();
  return !current.error && current.data.session === null;
}

export async function requireUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect('/login');
  const profile = await readProfile(supabase, user.id);
  if (!profile || profile.customer_account) redirect(accountPath(profile));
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
