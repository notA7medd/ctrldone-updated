// The pointer belongs to the graphic. Its tip is parented to the key face,
// so both travel by exactly the same amount during compression and rebound.
const soft = 'cubic-bezier(.22,.72,.17,1)';
const spring = 'cubic-bezier(.17,1.48,.36,1)';
const down = 'translateY(.195em) scale(.985,.978)';
const up = 'translateY(0) scale(1)';
const sizeOf = el => parseFloat(getComputedStyle(el).fontSize);
const visited = new WeakSet();

function cursorPath(mark) {
  const unit=sizeOf(mark);
  const reach=Math.min(5.4*unit,innerWidth*.32,225);
  // At the foot of the page the cursor arcs in from above the fold.
  const rise=Math.min(1.75*unit,innerWidth*.092,76)*(mark.closest('.site-footer')?-1.3:1);
  const point=(offset,x,y,angle,s,opacity,easing=soft)=>({
    offset,opacity,easing,
    transform:'translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg) scale('+s+')'
  });
  // Sample a curved approach so there is no hard turn right before the click.
  const frames=[];
  for(let i=0;i<=30;i++) {
    const u=i/30, t=1-Math.pow(1-u,2.5), v=1-t;
    const x=reach*(v**3+3*v*v*t*.77+3*v*t*t*.19);
    const y=rise*(v**3+3*v*v*t*1.3+3*v*t*t*.8);
    frames.push(point(.46*u,x,y,-11+15*t-5*Math.sin(t*Math.PI),.78+.22*t,Math.min(1,u*4.3),'linear'));
  }
  frames.push(
    point(.492,0,0,4,1,1,'cubic-bezier(.4,0,.65,1)'),
    point(.552,0,0,1,.86,1),
    point(.61,0,0,1,.86,1,spring),
    point(.695,0,0,5,1.04,1,soft),
    point(.76,.13*unit,.23*unit,7,1,1,'cubic-bezier(.44,0,.68,.45)'),
    point(.91,.4*reach,.82*rise,15,.91,.84,'ease-out'),
    point(1,.84*reach,1.04*rise,21,.69,0)
  );
  return frames;
}

