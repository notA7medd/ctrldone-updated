// All scenes are sampled along a 0..1 story timeline. The same renderer serves
// scroll, idle completion, and the optional manual controls.
import {clamp,LAND,prefersReduced} from './tokens.js';
import {animationGroup} from './runtime.js';
const values=[[.36,.58,.44,.71,.62,.87,.76,.96,.68,.82,1,.89],[.22,.4,.33,.53,.48,.65,.61,.76,.82,.72,.93,.99]];
// Gentle acceleration, quicker middle, long landing. Continuous velocity at both ends.
export const easeRamp=t=>{t=clamp(t,0,1);return t*t*t*(t*(t*6-15)+10)};
export function setupDemo(demo,getProfile,signal,clock){
  const button=demo.querySelector('[data-demo-action]'),label=button.querySelector('span'),status=demo.querySelector('[data-demo-status]');
  const type=demo.dataset.demo,steps=[...demo.querySelectorAll('[data-step]')],title=demo.querySelector('[data-dynamic-title]');
  const browser=demo.querySelector('[data-browser]'),bars=[...demo.querySelectorAll('.q-bar-col i')];
  const connectors=[...demo.querySelectorAll('.q-connector i')];
  const original=label.textContent, titleInitial=title?.textContent;
  const initialStates=steps.map(el=>el.querySelector('.q-step-state')?.textContent);
  let value=0,phase=-1,manual=false,started=0,from=0,to=1;const fx=animationGroup();
  demo.setAttribute('data-scrub','');
  const put=(el,t)=>{if(el&&el.textContent!==t)el.textContent=t};
  const write=t=>put(status,t);
  function burst(el){
    if(prefersReduced())return;
    fx.play(el,[{transform:'translateY(4px)',opacity:.68},{transform:'translateY(0)',opacity:1}],{duration:getProfile().hover,easing:LAND,fill:'both'});
  }
  function step(el,i,done,text,animate){
    el.classList.toggle('q-step-done',done);
    const inner=el.querySelector('.q-step-state'),detail=el.querySelector('[data-step-info]');
    if(inner){const v=done?text:initialStates[i];if(inner.textContent!==v){inner.textContent=v;if(done&&animate)burst(el)}}
    if(detail){const v=done?(i===1?'Record saved':'Approval queued'):'Awaiting route';if(detail.textContent!==v){detail.textContent=v;if(done&&animate)burst(el)}}
  }
  function sample(p,animate=true){
    value=clamp(p,0,1);
    const reduced=prefersReduced();
    const t=easeRamp(clamp((value-.08)/.78,0,1)),advanced=t>=.52,playing=value>0&&value<.999;
    demo.toggleAttribute('data-playing',playing);
    demo.dataset.demoProgress=value.toFixed(3);
    // Connection pulses follow the timeline, including fast scroll jumps.
    const pulseTime=clamp((value-.08)/.72,0,1);
    connectors.forEach((el,i)=>{
      const local=clamp((pulseTime-i*.12)/.55,0,1);
      el.style.opacity=local>0&&local<1&&!reduced?String(Math.sin(local*Math.PI)):0;
      el.style.translate='0 '+(local*19).toFixed(1)+'px';
    });
    if(type==='web'){
      browser.style.setProperty('--q-browser-width',(100-52*t).toFixed(2)+'%');
      browser.classList.toggle('q-mobile-mode',advanced);
      put(label,advanced?'Switch to desktop':original);
      write(playing?(advanced?'Adapting to mobile':'Responsive layout'):(advanced?'Mobile layout':'Desktop layout'));
    }else if(type==='data'){
      bars.forEach((el,i)=>{const f=easeRamp(clamp((value-.04-i*.014)/.77,0,1));el.style.setProperty('--bar',(values[0][i]+(values[1][i]-values[0][i])*f).toFixed(3))});
      put(title,advanced?'Monthly view':'Weekly view');
      put(demo.querySelector('[data-period]'),advanced?'Month':'Week');
      demo.querySelectorAll('[data-axis] span').forEach((el,i)=>{const v=(advanced?['W1','W2','W3','W4']:['Mon','Wed','Fri','Sun'])[i];if(el.textContent!==v)el.textContent=v});
      put(label,advanced?'View weekly':original);write(advanced?'Monthly sample':'Weekly sample');
    }else if(type==='ai'||type==='security'||type==='seo'){
      const thresholds=[.27,.52,.77],n=thresholds.filter(v=>value>=v).length;
      if(n!==phase){
        steps.forEach((el,i)=>step(el,i,i<n,type==='security'?(i===1?'Review':'Checked'):type==='seo'?'Updated':'Done',animate));
        phase=n;
      }
      if(type==='ai'){
        put(label,value>=.999?'Run again':value>0?'Replay workflow':original);
        write(n===3?'Request routed · review queued':n>0?'Routing to the right team':value>0?'Processing request':'Ready to preview');
      }else if(type==='security'){
        put(title,n===3?'Review complete':value>0?'Review in progress':titleInitial);
        put(label,n===3?'Check again':original);
        write(n===3?'2 checks pass · 1 to review':value>0?'Reviewing sample':'Ready to preview');
      }else{
        put(title,n>0?'ctrldone · Web, AI & IT services in Cairo':'Services | ctrldone');
        put(demo.querySelector('[data-snippet]'),n>1?'Explore web development, AI automation, data, and authorised security services for your business.':'Explore our technology services and learn more about our team.');
        put(label,n===3?'Show original':original);write(n===3?'Preview updated':value>0?'Refining preview':'Original preview');
      }
    }else if(type==='network'){
      const network=demo.querySelector('.q-network');network.classList.toggle('q-failover',advanced);
      put(demo.querySelector('[data-server=primary] [data-server-state]'),advanced?'Unavailable':'Active');
      put(demo.querySelector('[data-server=backup] [data-server-state]'),advanced?'Active':'Standby');
      demo.querySelector('[data-server=backup]').classList.toggle('q-server-active',advanced);
      put(label,advanced?'Restore primary':original);write(advanced?'Backup handles traffic':playing?'Testing route':'Primary handles traffic');
    }
  }
  function stop(){clock.remove(tick);fx.cancel();demo.removeAttribute('data-playing')}
  function reset(){stop();manual=false;phase=-1;status.setAttribute('aria-live','off');sample(0,false)}
  function tick(dt,now){
    if(document.hidden){stop();return false}
    const duration=(type==='ai'||type==='security'||type==='seo')?getProfile().major*2.35:getProfile().major;
    if(!started)started=now;
    const p=clamp((now-started)/duration,0,1);
    sample(from+(to-from)*p);
    return p<1;
  }
  button.addEventListener('click',()=>{
    stop();manual=true;status.setAttribute('aria-live','polite');started=0;
    const sequential=type==='ai'||type==='security';
    from=sequential?0:value;to=sequential?1:(value>.52?0:1);
    if(prefersReduced()){sample(to,false);return}
    sample(from);clock.add(tick);
  },{signal});
  signal.addEventListener('abort',stop,{once:true});
  reset();
  return {reset,stop,sample,get manual(){return manual},get value(){return value}};
}
