/* Procedural jewellery meshes and a dependency-free WebGL studio renderer. */
const TAU = 2 * Math.PI;
const add = (a,b) => a.map((v,i)=>v+b[i]);
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const mul = (a,s) => a.map(v=>v*s);
const dot = (a,b) => a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = a => mul(a,1/(Math.hypot(...a)||1));
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const rotatePoint = (q,angle,offset) => add([q[0],q[1]*Math.cos(angle)+q[2]*Math.sin(angle),q[2]*Math.cos(angle)-q[1]*Math.sin(angle)],offset);
const METALS = {
  'Yellow gold':[0.91,0.62,0.27], 'White gold':[0.76,0.77,0.8],
  'Rose gold':[0.92,0.59,0.48], 'Platinum':[0.78,0.79,0.81], 'Silver':[0.83,0.84,0.86]
};
const STONES = {
  'Blue sapphire':[[0.044,0.19,0.68],1.77], 'Diamond':[[0.87,0.94,1.0],2.42], 'Emerald':[[0.035,0.53,0.27],1.57],
  'Ruby':[[0.61,0.045,0.13],1.77], 'Pink sapphire':[[0.88,0.30,0.48],1.77], 'Yellow sapphire':[[0.94,0.55,0.12],1.77]
};
const vertex = `
attribute vec3 aPosition;
attribute vec3 aNormal;
uniform mat4 uProjection;
uniform mat4 uView;
varying vec3 vPosition;
varying vec3 vNormal;
void main() {
  vPosition=aPosition; vNormal=aNormal;
  gl_Position=uProjection*uView*vec4(aPosition,1.0);
}`;
const fragment = `
precision highp float;
uniform vec3 uEye;
uniform vec3 uBase;
uniform float uIor;
uniform float uKind;
varying vec3 vPosition;
varying vec3 vNormal;
vec3 env(vec3 d) {
  float sky=smoothstep(-0.80,0.92,d.y);
  vec3 b=mix(vec3(.13,.105,.075),vec3(.76,.71,.64),sky);
  float key=pow(max(0.0,dot(d,normalize(vec3(-.70,.90,.49)))),19.0);
  float fill=pow(max(0.0,dot(d,normalize(vec3(.95,.38,-.49)))),12.0);
  float rim=pow(max(0.0,dot(d,normalize(vec3(-.22,.47,-.94)))),36.0);
  float strip=pow(max(0.0,dot(d,normalize(vec3(.12,.33,.92)))),48.0);
  float dark=smoothstep(.45,.97,dot(d,normalize(vec3(.45,-.14,.80))));
  b*=1.0-.68*dark;
  return b+key*vec3(3.2,2.95,2.65)+fill*vec3(1.60,1.74,2.02)+rim*vec3(2.4,2.05,1.49)+strip*vec3(2.58,2.64,2.78);
}
vec3 displayColour(vec3 colour) {
  colour=1.0-exp(-max(colour,vec3(0.0))*1.39);
  return pow(colour,vec3(.55));
}
void main() {
  if(uKind>1.5) {
    vec2 uv=vPosition.xz/vec2(1.25,.76);
    float shadow=exp(-5.9*dot(uv,uv));
    gl_FragColor=vec4(.34,.24,.14,shadow*.235);
    return;
  }
  vec3 N=normalize(vNormal);
  vec3 V=normalize(uEye-vPosition);
  float ndv=clamp(dot(N,V),0.0,1.0);
  vec3 R=reflect(-V,N);
  vec3 reflected=env(normalize(R));
  vec3 colour;
  if(uKind<.5) {
    vec3 soft=env(normalize(R*.80+N*.20));
    vec3 f0=pow(uBase,vec3(1.4));
    vec3 fr=f0+(vec3(1.0)-f0)*pow(1.0-ndv,4.4);
    float key=max(dot(N,normalize(vec3(-.4,.84,.30))),0.0);
    colour=(reflected*.68+soft*.32)*fr+uBase*(.04+.072*key);
  } else {
    float f0=pow((uIor-1.0)/(uIor+1.0),2.0);
    float fres=f0+(1.0-f0)*pow(1.0-ndv,4.4);
    vec3 T=refract(-V,N,1.0/uIor);
    vec3 ray=normalize(reflect(T,normalize(vec3(N.x,-N.y*.52+.18,N.z))));
    vec3 optical=env(ray);
    float turn=max(0.0,dot(ray,normalize(vec3(.12,.75,-.35))));
    float deep=clamp(.13+.65*turn+.32*dot(abs(N),vec3(.45,.35,.26)),.0,1.);
    float glint=pow(max(0.0,dot(R,normalize(vec3(.53,.67,.63)))),36.0);
    vec3 absorption=mix(pow(uBase,vec3(2.25)),uBase,deep);
    vec3 dispersion=vec3(env(normalize(ray+vec3(.045,-.009,.01))).r, optical.g, env(normalize(ray-vec3(.054,-.009,.01))).b);
    colour=absorption*(.21+.78*optical)+reflected*(fres*.69)+dispersion*glint*.75;
  }
  gl_FragColor=vec4(displayColour(colour),1.0);
}`;

