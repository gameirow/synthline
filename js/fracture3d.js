// Fracture, acts III-V: the 3D half of level 2. Loaded on demand by index.html.
// The sim never knows about 3D: the track is the world X axis, the orb sits at (x+.5, y+.3, 0), and the camera
// orbits around it (side view -> 3/4 -> behind -> in front) so the "path" turns without the sim changing.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {EffectComposer,RenderPass,EffectPass,BloomEffect,ChromaticAberrationEffect,VignetteEffect,ShockWaveEffect} from 'postprocessing';

const A='assets/',TW=3.2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>(t=clamp(t,0,1),t*t*(3-2*t));
const C={cy:new THREE.Color(0x5ff2ff),vi:new THREE.Color(0xb26bff),hot:new THREE.Color(0xff4fa3),wh:new THREE.Color(0xffffff)};
function gradTex(stops,radial){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=radial?g.createRadialGradient(64,64,0,64,64,64):g.createLinearGradient(0,0,0,128);
 stops.forEach(([o,col])=>gr.addColorStop(o,col));g.fillStyle=gr;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
// glass breaking: cut a polygon by a line through p with direction angle a
const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return Math.abs(s/2)};
const cent=P=>{let x=0,y=0;for(const q of P){x+=q[0];y+=q[1]}return[x/P.length,y/P.length]};
function cut(poly,p,a){const n=[Math.sin(a),-Math.cos(a)],side=q=>(q[0]-p[0])*n[0]+(q[1]-p[1])*n[1],A=[],B=[];
 for(let i=0;i<poly.length;i++){const q=poly[i],r=poly[(i+1)%poly.length],sq=side(q),sr=side(r);(sq>=0?A:B).push(q);if(sq*sr<0){const t=sq/(sq-sr),m=[q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t];A.push(m);B.push(m)}}
 return[A,B].filter(P=>P.length>=3&&area(P)>1e-6)}

