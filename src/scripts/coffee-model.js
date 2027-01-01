// A sealed gusset pouch and coffee beans. Y points down, +Z faces the camera.
// The photograph supplies print and foil textures only. All surfaces share a depth buffer.
const {sin,cos,PI,exp,hypot,max,min}=Math;
const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t));
function patch(nx,ny,surface,normalSign=1){
 const vertices=[],indices=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const u=i/nx,v=j/ny,p=surface(u,v),a=surface(u+.0001,v),b=surface(u,v+.0001);
   const ax=a[0]-p[0],ay=a[1]-p[1],az=a[2]-p[2],bx=b[0]-p[0],by=b[1]-p[1],bz=b[2]-p[2];
   const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,m=normalSign/(hypot(x,y,z)||1);
   vertices.push(...p,m*x,m*y,m*z);
   if(i<nx&&j<ny){
     const k=j*(nx+1)+i;
     indices.push(k,k+1,k+nx+1,k+nx+1,k+1,k+nx+2);
   }
 }
 return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
function buildBag(compact){
 function face(u,v,side){
   const x=2*u-1,inflate=smooth((v-.105)/.25),rim=smooth(v/.08);
   const edge=1-x*x;
   const corner=.019*smooth((Math.abs(x)-.93)/.07)*(1-smooth(min(v,1-v)/.025));
   const width=.63-.042*inflate+.007*sin(6*v)*rim;
   const fold=.004*sin(29*v+9*x)*x**8*inflate+.004*sin(46*u+5*v)*exp(-((v-.13)**2)/.005);
   const seal=.013*exp(-(((v-.087)*115)**2))-.006*exp(-(((v-.111)*140)**2));
   const z=.009+seal+inflate*(.145+.062*v+.085*(1-x**4)*(.74+.26*sin(v*PI)))+fold*rim+.007*sin(8*x+v*9)*edge;
   const px=x*(width-corner),py=2*v-1+corner*(v<.5?1:-1)+.006*sin(6*u)*rim;
   // UVs follow the photographic seams so the tabletop stays outside the material.
   // Double-sided print: keep the mark and lettering readable on the return pass.
   return [px,py,z*side,.043+.914*(side>0?u:1-u),.019+.963*v];
 }
 const parts=[patch(compact?18:42,compact?26:58,(u,v)=>face(u,v,1)),patch(compact?18:42,compact?26:58,(u,v)=>face(u,v,-1),-1)];
 for(const sign of [-1,1]){
   parts.push(patch(8,compact?26:58,(u,v)=>{
     const [x,y,z]=face((sign+1)/2,v,1);
     const crease=(1-Math.abs(2*u-1))*.085*smooth(v/.24)*(1-smooth((v-.84)/.16));
     return [x-sign*crease,y,z*(1-2*u),.049+.025*u,.19+.34*v];
   },sign));
   parts.push(patch(24,6,(u,v)=>{
     const [x,y,z]=face(u,(sign+1)/2,1);
     return [x,y,z*(2*v-1),.056,.35];
   },-sign));
 }
 return parts;
}
function bean(){
 return patch(32,14,(u,v)=>{
   const a=(u-.5)*2*PI,b=(v-.5)*PI,c=cos(b),t=sin(b),x=sin(a);
   const split=cos(a)>0?exp(-(((x+.13*sin(3*t))*7.3)**2)):0;
   return [c*x*.74,t,c*(cos(a)*.56-.24*split+.03*sin(6*a+5*t)),-1,split];
 });
}

