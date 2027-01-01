// The overview is complete HTML. A direct URL starts on just its own chapter.
// Its neighbours are inert until the reader starts moving through the book.
export function initServices(book, mountStudio) {
  const events = new AbortController();
  const {signal} = events;
  const bar = document.querySelector('[data-bar]');
  const entry = book.querySelector('[data-entry]');
  const cleanups = [];
  let chapters = [...book.querySelectorAll('[data-path]')];
  let active = entry || chapters[0];
  let frame = 0;
  let pending;
  let expanded = !entry;

  function expand(firstDelta = 0) {
    if (expanded) return;
    expanded = true;
    window.removeEventListener('wheel', prepare);
    window.removeEventListener('touchstart', prepare);
    window.removeEventListener('keydown', prepare);
    const before = entry.getBoundingClientRect().top;
    const groups = [];
    for (const template of book.querySelectorAll(':scope > template')) {
      const group = document.createElement('div');
      group.append(template.content);
      template.replaceWith(group);
      groups.push(group);
    }
    chapters = [...book.querySelectorAll('[data-path]')];
    // Inserting earlier chapters should not move the text under the pointer.
    const offset = entry.getBoundingClientRect().top - before;
    window.scrollBy({top:offset + firstDelta, behavior:'instant'});
    document.dispatchEvent(new CustomEvent('services:aligned', {detail:offset}));
    for (const group of groups) cleanups.push(mountStudio(group));
  }

  function select(section) {
    const {path, title, description} = section.dataset;
    if (section === active && location.pathname === path && !location.hash) return;
    active = section;
    const url = new URL(location.href);
    url.pathname = path;
    url.hash = '';
    // Keep Astro's history index and scroll restoration. Scrolling isn't a
    // sequence of clicks and must not add a Back entry per chapter.
    history.replaceState(history.state, '', url);
    document.title = title;
    const canonical = document.querySelector('link[rel="canonical"]');
    const pageURL = new URL(path, canonical.href).href;
    canonical.href = pageURL;
    document.querySelector('meta[property="og:url"]').content = pageURL;
    document.querySelector('meta[name="description"]').content = description;
    for (const tag of ['title','description']) {
      const value = tag === 'title' ? title : description;
      document.querySelector('meta[property="og:'+tag+'"]').content = value;
      document.querySelector('meta[name="twitter:'+tag+'"]').content = value;
    }
  }

  function update() {
    frame = 0;
    if (pending || !book.isConnected || !expanded) return;
    // A stable reading line avoids oscillation while the top bar animates.
    const line = Math.min(innerHeight * .45, bar.offsetHeight + 260);
    let current = chapters[0];
    if (scrollY > 2) {
      for (const chapter of chapters) {
        if (chapter.getBoundingClientRect().top > line) break;
        current = chapter;
      }
    }
    select(current);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function onScroll() {
    if (pending) return;
    if (!expanded && scrollY > 0) expand();
    schedule();
  }
  function prepare(e) {
    if (pending || expanded || document.body.matches('.menu-open,.chat-open')) return;
    if (e.type === 'keydown' && !['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)) return;
    if (e.type === 'wheel') {
      if (e.ctrlKey || !e.deltaY || e.defaultPrevented) return;
      // At the top edge Chrome can discard the first upward tick before the
      // previous chapters exist. Carry that one delta into the alignment.
      if (e.deltaY < 0 && scrollY <= 0) {
        if (e.cancelable) e.preventDefault();
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
        expand(e.deltaY * unit);
        return;
      }
    }
    expand();
  }

  const options = {signal, passive:true};
  if (entry) {
    // A saved offset belongs to the expanded book, not this single chapter.
    // The URL already identifies where to resume after Back or a reload.
    if (scrollY > 0) window.scrollTo({top:0, behavior:'instant'});
    // Insert both sides before the first native scroll. A passive wheel handler
    // may run after the browser has already clamped an upward gesture to zero.
    window.addEventListener('wheel', prepare, {signal, passive:false});
    window.addEventListener('touchstart', prepare, options);
    window.addEventListener('keydown', prepare, options);
  }
  window.addEventListener('scroll', onScroll, options);
  window.addEventListener('resize', schedule, options);
  document.addEventListener('astro:before-preparation', e => {
    pending = e.signal;
    pending.addEventListener('abort', () => {
      if (pending === e.signal) pending = null;
    }, {once:true,signal});
  }, {signal});

  // Old shared links still land at the right chapter.
  const legacy = !entry && location.hash && chapters.find(s => s.id === location.hash.slice(1));
  if (legacy) {
    legacy.scrollIntoView({block:'start',behavior:'instant'});
    select(legacy);
  }
  return () => {
    events.abort();
    cancelAnimationFrame(frame);
    cleanups.forEach(stop => stop());
  };
}
