import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { accountPath, readProfile } from '@/lib/auth';

export async function GET(request:NextRequest) {
  const {searchParams:q,origin} = request.nextUrl;
  const db = await createClient();
  const token_hash = q.get('token_hash'), code = q.get('code');
  const recovery = q.get('type')==='recovery';
  const result = code ? await db.auth.exchangeCodeForSession(code) :
    token_hash ? await db.auth.verifyOtp({token_hash,type:recovery?'recovery':'email'}) : null;
  if (!result?.data.user || result.error) {
    return NextResponse.redirect(origin+(recovery ? '/recover?error=link' : '/login?error=Link%20invalid%20or%20expired'));
  }
  if (recovery) return NextResponse.redirect(origin+'/recover?reset=1');
  const profile = await readProfile(db, result.data.user.id);
  return NextResponse.redirect(origin+(profile?.customer_account === false ? '/onboarding' : accountPath(profile)));
}
