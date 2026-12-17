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

document.querySelectorAll('.choices button').forEach(btn=>btn.addEventListener('click',()=>{
 for(const el of document.querySelectorAll('.choices button'))el.setAttribute('aria-pressed',String(el===btn));
 for(const el of document.querySelectorAll('.choice'))el.hidden=el.id!==btn.getAttribute('aria-controls');
}));
