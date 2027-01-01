import gsap from '../vendor/gsap/index.js';

// Each local animation can play independently in a chapter or inside the Home sequence.
function scene(el) {
 const $=s=>el.querySelector(s), tl=gsap.timeline({defaults:{duration:.85,ease:'power3.out'}});
 const up=(s,at,more={})=>tl.from($(s),{yPercent:18,scale:.91,opacity:0,...more},at);
 if($('.shop-window')){
   tl.from($('.bean-bag'),{yPercent:16,rotation:-7,scale:.75,duration:1.25,ease:'back.out(1.2)'},0)
     .from($('.buy-pointer'),{xPercent:95,yPercent:70,opacity:0},.72)
     .to($('.buy-pointer'),{xPercent:-6,yPercent:-49,ease:'power3.inOut',duration:.75},1.1)
     .to([$('.item-caption b'),$('.buy-pointer')],{scale:.86,repeat:1,yoyo:true,duration:.16},1.81)
     .to($('.buy-pointer'),{opacity:0,yPercent:0,duration:.5},2.28);
   up('.order-note',2.04,{scale:.5,rotation:-9,ease:'back.out(1.55)'});
   tl.from($('.order-note i'),{scale:.3,rotation:40},2.29);
 }else if($('.query')){
   tl.from($('.query b'),{clipPath:'inset(0 100% 0 0)',duration:1.48,ease:'steps(23)'},0);
   up('.search-result',1.15);up('.rank',1.7,{rotation:-36,scale:.5,ease:'back.out(1.6)'});up('.found',2.6)
 }else if($('.dispatch')){
   up('.chat-request',0,{xPercent:14});up('.dispatch',.93,{rotation:5});up('.dispatch i',1.47);
   up('.chat-answer',2.02,{xPercent:-12});up('.reply-mark',2.26,{rotation:-22,ease:'back.out(1.4)'});
 }else if($('.supply')){
   tl.from(el.querySelectorAll('.stock-plot i'),{scaleY:.02,stagger:.21,ease:'power2.inOut',duration:1.06},.2);
   up('.forecast',2,{rotation:17,ease:'back.out(1.22)'});
 }else if($('.permission')){
   up('.staff-line',0);
   tl.from(el.querySelectorAll('.permit'),{xPercent:7,opacity:0,stagger:.35},.45)
    .from($('.permit:not(.deny) i'),{backgroundColor:'#d1d1d4',duration:.52},1.32)
    .from($('.permit:not(.deny) i'),{'--knob':'0cqw',duration:.55,ease:'power3.inOut'},1.29);
   up('.lock-art',1.95,{scale:.4,rotation:-27,ease:'back.out(1.5)'});
 }else if($('.wire')){
   up('.broken',.33);
   tl.from($('.wire-backup'),{strokeDashoffset:1,ease:'power2.inOut',duration:1.6},.75);
   up('.node-cloud',1.48);up('.sent',2.48);
 }
 tl.fromTo($('.set'),{yPercent:.6},{yPercent:-1.35,duration:2.65,repeat:1,yoyo:true,ease:'sine.inOut'},0);
 return tl;
}

