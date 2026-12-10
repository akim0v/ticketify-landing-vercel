// Vercel Serverless Function: POST /api/lead
// Same contract as the Nuxt landing (code/landing/server/api/lead.post.ts):
// validates the demo request, drops honeypot submissions, rate-limits per IP
// and sends the lead to the inbox through Resend.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Best effort only: each serverless instance keeps its own window.
// For a hard limit, swap this for Upstash Redis / Vercel KV.
const hits = new Map();
const MAX = 5;
const WINDOW_MS = 15 * 60 * 1000;
function allow(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX) return false;
  list.push(now);
  hits.set(ip, list);
  return true;
}

function str(v, max) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: { code: 'method_not_allowed' } });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: { code: 'lead.invalid' } });
  }

  const lead = {
    name: str(body.name, 120),
    org: str(body.org, 160),
    email: str(body.email, 254),
    phone: str(body.phone, 40),
    consent: body.consent === true,
    locale: body.locale === 'en' ? 'en' : 'cz',
    website: str(body.website, 200),
  };

  const field =
    (!lead.name && 'name') ||
    (!lead.org && 'org') ||
    (!EMAIL.test(lead.email) && 'email') ||
    (lead.phone.length < 4 && 'phone') ||
    (!lead.consent && 'consent');
  if (field) return res.status(400).json({ error: { code: 'lead.invalid', field } });

  // Honeypot: answer like success, send nothing.
  if (lead.website) return res.status(202).json({ ok: true });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!allow(ip)) return res.status(429).json({ error: { code: 'lead.rate_limited' } });

  const apiKey = process.env.RESEND_API_KEY;
  const inbox = process.env.LEAD_INBOX;
  const from = process.env.LEAD_FROM || 'leads@ticketify.cc';
  if (!apiKey || !inbox) {
    console.error('[lead] RESEND_API_KEY / LEAD_INBOX missing');
    return res.status(502).json({ error: { code: 'lead.send_failed' } });
  }

  const text = [
    `Name:         ${lead.name}`,
    `Organization: ${lead.org}`,
    `Email:        ${lead.email}`,
    `Phone:        ${lead.phone}`,
    `Locale:       ${lead.locale}`,
    `Consent:      given`,
    `Submitted:    ${new Date().toISOString()}`,
    '',
    'Sent by the business.ticketify.cc demo request form.',
  ].join('\n');

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [inbox],
        reply_to: lead.email,
        subject: `New Ticketify lead — ${lead.org}`,
        text,
      }),
    });
    if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  } catch (err) {
    console.error('[lead] send failed:', err);
    return res.status(502).json({ error: { code: 'lead.send_failed' } });
  }

  return res.status(200).json({ ok: true });
};
