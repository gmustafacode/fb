import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getConfig } from './config';

const COOKIE = 'fbpub_session';
function sign(value: string) { const { encryptionKey } = getConfig(); return createHmac('sha256', encryptionKey).update(value).digest('hex'); }
export function newSessionId() { return randomBytes(32).toString('hex'); }
export function newState() { return randomBytes(24).toString('hex'); }
export function safeEqual(a: string, b: string) { const aa = Buffer.from(a); const bb = Buffer.from(b); return aa.length === bb.length && timingSafeEqual(aa, bb); }
export async function setSessionCookie(id: string) {
  const jar = await cookies();
  jar.set(COOKIE, `${id}.${sign(id)}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 14 });
}
export async function getSessionId() {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, signature] = raw.split('.');
  if (!id || !signature || !/^[a-f0-9]{64}$/.test(id) || !safeEqual(signature, sign(id))) return null;
  return id;
}
export async function setStateCookie(state: string) {
  (await cookies()).set('fbpub_oauth_state', state, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 600 });
}
export async function consumeStateCookie() {
  const jar = await cookies(); const value = jar.get('fbpub_oauth_state')?.value ?? null;
  jar.delete('fbpub_oauth_state'); return value;
}
