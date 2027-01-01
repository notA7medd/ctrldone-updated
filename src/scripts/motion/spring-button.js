import {spring} from './runtime.js';
import {clamp,prefersReduced} from './tokens.js';
export function setupSpringButton(button,clock,getProfile,signal){
  const media=matchMedia('(hover:hover) and (pointer:fine)');
  let rect=null,hover=false,down=false,tx=0,ty=0,last=null,impulse=0;
  const x={x:0,v:0},y={x:0,v:0},s={x:0,v:0};
  const surface=button.querySelector('.q-cta-surface');
  let active=false;
  const reset=()=>{active=false;clock.remove(tick);x.x=y.x=s.x=x.v=y.v=s.v=0; tx=ty=impulse=0; surface.style.removeProperty('--sx');surface.style.removeProperty('--sy');surface.style.removeProperty('--ssx');surface.style.removeProperty('--ssy')};
  function tick(dt){
    if(prefersReduced()||!media.matches||!button.isConnected||button.closest('[hidden]')){reset();return false}
    const p=getProfile();impulse*=Math.exp(-dt*8);
    spring(x,hover?tx:0,p.k,p.d,dt);spring(y,hover?ty:0,p.k,p.d,dt);
    spring(s,down?-.035:hover?.016+impulse:0,p.k*1.5,p.d*1.22,dt);
    surface.style.setProperty('--sx',clamp(x.x,-5,5).toFixed(2)+'px');
    surface.style.setProperty('--sy',clamp(y.x,-3,3).toFixed(2)+'px');
    surface.style.setProperty('--ssx',(1+clamp(s.x,-.06,.055)).toFixed(4));
    surface.style.setProperty('--ssy',(1+clamp(s.x*.6,-.035,.035)).toFixed(4));
    if(!hover&&!down&&Math.abs(x.x)+Math.abs(y.x)+Math.abs(x.v)+Math.abs(y.v)<.035&&Math.abs(s.x)+Math.abs(s.v)<.002){reset();return false}
    if(hover&&!down&&Math.abs(tx-x.x)+Math.abs(ty-y.x)+Math.abs(x.v)+Math.abs(y.v)<.02&&Math.abs(s.x-.016)+Math.abs(s.v)<.002){active=false;return false}
    return true;
  }
  function wake(){if(!active){active=true;clock.add(tick)}}
  function point(e){
    if(!rect)rect=button.getBoundingClientRect();
    const now=performance.now();tx=clamp((e.clientX-rect.left)/rect.width*2-1,-1,1)*4;ty=clamp((e.clientY-rect.top)/rect.height*2-1,-1,1)*2;
    if(last){const v=Math.hypot(e.clientX-last.x,e.clientY-last.y)/Math.max(8,now-last.t);impulse=clamp(v*.008,0,.028)}
    last={x:e.clientX,y:e.clientY,t:now};wake();
  }
  button.addEventListener('pointerenter',e=>{if(!media.matches||prefersReduced())return;hover=true;rect=button.getBoundingClientRect();last=null;point(e)},{signal});
  button.addEventListener('pointermove',e=>{if(hover)point(e)},{signal,passive:true});
  button.addEventListener('pointerleave',()=>{hover=down=false;last=null;if(active||x.x||s.x)wake()},{signal});
  button.addEventListener('pointerdown',()=>{if(!media.matches||prefersReduced())return;down=true;wake()},{signal});
  window.addEventListener('pointerup',()=>{if(down){down=false;wake()}},{signal});
  window.addEventListener('pointercancel',()=>{if(down){hover=down=false;wake()}},{signal});
  window.addEventListener('scroll',()=>{if(hover)rect=button.getBoundingClientRect()},{signal,passive:true});
  signal.addEventListener('abort',reset,{once:true});
  return reset;
}
