// Reconnect the interactive Work card after Astro navigation.
class SecurityDuel extends HTMLElement {
 connectedCallback(){
 if(this.dispose)return;
 const controller=new AbortController();
 const listen=(el,event,run)=>el.addEventListener(event,run,{signal:controller.signal});
 let frame=0;
 const q=s=>this.querySelector(s),story=q('#story'),stage=q('.stage'),grip=q('.drag'),canvas=q('#fx'),ctx=canvas.getContext('2d'),ticks=q('.ticks');
let pos=.5,down=null,moved=false,offset=0,source=null,width=0,height=0,ratio=1,clock=0,last=0,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,visible=true;
let mouseX=-800,mouseY=-800,burst=0,oldSide='both',mobile=false;
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x)),TAU=Math.PI*2;
function place(n){
 pos=clamp(n,.06,.94);
 const side=pos>.65?'red':pos<.35?'blue':'both';
 const style=story.style;
 style.setProperty('--cut',pos*100+'%');
 style.setProperty('--clr',side==='red'?'#ff7065':side==='blue'?'#7acfff':'#fff');

 const at=Math.round((pos-.06)/.88*100);
 grip.setAttribute('aria-valuenow',at);
 grip.setAttribute('aria-valuetext',side==='both'?'Both teams':side==='red'?'Red Team, offensive security':'Blue Team, defensive security');
 if(side!==oldSide||!story.hasAttribute('data-copy')){
   story.dataset.copy=side;
   for(const [team,el] of [['red',q('.off')],['blue',q('.def')]]){
    el.setAttribute('aria-hidden',side!=='both'&&team!==side);
    el.querySelector('p').setAttribute('aria-hidden',team===side);
    el.querySelector('.finding').setAttribute('aria-hidden',team!==side);
   }
 }
 if(oldSide!==side)burst=1;
 oldSide=side;
}
function resize(){
 const r=canvas.getBoundingClientRect();width=r.width;height=r.height;ratio=Math.min(devicePixelRatio||1,2);mobile=matchMedia('(max-width:760px), (max-width:1050px) and (orientation:portrait)').matches;
 canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
 place(pos);draw()
}
function move(e){
 const rect=source.getBoundingClientRect();
 place((e.clientX-rect.left)/rect.width-offset);
 if(paused)draw()
}
let snap=0;
function settle(){
 const a=pos,b=pos>.65?.87:pos<.35?.13:.5;
 if(paused){place(b);draw();return}
 const start=performance.now();
 function frame(now){
 const u=clamp((now-start)/340);place(a+(b-a)*(1-Math.pow(1-u,4)));
 if(u<1)snap=requestAnimationFrame(frame)
 }
 snap=requestAnimationFrame(frame)
}
function begin(e){
 if(down!==null||e.button!==0||(!grip.contains(e.target)&&e.currentTarget===stage&&mobile&&e.clientY>canvas.getBoundingClientRect().bottom))return;
 cancelAnimationFrame(snap);
 source=e.currentTarget===ticks?ticks:stage;
 const rect=source.getBoundingClientRect();
 offset=(grip.contains(e.target))?(e.clientX-rect.left)/rect.width-pos:0;
 down=e.pointerId;moved=true;
 e.currentTarget.setPointerCapture(down);story.classList.add('held');move(e);
}
function end(e){
 if(e.pointerId!==down)return;
 story.classList.remove('held');down=null;source=null;
 if(e.type==='pointercancel'){place(.5);draw();return}
 if(Math.abs(pos-.5)<.045||Math.abs(pos-.5)>.10)settle()
}
for(const el of [stage,ticks]){
 listen(el,'pointerdown',begin);listen(el,'pointermove',e=>{
 if(e.pointerId===down)move(e);
 if(el===stage){const r=canvas.getBoundingClientRect();mouseX=e.clientX-r.left;mouseY=e.clientY-r.top}
 });
 for(const n of ['pointerup','pointercancel','lostpointercapture'])listen(el,n,end);
}
listen(stage,'pointerleave',()=>{mouseX=mouseY=-800});
listen(grip,'keydown',e=>{
 const n={ArrowLeft:pos-.055,ArrowRight:pos+.055,Home:.06,End:.94,Escape:.5,' ':.5,Enter:.5,PageUp:.87,PageDown:.13}[e.key];
 if(n===undefined)return;e.preventDefault();moved=true;cancelAnimationFrame(snap);place(n);draw()
});
const dialog=q('dialog');q('.report-link').onclick=()=>dialog.showModal();q('.close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
function setPause(){
 story.toggleAttribute('data-still',paused);
 q('.stop').setAttribute('aria-label',paused?'Play animation':'Pause animation');
 q('.stop path').setAttribute('d',paused?'M3 1 15 8 3 15Z':'M3 2h3v12H3zM10 2h3v12h-3z');
}
const folio=this.closest('#folio');
const guide=folio.querySelector('.jump-security');
const panel=this.closest('section');
function clearFragment(){
 if(location.hash)history.replaceState(history.state,'',location.pathname+location.search);
}
function jump(){
 clearFragment();
 panel.focus({preventScroll:true});
 panel.scrollIntoView({block:'start',behavior:'instant'});
}
if(guide)listen(guide,'click',jump);
// Old links should land here too, then use the canonical Work address.
function resume(){
 if(panel.isConnected&&location.hash.slice(1)===panel.id)jump();
}
listen(window,'hashchange',resume);
listen(document,'astro:page-load',resume);
if(document.readyState==='complete')requestAnimationFrame(resume);
else listen(window,'load',resume);
function align(){
 panel.toggleAttribute('data-aligned',Math.abs(panel.getBoundingClientRect().top)<1.5);
}
listen(window,'scroll',align);
listen(window,'resize',align);
align();
function syncPause(value){
 paused=value;
 setPause();
 if(paused){cancelAnimationFrame(snap);draw()}
}
q('.stop').onclick=()=>syncPause(!paused);
const transport=new MutationObserver(()=>syncPause(folio.classList.contains('stopped')));
transport.observe(folio,{attributeFilter:['class']});
if(folio.classList.contains('stopped'))paused=true;
let seed=17035;
function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
const sparks=Array.from({length:130},()=>[rand(),rand(),rand(),rand()]);
const reds=['#f72b24','#fe5b50','#ffadaa'],blues=['#107cff','#36baff','#b3e6ff'];
function draw(){
 const t=clock,split=width*pos,w=width,h=height,cx=w/2,cy=h*.495,size=mobile?Math.min(w,h):Math.min(w*.48,h);
 ctx.clearRect(0,0,w,h);

 ctx.save();
 const space=mobile?14:18;
 for(let x=space*.5;x<w;x+=space)for(let y=space;y<h;y+=space){
 const d=Math.hypot(x-mouseX,y-mouseY),hot=clamp(1-d/120);
 if(hot===0&&Math.abs(x-cx)<size*.43)continue;
 ctx.fillStyle=x<split?'#ff534c':'#62aaff';ctx.globalAlpha=hot*.55+.08+.055*Math.sin(x*.023+y*.021+t);
 ctx.fillRect(x,y,1+hot*1.3,1+hot*1.3)
 }
 for(let j=0;j<sparks.length;j++){
 const [v,u,b,d]=sparks[j],sg=j%2?1:-1;
 const r=(d+t*(.034+b*.035))%1;
 const x=cx+sg*size*(.275+r*.32+.03*Math.sin(t+u*15));
 const y=cy+size*((u-.55)*.71+.048*Math.cos(t*.72+v*15)+.05*r);
 const side=x<split?reds:blues;
 const s=(.65+v*v*4.3)*(size/550);
 ctx.save();ctx.translate(x,y);ctx.rotate(t*(.25+b)+v*6);ctx.globalAlpha=Math.sin(r*Math.PI)*(.24+b*.72)*clamp((size*.565-Math.abs(x-cx))/(size*.112));
 ctx.fillStyle=side[1];ctx.fillRect(-s/2,-s/2,s,s);ctx.fillStyle=side[2];ctx.fillRect(-s/2,-s/2,s,.7);ctx.restore()
 }
 ctx.globalAlpha=1;
 let shine=ctx.createLinearGradient(split-46,0,split+46,0);
 for(let [a,c] of [[0,'#fa352000'],[.46,'#ff302019'],[.499,'#ff615245'],[.5,'#52baff49'],[.54,'#258dff19'],[1,'#258dff00']])shine.addColorStop(a,c);
 ctx.fillStyle=shine;ctx.globalAlpha=down!==null?.9:.31;ctx.fillRect(split-46,0,92,h);
 for(let i=0;i<3;i++){
 const v=(t*.24+i*.32)%1;
 ctx.globalAlpha=Math.sin(v*Math.PI)*.75;ctx.fillStyle='#fff';ctx.fillRect(split-.5,v*h,1.5,18)
 }
 if(burst>0&&!paused){
 ctx.globalAlpha=burst*.43;ctx.strokeStyle=pos>.5?'#ff796e':'#80d6ff';ctx.lineWidth=1;
 ctx.beginPath();ctx.arc(split,h*.54,(1-burst)*size*.36+21,0,TAU);ctx.stroke()
 }
 ctx.restore()
}
function tick(now){
 if(!paused&&visible&&!dialog.open&&!document.hidden&&now-last>=29){
 const dt=Math.min(.06,(now-last)/1000);clock+=dt;last=now;burst=Math.max(0,burst-dt*1.6);
 if(!moved&&clock>1&&clock<2.6)place(.5+.046*Math.sin((clock-1)/1.6*TAU)*Math.sin((clock-1)/1.6*Math.PI));
 else if(!moved&&pos!==.5)place(.5);
 draw()
 }
 frame=requestAnimationFrame(tick)
}
const sizeObserver=new ResizeObserver(resize);
const visibilityObserver=new IntersectionObserver(e=>visible=e[0].isIntersecting);
sizeObserver.observe(canvas);
visibilityObserver.observe(story);
this.dispose=()=>{
 controller.abort();
 transport.disconnect();
 sizeObserver.disconnect();
 visibilityObserver.disconnect();
 cancelAnimationFrame(snap);
 cancelAnimationFrame(frame);
};
resize();setPause();frame=requestAnimationFrame(tick);
 }
 disconnectedCallback(){
   this.dispose?.();
   this.dispose=null;
 }
}
if(!customElements.get('security-duel'))customElements.define('security-duel',SecurityDuel);
