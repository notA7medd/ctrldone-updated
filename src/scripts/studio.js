import {mountCoffee} from './coffee-model.js';
import gsap from '../vendor/gsap/index.js';
import {initHero} from './hero.js';
import {cityFilm} from './city.js';
import {patterns} from './patterns.js';
import {moments} from './moments.js';

const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
export function initStudio(root=document.querySelector('main')){
 const find=(s,el=root)=>el.querySelector(s),list=(s,el=root)=>[...el.querySelectorAll(s)];
 const intro=find('.intro-scene'),method=find('[data-method]'),closing=find('[data-close]'),feature=find('.store-inner');
 if(!intro&&!method&&!closing&&!find('.story-pair')&&!find('.about-book'))return patterns(root);
 const ctl=new AbortController(),on=(el,k,fn)=>el.addEventListener(k,fn,{passive:true,signal:ctl.signal});
 const rm=matchMedia('(prefers-reduced-motion: reduce)'),reduced=rm.matches;
 const timelines=[],cleanup=[],visible=new Set(),play=(animation,el)=>{animation.pause();timelines.push([animation,el]);};
 let wordMotion,paused=false,frame=0,lastStep=-1,production;
 function sync(){
  timelines.forEach(([tl,el])=>tl.paused(!visible.has(el)||document.hidden||(paused&&el===intro)));
 }
 const observer=new IntersectionObserver(entries=>{
   entries.forEach(e=>{
     if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target);
     e.target.classList.toggle('in-shot',e.isIntersecting);
   });sync()
 },{rootMargin:'0px'});
 if(intro){
   const pause=find('.stop-motion');on(pause,'click',()=>{
    paused=!paused; production.settle?.();
    pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Play motion':'Pause motion');sync()
   });
 }
 const stages=list('.sheet'),steps=list('.chapters li'),stage=find('.model');
 const context=gsap.context(()=>{
  production=moments(root,intro,play,observer,cleanup,on,reduced);
  if(reduced)return;
  if(closing){
   const chars=list('h2 i',closing),button=find('.roundlink',closing);
   const idle=gsap.timeline({repeat:-1,repeatDelay:1.7});
   idle.to(chars,{keyframes:[{rotation:-5,scaleY:1.07,yPercent:-10,duration:.42,ease:'sine.inOut'},{rotation:0,scaleY:1,yPercent:0,duration:.75,ease:'power3.out'}],stagger:.078})
    .to(button,{scale:1.055,y:-6,duration:.49,ease:'power2.out'},.43)
    .to(button,{scale:1,y:0,duration:.85,ease:'elastic.out(1,.6)'},.92);
   play(idle,closing)
  }
  if(method){
   const chars=list('h2 span',method);
   const bounce=gsap.timeline({repeat:-1,repeatDelay:1.8});
   bounce.to(chars,{display:'inline-block',scale:1.5,y:-9,duration:.4,ease:'power2.out'}).to(chars,{scale:1,y:0,duration:.9,ease:'elastic.out(1,.4)'});
   play(bounce,method)
  }
 },root);
 const coffeeField=find('.playfield[data-pattern="web"]');
 if(coffeeField)cleanup.push(mountCoffee(coffeeField,null,()=>false,reduced,on,()=>production.sceneTime?.(coffeeField)??0));
 if(intro)cleanup.push(mountCoffee(intro,production.beat,()=>paused,reduced,on));
 // The smaller packs share the hero renderer, including when chapters are
 // inserted later by service-scroll. Only render the current Home slide.
 for(const pack of list('.compact-pack')){
   const panel=pack.closest('.playfield,.vignette');
   const field=pack.closest('.playfield');
   if(field)cleanup.push(mountCoffee(field,null,()=>false,reduced,on,()=>production.sceneTime?.(field)??0));
   else if(intro&&!reduced){
     const slide=list('.hero-frames .vignette').indexOf(panel);
     cleanup.push(mountCoffee(panel,()=>production.beat()-slide,()=>paused,false,on));
   }
 }
 if(intro)cleanup.push(initHero(intro,production.beat,()=>paused));
 cleanup.push(patterns(root,production.beat,()=>paused),cityFilm(root));
 timelines.forEach(([,el])=>observer.observe(el));on(document,'visibilitychange',sync);
 const surge=list('[data-surge]'),merch=list('.merch span');
 function sample(){
  frame=0;const h=innerHeight;
  if(method){
   const at=h*.55;
   const rects=steps.map(li=>li.getBoundingClientRect());
   const start=rects[0].top+rects[0].height*.5,delta=rects.at(-1).top+rects.at(-1).height*.5-start;
   let p=clamp((at-start)/Math.max(1,delta));
   // Pinned phone layout: steps share one spot, so progress follows the section's own scroll.
   if(matchMedia('(max-width:740px) and (min-height:600px)').matches){
    const rail=method.querySelector('.method-rail'),top=parseFloat(getComputedStyle(rail).top)||0;
    const box=method.getBoundingClientRect();
    p=clamp((top-box.top)/Math.max(1,box.height-rail.offsetHeight-method.querySelector('.chapters').offsetHeight));
   }
   const idx=Math.round(p*(steps.length-1));
   stage.style.setProperty('--progress',(.09+.91*p).toFixed(3));
   if(lastStep!==idx){
    if(!reduced&&lastStep!==-1){
     wordMotion?.kill();
     const dir=idx>lastStep?1:-1;
     wordMotion=gsap.fromTo(list('#method-title i',method),{yPercent:dir*14,rotationX:-dir*35},{yPercent:0,rotationX:0,ease:'back.out(1.5)',duration:.77,stagger:{each:.08,from:dir>0?'start':'end'}});
    }
    lastStep=idx;
    steps.forEach((li,i)=>{li.classList.toggle('current',i===idx);stages[i].classList.toggle('active',i===idx);li.setAttribute('aria-current',i===idx?'step':'false')})
   }
  }
  if(reduced)return;
  if(intro){
   const r=intro.getBoundingClientRect(),aim=clamp(-r.top/r.height);
   if(!paused) find('.kinetic').style.transform='translateY('+(aim*17)+'%) scale('+(1-.065*aim)+')';
  }
  production.sample(h);
  if(feature){
    const r=feature.getBoundingClientRect();const p=clamp((h-r.top)/(h+r.height));const k=.5-.5*Math.cos(Math.PI*p);
    merch.forEach((el,i)=>{
     const dir=i===1?-1:1;
     el.style.transform=i===0
       ? 'translateY('+(17-k*17)+'%) rotate('+(-13+k*15)+'deg) scale('+(1.02+.16*k)+')'
       : 'translate('+dir*(48+54*k)+'%,'+(-25+29*k+dir*4)+'%) rotate('+dir*(10+22*k)+'deg) scale(' +(.84+.18*k)+')'
    })
  }
  surge.forEach(el=>{
    const p=clamp((h-el.getBoundingClientRect().top)/(.38*h));
    el.style.transformOrigin='left center';el.style.transform='translateY('+(1-p)*18+'px) scale('+(1-(1-p)*.06)+')'
  });
  if(closing){
   const rect=closing.getBoundingClientRect(),p=clamp((h-rect.top)/Math.max(1,rect.height));
   closing.style.setProperty('--drift',p.toFixed(3));
   const h2=find('h2',closing);h2.style.transformOrigin='left center';
   h2.style.transform='translate3d('+((1-p)*-3)+'%,0,0) scale('+(.84+.16*p)+') rotate('+(-3*(1-p))+'deg)'
  }
 }
 const update=()=>{if(!frame)frame=requestAnimationFrame(sample)};
 on(window,'scroll',update);on(window,'resize',update);sample();sync();
 return ()=>{ctl.abort();cancelAnimationFrame(frame);observer.disconnect();cleanup.forEach(fn=>fn());wordMotion?.kill();context.revert()}
}
