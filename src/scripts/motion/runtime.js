// A shared demand-driven frame scheduler: subscribers remove themselves after settling.
export function frameClock(){
  const jobs=new Set();let frame=0,last=0;
  function tick(now){
    frame=0;const dt=last?Math.min(.045,(now-last)/1000):1/60;last=now;
    for(const job of [...jobs])if(jobs.has(job)&&job(dt,now)===false)jobs.delete(job);
    if(jobs.size)frame=requestAnimationFrame(tick);else last=0;
  }
  function add(job){jobs.add(job);if(!frame)frame=requestAnimationFrame(tick)}
  function remove(job){jobs.delete(job);if(!jobs.size&&frame){cancelAnimationFrame(frame);frame=0;last=0}}
  function dispose(){jobs.clear();if(frame)cancelAnimationFrame(frame);frame=0;last=0}
  return {add,remove,dispose,get active(){return jobs.size}};
}
export function animationGroup(){
  const live=new Set();
  return {
    play(el,frames,options){
      if(!el.animate)return;
      const a=el.animate(frames,options); live.add(a);
      a.finished.then(()=>{live.delete(a);a.cancel()},()=>live.delete(a));
      return a;
    },
    cancel(){for(const a of live)a.cancel();live.clear()}
  }
}
// Semi-implicit, bounded-substep spring; position never changes hit target or label geometry.
export function spring(state,target,k,d,dt){
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
  for(let i=0;i<n;i++){
    state.v+=(k*(target-state.x)-d*state.v)*h;
    state.x+=state.v*h;
  }
}