export function create(canvas,api){
 const {CEIL,FX,END}=api,X0=FX-120,X1=END+160;
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});renderer.toneMapping=THREE.NoToneMapping;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x04030a);scene.fog=new THREE.FogExp2(0x0b0720,.011);
 const camera=new THREE.PerspectiveCamera(50,1,.1,5000);scene.add(camera);
 const composer=new EffectComposer(renderer,{frameBufferType:THREE.HalfFloatType});composer.addPass(new RenderPass(scene,camera));
 const bloom=new BloomEffect({intensity:1.5,luminanceThreshold:.2,luminanceSmoothing:.3,mipmapBlur:true,radius:.72});
 const shock=new ShockWaveEffect(camera,new THREE.Vector3(),{speed:1.3,maxRadius:1.6,waveSize:.3,amplitude:.16});
 composer.addPass(new EffectPass(camera,shock,bloom));
 composer.addPass(new EffectPass(camera,new ChromaticAberrationEffect({offset:new THREE.Vector2(.0006,.0006),radialModulation:true,modulationOffset:.3}),new VignetteEffect({darkness:.4,offset:.35})));
 scene.add(new THREE.AmbientLight(0x2a2050,1.2));const moon=new THREE.DirectionalLight(0x8aa0ff,1.3);moon.position.set(-30,60,40);scene.add(moon);
 const strike=new THREE.DirectionalLight(0xc8c0ff,0);strike.position.set(20,80,-30);scene.add(strike);
 const tl=new THREE.TextureLoader(),tex=n=>{const t=tl.load(A+n);t.colorSpace=THREE.SRGBColorSpace;return t};
 const T={halo:tex('fx/kenney/light_01.png'),star:tex('fx/kenney/star_06.png')};
 const LT=['lightning','lightning_1','lightning_2','lightning3','lightning_b','lightning1_b'].map(n=>{const t=tex('fx/lightning/'+n+'.png');t.wrapS=THREE.RepeatWrapping;return t});
 const add=(m,blend=1)=>new THREE.MeshBasicMaterial(Object.assign({toneMapped:false,transparent:true,depthWrite:false,side:THREE.DoubleSide},blend?{blending:THREE.AdditiveBlending}:{},m));
 new HDRLoader().load(A+'hdri/kloppenheim_02_1k.hdr',t=>{t.mapping=THREE.EquirectangularReflectionMapping;glassMat.envMap=t;shardMat.envMap=t;glassMat.needsUpdate=shardMat.needsUpdate=true});

 // ---- the abyss: a dark mirror floor far below the floating track, with a grid ----
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(8000,8000),new THREE.MeshStandardMaterial({color:0x06050d,metalness:.9,roughness:.5,envMapIntensity:.06}));ground.rotation.x=-Math.PI/2;ground.position.y=-9;scene.add(ground);
 const grid=new THREE.GridHelper(3000,375,0x4a36a0,0x1c1548);grid.position.set(FX+300,-8.95,0);grid.material.transparent=true;grid.material.opacity=.45;grid.material.depthWrite=false;scene.add(grid);

 // ---- level geometry (track, pits, beat lines, obstacles); rebuilt if the level layout changes ----
 const trackMat=new THREE.MeshStandardMaterial({color:0x0d0b1c,metalness:.75,roughness:.3,envMapIntensity:.35});
 const railMat=new THREE.MeshBasicMaterial({color:C.cy.clone().multiplyScalar(2.2),toneMapped:false});
 const underMat=new THREE.MeshBasicMaterial({color:C.vi.clone().multiplyScalar(.35),toneMapped:false});
 const glassMat=new THREE.MeshStandardMaterial({color:0x9aa4e0,metalness:1,roughness:.08,envMapIntensity:1.7,transparent:true,opacity:.42});
 const steelMat=new THREE.MeshStandardMaterial({color:0x16142a,metalness:.85,roughness:.35});
 const pitGlow=gradTex([[0,'rgba(200,120,255,1)'],[.35,'rgba(120,50,255,.5)'],[1,'rgba(40,0,120,0)']]);
 const edgeOf=(geo,col)=>new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:col.clone(),toneMapped:false,transparent:true}));
 const lvG=new THREE.Group();scene.add(lvG);let builtL=null,OB=[],beats=null,beatX=[];
 function buildLevel(){builtL=api.L;lvG.traverse(o=>{if(o.geometry)o.geometry.dispose()});lvG.clear();OB=[];const L=api.L;
  const pits=L.filter(o=>o.t=='v'&&o.x+o.w>X0).map(o=>[o.x,o.x+o.w]);let a=X0;const segs=[];for(const p of pits){segs.push([a,p[0]]);a=p[1]}segs.push([a,X1]);
  for(const [s0,s1] of segs){const len=s1-s0;if(len<.05)continue;const mx=(s0+s1)/2;const m=new THREE.Mesh(new THREE.BoxGeometry(len,.3,TW),trackMat);m.position.set(mx,-.15,0);lvG.add(m);
   for(const z of [-TW/2,TW/2]){const r=new THREE.Mesh(new THREE.BoxGeometry(len,.05,.05),railMat);r.position.set(mx,.03,z);lvG.add(r)}
   const u=new THREE.Mesh(new THREE.BoxGeometry(len,.02,TW+.1),underMat);u.position.set(mx,-.31,0);lvG.add(u)}
  for(const [p0,p1] of pits){for(const x of [p0,p1]){const e=new THREE.Mesh(new THREE.PlaneGeometry(TW,2.6),add({map:pitGlow}));e.rotation.y=Math.PI/2;e.position.set(x,-1.3,0);lvG.add(e)}
   const f=new THREE.Mesh(new THREE.PlaneGeometry(p1-p0,TW),add({color:new THREE.Color(.5,.2,1.4),opacity:.35}));f.rotation.x=-Math.PI/2;f.position.set((p0+p1)/2,-5,0);lvG.add(f)}
  beatX=[];for(let x=Math.ceil(X0/4)*4;x<X1;x+=4)if(!pits.some(p=>x>p[0]-.1&&x<p[1]+.1))beatX.push(x);
  beats=new THREE.InstancedMesh(new THREE.BoxGeometry(.07,.02,TW),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),beatX.length);
  const m4=new THREE.Matrix4(),col=new THREE.Color(.25,.25,.4);beatX.forEach((x,i)=>{m4.makeTranslation(x,.012,0);beats.setMatrixAt(i,m4);beats.setColorAt(i,col)});lvG.add(beats);
  for(let j=0;j<L.length;j++){const o=L[j];if(o.x<X0||o.x>X1)continue;const g=new THREE.Group();let e=null;
   if(o.t=='b'||o.t=='w'||o.t=='h'){const geo=new THREE.BoxGeometry(.5,1,TW*.9);geo.translate(0,o.t=='h'?-.5:.5,0);g.add(new THREE.Mesh(geo,glassMat));e=edgeOf(geo,C.hot);g.add(e);g.position.set(o.x+.5,o.t=='h'?CEIL:0,0);g.scale.y=o.h;
    if(o.t=='h')for(const z of [-1.2,1.2]){const c=new THREE.Mesh(new THREE.BoxGeometry(.03,7,.03),steelMat);c.position.set(o.x+.5,CEIL+3.5,z);lvG.add(c)}}
   else if(o.t=='p'){const geo=new THREE.BoxGeometry(o.w,.3,TW);g.add(new THREE.Mesh(geo,steelMat));e=edgeOf(geo,C.cy);g.add(e);g.position.set(o.x+o.w/2,o.y-.15,0)}
   else if(o.t=='e'){e=new THREE.Mesh(new THREE.SphereGeometry(.3,24,12),new THREE.MeshBasicMaterial({color:C.cy.clone().multiplyScalar(3),toneMapped:false,transparent:true}));g.add(e);
    const h=new THREE.Sprite(new THREE.SpriteMaterial({map:T.halo,color:C.cy,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));h.scale.setScalar(2.4);g.add(h);g.position.set(o.x+.5,o.y,0)}
   else if(o.t=='k'){for(let k=0;k<3;k++){const ch=new THREE.Mesh(new THREE.PlaneGeometry(.3,TW*.7),add({color:C.wh.clone().multiplyScalar(2)}));ch.rotation.x=-Math.PI/2;ch.position.set(k*.42,.03,0);g.add(ch)}g.position.set(o.x+.1,0,0)}
   else if(o.t=='q'){const pc=o.live?C.hot:C.cy;for(const z of [-TW/2,TW/2]){const geo=new THREE.BoxGeometry(.14,1.4,.14);geo.translate(0,.7,0);const p=new THREE.Mesh(geo,steelMat);p.position.z=z;g.add(p);
     const cap=new THREE.Mesh(new THREE.BoxGeometry(.24,.1,.24),new THREE.MeshBasicMaterial({color:pc.clone().multiplyScalar(3),toneMapped:false}));cap.position.set(0,1.42,z);g.add(cap)}
    e=new THREE.Mesh(new THREE.PlaneGeometry(TW,1.15),add({map:LT[j%LT.length],color:pc.clone().multiplyScalar(2.5)}));e.rotation.y=Math.PI/2;e.position.y=.6;g.add(e);g.position.set(o.x+.5,0,0)}
   else continue;
   g.userData={o,j,e};lvG.add(g);OB.push(g)}}
 buildLevel();

 // ---- mirror shards floating around the track, rain, sparks ----
 const shardMat=new THREE.MeshStandardMaterial({color:0xc8d4ff,metalness:1,roughness:.06,envMapIntensity:1.6,side:THREE.DoubleSide});
 const shardEdge=new THREE.LineBasicMaterial({color:C.vi.clone().multiplyScalar(2),toneMapped:false,transparent:true,blending:THREE.AdditiveBlending});
 const floaters=[];for(let i=0;i<110;i++){const pts=[],n=3+(Math.random()*3|0);for(let k=0;k<n;k++){const a=k/n*6.283+Math.random()*.6,r=.4+Math.random()*1.2;pts.push(new THREE.Vector2(Math.cos(a)*r,Math.sin(a)*r))}
  const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts),{depth:.06,bevelEnabled:false});g.center();const m=new THREE.Mesh(g,shardMat);m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g),shardEdge));
  const side=Math.random()<.5?-1:1;m.position.set(FX-30+Math.random()*(X1-FX+30),-6+Math.random()*16,side*(3.5+Math.random()*16));m.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6);
  m.userData={spin:new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(.8),y:m.position.y,ph:Math.random()*6};scene.add(m);floaters.push(m)}
 const NR=1400,rp=new Float32Array(NR*6),rg=new THREE.BufferGeometry();for(let i=0;i<NR;i++){const x=(Math.random()-.5)*70,y=Math.random()*38-9,z=(Math.random()-.5)*70;rp.set([x,y,z,x-.12,y-.9,z],i*6)}
 rg.setAttribute('position',new THREE.BufferAttribute(rp,3));const rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0x8a9cff,transparent:true,opacity:.32,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
 const NS=700,sp=new Float32Array(NS*3),sc=new Float32Array(NS*3);for(let i=0;i<NS;i++){sp.set([FX-40+Math.random()*(X1-FX+40),-8+Math.random()*22,(Math.random()-.5)*60],i*3);const c=[C.cy,C.vi,C.hot,C.wh][i%4];sc.set([c.r,c.g,c.b],i*3)}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));sg.setAttribute('color',new THREE.BufferAttribute(sc,3));
 scene.add(new THREE.Points(sg,new THREE.PointsMaterial({size:.45,map:T.star,vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false})));

 // ---- pylons with arcs across the track, an industrial skyline, a TV tower on the horizon (CC0 models, drawn as neon edges) ----
 const gl=new GLTFLoader(),load=u=>new Promise((res,rej)=>gl.load(A+u,g=>res(g.scene),undefined,rej));
 const solid=new THREE.MeshStandardMaterial({color:0x07061a,metalness:.4,roughness:.7,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
 function neon(src,col,h,ang=28){const root=new THREE.Group();src.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(src),s=h/(box.max.y-box.min.y),ctr=box.getCenter(new THREE.Vector3());
  src.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld);g.translate(-ctr.x,-box.min.y,-ctr.z);g.scale(s,s,s);root.add(new THREE.Mesh(g,solid));
   root.add(new THREE.LineSegments(new THREE.EdgesGeometry(g,ang),new THREE.LineBasicMaterial({color:col.clone().multiplyScalar(1.8),toneMapped:false})))});return root}
 const arcs=[];
 (async()=>{try{
  const TT=await Promise.all('abcde'.split('').map(k=>load(`models/towers/transmission-${k}.glb`)));
  let i=0;for(let x=X0+10;x<X1+80;x+=34,i++)for(const side of [-1,1]){if(side>0&&x<FX+40)continue;const t=neon(TT[(i+(side>0?2:0))%5].clone(),side<0?C.cy:C.vi,15,20);t.position.set(x,-9,side*14);t.rotation.y=side<0?Math.PI/2:-Math.PI/2;scene.add(t);
   if(side>0){const m=new THREE.Mesh(new THREE.PlaneGeometry(28,2.2),add({map:LT[i%LT.length],color:new THREE.Color(2.2,2.2,2.6)}));m.position.set(x,5.6,0);m.rotation.y=Math.PI/2;m.userData.ph=i;scene.add(m);arcs.push(m)}}
  const tv=neon(await load('models/towers/tv-tower.glb'),C.hot,95,30);tv.position.set(END+260,-9,-70);scene.add(tv);
  const ind=['chimney-large','chimney-medium','chimney-basic','detail-tank-large','detail-tank','building-a','building-c','building-f','building-k','building-p','building-s','water-tower','windmill'];
  const IM=await Promise.all(ind.map(n=>load(`models/industrial/${n}.glb`)));
  for(let k=0;k<56;k++){const q=k%IM.length,h=q<3?30+Math.random()*18:10+Math.random()*14,m=neon(IM[q].clone(),k%3?C.vi:C.hot,h,30);
   if(k<44){const side=k%2?1:-1;m.position.set(X0+Math.random()*(X1-X0+200),-9,side*(50+Math.random()*70))}else m.position.set(X1+60+Math.random()*140,-9,(Math.random()-.5)*160);
   m.rotation.y=Math.random()*6;scene.add(m)}
 }catch(e){console.warn('fracture models',e)}})();

 // ---- the orb: light, halo, blob shadow, trail ----
 const orb=new THREE.Mesh(new THREE.SphereGeometry(.22,32,16),new THREE.MeshBasicMaterial({color:new THREE.Color(2.4,2.4,2.4),toneMapped:false}));scene.add(orb);
 const orbL=new THREE.PointLight(0x5ff2ff,22,18,1.6);orb.add(orbL);
 const hal=new THREE.Sprite(new THREE.SpriteMaterial({map:T.halo,color:C.cy,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));hal.scale.setScalar(2.4);orb.add(hal);
 // portal: the flash opens into it and the orb falls out of it onto the track
 const portal=new THREE.Group(),pRing=new THREE.Mesh(new THREE.TorusGeometry(1.5,.07,12,64),new THREE.MeshBasicMaterial({color:C.cy.clone().multiplyScalar(4),toneMapped:false})),
  pDisc=new THREE.Mesh(new THREE.CircleGeometry(1.45,48),add({map:gradTex([[0,'rgba(255,255,255,1)'],[.5,'rgba(190,230,255,.6)'],[1,'rgba(120,80,255,0)']],1)})),
  pHal=new THREE.Sprite(new THREE.SpriteMaterial({map:T.halo,color:C.wh,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));
 pHal.scale.setScalar(9);portal.add(pRing,pDisc,pHal);portal.visible=false;scene.add(portal);let landed=0;const portalAt=()=>portal.position.set(FX+vw*.22+.8,3.4,0);
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:gradTex([[0,'rgba(0,0,0,.85)'],[1,'rgba(0,0,0,0)']],1),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 const NT=26,trail=[],hist=[];for(let i=0;i<NT;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:T.halo,color:C.cy,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));scene.add(s);trail.push(s)}

 // ---- camera: keyed by track position, eased between keys; bar-aligned so it never moves mid-pattern ----
 // [x, phi deg (0 side, 90 behind, 270 in front), dist (null = match the 2D frame), height, fov, lead (null = 2D lead), look-at y]
 const K=[[FX,0,null,0,6,null,3],[FX+20,0,null,1.2,40,null,2.6],[FX+44,36,12,4.6,52,4,1.3],[FX+192,36,12,4.6,52,4,1.3],[FX+208,90,7.6,3.3,62,3,.6],[END-56,90,7.6,3.3,62,3,.6],[END-24,200,9.5,2.6,60,3,1.5],[END,268,9,2.2,58,0,1.8]];
 let cw=1,ch=1,Hf=10,vw=15;const target=new THREE.Vector3(),cam={};
 const res=k=>{const fov=k[4],d=k[2]??Hf/(2*Math.tan(fov*Math.PI/360));return[k[1],d,k[3],fov,k[5]??vw*.22,k[6]]};
 function camAt(x){let i=0;while(i<K.length-2&&x>=K[i+1][0])i++;const a=res(K[i]),b=res(K[i+1]),u=ease((x-K[i][0])/(K[i+1][0]-K[i][0]));
  [cam.phi,cam.dist,cam.h,cam.fov,cam.lead,cam.ty]=a.map((v,j)=>lerp(v,b[j],u));return cam}
 function place(x,shake=0){const xc=Math.min(x,END),k=camAt(xc),ph=k.phi*Math.PI/180;target.set(xc+k.lead,k.ty,0);
  camera.position.set(target.x-Math.sin(ph)*k.dist,target.y+k.h,Math.cos(ph)*k.dist);if(shake>.01)camera.position.add(new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(shake*.5));
  camera.fov=k.fov;camera.updateProjectionMatrix();camera.lookAt(target);scene.fog.density=.011*Math.min(1,12/k.dist)}

 // ---- the shatter: the last 2D frame becomes glass that breaks from the orb outward and flies past the camera ----
 let shG=null,shT=0;
 function shatter(src,x){place(x);clearShatter();const cv=document.createElement('canvas');cv.width=src.width;cv.height=src.height;cv.getContext('2d').drawImage(src,0,0);
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const d=4,h=2*d*Math.tan(camera.fov*Math.PI/360),w=h*camera.aspect;
  portalAt();landed=0;const pv=portal.position.clone().project(camera),imp=[pv.x*w/2,pv.y*h/2];let polys=[[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]];
  for(let k=0;k<7;k++){const a=k/7*Math.PI+Math.random()*.25;polys=polys.flatMap(p=>cut(p,imp,a))}
  for(const r of [.07,.18,.36,.62]){polys=polys.flatMap(p=>{const c=cent(p),th=Math.atan2(c[1]-imp[1],c[0]-imp[0]),rr=r*w*(.85+Math.random()*.3);return cut(p,[imp[0]+Math.cos(th)*rr,imp[1]+Math.sin(th)*rr],th+Math.PI/2)})}
  shG=new THREE.Group();camera.add(shG);shT=0;
  const mat=new THREE.MeshBasicMaterial({map:tx,toneMapped:false,fog:false,side:THREE.DoubleSide,transparent:true,depthTest:false,depthWrite:false});
  const lm=new THREE.LineBasicMaterial({color:new THREE.Color(3,3,3.4),toneMapped:false,fog:false,transparent:true,depthTest:false});
  for(const p of polys){const c=cent(p),g=new THREE.ShapeGeometry(new THREE.Shape(p.map(([a,b])=>new THREE.Vector2(a-c[0],b-c[1])))),uv=g.attributes.uv,ps=g.attributes.position;
   for(let i=0;i<uv.count;i++)uv.setXY(i,(ps.getX(i)+c[0]+w/2)/w,(ps.getY(i)+c[1]+h/2)/h);
   const m=new THREE.Mesh(g,mat);m.renderOrder=999;const ln=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(p.map(([a,b])=>new THREE.Vector3(a-c[0],b-c[1],0))),lm);ln.renderOrder=1000;m.add(ln);
   m.position.set(c[0],c[1],-d);const dx=c[0]-imp[0],dy=c[1]-imp[1],dl=Math.hypot(dx,dy)+.01;
   m.userData={v:new THREE.Vector3(dx/dl*(.6+Math.random()*1.6),dy/dl*(.6+Math.random()*1.6)+.3,1.5+Math.random()*4),s:new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(5),delay:.06+dl/w*.3};shG.add(m)}
  shock.position.copy(portal.position);shock.explode()}
 function clearShatter(){if(!shG)return;camera.remove(shG);shG.traverse(o=>{if(o.geometry)o.geometry.dispose()});shG=null}

 // ---- per frame ----
 const pv=new THREE.Vector3(),col=new THREE.Color();let walled=0;
 let vx=null;
 function render(st){const dt=st.dt||.016,t=st.t,bp=st.bp;
  // the audio clock ticks in coarse steps: drive the visuals from a smoothed, extrapolated position so the camera glides
  if(vx==null||Math.abs(st.x-vx)>2||(st.mode!="play"&&st.mode!="win"))vx=st.x;else{vx+=(st.spd||11)*dt;vx+=(st.x-vx)*Math.min(1,dt*6)}
  const x=vx;place(x,st.shake*.3);
  let oy=st.y+.3;if(x>END)oy+=(x-END)*.45;
  const pp=x-FX,ps=pp<0||pp>24?0:pp<2?ease(pp/2):pp<14?1:1-ease((pp-14)/10);portal.visible=ps>.01;
  if(portal.visible){portalAt();portal.scale.setScalar(ps*(1+.06*Math.sin(t*20)));portal.lookAt(camera.position);pRing.rotation.z=t*2}
  const e=(pp-1)/11;if(pp>=0&&e<1){const k=clamp(e,0,1);orb.position.set(lerp(portal.position.x,x+.5,k),lerp(portal.position.y,oy,k*k),0)}else orb.position.set(x+.5,oy,0);
  if(pp>=12&&pp<16&&!landed){landed=1;shock.position.copy(orb.position);shock.explode()}orb.visible=st.mode!='dead';hal.material.opacity=.45+bp*.3;orbL.intensity=14+bp*18;
  shadow.position.set(x+.5,.02,0);const sh=1/(1+st.y*.5);shadow.scale.setScalar(1.3*sh);shadow.material.opacity=orb.visible&&x<END?sh:0;
  hist.unshift(orb.position.clone());if(hist.length>NT*2)hist.pop();trail.forEach((s,i)=>{const p=hist[Math.min(hist.length-1,i*2)];s.position.copy(p);const f=1-i/NT;s.scale.setScalar(.9*f+.1);s.material.opacity=orb.visible?.45*f:0});
  if(!walled&&x>END&&camera.position.distanceTo(orb.position)<1.4){walled=1;pv.copy(orb.position).project(camera);api.onWall&&api.onWall((pv.x+1)/2*cw,(1-pv.y)/2*ch)}
  // beat lines: the next bar lights up, the bar line pulses
  if(beats){for(let i=0;i<beatX.length;i++){const bx=beatX[i],d=bx-x,near=d>-2&&d<16?1-Math.max(0,d)/16:0,bar=bx%16==0;col.setRGB(.22,.22,.36).lerp(C.wh,near*(bar?.6+bp*.4:.35));if(bar&&near)col.multiplyScalar(1.6);beats.setColorAt(i,col)}beats.instanceColor.needsUpdate=true}
  const gate=Math.floor((x+.5)/4)%2==1;
  for(const g of OB){const {o,j,e}=g.userData,d=o.x-x;g.visible=d>-40&&d<300;if(!g.visible)continue;
   if(o.t=='w')g.scale.y=Math.max(.05,api.tideH(o,x));
   if(o.t=='b'||o.t=='w'||o.t=='h'){const k=d>-1&&d<4.5?1:.25;e.material.color.copy(C.hot).multiplyScalar(.8+k*2.6+(k>.5?bp*2:0))}
   else if(o.t=='e'){const u=st.used&&st.used.has(j);e.material.opacity=u?.12:1;g.children[1].material.opacity=u?.08:.7+.3*bp;g.position.y=o.y+Math.sin(t*3+j)*.05}
   else if(o.t=='q'){e.visible=gate;if(gate)e.material.opacity=.65+.35*Math.random()}
   else if(o.t=='k')g.children.forEach((c,k)=>c.material.opacity=.3+.7*Math.max(0,Math.sin(t*8-k*1.5)))}
  for(const tx of LT)tx.offset.x=Math.random();
  // storm: tower arcs on the snare, a lightning strike every two bars
  const sn=Math.exp(-((((x-8)%16)+16)%16)*.45),sk=Math.exp(-(((x%32)+32)%32)*.35);
  for(const m of arcs){const on=((m.userData.ph*7+Math.floor(x/16))%3)==0;m.visible=on&&sn>.05;if(m.visible)m.material.opacity=sn*(.6+.4*Math.random())}
  strike.intensity=sk*4*(.6+.4*Math.random());scene.background.setRGB(.016+sk*.05,.012+sk*.04,.04+sk*.09);
  for(const m of floaters){const u=m.userData;m.rotation.x+=u.spin.x*dt;m.rotation.y+=u.spin.y*dt;m.position.y=u.y+Math.sin(t*.7+u.ph)*.4;m.scale.setScalar(1+bp*.08)}
  rain.position.set(target.x,0,0);for(let i=0;i<NR;i++){const o=i*6;let y=rp[o+1]-dt*30;if(y<-9)y+=38;rp[o+1]=y;rp[o+4]=y-.9}rg.attributes.position.needsUpdate=true;
  if(shG){shT+=dt;for(const m of shG.children){const u=m.userData,tt=shT-u.delay;if(tt<=0)continue;m.position.addScaledVector(u.v,dt*(1+tt*4));m.rotation.x+=u.s.x*dt;m.rotation.y+=u.s.y*dt;m.rotation.z+=u.s.z*dt*.3}
   const f=clamp(1-(shT-.9)/.8,0,1);shG.children[0].material.opacity=f;shG.children[0].children[0].material.opacity=f;if(shT>1.8)clearShatter()}
  composer.render(dt)}
 return{canvas,render,shatter,
  reset(){if(api.L!==builtL)buildLevel();clearShatter();walled=0;landed=0;vx=null;hist.length=0},
  project(x,y){pv.set(x,y,0).project(camera);return[(pv.x+1)/2*cw,(1-pv.y)/2*ch]},
  resize(w,h,dpr){cw=w;ch=h;const u=Math.min(h/10,w/15);Hf=h/u;vw=w/u;renderer.setPixelRatio(Math.min(dpr,1.5));renderer.setSize(w,h,false);composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}}}
