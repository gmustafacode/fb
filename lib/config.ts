export function getConfig() {
  const { META_APP_ID, META_APP_SECRET, META_REDIRECT_URI, META_GRAPH_API_VERSION, APP_ENCRYPTION_KEY } = process.env;
  const missing = [!META_APP_ID && 'META_APP_ID', !META_APP_SECRET && 'META_APP_SECRET', !META_REDIRECT_URI && 'META_REDIRECT_URI', !META_GRAPH_API_VERSION && 'META_GRAPH_API_VERSION', !APP_ENCRYPTION_KEY && 'APP_ENCRYPTION_KEY'].filter(Boolean);
  if (missing.length) throw new Error(`Server configuration is incomplete: ${missing.join(', ')}. Copy .env.example to .env.local and fill in the values.`);
  if (!/^[a-fA-F0-9]{64}$/.test(APP_ENCRYPTION_KEY!)) throw new Error('APP_ENCRYPTION_KEY must be exactly 64 hexadecimal characters (32 bytes).');
  return { appId: META_APP_ID!, appSecret: META_APP_SECRET!, redirectUri: META_REDIRECT_URI!, graphVersion: META_GRAPH_API_VERSION!, encryptionKey: Buffer.from(APP_ENCRYPTION_KEY!, 'hex') };
}