function makeGPU(canvas,img){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
 if(!gl)return null;
 const program=gl.createProgram();
 function shader(kind,text){
  const sh=gl.createShader(kind);gl.shaderSource(sh,text);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 point;
 attribute vec4 data;
 varying vec4 shade;
 void main(){gl_Position=vec4(point.x,-point.y,-point.z*.22,1.);shade=data;}`);
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 uniform sampler2D printMap;
 varying vec4 shade;
 void main(){
    vec3 c=shade.x<0.0 ? vec3(.365,.164,.078)*(1.0-.67*shade.y) : texture2D(printMap,shade.xy).rgb;
    gl_FragColor=vec4(c*shade.z+vec3(1.,.945,.89)*shade.w,1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 const vbo=gl.createBuffer(),ibo=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
 for(const [name,n,offset] of [['point',3,0],['data',4,12]]){
  const slot=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot,n,gl.FLOAT,false,28,offset);
 }
 gl.enable(gl.DEPTH_TEST);
 return {
   size:720,
   draw(points,indices){
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.bufferData(gl.ARRAY_BUFFER,points,gl.DYNAMIC_DRAW);
    if(!this.indexed){gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);this.indexed=true}
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
   },
   dispose(){gl.deleteTexture(texture);gl.deleteBuffer(vbo);gl.deleteBuffer(ibo);gl.deleteProgram(program)}
 };
}

// Fallback for browsers without hardware acceleration. Use the same model and UVs.
let material;
function loadMaterial(){
 if(!material){
   const image=new Image();
   image.src='/cases/roasted-coffee.webp';
   material=image.decode().then(()=>image).catch(error=>{material=null;throw error});
 }
 return material;
}
let sharedPixels;
function makeCPU(canvas,img){
 const ctx=canvas.getContext('2d'),source=document.createElement('canvas');
 source.width=img.naturalWidth;source.height=img.naturalHeight;
 if(!sharedPixels){
   const sc=source.getContext('2d');sc.drawImage(img,0,0);
   sharedPixels=sc.getImageData(0,0,source.width,source.height).data;
 }
 const tex=sharedPixels;
 let pixels,zbuf;
 return {size:610,dispose(){},draw(p,idx){
  const w=canvas.width;
  if(pixels?.width!==w){pixels=ctx.createImageData(w,w);zbuf=new Float32Array(w*w)}
  const out=pixels.data;out.fill(0);zbuf.fill(-10);
  for(let i=0;i<p.length;i+=7){p[i]=(p[i]+1)*w*.5;p[i+1]=(p[i+1]+1)*w*.5}
  for(let k=0;k<idx.length;k+=3){
    const a=idx[k]*7,b=idx[k+1]*7,c=idx[k+2]*7;
    const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],cx=p[c],cy=p[c+1];
    const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(d)<.0001)continue;
    const x0=max(0,Math.ceil(min(ax,bx,cx))),x1=min(w-1,Math.floor(max(ax,bx,cx)));
    const y0=max(0,Math.ceil(min(ay,by,cy))),y1=min(w-1,Math.floor(max(ay,by,cy)));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const l=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d;
     const m=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d,n=1-l-m;
     if(l<-.0001||m<-.0001||n<-.0001)continue;
     const z=l*p[a+2]+m*p[b+2]+n*p[c+2],pos=y*w+x;
     if(z<zbuf[pos])continue;
     zbuf[pos]=z;
     const u=l*p[a+3]+m*p[b+3]+n*p[c+3],v=l*p[a+4]+m*p[b+4]+n*p[c+4];
     const light=l*p[a+5]+m*p[b+5]+n*p[c+5],spec=255*(l*p[a+6]+m*p[b+6]+n*p[c+6]);
     const tx=u*source.width-.5,ty=v*source.height-.5;
     const q=((tx|0)+(ty|0)*source.width)*4,o=pos*4;
     const fx=tx-(tx|0),fy=ty-(ty|0),row=q+source.width*4;
     const tint=1-.67*v;
     for(let channel=0;channel<3;channel++){
       const l=q+channel,r=row+channel;
       const pigment=u<0?(channel===0?93:channel===1?42:20)*tint:
        (tex[l]*(1-fx)+tex[l+4]*fx)*(1-fy)+(tex[r]*(1-fx)+tex[r+4]*fx)*fy;
       out[o+channel]=pigment*light+spec*(1-.055*channel);
     }
     out[o+3]=255;
    }
  }
  ctx.putImageData(pixels,0,0);
 }};
}

export function mountCoffee(intro,beat,paused,reduced,on,serviceTime){
 const holder=intro.querySelector('.bean-bag'),canvas=holder?.querySelector('canvas');
 if(!canvas)return ()=>{};
 const compact=holder.classList.contains("compact-pack");
 let dead=false,raf=0,visible=false,renderer,dirty=true,last=-100;
 let idleSeconds=0;
 let aimX=0,aimY=0,mx=0,my=0;
 let drag=null,spin=0,goal=0,orbit=0;
 if(!compact&&!reduced){
   on(canvas,'pointerdown',e=>{
     if(!e.isPrimary||e.button!==0||paused())return;
     drag={x:e.clientX,start:spin+orbit,id:e.pointerId};
     canvas.setPointerCapture(e.pointerId);
   });
   on(canvas,'pointermove',e=>{
     if(drag?.id!==e.pointerId)return;
     drag.dx=(e.clientX-drag.x)*PI*3/canvas.clientWidth;
   });
   on(canvas,'lostpointercapture',()=>{drag=null;goal=Math.round(spin/(2*PI))*2*PI});
 }
 const wake=()=>{if(!dead&&visible&&!document.hidden&&renderer&&!raf)raf=requestAnimationFrame(tick)};
 const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()});view.observe(intro);
 const resize=new ResizeObserver(()=>{dirty=true;wake()});resize.observe(holder);
 on(intro,'pointermove',e=>{
   if(e.pointerType==='touch'||paused()||drag)return;
   if(serviceTime){
     const box=intro.getBoundingClientRect();
     aimX=((e.clientX-box.left)/box.width-.5)*.7;
     aimY=((e.clientY-box.top)/box.height-.5)*.38;
   }else{
     aimX=(e.clientX/innerWidth-.68)*.93;aimY=(e.clientY/innerHeight-.5)*.42;
   }
 });
 on(intro,'pointerleave',()=>{aimX=aimY=0});
 on(document,'visibilitychange',wake);
 const pauseButton=intro.closest('.intro-scene')?.querySelector('.stop-motion');
 if(pauseButton)on(pauseButton,'click',()=>{dirty=true;wake()});
 const parts=buildBag(compact),seed=compact?null:bean(),count=compact?0:6;
 const objects=[...parts,...Array(count).fill(seed)];
 const points=new Float32Array(objects.reduce((n,m)=>n+m.vertices.length/8,0)*7);
 const indices=new Uint16Array(objects.reduce((n,m)=>n+m.indices.length,0));
 let base=0,head=0;
 for(const obj of objects){
   for(const i of obj.indices)indices[head++]=i+base;
   base+=obj.vertices.length/8;
 }
 let cursor=0;
 function project(mesh,yaw,pitch,roll,scale,tx,ty,tz){
   const ca=cos(yaw),sa=sin(yaw),cb=cos(pitch),sb=sin(pitch),cc=cos(roll),sc=sin(roll);
   const xx=ca*cc-sa*sb*sc,xy=-cb*sc,xz=sa*cc+ca*sb*sc;
   const yx=ca*sc+sa*sb*cc,yy=cb*cc,yz=sa*sc-ca*sb*cc;
   const zx=-sa*cb,zy=sb,zz=ca*cb,v=mesh.vertices;
   for(let i=0;i<v.length;i+=8){
     const x=v[i]*scale,y=v[i+1]*scale,z=v[i+2]*scale;
     const depth=x*zx+y*zy+z*zz+tz,k=.69/(1-depth*.16);
     points[cursor++]=(x*xx+y*xy+z*xz+tx)*k;
     points[cursor++]=(x*yx+y*yy+z*yz+ty)*k;
     points[cursor++]=depth;
     points[cursor++]=v[i+3];points[cursor++]=v[i+4];
     const nx=v[i+5]*xx+v[i+6]*xy+v[i+7]*xz,ny=v[i+5]*yx+v[i+6]*yy+v[i+7]*yz,nz=v[i+5]*zx+v[i+6]*zy+v[i+7]*zz;
     const diffuse=max(0,-.46*nx-.54*ny+.7*nz);
     const gloss=max(0,-.42*nx-.23*ny+.877*nz)**36;
     const rim=max(0,.91*nx-.27*ny+.31*nz)**12;
     points[cursor++]=.66+diffuse*.64;
     points[cursor++]=.082*gloss+.125*rim+.024*(1-Math.abs(nz))**3;
   }
 }
 function tick(now){
   raf=0;
   if(!visible||document.hidden||dead)return;
   const t=reduced?1.44:serviceTime?serviceTime():beat()*6.1;
   if(t>=0&&t<6.11&&(dirty||now-last>(renderer.size===610?30:12))){
     if(dirty){
       const size=Math.max(1,min(renderer.size,Math.round(canvas.clientWidth*min(2,max(1.6,devicePixelRatio||1)))));
       if(canvas.width!==size||canvas.height!==size)canvas.width=canvas.height=size;
       dirty=false;
     }
     // Continue the product motion after the service purchase animation settles.
     if(serviceTime&&t>=5.29)idleSeconds+=min(.05,(now-last)*.001);
     else idleSeconds=0;
     const clock=t+idleSeconds;
     const dt=min(.055,(now-last)*.001);

     last=now;cursor=0;
     mx+=(aimX-mx)*(1-exp(-dt*8));my+=(aimY-my)*(1-exp(-dt*8));
     const launch=1-smooth(t/1.68),burst=exp(-(((t-2.34)/.61)**2));
     // Take a short backswing, turn through the purchase beat and settle facing front.
     // Only the service scene remains mounted long enough to repeat the orbit.
     const cycle=clock%8.6;
     const u=min(1,max(0,(cycle-2.12)/2.43));
     const turn=u*u*u*(10+u*(6*u-15));
     const windup=smooth((cycle-1.54)/.62)*(1-smooth((cycle-2.16)/.62));
     const settle=exp(-(((cycle-4.43)/.27)**2));
     const sweep=sin(PI*turn);
     orbit=2*PI*(turn+Math.floor(clock/8.6))-.29*windup+.17*settle;
     if(drag)goal=drag.start+(drag.dx||0)-orbit;
     spin+=(goal-spin)*(1-exp(-dt*(drag?20:5.5)));
     const phase=clock*1.46;
     const yaw=compact ? .63*sin(phase+.3)+mx*.45 :
       1.13*launch-.23*cos((clock-2.05)*1.49)+orbit+spin+mx*.72;
     const roll=compact ? -.09+.115*sin(clock*1.64) :
       -.066+.081*sin(phase)+.13*launch+.18*sin(2*PI*turn)-.067*windup;
     const pitch=.092*cos(1.54*clock)-.024+.15*sweep+my*.72;
     const lift=.037*sin(clock*1.72)-.04*burst-(compact?0:.077*sweep);
     const scale=compact?1.02:1.02+.047*burst-.056*sweep+.023*settle;
     for(const part of parts)project(part,yaw,pitch,roll,scale,0,lift,0);
     for(let i=0;i<count;i++){
       const a=i*PI*2/count+clock*.58+.19*sin(i*4)+.58*turn+.58*Math.floor(clock/8.6);
       const r=1.02+.076*sin(i*17)+burst*.075+sweep*.09;
       const x=r*cos(a),z=r*sin(a),y=.73*sin(a)+.14*cos(3*a+i)+x*.2-.1*sweep;
       project(seed,a*1.86+i,a*1.32,i+clock*(1+i%3*.31),.068+.024*(i%3),x,y,z);
     }
     renderer.draw(points,indices);
     holder.classList.add('modeled');
   }
   if(!reduced&&!paused()&&t>=0&&t<6.11)wake();
 }
 // Sleep for the five other chapters, even when the carousel remains in view.
 const timer=reduced||!beat?null:setInterval(()=>{if(visible&&!paused()&&beat()>=0&&beat()<1)wake()},160);
 async function start(){
   if(dead)return;
   const stock=await loadMaterial();
   if(dead)return;
   renderer=makeGPU(canvas,stock)||makeCPU(canvas,stock);
   dirty=true;wake();
 }
 const lost=e=>{e.preventDefault();renderer=null;cancelAnimationFrame(raf);raf=0};
 canvas.addEventListener('webglcontextlost',lost);
 const init=()=>start().catch(error=>{if(!dead)console.error('Coffee renderer',error)});
 on(canvas,'webglcontextrestored',init);
 init();
 return ()=>{dead=true;canvas.removeEventListener('webglcontextlost',lost);cancelAnimationFrame(raf);clearInterval(timer);view.disconnect();resize.disconnect();renderer?.dispose();holder.classList.remove('modeled')};
}
