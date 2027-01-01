// ctrldone Assistant: Cloudflare Worker answer first, curated local answers as fallback, WhatsApp handoff.
import { createMascot } from './mascot.js';

const root = document.getElementById('chat-root');
if (root && !root.dataset.ready) {
  root.dataset.ready = '1';
  const API = root.dataset.api, PHONE = root.dataset.phone;
  const $ = s => root.querySelector(s);
  const launcher = $('.chat-launcher'), panel = $('.chat-panel'), msgs = $('.chat-msgs');
  const form = $('.chat-form'), input = form.querySelector('input'), closeBtn = $('.chat-close');
  const convo = []; let busy = false;
  const mascot = createMascot(root);
  // Gratitude only. Used for the sloth's face, never for the answer.
  const THANKS = /\b(thanks|thank you|great|awesome|perfect|love it)\b|شكرا|شكرًا|تسلم|ممتاز|جميل/i;

  const COPY = {
    en: {
      welcome: "Hi, I'm the ctrldone assistant. Ask me about our services or how we work, or I can put you in touch with the team.",
      services: 'We work on websites and software, AI and automation, cybersecurity, data and analytics, SEO, and networks and infrastructure. What are you trying to do? I can point you to the right one.',
      ai: "On the AI side we build automations and AI features for specific jobs, like sorting requests or answering common questions, and connect them to the tools you already use. If you tell me the task, I can say what's usually involved.",
      security: 'We do penetration testing, web and API security checks, security reviews and infrastructure assessments, and we help fix what turns up. We only test systems you own or have permission to test. The team will need to confirm the scope for your setup.',
      web: 'We design and build company websites, web apps, dashboards and internal tools, and connect them to the systems you already use.',
      data: "We bring data from different places together and build dashboards and reports on top of it, so your team can see what's happening without asking someone to pull the numbers.",
      network: 'We plan and set up networks, servers and cloud environments, add monitoring and document the setup. For specifics, the team can look at your environment.',
      seo: 'We handle technical SEO, on-page improvements, content planning and search tracking. The team can look at your site and say where to start.',
      process: 'We start with a conversation about what you need, then write up a plan with scope, timeline and cost. After that we build in short stages and show you progress, and we hand everything over with documentation. You can send a brief on the Contact page to get started.',
      about: 'ctrldone is a digital studio in Cairo, Egypt. We build software, systems and websites for businesses.',
      pricing: "It depends on the scope, how complex it is and the timeline, and we don't publish a standard price list, so I won't guess a number. The team can give you a quote once they know what you need.",
      contact: "The link shares a chat excerpt with WhatsApp. You can edit it before sending it to the team.",
      fallback: "I don't have a reliable answer to that. The team can help directly on WhatsApp.",
      long: "This chat is getting long. For anything more, it's best to talk to the team directly on WhatsApp.",
      wa: 'Open WhatsApp with chat excerpt',
    },
    ar: {
      welcome: 'أهلًا، أنا مساعد \u2066ctrldone\u2069. اسألني عن خدماتنا أو طريقة شغلنا، أو أوصّلك بالفريق مباشرة.',
      services: 'بنشتغل في المواقع والبرمجيات، والذكاء الاصطناعي والأتمتة، والأمن السيبراني، وتحليل البيانات، وتحسين الظهور في البحث (SEO)، والشبكات والبنية التحتية. إنت عايز تعمل إيه؟ أقولك الأنسب.',
      ai: 'في الذكاء الاصطناعي بنبني أتمتة ومميزات AI لمهام محددة، زي ترتيب الطلبات أو الرد على الأسئلة المتكررة، وبنربطها بالأدوات اللي بتستخدمها. قولي المهمة وأقولك عادةً بيتطلب إيه.',
      security: 'بنعمل اختبار اختراق، وفحص أمان المواقع والـ API، ومراجعات أمنية، وتقييم للبنية التحتية، ونساعد في إصلاح اللي بيظهر. بنختبر بس الأنظمة اللي تملكها أو معاك إذن بفحصها، والفريق هيحدد النطاق حسب وضعك.',
      web: 'بنصمم وبنبني مواقع الشركات وتطبيقات الويب ولوحات المتابعة والأدوات الداخلية، وبنربطها بالأنظمة اللي عندك.',
      data: 'بنجمع البيانات من أماكنها المختلفة وبنبني عليها لوحات وتقارير، عشان فريقك يشوف اللي بيحصل من غير ما حد يطلّع الأرقام يدويًا.',
      network: 'بنخطط وبنجهز الشبكات والسيرفرات والبيئات السحابية، وبنضيف مراقبة وبنوثّق الإعداد. للتفاصيل الفريق يقدر يراجع بيئتك.',
      seo: 'بنشتغل على SEO التقني وتحسين الصفحات وخطة المحتوى وتتبع نتائج البحث. الفريق يقدر يشوف موقعك ويقولك نبدأ منين.',
      process: 'بنبدأ بكلام عن احتياجك، وبعدها بنكتب خطة فيها النطاق والمدة والتكلفة. بعد كده بنشتغل على مراحل قصيرة ونوريك التقدم، وبنسلّم كل حاجة بتوثيق. تقدر تبعت تفاصيل مشروعك من صفحة التواصل.',
      about: '\u2066ctrldone\u2069 استوديو رقمي في القاهرة، مصر. بنبني برمجيات وأنظمة ومواقع للشركات.',
      pricing: 'بيعتمد على نطاق المشروع وتعقيده والمدة، ومفيش عندنا قائمة أسعار ثابتة، فمش هخمّن رقم. الفريق يقدر يديك عرض سعر لما يعرف احتياجك.',
      contact: 'اللّينك بيشارك جزء من الشات مع واتساب. تقدر تعدّل الرسالة قبل ما تبعتها للفريق.',
      fallback: 'معنديش إجابة موثوقة للسؤال ده. الفريق يقدر يساعدك مباشرة على واتساب.',
      long: 'المحادثة بقت طويلة. لأي حاجة زيادة الأفضل تكلم الفريق مباشرة على واتساب.',
      wa: 'افتح واتساب بجزء من الشات',
    },
  };
  // Latin words match as whole words (so "ai" never matches "mail"); Arabic matches as a substring.
  const KW = {
    contact: ['human', 'real person', 'a person', 'speak to', 'talk to', 'whatsapp', 'contact', 'موظف', 'واتساب', 'اتواصل', 'تواصل', 'اكلم', 'أكلم', 'كلم'],
    pricing: ['price', 'pricing', 'cost', 'budget', 'how much', 'سعر', 'الأسعار', 'التكلفة', 'بكام', 'ميزانية'],
    security: ['cyber', 'security', 'penetration', 'pentest', 'hacking', 'سيبراني', 'اختراق', 'حماية', 'الأمن', 'أمن'],
    ai: ['ai', 'artificial intelligence', 'automation', 'agent', 'agents', 'llm', 'ذكاء اصطناعي', 'الذكاء الاصطناعي', 'أتمتة', 'اوتوميشن'],
    web: ['website', 'websites', 'web development', 'software', 'application', 'app', 'موقع', 'مواقع', 'برمجة', 'تطبيق', 'برمجيات'],
    data: ['data', 'analytics', 'dashboard', 'dashboards', 'reporting', 'بيانات', 'تحليل', 'تقارير', 'داشبورد'],
    network: ['network', 'networks', 'infrastructure', 'شبكات', 'شبكة', 'بنية تحتية', 'سيرفر'],
    seo: ['seo', 'search engine', 'digital growth', 'marketing', 'محركات البحث', 'ظهور', 'تسويق رقمي'],
    process: ['process', 'workflow', 'how do you work', 'steps', 'طريقة الشغل', 'طريقة العمل', 'بتشتغلوا', 'مراحل'],
    about: ['about ctrldone', 'who are you', 'company', 'studio', 'عن الشركة', 'الشركة', 'مين ctrldone'],
    services: ['services', 'service', 'what do you do', 'خدمات', 'بتقدموا', 'بتعملوا'],
    greeting: ['hello', 'hi', 'hey', 'مرحبا', 'مرحباً', 'اهلا', 'أهلا', 'السلام عليكم', 'صباح الخير', 'مساء الخير'],
  };
  const isAr = s => /[\u0600-\u06FF]/.test(s);
  const has = (v, list) => list.some(w => (/[a-z]/i.test(w) ? new RegExp('(^|[^a-z])' + w.replace(/ /g, '\\s+') + '([^a-z]|$)', 'i').test(v) : v.includes(w)));
  const classify = m => { const v = m.toLowerCase(); for (const k of Object.keys(KW)) if (has(v, KW[k])) return k; return 'fallback'; };

  const waUrl = () => {
    const lang = convo.some(i => isAr(i.text)) ? 'Arabic' : 'English';
    const sum = convo.slice(-8).map(i => (i.role === 'user' ? 'Visitor: ' : 'ctrldone Assistant: ') + i.text).join('\n').slice(0, 1800) || 'Visitor requested support from the website.';
    return 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent('Hello ctrldone Team,\n\nI was chatting with ctrldone Assistant and would like help.\nLanguage: ' + lang + '\n\nConversation summary:\n' + sum);
  };

  const add = (role, text, handoff) => {
    const d = document.createElement('div');
    d.className = 'msg ' + (role === 'user' ? 'me' : 'bot'); d.textContent = text;
    if (isAr(text)) d.dir = 'rtl';
    msgs.appendChild(d); convo.push({ role, text });
    if (handoff) {
      const a = document.createElement('a');
      a.className = 'handoff'; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.href = waUrl();
      a.textContent = COPY[isAr(text) ? 'ar' : 'en'].wa;
      if (isAr(text)) a.dir = 'rtl';
      a.addEventListener('click', () => mascot.react('poke'));
      msgs.appendChild(a);
    }
    msgs.scrollTop = msgs.scrollHeight;
  };
  const typing = on => {
    root.querySelector('.typing')?.remove();
    if (!on) return;
    const t = document.createElement('div'); t.className = 'msg bot typing'; t.setAttribute('aria-label', 'ctrldone Assistant is typing');
    t.innerHTML = '<i></i><i></i><i></i>'; msgs.appendChild(t); msgs.scrollTop = msgs.scrollHeight;
  };
  const local = (text, forced) => {
    const lang = isAr(text) ? 'ar' : 'en'; const intent = forced || classify(text);
    add('assistant', intent === 'greeting' ? COPY[lang].welcome : COPY[lang][intent] || COPY[lang].fallback, intent === 'contact' || intent === 'fallback');
  };

  const send = async raw => {
    const text = String(raw || '').trim().slice(0, 500);
    if (!text || busy) return;
    if (convo.length >= 50) { add('assistant', COPY[isAr(text) ? 'ar' : 'en'].long, true); return; }
    add('user', text);
    if (classify(text) === 'contact') { local(text, 'contact'); mascot.react('poke'); return; }
    busy = true; typing(true); mascot.setWaiting(true);
    let outcome = 'reply';
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 12000);
    try {
      const messages = convo.slice(-8).map(i => ({ role: i.role, content: i.text }));
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }), signal: ctl.signal });
      const data = await res.json();
      if (!res.ok || typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('bad reply');
      // Keep the customer-facing name consistent while the separate assistant is migrated.
      const reply = data.reply.trim().slice(0, 4000).replace(/\bqorva\b/gi, 'ctrldone');
      typing(false); add('assistant', reply);
    } catch (e) { typing(false); local(text); if (classify(text) === 'fallback') outcome = 'noAnswer'; }
    finally {
      clearTimeout(to); busy = false; mascot.setWaiting(false);
      mascot.react(THANKS.test(text) ? 'thanks' : outcome);
    }
  };

  /* ----- Ask launcher: interruptible 2D inertia, collisions and a damped dock ----- */
  const M = 16, clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const size = () => launcher.offsetWidth || 68;
  // Use the layout viewport: innerWidth grows if anything overflows, which pushed the button off-screen.
  const vw = () => document.documentElement.clientWidth, vh = () => document.documentElement.clientHeight;
  const lim = () => ({ x: Math.max(0, vw() - size() - M * 2), y: Math.max(0, vh() - size() - M * 2) });
  let at = { fx: 1, fy: 1 }, pos = { x: 0, y: 0 };
  let raf = 0, chargeRaf = 0, drag = null, justDragged = false;
  try {
    const sv = JSON.parse(localStorage.getItem('ctrldone-chat'));
    if (sv && Number.isFinite(sv.fx) && Number.isFinite(sv.fy)) at = { fx: clamp(sv.fx, 0, 1), fy: clamp(sv.fy, 0, 1) };
  } catch {}
  const save = () => {
    const L = lim();
    at = { fx: L.x ? (pos.x - M) / L.x : 1, fy: L.y ? (pos.y - M) / L.y : 1 };
    try { localStorage.setItem('ctrldone-chat', JSON.stringify(at)); } catch {}
  };
  const put = (x, y) => {
    pos = { x, y };
    launcher.style.setProperty('--ask-x', x.toFixed(2) + 'px');
    launcher.style.setProperty('--ask-y', y.toFixed(2) + 'px');
    const side = x + size() / 2 < vw() / 2 ? 'l' : 'r';
    if (launcher.dataset.side !== side) launcher.dataset.side = side;
  };
  const fromFractions = () => { const L = lim(); put(M + at.fx * L.x, M + at.fy * L.y); };
  function stopMotion() {
    cancelAnimationFrame(raf); raf = 0;
    launcher.classList.remove('is-flight');
    launcher.style.setProperty('--ask-sx', 1);
    launcher.style.setProperty('--ask-sy', 1);
  }
  // Pressure is the attempted displacement *past* the clamped corner.
  // The face moves, never the click target. A fixed hold stores energy too.
  function clearCharge() {
    cancelAnimationFrame(chargeRaf); chargeRaf = 0;
    launcher.classList.remove('is-charging');
    for (const k of ['--ask-jx','--ask-jy','--ask-jr']) launcher.style.setProperty(k, '0');
    launcher.style.setProperty('--ask-energy', '0');
    launcher.style.setProperty('--ask-hz', '0');
    launcher.style.setProperty('--ask-amplitude', '0');
    launcher.style.setProperty('--ask-sx', '1');
    launcher.style.setProperty('--ask-sy', '1');
  }
  function chargeFrame(now) {
    chargeRaf = 0;
    const d = drag;
    if (!d?.moved || reduced.matches || document.hidden) { clearCharge(); return; }
    const dt = Math.min(.05, (now - (d.chargeTime || now - 16)) / 1000);
    d.chargeTime = now;
    const p = d.pressure || 0;
    // Low pressure still charges slowly; squeezing harder accelerates the tremor.
    const target = p > .035 ? Math.min(1, .16 + p * .84) : 0;
    d.energy += (target - d.energy) * (1 - Math.exp(-(p > .035 ? 1.9 + p * 2.5 : 9) * dt));
    if (d.energy < .006 && target === 0) { d.energy = 0; clearCharge(); return; }
    const hz = 3.5 + 14 * d.energy + 2.8 * p, amp = .3 + 7.7 * Math.pow(d.energy, 1.15);
    d.phase += Math.PI * 2 * hz * dt;
    const x = Math.sin(d.phase) * amp, y = Math.sin(d.phase * 1.12 + .6) * amp * .78;
    launcher.classList.toggle('is-charging', d.energy > .025);
    launcher.style.setProperty('--ask-jx', x.toFixed(2) + 'px');
    launcher.style.setProperty('--ask-jy', y.toFixed(2) + 'px');
    launcher.style.setProperty('--ask-jr', (Math.sin(d.phase) * d.energy * 5).toFixed(2) + 'deg');
    launcher.style.setProperty('--ask-energy', d.energy.toFixed(3));
    launcher.style.setProperty('--ask-hz', hz.toFixed(2));
    launcher.style.setProperty('--ask-amplitude', amp.toFixed(2));
    launcher.style.setProperty('--ask-sx', (1 - d.energy * .08).toFixed(3));
    launcher.style.setProperty('--ask-sy', (1 - d.energy * .08).toFixed(3));
    chargeRaf = requestAnimationFrame(chargeFrame);
  }
  function senseCharge(rawX, rawY, L) {
    if (!drag || reduced.matches) return;
    const x = rawX < M ? M-rawX : rawX > M+L.x ? M+L.x-rawX : 0;
    const y = rawY < M ? M-rawY : rawY > M+L.y ? M+L.y-rawY : 0;
    // Both edges must be pressed: a plain edge drag stays normal.
    const p = x && y ? clamp(Math.min(Math.abs(x),Math.abs(y)) / 30, 0, 1) : 0;
    drag.pressure = p;
    if (p > .035) { drag.corner = {x: Math.sign(x), y: Math.sign(y)}; }
    if ((p || drag.energy) && !chargeRaf) chargeRaf = requestAnimationFrame(chargeFrame);
  }
  const dockX = L => pos.x + size() / 2 < vw() / 2 ? M : M + L.x;
  const settle = () => { const L = lim(); stopMotion(); put(dockX(L), clamp(pos.y, M, M + L.y)); save(); };
  function throwLauncher(vx, vy) {
    stopMotion();
    if (reduced.matches) { settle(); return; }
    // Pixel/second velocities from recent pointer samples, not a canned tween.
    const speed = Math.hypot(vx, vy), scale = Math.min(1, 2800 / Math.max(speed, 1));
    vx *= scale; vy *= scale;
    let x = pos.x, y = pos.y, elapsed = 0, prev = performance.now();
    let target = null, sx = 1, sy = 1;
    launcher.classList.add('is-flight');
    const tick = now => {
      const dt = Math.min(0.035, (now - prev) / 1000);
      prev = now; elapsed += dt;
      const L = lim(), maxX = M + L.x, maxY = M + L.y;
      // Small substeps make spring/collision behavior consistent across refresh rates.
      const steps = Math.max(1, Math.ceil(dt / (1/120))), h = dt / steps;
      let bang = 0, nx = 0, ny = 0; // strongest wall impact this frame, for the mascot only
      for (let i = 0; i < steps; i++) {
        if (target === null && (Math.hypot(vx, vy) < 115 || elapsed > 1.05)) {
          target = x + size() / 2 < vw() / 2 ? M : maxX;
        }
        if (target === null) vx *= Math.exp(-2.9 * h);
        else vx += ((target - x) * 135 - vx * 22) * h;
        vy *= Math.exp(-(target === null ? 2.9 : 6.5) * h);
        x += vx * h; y += vy * h;
        if (x < M || x > maxX) {
          const hit = Math.abs(vx); if (hit > bang) { bang = hit; nx = x < M ? -1 : 1; ny = 0; }
          x = clamp(x, M, maxX);
          vx = -vx * (target === null ? 0.64 : 0.16);
          if (hit > 160) { sx = 1 - Math.min(.22, hit / 7500); sy = 1 + Math.min(.14, hit / 11000); }
        }
        if (y < M || y > maxY) {
          const hit = Math.abs(vy); if (hit > bang) { bang = hit; nx = 0; ny = y < M ? -1 : 1; }
          y = clamp(y, M, maxY); vy = -vy * .57;
          if (hit > 160) { sy = 1 - Math.min(.22, hit / 7500); sx = 1 + Math.min(.14, hit / 11000); }
        }
        sx += (1 - sx) * (1 - Math.exp(-15 * h)); sy += (1 - sy) * (1 - Math.exp(-15 * h));
      }
      put(x, y);
      if (bang) mascot.collide(bang, nx, ny);
      launcher.style.setProperty('--ask-sx', sx.toFixed(4)); launcher.style.setProperty('--ask-sy', sy.toFixed(4));
      if ((target !== null && Math.abs(x - target) < .65 && Math.hypot(vx, vy) < 8) || elapsed > 3.2) {
        put(target ?? dockX(L), y); stopMotion(); save(); return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  fromFractions(); launcher.dataset.ready = '1';
  launcher.addEventListener('pointerdown', e => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    stopMotion(); clearCharge(); justDragged = false;
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false, energy: 0, pressure: 0, phase: 0, chargeTime: 0, corner: null,
      samples: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
    launcher.setPointerCapture(e.pointerId);
  });
  launcher.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.moved = true; launcher.classList.add('dragging'); mascot.dragStart();
    }
    const events = e.getCoalescedEvents?.() || [];
    for (const ev of events.length ? events : [e]) drag.samples.push({ x: ev.clientX, y: ev.clientY, t: ev.timeStamp });
    drag.samples = drag.samples.filter(s => e.timeStamp - s.t < 125).slice(-18);
    const L = lim(); const rawX=drag.ox+dx,rawY=drag.oy+dy; put(clamp(rawX,M,M+L.x),clamp(rawY,M,M+L.y)); senseCharge(rawX,rawY,L);
    const a = drag.samples[0], b = drag.samples.at(-1);
    if (b.t - a.t > 8) mascot.dragMove((b.x - a.x) * 1000 / (b.t - a.t));
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; clearCharge();
    try { launcher.releasePointerCapture(e.pointerId); } catch {}
    if (!d.moved) return;
    justDragged = true;
    launcher.classList.remove('dragging'); mascot.dragEnd();
    const last = d.samples.at(-1), first = d.samples.find(s => last && last.t - s.t >= 24);
    const moving = e.type === 'pointerup' && last && first && e.timeStamp - last.t < 90;
    const secs = moving ? (last.t - first.t) / 1000 : 1;
    if (e.type === 'pointerup' && d.corner && d.pressure > .035 && d.energy > .055 && !reduced.matches) {
      // Stored energy is converted to speed. Direction points away from the loaded corner.
      const speed = 420 + 2060 * Math.sqrt(d.energy);
      throwLauncher(d.corner.x * speed * Math.SQRT1_2, d.corner.y * speed * Math.SQRT1_2);
    } else throwLauncher(moving ? (last.x - first.x) / secs : 0, moving ? (last.y - first.y) / secs : 0);
  };
  launcher.addEventListener('pointerup', endDrag);
  launcher.addEventListener('pointercancel', endDrag);
  launcher.addEventListener('lostpointercapture', endDrag);
  launcher.addEventListener('keydown', e => {
    const k = e.shiftKey ? 64 : 24, d = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, -k], ArrowDown: [0, k] }[e.key];
    if (!d) return;
    e.preventDefault(); stopMotion(); justDragged = false; const L = lim();
    put(clamp(pos.x + d[0], M, M + L.x), clamp(pos.y + d[1], M, M + L.y)); save();
  });
  reduced.addEventListener('change', () => { if (reduced.matches) { clearCharge(); if (drag) drag.energy=drag.pressure=0; if (raf) settle(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearCharge(); if (drag) drag.energy=drag.pressure=0; if (raf) settle(); } });

  /* ----- the panel opens out of the circle, on whichever side has room ----- */
  const place = () => {
    const vw = innerWidth, vh = innerHeight, s = size();
    const { x, y } = pos;
    const cx = x + s / 2, cy = y + s / 2;
    let w, h, left, top;
    if (vw <= 640) { // bottom sheet; follows the visible area when the keyboard opens
      const vv = window.visualViewport, seen = vv ? vv.height : vh;
      w = document.documentElement.clientWidth; h = seen < 500 ? seen - 8 : Math.round(Math.min(seen * .72, 620));
      left = 0; top = (vv ? vv.offsetTop : 0) + seen - h;
    }
    else {
      w = Math.min(420, vw - 32); h = Math.min(660, vh - 32);
      left = clamp(cx > vw / 2 ? x + s - w : x, 16, vw - w - 16);
      top = clamp(cy > vh / 2 ? y + s - h : y, 16, vh - h - 16);
    }
    Object.assign(panel.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px' });
    const ox = cx - left, oy = cy - top;
    panel.style.setProperty('--ox', ox + 'px'); panel.style.setProperty('--oy', oy + 'px');
    panel.style.setProperty('--r', Math.ceil(Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy))) + 90 + 'px'); // farthest corner, so the reveal takes the whole transition
  };
  const setOpen = open => {
    if (open) {
      stopMotion();
      // set the circle's origin first, without animating it, so the reveal grows out of the button
      panel.style.transition = 'none'; place(); void panel.offsetWidth; panel.style.transition = '';
    }
    document.body.classList.toggle('chat-open', open);
    panel.inert = !open; panel.setAttribute('aria-hidden', String(!open));
    launcher.setAttribute('aria-expanded', String(open));
    if (open) { if (matchMedia('(pointer:fine)').matches) setTimeout(() => input.focus({ preventScroll: true }), 450); }
    else launcher.focus({ preventScroll: true });
    mascot.setChat(open);
    if (open && convo.length === 1) msgs.scrollTop = 0; // first visit: show the whole welcome
  };
  panel.inert = true;
  // Phone sheet: tap the dimmed page or swipe the header down to close.
  const scrim = document.createElement('div'); scrim.className = 'chat-scrim'; panel.before(scrim);
  scrim.addEventListener('click', () => setOpen(false));
  const head = panel.querySelector('.chat-head'); let pull = null;
  head.addEventListener('touchstart', e => { pull = e.touches[0].clientY; }, { passive: true });
  head.addEventListener('touchend', e => { if (pull !== null && innerWidth <= 640 && e.changedTouches[0].clientY - pull > 60) setOpen(false); pull = null; }, { passive: true });
  const follow = () => { if (document.body.classList.contains('chat-open') && innerWidth <= 640) place(); };
  window.visualViewport?.addEventListener('resize', follow);
  window.visualViewport?.addEventListener('scroll', follow);
  addEventListener('resize', () => { stopMotion(); clearCharge(); if (drag) { drag = null; launcher.classList.remove('dragging'); mascot.dragEnd(); } fromFractions(); if (document.body.classList.contains('chat-open')) place(); });
  launcher.addEventListener('click', e => { if (justDragged && e.detail !== 0) { justDragged = false; return; } justDragged = false; setOpen(true); });
  closeBtn.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('chat-open')) setOpen(false); });
  // This script persists through Astro navigation. Reset only the Ask preference.
  const enableReset = () => {
    const button = document.querySelector('[data-reset-ask]');
    if (!button) return;
    button.hidden = false;
    button.onclick = () => {
      stopMotion(); clearCharge();
      at = { fx: 1, fy: 1 };
      fromFractions();
      const status = document.getElementById('reset-result');
      try {
        localStorage.removeItem('ctrldone-chat');
        status.textContent = 'Ask is back in the bottom right. Its saved position is cleared.';
      } catch {
        status.textContent = 'Ask has moved. Your browser blocked access to saved settings.';
      }
    };
  };
  enableReset();
  document.addEventListener('astro:page-load', enableReset);
  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; send(v); input.focus(); });
  input.addEventListener('input', () => { if (input.value.length === 1) mascot.react('asking'); });
  const stage = $('.m-stage');
  $('.m-poke').addEventListener('click', () => {
    mascot.react('poke');
    stage.classList.remove('is-hop'); void stage.offsetWidth; stage.classList.add('is-hop');
  });
  stage.addEventListener('animationend', e => { if (e.animationName === 'm-hop') stage.classList.remove('is-hop'); });
  root.querySelectorAll('[data-prompt]').forEach(b => b.addEventListener('click', () => send(b.dataset.prompt)));

  add('assistant', COPY[(navigator.language || '').toLowerCase().startsWith('ar') ? 'ar' : 'en'].welcome);
}
