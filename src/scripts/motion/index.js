import {frameClock} from './runtime.js';
import {initSmoothScroll} from './scroll.js';
import {initServiceExplorer} from './services.js';
import {initCinematic} from './cinematic.js';
export function initMotion(){
  const clock=frameClock();
  const disposeScroll=initSmoothScroll(clock);
  const disposeExplorers=[...document.querySelectorAll('[data-explorer]')].map(el=>initServiceExplorer(el,clock));
  const disposeCinematic=initCinematic();
  return()=>{disposeCinematic();disposeExplorers.forEach(fn=>fn());disposeScroll();clock.dispose()};
}
