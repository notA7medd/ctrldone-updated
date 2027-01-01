import gsap from '../vendor/gsap/index.js';

// Keep the page in ordinary document flow. The plate and the travelling mark
// have independent clocks so the Home reveal can overlap the last movement.
export function mountOpening(beginHome) {
  const root = document.documentElement;
  const screen = document.querySelector('[data-opening]');
  const dock = document.querySelector('.site-header .logo .ctrl-mark');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!screen || !dock || !root.dataset.curtain || reduced.matches ||
      location.hash || window.scrollY > 2 || document.hidden) {
    delete root.dataset.curtain;
    beginHome();
    return () => {};
  }

  const events = new AbortController();
  const listen = (el,name,fn) => el.addEventListener(name,fn,{signal:events.signal,passive:true});
  const one = selector => screen.querySelector(selector);
  const actor = one('.opening-travel'), runner = one('.opening-runner');
  const key = one('.ctrl-base'), top = one('.ctrl-top'), arrow = one('.ctrl-arrow');
  const title = one('.ctrl-done'), letters = Array.from(title.querySelectorAll('.ctrl-letter'));
  const period = one('.ctrl-period'), sheet = one('.opening-paper');
  const unit = parseFloat(getComputedStyle(one('.opening-stage')).fontSize);
  const width = innerWidth, height = innerHeight;
  let tl, finished = false, started = false;
  const start = () => {
    if(started)return;
    started = true;
    beginHome();
  };
  const fallback = window.setTimeout(()=>end(),5800);
  function end(unmount=false) {
    if(finished)return;
    finished=true;
    window.clearTimeout(fallback);
    events.abort();
    tl?.kill();
    delete root.dataset.curtain;
    dock.parentElement.style.removeProperty('opacity');
    screen.style.removeProperty('opacity');
    if(!unmount)start();
  }
  // A scroll, a tap or keyboard navigation always takes priority. No intercepts
  // on wheel, pointer or keyboard events and no scroll-lock to unwind.
  const skip=()=>end();
  for (const name of ['wheel','touchstart','pointerdown','keydown','pagehide'])
    listen(window,name,skip);
  listen(window,'scroll',()=>{if(scrollY>2)end()});
  listen(window,'resize',()=>{
    // Ignore the scrollbar gutter and mobile browser chrome settling.
    if(Math.abs(width-innerWidth)>22 || Math.abs(height-innerHeight)>128)end()
  });
  listen(document,'visibilitychange',()=>{if(document.hidden)end()});
  listen(reduced,'change',skip);
  listen(document,'astro:before-preparation',skip);

  function run() {
    if (finished)return;
    if (!root.dataset.curtain || document.hidden || scrollY>2) {end();return;}
    root.dataset.curtain='playing';
    const box=actor.getBoundingClientRect();
    // Measure again just before flight, after scrollbars and local fonts settle.
    const destination=()=>{
      const spot=dock.getBoundingClientRect();
      const frame=one('.opening-stage');
      const stage=frame.getBoundingClientRect();
      // Keep the same origin during flight even if a scrollbar appears.
      Object.assign(frame.style,{position:'absolute',left:stage.left+'px',top:stage.top+'px',
        width:stage.width+'px',height:stage.height+'px',fontSize:getComputedStyle(frame).fontSize});
      return {x:spot.left+spot.width/2-stage.left-stage.width/2,
        y:spot.top+spot.height/2-stage.top-stage.height/2,scale:spot.width / stage.width};
    };
    let target;
    const fromCenter=(box.width-key.offsetWidth)*.5;
    const approach=Math.min(unit*2.98,width*.321);
    const lift=Math.min(unit*1.47,height*.184);
    const echoes=screen.querySelectorAll('.opening-echo');
    // All settling offsets are proportional to the key, including the inset
    // under the cap. The pointer travels with the key face.
    gsap.set(runner,{x:fromCenter,xPercent:0});
    gsap.set(key,{transformPerspective:unit*8,opacity:.28,y:-.43*unit,
      rotationX:18,rotation:-7,scale:.86});
    gsap.set([letters,period],{opacity:0});
    gsap.set(arrow,{x:approach,y:lift,opacity:0,rotation:-13,scale:.72});
    tl=gsap.timeline({defaults:{ease:'power3.out'},paused:true,onComplete:()=>end()});

    // Drop, slight compression, settle. The pointer follows a separate arc.
    tl.to(key,{opacity:1,duration:.25},0)
      .to(key,{y:0,rotationX:0,rotation:0,scale:1,duration:.68,ease:'back.out(1.48)'},0)
      .to(arrow,{opacity:1,scale:1,duration:.29},.23)
      .to(arrow,{x:0,duration:.77,ease:'power2.inOut'},.23)
      .to(arrow,{y:0,rotation:3,duration:.64,ease:'power2.inOut'},.36)
      .to(top,{y:unit*.125,scaleX:1.022,scaleY:.969,rotationX:-4,
        transformPerspective:unit*7,duration:.135,ease:'power2.in'},1.005)
      .to(arrow,{scale:.83,rotation:0,duration:.14,ease:'power2.in'},1)
      .to(key,{scaleY:.954,scaleX:1.014,y:unit*.012,duration:.105,ease:'power2.in'},1.035)
      .to(key,{'--lit':1,duration:.08},1.085)
      .to(one('.ctrl-spill'),{opacity:1,scaleX:1.25,duration:.17},1.07)
      .fromTo(one('.ctrl-ring'),{scale:.06,opacity:.92},
        {scale:1.14,opacity:0,duration:.48,ease:'power2.out'},1.115)
      .to(one('.opening-pool'),{opacity:.9,duration:.31},1.09)
      .to(one('.opening-pool'),{opacity:0,duration:1.1},1.42);
    echoes.forEach((el,i)=>{
      const at=1.12+i*.103;
      tl.fromTo(el,{scale:.035,opacity:0},{scale:1.15,duration:1.42,ease:'power2.out'},at)
        .to(el,{opacity:i ? .18 : .39,duration:.17},at)
        .to(el,{opacity:0,duration:.92,ease:'power1.out'},at+.17);
    });

    // Release the spring and typeset the word with the energy of the strike.
    tl.to(key,{scale:1,y:0,duration:.46,ease:'elastic.out(1,.5)'},1.226)
      .to(top,{y:0,rotationX:0,scale:1,duration:.46,ease:'elastic.out(1,.5)'},1.226)
      .to(arrow,{scale:1.025,rotation:7,duration:.2},1.225)
      .to(arrow,{y:unit*.8,x:unit*.76,rotation:18,duration:.47,ease:'power2.in'},1.335)
      .to(arrow,{opacity:0,scale:.65,duration:.29,ease:'power2.inOut'},1.38)
      .to(one('.ctrl-spill'),{opacity:0,duration:.49},1.31)
      .to(runner,{x:0,duration:.63,ease:'power3.inOut'},1.237)
      .fromTo(letters,{xPercent:-44,yPercent:30,opacity:0,rotationX:-59,scale:.89},
        {xPercent:0,yPercent:0,rotationX:0,opacity:1,scale:1,stagger:.054,duration:.46,ease:'back.out(1.33)'},1.362)
      .fromTo(period,{opacity:0,scale:0,y:-unit*.14},
        {opacity:1,scale:1,y:0,duration:.38,ease:'back.out(2.6)'},1.664)
      .to(key,{'--lit':0,duration:.37},1.91);

    // Slogan: first line with the key press, second with "done", then a beat to read it.
    const HOLD=1;
    const [vision,done]=screen.querySelectorAll('.opening-slogan .slogan>span');
    const rise={opacity:0,y:14},land={opacity:1,y:0,duration:.46,ease:'back.out(1.5)'};
    tl.fromTo(vision,rise,land,1.1).fromTo(done,rise,land,1.62)
      .to(one('.opening-slogan'),{opacity:0,y:-10,duration:.3,ease:'power2.in'},1.85+HOLD);

    // Fit the travelling wordmark to the measured header. Crossfade only when
    // the two silhouettes coincide. There is no intermediate route or reload.
    tl.call(start,[],1.995+HOLD)
      .to(actor,{scale:1.032,duration:.23,ease:'sine.inOut'},1.887+HOLD)
      .to(sheet,{opacity:0,duration:.91,ease:'sine.inOut'},2.045+HOLD)
      .call(()=>{target=destination()},[],2.08+HOLD)
      .to(actor,{x:()=>target.x,scale:()=>target.scale,duration:.978,ease:'power3.inOut'},2.085+HOLD)
      .to(actor,{y:()=>target.y,duration:.93,ease:'power2.inOut'},2.098+HOLD)
      .call(()=>{
        root.dataset.curtain='crossfade';
        dock.parentElement.style.opacity='0';
      },[],2.94+HOLD)
      .to(dock.parentElement,{opacity:1,duration:.135,ease:'sine.inOut'},2.94+HOLD)
      .to(actor,{opacity:0,duration:.135,ease:'sine.inOut'},2.94+HOLD);
    if(width<741)tl.timeScale(1.085);
    tl.play(0);
  }

  // Never wait on the film, product pictures, or a remote font to reveal Home.
  const font = document.fonts?.load('800 32px Manrope');
  Promise.race([font, new Promise(resolve=>setTimeout(resolve,160))])
    .then(run,run).catch(error=>{end();console.warn('Opening skipped',error)});
  return ()=>end(true);
}
