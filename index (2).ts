import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const enc = new TextEncoder();
async function valid(body: string, header: string, secret: string) {
  const p = Object.fromEntries(header.split(',').map((s) => s.split('=')));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(`${p.t}.${body}`));
  const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return hex === p.v1 && Math.abs(Date.now() / 1000 - Number(p.t)) < 300;
}
Deno.serve(async (req) => {
  const body = await req.text();
  if (!(await valid(body, req.headers.get('stripe-signature') ?? '', Deno.env.get('STRIPE_WEBHOOK_SECRET')!)))
    return new Response('Bad signature', { status: 400 });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const ev = JSON.parse(body), o = ev.data.object;
  if (ev.type === 'checkout.session.completed')
    await db.from('organizations').update({ plan: 'business', stripe_customer_id: o.customer, stripe_subscription_id: o.subscription }).eq('id', o.client_reference_id);
  if (ev.type === 'customer.subscription.deleted')
    await db.from('organizations').update({ plan: 'free' }).eq('stripe_subscription_id', o.id);
  return new Response('ok');
});
