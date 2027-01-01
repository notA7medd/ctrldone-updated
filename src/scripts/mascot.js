// Mascot presentation only. It never reads or writes launcher position or velocity:
// chat.js reports events, and this module decides what the sloth looks like.

export const HEADS = ['neutral', 'blink', 'curious', 'surprised', 'annoyed', 'sleepy', 'laughing', 'wink', 'love', 'crying', 'cool'];
export const POSES = ['happy', 'curious', 'surprised', 'angry', 'crying', 'sleeping'];

// Reactions are temporary. A new one replaces the current one only at equal or higher priority.
export const REACTIONS = {
  welcome:    { head: 'laughing',  pose: 'happy',     priority: 2, ms: 2600 },
  chatClosed: { head: 'neutral',   pose: null,        priority: 2, ms: 900 },
  reply:      { head: 'laughing',  pose: 'happy',     priority: 2, ms: 1800 },
  noAnswer:   { head: 'surprised', pose: 'surprised', priority: 2, ms: 2000 },
  thanks:     { head: 'love',      pose: 'happy',     priority: 2, ms: 2200 },
  poke:       { head: 'wink',      pose: 'happy',     priority: 2, ms: 1400 },
  asking:     { head: 'curious',   pose: 'curious',   priority: 2, ms: 1600 },
  bump:       { head: 'surprised', pose: 'surprised', priority: 4, ms: 750 },
  slam:       { head: 'annoyed',   pose: 'angry',     priority: 5, ms: 1200 },
  tooMuch:    { head: 'crying',    pose: 'crying',    priority: 5, ms: 1800 },
};
// Persistent states, in the order they win. A reaction shows only if it is at least as important.
const STATES = {
  drag:    { head: 'curious', pose: 'curious',  priority: 3 },
  waiting: { head: 'sleepy',  pose: 'curious',  priority: 2 },
  asleep:  { head: 'sleepy',  pose: 'sleeping', priority: 1 },
  idle:    { head: 'neutral', pose: 'happy',    priority: 0 },
};

