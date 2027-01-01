import {clamp,profiles,prefersReduced} from './tokens.js';
export function initSmoothScroll(clock){
  const mq=matchMedia('(hover:hover) and (pointer:fine)');
  const rm=matchMedia('(prefers-reduced-motion: reduce)');
  const ctl=new AbortController(), opts={signal:ctl.signal};
  let enabled=false,moving=false,target=0,pos=0,written=0,rate=15;
  const limit=()=>Math.max(0,document.documentElement.scrollHeight-innerHeight);
  const sync=()=>{pos=target=written=scrollY;moving=false;clock.remove(tick)};
  function tick(dt){
    if(!enabled||document.hidden||prefersReduced()){sync();return false}
    target=clamp(target,0,limit());
    pos+=(target-pos)*(1-Math.exp(-rate*dt));
    if(Math.abs(target-pos)<.65)pos=target;
    written=pos;window.scrollTo({top:pos,behavior:'instant'});
    if(pos===target){moving=false;return false}
    return true;
  }
  function onPreference(){
    enabled=mq.matches&&!rm.matches;
    document.documentElement.classList.toggle('q-smooth',enabled);
    if(!enabled)sync();
  }
  function nested(node,dy){
    for(let el=node instanceof Element?node:node?.parentElement;el&&el!==document.body;el=el.parentElement){
      if(el.matches('[data-scroll-native], .chat-panel, .nav, input, textarea, select, [contenteditable]'))return true;
      if(el.scrollHeight>el.clientHeight+2&&/auto|scroll/.test(getComputedStyle(el).overflowY)){
        if(dy<0?el.scrollTop>0:el.scrollTop+el.clientHeight<el.scrollHeight-2)return true;
      }
    }
    return false;
  }
  function wheel(e){
    if(!enabled||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||document.body.classList.contains('menu-open')||document.querySelector('.chat-launcher.dragging'))return;
    const unit=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1,dy=e.deltaY*unit;
    if(!dy||Math.abs(e.deltaX)>Math.abs(e.deltaY)||nested(e.target,dy))return;
    // Reverse direction immediately; do not spend the new wheel delta cancelling queued momentum.
    const reversing=moving && Math.sign(dy)!==Math.sign(target-scrollY) && Math.abs(target-scrollY)>2;
    if(reversing){pos=written=scrollY;target=scrollY;}
    const next=clamp((moving?target:scrollY)+dy,0,limit());
    if(!moving&&Math.abs(next-scrollY)<.5)return;
    e.preventDefault();
    const profile=document.querySelector('[data-context="lab"]')?.dataset.profile||'balanced';
    rate=3/(profiles[profile]?.scroll/1000||.2);
    if(!moving){pos=scrollY;written=pos;moving=true}
    target=next;clock.add(tick);
  }
  addEventListener('wheel',wheel,{...opts,passive:false});
  addEventListener('scroll',()=>{if(moving&&Math.abs(scrollY-written)>2.5)sync()},{...opts,passive:true});
  for(const event of ['pointerdown','keydown','touchstart','resize'])addEventListener(event,sync,{...opts,passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)sync()},opts);
  mq.addEventListener('change',onPreference,opts);rm.addEventListener('change',onPreference,opts);
  onPreference();sync();
  return()=>{ctl.abort();sync();document.documentElement.classList.remove('q-smooth')};
}
