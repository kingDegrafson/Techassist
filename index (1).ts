// One endpoint for outside systems. ?kind=ticket (email, WhatsApp, Slack) or ?kind=device (agent).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
Deno.serve(async (req) => {
  const url = new URL(req.url), kind = url.searchParams.get('kind');
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: org } = await db.from('organizations').select('id, plan').eq('intake_token', url.searchParams.get('token') ?? '').maybeSingle();
  if (!org) return new Response('Unauthorized', { status: 401 });
  const ct = req.headers.get('content-type') ?? '';
  const b: Record<string, unknown> = ct.includes('json') ? await req.json() : Object.fromEntries(await req.formData());
  if (kind === 'device') {
    if (org.plan === 'free') return new Response('Device management needs the Business plan', { status: 402 });
    const { error } = await db.from('devices').upsert({ org_id: org.id, name: String(b.hostname ?? '').slice(0, 80), os: b.os, disk_free_gb: b.disk_free_gb,
      antivirus_ok: b.antivirus_ok, antivirus_ends: b.antivirus_ends ?? null, warranty_ends: b.warranty_ends ?? null, last_seen: new Date().toISOString() }, { onConflict: 'org_id,name' });
    return new Response(error ? 'Failed' : 'ok', { status: error ? 400 : 200 });
  }
  const from = String(b.from_email ?? b.from ?? b.From ?? '');
  const email = from.replace(/.*<(.+)>.*/, '$1').toLowerCase();
  const text = String(b.body ?? b.Body ?? b.text ?? '').slice(0, 5000);
  const channel = url.searchParams.get('channel') ?? 'email';
  let { data: who } = await db.from('profiles').select('user_id').eq('org_id', org.id).eq('email', email).maybeSingle();
  if (!who) ({ data: who } = await db.from('profiles').select('user_id').eq('org_id', org.id).eq('role', 'admin').limit(1).maybeSingle());
  if (!who) return new Response('No requester', { status: 400 });
  const { error } = await db.from('tickets').insert({ org_id: org.id, requester_id: who.user_id, channel, category: 'General',
    title: String(b.subject ?? text).slice(0, 120).padEnd(5, '.'), description: `[via ${channel}: ${from}] ${text}`.padEnd(15, '.') });
  return new Response(error ? 'Failed' : 'ok', { status: error ? 400 : 200 });
});
