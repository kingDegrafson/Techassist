import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return json({ error: 'Not signed in' }, 401);
  const { data: me } = await sb.from('profiles').select('org_id, role').eq('user_id', user.id).single();
  if (me?.role !== 'admin') return json({ error: 'Only administrators can change the plan.' }, 403);
  const { return_url } = await req.json();
  const body = new URLSearchParams({ mode: 'subscription', 'line_items[0][price]': Deno.env.get('STRIPE_PRICE_BUSINESS')!,
    'line_items[0][quantity]': '1', success_url: return_url, cancel_url: return_url, client_reference_id: me.org_id });
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST',
    headers: { Authorization: 'Bearer ' + Deno.env.get('STRIPE_SECRET_KEY'), 'Content-Type': 'application/x-www-form-urlencoded' }, body });
  const j = await r.json();
  return r.ok ? json({ url: j.url }) : json({ error: 'Billing is unavailable right now.' }, 502);
});
