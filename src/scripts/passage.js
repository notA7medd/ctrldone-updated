// Keep the navigation live while Astro fetches and swaps the next page.
// The viewport blends in CSS. No timeline holds up the router.
export function initPassage() {
  const root = document.documentElement;
  const bar = document.querySelector('.site-header');
  const nav = bar.querySelector('.nav');
  const button = bar.querySelector('.menu-btn');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let pending, arrival;

  function closeMenu() {
    document.body.classList.remove('menu-open');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Open menu');
  }

  // The indicator belongs to the persistent header, so it can travel between
  // links even when the main content and the scroll position both change.
  const dot = bar.querySelector('.nav-marker');
  function alignMarker() {
    const current = nav.querySelector('a[aria-current="page"]');
    if (!current || !matchMedia('(min-width: 961px)').matches) {
      dot.hidden = true;
      return;
    }
    const box = (current.querySelector('.roll') || current).getBoundingClientRect();
    const x = box.left + box.width / 2 - bar.getBoundingClientRect().left;
    dot.style.transform = 'translate3d(' + Math.round(x - 3) + 'px,0,0)';
    dot.hidden = false;
  }
  const size = new ResizeObserver(alignMarker);
  size.observe(bar);
  size.observe(nav);

  // Clicking the current destination just returns to its top. Leave anchors,
  // modifier keys, and an in-flight change of destination to the router.
  document.addEventListener('click', e => {
    const link = e.target.closest?.('a[href]');
    if (!link || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.altKey ||
        e.shiftKey || link.target || link.hasAttribute('download') || link.origin !== location.origin) return;
    if (bar.contains(link)) closeMenu();
    if (pending || link.hash || link.href !== location.href || link.hasAttribute('data-astro-reload')) return;
    e.preventDefault();
    const behavior = reduced.matches ? 'instant' : 'smooth';
    const current = [...document.querySelectorAll('.story-pair[data-path]')]
      .find(section => section.dataset.path === link.pathname);
    if (current) current.scrollIntoView({behavior, block:'start'});
    else window.scrollTo({top:0, behavior});
  }, true);

  document.addEventListener('astro:before-preparation', e => {
    closeMenu();
    pending = e.signal;
    e.signal.addEventListener('abort', () => {
      if (pending === e.signal) pending = null;
    }, {once:true});
  });
  document.addEventListener('astro:before-swap', e => {
    arrival?.cancel();
    const html = e.newDocument.documentElement;
    // Home's opening is only for a fresh document, including when the first
    // page in this session was a deep link into Services or Work.
    e.newDocument.querySelector('script[data-bootstrap="opening"]')?.remove();
    e.newDocument.querySelector('[data-opening]')?.remove();
    if (document.body.classList.contains('chat-open')) e.newDocument.body.classList.add('chat-open');
    html.dataset.passing = e.direction;
    if (reduced.matches || document.hidden || e.from.pathname === e.to.pathname) {
      e.viewTransition.ready.catch(() => {});
      e.viewTransition.skipTransition();
    }
  });
  document.addEventListener('astro:after-swap', () => {
    pending = null;
    if (document.startViewTransition || reduced.matches || document.hidden) return;
    const distance = root.dataset.passing === 'back' ? -8 : 8;
    arrival = document.querySelector('main').animate([
      {opacity:.75, transform:'translateY(' + distance + 'px)'}, {opacity:1, transform:'none'}
    ], {duration:200, easing:'cubic-bezier(.2,.75,.25,1)'});
  });
  return alignMarker;
}
