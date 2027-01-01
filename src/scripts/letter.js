import gsap from '../vendor/gsap/index.js';

export function letter(){
 const form=document.querySelector('[data-brief]');
 if(!form)return ()=>{};
 const ctl=new AbortController();
 const on=(target,evt,fn)=>target.addEventListener(evt,fn,{signal:ctl.signal});
 const picks=[...form.querySelectorAll('[data-service]')],status=form.querySelector('.send-state');
 const topic=document.querySelector('.note-topic'),orbit=document.querySelector('.mail-orbit');
 const paper=orbit.querySelector('.note-paper'),seal=orbit.querySelector('.mail-seal');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const guide=document.querySelector('.guide');
 const feel=pose=>{if(guide)guide.src='/mascot/full-body/'+pose+'.webp'};
 const service=new URLSearchParams(location.search).get('service');
 const hit=picks.find(el=>el.dataset.service===service);
 if(hit)hit.checked=true;
 const ctx=gsap.context(()=>{
   if(reduced.matches)return;
   const reveal=gsap.timeline()
    .from('.post-side h1 span',{yPercent:17,rotationX:32,stagger:.09,duration:.81,ease:'power3.out'},0)
    .from('.topic-list label',{y:13,scale:.92,stagger:.035,duration:.58,ease:'back.out(1.35)'},0)
    .from(orbit,{yPercent:14,rotation:-12,scale:.78,duration:.91,ease:'back.out(1.21)'},0)
    .from(paper,{yPercent:19,rotation:-5,duration:.77,ease:'back.out(1.36)'},.17)
    .from(seal,{rotation:-29,scale:.36,duration:.57,ease:'back.out(1.7)'},.38);
   if(document.documentElement.dataset.passing)reveal.time(.32,true);
   gsap.to(orbit,{yPercent:-3.3,duration:3.4,yoyo:true,repeat:-1,delay:.91-reveal.time(),ease:'sine.inOut'});
   const tilt=gsap.quickTo(orbit,'rotationY',{duration:.62,ease:'power3.out'});
   on(window,'pointermove',e=>{if(e.pointerType==='mouse')tilt((e.clientX/innerWidth-.5)*15)});
 });
 let bounce;
 function display(msg,error=false){status.textContent=msg;status.classList.toggle('error',error)}
 const selected=()=>picks.filter(el=>el.checked);
 function update(el){
   if(el?.checked)for(const p of picks)if(el!==p&&(el===picks.at(-1)||p===picks.at(-1)))p.checked=false;
   const list=selected();
   topic.textContent=list.length ? list[0].value+(list.length>1?' + '+(list.length-1):''):'Project enquiry';
   if(el&&!reduced.matches){
     bounce?.kill();
     bounce=gsap.timeline().to(paper,{yPercent:8,duration:.17,ease:'power2.inOut'}).to(paper,{yPercent:0,duration:.52,ease:'back.out(2)'})
       .fromTo(seal,{rotation:-12},{rotation:0,duration:.51,ease:'back.out(2)'},.05)
       .fromTo(el.nextElementSibling,{scale:.95},{scale:1,duration:.42,ease:'back.out(1.8)'},0);
   }
 }
 update();picks.forEach(p=>on(p,'change',()=>{update(p);feel('curious')}));
 const fallback=form.querySelector('.copy-text');
 on(form,'input',()=>{fallback.hidden=true;display('');feel('curious')});
 function brief(){
   if(!selected().length){display('Choose a service or select “Not sure yet”.',true);feel('crying');picks[0].focus();return}
   for(const input of form.querySelectorAll('[required]'))input.setCustomValidity(input.value.trim()?'':'Please fill in this field.');
   const {email,phone}=form.elements;
   const digits=(phone.value.match(/\p{Nd}/gu)||[]).length;
   email.setCustomValidity(email.value.trim()||phone.value.trim()?'':'Add an email or a phone number.');
   phone.setCustomValidity(phone.value.trim()&&digits<8?'Please enter the full phone number.':'');
   if(!form.reportValidity()){feel('crying');return}
   feel('happy');
   const f=new FormData(form);
   const read=k=>String(f.get(k)||'').trim();
   return ['Hi ctrldone, I’m '+read('name')+'.','I’d like help with '+f.getAll('service').join(', ')+'.',read('details'),'Needed: '+read('timeline'),read('email')&&'Email: '+read('email'),read('phone')&&'Phone: '+read('phone')].filter(Boolean).join('\n\n');
 }
 const send=form.querySelector('.post-submit');
 on(form,'submit',async e=>{
   e.preventDefault();
   const text=brief();if(!text||send.disabled)return;
   const f=new FormData(form);
   const body=JSON.stringify({name:f.get('name'),email:f.get('email'),phone:f.get('phone'),website:f.get('website'),brief:text});
   send.disabled=true;feel('curious');display('Sending…');
   try{
     const res=await fetch('/api/lead',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(15000)});
     if(res.status===429){feel('crying');display('Too many requests from here just now. Please try again later, or use “Review on WhatsApp”.',true);return}
     if(!res.ok||!(await res.json()).ok)throw new Error();
     form.reset();update();feel('happy');display('Got it. We’ll get back to you using the contact details you gave.');
   }catch{feel('crying');display('We couldn’t send it from here. Please use “Review on WhatsApp” or “Copy brief”.',true)}
   finally{send.disabled=false}
 });
 on(form.querySelector('[data-whatsapp]'),'click',()=>{
   const text=brief();if(!text)return;
   window.open('https://wa.me/'+form.dataset.wa+'?text='+encodeURIComponent(text),'_blank','noopener,noreferrer');
   display('Review it in WhatsApp and press Send there. If the tab didn’t open, copy your brief.');
 });
 on(form.querySelector('[data-copy]'),'click',async()=>{
    const text=brief();if(!text)return;
    try{await navigator.clipboard.writeText(text);display('Brief copied. Paste it into your chat when you’re ready.')}
    catch{fallback.value=text;fallback.hidden=false;fallback.select();display('Select Copy to keep your brief.')}
 });
 return ()=>{ctl.abort();bounce?.kill();ctx.revert()};
}
