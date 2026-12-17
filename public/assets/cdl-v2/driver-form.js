'use strict';
(function () {
  const form = document.getElementById('driver-form');
  if (!form) return;
  const statusBox = form.querySelector('[role=status]');
  const submit = form.querySelector('button[type=submit]');
  const msg = (el) => {
    const n = el.name;
    if (n === 'phone') return 'Please enter a 10-digit phone number.';
    if (n === 'zip') return 'Please enter a 5-digit ZIP code.';
    if (n === 'email') return 'Please enter a valid email address.';
    if (n === 'consent_contact') return 'Please agree so we can contact you about your application.';
    if (el.tagName === 'SELECT') return 'Please choose your ' + el.getAttribute('aria-label').toLowerCase() + '.';
    return 'Please enter your ' + el.getAttribute('aria-label').toLowerCase() + '.';
  };
  const bad = (el) => {
    const v = el.type === 'checkbox' ? el.checked : el.value.trim();
    if (!v) return true;
    if (el.name === 'phone') return el.value.replace(/\D/g, '').length < 10;
    if (el.name === 'zip') return !/^\d{5}(-\d{4})?$/.test(el.value.trim());
    if (el.name === 'email') return !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim());
    return false;
  };
  form.addEventListener('input', (e) => { e.target.setCustomValidity?.(''); statusBox.replaceChildren(); });
  form.addEventListener('change', (e) => { e.target.setCustomValidity?.(''); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    for (const el of form.querySelectorAll('[required]')) {
      if (bad(el)) { el.setCustomValidity(msg(el)); el.reportValidity(); el.focus(); return; }
    }
    const fd = new FormData(form);
    const data = { form: 'driver', trailers: fd.getAll('trailers') };
    for (const k of ['first_name', 'last_name', 'phone', 'email', 'zip', 'experience', 'home_time', 'team', 'notes', 'website']) data[k] = String(fd.get(k) || '').trim();
    data.consent_contact = form.consent_contact.checked;
    data.consent_sms = form.consent_sms.checked;
    submit.disabled = true;
    statusBox.textContent = 'Sending…';
    try {
      const res = await fetch(form.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
      if (!res.ok || (res.headers.get('content-type') || '').includes('text/html')) throw Error();
      form.reset();
      statusBox.textContent = 'Almost done. We sent a link to ' + data.email + '. Open it and confirm your email to send your application. Check your spam folder if you don\u2019t see it in a few minutes.';
    } catch {
      statusBox.textContent = 'Something went wrong and your application was not sent. Please try again, or call (224) 765-8049.';
    } finally { submit.disabled = false; }
  });
})();
