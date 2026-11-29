import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { getConfig } from './config';

export type StoredPage = { id: string; name: string; accessToken: string; tasks: string[] };
export type Connection = { connectedAt: string; pages: StoredPage[] };
type Store = Record<string, Connection>;
const file = path.join(process.cwd(), '.data', 'connections.enc');
function encrypt(data: string) {
  const iv = randomBytes(12); const cipher = createCipheriv('aes-256-gcm', getConfig().encryptionKey, iv);
  const ciphertext = Buffer.concat([cipher.update(data, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64');
}
function decrypt(value: string) {
  const raw = Buffer.from(value, 'base64'); if (raw.length < 29) throw new Error('Encrypted connection store is invalid.');
  const decipher = createDecipheriv('aes-256-gcm', getConfig().encryptionKey, raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
}
async function read(): Promise<Store> {
  try { return JSON.parse(decrypt(await fs.readFile(file, 'utf8'))) as Store; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {}; throw error; }
}
async function write(data: Store) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(temp, encrypt(JSON.stringify(data)), { mode: 0o600 });
  await fs.rename(temp, file);
}
export async function saveConnection(sessionId: string, connection: Connection) { const data = await read(); data[sessionId] = connection; await write(data); }
export async function getConnection(sessionId: string) { return (await read())[sessionId] ?? null; }