function perspective(aspect) {
  const f=1/Math.tan(.53/2), n=.1, z=40;
  return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0]);
}
function lookAt(eye,target) {
  const z=unit(sub(eye,target)), x=unit(cross([0,1,0],z)), y=cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
function triangle(out,a,b,c,na,nb,nc) {
  const n=unit(cross(sub(b,a),sub(c,a)));
  out.push(...a,...(na||n),...b,...(nb||n),...c,...(nc||n));
}
function face(out,a,b,c,positive) {
  const n=unit(cross(sub(b,a),sub(c,a)));
  if(dot(n,positive)<0) triangle(out,a,c,b);
  else triangle(out,a,b,c);
}
function tube(out,path,radial,normal,radius=()=>[.06,.06],closed=true,sections=70,sides=12) {
  const cells=[];
  for(let j=0;j<=sections;j++){
    const u=j/sections, p=path(u), x=unit(radial(u)), y=unit(normal(u)), [r1,r2]=radius(u);
    cells.push(Array.from({length:sides},(_,i)=>{
      const angle=TAU*i/sides, ca=Math.cos(angle), sa=Math.sin(angle);
      return [add(p,add(mul(x,r1*ca),mul(y,r2*sa))),unit(add(mul(x,ca/r1),mul(y,sa/r2)))];
    }));
  }
  for(let j=0;j<sections;j++) for(let i=0;i<sides;i++){
    const end=(i+1)%sides, [p,n]=cells[j][i], [q,m]=cells[j+1][i], [r,k]=cells[j+1][end], [s,l]=cells[j][end];
    triangle(out,p,q,r,n,m,k); triangle(out,p,r,s,n,k,l);
  }
  if(!closed) for(let i=1;i<sides-1;i++){
    triangle(out,cells[0][0][0],cells[0][i][0],cells[0][i+1][0]);
    triangle(out,cells[sections][0][0],cells[sections][i+1][0],cells[sections][i][0]);
  }
}
function rod(out,a,b,r=.048,endR=r) {
  const axis=unit(sub(b,a)), ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0], x=unit(cross(axis,ref)), y=cross(axis,x);
  tube(out,t=>add(a,mul(sub(b,a),t)),()=>x,()=>y,t=>{const w=r+(endR-r)*t;return [w,w]},false,3,9);
}
function sphere(out,c,r,sides=10,rows=6) {
  const p=(x,y)=>[r*Math.sin(y)*Math.cos(x),r*Math.cos(y),r*Math.sin(y)*Math.sin(x)];
  for(let j=0;j<rows;j++) for(let i=0;i<sides;i++){
    const a=p(TAU*i/sides,Math.PI*j/rows), b=p(TAU*(i+1)/sides,Math.PI*j/rows), d=p(TAU*i/sides,Math.PI*(j+1)/rows), e=p(TAU*(i+1)/sides,Math.PI*(j+1)/rows);
    triangle(out,add(c,a),add(c,b),add(c,d),unit(a),unit(b),unit(d));
    triangle(out,add(c,d),add(c,b),add(c,e),unit(d),unit(b),unit(e));
  }
}
function outline(t,shape) {
  const a=t*TAU, x=Math.cos(a), z=Math.sin(a);
  if(shape==='Oval') return [.80*x,z];
  if(shape==='Emerald cut'||shape==='Emerald') {
    const pts=[[.70,.58],[.42,1],[-.42,1],[-.70,.58],[-.70,-.58],[-.42,-1],[.42,-1],[.70,-.58]];
    const i=Math.floor((t%1)*8), a0=pts[i], a1=pts[(i+1)%8], q=(t%1)*8-i;
    return [a0[0]+(a1[0]-a0[0])*q,a0[1]+(a1[1]-a0[1])*q];
  }
  return [x,z];
}
function gemstone(out,where,radius,shape='Round',pitch=0,low=false) {
  const n=low?8:16;
  const at=(i,scale,y)=> {
    const [x,z]=outline((i+n)%n/n,shape);
    return rotatePoint([x*radius*scale,y*radius,z*radius*scale],pitch,where);
  };
  const table=rotatePoint([0,.32*radius,0],pitch,where);
  const tip=rotatePoint([0,-.71*radius,0],pitch,where);
  const isStep=shape==='Emerald cut'||shape==='Emerald';
  for(let i=0;i<n;i++){
    const g0=at(i,1,0),g1=at(i+1,1,0);
    const t0=at(i,isStep?.64:.56,.32), t1=at(i+1,isStep?.64:.56,.32);
    const inside=at(i+.5,isStep?.81:.77,.20);
    const p0=at(i+.5,.72,-.28), p1=at(i-.5,.72,-.28);
    const up=unit(sub(at(i+.5,.75,.60),where)), down=unit(sub(at(i+.5,.75,-.5),where));
    const tableStart=out.length;
    face(out,table,t0,t1,up);
    // Subtle variation in internal reflections across the level table facet.
    const lightOffset=(Math.cos(i*2.4)*.042+Math.sin(i*1.5)*.033);
    for(let j=tableStart+3;j<out.length;j+=6){
      const n=unit(add(out.slice(j,j+3),rotatePoint([lightOffset,0,lightOffset*.55],pitch,[0,0,0])));
      out[j]=n[0];out[j+1]=n[1];out[j+2]=n[2];
    }
    face(out,g0,g1,inside,up);face(out,g0,inside,t0,up);face(out,g1,t1,inside,up);face(out,t0,inside,t1,up);
    face(out,g0,p0,g1,down);face(out,g0,p1,p0,down);face(out,p0,p1,tip,down);
  }
}
function addSetting(groups, where,r, shape,pitch,setting) {
  const {metal,stone,accent}=groups;
  const point=q=>rotatePoint(q,pitch,where);
  gemstone(stone,where,r,shape,pitch);
  const loop=(distance,height)=>t=>{const [x,z]=outline(t,shape);return point([x*r*distance,height,z*r*distance]);};
  if(setting==='Bezel'){
    tube(metal,loop(1.04,-.043),t=>unit(sub(loop(1,0)(t),where)),()=>unit(sub(point([0,1,0]),where)),()=>[.052,.067],true,64,12);
  }else{
    const a=[.12,.38,.62,.88];
    for(const t of a){
      const [x,z]=outline(t,shape);
      const p=point([x*r*.54,-.25,z*r*.55]), q=point([x*r*1.05,.055,z*r*1.05]);
      rod(metal,p,q,.034,.042); sphere(metal,q,.046);
    }
    tube(metal,loop(.77,-.16),t=>unit(sub(loop(1,0)(t),where)),()=>unit(sub(point([0,1,0]),where)),()=>[.033,.039],true,48,10);
  }
  if(setting==='Halo'){
    tube(metal,loop(1.34,-.05),t=>unit(sub(loop(1,0)(t),where)),()=>unit(sub(point([0,1,0]),where)),()=>[.087,.047],true,64,10);
    for(let i=0;i<18;i++){
      const t=i/18, pos=loop(1.32,.015)(t);
      gemstone(accent,pos,.081,'Round',pitch,true);
      const [x,z]=outline(t,shape);
      sphere(metal,point([x*r*1.53,-.012,z*r*1.53]),.030,7,5);
    }
  }
}
function ringMesh(groups,state) {
  const {metal,accent}=groups;
  const size=Number(state.size)||6, bc=(Number(state.width)||2.1)/2.1;
  const rr=1.05+(size-6)*.035, cy=-.20;
  const profile=t=>{const a=t*TAU;return [Math.cos(a),Math.sin(a),0]};
  const path=t=>add(mul(profile(t),rr),[0,cy,0]);
  tube(metal,path,profile,()=>[0,0,1],t=>[.087+.015*Math.max(0,profile(t)[1]),.105*bc*(1+.17*Math.max(0,profile(t)[1]))],true,100,18);
  const r=(Number(state.length)||7)*.0605;
  const where=[0,rr+cy+.27,0];
  addSetting(groups,where,r,state.shape,0,state.setting);
  for(const sign of [-1,1]){
    rod(metal,[sign*.29,rr+cy-.03,0],[sign*r*.46,where[1]-.17,0],.083,.052);
  }
  if(state.band==='Pavé') {
    for(const direction of [-1,1]) for(let i=0;i<7;i++){
      const a=Math.PI/2+direction*(.34+i*.103);
      const center=add(path(a/TAU),mul(profile(a/TAU),.108));
      const pitch=direction*(.34+i*.103);
      const transformed=[];
      gemstone(transformed,[0,0,0],.062,'Round',0,true);
      const ca=Math.cos(pitch),sa=Math.sin(pitch);
      for(let j=0;j<transformed.length;j+=6){
        const [x,y,z,nx,ny,nz]=transformed.slice(j,j+6);
        accent.push(x*ca-y*sa+center[0],x*sa+y*ca+center[1],z+center[2],nx*ca-ny*sa,nx*sa+ny*ca,nz);
      }
    }
  }
}
function chainArc(out,stretch,drop,position) {
  const n=24;
  for(let i=0;i<n;i++){
    const t=(i/(n-1))*2-1;
    const c=[position[0]+stretch*t,position[1]+drop*Math.pow(Math.abs(t),1.3),position[2]+.09*Math.cos(t*Math.PI/2)];
    const tilt=i%2?.74:-.74;
    const path=x=>{const a=x*TAU, y=Math.sin(a)*.045;return add(c,[Math.cos(a)*stretch/n*1.51,y*Math.cos(tilt)+t*.065*Math.cos(a),y*Math.sin(tilt)]);};
    tube(out,path,x=>{const a=x*TAU;return [Math.cos(a),Math.sin(a)*Math.cos(tilt),Math.sin(a)*Math.sin(tilt)];},()=>[0,-Math.sin(tilt),Math.cos(tilt)],()=>[.012,.012],true,14,6);
  }
}
function hangingMesh(groups,state) {
  const {metal,accent}=groups;
  if(state.type==='Pendant'){
    chainArc(metal,1.32,1.07,[0,.05,0]);
    const p=[0,-.43,.12];
    addSetting(groups,p,.56,state.shape,Math.PI/2.26,state.setting);
    const loop=t=>{const a=TAU*t;return [.065*Math.sin(a),.06+.13*Math.cos(a),.14];};
    tube(metal,loop,t=>[Math.sin(t*TAU),Math.cos(t*TAU),0],()=>[0,0,1],()=>[.038,.035],true,32,9);
    return;
  }
  for(const s of [-1,1]){
    const x=s*.66,y=s*.13;
    const hoop=t=>{const a=TAU*t;return [x+.16*Math.cos(a),y+.6+.26*Math.sin(a),.09];};
    tube(metal,hoop,t=>[Math.cos(t*TAU),Math.sin(t*TAU),0],()=>[0,0,1],()=>[.043,.039],true,38,12);
    rod(metal,[x,y+.42,.1],[x,y-.02,.11],.041);
    gemstone(accent,[x,y+.23,.15],.117,'Round',Math.PI/2.4,true);
    addSetting(groups,[x,y-.38,.14],.45,state.shape,Math.PI/2.36,state.setting);
  }
}
function program(gl) {
  const make=(type,source)=>{
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const vertexShader=make(gl.VERTEX_SHADER,vertex), fragmentShader=make(gl.FRAGMENT_SHADER,fragment);
  const prog=gl.createProgram();
  gl.attachShader(prog,vertexShader);gl.attachShader(prog,fragmentShader);gl.linkProgram(prog);
  gl.deleteShader(vertexShader);gl.deleteShader(fragmentShader);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  return prog;
}
export class JewelViewer {
  constructor(canvas, initial, forceSoftware=false) {
    this.canvas=canvas;
    const gl=forceSoftware?null:canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false,depth:true});
    if(gl){
      this.gl=gl;
      this.prog=program(gl);
      this.position=gl.getAttribLocation(this.prog,'aPosition');
      this.normal=gl.getAttribLocation(this.prog,'aNormal');
      this.u=Object.fromEntries(['uProjection','uView','uEye','uBase','uKind','uIor'].map(k=>[k,gl.getUniformLocation(this.prog,k)]));
      this.buffers={floor:gl.createBuffer(),metal:gl.createBuffer(),stone:gl.createBuffer(),accent:gl.createBuffer()};
    }else{
      this.context2d=canvas.getContext('2d',{alpha:true,willReadFrequently:true});
      if(!this.context2d)throw new Error('No drawing context available');
    }
    this.refreshMotion=matchMedia('(prefers-reduced-motion: reduce)');
    this.state=initial;
    this.setMesh(initial);
    this.reset();
    const resize=new ResizeObserver(()=>this.queueDraw());
    resize.observe(canvas);
    this.pointers=new Map();
    canvas.addEventListener('pointerdown',e=>{
      this.stopSpin();canvas.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,[e.clientX,e.clientY]);
    });
    const drop=e=>this.pointers.delete(e.pointerId);
    canvas.addEventListener('pointerup',drop);canvas.addEventListener('pointercancel',drop);canvas.addEventListener('lostpointercapture',drop);
    canvas.addEventListener('pointermove',e=>{
      const old=this.pointers.get(e.pointerId);
      if(!old)return;
      const next=[e.clientX,e.clientY];
      if(this.pointers.size===2){
        const other=Array.from(this.pointers).find(([id])=>id!==e.pointerId)[1];
        this.zoom((Math.hypot(...sub(old,other))-Math.hypot(...sub(next,other)))*.009);
      }else{
        this.yaw+=(next[0]-old[0])*.011;this.pitch=clamp(this.pitch+(next[1]-old[1])*.010,-.66,1.54);
        this.queueDraw();
      }
      this.pointers.set(e.pointerId,next);
    });
    canvas.addEventListener('wheel',e=>{if(!e.ctrlKey||document.activeElement!==canvas)return;e.preventDefault();this.zoom(Math.sign(e.deltaY)*.26);},{passive:false});
    canvas.addEventListener('keydown',e=>{
      const d=.14;
      if(e.key==='ArrowLeft')this.yaw-=d;
      else if(e.key==='ArrowRight')this.yaw+=d;
      else if(e.key==='ArrowDown')this.pitch=clamp(this.pitch-d,-.66,1.54);
      else if(e.key==='ArrowUp')this.pitch=clamp(this.pitch+d,-.66,1.54);
      else if(e.key==='+'||e.key==='=')this.zoom(-.24);
      else if(e.key==='-')this.zoom(.24);
      else if(e.key==='Home')this.reset();
      else return;
      e.preventDefault();this.stopSpin();this.queueDraw();
    });
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.stopSpin();canvas.dispatchEvent(new Event('preview-unavailable',{bubbles:true}));});
  }
  setMesh(state) {
    const gl=this.gl, meshes={floor:[],metal:[],stone:[],accent:[]};
    this.state=state;
    if(state.type==='Ring') ringMesh(meshes,state);
    else hangingMesh(meshes,state);
    const y=state.type==='Ring'?-1.38:-1.03;
    triangle(meshes.floor,[-3,y,-3],[3,y,-3],[3,y,3]);
    triangle(meshes.floor,[-3,y,-3],[3,y,3],[-3,y,3]);
    this.counts={};
    if(gl){
      for(const [name,vertices] of Object.entries(meshes)){
        this.counts[name]=vertices.length/6;
        gl.bindBuffer(gl.ARRAY_BUFFER,this.buffers[name]);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
      }
    }else this.triangles=softwareGeometry(meshes);
    this.queueDraw();
  }
  setView(view){
    this.stopSpin();
    if(view==='top'){this.yaw=.06;this.pitch=1.50;}
    else if(view==='profile'){this.yaw=1.56;this.pitch=.12;}
    else if(view==='front'){this.yaw=0;this.pitch=.09;}
    else {this.yaw=this.state.type==='Ring'?.48:.15;this.pitch=this.state.type==='Ring'?.58:.21;}
    this.queueDraw();
  }
  reset(){this.distance=this.state.type==='Ring'?5.7:5.6;this.setView('three-quarter');}
  zoom(delta){this.distance=clamp(this.distance+delta,3.2,9);this.queueDraw();}
  spin() {
    if(this.spinning){this.stopSpin();return false;}
    if(this.refreshMotion.matches){this.yaw+=Math.PI/4;this.queueDraw();return false;}
    this.spinning=true;
    let last=performance.now();
    const run=now=>{
      if(!this.spinning)return;
      if(this.context2d&&now-last<30){this.spinFrame=requestAnimationFrame(run);return;}
      this.yaw+=Math.min(now-last,65)*.00063;last=now;
      this.queueDraw();
      this.spinFrame=requestAnimationFrame(run);
    };
    this.spinFrame=requestAnimationFrame(run);
    return true;
  }
  stopSpin(){this.spinning=false;cancelAnimationFrame(this.spinFrame);this.canvas.dispatchEvent(new Event('preview-spin-stop',{bubbles:true}));}
  queueDraw(){if(!this.pending)this.pending=requestAnimationFrame(()=>{this.pending=0;this.draw();});}
  draw() {
    const {gl,canvas,u}=this;
    if(gl?.isContextLost())return;
    const ratio=Math.min(window.devicePixelRatio||1,1.85), width=Math.round(canvas.clientWidth*ratio), height=Math.round(canvas.clientHeight*ratio);
    if(!width||!height)return;
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const target=[0,this.state.type==='Ring'?-.01:.02,0];
    const eye=add(target,[this.distance*Math.sin(this.yaw)*Math.cos(this.pitch),this.distance*Math.sin(this.pitch),this.distance*Math.cos(this.yaw)*Math.cos(this.pitch)]);
    if(!gl){drawSoftware(this.context2d,this.triangles,this.state,eye,target,width,height);return;}
    gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.prog);gl.enable(gl.DEPTH_TEST);
    gl.uniformMatrix4fv(u.uProjection,false,perspective(width/height));
    gl.uniformMatrix4fv(u.uView,false,lookAt(eye,target));gl.uniform3fv(u.uEye,eye);
    const [stone,ior]=STONES[this.state.stone]||STONES.Diamond;
    for(const [name,material,kind,index] of [['floor',[0,0,0],2,1],['metal',METALS[this.state.metal]||METALS['Yellow gold'],0,1],['stone',stone,1,ior],['accent',STONES.Diamond[0],1,2.42]]){
      if(!this.counts[name])continue;
      if(name==='floor'){gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}
      else{gl.disable(gl.BLEND);gl.depthMask(true);}
      gl.bindBuffer(gl.ARRAY_BUFFER,this.buffers[name]);
      gl.enableVertexAttribArray(this.position);gl.vertexAttribPointer(this.position,3,gl.FLOAT,false,24,0);
      gl.enableVertexAttribArray(this.normal);gl.vertexAttribPointer(this.normal,3,gl.FLOAT,false,24,12);
      gl.uniform3fv(u.uBase,material);gl.uniform1f(u.uKind,kind);gl.uniform1f(u.uIor,index);
      gl.drawArrays(gl.TRIANGLES,0,this.counts[name]);
    }
  }
}

