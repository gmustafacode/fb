import { getConfig } from './config';

export class MetaError extends Error { constructor(message: string, public code?: number, public subcode?: number) { super(message); this.name = 'MetaError'; } }
type MetaErrorBody = { error?: { message?: string; type?: string; code?: number; error_subcode?: number; fbtrace_id?: string } };
async function graph<T>(path: string, params: Record<string, string>, method: 'GET' | 'POST' = 'GET'): Promise<T> {
  const { graphVersion } = getConfig();
  const url = new URL(`https://graph.facebook.com/${graphVersion}/${path.replace(/^\//, '')}`);
  const init: RequestInit = { method, cache: 'no-store', signal: AbortSignal.timeout(20000) };
  if (method === 'GET') Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  else { init.headers = { 'Content-Type': 'application/x-www-form-urlencoded' }; init.body = new URLSearchParams(params).toString(); }
  let response: Response;
  try { response = await fetch(url, init); } catch { throw new MetaError('Could not reach Meta Graph API. Check your network and try again.'); }
  const body = await response.json() as T & MetaErrorBody;
  if (!response.ok || body.error) {
    const err = (body as MetaErrorBody).error;
    throw new MetaError(err?.message || `Meta Graph API returned HTTP ${response.status}.`, err?.code, err?.error_subcode);
  }
  return body;
}
export function getAuthorizationUrl(state: string) {
  const { appId, redirectUri } = getConfig();
  const url = new URL('https://www.facebook.com/dialog/oauth');
  url.search = new URLSearchParams({ client_id: appId, redirect_uri: redirectUri, state, response_type: 'code', scope: 'pages_show_list,pages_read_engagement,pages_manage_posts' }).toString();
  return url.toString();
}
export async function exchangeCode(code: string) {
  const { appId, appSecret, redirectUri } = getConfig();
  return graph<{ access_token: string; token_type: string; expires_in?: number }>('oauth/access_token', { client_id: appId, client_secret: appSecret, redirect_uri: redirectUri, code });
}
export async function getPages(userToken: string) {
  const result = await graph<{ data?: Array<{ id: string; name: string; access_token?: string; tasks?: string[] }>; paging?: { next?: string } }>('me/accounts', { fields: 'id,name,access_token,tasks', limit: '100', access_token: userToken });
  return (result.data ?? []).filter(p => p.id && p.name && p.access_token && (p.tasks ?? []).some(task => ['CREATE_CONTENT', 'MANAGE'].includes(task))).map(p => ({ id: p.id, name: p.name, accessToken: p.access_token!, tasks: p.tasks ?? [] }));
}
export async function verifyUserToken(userToken: string) {
  const { appId, appSecret } = getConfig();
  const appToken = `${appId}|${appSecret}`;
  const result = await graph<{ data?: { is_valid?: boolean; scopes?: string[] } }>('debug_token', { input_token: userToken, access_token: appToken });
  const data = result.data;
  if (!data?.is_valid) throw new MetaError('Meta returned an invalid or expired user access token.', 190);
  const scopes = new Set(data.scopes ?? []);
  const missing = ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts'].filter(scope => !scopes.has(scope));
  if (missing.length) throw new MetaError(`The following permissions were not granted: ${missing.join(', ')}. Reconnect and approve all requested permissions.`, 200);
}
export async function publishText(pageId: string, message: string, pageToken: string) {
  return graph<{ id?: string }>(`${encodeURIComponent(pageId)}/feed`, { message, access_token: pageToken }, 'POST');
}
