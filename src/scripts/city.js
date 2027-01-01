// Keep the film in sync with visibility and never override an explicit pause.
export function cityFilm(root){
 const el=root.querySelector('.nile-film');
 if(!el)return ()=>{};
 const vid=el.querySelector('video'),toggle=el.querySelector('button');
 const ctrl=new AbortController();
 const watch=(node,name,fn)=>node.addEventListener(name,fn,{signal:ctrl.signal});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let requested=!reduced.matches&&!navigator.connection?.saveData,visible=false,disposed=false;
 function announce(){
  toggle.setAttribute('aria-label',requested?'Pause Cairo film':'Play Cairo film');
  toggle.dataset.playing=String(requested);
 }
 function update(){
  announce();
  if(!requested||!visible||document.hidden){vid.pause();return}
  if(!vid.getAttribute('src')){
   const small=matchMedia('(max-width: 740px)').matches;
   vid.dataset.cut=small?'small':'wide';
   vid.src=small?vid.dataset.mobile:vid.dataset.wide;
   vid.muted=true;
  }
  vid.play().catch(e=>{
   if(e.name==='AbortError'||disposed)return;
   requested=false;announce();
  });
 }
 const observer=new IntersectionObserver(entries=>{
  visible=entries[entries.length-1].isIntersecting;update()
 });
 observer.observe(el);
 watch(vid,'playing',()=>{el.classList.add('show-film')});
 watch(vid,'error',()=>{el.classList.remove('show-film');toggle.hidden=true});
 watch(toggle,'click',()=>{requested=!requested;update()});
 watch(reduced,'change',()=>{requested=!reduced.matches;update()});
 watch(document,'visibilitychange',update);
 toggle.hidden=false;announce();
 return ()=>{disposed=true;ctrl.abort();observer.disconnect();vid.pause();vid.removeAttribute('src');vid.load()};
}
