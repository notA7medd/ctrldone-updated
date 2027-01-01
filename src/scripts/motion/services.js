import {RAMP,applyProfile,clamp} from './tokens.js';
import {animationGroup} from './runtime.js';
import {setupSpringButton} from './spring-button.js';
import {setupDemo} from './demos.js';

// A continuous vertical film. Panels remain in document flow and remain readable.
// The data model retains every demo's last state. Moving backwards never resets it.
export function initServiceExplorer(root,clock){
  const ctl=new AbortController(),{signal}=ctl,opts={signal,passive:true};
  const tabs=[...root.querySelectorAll('[data-service-tab]')],panels=[...root.querySelectorAll('[data-service-panel]')];
  if(!tabs.length)return()=>{};
  const nav=root.querySelector('.q-service-nav'),indicator=root.querySelector('.q-service-indicator');
  const fills=[...root.querySelectorAll('[data-story-fill]')],visuals=panels.map(p=>p.querySelector('[data-enter-visual]'));
  const pill=animationGroup(),rm=matchMedia('(prefers-reduced-motion: reduce)');
  let profile=applyProfile(root,root.dataset.profile||'balanced'),current=-1,destroyed=false;
  const elapsed=panels.map(()=>0),lab=root.dataset.context==='lab',servicePage=root.dataset.context==='services';
  const demos=panels.map(p=>setupDemo(p.querySelector('[data-demo]'),()=>profile,signal,clock));
  const springs=panels.map(p=>setupSpringButton(p.querySelector('[data-spring-button]'),clock,()=>profile,signal));
  const wake=()=>{if(!destroyed)clock.add(tick)};
  function place(animate=false){
    if(destroyed||current<0)return;
    const tab=tabs[current],old=indicator.getBoundingClientRect();
    pill.cancel();
    const x=tab.offsetLeft,y=tab.offsetTop,w=tab.offsetWidth,h=tab.offsetHeight;
    indicator.style.width=w+'px';indicator.style.height=h+'px';indicator.style.transform=`translate3d(${x}px,${y}px,0)`;
    if(animate&&!rm.matches&&old.width>0){
      const after=indicator.getBoundingClientRect(),dx=old.left-after.left,dy=old.top-after.top;
      if(Math.hypot(dx,dy)>2)pill.play(indicator,[{transform:`translate3d(${x+dx}px,${y+dy}px,0) scale(${old.width/w},${old.height/h})`},{transform:`translate3d(${x}px,${y}px,0) scale(1,1)`}],{duration:profile.switch,easing:RAMP,fill:'both'});
    }
  }
  function select(index,animate=true){
    if(current===index)return;
    const previous=current;
    if(previous>=0 && !demos[previous].manual)demos[previous].stop();
    current=index;
    root.dataset.activeService=tabs[index].dataset.serviceTab;
    tabs.forEach((tab,i)=>{
      if(i===index)tab.setAttribute('aria-current','true');else tab.removeAttribute('aria-current');
      panels[i].toggleAttribute('data-story-active',i===index);
    });
    place(animate);
  }
  function geometry(){
    const vh=innerHeight,top=76; let best=-1,idx=0,progress=0,visible=false;
    visuals.forEach((visual,i)=>{
      const v=visual.getBoundingClientRect(),h=Math.max(1,Math.min(v.height,vh-top));
      const area=Math.max(0,Math.min(v.bottom,vh)-Math.max(v.top,top));
      const score=area/h;
      if(score>best){best=score;idx=i;progress=clamp((vh*.91-v.top)/(h*.85),0,1);visible=score>.18}
    });
    return {idx,progress,visible};
  }
  function tick(dt){
    if(destroyed||document.hidden)return false;
    const g=geometry();
    if(g.visible)select(g.idx);
    if(!g.visible||current<0||rm.matches||document.documentElement.classList.contains('is-loading'))return false;
    const demo=demos[current];if(demo.manual)return false;
    // Scroll drives a speed-ramped entrance; idle completes once; a return keeps the
    // exact last played state, not a blank re-entry animation. No click is required.
    elapsed[current]+=dt*1000;
    const ready=clamp((elapsed[current]-120)/(profile.major*2.3),0,1);
    const target=Math.max(demo.value,ready,g.progress);
    const v=target-demo.value<.003?target:demo.value+(target-demo.value)*(1-Math.exp(-16*dt));
    demo.sample(v>.998?1:v);
    fills.forEach((el,i)=>el.style.transform=`scaleX(${demos[i].value.toFixed(3)})`);
    return demo.value<1;
  }
  function jump(i,{hash=false,focus=false}={}){
    i=(i+tabs.length)%tabs.length;
    if(hash&&servicePage)try{history.replaceState(history.state,'','#'+tabs[i].dataset.serviceTab)}catch{}
    if(focus)tabs[i].focus({preventScroll:true});
    const y=scrollY+panels[i].getBoundingClientRect().top-88;
    window.scrollTo({top:y,behavior:'instant'}); select(i);wake();
  }
  const byHash=()=>servicePage?tabs.findIndex(t=>t.dataset.serviceTab===location.hash.slice(1)):-1;
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>jump(i,{hash:true}),{signal});
    tab.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=i+1;else if(e.key==='ArrowLeft')n=i-1;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();jump(n,{hash:true,focus:true})},{signal});
  });
  addEventListener('scroll',wake,opts);addEventListener('resize',()=>{place();wake()},opts);root.addEventListener('focusout',wake,opts);
  rm.addEventListener('change',()=>{if(rm.matches)demos.forEach(d=>d.stop());wake()},opts);
  document.addEventListener('ctrldone:ready',wake,opts);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clock.remove(tick);demos.forEach(d=>d.stop())}else wake()},opts);
  if(servicePage)addEventListener('hashchange',()=>{const i=byHash();if(i>=0)jump(i)},opts);
  root.classList.add('is-ready','is-film');select(0,false);wake();
  const initial=byHash();
  if(initial>=0)requestAnimationFrame(()=>{if(!destroyed)jump(initial)});
  const observer=new ResizeObserver(()=>{place();wake()});observer.observe(nav);
  document.fonts?.ready.then(()=>{if(!destroyed){place();wake()}});
  if(lab){
    function replay(){if(current>=0){elapsed[current]=0;demos[current].reset();wake()}}
    root.querySelectorAll('[data-profile-choice]').forEach(btn=>btn.addEventListener('click',()=>{
      profile=applyProfile(root,btn.dataset.profileChoice);
      root.querySelectorAll('[data-profile-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      root.querySelector('[data-profile-info]').textContent=`${profile.major}ms major · ${profile.hover}ms hover · ${profile.scroll}ms scroll`;replay();
    },{signal}));
    root.querySelector('[data-replay]').addEventListener('click',replay,{signal});
  }
  return()=>{destroyed=true;ctl.abort();observer.disconnect();clock.remove(tick);pill.cancel();springs.forEach(f=>f());root.classList.remove('is-ready','is-film')};
}