const SLEEP_AFTER = 45000, COOLDOWN = 500;
// Wall impact speed in px/s. Below BUMP the existing squash is enough on its own.
const BUMP = 220, SLAM = 1500;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function createMascot(root, { reactions = REACTIONS } = {}) {
  const base = root.dataset.base || '/';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lean = root.querySelector('.chat-launcher .m-lean');
  const views = [...root.querySelectorAll('[data-mascot]')];
  const cache = new Map();

  const load = url => {
    if (!cache.has(url)) {
      const img = new Image(); img.src = url;
      cache.set(url, img.decode().then(() => true, () => { cache.delete(url); return false; }));
    }
    return cache.get(url);
  };
  const url = (kind, name) => base + 'mascot/' + (kind === 'head' ? 'heads/' : 'full-body/') + name + '.webp';

  // Two stacked images per view: the new one fades in over the old, so nothing ever flashes empty.
  async function show(view, name) {
    if (view.dataset.want === name) return;
    const unblink = view.dataset.want === 'blink';
    view.dataset.want = name;
    const src = url(view.dataset.mascot, name);
    if (!await load(src) || view.dataset.want !== name) return;
    const [a, b] = view.children;
    const front = a.classList.contains('is-on') ? a : b, back = front === a ? b : a;
    view.classList.toggle('is-snap', name === 'blink' || unblink);
    back.src = src;
    try { await back.decode(); } catch {}
    if (view.dataset.want !== name) return;
    back.classList.add('is-on'); front.classList.remove('is-on');
  }

  const flags = { drag: false, waiting: false, asleep: false };
  let reaction = null, reactionTimer = 0, blinkTimer = 0, sleepTimer = 0, blinking = false;
  const state = () => flags.drag ? 'drag' : flags.waiting ? 'waiting' : flags.asleep ? 'asleep' : 'idle';

  function render() {
    const s = STATES[state()];
    const r = reaction && reaction.priority >= s.priority ? reaction : null;
    const head = (r || s).head, pose = r?.pose || s.pose;
    const face = blinking && head === 'neutral' ? 'blink' : head;
    for (const v of views) {
      if (v.dataset.mascot === 'head') show(v, face);
      else if (root.dataset.opened) show(v, pose); // full-body art is not fetched until the chat opens
    }
    root.dataset.mood = head;
  }

  function react(name) {
    const r = reactions[name];
    if (!r || (reaction && r.priority < reaction.priority)) return false;
    clearTimeout(reactionTimer);
    reaction = r; blinking = false;
    reactionTimer = setTimeout(() => { reaction = null; render(); }, r.ms);
    render();
    return true;
  }

  function scheduleBlink() {
    clearTimeout(blinkTimer);
    blinkTimer = setTimeout(() => {
      if (!document.hidden && !reaction && state() === 'idle' && !reduced.matches) {
        blinking = true; render();
        setTimeout(() => { blinking = false; render(); }, 140);
      }
      scheduleBlink();
    }, 3200 + Math.random() * 3800);
  }

  function activity() {
    clearTimeout(sleepTimer);
    if (flags.asleep) { flags.asleep = false; render(); }
    if (!document.hidden) sleepTimer = setTimeout(() => { flags.asleep = true; render(); }, SLEEP_AFTER);
  }

  /* ----- weight: a small damped spring for tilt, stretch and recoil. Runs only while moving. ----- */
  const m = { r: 0, vr: 0, q: 0, vq: 0, x: 0, vx: 0, y: 0, vy: 0, speed: 0 };
  let frame = 0, last = 0;
  function still() {
    cancelAnimationFrame(frame); frame = 0;
    for (const k in m) m[k] = 0;
    lean?.style.removeProperty('transform');
  }
  function step(now) {
    const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
    if (!flags.drag) m.speed = 0;
    m.speed *= Math.exp(-9 * dt); // a held, motionless pointer relaxes the head
    const tr = clamp(-m.speed * .011, -13, 13), tq = Math.min(.055, Math.abs(m.speed) / 26000);
    for (let i = 0, h = dt / 3; i < 3; i++) {
      m.vr += ((tr - m.r) * 170 - m.vr * 15) * h; m.r += m.vr * h;
      m.vq += ((tq - m.q) * 320 - m.vq * 20) * h; m.q += m.vq * h;
      m.vx += (-m.x * 260 - m.vx * 18) * h; m.x += m.vx * h;
      m.vy += (-m.y * 260 - m.vy * 18) * h; m.y += m.vy * h;
    }
    const q = clamp(m.q, -.14, .14);
    lean.style.transform = `translate(${m.x.toFixed(2)}px,${m.y.toFixed(2)}px) rotate(${clamp(m.r, -18, 18).toFixed(2)}deg) scale(${(1 + q).toFixed(4)},${(1 - q).toFixed(4)})`;
    const energy = Math.abs(m.r) + Math.abs(m.vr) / 20 + Math.abs(q) * 100 + Math.abs(m.x) + Math.abs(m.y) + Math.abs(m.speed) / 100;
    if (energy < .12) { still(); return; }
    frame = requestAnimationFrame(step);
  }
  function wake() {
    if (frame || !lean || reduced.matches || document.hidden) return;
    last = performance.now(); frame = requestAnimationFrame(step);
  }

  /* ----- events reported by chat.js ----- */
  let lastHit = -Infinity, lastRank = 0, slams = [], sulk = -Infinity;
  // speed: px/s into the wall. nx/ny: -1, 0 or 1, pointing at the wall that was hit.
  function collide(speed, nx, ny) {
    if (speed < BUMP) return;
    const now = performance.now(), rank = speed >= SLAM ? 2 : 1;
    if (now - lastHit < COOLDOWN && rank <= lastRank) return;
    lastHit = now; lastRank = rank;
    const k = clamp(speed / 2400, .2, 1);
    m.vr += nx * 260 * k; m.vx += nx * 95 * k; m.vy += ny * 95 * k;
    m.vq += (ny ? 2.6 : -2.6) * k; // flatten against the wall that was struck
    wake();
    let name = 'bump';
    if (rank === 2) {
      slams = slams.filter(t => now - t < 9000).concat(now);
      name = slams.length >= 3 ? 'tooMuch' : 'slam';
      if (name === 'tooMuch') slams = [];
      sulk = now;
    }
    react(name);
  }
  function dragStart() { flags.drag = true; blinking = false; activity(); render(); }
  function dragMove(vx) { m.speed = clamp(vx, -2200, 2200); wake(); }
  function dragEnd() { if (!flags.drag) return; flags.drag = false; m.speed = 0; render(); wake(); }
  function setChat(open) {
    activity();
    if (open) {
      root.dataset.opened = '1';
      // A rough landing just before opening is still on its mind.
      react(performance.now() - sulk < 5000 ? 'slam' : 'welcome'); render();
    } else react('chatClosed');
  }
  function setWaiting(on) { flags.waiting = on;
    if (on && reaction?.priority <= STATES.waiting.priority) { reaction = null; clearTimeout(reactionTimer); }
    activity(); render(); }

  for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'])
    addEventListener(type, activity, { passive: true, capture: true });
  const sync = () => {
    root.classList.toggle('m-paused', document.hidden);
    if (document.hidden) { still(); clearTimeout(sleepTimer); clearTimeout(blinkTimer); }
    else { activity(); scheduleBlink(); }
  };
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => { if (reduced.matches) still(); });

  sync(); render();
  const warm = () => ['curious', 'surprised', 'blink'].forEach(n => load(url('head', n)));
  (window.requestIdleCallback || (f => setTimeout(f, 800)))(warm);

  return { react, collide, dragStart, dragMove, dragEnd, setChat, setWaiting, activity };
}
