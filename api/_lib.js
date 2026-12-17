'use strict';
// Shared helpers for the carrier form. Files starting with "_" are not routes on Vercel.
const crypto = require('crypto');

const FIELDS = [
  ['company', 'Company name'],
  ['name', 'Your name'],
  ['role', 'Role'],
  ['phone', 'Phone'],
  ['email', 'Email'],
  ['authority', 'USDOT or MC number'],
];
const TOKEN_HOURS = 48;

function env(name, fallback) {
  const v = process.env[name];
  if (v) return v;
  if (fallback !== undefined) return fallback;
  throw new Error('Missing environment variable ' + name);
}
const siteUrl = () => env('SITE_URL', 'https://cdlsystem.com').replace(/\/+$/, '');

function key() {
  const secret = env('FORM_SECRET');
  if (secret.length < 32) throw new Error('FORM_SECRET must be at least 32 characters');
  return crypto.createHash('sha256').update(secret).digest();
}

// The request travels inside the confirmation link, encrypted (AES-256-GCM),
// so no database is needed and no personal data is readable in the link.
function seal(data) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const body = JSON.stringify({ d: data, e: Date.now() + TOKEN_HOURS * 3600e3 });
  const enc = Buffer.concat([c.update(body, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64url');
}
function open(token) {
  try {
    const raw = Buffer.from(String(token), 'base64url');
    if (raw.length < 29 || raw.length > 4000) return { error: 'invalid' };
    const d = crypto.createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    const body = JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8'));
    if (Date.now() > body.e) return { error: 'expired' };
    return { data: body.d };
  } catch {
    return { error: 'invalid' };
  }
}

function clean(input) {
  const out = {};
  for (const [k, label] of FIELDS) {
    const v = typeof input?.[k] === 'string' ? input[k].replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
    if (!v || v.length > 150) return { error: label };
    out[k] = v;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(out.email)) return { error: 'Email' };
  if (out.phone.replace(/\D/g, '').length < 7) return { error: 'Phone' };
  if (!/\d/.test(out.authority)) return { error: 'USDOT or MC number' };
  return { data: out };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function layout(title, inner) {
  return `<!doctype html><html><body style="margin:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;color:#000110">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#000110;padding:22px 28px"><img src="${siteUrl()}/assets/cdl-v2/logo-email.png" width="160" alt="CDL System" style="display:block;border:0"></td></tr>
<tr><td style="padding:32px 28px;font-size:16px;line-height:1.6">
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;color:#000110">${esc(title)}</h1>
${inner}
</td></tr>
<tr><td style="padding:18px 28px;background:#fafafa;font-size:12px;line-height:1.5;color:#555">CDL System LLC · 16192 Coastal Highway, Lewes, DE 19958<br>info@cdlsystem.com · (224) 765-8049</td></tr>
</table></td></tr></table></body></html>`;
}
const button = (href, label) =>
  `<p style="margin:26px 0"><a href="${esc(href)}" style="background:#CC1534;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:8px;display:inline-block">${esc(label)}</a></p>`;

async function sendMail({ to, subject, html, text, replyTo, idempotencyKey }) {
  const headers = { Authorization: 'Bearer ' + env('RESEND_API_KEY'), 'Content-Type': 'application/json' };
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      from: env('MAIL_FROM', 'CDL System <no-reply@cdlsystem.com>'),
      to: [to], subject, html, text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });
  if (!res.ok) throw new Error('Email provider returned ' + res.status + ': ' + (await res.text()).slice(0, 300));
}

function allowed(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false });
    return false;
  }
  const origin = req.headers.origin;
  if (origin && new URL(siteUrl()).host !== new URL(origin).host && !process.env.ALLOW_ANY_ORIGIN) {
    res.status(403).json({ ok: false });
    return false;
  }
  return true;
}

module.exports = { FIELDS, TOKEN_HOURS, seal, open, clean, esc, layout, button, sendMail, siteUrl, env, allowed };
