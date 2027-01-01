// All values are proposed motion profiles, not measured latency.
export const profiles = Object.freeze({
  tight: Object.freeze({major:650,hover:300,press:160,switch:430,reveal:540,scroll:150,k:280,d:27}),
  balanced: Object.freeze({major:820,hover:400,press:180,switch:510,reveal:650,scroll:200,k:210,d:20}),
  cinematic: Object.freeze({major:980,hover:480,press:210,switch:580,reveal:760,scroll:240,k:165,d:16})
});
export const RAMP='cubic-bezier(.62,.02,.25,1)';
export const LAND='cubic-bezier(.18,.78,.2,1)';
export const prefersReduced = ()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function applyProfile(root,name){
  const p=profiles[name]||profiles.balanced;
  root.dataset.profile=name in profiles?name:'balanced';
  for(const key of ['major','hover','press','switch','reveal'])root.style.setProperty('--q-'+key,p[key]+'ms');
  return p;
}
