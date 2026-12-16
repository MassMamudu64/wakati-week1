'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireBusiness, requireUser } from '@/lib/auth';
import { businessSchema, serviceSchema } from '@/lib/validation';

function errorUrl(path: string, message: string) { return `${path}?error=${encodeURIComponent(message)}`; }

export async function signUp(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 12) redirect(errorUrl('/register', 'Use a valid email and a password of at least 12 characters.'));
  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${origin}/auth/confirm` } });
  if (error) redirect(errorUrl('/register', 'Registration failed. Check your details and try again.'));
  redirect('/register?notice=Check%20your%20email%20to%20confirm%20registration.');
}
export async function signIn(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(errorUrl('/login', 'Invalid email or password.'));
  redirect('/dashboard');
}
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
export async function createBusiness(formData: FormData) {
  const { supabase, user } = await requireUser();
  const parsed = businessSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(errorUrl('/onboarding', 'Check business name, slug, and timezone.'));
  const existing = await supabase.from('businesses').select('id').eq('owner_id', user.id).limit(1).maybeSingle();
  if (existing.data) redirect('/dashboard');
  const { error } = await supabase.from('businesses').insert({ ...parsed.data, owner_id: user.id });
  if (error) redirect(errorUrl('/onboarding', error.code === '23505' ? 'Business URL already in use.' : 'Unable to create business.'));
  redirect('/dashboard');
}
export async function createService(formData: FormData) {
  const { supabase, business } = await requireBusiness();
  const parsed = serviceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(errorUrl('/dashboard/services', 'Check service fields and duration.'));
  const { error } = await supabase.from('services').insert({ business_id: business.id, ...parsed.data });
  if (error) redirect(errorUrl('/dashboard/services', 'Unable to create service.'));
  revalidatePath('/dashboard/services');
  redirect('/dashboard/services?notice=Service%20created');
}
export async function updateService(formData: FormData) {
  const { supabase, business } = await requireBusiness();
  const id = String(formData.get('id') ?? '');
  const parsed = serviceSchema.safeParse(Object.fromEntries(formData));
  if (!/^[0-9a-f-]{36}$/.test(id) || !parsed.success) redirect(errorUrl('/dashboard/services', 'Invalid service data.'));
  const { error } = await supabase.from('services').update(parsed.data).eq('id', id).eq('business_id', business.id).select('id').single();
  if (error) redirect(errorUrl('/dashboard/services', 'Unable to update service.'));
  revalidatePath('/dashboard/services');
  redirect('/dashboard/services?notice=Service%20updated');
}
export async function toggleService(formData: FormData) {
  const { supabase, business } = await requireBusiness();
  const id = String(formData.get('id') ?? '');
  const active = String(formData.get('active')) === 'true';
  if (!/^[0-9a-f-]{36}$/.test(id)) redirect(errorUrl('/dashboard/services', 'Invalid service.'));
  const { error } = await supabase.from('services').update({ active: !active }).eq('id', id).eq('business_id', business.id).select('id').single();
  if (error) redirect(errorUrl('/dashboard/services', 'Unable to change service status.'));
  revalidatePath('/dashboard/services');
}

