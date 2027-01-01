// ScrollTrigger samples a single reversible timeline for each decorative layer.
// It never controls visibility of body copy or interactive content.
import gsap from '../../vendor/gsap/index.js';
import {ScrollTrigger} from '../../vendor/gsap/ScrollTrigger.js';
gsap.registerPlugin(ScrollTrigger);
export function initCinematic(){
  const mm=gsap.matchMedia();
  const surfaces=[...document.querySelectorAll('[data-cinematic-surface]')];
  const media=[...document.querySelectorAll('[data-cinematic-image]')];
  const processes=[...document.querySelectorAll('[data-process-film]')];
  mm.add('(prefers-reduced-motion: no-preference)',()=>{
    const ctx=gsap.context(()=>{
      surfaces.forEach((el,i)=>{
        const scene=el.parentElement;
        gsap.fromTo(el,{yPercent:-8,scale:1.06,rotation:(i%2?5:-4)},{yPercent:8,scale:1.17,rotation:(i%2?-4:4),ease:'sine.inOut',scrollTrigger:{trigger:scene,start:'top bottom',end:'bottom top',scrub:.45,invalidateOnRefresh:true}});
      });
      media.forEach(el=>{
        gsap.fromTo(el,{yPercent:3,scale:.98},{yPercent:-2,scale:1.04,ease:'sine.inOut',scrollTrigger:{trigger:el.parentElement,start:'top bottom',end:'bottom top',scrub:.35}});
      });
      document.querySelectorAll('.about-statement, .about-row h3').forEach(el=>{
        gsap.fromTo(el,{y:12},{y:0,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 95%',end:'top 54%',scrub:.3}});
      });
      processes.forEach(process=>{
        const line=process.querySelector('.process-film-progress');
        if(line)gsap.fromTo(line,{scaleY:0},{scaleY:1,ease:'none',scrollTrigger:{trigger:process,start:'top 80%',end:'bottom 55%',scrub:.25}});
        process.querySelectorAll('.process-film-step').forEach(step=>{
          const marker=step.querySelector('.process-film-node');
          const heading=step.querySelector('h3');
          gsap.fromTo(heading,{x:10},{x:0,ease:'power2.out',scrollTrigger:{trigger:step,start:'top 93%',end:'top 55%',scrub:.28}});
          gsap.fromTo(marker,{scale:.65},{scale:1.28,ease:'sine.inOut',scrollTrigger:{trigger:step,start:'top 88%',end:'center 48%',scrub:.25}});
        });
      });
    });
    return()=>ctx.revert();
  });
  // Fonts and image dimensions can alter document geometry on soft navigation.
  document.fonts?.ready.then(()=>{if(surfaces.some(e=>e.isConnected))ScrollTrigger.refresh()});
  return()=>mm.revert();
}
