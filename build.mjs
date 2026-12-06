// Builds the deployable site into ./public and injects public config from environment variables.
// Only the files the browser needs are copied: sql/, supabase/, agent/ and README never get published.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const item of ['index.html', 'css', 'js', 'assets']) {
  if (!existsSync(join(root, item))) throw new Error(`Missing required path: ${item}`);
  cpSync(join(root, item), join(out, item), { recursive: true });
}

const url = (process.env.SUPABASE_URL || '').trim().replace(/\/$/, '');
const anon = (process.env.SUPABASE_ANON_KEY || '').trim();
const aiFunction = (process.env.AI_FUNCTION || 'ai-assistant').trim();

if (url && !/^https:\/\/[\w.-]+\.supabase\.co$/.test(url)) {
  throw new Error('SUPABASE_URL must look like https://your-project.supabase.co');
}
if (anon.split('.').length === 3) {
  try {
    const payload = JSON.parse(Buffer.from(anon.split('.')[1], 'base64url').toString());
    if (payload.role === 'service_role') {
      throw new Error('SUPABASE_ANON_KEY is a service_role key. Use the public anon key; never expose the service_role key.');
    }
  } catch (e) {
    if (e.message.startsWith('SUPABASE_ANON_KEY')) throw e;
  }
}

if (!url || !anon) {
  console.warn('\n[build] SUPABASE_URL / SUPABASE_ANON_KEY are not set. The public website will work,');
  console.warn('[build] but sign-in and the workspace stay disabled until you add them in Vercel and redeploy.\n');
}

const config = `/* Generated at build time. Public values only. */
window.TA_CONFIG = Object.freeze(${JSON.stringify(
  { SUPABASE_URL: url, SUPABASE_ANON_KEY: anon, AI_FUNCTION: aiFunction, MAX_UPLOAD_BYTES: 5 * 1024 * 1024 },
  null,
  2,
)});
`;
writeFileSync(join(out, 'js', 'config.js'), config);
console.log(`[build] Done. Output: public/ (backend ${url ? 'configured' : 'NOT configured'})`);
