import { NextRequest, NextResponse } from 'next/server';
import { exchangeCode, getPages, verifyUserToken } from '@/lib/meta';
import { saveConnection } from '@/lib/store';
import { consumeStateCookie, getSessionId, newSessionId, safeEqual, setSessionCookie } from '@/lib/session';
export const runtime = 'nodejs';
function home(request: NextRequest, key: string, value: string) { const url = new URL('/', request.url); url.searchParams.set(key, value); return NextResponse.redirect(url); }
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const state = params.get('state'); const savedState = await consumeStateCookie();
  if (!state || !savedState || !safeEqual(state, savedState)) return home(request, 'error', 'OAuth state validation failed. Please try connecting again.');
  if (params.has('error')) return home(request, 'error', params.get('error_description') || 'Facebook authorization was cancelled or denied.');
  const code = params.get('code'); if (!code) return home(request, 'error', 'Meta did not return an authorization code.');
  try {
    const token = await exchangeCode(code); await verifyUserToken(token.access_token);
    const pages = await getPages(token.access_token);
    if (!pages.length) return home(request, 'error', 'No eligible Facebook Pages were returned. Ensure your account has a Page role with CREATE_CONTENT or MANAGE and approve the requested permissions.');
    const sessionId = await getSessionId() ?? newSessionId();
    await saveConnection(sessionId, { connectedAt: new Date().toISOString(), pages });
    const response = home(request, 'connected', '1'); await setSessionCookie(sessionId); return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Facebook connection failed.';
    return home(request, 'error', message);
  }
}
