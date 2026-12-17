'use strict';
// Step 2: the carrier clicks "Confirm my email" on /confirm/.
// The request goes to the CDL System inbox, and the carrier gets a thank-you email.
// A POST from the page (not the link itself) does this, so email scanners that
// open links cannot submit a request on their own.
const crypto = require('crypto');
const { FIELDS, DRIVER_FIELDS, open, esc, layout, sendMail, env, allowed } = require('./_lib');

module.exports = async (req, res) => {
  if (!allowed(req, res)) return;
  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body || {};
  const token = String(body.t || '');

  const { data, error } = open(token);
  if (error) return res.status(400).json({ ok: false, error });

  // Same link clicked twice sends nothing twice (Resend keeps idempotency keys for 24 hours).
  const id = crypto.createHash('sha256').update(token).digest('hex').slice(0, 40);
  const driver = data.form === 'driver';
  const list = driver ? DRIVER_FIELDS : FIELDS;
  const rows = list.map(([k, label]) =>
    `<tr><td style="padding:8px 12px 8px 0;color:#555;white-space:nowrap;vertical-align:top">${esc(label)}</td><td style="padding:8px 0;font-weight:bold">${esc(data[k])}</td></tr>`).join('');
  const textRows = list.map(([k, label]) => `${label}: ${data[k]}`).join('\n');
  const who = driver ? `${data.first_name} ${data.last_name}` : data.name;

  try {
    await sendMail({
      to: env('NOTIFY_TO', 'info@cdlsystem.com'),
      replyTo: data.email,
      idempotencyKey: 'notify-' + id,
      subject: driver ? `New driver application: ${who} (${data.zip})` : `New carrier request: ${data.company}`,
      html: layout(driver ? 'New driver application' : 'New carrier request', `
<p style="margin:0 0 16px">${driver ? 'A CDL-A driver filled out the Apply for a job form' : 'A carrier filled out the Join the Network form'} and confirmed their email address.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:15px">${rows}</table>
<p style="margin:20px 0 0;font-size:14px;color:#555">Reply to this email to answer ${esc(who)} directly. We promise a reply within one business day.</p>`),
      text: `${driver ? 'New driver application' : 'New carrier request'} (email confirmed)\n\n${textRows}\n\nReply to this email to answer ${who} directly.`,
    });

    await sendMail({
      to: data.email,
      idempotencyKey: 'thanks-' + id,
      subject: driver ? 'Thank you. Your application is in.' : 'Thank you. Your request is in.',
      html: driver ? layout('Thank you. Your application is in.', `
<p style="margin:0 0 12px">Hi ${esc(data.name)},</p>
<p style="margin:0 0 12px">Thank you for applying with CDL System. We received your application and will call you within one business day to talk about your experience, home time, and the routes you want.</p>
<p style="margin:0 0 12px">We discuss every possible match with you first. We never share your details with a carrier until you say yes, and the carrier makes the hiring decision.</p>
<p style="margin:0">Questions in the meantime? Call (224) 765-8049.</p>
<p style="margin:20px 0 0">The CDL System team</p>`) : layout('Thank you. Your request is in.', `
<p style="margin:0 0 12px">Hi ${esc(data.name)},</p>
<p style="margin:0 0 12px">Thank you for reaching out to CDL System. We received your request for ${esc(data.company)} and will reply within one business day to set up a short call.</p>
<p style="margin:0 0 12px">To get ready, think about the seats you need to fill first: your lanes, equipment, home time, and hiring requirements.</p>
<p style="margin:0">Questions in the meantime? Reply to this email or call (224) 765-8049.</p>
<p style="margin:20px 0 0">The CDL System team</p>`),
      text: driver
        ? `Hi ${data.name},\n\nThank you for applying with CDL System. We received your application and will call you within one business day to talk about your experience, home time, and the routes you want.\n\nWe discuss every possible match with you first. We never share your details with a carrier until you say yes, and the carrier makes the hiring decision.\n\nQuestions in the meantime? Call (224) 765-8049.\n\nThe CDL System team`
        : `Hi ${data.name},\n\nThank you for reaching out to CDL System. We received your request for ${data.company} and will reply within one business day to set up a short call.\n\nTo get ready, think about the seats you need to fill first: your lanes, equipment, home time, and hiring requirements.\n\nQuestions in the meantime? Reply to this email or call (224) 765-8049.\n\nThe CDL System team`,
      replyTo: env('NOTIFY_TO', 'info@cdlsystem.com'),
    });
    return res.status(200).json({ ok: true, name: data.name, form: driver ? 'driver' : 'carrier' });
  } catch (e) {
    console.error('confirm failed', e);
    return res.status(502).json({ ok: false, error: 'send' });
  }
};

function safeJson(s) {
  try { return JSON.parse(s); } catch { return {}; }
}
