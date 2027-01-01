// The original Portfolio intro untangles into an elastic net. All coordinates
// below are CSS pixels. The animation clock stops off screen and on pause.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const tau = 2 * Math.PI;
const ink = '#466065', fire = '#116670';
const controls = 'a,button,input,textarea,select,summary,label,[contenteditable]';

export function initHero(hero, beat, paused) {
  const host = hero.querySelector('[data-hero-fx]');
  if (!host) return () => {};
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', {alpha:true});
  if (!ctx) return () => {};
  host.append(canvas);
  const button = hero.querySelector('[data-grid-trigger]');
  const pause = hero.querySelector('.stop-motion');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const control = new AbortController();
  const on = (element, name, fn) => element.addEventListener(name, fn, {passive:true,signal:control.signal});

  // Allow a press to register even on an opaque product or illustration.
  const ns='http://www.w3.org/2000/svg';
  const contact=document.createElementNS(ns,'svg');
  contact.setAttribute('class','grid-contact');
  contact.setAttribute('aria-hidden','true');
  contact.setAttribute('fill','none');
  contact.setAttribute('stroke',fire);
  hero.append(contact);
  function circle(){
    const el=document.createElementNS(ns,'circle');
    contact.append(el);
    return el;
  }
  const handle=circle(), chargeRing=circle(), thread=document.createElementNS(ns,'path');
  handle.setAttribute('fill',fire);
  handle.setAttribute('stroke','#f4f5f3');
  handle.setAttribute('stroke-width',2);
  chargeRing.setAttribute('stroke-width',1.6);
  thread.setAttribute('stroke-opacity',.68);
  contact.prepend(thread);
  function ringAt(el,x,y,r,opacity){
    el.setAttribute('cx',x);el.setAttribute('cy',y);
    el.setAttribute('r',r);el.setAttribute('opacity',opacity);
  }

  let W=0,H=0,short=false,cols,rows,sx,sy,radius,scale,mask;
  // Returning to Home starts the grid in its settled, interactive state.
  const returning = !!document.documentElement.dataset.passing;
  let visible=false,frame=0,last=0,elapsed=returning?2.9:0,dirty=true,disposed=false;
  let lastBeat=-1, drift=0, wind=0, previousY=scrollY;
  const nodes=[],edges=[],loose=[],waves=[];
  const pointer={x:0,y:0,active:false,intensity:0,hold:null};
  const lead={cur:0,next:0,prev:-1,s:0};
  const pick=rng(197);
  function route(i,previous=-1){
    const exits=nodes[i].links.filter(j=>j!==previous);
    lead.cur=i;lead.prev=previous;lead.next=exits[Math.floor(pick()*exits.length)];lead.s=0;
  }
  function clearPress(){
    const held=pointer.hold;
    pointer.hold=null;
    if(held&&hero.hasPointerCapture(held.id))hero.releasePointerCapture(held.id);
    hero.classList.remove('is-pulling');
    thread.setAttribute('d','');
    handle.setAttribute('opacity',0);
    chargeRing.setAttribute('opacity',0);
  }
  function resetInput(){
    clearPress();pointer.active=false;pointer.intensity=0;
    for(const w of waves)w.group?.remove();
    waves.length=0;
  }
  function link(i,j){
    nodes[i].links.push(j);nodes[j].links.push(i);edges.push([i,j]);
  }
  function build(){
    const width=host.clientWidth,height=host.clientHeight;
    if(!width||!height)return;
    const ratio=Math.min(devicePixelRatio||1,1.8,Math.sqrt(2550000/(width*height)));
    if(width===W&&height===H&&ratio===scale)return;
    resetInput();W=width;H=height;scale=ratio;short=W<=740;
    canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    ctx.lineCap='round';ctx.lineJoin='round';
    cols=short?clamp(Math.round(W/79),5,8):clamp(Math.round(W/117),9,18);
    rows=short?clamp(Math.round(H/92),7,12):clamp(Math.round(H/111),6,9);
    sx=W/cols;sy=H/rows;
    radius=short?Math.min(151,W*.37):clamp(Math.max(sx,sy)*1.86,185,260);
    const rand=rng(11);
    nodes.length=edges.length=loose.length=0;
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const gx=(col+.5)*sx,gy=(row+.5)*sy;
      const i=nodes.length;
      nodes.push({gx,gy,x:gx,y:gy,cx:rand()*W,cy:rand()*H,ph:rand()*tau,
        ox:0,oy:0,vx:0,vy:0,ax:0,ay:0,heat:0,links:[]});
      if(col)link(i-1,i);
      if(row)link(i-cols,i);
    }
    if(elapsed<2.9){
      for(let i=0;i<nodes.length;i++){
        // Shorter crossings near a vertex, plus occasional long diagonal strands.
        const byDistance=nodes.map((n,k)=>[k,Math.hypot(nodes[i].cx-n.cx,nodes[i].cy-n.cy)])
          .sort((a,b)=>a[1]-b[1]);
        for(const k of [1,2,3]){
          const j=byDistance[k][0];
          if(i<j)loose.push([i,j]);
        }
        if(i%4===0)loose.push([i,Math.floor(rand()*nodes.length)]);
      }
    }
    route(Math.floor(cols*.42));
    // Keep the large type and smaller copy readable, while retaining a visible net.
    mask=ctx.createRadialGradient(.5,.5,.04,.5,.5,.62);
    mask.addColorStop(0,'#0009');mask.addColorStop(.70,'#0007');mask.addColorStop(1,'#0000');
  }

  // Each nearby node is displaced as the wave front reaches it. A sustained
  // grab behaves differently from a tap, with energy proportional to stretch.
  function pulse(x,y,power=1,ambient=false){
    if(waves.length>=5)waves.shift().group?.remove();
    const wave={x,y,power,ambient,age:0,life:ambient?1.65:1.34,span:Math.min(1100,Math.max(W,H)*.8),r:0};
    if(!ambient){
      wave.group=document.createElementNS(ns,'g');
      wave.flash=document.createElementNS(ns,'path');
      wave.flash.setAttribute('stroke-linecap','round');
      wave.origin=closest(x,y);
      wave.ring=circle();
      wave.group.append(wave.ring,wave.flash);
      contact.append(wave.group);
      ringAt(wave.ring,x,y,5,.84);
    }
    waves.push(wave);
  }
  function closest(x,y){
    let best=0,dist=Infinity;
    for(let i=0;i<nodes.length;i++){
      const n=nodes[i],d=(n.x-x)**2+(n.y-y)**2;
      if(d<dist){best=i;dist=d}
    }
    return best;
  }
  function moveWaves(dt){
    for(let i=waves.length-1;i>=0;i--){
      const w=waves[i];
      w.age+=dt/w.life;
      if(w.age>=1){w.group?.remove();waves.splice(i,1);continue}
      w.r=w.span*(1-(1-w.age)**1.38);
      if(w.ring){
        const fade=(1-w.age)**2;
        ringAt(w.ring,w.x,w.y,w.r,.61*fade);
        w.ring.setAttribute('stroke-width',.55+1.6*w.power*fade);
      }
    }
  }
  // A quick spark travels along the actual links at the point of contact.
  // Keep this short so the type and moving product remain legible.
  function sparks(){
    for(const wave of waves){
      if(!wave.flash)continue;
      const t=wave.age/.53;
      if(t>=1){wave.flash.remove();wave.flash=null;continue}
      const front=1-(1-t)**3,tail=ease(clamp((t-.06)/.94,0,1));
      const {x,y}=wave;
      let d='';
      for(const j of nodes[wave.origin].links){
        const dx=nodes[j].x-x,dy=nodes[j].y-y;
        d+='M'+(x+dx*tail)+' '+(y+dy*tail)+'L'+(x+dx*front)+' '+(y+dy*front);
      }
      wave.flash.setAttribute('d',d);
      wave.flash.setAttribute('opacity',.78*(1-t*t));
      wave.flash.setAttribute('stroke-width',1+wave.power*.88);
    }
  }
  function targets(p){
    const t=elapsed,held=pointer.hold;
    for(const n of nodes){
      const x=n.gx,y=n.gy;
      const sway=short?4.6:7;
      const tx=x+sway*Math.sin(y*.012+t*.73+x*.004)+.14*drift*Math.cos(y*.013);
      const ty=y+sway*Math.cos(x*.009-t*.58+y*.003)+drift*(.59+.36*Math.sin(x*.012));
      n.bx=tx*p+(1-p)*(n.cx+Math.sin(t*.75+n.ph)*15);
      n.by=ty*p+(1-p)*(n.cy+Math.cos(t*.64+n.ph)*15);
      const dx=n.bx-pointer.x,dy=n.by-pointer.y;
      const dist=Math.hypot(dx,dy);
      let fx=0,fy=0;
      const near=pointer.intensity*Math.max(0,1-dist/radius);
      if(held){
        const anchor=nodes[held.index];
        const q=((x-anchor.gx)**2+(y-anchor.gy)**2)/(radius*radius);
        const weight=Math.exp(-q*2.5);
        fx=(pointer.x-anchor.bx)*weight*.70;
        fy=(pointer.y-anchor.by)*weight*.70;
      }else if(near){
        const force=(short?52:76)*near*near/Math.max(14,dist);
        fx=dx*force;fy=dy*force;
      }
      let glow=near;
      for(const w of waves){
        const rx=n.bx-w.x,ry=n.by-w.y,d=Math.hypot(rx,ry);
        const band=(d-w.r)/(short?57:85);
        if(Math.abs(band)>2.7)continue;
        const peak=Math.exp(-band*band)*w.power*(1-w.age);
        const push=(short?69:95)*peak/Math.max(12,d);
        fx+=rx*push;fy+=ry*push;glow=Math.max(glow,peak);
      }
      n.tx=fx;n.ty=fy;n.heat=Math.min(1,glow+Math.hypot(n.ox,n.oy)/radius*.53);
    }
  }

  // Coupled springs. Short substeps preserve the same damping on fast and
  // slow displays, even after a tab switch or a long frame.
  function integrate(dt){
    const count=Math.ceil(dt*120),h=dt/count;
    for(let step=0;step<count;step++){
      for(const n of nodes){
        n.ax=(n.tx-n.ox)*140-13.6*n.vx;
        n.ay=(n.ty-n.oy)*140-13.6*n.vy;
      }
      for(const [a,b] of edges){
        const u=nodes[a],v=nodes[b];
        const fx=(u.ox-v.ox)*56+(u.vx-v.vx)*.84,fy=(u.oy-v.oy)*56+(u.vy-v.vy)*.84;
        u.ax-=fx;u.ay-=fy;v.ax+=fx;v.ay+=fy;
      }
      for(const n of nodes){
        if(pointer.hold&&n===nodes[pointer.hold.index]){
          n.ax=(pointer.x-n.bx-n.ox)*1750-74*n.vx;
          n.ay=(pointer.y-n.by-n.oy)*1750-74*n.vy;
        }
        n.vx+=n.ax*h;n.vy+=n.ay*h;
        n.ox+=n.vx*h;n.oy+=n.vy*h;
      }
    }
    for(const n of nodes){n.x=n.bx+n.ox;n.y=n.by+n.oy}
  }

  function dot(x,y,r,colour,opacity){
    ctx.fillStyle=colour;ctx.globalAlpha=opacity;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  function segment(ax,ay,bx,by,alpha,width,colour){
    ctx.globalAlpha=alpha;ctx.strokeStyle=colour;ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
  }
  function glow(x,y,size,alpha){
    const g=ctx.createRadialGradient(x,y,0,x,y,size);
    g.addColorStop(0,'#518f97');g.addColorStop(.52,'#4d919aaa');g.addColorStop(1,'#78969a00');
    ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-size,y-size,size*2,size*2);
  }
  function trace(dt){
    const A=nodes[lead.cur],B=nodes[lead.next];
    lead.s+=dt*(short?108:154)/Math.max(65,Math.hypot(B.x-A.x,B.y-A.y));
    if(lead.s>=1){
      const carry=lead.s-1;
      route(lead.next,lead.cur);
      lead.s=carry;
      dot(B.x,B.y,3.4,fire,1);
      return;
    }
    const a=lead.s,b=Math.max(0,a-.42),x=A.x+(B.x-A.x)*a,y=A.y+(B.y-A.y)*a;
    const gradient=ctx.createLinearGradient(A.x,A.y,B.x,B.y);
    gradient.addColorStop(b,'#1a707800');gradient.addColorStop(a,'#1a7078');
    segment(A.x,A.y,x,y,.91,2.25,gradient);
    dot(x,y,7,fire,.12);dot(x,y,3.4,fire,1);
  }
  function paint(p,dt,calm){
    ctx.clearRect(0,0,W,H);
    const held=pointer.hold;
    if(pointer.intensity>.02)glow(pointer.x,pointer.y,radius*1.34,(held ? .24 : .14)*pointer.intensity);
    if(p<.999){
      for(const [i,j] of loose){
        const a=nodes[i],b=nodes[j];
        segment(a.x,a.y,b.x,b.y,(1-p)*.21,1,ink);
      }
    }
    if(p>.005){
      for(const [i,j] of edges){
        const a=nodes[i],b=nodes[j];
        const heat=(a.heat+b.heat)*.5;
        segment(a.x,a.y,b.x,b.y,p*(.17+.28*heat),1+heat*.55,ink);
        if(heat>.09)segment(a.x,a.y,b.x,b.y,heat*.86,1+heat*.75,fire);
      }
    }
    if(pointer.intensity>.02&&!held){
      for(const n of nodes){
        const weight=1-Math.hypot(n.x-pointer.x,n.y-pointer.y)/(radius*1.13);
        if(weight>0)segment(pointer.x,pointer.y,n.x,n.y,weight*pointer.intensity*.81,1.15,fire);
      }
    }
    for(const n of nodes){
      const r=short?1.85:2.2;
      dot(n.x,n.y,r,ink,.53);
      if(n.heat>.09){
        dot(n.x,n.y,r+7*n.heat,fire,.15*n.heat);
        dot(n.x,n.y,r+2.25*n.heat,fire,Math.min(1,n.heat*1.3));
      }
    }
    if(p>.975&&!calm)trace(dt);
    ctx.save();
    ctx.globalCompositeOperation='destination-out';ctx.globalAlpha=1;
    ctx.fillStyle=mask;
    if(short){
      ctx.translate(-W*.17,0);ctx.scale(W*1.25,H*.37);ctx.fillRect(-.12,-.12,1.24,1.24);
      ctx.translate(0,1.76);ctx.fillRect(-.12,-.12,1.24,1.24);
    }else{
      ctx.translate(-W*.085,H*.08);ctx.scale(W*.64,H*.85);ctx.fillRect(-.12,-.12,1.24,1.24);
    }
    ctx.restore();
    if(waves.length)sparks();
    if(held){
      const n=nodes[held.index];
      let path='';
      for(const j of n.links)path+='M'+n.x+' '+n.y+'L'+nodes[j].x+' '+nodes[j].y;
      thread.setAttribute('d',path);
      const power=strength(held);
      ringAt(handle,n.x,n.y,5+power*2,1);
      ringAt(chargeRing,n.x,n.y,14+power*14+Math.sin(elapsed*7)*1.6,.76);
    }
  }
  function strength(held){
    return clamp(Math.hypot(pointer.x-held.x,pointer.y-held.y)/(radius*1.22)+(elapsed-held.t)*.22,0,1);
  }
  function wake(){
    if(!disposed&&!frame&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(disposed||!visible||document.hidden)return;
    if(dirty){build();dirty=false}
    if(!nodes.length)return;
    const calm=reduce.matches||paused();
    const dt=calm?0:clamp((now-(last||now-16))*.001,.001,.05);
    last=now;elapsed=calm?Math.max(elapsed,2.9):elapsed+dt;
    const p=calm?1:ease(clamp((elapsed-.15)/2.75,0,1));
    const current=Math.floor(beat?.()||0);
    if(!calm&&lastBeat!==-1&&current!==lastBeat&&!pointer.hold&&waves.length===0){
      pulse(W*(short ? .5 : .72),H*.46,.37,true);
    }
    lastBeat=current;
    pointer.intensity+=((pointer.active?1:0)-pointer.intensity)*(1-Math.exp(-dt*16));
    wind*=Math.exp(-dt*8);
    drift+=(wind-drift)*(1-Math.exp(-dt*10));
    moveWaves(dt);
    targets(p);
    if(calm){
      for(const n of nodes){
        n.ox=n.oy=n.vx=n.vy=n.heat=0;n.x=n.bx;n.y=n.by;
      }
    }else integrate(dt);
    paint(p,dt,calm);
    if(!calm)wake();
  }
  function sync(){
    if(disposed)return;
    last=0;
    const disabled=reduce.matches||paused();
    button.hidden=disabled;
    if(disabled||document.hidden||!visible){
      resetInput();
      cancelAnimationFrame(frame);frame=0;
    }
    wake();
  }
  const interactive=()=>visible&&!document.hidden&&nodes.length&&!paused()&&!reduce.matches;
  function locate(e){
    const rect=host.getBoundingClientRect();
    pointer.x=clamp(e.clientX-rect.left,0,W);
    pointer.y=clamp(e.clientY-rect.top,0,H);
    pointer.active=true;
  }
  on(hero,'pointermove',e=>{
    if(!interactive()||!e.isPrimary||(pointer.hold&&pointer.hold.id!==e.pointerId))return;
    if(!pointer.hold&&e.target.closest(controls)){pointer.active=false;return}
    if(e.pointerType==='touch'&&!pointer.hold)return;
    locate(e);
  });
  on(hero,'pointerdown',e=>{
    if(!interactive()||!e.isPrimary||e.button!==0||pointer.hold||e.target.closest(controls))return;
    locate(e);
    const index=closest(pointer.x,pointer.y);
    pointer.hold={id:e.pointerId,index,x:pointer.x,y:pointer.y,t:elapsed};
    hero.classList.add('is-pulling');
    if(hero.setPointerCapture)hero.setPointerCapture(e.pointerId);
    // A touch may be the start of a scroll. Defer its ripple until release.
    if(e.pointerType!=='touch')pulse(pointer.x,pointer.y,.58);
    route(index);
  });
  on(hero,'pointerup',e=>{
    const held=pointer.hold;
    if(!held||held.id!==e.pointerId)return;
    locate(e);
    const power=strength(held),n=nodes[held.index];
    const x=pointer.x,y=pointer.y;
    clearPress();
    pointer.active=e.pointerType==='mouse'&&x>0&&x<W&&y>0&&y<H;
    // An ordinary mouse click already sent a wave on contact.
    if(e.pointerType==='touch'||power>.1){
      pulse(x,y,.86+power*.71);
    }else if(waves.length){
      waves[waves.length-1].power=1;
    }
    n.vx*=.35;n.vy*=.35;
    route(held.index);
  });
  const cancel=e=>{
    if(!pointer.hold||pointer.hold.id!==e.pointerId)return;
    clearPress();pointer.active=false;
  };
  on(hero,'lostpointercapture',cancel);on(hero,'pointercancel',cancel);
  on(hero,'pointerleave',()=>{if(!pointer.hold)pointer.active=false});
  on(window,'blur',resetInput);
  on(button,'click',()=>{
    if(!interactive())return;
    const n=closest(W*(short ? .28 : .44),H*(short ? .49 : .68));
    pulse(nodes[n].x,nodes[n].y,1.33);route(n);
  });
  on(window,'scroll',()=>{
    const dy=scrollY-previousY;previousY=scrollY;
    if(!interactive())return;
    if(!pointer.hold)pointer.active=false;
    wind=clamp(wind+dy*.57,-58,58);
  });
  on(document,'visibilitychange',sync);
  on(reduce,'change',sync);on(pause,'click',sync);
  const io=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;sync()});
  const ro=new ResizeObserver(()=>{dirty=true;wake()});
  io.observe(hero);ro.observe(host);
  return ()=>{
    disposed=true;control.abort();cancelAnimationFrame(frame);
    io.disconnect();ro.disconnect();resetInput();canvas.remove();contact.remove();
  };
}
