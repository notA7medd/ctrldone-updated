import gsap from '../vendor/gsap/index.js';

const clamp=x=>Math.min(1,Math.max(0,x));
function ease(a,b,x){
 const t=clamp((x-a)/(b-a));
 return t*t*(3-2*t);
}


export function mountWork(){
 const root=document.querySelector('#folio');
 if(!root)return ()=>{};
 const $=sel=>root.querySelector(sel),all=sel=>[...root.querySelectorAll(sel)];
 const controller=new AbortController();
 const on=(el,name,fn)=>el.addEventListener(name,fn,{signal:controller.signal,passive:true});
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 const pause=$('.freeze');
 const chapters=all('.chapter').map(el=>({el,id:el.id,scene:el.querySelector('.work-scene'),p:0,goal:0,visible:false,elapsed:0,cache:-1}));
 const intro=$('.work-intro');
 let frozen=false,reduced=preference.matches,raf=0,then=0,dirty=true,resized=true,introActive=false;
 let start,idle;
 // All the chapters use a one-unit playhead. There are no visibility callbacks
 // in the timelines. The same position yields the same frame in either direction.
 const ctx=gsap.context(()=>{
   const letters=all('.cut-type i'),snaps=all('.snap');
   start=gsap.timeline({paused:true}).from(letters,{yPercent:34,scaleY:.78,rotation:5,ease:'power4.out',duration:1.08,stagger:.036});
   if(document.documentElement.dataset.passing)start.time(.59,true);
   idle=gsap.timeline({repeat:-1,paused:true,delay:1.5});
   idle.to(letters,{yPercent:-6,scaleY:1.045,repeat:1,yoyo:true,stagger:.053,duration:.53,ease:'sine.inOut'},1.8);
   snaps.forEach((el,i)=>{
    const r=[-14,14,-3];

    idle.to(el,{yPercent:i===2?-8:3,rotation:r[i]*1.6,duration:2.9,ease:'sine.inOut'},0)
     .to(el,{yPercent:0,rotation:r[i],duration:2.9,ease:'sine.inOut'},2.9);
   });
   for(const ch of chapters){
    const tl=ch.tl=gsap.timeline({paused:true,defaults:{ease:'power2.inOut',immediateRender:false}});
    const at=s=>ch.el.querySelector(s),many=s=>[...ch.el.querySelectorAll(s)];
    tl.to({u:0},{u:1,duration:1},0);
    tl.fromTo(at('.work-copy'),{y:55},{y:-3,duration:.57},0);
    tl.fromTo(at('h2'),{scale:.945,transformOrigin:'left center'},{scale:1,duration:.53},.01);
    tl.fromTo(at('.narrative'),{y:17},{y:0,duration:.45},.14);
   }
 },root);
 function transport(){
   const calm=frozen||reduced;
   root.classList.toggle('stopped',calm);
   pause.setAttribute('aria-pressed',String(calm));pause.title=calm?'Play motion':'Pause motion';pause.setAttribute('aria-label',pause.title);
   if(calm)start.progress(1).pause();
   const halt=calm||document.hidden||!introActive;
   if(start.progress()!==1)start.paused(halt);
   idle.paused(halt);
 }
 function measure(){
   const vh=innerHeight;
   const seen=intro.getBoundingClientRect().bottom>0;
   if(seen!==introActive){introActive=seen;transport()}
   for(const ch of chapters){
    const rect=ch.el.getBoundingClientRect(),vis=!ch.el.hidden&&rect.bottom>0&&rect.top<vh;
    const arriving=!ch.visible&&vis;
    ch.visible=vis;
    // Short screens still get the whole story before the tall panel scrolls away.
    ch.goal=clamp((vh*.97-rect.top)/(vh*1.23));
    if(arriving||!vis)ch.p=ch.goal;

   }
   for(const ch of chapters)ch.el.classList.toggle('in-frame',ch.visible);
   dirty=false;
 }
 function tick(now){
   raf=0;if(document.hidden)return;
   const dt=Math.min(.05,Math.max(0,(now-(then||now-16))*.001));then=now;
   if(dirty)measure();
   let running=false;
   for(const ch of chapters){
    if(!ch.visible)continue;
    const stop=frozen||reduced;
    if(!stop)ch.elapsed+=dt;
    ch.p+=(ch.goal-ch.p)*(1-Math.exp(-dt*14));
    if(Math.abs(ch.p-ch.goal)<.0001)ch.p=ch.goal;
    const p=stop ? .87 : ch.p;
    const change=Math.abs(ch.cache-p)>.00001||resized;
    if(change){ch.tl.progress(p);ch.cache=p}
    if(change){
      const edge=stop?0:(1-ease(.06,.61,p))*(innerWidth<=780?4.6:10);
      ch.scene.style.setProperty('--edge',edge+'svh');
    }
    if(!stop&&ch.p!==ch.goal)running=true;
   }
   resized=false;
   if(running)wake();
 }
 function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
 const scroll=()=>{dirty=true;wake()};
 const resize=()=>{resized=true;for(const ch of chapters)ch.resizeCanvas=true;scroll()};
 const observer=new ResizeObserver(resize);observer.observe(root);
 on(window,'scroll',scroll);on(window,'resize',resize);
 on(pause,'click',()=>{frozen=!frozen;transport();resize()});
 on(preference,'change',()=>{reduced=preference.matches;transport();resize()});
 on(document,'visibilitychange',()=>{then=0;transport();scroll()});
 transport();tick(performance.now());
 return ()=>{cancelAnimationFrame(raf);controller.abort();observer.disconnect();ctx.revert()};
}