export function mountCtrlMarks(root, exclude) {
  const marks=Array.from(root.querySelectorAll('[data-ctrl-mark]')).filter(mark=>!exclude?.contains(mark));
  if(!marks.length || !Element.prototype.animate || !('IntersectionObserver' in window)) return ()=>{};
  if(document.documentElement.dataset.curtain){
    const header=marks.find(mark=>mark.closest('.site-header'));
    if(header)visited.add(header);
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const controller=new AbortController();
  const listen=(obj,event,fn)=>obj.addEventListener(event,fn,{signal:controller.signal,passive:true});
  const visible=new Set(),held=new Set(),animations=new Map(),cursors=new Map();
  const stop=mark=>{
    for(const animation of animations.get(mark)||[])animation.cancel();
    animations.delete(mark);
    cursors.delete(mark);
    held.delete(mark);
  };
  function run(mark,element,frames,duration,delay=0,options={}){
    const motion=element.animate(frames,{duration,delay,...options});
    const active=animations.get(mark)||new Set();
    animations.set(mark,active);active.add(motion);
    motion.onfinish=()=>{
      if(options.fill!=='forwards')active.delete(motion);
      if(!active.size && animations.get(mark)===active)animations.delete(mark);
    };
    return motion;
  }
  const blocked=()=>!!document.documentElement.dataset.curtain||reduce.matches||document.hidden||document.body.classList.contains('menu-open')||
    !!document.querySelector('.intro-scene .stop-motion[aria-pressed="true"],.work-guide .freeze[aria-pressed="true"]');
  function accent(mark,delay) {
    run(mark,mark.querySelector('.ctrl-period'),[
      {transform:'scale(1)',easing:soft},
      {offset:.32,transform:'scale(1.74)',color:'#b4d8dd',textShadow:'0 0 .28em #93bdc490',easing:soft},
      {offset:.72,transform:'scale(.92)',easing:soft},
      {transform:'scale(1)',textShadow:'0 0 0 transparent'}
    ],685,delay);
    run(mark,mark.querySelector('.ctrl-done'),[
      {transform:'translateY(0)',easing:soft},
      {offset:.32,transform:'translateY(-.072em)',easing:spring},
      {transform:'translateY(0)'}
    ],510,delay);
  }
  function play(mark,delay=0) {
    if(blocked()||animations.has(mark)||!visible.has(mark))return;
    const top=mark.querySelector('.ctrl-top');
    const length=2290;
    const cursor=run(mark,mark.querySelector('.ctrl-arrow'),cursorPath(mark),length,delay);
    cursors.set(mark,cursor);
    run(mark,top,[
      {transform:up,easing:'cubic-bezier(.4,0,.65,1)'},
      {offset:.19,transform:down},{offset:.38,transform:down,easing:spring},
      {offset:.82,transform:up,easing:soft},{transform:up}
    ],720,delay+length*.492);
    run(mark,mark.querySelector('.ctrl-ring'),[
      {opacity:0,transform:'scale(.09)'},{opacity:.92,offset:.14,transform:'scale(.28)'},
      {opacity:0,transform:'scale(1.13)'}
    ],565,delay+length*.525,{easing:'cubic-bezier(.18,.65,.37,1)'});
    run(mark,mark.querySelector('.ctrl-lamp'),[
      {backgroundColor:'#181817'},{offset:.2,backgroundColor:'#c1e4e5',boxShadow:'0 0 .15em #78969a'},
      {offset:.52,backgroundColor:'#c1e4e5'},{boxShadow:'none'}
    ],620,delay+length*.513);
    accent(mark,delay+length*.585);
  }
  const observer=new IntersectionObserver(entries=>{
    for(const {target:mark,intersectionRatio} of entries) {
      if(intersectionRatio<.06){visible.delete(mark);stop(mark);continue}
      if(intersectionRatio<.78)continue;
      visible.add(mark);
      if(visited.has(mark)||blocked())continue;
      visited.add(mark);
      // Let a second visible mark wait its turn on short or narrow screens.
      const other=[...cursors.values()].filter(c=>c.playState==='running').map(c=>
        Math.max(0,c.effect.getComputedTiming().endTime-(c.currentTime||0)));
      const wait=Math.max(mark.closest('header.site-header')?410:180,...other);
      play(mark,wait);
    }
  },{threshold:[.06,.78]});
  for(const mark of marks){
    observer.observe(mark);
    const target=mark.closest('a')||mark;
    listen(target,'pointerenter',e=>{
      if(e.pointerType!=='mouse')return;
      const pending=cursors.get(mark);
      if(pending && pending.effect.getComputedTiming().progress===null && pending.playState==='running')stop(mark);
      play(mark,45);
    });
    listen(target,'focusin',()=>{if(target.matches(':focus-visible'))play(mark)});
  }
  // A real Control key is optional. Never consume a shortcut or change focus.
  listen(window,'keydown',e=>{
    if(e.key!=='Control'||e.repeat||blocked())return;
    for(const mark of visible){
      stop(mark);held.add(mark);
      run(mark,mark.querySelector('.ctrl-top'),[{transform:up},{transform:down}],110,0,{fill:'forwards',easing:soft});
    }
  });
  listen(window,'keyup',e=>{
    if(e.key!=='Control')return;
    for(const mark of Array.from(held)){
      const key=mark.querySelector('.ctrl-top'),from=getComputedStyle(key).transform;
      stop(mark);
      if(blocked())continue;
      run(mark,key,[{transform:from},{transform:up}],420,0,{easing:spring});
      accent(mark,0);
    }
  });
  const clear=()=>marks.forEach(stop);
  listen(window,'blur',clear);
  listen(document,'visibilitychange',clear);
  listen(reduce,'change',clear);
  listen(document,'click',e=>{if(e.target.closest?.('.stop-motion,.work-guide .freeze,.menu-btn'))clear()});
  return ()=>{observer.disconnect();controller.abort();clear();visible.clear()};
}
