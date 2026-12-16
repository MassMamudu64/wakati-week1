import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request:NextRequest) {
  const {searchParams:q,origin} = request.nextUrl;
  const db = await createClient();
  const token_hash = q.get('token_hash'), code = q.get('code');
  const recovery = q.get('type')==='recovery';
  const result = code ? await db.auth.exchangeCodeForSession(code) :
    token_hash ? await db.auth.verifyOtp({token_hash,type:recovery?'recovery':'email'}) : null;
  if (!result?.data.user || result.error) return NextResponse.redirect(origin+'/login?error=Link%20invalid%20or%20expired');
  const profile = await db.from('profiles').select('customer_account').single();
  return NextResponse.redirect(origin+(recovery?'/recover?reset=1':profile.data?.customer_account?'/account':'/onboarding'));
}
