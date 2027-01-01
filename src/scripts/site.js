import {collection} from "./collection.js";
import {letter} from './letter.js';
import { initServices } from './service-scroll.js';
import {initPassage} from './passage.js';
import {patterns} from './patterns.js';
import { mountOpening } from './opening.js';
import { mountCtrlMarks } from './ctrl-mark.js';
import {mountWork} from './folio.js';
import { initStudio } from './studio.js';
import { initMotion } from './motion/index.js';
import { initHeader, initLight, initDial } from './ui.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer:fine)').matches;
let cleanups = [];

/* ---- Runs once (header and chat persist between pages) ---- */
const menuBtn = document.querySelector('.menu-btn');
menuBtn?.addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { document.body.classList.remove('menu-open'); menuBtn?.setAttribute('aria-expanded','false'); menuBtn?.setAttribute('aria-label','Open menu'); menuBtn?.focus(); } });

initHeader();
const alignMarker = initPassage();
const header = document.querySelector('.site-header');
mountCtrlMarks(header);
patterns(header);

/* ---- Runs on every page ---- */
function onPage() {
  document.body.classList.remove('menu-open');
  menuBtn?.setAttribute('aria-expanded', 'false');
  menuBtn?.setAttribute('aria-label', 'Open menu');

  // active nav link
  const path = (document.querySelector('#folio') ? '/work/' : location.pathname).replace(/\/?$/, '/');
  document.querySelectorAll('.nav > a,.nav-overview').forEach(a => {
    const href = a.getAttribute('href');
    const home = document.querySelector('.site-header .logo')?.getAttribute('href') || '/';
    const on = a.classList.contains('nav-cta') ? false : href === home ? path === home : path.startsWith(href);
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });

  document.querySelector('.nav-drop')?.classList.toggle('is-current', path.startsWith((document.querySelector('.site-header .logo')?.getAttribute('href') || '/') + 'services/'));

  alignMarker();
  cleanups.push(mountCtrlMarks(document.body, header));

  // reveal on scroll
  const items = [...document.querySelectorAll('[data-reveal]')];
  if (reduce || !('IntersectionObserver' in window)) items.forEach(i => i.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(i => io.observe(i));
    cleanups.push(() => io.disconnect());
  }

  if(document.querySelector('#folio')) cleanups.push(mountWork());
  else if(!document.querySelector('[data-studio]'))cleanups.push(initLight(), initDial(), initMotion());

  // reading progress + gentle parallax (case-study pages)
  const bar = document.querySelector('[data-progress]');
  const par = document.querySelector('[data-parallax] img');
  if (bar || (par && !reduce)) {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      if (par && !reduce) { const r = par.parentElement.getBoundingClientRect(); par.style.transform = `translateY(${(-r.top * 0.08).toFixed(1)}px)`; }
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    cleanups.push(() => removeEventListener('scroll', onScroll));
  }

  // cursor pill on project cards
  const pill = document.querySelector('.cursor-pill');
  if (pill && fine && !reduce) {
    document.querySelectorAll('[data-cursor]').forEach(el => {
      el.addEventListener('mouseenter', () => { pill.textContent = el.dataset.cursor; pill.classList.add('on'); });
      el.addEventListener('mouseleave', () => pill.classList.remove('on'));
    });
    const mv = e => { pill.style.transform = `translate(${e.clientX}px,${e.clientY}px)${pill.classList.contains('on') ? '' : ' scale(.4)'}`; };
    addEventListener('pointermove', mv);
    cleanups.push(() => { removeEventListener('pointermove', mv); pill.classList.remove('on'); });
  }

  // work filters
  const fg = document.querySelector('[data-filter-group]');
  if (fg) fg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    fg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    document.querySelectorAll('[data-cat]').forEach(c => { c.hidden = b.dataset.f !== 'all' && c.dataset.cat !== b.dataset.f; });
  });

  // Brief composer and approved studio content
  cleanups.push(letter(),collection());

  const book = document.querySelector('.services-book');
  if (book) cleanups.push(initServices(book, initStudio));
  else if (document.querySelector('.about-book')) cleanups.push(initStudio());

  // Synchronize the first Home story and the grid with the transparent reveal.
  let stopStudio;
  const stopOpening=mountOpening(()=>{stopStudio=initStudio()});
  cleanups.push(()=>{stopOpening();stopStudio?.()});
}

document.addEventListener('astro:before-swap', e => {
  e.newDocument.documentElement.classList.add('js'); // Astro swaps the <html> attributes; keep ours
  cleanups.forEach(fn => fn()); cleanups = [];
});
let activePage;
function loadPage() {
  if (activePage === location.href) return;
  activePage = location.href;
  try { onPage(); }
  finally { delete document.documentElement.dataset.passing; }
}
document.addEventListener('astro:page-load', loadPage);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadPage, { once: true });
else loadPage();

// Pause the voice waveform while it is off screen.
document.addEventListener('astro:page-load',()=>{
  const seen=new IntersectionObserver(list=>list.forEach(e=>e.target.classList.toggle('is-off',!e.isIntersecting)));
  document.querySelectorAll('.wave').forEach(w=>seen.observe(w));
});
