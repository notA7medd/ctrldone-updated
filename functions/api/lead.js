// Receives a project request from the contact form.
// Configure at least one in the Pages project, otherwise this returns 503 and the form offers WhatsApp:
//   LEADS            KV namespace binding: every request is stored
//   RESEND_API_KEY   + LEADS_FROM (a sender on a verified domain): every request is emailed to LEADS_TO
//
// The project's _headers file (CSP, HSTS, etc.) covers static pages only — Cloudflare Pages
// doesn't apply it to Functions responses, so this route sets its own small, relevant set.
const API_HEADERS = {
  'Content-Type': 'application/json', 'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
};
const reply = (status, ok, extra) => new Response(JSON.stringify({ ok }), {
  status, headers: extra ? { ...API_HEADERS, ...extra } : API_HEADERS,
});

// Best-effort cap so one visitor can't flood the inbox or run up the email bill.
// This is a backstop: the IP-based Cloudflare rate limit in the dashboard is the stronger,
// exact guard (this one shares fate with KV's eventual consistency, so a determined, distributed
// sender can still get some requests past it). Skips cleanly if LEADS isn't bound yet.
const RATE_LIMIT = { max: 5, windowMs: 10 * 60 * 1000 };
async function rateLimited(env, ip) {
  if (!env.LEADS || !ip) return false;
  const key = `rl:${ip}`;
  const now = Date.now();
  let hits = [];
  try { hits = (JSON.parse(await env.LEADS.get(key) || '[]')).filter(t => now - t < RATE_LIMIT.windowMs); } catch {}
  if (hits.length >= RATE_LIMIT.max) return true;
  hits.push(now);
  await env.LEADS.put(key, JSON.stringify(hits), { expirationTtl: Math.ceil(RATE_LIMIT.windowMs / 1000) + 60 });
  return false;
}

export async function onRequestPost({ request, env }) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply(403, false);
  if (await rateLimited(env, request.headers.get('CF-Connecting-IP')))
    return reply(429, false, { 'Retry-After': '600' });
  let data;
  try {
    const raw = await request.text();
    if (raw.length > 12000) return reply(413, false);
    data = JSON.parse(raw);
  } catch { return reply(400, false); }
  const read = (key, max) => String(data?.[key] ?? '').trim().slice(0, max);
  if (read('website', 200)) return reply(200, true); // hidden field: only bots fill it
  const name = read('name', 90), email = read('email', 180), phone = read('phone', 30), brief = read('brief', 4000);
  const goodEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const goodPhone = (phone.match(/\p{Nd}/gu) || []).length >= 8;
  if (!name || !brief || (!goodEmail && !goodPhone)) return reply(422, false);

  const jobs = [];
  if (env.LEADS) jobs.push(env.LEADS.put(
    `lead:${new Date().toISOString()}:${crypto.randomUUID()}`,
    JSON.stringify({ name, email, phone, brief }),
  ));
  if (env.RESEND_API_KEY && env.LEADS_FROM) jobs.push(fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.LEADS_FROM, to: env.LEADS_TO || 'support@ctrldone.net',
      subject: `Project request from ${name.replace(/\s+/g, ' ')}`, text: brief,
      ...(goodEmail && { reply_to: email }),
    }),
  }).then(r => { if (!r.ok) throw new Error('email ' + r.status); }));

  if (!jobs.length) return reply(503, false);
  const results = await Promise.allSettled(jobs);
  results.filter(r => r.status === 'rejected').forEach(r => console.error(String(r.reason)));
  return results.some(r => r.status === 'fulfilled') ? reply(200, true) : reply(502, false);
}
