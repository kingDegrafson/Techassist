import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return json({ error: 'Not signed in' }, 401);
  const { data: org } = await sb.from('organizations').select('plan').single();
  if (org?.plan === 'free') return json({ error: 'The AI assistant is part of the Business plan.' }, 402);
  const { message } = await req.json();
  if (!message || message.length > 2000) return json({ error: 'Invalid message' }, 400);
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 500,
      system: 'You are TechAssist, an IT support assistant for office employees. Give at most 5 short, safe troubleshooting steps. Never ask for passwords. If the issue is security-related, involves data loss, or is unresolved after the steps, tell the person to report a ticket.',
      messages: [{ role: 'user', content: message }] }),
  });
  if (!r.ok) return json({ error: 'Assistant unavailable' }, 502);
  const j = await r.json();
  return json({ reply: j.content?.[0]?.text ?? '' });
});
