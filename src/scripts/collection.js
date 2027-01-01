// Read only the published collection from this origin.
async function records(signal){
 const res=await fetch('/content.json',{cache:'no-store',signal});
 return res.ok?res.json():null;
}
function add(node,tag,css='',text=''){
 const el=document.createElement(tag);el.className=css;el.textContent=text;
 if(text)el.dir='auto';
 node.append(el);return el;
}
function image(node,uri,alt){
 if(!/^data:image\/(webp|png|jpeg);base64,/.test(uri||''))return;
 const el=add(node,'img');el.alt=alt;el.src=uri;el.loading='lazy';
}
export function collection(){
 const home=document.querySelector('.store-feature'),work=document.querySelector('#folio'),about=document.querySelector('.about-book');
 if(!home&&!work&&!about)return ()=>{};
 const controller=new AbortController();
 let running=0;
 const stop=()=>{controller.abort();cancelAnimationFrame(running)};
 records(controller.signal).then(data=>{
   if(!data||controller.signal.aborted)return;
   const visible=data.projects.filter(p=>!p.draft).sort((a,b)=>Number(a.order)-Number(b.order));
   const quotes=data.quotes.filter(q=>q.approved&&!q.draft);
   if(about){
     if(!quotes.length)return;
     const group=add(about,'section','client-notes wrap');
     add(group,'h2','','In their words.');
     for(const q of quotes){
       const el=add(group,'figure');
       add(el,'blockquote','','“'+q.quote+'”');
       const by=add(el,'figcaption');image(by,q.avatar,'');
       const person=add(by,'div');add(person,'b','',q.name);add(person,'span','',[q.role,q.company].filter(Boolean).join(' · '));
     }
     return;
   }
   const list=home?visible.filter(p=>p.featured):visible;
   const anchor=home||work.querySelector('.chapter');
   if(work){
    for(const el of work.querySelectorAll('.chapter')){
      const off=data.hidden.includes(el.id);
      el.hidden=off;
      const tab=work.querySelector('a[href="#'+el.id+'"]');
      if(tab)tab.hidden=off;
    }
    if(data.hidden.some(id=>['social','begood'].includes(id))){
      const snaps=work.querySelector('.snaps');
      snaps.replaceChildren();
      const covers=visible.filter(p=>p.cover).slice(0,3);
      if(!covers.length){snaps.hidden=true;snaps.style.display='none'}
      for(const p of covers)image(add(snaps,'span','snap'),p.cover,'');
    }
   }else if(data.hidden.includes('begood')||list.length)home.hidden=true;
   const rows=[];
   for(const project of list){
     const section=document.createElement('article');section.id='project-'+project.id;
     section.className='studio-project wrap';anchor.before(section);
     const text=add(section,'div','project-copy');
     add(text,'p','project-type',[project.category,project.year].filter(Boolean).join(' · '));
     add(text,'h2','',project.title);
     if(project.client&&project.client!==project.title)add(text,'strong','',project.client);
     add(text,'p','',project.summary);
     const visual=add(section,'div','project-gallery');
     const images=[project.cover,...(project.gallery||[])].filter(Boolean);
     if(images.length)images.forEach((img,i)=>image(visual,img,project.title+' '+(i+1)));
     else section.classList.add('text-project');
     rows.push({section,visual,images:[...visual.children]});
     if(work){
       const link=add(work.querySelector('.work-guide nav'),'a','',project.title);link.href='#'+section.id;
       if(project.services)add(text,'p','project-service',project.services);
       if(project.body)add(text,'p','project-story',project.body);
       if(project.results)add(text,'p','project-outcome',project.results);
       if(/^https?:\/\//i.test(project.url||'')){
         const a=add(text,'a','','Visit project');a.href=project.url;a.target='_blank';a.rel='noopener noreferrer';
       }
     }else add(text,'a','','Explore project').href='/work/#'+section.id;
   }
   const target=document.getElementById(location.hash.slice(1));
   if(target&&target.id.startsWith('project-'))target.scrollIntoView({behavior:'instant'});
   if(!rows.length)return;
   const media=matchMedia('(prefers-reduced-motion: reduce)');
   function tick(){
     running=0;
     for(const {section,visual,images} of rows){
       const rect=visual.getBoundingClientRect(),halt=media.matches||work?.classList.contains('stopped');
       if(rect.bottom<-40||rect.top>innerHeight+40)continue;
       const p=Math.max(0,Math.min(1,(innerHeight*.9-rect.top)/Math.max(1,rect.height*.72+innerHeight*.34)));
       const active=halt?0:p*(images.length-1);
       images.forEach((img,i)=>{
         const mix=active-i;
         img.style.transform='rotate('+((halt?0:(.5-p)*7)+Math.max(-1,Math.min(1,mix))*-4)+'deg) scale('+(1-Math.min(1,Math.abs(mix))*.07)+')';
         img.style.opacity=String(Math.max(0,1-Math.abs(mix)));
       });
     }
   }
   const update=()=>{if(!running)running=requestAnimationFrame(tick)};
   for(const name of ['scroll','resize'])window.addEventListener(name,update,{passive:true,signal:controller.signal});
   work?.querySelector('.freeze')?.addEventListener('click',update,{signal:controller.signal});
   tick();
 }).catch(()=>{ /* Core pages are available without optional data. */ });
 return stop;
}
