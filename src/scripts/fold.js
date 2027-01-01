// A pleated annular surface. Cross-sections twist as the ring turns.
// Both phase and scroll feed the same geometry, with no accumulated scroll offset.
const VS=`#version 300 es
precision highp float;
in vec2 param;
uniform vec4 pose;
uniform float morph;
out vec3 world;
out vec3 n;
out float ridge,edge,side;
mat2 rotation(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 form(float t,float u,float depth){
 float f=pose.x;
 float twist=t*1.50+.75*sin(t*2.+f*.83)+.48*f+.55*morph;
 vec2 v=vec2(cos(u),sin(u));
 vec2 section=rotation(twist)*(vec2(.31,.158)*sign(v)*pow(abs(v),vec2(.58)))*depth;
 float rad=.586+.039*sin(3.*t-.5*f)+section.x;
 vec3 p=vec3(rad*cos(t),rad*sin(t),.166*sin(2.*t+f*.54)+section.y);
 p.yz=rotation(.42+.15*cos(.69*f)+pose.z*.29+morph*.9)*p.yz;
 p.xz=rotation(-.35+.23*sin(.52*f)+pose.y*.42+.24*morph)*p.xz;
 p.xy=rotation(.18+pose.w+.35*morph)*p.xy;
 return p;
}
void main(){
 float t=param.x,u=param.y;
 float wave=.5+.5*cos(t*84.);
 float depth=.81+.19*pow(wave,.55);
 world=form(t,u,depth);
 vec3 a=form(t+.001,u,depth)-form(t-.001,u,depth);
 vec3 b=form(t,u+.002,depth)-form(t,u-.002,depth);
 n=normalize(cross(a,b));
 side=sin(t*84.);
 edge=cos(u);
 ridge=wave;
 float w=1.-world.z*.16;
 gl_Position=vec4(world.xy*(1.+.1*morph),-world.z*.8,w);
}`;
const FS=`#version 300 es
precision highp float;
in vec3 world,n;
in float ridge,edge,side;
out vec4 pixel;
void main(){
 vec3 geo=normalize(cross(dFdx(world),dFdy(world)));
 vec3 N=normalize(mix(n,geo,.43));
 vec3 L=normalize(vec3(-.56,.76,.5));
 float base=clamp(.48+.52*dot(N,L),0.,1.);
 float ao=clamp(.65+world.z*.45+length(world.xy)*.26,.25,1.);
 float lit=(.25+.75*base)*ao*(.61+.39*ridge);
 float shine=pow(max(dot(reflect(vec3(0.,0.,-1.),N),L),0.),16.);
 float rim=pow(1.-abs(N.z),3.);
 vec3 col=mix(vec3(.185,.019,.009),vec3(1.36,.257,.063),smoothstep(.08,.95,lit));
 col+=vec3(.13,.027,.013)*ridge+vec3(.38,.30,.23)*shine*ao+vec3(.14,.060,.032)*rim;
 col+=vec3(.12,.063,.045)*pow(ridge,6.)*base;
 col+=.011*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5);
 pixel=vec4(col,1.);
}`;
function software(canvas){
 const ctx=canvas.getContext('2d'); if(!ctx)return ()=>{};
 return (t,x,y,spin,p)=>{
  const w=canvas.width;ctx.setTransform(w/2,0,0,w/2,w/2,w/2);ctx.clearRect(-1,-1,2,2);
  const leaves=[];
  for(let i=0;i<84;i++){
   const a=i*Math.PI/42,ang=a+spin+.3*p,b=a*1.5+t*.48+.65*Math.sin(2*a+t*.83);
   const rad=.59+.04*Math.sin(3*a-.5*t);
   leaves.push({z:Math.sin(ang+.55+t*.12),a:ang,b,rad});
  }
  leaves.sort((a,b)=>a.z-b.z).forEach(({a,b,rad,z})=>{
    ctx.save();ctx.translate(Math.cos(a)*rad,Math.sin(a)*rad*(.87+y*.1));ctx.rotate(a+.4*Math.sin(b*2)+x*.28);
    const width=.2+.125*Math.abs(Math.cos(b)),height=.073+.062*Math.abs(Math.sin(b));
    const grad=ctx.createLinearGradient(0,-height,0,height);grad.addColorStop(0,'#c5d9da');grad.addColorStop(.22,'#78969a');grad.addColorStop(.62,'#425e63');grad.addColorStop(1,'#1d2c32');
    ctx.fillStyle=grad;ctx.beginPath();ctx.roundRect(-width,-height,width*2,height*2,.05);ctx.fill();ctx.restore()
  })
 }
}
export function renderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(!gl)return software(canvas);
 const program=gl.createProgram();
 for(const [kind,source] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){
  const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 gl.linkProgram(program);gl.useProgram(program);
 const M=84*10,N=48,P=[],I=[];
 for(let i=0;i<=M;i++)for(let j=0;j<=N;j++){
  P.push(i/M*2*Math.PI,j/N*2*Math.PI);
  if(i<M&&j<N){let a=i*(N+1)+j,b=a+N+1;I.push(a,b,a+1,b,b+1,a+1)}
 }
 const vertex=gl.createBuffer(),index=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(P),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(program,'param');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);
 const pose=gl.getUniformLocation(program,'pose'),morph=gl.getUniformLocation(program,'morph');
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 const render=(t,x,y,spin,p)=>{
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4f(pose,t,x,y,spin);gl.uniform1f(morph,p);
  gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0)
 };
 render.dispose=()=>{gl.deleteBuffer(index);gl.deleteBuffer(vertex);gl.deleteProgram(program)};
 return render
}
