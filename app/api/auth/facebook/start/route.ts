import { NextResponse } from 'next/server';
import { getAuthorizationUrl } from '@/lib/meta';
import { newState, setStateCookie } from '@/lib/session';
export const runtime = 'nodejs';
export async function GET() {
  try { const state = newState(); await setStateCookie(state); return NextResponse.redirect(getAuthorizationUrl(state)); }
  catch (error) { const message = error instanceof Error ? error.message : 'Unable to start Facebook authorization.'; return NextResponse.redirect(new URL(`/?error=${encodeURIComponent(message)}`, process.env.META_REDIRECT_URI || 'http://localhost:3000')); }
}