export function moments(root,intro,play,observer,cleanup,on,reduced){
 const list=s=>[...root.querySelectorAll(s)],find=s=>root.querySelector(s);
 const cards=list('.mini'),panels=list('.story-pair'),header=find('.chapter-head'),art=find('.hero-frames');
 const page=find('.cairo'),clock=find('.cairo-time');
 if(clock){
   const cairoTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit'});
   const tick=()=>clock.textContent=cairoTime.format(new Date());tick();const timer=setInterval(tick,15000);cleanup.push(()=>clearInterval(timer));
 }
 if(reduced)return {sample(){}};
 [...cards,...panels,...list('.chapter-head,.cairo,.files,.team-copy')].forEach((el,i)=>{observer.observe(el);el.style.setProperty('--lag',(-.52*i)+'s')});
 if(header){
  const entering=!!document.documentElement.dataset.passing;
  const title=entering
    ? {yPercent:7,rotationX:8,stagger:.04,duration:.44}
    : {yPercent:page?18:26,rotationX:page?27:43,stagger:.105,duration:page ? .94 : 1.23};
  const notes=entering
    ? {y:9,scale:.985,stagger:.024,duration:.42}
    : {y:24,scale:.94,stagger:.075,duration:.96};
  gsap.from(list('.book-title span'),{...title,ease:'power3.out'});
  gsap.from(list('.intro-note p,.picture-index a,.place-note'),{...notes,ease:'power4.out'});
 }
 // Replay on re-entry, then leave the outcome readable until the scene is off screen.
 const reels=new Map();
 panels.forEach(p=>{
   const field=p.querySelector('.playfield');
   const tl=scene(field.querySelector('.vignette')).pause();
   const speed=gsap.quickTo(tl,'timeScale',{duration:.53,ease:'sine.inOut'});
   reels.set(p,{field,tl,speed,rate:1});
   play(tl,field);
 });
 let loop;
 if(intro){
  const frames=list('.hero-frames .vignette'),phrases=list('.phrase'),notes=list('.introtext p');
  const cycle=6.1;
  loop=gsap.timeline({repeat:-1});
  const chunks=phrases.map((p,i)=>[...p.querySelectorAll('i')]);
  frames.forEach((el,i)=>{
   const at=i*cycle;
   const group=[el,phrases[i],notes[i]];
   loop.set(group,{visibility:'visible'},at)
    .fromTo(el,{opacity:0,rotation:-8,yPercent:7,scale:.85},{opacity:1,rotation:0,yPercent:0,scale:1,duration:1.06,ease:'power3.out',immediateRender:false},at)
    .fromTo(chunks[i],{yPercent:31,rotationX:-70,opacity:.15},{yPercent:0,rotationX:0,opacity:1,duration:.87,stagger:{amount:.25},ease:'power3.out',immediateRender:false},at)
    .fromTo(notes[i],{opacity:0,y:10},{opacity:1,y:0,duration:.67,immediateRender:false},at)
    .add(scene(el),at+.18)
    .to(el,{opacity:0,rotation:6,scale:.93,yPercent:-6,duration:.68,ease:'power3.in'},at+cycle-.68)
    .to(notes[i],{opacity:0,y:-5,duration:.28},at+cycle-.28)
    .to(chunks[i],{rotationX:66,yPercent:-18,opacity:0,duration:.39,stagger:{amount:.16},ease:'power2.in'},at+cycle-.55)
    .set(group,{visibility:'hidden'},at+cycle)
  });
  if(document.documentElement.dataset.passing)loop.time(.96,true);
  play(loop,intro);
  const tiltX=gsap.quickTo(art,'rotationX',{duration:1.18,ease:'power3.out'}),tiltY=gsap.quickTo(art,'rotationY',{duration:1.18,ease:'power3.out'});
  on(intro,'pointermove',e=>{
    if(e.pointerType==='touch'||intro.classList.contains('still'))return;
    tiltX((.5-e.clientY/innerHeight)*11);tiltY((e.clientX/innerWidth-.5)*16)
  });
  on(intro,'pointerleave',()=>{tiltX(0);tiltY(0)});
 }
 const scenes=[...cards,...panels,...list('.files,.team-copy')].map(el=>({el,card:el.matches('.mini'),body:el.querySelector('.story-copy,.team-text,.files-copy'),picture:el.querySelector('.playfield,.folder,.mini-top .emblem,.sketch'),set:el.querySelector('.set')}));
 const bound=n=>Math.min(1,Math.max(0,n));
 function sample(h){
   const positions=scenes.map(({el})=>el.getBoundingClientRect()),city=page?.getBoundingClientRect();
   for(const reel of reels.values())reel.box=reel.field.getBoundingClientRect();
   for(const reel of reels.values()){
     const {box,tl,speed}=reel;
     if(box.bottom<-10||box.top>h+10){
       if(tl.time()>0)tl.pause(0);
       continue;
     }
     const shown=Math.max(0,Math.min(h,box.bottom)-Math.max(0,box.top))/box.height;
     const rate=shown>.8&&tl.time()<2.4?1.56:1;
     if(rate!==reel.rate){speed(rate);reel.rate=rate}
   }
   positions.forEach(({top,height},i)=>{
     if(top>h+140||top<-height-140)return;
     const {el,card,picture,body,set}=scenes[i],t=bound((h-top)/(h+height)),p=.5-.5*Math.cos(Math.PI*t);
     const approach=(1-bound((h-top)/Math.min(h*.44,height*.75)))**2;
     const sign=i%2?1:-1;
     if(card)el.style.transform='translateY('+approach*33+'px) rotate('+sign*approach*2+'deg) scale('+(1-approach*.049)+')';
     const wash=card?el:picture;
     wash?.style.setProperty('--pan',((p-.5)*20)+'%');wash?.style.setProperty('--twist',(p*65)+'deg');
     if(picture)picture.style.transform=card?'rotate('+sign*(p-.5)*24+'deg) scale('+(1-approach*.22)+')':'translateY('+(approach*28)+'px) scale('+(1-approach*.065)+')';
     if(body)body.style.transform='translateY('+(approach*21)+'px)';
     if(set)set.parentElement.style.transform='rotate('+(p-.5)*sign*7+'deg) scale('+(1-.07*Math.pow(2*p-1,2))+')';
     if(page && picture){
       const rect=picture.getBoundingClientRect();
       const progress=bound((h-rect.top)/Math.min(h*.70,rect.height*1.14));
       const smooth=(a,b)=>{const z=bound((progress-a)/(b-a));return z*z*(3-2*z)};
       if(el.matches('.files'))el.style.setProperty('--open',smooth(.05,.96));
       else{
         picture.style.setProperty('--ask',smooth(.02,.42));
         picture.style.setProperty('--reply',smooth(.21,.69));
         picture.style.setProperty('--circle',smooth(.57,.98));
       }
     }
   });
   if(city){
     const t=bound((h-city.top)/(h+city.height));
     page.style.setProperty('--day',(.5-.5*Math.cos(Math.PI*t)).toFixed(4));
   }
 }
 return {sample,sceneTime:field=>reels.get(field.closest(".story-pair"))?.tl.time()??0,beat:()=>loop?loop.time()/6.1:0,settle(){
   intro.classList.toggle('still',!intro.classList.contains('still'));
   if(intro.classList.contains('still')){
    const now=loop.time(),pos=now%6.1;
    if(pos<1.1||pos>5.4)loop.time(now-pos+3.9);
   }
 }};
}
