'use strict';
// Step 1: a carrier (Join the Network) or a driver (Apply for a job) submits a form.
// Nothing is sent to CDL System yet. The sender gets an email with a link to confirm the address.
const { seal, clean, cleanDriver, esc, layout, button, sendMail, siteUrl, TOKEN_HOURS, allowed } = require('./_lib');

module.exports = async (req, res) => {
  if (!allowed(req, res)) return;
  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body || {};

  // Honeypot: real visitors never see or fill the "website" field.
  if (body.website) return res.status(200).json({ ok: true });

  const driver = body.form === 'driver';
  const { data, error } = driver ? cleanDriver(body) : clean(body);
  if (error) return res.status(400).json({ ok: false, field: error });
  if (driver) data.form = 'driver';

  const what = driver ? 'your driver application' : `your request for ${data.company}`;
  const whatHtml = driver ? 'your driver application' : `your request for ${esc(data.company)}`;
  try {
    const link = `${siteUrl()}/confirm/?t=${seal(data)}`;
    await sendMail({
      to: data.email,
      subject: driver ? 'Confirm your email to send your CDL System application' : 'Confirm your email to finish joining CDL System',
      html: layout('Confirm your email', `
<p style="margin:0 0 12px">Hi ${esc(data.name)},</p>
<p style="margin:0 0 12px">Thanks for your interest in CDL System. Please confirm your email address to send ${whatHtml}.</p>
${button(link, 'Confirm my email')}
<p style="margin:0 0 12px;font-size:14px;color:#555">This link works for ${TOKEN_HOURS} hours. If you didn't fill out our form, you can ignore this email and nothing will be sent.</p>`),
      text: `Hi ${data.name},\n\nThanks for your interest in CDL System. Please confirm your email address to send ${what}:\n\n${link}\n\nThis link works for ${TOKEN_HOURS} hours. If you didn't fill out our form, you can ignore this email.\n\nCDL System LLC\ninfo@cdlsystem.com · (224) 765-8049`,
    });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('apply failed', e);
    return res.status(502).json({ ok: false });
  }
};

function safeJson(s) {
  try { return JSON.parse(s); } catch { return {}; }
}