const lightDirections=[
  [unit([-.70,.90,.49]),19,[3.2,2.95,2.65]],
  [unit([.95,.38,-.49]),12,[1.60,1.74,2.02]],
  [unit([-.22,.47,-.94]),36,[2.4,2.05,1.49]],
  [unit([.12,.33,.92]),48,[2.58,2.64,2.78]]
];
const lightKey=unit([-.4,.84,.30]);
const darkReflection=unit([.45,-.14,.80]);
const glintDirection=unit([.53,.67,.63]);
const gemBounce=unit([.12,.75,-.35]);
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const v=clamp((x-a)/(b-a),0,1);return v*v*(3-2*v);};
const reflection=(v,n)=>sub(v,mul(n,2*dot(n,v)));
function lighting(d){
  const y=smooth(-.8,.92,d[1]), dark=1-.68*smooth(.45,.97,dot(d,darkReflection));
  const panelColour=[lerp(.13,.76,y)*dark,lerp(.105,.71,y)*dark,lerp(.075,.64,y)*dark];
  for(const [normal,exponent,colour] of lightDirections){
    const strength=Math.pow(Math.max(0,dot(d,normal)),exponent);
    for(let c=0;c<3;c++)panelColour[c]+=colour[c]*strength;
  }
  return panelColour;
}
function shade(N,V,base,kind,ior=1) {
  const ndv=clamp(dot(N,V),0,1);
  const R=reflection(mul(V,-1),N);
  const reflected=lighting(R);
  let linear;
  if(kind==='metal'){
    const soft=lighting(unit(add(mul(R,.80),mul(N,.20))));
    const key=Math.max(0,dot(N,lightKey)), fres=(1-ndv)**4.4;
    linear=base.map((v,i)=>{
      const f0=v**1.4;
      return (reflected[i]*.68+soft[i]*.32)*lerp(f0,1,fres)+v*(.04+.072*key);
    });
  }else{
    const eta=1/ior;
    const v=mul(V,-1), nv=dot(N,v), k=1-eta*eta*(1-nv*nv);
    const T=sub(mul(v,eta),mul(N,eta*nv+Math.sqrt(Math.max(0,k))));
    const ray=unit(reflection(T,unit([N[0],-N[1]*.52+.18,N[2]])));
    const turn=Math.max(0,dot(ray,gemBounce));
    const deep=clamp(.13+.65*turn+.32*dot(N.map(Math.abs),[.45,.35,.26]),0,1);
    const optical=lighting(ray), glint=Math.pow(Math.max(0,dot(R,glintDirection)),36);
    const f0=((ior-1)/(ior+1))**2, fres=lerp(f0,1,(1-ndv)**4.4);
    const dispersion=[lighting(unit(add(ray,[.045,-.009,.01])))[0],optical[1],lighting(unit(sub(ray,[.054,-.009,.01])))[2]];
    linear=base.map((value,i)=>lerp(value**2.25,value,deep)*(.21+.78*optical[i])+reflected[i]*fres*.69+dispersion[i]*glint*.75);
  }
  return linear.map(v=>Math.round(255*(1-Math.exp(-Math.max(0,v)*1.39))**.55));
}
function softwareGeometry(meshes){
  const triangles=[], vertices=[], lookup=new Map();
  function vertex(data,i,kind){
    const values=data.slice(i,i+6);
    const id=kind+' '+values.map(v=>v.toFixed(5)).join(',');
    let v=lookup.get(id);
    if(!v){
      v={position:values.slice(0,3),normal:values.slice(3),screen:null,colour:null};
      lookup.set(id,v);vertices.push(v);
    }
    return v;
  }
  for(const kind of ['metal','stone','accent']){
    const points=meshes[kind];
    for(let i=0;i<points.length;i+=18){
      const a=vertex(points,i,kind), b=vertex(points,i+6,kind), c=vertex(points,i+12,kind);
      const N=unit(add(a.normal,add(b.normal,c.normal)));
      const mid=mul(add(a.position,add(b.position,c.position)),1/3);
      triangles.push({a,b,c,N,mid,kind});
    }
  }
  return {triangles,vertices,depth:null};
}
function rasterTriangle(data,depth,width,height,a,b,c){
  const [ax,ay,az]=a.screen, [bx,by,bz]=b.screen, [cx,cy,cz]=c.screen;
  if(Math.min(az,bz,cz)<=0)return;
  const minX=Math.max(0,Math.floor(Math.min(ax,bx,cx))), maxX=Math.min(width-1,Math.ceil(Math.max(ax,bx,cx)));
  const minY=Math.max(0,Math.floor(Math.min(ay,by,cy))), maxY=Math.min(height-1,Math.ceil(Math.max(ay,by,cy)));
  const denominator=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
  if(Math.abs(denominator)<.0001||minX>maxX||minY>maxY)return;
  const uX=(by-cy)/denominator, vX=(cy-ay)/denominator;
  const uY=(cx-bx)/denominator, vY=(ax-cx)/denominator;
  const uStart=uX*(minX+.5-cx)+uY*(minY+.5-cy), vStart=vX*(minX+.5-cx)+vY*(minY+.5-cy);
  const ac=a.colour,bc=b.colour,cc=c.colour;
  for(let y=minY, uRow=uStart, vRow=vStart;y<=maxY;y++,uRow+=uY,vRow+=vY){
    let u=uRow, v=vRow, index=y*width+minX;
    for(let x=minX;x<=maxX;x++,u+=uX,v+=vX,index++){
      const w=1-u-v;
      if(u<-.0001||v<-.0001||w<-.0001)continue;
      const z=az*u+bz*v+cz*w;
      if(z>=depth[index])continue;
      depth[index]=z;
      const pixel=index*4;
      data[pixel]=ac[0]*u+bc[0]*v+cc[0]*w;
      data[pixel+1]=ac[1]*u+bc[1]*v+cc[1]*w;
      data[pixel+2]=ac[2]*u+bc[2]*v+cc[2]*w;
      data[pixel+3]=255;
    }
  }
}
function drawSoftware(ctx,geometry,state,eye,target,width,height){
  const z=unit(sub(eye,target)), x=unit(cross([0,1,0],z)), y=cross(z,x);
  const factor=height/(2*Math.tan(.53/2));
  const project=p=>{
    const q=sub(p,eye), d=-dot(z,q), k=factor/d;
    return [width/2+dot(x,q)*k,height/2-dot(y,q)*k,d];
  };
  ctx.clearRect(0,0,width,height);
  const floor=state.type==='Ring'?-1.36:-1.01;
  const [sx,sy,sd]=project([0,floor,0]);
  const spread=factor/sd, shadowY=Math.max(10,spread*.24);
  ctx.save();ctx.translate(sx,sy);ctx.scale(1,shadowY/(spread*.73));
  const shadow=ctx.createRadialGradient(0,0,0,0,0,spread*.84);
  shadow.addColorStop(0,'rgba(92,61,32,.22)');shadow.addColorStop(1,'rgba(92,61,32,0)');
  ctx.fillStyle=shadow;ctx.fillRect(-spread,-spread,2*spread,2*spread);ctx.restore();
  const frame=ctx.getImageData(0,0,width,height);
  if(!geometry.depth||geometry.depth.length!==width*height)geometry.depth=new Float32Array(width*height);
  const depth=geometry.depth;depth.fill(Infinity);
  const metal=METALS[state.metal]||METALS['Yellow gold'], stone=STONES[state.stone]||STONES.Diamond, accent=STONES.Diamond;
  for(const v of geometry.vertices){v.screen=project(v.position);v.colour=null;}
  for(const {a,b,c,N,mid,kind} of geometry.triangles){
    const towards=unit(sub(eye,mid));
    if(dot(N,towards)<=.005)continue;
    if(kind==='metal'){
      for(const v of [a,b,c])v.colour??=shade(v.normal,unit(sub(eye,v.position)),metal,'metal');
      rasterTriangle(frame.data,depth,width,height,a,b,c);
    }else{
      const material=kind==='accent'?accent:stone;
      const colour=shade(N,towards,material[0],'stone',material[1]);
      rasterTriangle(frame.data,depth,width,height,{screen:a.screen,colour},{screen:b.screen,colour},{screen:c.screen,colour});
    }
  }
  ctx.putImageData(frame,0,0);
}
