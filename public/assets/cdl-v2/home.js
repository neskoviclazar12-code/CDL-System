'use strict';
const menu = document.querySelector('.menu');
const nav = document.getElementById('nav');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { toggleMenu(false); menu.focus(); }
});
const form = document.getElementById('carrier-form');
const statusBox = form.querySelector('[role=status]');
const submit = form.querySelector('button');
form.addEventListener('input', e => { e.target.setCustomValidity(''); statusBox.replaceChildren(); });
form.addEventListener('submit', async e => {
  e.preventDefault();
  const data = {};
  const lines = [];
  for (const input of form.querySelectorAll('.fields input')) {
    const v = input.value.trim();
    if (!v || (input.name === 'phone' && v.replace(/\D/g,'').length < 7) || (input.name === 'authority' && !/\d/.test(v))) {
      input.setCustomValidity('Please enter a valid ' + input.placeholder.toLowerCase() + '.');
      input.reportValidity();
      return;
    }
    data[input.name] = v;
    lines.push(input.placeholder + ': ' + v);
  }
  data.website = form.querySelector('[name=website]').value;
  const endpoint = form.dataset.endpoint;
  if (!endpoint) return;
  submit.disabled = true;
  statusBox.textContent = 'Sending…';
  try {
    const res = await fetch(endpoint, {method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)});
    if (!res.ok || res.redirected || (res.headers.get('content-type')||'').includes('text/html')) throw Error();
    form.reset();
    statusBox.textContent = 'Almost done. We sent a link to ' + data.email + '. Open it and confirm your email to send your request. Check your spam folder if you don\u2019t see it in a few minutes.';
  } catch {
    statusBox.textContent = 'Something went wrong and your request was not sent. Please try again, or call (224) 765-8049.';
  } finally {submit.disabled = false;}
});
