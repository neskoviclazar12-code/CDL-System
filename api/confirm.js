'use strict';
// Step 2: the carrier clicks "Confirm my email" on /confirm/.
// The request goes to the CDL System inbox, and the carrier gets a thank-you email.
// A POST from the page (not the link itself) does this, so email scanners that
// open links cannot submit a request on their own.
const crypto = require('crypto');
const { FIELDS, open, esc, layout, sendMail, env, allowed } = require('./_lib');

module.exports = async (req, res) => {
  if (!allowed(req, res)) return;
  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body || {};
  const token = String(body.t || '');

  const { data, error } = open(token);
  if (error) return res.status(400).json({ ok: false, error });

  // Same link clicked twice sends nothing twice (Resend keeps idempotency keys for 24 hours).
  const id = crypto.createHash('sha256').update(token).digest('hex').slice(0, 40);
  const rows = FIELDS.map(([k, label]) =>
    `<tr><td style="padding:8px 12px 8px 0;color:#555;white-space:nowrap;vertical-align:top">${esc(label)}</td><td style="padding:8px 0;font-weight:bold">${esc(data[k])}</td></tr>`).join('');
  const textRows = FIELDS.map(([k, label]) => `${label}: ${data[k]}`).join('\n');

  try {
    await sendMail({
      to: env('NOTIFY_TO', 'info@cdlsystem.com'),
      replyTo: data.email,
      idempotencyKey: 'notify-' + id,
      subject: `New carrier request: ${data.company}`,
      html: layout('New carrier request', `
<p style="margin:0 0 16px">A carrier filled out the Join the Network form and confirmed their email address.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:15px">${rows}</table>
<p style="margin:20px 0 0;font-size:14px;color:#555">Reply to this email to answer ${esc(data.name)} directly. We promise a reply within one business day.</p>`),
      text: `New carrier request (email confirmed)\n\n${textRows}\n\nReply to this email to answer ${data.name} directly.`,
    });

    await sendMail({
      to: data.email,
      idempotencyKey: 'thanks-' + id,
      subject: 'Thank you. Your request is in.',
      html: layout('Thank you. Your request is in.', `
<p style="margin:0 0 12px">Hi ${esc(data.name)},</p>
<p style="margin:0 0 12px">Thank you for reaching out to CDL System. We received your request for ${esc(data.company)} and will reply within one business day to set up a short call.</p>
<p style="margin:0 0 12px">To get ready, think about the seats you need to fill first: your lanes, equipment, home time, and hiring requirements.</p>
<p style="margin:0">Questions in the meantime? Reply to this email or call (224) 765-8049.</p>
<p style="margin:20px 0 0">The CDL System team</p>`),
      text: `Hi ${data.name},\n\nThank you for reaching out to CDL System. We received your request for ${data.company} and will reply within one business day to set up a short call.\n\nTo get ready, think about the seats you need to fill first: your lanes, equipment, home time, and hiring requirements.\n\nQuestions in the meantime? Reply to this email or call (224) 765-8049.\n\nThe CDL System team`,
      replyTo: env('NOTIFY_TO', 'info@cdlsystem.com'),
    });
    return res.status(200).json({ ok: true, name: data.name });
  } catch (e) {
    console.error('confirm failed', e);
    return res.status(502).json({ ok: false, error: 'send' });
  }
};

function safeJson(s) {
  try { return JSON.parse(s); } catch { return {}; }
}
