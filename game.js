/* =========================================================
   MANHÃ DE CHUVA — mini jogo em primeira pessoa (Three.js r128)
   Estrutura: utilitários > texturas > casa > bosque > vida/eventos
   > áudio procedural > entrada (analógico + botão) > loop
   ========================================================= */
const T=THREE,$=i=>document.getElementById(i);
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rnd();
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
let gust=0; /* rajada de vento: declarada cedo porque animações da casa/quintal a leem */
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const U={f:{value:new THREE.Vector4(0,0,2.4,0)},t:{value:0},g:{value:0},d:{value:new THREE.Vector4(0,0,1,0)},p:{value:new THREE.Vector4(0,0,1,0)}};
/* nível de qualidade: 0 baixo (celular), 1 médio, 2 alto. Força com ?q=0|1|2 */
const QL=(()=>{let q=new URLSearchParams(location.search).get('q');if(q===null){try{q=localStorage.getItem('mdc_q')}catch(e){}}if(q!==null&&q!==''&&q!=='auto'&&!isNaN(+q))return clamp(+q,0,2);const mob=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(window.matchMedia&&matchMedia('(pointer:coarse)').matches);return mob?0:((navigator.hardwareConcurrency||4)<=4?1:2)})();
const PRMAX=[1,1.25,1.5][QL];let curPR=Math.min(devicePixelRatio||1,PRMAX);

/* ---------- renderer, cena, câmera ---------- */
const cv=$('c'),ren=new T.WebGLRenderer({canvas:cv,antialias:QL>0,powerPreference:'high-performance'});
ren.setPixelRatio(curPR);
ren.shadowMap.enabled=true;ren.shadowMap.type=QL?T.PCFSoftShadowMap:T.PCFShadowMap;
ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.02;
const cFd=new THREE.Color(0x748a93),cFr=new THREE.Color(0xb0c3c6);let fogPulse=0;
const scene=new T.Scene(),FOGC=0x748a93;
scene.fog=new T.FogExp2(FOGC,.0165);
const cam=new T.PerspectiveCamera(72,1,.05,300);cam.rotation.order='YXZ';scene.add(cam);
function resize(){const w=innerWidth,h=innerHeight;ren.setSize(w,h);cam.aspect=w/h;cam.fov=w/h<1?82:70;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

/* ---------- texturas procedurais ---------- */
function tex(w,h,f,rx=1,ry=1,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t}
const speck=(g,w,h,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=rnd()<.5?`rgba(0,0,0,${a})`:`rgba(255,255,255,${a})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)}};
const dropT=(()=>{const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d');g.fillStyle='rgba(210,230,240,.10)';g.fillRect(0,0,128,256);
 for(let i=0;i<46;i++){const x=Math.random()*128,y=Math.random()*256,r=1.2+Math.random()*2.6;g.fillStyle='rgba(235,245,250,.55)';g.beginPath();g.ellipse(x,y,r*.8,r*1.15,0,0,7);g.fill();g.fillStyle='rgba(255,255,255,.8)';g.fillRect(x-r*.3,y-r*.5,r*.35,r*.35)}
 for(let i=0;i<9;i++){const x=Math.random()*128,y=Math.random()*200,l=40+Math.random()*50,gr=g.createLinearGradient(0,y,0,y+l);gr.addColorStop(0,'rgba(235,245,250,0)');gr.addColorStop(.7,'rgba(235,245,250,.38)');gr.addColorStop(1,'rgba(245,250,255,.6)');g.fillStyle=gr;g.fillRect(x,y,1.6,l);g.beginPath();g.arc(x+.8,y+l,2.2,0,7);g.fillStyle='rgba(245,250,255,.7)';g.fill()}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;return t})();
const skyCube=(()=>{const mk=(a,b)=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,32);gr.addColorStop(0,a);gr.addColorStop(1,b);g.fillStyle=gr;g.fillRect(0,0,32,32);return c},sd=mk('#7f929c','#b9c6c8'),up=mk('#8fa0a8','#8fa0a8'),dn=mk('#3a463c','#3a463c'),t=new T.CubeTexture([sd,sd,up,dn,sd,sd]);t.encoding=T.sRGBEncoding;t.needsUpdate=true;return t})();
const woodT=tex(256,256,(g,w,h)=>{g.fillStyle='#a8774c';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){g.fillStyle=`hsl(29,${42+rnd()*10}%,${40+rnd()*10}%)`;g.fillRect(0,i*32,w,31);for(let k=0;k<16;k++){g.fillStyle='rgba(90,50,20,.09)';g.fillRect(rnd()*w,i*32+rnd()*30,40+rnd()*100,1)}g.fillStyle='rgba(60,32,14,.32)';g.fillRect(0,i*32,w,2)}});
const tileT=tex(128,128,(g,w,h)=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?'#d9d3c7':'#c4bdae';g.fillRect(i*32,j*32,32,32)}speck(g,w,h,300,.05)});
const grassT=tex(256,256,(g,w,h)=>{g.fillStyle='#7d9a58';g.fillRect(0,0,w,h);speck(g,w,h,3000,.07)},70,70);
const barkT=tex(64,128,(g,w,h)=>{g.fillStyle='#6b5846';g.fillRect(0,0,w,h);for(let i=0;i<60;i++){g.fillStyle=`rgba(${rnd()<.5?20:150},${rnd()<.5?15:120},10,.25)`;g.fillRect(rnd()*w,0,1+rnd()*3,h)}},1,2);
const pathT=tex(128,128,(g,w,h)=>{g.fillStyle='#a58a62';g.fillRect(0,0,w,h);speck(g,w,h,500,.06);for(let i=0;i<40;i++){g.fillStyle='rgba(180,170,150,.5)';g.beginPath();g.arc(rnd()*w,rnd()*h,1+rnd()*3,0,7);g.fill()}},1,40);
const waterT=tex(256,256,(g,w,h)=>{g.fillStyle='#4f8a96';g.fillRect(0,0,w,h);for(let i=0;i<90;i++){g.strokeStyle=`rgba(210,235,240,${.1+rnd()*.25})`;g.lineWidth=1+rnd()*2;const y=rnd()*h,x=rnd()*w;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+25,y+4*(rnd()-.5),x+60,y);g.stroke()}},14,1);
const rugT=tex(128,128,(g,w,h)=>{g.fillStyle='#b9876a';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){g.fillStyle=i%2?'#6f8f94':'#e4d2b4';g.fillRect(i*16+4,0,6,h)}g.strokeStyle='#3d2b25';g.lineWidth=6;g.strokeRect(0,0,w,h);speck(g,w,h,800,.1)});
const bladeT=tex(64,64,(g,w,h)=>{for(let i=0;i<22;i++){const x=4+rnd()*56,hh=22+rnd()*40;g.strokeStyle=`hsl(${82+rnd()*38},52%,${40+rnd()*20}%)`;g.lineWidth=2.5;g.beginPath();g.moveTo(x,h);g.quadraticCurveTo(x+(rnd()-.5)*14,h-hh*.6,x+(rnd()-.5)*20,h-hh);g.stroke()}});
const glowT=tex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,230,1)');r.addColorStop(.3,'rgba(220,255,140,.5)');r.addColorStop(1,'rgba(200,255,100,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const rayT=tex(64,256,(g,w,h)=>{const r=g.createLinearGradient(0,0,w,0);r.addColorStop(0,'rgba(255,230,170,0)');r.addColorStop(.5,'rgba(255,235,190,1)');r.addColorStop(1,'rgba(255,230,170,0)');g.fillStyle=r;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-in';const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(.3,'rgba(0,0,0,1)');v.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=v;g.fillRect(0,0,w,h)});
function photo(k){return tex(128,96,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,['#9fc5e0','#f2c58a','#b9d3a0'][k%3]);s.addColorStop(1,'#d9e8d0');g.fillStyle=s;g.fillRect(0,0,w,h);g.fillStyle='#5f8a52';g.beginPath();g.moveTo(0,70);g.quadraticCurveTo(60,40,128,66);g.lineTo(128,96);g.lineTo(0,96);g.fill();['#3b4a63','#8a4b55','#e9c27e'].forEach((c,i)=>{g.fillStyle=c;const x=40+i*22,s=i==2?.6:1;g.fillRect(x-6*s,52+(1-s)*18,12*s,28*s);g.beginPath();g.arc(x,46+(1-s)*18,7*s,0,7);g.fill()})},1,1)}

/* ---------- materiais e construtores ---------- */
const D=new T.Object3D(),cc=new T.Color();
MX.texturas();
const M=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.8},o));
/* papel de parede floral + lambri + rodapé e forro, mapeado em coordenadas do mundo; por fora vira madeira de fachada */
const wallPat=tex(128,256,(g,w,h)=>{g.fillStyle='#e6d9c2';g.fillRect(0,0,w,h);for(let i=0;i<6;i++){g.fillStyle='rgba(120,140,110,.10)';g.fillRect(i*22+4,0,5,h*.64)}for(let i=0;i<14;i++){const x=10+rnd()*108,y=rnd()*h*.55+14;g.fillStyle='rgba(150,95,80,.4)';for(let k=0;k<5;k++){g.beginPath();g.arc(x+Math.cos(k*1.26)*3.5,y+Math.sin(k*1.26)*3.5,2,0,7);g.fill()}g.fillStyle='rgba(90,120,80,.45)';g.fillRect(x-1,y+4,2,8)}speck(g,w,h,500,.05);g.fillStyle='#6f8a78';g.fillRect(0,h*.64,w,h*.36);g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=2;for(let i=0;i<2;i++)g.strokeRect(8+i*62,h*.64+16,48,h*.36-36);g.fillStyle='#f1eadb';g.fillRect(0,h*.64-3,w,6);g.fillRect(0,h-9,w,9);g.fillRect(0,0,w,7)});
const wallM=M(0xffffff,{map:wallPat,roughness:.95});wallM.onBeforeCompile=s=>{s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');s.fragmentShader='varying vec3 vWP;varying vec3 vWN;\n'+s.fragmentShader.replace('#include <map_fragment>','vec2 wuv=abs(vWN.x)>.5?vec2(vWP.z,vWP.y/2.7):vec2(vWP.x,vWP.y/2.7);if(abs(vWN.y)>.5)wuv=vec2(vWP.x,.9);if(abs(vWP.x)>7.08||abs(vWP.z)>6.08){diffuseColor.rgb*=vec3(.55,.68,.66)*(.82+.18*step(.2,fract(vWP.y*5.)));}else{diffuseColor*=mapTexelToLinear(texture2D(map,wuv));}')};
const woodM=M(0x7a5233,{map:woodT,roughness:.6}),darkM=M(0x2a2622),goldM=M(0xc9a24e,{metalness:.8,roughness:.3});
const winM=new T.MeshStandardMaterial({color:0xffffff,map:dropT,transparent:true,roughness:.05,metalness:.4,depthWrite:false,side:T.DoubleSide,envMap:skyCube,envMapIntensity:.7});
const glassM=new T.MeshStandardMaterial({color:0xcfe3ee,transparent:true,opacity:.14,roughness:.05,metalness:.5,depthWrite:false});
const glowM=(c,i)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i==null?1:i});
const cols=[],circ=[],inter=[],anims=[],doors=[];
/* caixa com quinas arredondadas: tira o aspecto "bloco" dos móveis */
function rbox(w,h,d,r){const g=new T.BoxGeometry(w,h,d,4,4,4),p=g.attributes.position,n=g.attributes.normal,hx=w/2-r,hy=h/2-r,hz=d/2-r,v=new T.Vector3(),c=new T.Vector3();for(let i=0;i<p.count;i++){v.set(p.getX(i),p.getY(i),p.getZ(i));c.set(clamp(v.x,-hx,hx),clamp(v.y,-hy,hy),clamp(v.z,-hz,hz));v.sub(c);if(v.lengthSq()>1e-9){v.normalize();n.setXYZ(i,v.x,v.y,v.z);c.addScaledVector(v,r)}p.setXYZ(i,c.x,c.y,c.z)}return g}
function box(w,h,d,x,y,z,m,o){o=o||{};const rr=o.r!=null?o.r:Math.min(.035,Math.min(w,h,d)*.4);const me=new T.Mesh(Math.max(w,h,d)>3.2||rr<.004?new T.BoxGeometry(w,h,d):rbox(w,h,d,rr),m);me.position.set(x,y,z);me.castShadow=o.cs!==false;me.receiveShadow=true;(o.p||scene).add(me);if(o.col)cols.push({a:x-w/2,b:x+w/2,c:z-d/2,d:z+d/2});return me}
function sph(r,x,y,z,m,sx,sy,sz,p){const me=new T.Mesh(new T.SphereGeometry(r,16,12),m);me.position.set(x,y,z);me.scale.set(sx||1,sy||1,sz||1);me.castShadow=true;me.receiveShadow=true;(p||scene).add(me);return me}
function cyl(rt,rb,h,x,y,z,m,p,seg){const me=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg||14),m);me.position.set(x,y,z);me.castShadow=true;me.receiveShadow=true;(p||scene).add(me);return me}
function plight(c,i,d,x,y,z,g){const l=new T.PointLight(c,i,d,1.6);l.position.set(x,y,z);scene.add(l);(g=='bosque'?OPT.LM.bosque:OPT.LM.casa).push(l);return l}
function floor(x1,x2,z1,z2,map,col){const t=map.clone();t.needsUpdate=true;t.repeat.set((x2-x1)/2.2,(z2-z1)/2.2);const m=new T.Mesh(new T.PlaneGeometry(x2-x1,z2-z1),M(col||0xffffff,{map:t,roughness:.5}));m.rotation.x=-Math.PI/2;m.position.set((x1+x2)/2,.02,(z1+z2)/2);m.receiveShadow=true;scene.add(m)}
/* parede ao longo de um eixo, com aberturas {c,w,y0,y1} (janelas, portas, arco) */
function wall(ax,f,a,b,ops){ops.sort((p,q)=>p.c-q.c);let cur=a;
 const seg=(s,e,y0,y1,col)=>{if(e-s<.01||y1-y0<.01)return;const L=e-s,H=y1-y0,mid=(s+e)/2;ax=='x'?box(L,H,.2,mid,y0+H/2,f,wallM,{col,r:0}):box(.2,H,L,f,y0+H/2,mid,wallM,{col,r:0})};
 for(const o of ops){const s=o.c-o.w/2,e=o.c+o.w/2;seg(cur,s,0,2.7,1);if(o.y0>0)seg(s,e,0,o.y0,1);seg(s,e,o.y1,2.7,0);cur=e}
 seg(cur,b,0,2.7,1)}
function win(ax,c,y0,y1,f,w){const h=y1-y0,g=new T.Mesh(new T.PlaneGeometry(w,h),winM);g.position.set(ax=='x'?c:f,y0+h/2,ax=='x'?f:c);if(ax!='x')g.rotation.y=Math.PI/2;scene.add(g);
 const fm=M(0xf4efe6);const add=(ww,hh,x,y)=>{const b=box(ax=='x'?ww:.07,hh,ax=='x'?.07:ww,0,0,0,fm,{cs:false});b.position.set(ax=='x'?c+x:f,y0+h/2+y,ax=='x'?f:c+x)};
 add(w,.05,0,h/2);add(w,.05,0,-h/2);add(.05,h,-w/2,0);add(.05,h,w/2,0);add(.04,h,0,0);add(w,.04,0,0)}
function curtain(x,y,z,dir,w,h,col){return CS.cortina(x,y,z,dir,0,w,h,col)}
function pic(x,y,z,ry,k,w,h,label,txt){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;scene.add(g);box(w+.08,h+.08,.03,0,0,0,M(0x3b2a1e),{p:g,cs:false});const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:photo(k),color:0xdddddd}));p.position.z=.02;g.add(p);if(label)inter.push({x:x+Math.sin(ry)*.9,z:z+Math.cos(ry)*.9,r:1.5,label:()=>label,act:()=>say(txt)})}
function plant(x,z,s){s=s||1;const g=new T.Group();g.position.set(x,0,z);scene.add(g);cyl(.2*s,.15*s,.4*s,0,.2*s,0,M(0xb06a48),g);const lm=M(0x3f7a3a,{roughness:.6});for(let i=0;i<9;i++){const l=new T.Mesh(new T.ConeGeometry(.12*s,.8*s,5),lm);const a=i/9*6.28;l.position.set(Math.cos(a)*.15*s,.75*s,Math.sin(a)*.15*s);l.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5);l.castShadow=true;g.add(l)}circ.push({x,z,r:.25*s})}

/* ---------- ambiente: luzes, céu ---------- */
const hemi=new T.HemisphereLight(0xa9c0cc,0x6c7d56,.52);scene.add(hemi);
const sun=new T.DirectionalLight(0xb3c6d2,.36);sun.castShadow=true;sun.shadow.mapSize.set([512,1024,2048][QL],[512,1024,2048][QL]);const sc=sun.shadow.camera;sc.left=sc.bottom=-26;sc.right=sc.top=26;sc.near=1;sc.far=110;sun.shadow.bias=-.0006;scene.add(sun,sun.target);
const skyM=new T.MeshBasicMaterial({map:tex(256,256,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#6d8794');s.addColorStop(.55,'#97adb6');s.addColorStop(.75,'#bccbd0');s.addColorStop(1,'#748a93');g.fillStyle=s;g.fillRect(0,0,w,h);for(let i=0;i<160;i++){g.fillStyle=`rgba(236,242,244,${.05+rnd()*.08})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h*.7,24+rnd()*46,8+rnd()*13,0,0,7);g.fill()}},1,1),side:T.BackSide,fog:false});
const sky=new T.Mesh(new T.SphereGeometry(220,24,14),skyM);scene.add(sky);

/* =================== A CASA =================== */
const HOUSE0=scene.children.length;
/* poucas luzes de ponto: cada uma é calculada em todo fragmento. tvL e doorGlow viraram brilho falso / reforço da luz da varanda */
const bedL=plight(0xffc78a,1.25,8,-5.0,1.4,-4.6),livL=plight(0xffd2a0,1.4,10,-1.8,1.9,1.4),livW=plight(0xaec8dc,.45,8,-4.5,1.8,5),kitL=plight(0xffd9a8,1.15,8,3.2,2.1,-2.4),porchL=plight(0xffd9a0,.9,10,1,2.3,6.6);const doorGlow={intensity:0};
floor(-7,0,-6,0,woodT);floor(-7,7,0,6,woodT,0xe8d6c2);floor(0,7,-6,0,tileT);
const ceil=new T.Mesh(new T.PlaneGeometry(14,12),M(0xf3eee6));ceil.rotation.x=Math.PI/2;ceil.position.y=2.7;scene.add(ceil);
CS.telhado();
wall('x',-6,-7,7,[{c:4,w:1.4,y0:1,y1:2,}]);
wall('x',6,-7,7,[{c:-4.5,w:1.6,y0:.9,y1:2.1},{c:0,w:1.1,y0:0,y1:2.1},{c:4.5,w:1.6,y0:.9,y1:2.1}]);
wall('z',-7,-6,6,[{c:-3.5,w:1.6,y0:.9,y1:2.1}]);
wall('z',7,-6,6,[{c:3,w:1.6,y0:.9,y1:2.1},{c:-1.95,w:.6,y0:1.4,y1:2.0}]);
wall('x',0,-7,7,[{c:-2,w:1.1,y0:0,y1:2.1},{c:3.2,w:2.4,y0:0,y1:2.2},{c:5.9,w:1.1,y0:0,y1:2.1}]);
wall('z',0,-6,0,[]);
win('x',4,1,2,-6,1.4);win('x',-4.5,.9,2.1,6,1.6);win('x',4.5,.9,2.1,6,1.6);win('z',-3.5,.9,2.1,-7,1.6);win('z',3,.9,2.1,7,1.6);
box(13.6,.05,.07,0,2.62,.12,glowM(0xffd8a0,2),{cs:false}); // luz indireta do corredor
/* portas com dobradiça */
function mkDoor(x,z,w,openA,onOpen){const pv=new T.Group();pv.position.set(x-w/2,0,z);scene.add(pv);
 box(w,2.1,.05,w/2,1.05,0,M(0x8a6040,{map:woodT}),{p:pv});box(w-.2,.9,.02,w/2,1.35,.03,M(0x7a5233),{p:pv,cs:false});
 [.04,-.04].forEach(s=>sph(.035,w-.1,1.0,s*1.3,goldM,1,1,1,pv));
 const col={a:x-w/2,b:x+w/2,c:z-.08,d:z+.08};cols.push(col);const d={pv,a:0,tgt:0,col,open:false};doors.push(d);
 inter.push({x,z,r:1.7,label:()=>d.open?'Fechar porta':'Abrir porta',act:()=>{d.open=!d.open;d.tgt=d.open?openA:0;col.on=!d.open;creak();onOpen&&onOpen(d)}});return d}
mkDoor(-2,0,1,-1.6);mkDoor(5.9,0,1,-1.6);
const front=mkDoor(0,6,1,-1.7,()=>{if(front.open)reveal()});

/* --- quarto --- */
const blanket=M(0x6f8fa6,{roughness:1}),skin=M(0xe2b393,{roughness:.6}),linen=M(0xf1eee8,{roughness:1});
box(1.9,.35,2.15,-4,.2,-4.9,woodM,{col:1});box(1.8,.22,2.05,-4,.46,-4.9,linen,{r:.09});box(2,1.2,.12,-4,.65,-5.98,woodM);




MD.dorminhocos(scene,anims);
/* berço */
for(let i=0;i<11;i++){[-.33,.33].forEach(s=>cyl(.012,.012,.55,-1.6+s,.78,-5.5+i*.1,woodM,null,5))}for(let i=0;i<6;i++){[-.6,.6].forEach(s=>cyl(.012,.012,.55,-1.6-.3+i*.12,.78,-5.0+s,woodM,null,5))}
box(.76,.04,.04,-1.6,1.06,-4.4,woodM);box(.76,.04,.04,-1.6,1.06,-5.6,woodM);box(.04,.04,1.2,-1.93,1.06,-5,woodM);box(.04,.04,1.2,-1.27,1.06,-5,woodM);
box(.64,.1,1.12,-1.6,.46,-5,linen,{col:1});[[-.35,-4.4],[.35,-4.4],[-.35,-5.6],[.35,-5.6]].forEach(p=>box(.05,.5,.05,-1.6+p[0],.25,p[1],woodM));
box(.6,.06,.7,-1.6,.55,-4.85,M(0xf3dd9a,{roughness:1}));


const mob=new T.Group();mob.position.set(-1.6,1.75,-5);scene.add(mob);cyl(.01,.01,.6,0,.3,0,goldM,mob,4);for(let i=0;i<3;i++){const s=new T.Mesh(new T.OctahedronGeometry(.06),glowM(0xffe39a,.6));const a=i*2.1;s.position.set(Math.cos(a)*.25,0,Math.sin(a)*.25);mob.add(s)}
anims.push(t=>{mob.rotation.y=t*.4});
/* criados-mudos, abajur e objetos */
[[-5.25,-5.7],[-2.6,-5.7]].forEach(p=>{box(.5,.5,.45,p[0],.25,p[1],woodM,{col:1});box(.52,.03,.47,p[0],.51,p[1],M(0x5d3f27))});
cyl(.07,.1,.25,-5.25,.65,-5.7,M(0xe7ddc8));cyl(.12,.19,.22,-5.25,.88,-5.7,glowM(0xffd9a0,1.4));
box(.22,.05,.16,-2.6,.55,-5.7,M(0x8a3b3b),{cs:false});box(.2,.04,.15,-2.6,.6,-5.7,M(0x3a5a7a),{cs:false});cyl(.04,.04,.1,-2.45,.58,-5.65,glassM);box(.1,.07,.04,-2.75,.57,-5.8,darkM);
box(.65,2.2,1.6,-6.65,1.1,-1.3,woodM,{col:1});box(.02,2,.02,-6.32,1.1,-1.3,darkM);[-1.55,-1.05].forEach(z=>sph(.03,-6.32,1.1,z,goldM));
box(2.6,.02,1.8,-3.3,.035,-1.9,M(0xffffff,{map:rugT,roughness:1}),{cs:false});
box(.5,.8,1.5,-.4,.4,-3.2,woodM,{col:1});pic(-.62,1.0,-3.2,-Math.PI/2,0,.35,.26,'Examinar foto','Foto da maternidade, torta e tremida. O bebê ainda usa a pulseirinha do hospital.');
cyl(.06,.08,.2,-.4,.9,-2.6,M(0xa9c4cf));for(let i=0;i<5;i++){const f=sph(.04,-.4+R(-.04,.04),1.1+R(0,.1),-2.6+R(-.04,.04),M([0xf0b6c2,0xfff2a8,0xd9c7f0][i%3]))}
pic(-4,1.7,-5.9,0,2,.8,.55);
box(.3,.05,.2,-1.2,.04,-.6,M(0x8a6a7a),{cs:false});box(.28,.04,.1,-5.3,.03,-3.2,M(0xd6c3a0),{cs:false}); // pantufas e roupas no chão
box(.5,.06,.4,-6.2,.5,-5.4,M(0x4d6a8a),{cs:false});cyl(.03,.03,.5,-6.55,.25,-5.7,woodM);box(.5,.04,.5,-6.3,.45,-5.5,woodM);
curtain(-6.92,1.45,-4.25,1,.95,2.5,0xf0e6d2);curtain(-6.92,1.45,-2.75,1,.95,2.5,0xf0e6d2);
inter.push({x:-6,z:-3.5,r:1.6,label:()=>'Olhar pela janela',act:()=>say('A vidraça está gelada. A cerca do jardim escureceu de tanta água, e o bosque do outro lado some na névoa.')});
plant(-6.5,-.6,1.1);

/* --- sala --- */
box(1,.4,2.2,-3.2,.3,3,M(0x7f8f7a,{roughness:1}),{col:1,r:.14});box(.3,.6,2.2,-2.75,.65,3,M(0x7f8f7a,{roughness:1}),{r:.12});box(.9,.3,.2,-3.2,.55,1.9,M(0x6f7f6a));box(.9,.3,.2,-3.2,.55,4.1,M(0x6f7f6a));
[[2.5,0xe0a87c],[3.5,0xd9d2c0]].forEach(p=>sph(1,-3.05,.62,p[0]-.0,M(p[1],{roughness:1}),.28,.22,.28));box(.9,.04,.7,-3.2,.5,3.9,M(0xc9a27a,{roughness:1}),{cs:false});
box(.6,.35,1.1,-4.8,.2,3,woodM,{col:1});cyl(.12,.1,.2,-4.8,.47,3,M(0xe8ddca));cyl(.03,.03,.2,-4.8,.65,3,M(0x3f7a3a));sph(.04,-4.8,.76,3,M(0xf0b6c2));
box(3.4,.02,2.6,-4.4,.035,3,M(0xffffff,{map:rugT,roughness:1}),{cs:false});
box(.5,.45,2,-6.7,.25,3,M(0x2d2823),{col:1});box(.06,.8,1.4,-6.85,1.05,3,M(0x050505));
const tvScr=new T.Mesh(new T.PlaneGeometry(1.3,.72),new T.MeshStandardMaterial({color:0x050505,emissive:0x6fa8ff,emissiveIntensity:0}));tvScr.position.set(-6.81,1.05,3);tvScr.rotation.y=Math.PI/2;scene.add(tvScr);let tvOn=false;
const tvL={intensity:0};
anims.push(t=>{if(tvOn){const k=.8+Math.sin(t*7)*.15+Math.sin(t*2.3)*.2;tvScr.material.emissiveIntensity=k;tvL.intensity=k*.8}});
inter.push({x:-5.2,z:3,r:1.9,label:()=>tvOn?'Desligar TV':'Ligar TV',act:()=>{tvOn=!tvOn;if(!tvOn){tvScr.material.emissiveIntensity=0;tvL.intensity=0}say(tvOn?'Um desenho de fundo do mar, com o volume no mínimo.':'Tela preta. O reflexo do abajur ficou parado no vidro.')}});
box(1.2,2,.35,-2,1,5.8,woodM,{col:1});for(let r=0;r<4;r++)for(let i=0;i<9;i++)box(.09,.26-rnd()*.05,.2,-2.5+i*.12,.35+r*.46,5.78,M(new T.Color().setHSL(rnd(),.4,.4)),{cs:false});
pic(-5,1.7,.12,0,1,.6,.45);pic(-3.4,1.6,.12,0,0,.45,.6);pic(1.2,1.7,.12,0,2,.7,.5);pic(5.6,1.7,5.88,Math.PI,1,.6,.45);
cyl(.02,.02,1.5,-1.5,.75,.5,darkM);cyl(.15,.22,.3,-1.5,1.55,.5,glowM(0xffe0b0,1.2));cyl(.12,.12,.03,-1.5,.015,.5,darkM);
plant(-6.5,5.4,1.3);plant(6.4,5.4,1.2);plant(6.4,.5,1);
box(.6,.9,1,1.3,.45,5.4,M(0x6a4a34),{col:1}); // aparador da entrada
cyl(.02,.02,1.8,-1,.9,5.7,darkM);for(let i=0;i<3;i++)box(.3,.6,.05,-1+(i-1)*.2,1.3-i*.05,5.75,M([0x35526d,0x7a3b3b,0x4b5a42][i]),{cs:false});

/* --- cozinha --- */
box(5,.9,.6,3.6,.45,-5.65,M(0xe9e4d8,{roughness:.6}),{col:1});box(5.1,.05,.65,3.6,.92,-5.65,M(0x3b3d40,{roughness:.3}));
box(.7,.04,.45,2.8,.95,-5.65,M(0x888e92,{metalness:.8,roughness:.3}));cyl(.015,.015,.3,2.8,1.05,-5.9,M(0xcfd3d6,{metalness:1,roughness:.2}));
[1.9,6].forEach(x=>box(1.6,.7,.35,x,1.95,-5.8,M(0xe9e4d8)));
cyl(.1,.1,.12,4.8,1.0,-5.6,M(0x444));cyl(.1,.1,.12,5.1,1.0,-5.6,M(0x444));cyl(.07,.1,.14,1.5,1,-5.6,M(0xb34a3a));cyl(.1,.1,.02,1.9,.96,-5.55,woodM);
box(.9,1.9,.75,6.5,.95,-5.5,M(0xdfe3e4,{roughness:.35,metalness:.3}),{col:1});box(.02,.7,.03,6.04,1.2,-5.2,darkM);
box(.2,.25,.02,6.04,1.4,-5.13,M(0xfff1a8),{cs:false});
inter.push({x:6,z:-4.6,r:1.8,label:()=>'Examinar geladeira',act:()=>say('Lista de compras: leite, fraldas (as grandes), café. Um ímã de Lisboa prende a ecografia.')});
box(1.6,.06,.9,3.2,.76,-2.4,woodM,{col:1});[[-.7,-.38],[.7,-.38],[-.7,.38],[.7,.38]].forEach(p=>box(.06,.76,.06,3.2+p[0],.38,-2.4+p[1],woodM));
[[-.45,-3.15,0],[.45,-3.15,0],[-.45,-1.65,Math.PI],[.45,-1.65,Math.PI]].forEach(p=>{box(.4,.05,.4,3.2+p[0],.45,p[1],M(0xc9a27a),{col:1});box(.4,.5,.04,3.2+p[0],.72,p[1]+(p[2]?.18:-.18),M(0xc9a27a))});
const bowl=cyl(.2,.12,.1,3.2,.83,-2.4,M(0xe8ddca));for(let i=0;i<5;i++)sph(.06,3.2+R(-.1,.1),.92,-2.4+R(-.1,.1),M(i%2?0xd9483b:0xe8b23a));
cyl(.04,.04,.1,2.7,.84,-2.3,M(0xeeeeee));cyl(.04,.04,.1,3.7,.84,-2.5,M(0xeeeeee));
cyl(.01,.01,.7,3.2,2.35,-2.4,darkM,null,4);cyl(.1,.3,.2,3.2,2,-2.4,glowM(0xffd9a8,1.2));
CS.banheiro();
/* --- vida doméstica: gato dormindo, brinquedos, botas molhadas, luzinhas, estantes, vapor --- */
{const fur=M(0xd9a05b,{roughness:1}),cat=new T.Group();cat.position.set(-3.2,.5,3.75);cat.rotation.y=-.5;scene.add(cat);
 const cb=sph(.2,0,.12,0,fur,1.5,.75,1,cat);sph(.12,.27,.15,.03,fur,1,.9,.95,cat);[-1,1].forEach(s=>{const e=new T.Mesh(new T.ConeGeometry(.04,.09,5),fur);e.position.set(.28,.27,s*.07);cat.add(e)});
 const tl=new T.Mesh(new T.TorusGeometry(.2,.035,6,14,4),fur);tl.position.set(-.05,.1,.12);tl.rotation.x=1.5;cat.add(tl);anims.push(t=>{cb.scale.y=.75+Math.sin(t*1.8)*.035;tl.rotation.z=Math.sin(t*.7)*.12});
 inter.push({x:-3,z:3.75,r:1.8,label:()=>'Fazer carinho',act:()=>say('O gato abre um olho, avalia você e volta a dormir. O ronronar vibra no braço do sofá.')});
 const bm=M(0xb98a5a,{roughness:1}),b=new T.Group();b.position.set(-3.3,.04,-1.3);b.rotation.y=.8;scene.add(b);sph(.09,0,.1,0,bm,1,1.1,.9,b);sph(.07,0,.24,.01,bm,1,1,1,b);[-1,1].forEach(s=>{sph(.03,s*.06,.3,0,bm,1,1,.6,b);sph(.035,s*.1,.12,.04,bm,1,1.3,1,b);sph(.04,s*.05,.02,.05,bm,1.2,.8,1.3,b)});sph(.03,0,.23,.06,M(0xe8d2b0),1,.8,1,b);
 [[-3.0,-1.1,0xd9483b],[-2.9,-1.25,0x3b78d9],[-3.1,-1.0,0xe8b23a]].forEach(p=>{box(.08,.08,.08,p[0],.06,p[1],M(p[2]),{r:.01}).rotation.y=p[0]*5});
 const yel=M(0xe0b020,{roughness:.4});[[.55,5.3],[.78,5.35]].forEach(p=>{cyl(.06,.07,.3,p[0],.17,p[1],yel);box(.1,.08,.22,p[0],.06,p[1]+.1,yel,{r:.04})});
 const pd=new T.Mesh(new T.CircleGeometry(.4,16),new T.MeshStandardMaterial({color:0x445a63,roughness:.05,metalness:.5,transparent:true,opacity:.7}));pd.rotation.x=-Math.PI/2;pd.position.set(.65,.035,5.35);scene.add(pd);
 const um=cyl(.015,.015,.9,1.0,.5,5.75,darkM,null,5);um.rotation.z=.12;const uc=new T.Mesh(new T.ConeGeometry(.09,.7,10),M(0x2f4f6f));uc.position.set(1.04,.75,5.75);uc.rotation.z=.12;scene.add(uc);
 for(let i=0;i<=18;i++){const t=i/18;sph(.022,-6.9+t*5.9,2.55-Math.sin(t*Math.PI)*.28,-1-t*4.9,glowM(i%2?0xffe0a0:0xffc890,2.2),1,1,1)}
 box(.35,1.9,.9,-6.8,.95,-5.5,woodM,{col:1});for(let r=0;r<5;r++){box(.34,.03,.88,-6.8,.15+r*.42,-5.5,woodM);if(r<4){let z=-5.88;for(let i=0;i<7;i++){const w=.05+rnd()*.05;box(.22,.26+rnd()*.06,w,-6.78,.31+r*.42,z,M(new T.Color().setHSL(rnd(),.35,.4)),{cs:false,r:.005});z+=w+.02}}}
 box(.2,.04,1.2,-.12,1.75,-3.2,woodM);cyl(.05,.04,.14,-.12,1.84,-3.5,M(0x9bb5c4));sph(.05,-.12,1.82,-3.0,M(0xd9c7a0));box(.12,.1,.16,-.12,1.82,-2.8,M(0x8a3b3b),{r:.01});
 const ck=cyl(.22,.22,.04,6.93,2.2,-2.5,M(0xf3eee0));ck.rotation.z=Math.PI/2;box(.02,.15,.015,6.9,2.24,-2.5,darkM,{cs:false});box(.02,.012,.1,6.9,2.2,-2.45,darkM,{cs:false});
 box(.2,.04,1.4,6.9,1.5,-3.3,woodM);[0xd9a05b,0x8a3b3b,0x6f8f4a,0xe8ddca,0xb34a3a].forEach((c,i)=>cyl(.05,.05,.16,6.88,1.6,-3.9+i*.3,M(c,{roughness:.3}),null,10));
 const hp=new T.Group();hp.position.set(-5.7,2.05,5.6);scene.add(hp);cyl(.1,.07,.14,0,0,0,M(0xc98a5a),hp);const gm=M(0x4f8a3e,{roughness:.7});for(let i=0;i<9;i++){const a=i*.7,L=.4+rnd()*.7;cyl(.006,.006,L,Math.cos(a)*.08,-L/2,Math.sin(a)*.08,gm,hp,4);for(let k=0;k<4;k++)sph(.035,Math.cos(a)*.09,-.12-k*L/4.5,Math.sin(a)*.09,gm,1,.5,1,hp)}anims.push(t=>{hp.rotation.z=Math.sin(t*.8)*.02});
 const stT=tex(32,32,g=>{const r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,32,32)}),st=[0,1,2].map(()=>{const s=new T.Sprite(new T.SpriteMaterial({map:stT,transparent:true,depthWrite:false}));scene.add(s);return s});
 anims.push(t=>st.forEach((s,i)=>{const k=(t*.25+i/3)%1;s.position.set(2.7+Math.sin(t+i)*.09*k,.92+k*.35,-2.3);s.material.opacity=(1-k)*.45;s.scale.setScalar(.08+k*.18)}));
 pic(-6.9,1.9,-5.5,Math.PI/2,2,.5,.65);pic(-6.9,1.7,1.2,Math.PI/2,0,.4,.5);pic(-6.9,1.5,4.8,Math.PI/2,1,.5,.4);pic(6.9,1.7,1,-Math.PI/2,2,.6,.45);pic(6.9,1.7,5,-Math.PI/2,0,.4,.5);pic(6.9,1.8,-1.2,-Math.PI/2,1,.5,.4);pic(-.1,1.7,-4.6,-Math.PI/2,1,.5,.4);pic(-.1,1.5,-.9,-Math.PI/2,2,.4,.5)}
/* =================== MAIS VIDA NA CASA: livros, móveis, utensílios e acabamento =================== */
{const paper=M(0xefe6d2,{roughness:1}),cream=M(0xf4efe6,{roughness:.6}),mt=M(0x3a3f44,{metalness:.7,roughness:.4}),ceramic=M(0xe8ddca,{roughness:.35});
 /* livros individuais em uma única malha instanciada */
 const BKN=620,BKI=new T.InstancedMesh(new T.BoxGeometry(1,1,1),M(0xffffff,{roughness:.85}),BKN);let bk=0;
 const bookCols=[0x7a2f2f,0x2f4a6a,0x3f5a3a,0x8a6a2e,0x4a3a5a,0x2a2a2e,0x9a8a6a,0x6a3a2a,0x3a5a5a,0xb09a78];
 function book(x,y,z,w,h,d,ry,col,rz){if(bk>=BKN)return;D.position.set(x,y,z);D.scale.set(w,h,d);D.rotation.set(0,ry||0,rz||0);D.updateMatrix();BKI.setMatrixAt(bk,D.matrix);cc.set(col);BKI.setColorAt(bk,cc);bk++}
 function shelfBooks(x,y,z,len,h,axis){let p=0;while(p<len-.06){const w=R(.025,.06),hh=h*R(.7,1),lean=rnd()<.07?R(.12,.3):0,c=bookCols[rnd()*10|0];
   axis=='x'?book(x+p+w/2,y+hh/2,z,w,hh,.2,0,c,lean):book(x,y+hh/2,z+p+w/2,.2,hh,w,0,c,lean);p+=w+.004+(lean?.05:0)}}
 /* cortinas que balançam (paredes ao longo de x) */
 function curtainS(x,y,z,w,h,col,sg){return CS.cortina(x,y,z,0,sg,w,h,col)}
 /* ---- estante alta (parede sul, ao lado da janela) ---- */
 {const x0=2.05,z0=5.72;box(.03,2.1,.34,x0,1.05,z0,woodM,{r:0});box(.03,2.1,.34,x0+1.3,1.05,z0,woodM,{r:0});box(1.36,.03,.34,x0+.65,2.1,z0,woodM,{r:0});box(1.3,2.1,.02,x0+.65,1.05,5.88,M(0x3a2a1c),{r:0,cs:false});
  [.04,.5,.95,1.4,1.85].forEach((y,i)=>{box(1.3,.03,.32,x0+.65,y,z0,woodM,{r:0});if(i<4)shelfBooks(x0+.05,y+.015,z0,1.2,.36+(i%2)*.04,'x')});
  cols.push({a:x0,b:x0+1.3,c:z0-.17,d:z0+.17,on:true});
  sph(.06,x0+1.1,1.98,z0,M(0xd9c7a0),1,1.2,1);cyl(.05,.04,.12,x0+.3,1.985,z0,M(0x9bb5c4));pic(x0+.65,1.58,z0-.15,0,1,.0001,.0001);
  inter.push({x:x0+.65,z:5.0,r:1.7,label:()=>'Olhar a estante',act:()=>say('Romances de bolso com as lombadas rachadas, manuais de bebê cheios de post-its e um livro de receitas que nunca sai da página do pão.')})}
 /* ---- poltrona de leitura, mesa lateral, tapete e mesa de centro ---- */
 {const a=new T.Group();a.position.set(5.75,0,1.9);a.rotation.y=-Math.PI/2-.15;scene.add(a);const fm=M(0x8a5a4a,{roughness:1});
  box(.85,.28,.8,0,.32,0,fm,{p:a,r:.06});box(.85,.6,.16,0,.7,-.36,fm,{p:a,r:.07}).rotation.x=-.14;[-1,1].forEach(s=>box(.14,.34,.8,s*.4,.5,0,fm,{p:a,r:.05}));
  [[-.36,-.34],[.36,-.34],[-.36,.34],[.36,.34]].forEach(p=>cyl(.03,.025,.2,p[0],.1,p[1],woodM,a,6));box(.7,.1,.66,0,.52,.04,M(0xa8705c,{roughness:1}),{p:a,r:.05,cs:false});
  const th=box(.95,.05,.55,.18,.62,.1,M(0xc9b27a,{roughness:1}),{p:a,r:.02,cs:false});th.rotation.set(.12,.2,-.1);cols.push({a:5.3,b:6.2,c:1.45,d:2.35,on:true})}
 box(.45,.04,.45,6.45,.55,3.0,woodM,{r:0});[[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]].forEach(p=>cyl(.02,.02,.53,6.45+p[0],.27,3.0+p[1],woodM,null,5));cols.push({a:6.2,b:6.7,c:2.75,d:3.25,on:true});
 cyl(.07,.1,.2,6.45,.67,3.0,M(0xc9b27a));cyl(.1,.17,.2,6.45,.89,3.0,glowM(0xffd9a0,1.1));cyl(.05,.05,.08,6.3,.6,2.85,M(0x7a4a3a));
 {const lt=plight(0xffd0a0,.7,6,6.0,1.3,3.0);anims.push(t=>{lt.intensity=.6+Math.sin(t*2.1)*.03})}
 {const rg=new T.Mesh(new T.CylinderGeometry(1.3,1.3,.02,28),M(0xffffff,{map:rugT,roughness:1}));rg.position.set(3.9,.035,3.0);rg.receiveShadow=true;scene.add(rg)}
 {const tb=cyl(.5,.5,.04,3.9,.42,3.0,woodM,null,20);[0,2.1,4.2].forEach(a=>cyl(.025,.02,.4,3.9+Math.cos(a)*.3,.2,3.0+Math.sin(a)*.3,woodM,null,5));cols.push({a:3.4,b:4.4,c:2.5,d:3.5,on:true});
  /* bule, xícaras, livro aberto e vela */
  cyl(.07,.08,.1,3.8,.49,2.9,ceramic);sph(.075,3.8,.58,2.9,ceramic,1,.8,1);cyl(.01,.02,.08,3.92,.55,2.9,ceramic,null,5).rotation.z=-1;
  [[4.05,3.1],[3.7,3.2]].forEach(p=>{cyl(.04,.03,.06,p[0],.47,p[1],M(0xf3eee0));cyl(.04,.04,.01,p[0],.505,p[1],M(0x5a3a22),null,10)});
  box(.28,.03,.2,4.1,.46,2.78,paper,{r:.01,cs:false}).rotation.y=.4;box(.2,.012,.16,4.1,.485,2.78,M(0x9a3a3a),{r:0,cs:false}).rotation.y=.4;
  cyl(.03,.03,.1,3.6,.49,3.05,M(0xe8dcc0));{const fl=sph(.02,3.6,.56,3.05,glowM(0xffcf80,2.4),1,1.6,1);anims.push(t=>{fl.scale.y=1.5+Math.sin(t*9)*.25})}}
 [[2.9,3.9,.3],[5.0,4.1,.28]].forEach(p=>{const c=cyl(p[2],p[2]*1.05,.16,p[0],.1,p[1],M(p[0]<4?0x6f8f94:0xb9605a,{roughness:1}),null,16);c.scale.z=.95});
 /* ---- escrivaninha e cadeira ---- */
 {const dk=new T.Group();dk.position.set(6.5,0,4.9);scene.add(dk);box(.66,.05,1.4,0,.75,0,woodM,{p:dk,r:.01});[[-.28,-.62],[.28,-.62],[-.28,.62],[.28,.62]].forEach(p=>box(.05,.74,.05,p[0],.37,p[1],woodM,{p:dk,cs:false}));
  box(.55,.14,.5,0,.62,.4,M(0x5d3f27),{p:dk,r:.015});cyl(.015,.015,.06,-.24,.62,.4,goldM,dk,6).rotation.x=Math.PI/2;cols.push({a:6.15,b:6.85,c:4.2,d:5.6,on:true});
  /* abajur, papéis, tinteiro, caneca, foto */
  cyl(.05,.07,.04,.15,.79,-.5,M(0x2d4a3a),dk,10);cyl(.012,.012,.32,.15,.95,-.5,mt,dk,5);cyl(.04,.1,.12,.15,1.13,-.5,M(0x2d4a3a),dk,10);cyl(.045,.07,.01,.15,1.07,-.5,glowM(0xffe2b0,1.6),dk,10);
  [[0,.4,.2,.28],[0,.4,.35,.4]].forEach((p,i)=>box(.2,.01,.28,-.05,.78+i*.01,p[2]-.4,paper,{p:dk,r:0,cs:false}).rotation.y=i?.3:-.12);
  cyl(.04,.04,.06,-.2,.81,.1,M(0x1f2a33),dk,10);cyl(.045,.04,.1,-.1,.83,.52,M(0xc9a27a),dk,12);const ph=new T.Mesh(new T.PlaneGeometry(.18,.13),new T.MeshBasicMaterial({map:photo(2),color:0xcccccc}));ph.position.set(.2,.85,.1);ph.rotation.set(-.2,-Math.PI/2,0);dk.add(ph);
  const ch=new T.Group();ch.position.set(5.75,0,4.85);ch.rotation.y=Math.PI/2+.25;scene.add(ch);box(.45,.05,.45,0,.45,0,M(0x6a4a34),{p:ch,r:.02});box(.45,.5,.04,0,.72,-.2,M(0x6a4a34),{p:ch,r:.02});[[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]].forEach(p=>box(.04,.43,.04,p[0],.22,p[1],woodM,{p:ch,cs:false}));
  box(.4,.03,.3,0,.5,.0,M(0x4f6a5a,{roughness:1}),{p:ch,r:.02,cs:false});box(.42,.4,.03,.0,.62,.2,M(0x6b7a8f,{roughness:1}),{p:ch,r:.03,cs:false}).rotation.x=.25; // casaco jogado na cadeira
  box(.9,.03,.3,.0,0,0,woodM,{cs:false}).position.set(6.78,1.5,4.9);box(.2,.04,1.4,6.78,1.5,4.9,woodM,{r:0,cs:false});
  [[4.4,0x9a3a3a],[4.7,0x3a5a7a],[5.0,0xc9a24e]].forEach(c=>cyl(.05,.05,.14,6.78,1.6,c[0],M(c[1],{roughness:.4}),null,10));
  inter.push({x:6.0,z:4.9,r:1.8,label:()=>'Examinar a escrivaninha',act:()=>say('Contas por pagar e um bilhete com a letra dele: "pão, fraldas, ligar pro encanador". A caneta ficou sem tampa, a tinta já secou na ponta.')})}
 /* ---- fogão a lenha na sala, brasa acesa ---- */
 {const sx=-4.6,sz=5.4,st=M(0x23262a,{metalness:.6,roughness:.45});box(.9,.02,.9,sx,.015,sz-.1,M(0x2f2a25),{r:0,cs:false});box(.52,.62,.46,sx,.4,sz,st,{r:.03,col:1});box(.6,.04,.52,sx,.73,sz,st,{r:.02});[[-.22,-.2],[.22,-.2],[-.22,.2],[.22,.2]].forEach(p=>cyl(.03,.03,.1,sx+p[0],.05,sz+p[1],st,null,6));
  cyl(.06,.06,2.0,sx,1.73,sz+.05,st,null,10);const gl=box(.3,.26,.02,sx,.42,sz-.235,glowM(0xff7a2a,2.2),{r:0,cs:false});box(.34,.3,.02,sx,.42,sz-.24,mt,{r:0,cs:false});box(.34,.3,.021,sx,.42,sz-.236,mt,{r:0,cs:false}).visible=false;cyl(.012,.012,.2,sx+.22,.55,sz-.26,goldM,null,5);
  const sl=plight(0xff8a3a,.9,7,sx,.5,sz-.7);anims.push(t=>{const f=.78+Math.sin(t*7.1)*.1+Math.sin(t*13.3)*.07+Math.sin(t*3.1)*.08;sl.intensity=f;gl.material.emissiveIntensity=1.8+f*.8});
  const bs=cyl(.2,.17,.3,-3.65,.17,5.45,M(0x8a6a3a,{roughness:1}),null,12);for(let i=0;i<5;i++){const l=cyl(.04,.04,.4,-3.65+R(-.1,.1),.4,5.45+R(-.1,.1),M(0x6b4a30,{map:barkT}),null,6);l.rotation.set(R(-.3,.3),0,R(-.3,.3))}
  const dt=new T.Mesh(new T.PlaneGeometry(.5,.6,6,4),M(0xb9b09a,{side:T.DoubleSide,roughness:1}));dt.position.set(sx-.62,1.15,sz);dt.rotation.y=Math.PI/2;scene.add(dt);cyl(.015,.015,.7,sx-.62,1.5,sz,mt,null,5).rotation.x=Math.PI/2;
  inter.push({x:sx,z:4.5,r:1.6,label:()=>'Examinar o fogão',act:()=>say('O fogão a lenha ainda guarda calor da madrugada. Um pano úmido seca pendurado ao lado, tão devagar quanto a manhã.')})}
 /* ---- console com vitrola e discos ---- */
 {const cx=-6.55,cz=.95;box(.4,.45,1.1,cx,.225,cz,woodM,{r:.02,col:1});box(.36,.07,.3,cx,.5,cz+.2,M(0x2a1f18),{r:.01});cyl(.12,.12,.012,cx,.55,cz+.2,darkM,null,20);cyl(.006,.006,.3,cx+.12,.58,cz+.38,goldM,null,4).rotation.z=Math.PI/2;
  [[0xb34a3a,-.2],[0x2f4a6a,-.1],[0xc9a24e,0],[0x3f5a3a,.1]].forEach(c=>box(.3,.3,.012,cx+.02,.38,cz-.22+c[1]*-1,M(c[0],{roughness:.8}),{r:0,cs:false}).rotation.y=0);
  box(.3,.3,.012,cx,.66,cz-.35,M(0xd9c7a0),{r:0,cs:false}).rotation.y=Math.PI/2;
  inter.push({x:-5.7,z:.9,r:1.6,label:()=>'Olhar a vitrola',act:()=>say('Um disco ficou girando até o fim e parou com a agulha fora do sulco. A capa está ao lado, com uma marca redonda de xícara.')})}
 /* ---- cozinha: utensílios, bule, tábua, pratos, ervas, lixeira ---- */
 {box(2.2,.65,.02,2.2,1.27,-5.89,M(0xffffff,{map:tileT,roughness:.4}),{r:0,cs:false});box(1.4,.65,.02,5.4,1.27,-5.89,M(0xffffff,{map:tileT,roughness:.4}),{r:0,cs:false});
  cyl(.01,.01,1.4,2.2,1.5,-5.8,mt,null,5).rotation.z=Math.PI/2;
  [[1.65,0],[1.95,1],[2.25,2],[2.55,0]].forEach(u=>{const x=u[0];if(u[1]==0){cyl(.005,.005,.08,x,1.46,-5.8,mt,null,4);cyl(.11,.11,.02,x,1.3,-5.8,mt,null,14).rotation.x=Math.PI/2;cyl(.012,.012,.2,x,1.18,-5.8,woodM,null,5)}else if(u[1]==1){cyl(.008,.008,.3,x,1.3,-5.8,mt,null,5);sph(.045,x,1.12,-5.8,mt,1,.6,.4)}else{cyl(.008,.008,.3,x,1.3,-5.8,woodM,null,5);box(.08,.12,.01,x,1.1,-5.8,mt,{r:0,cs:false})}});
  box(.42,.025,.26,4.3,.96,-5.55,woodM,{r:0,cs:false});const lf=sph(.08,4.3,1.0,-5.55,M(0xb9803a,{roughness:.9}),2.2,.8,1);box(.2,.01,.02,4.45,.98,-5.62,mt,{r:0,cs:false});box(.1,.02,.02,4.58,.98,-5.62,woodM,{r:0,cs:false});
  const kt=new T.Group();kt.position.set(4.8,1.06,-5.6);scene.add(kt);sph(.1,0,.06,0,mt,1,.9,1,kt);cyl(.05,.09,.04,0,.14,0,mt,kt,12);sph(.02,0,.18,0,darkM,1,1,1,kt);cyl(.012,.02,.1,.11,.1,0,mt,kt,6).rotation.z=-.9;const hd=new T.Mesh(new T.TorusGeometry(.07,.01,5,10,3.1),darkM);hd.position.set(0,.12,0);hd.rotation.set(0,0,0);kt.add(hd);
  const stt=new T.Mesh(new T.SphereGeometry(.05,8,6),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.2,depthWrite:false}));stt.position.set(.13,.2,0);kt.add(stt);anims.push(t=>{const k=(t*.35)%1;stt.position.y=.15+k*.4;stt.material.opacity=(1-k)*.22;stt.scale.setScalar(1+k*2)});
  [[5.65,0x9a3a3a],[5.8,0xc9a24e],[5.95,0x3f5a3a],[6.08,0x6a4a34]].forEach(c=>{cyl(.035,.035,.1,c[0],1.0,-5.7,glassM,null,10);cyl(.036,.036,.03,c[0],1.065,-5.7,M(c[1]),null,10)});
  box(.3,.03,.4,3.65,.965,-5.55,mt,{r:0,cs:false});for(let i=0;i<4;i++){const p=cyl(.1,.1,.012,3.5+i*.07,1.07,-5.55,M(i%2?0xf3eee0:0xe8ddca),null,14);p.rotation.z=Math.PI/2;p.rotation.y=.1}
  [3.6,4.0,4.4].forEach((x,i)=>{cyl(.05,.04,.08,x,1.0,-5.82,M(0xb06a48),null,9);sph(.06,x,1.09,-5.82,M(i==1?0x5f8a4a:0x3f7a3a,{roughness:.7}),1,.9,1)});
  cyl(.17,.15,.5,.65,.27,-5.6,M(0x5a5f64,{metalness:.5,roughness:.5}),null,12);cyl(.18,.18,.02,.65,.53,-5.6,mt,null,12);
  {const rr=box(.9,.02,2.2,3.2,.03,-4.3,M(0xffffff,{map:rugT,roughness:1}),{cs:false,r:0});rr.material.map=rugT.clone();rr.material.map.needsUpdate=true;rr.material.map.repeat.set(.5,1.4)}
  cyl(.1,.09,.2,3.0,.84,-2.2,ceramic);sph(.095,3.0,.93,-2.2,ceramic,1,.75,1);cyl(.012,.02,.1,3.13,.9,-2.2,ceramic,null,5).rotation.z=-1;cyl(.03,.03,.12,3.5,.88,-2.6,M(0xeaf2f4,{roughness:.2}),null,8);cyl(.032,.032,.04,3.5,.96,-2.6,M(0xf0b6c2),null,8);
  box(.3,.012,.4,2.7,.832,-2.55,paper,{r:0,cs:false}).rotation.y=.25;box(.32,.01,.24,3.55,.832,-2.15,M(0xb9605a),{r:0,cs:false}).rotation.y=-.1}
 /* ---- quarto: cesto, trocador, brinquedos, cadeira de balanço, espelho ---- */
 {const bk2=cyl(.26,.22,.34,-5.7,.18,-.62,M(0xb98a5a,{roughness:1}),null,14);[0xe8ddca,0x8a6a7a,0x6f8fa6].forEach((c,i)=>sph(.13,-5.7+R(-.1,.1),.36+i*.04,-.62+R(-.08,.08),M(c,{roughness:1}),1.3,.45,1));
  box(.5,.72,.95,-.45,.36,-1.5,woodM,{col:1});box(.52,.07,.97,-.45,.76,-1.5,M(0xc9b27a,{roughness:1}),{r:.03});box(.42,.04,.3,-.45,.82,-1.3,M(0xffffff,{roughness:1}),{r:.01,cs:false});box(.14,.1,.14,-.45,.86,-1.75,M(0xf2f0ea),{r:.01,cs:false});box(.1,.08,.14,-.3,.84,-1.2,M(0x8ab4d9),{r:.02,cs:false});sph(.05,-.5,.86,-1.0,M(0xf2d14a,{roughness:.5}),1.2,.9,1);
  cyl(.25,.23,.3,-2.3,.17,-3.1,M(0xd9c7a0,{roughness:1}),null,14);[[0xd9483b,0],[0x3b78d9,.1],[0xe8b23a,-.1]].forEach((c,i)=>box(.09,.09,.09,-2.3+c[1],.38,-3.1+R(-.08,.08),M(c[0]),{r:.01,cs:false}).rotation.y=i);sph(.1,-2.28,.42,-3.12,M(0xcaa27a,{roughness:1}),1,1,1);sph(.06,-2.28,.54,-3.12,M(0xcaa27a,{roughness:1}));
  const rc=new T.Group();rc.position.set(-3.2,0,-1.7);rc.rotation.y=Math.PI+.2;scene.add(rc);const rm=M(0x8a6a4a,{map:woodT});box(.55,.06,.5,0,.42,0,rm,{p:rc,r:.02});box(.55,.62,.05,0,.75,.24,rm,{p:rc,r:.02}).rotation.x=.14;[-1,1].forEach(s=>{box(.04,.04,.5,s*.27,.6,0,rm,{p:rc,r:0,cs:false});box(.04,.3,.04,s*.27,.5,-.18,rm,{p:rc,r:0,cs:false});box(.04,.3,.04,s*.27,.5,.2,rm,{p:rc,r:0,cs:false});const r=new T.Mesh(new T.TorusGeometry(.55,.018,5,20,1),rm);r.position.set(s*.27,.12,0);r.rotation.set(0,Math.PI/2,Math.PI*1.22);rc.add(r)});
  box(.52,.08,.5,0,.48,0,M(0xd9c7a0,{roughness:1}),{p:rc,r:.03,cs:false});box(.6,.04,.3,.12,.6,-.2,M(0x9bb5c4,{roughness:1}),{p:rc,r:.02,cs:false}).rotation.set(.1,.3,.3);anims.push(t=>{rc.rotation.x=Math.sin(t*.7)*.025});cols.push({a:-3.55,b:-2.85,c:-2.0,d:-1.4,on:true});
  const mr=new T.Group();mr.position.set(-.115,1.6,-3.2);mr.rotation.y=-Math.PI/2;scene.add(mr);const mf=new T.Mesh(new T.TorusGeometry(.3,.03,6,24),M(0x7a5233,{map:woodT}));mf.scale.y=1.4;mr.add(mf);const mg=new T.Mesh(new T.CircleGeometry(.3,24),new T.MeshStandardMaterial({color:0xcfd8dc,metalness:.9,roughness:.08,envMap:skyCube,envMapIntensity:.9}));mg.scale.y=1.4;mg.position.z=.005;mr.add(mg);
  box(.5,.04,.2,-6.6,2.1,-4.2+0,woodM,{cs:false,r:0}).visible=false;box(.2,.04,.75,-6.75,1.45,-1.1,woodM,{r:0,cs:false});[0xd9a05b,0x7a8a62,0xb9605a].forEach((c,i)=>cyl(.05,.05,.14,-6.74,1.54,-1.35+i*.25,M(c,{roughness:.4}),null,9));
  box(.12,.06,.08,-5.08,.57,-5.45,M(0x2a2a2e),{r:.01,cs:false});const ac=new T.Mesh(new T.CircleGeometry(.04,12),new T.MeshBasicMaterial({color:0xd8d0b8}));ac.position.set(-5.08,.6,-5.405);scene.add(ac);
  [[-5.45,.55,-5.5,.18,.04,.12,0x3a5a7a],[-5.43,.59,-5.5,.16,.04,.11,0x8a3b3b]].forEach(b=>box(b[3],b[4],b[5],b[0],b[1],b[2],M(b[6],{roughness:.9}),{r:.01,cs:false}))}
 /* ---- sala: livros, ouropel de revistas, pufe ---- */
 {sph(.28,-4.2,.2,1.4,M(0x9a6a4a,{roughness:1}),1,.7,1);box(.34,.04,.25,-4.8,.39,2.7,paper,{r:0,cs:false}).rotation.y=.3;box(.3,.03,.22,-4.8,.41,2.7,M(0x3f5a3a),{r:0,cs:false}).rotation.y=.5;cyl(.04,.035,.07,-4.75,.42,3.3,M(0xf3eee0));cyl(.04,.035,.07,-4.9,.42,3.45,M(0xe8d9a0));
  box(.3,.02,.4,-2.2,.03,5.0,M(0x7a2f2f),{r:0,cs:false}).rotation.y=.4;box(.28,.02,.38,-2.2,.05,5.0,M(0x2f4a6a),{r:0,cs:false}).rotation.y=.7}
 /* ---- entrada: tapete, espelho, chaves ---- */
 box(.95,.02,.6,0,.03,5.2,M(0x6a4a34,{roughness:1}),{cs:false,r:0});box(.4,.7,.04,1.3,1.5,5.88,M(0x3b2a1e),{r:0,cs:false});{const em=new T.Mesh(new T.PlaneGeometry(.34,.64),new T.MeshStandardMaterial({color:0xcfd8dc,metalness:.9,roughness:.08,envMap:skyCube}));em.position.set(1.3,1.5,5.855);em.rotation.y=Math.PI;scene.add(em)}
 cyl(.08,.06,.04,1.1,.92,5.4,M(0xc9a24e,{metalness:.7,roughness:.3}),null,10);sph(.02,1.12,.95,5.4,goldM);sph(.02,1.06,.95,5.42,goldM);
 /* ---- cortinas nas janelas que ainda estavam nuas ---- */
 curtain(6.92,1.45,2.3,-1,.9,2.5,0xe8dcc8);curtain(6.92,1.45,3.7,-1,.9,2.5,0xe8dcc8);
 [-5.55,-3.45,3.45,5.55].forEach(x=>curtainS(x,1.45,5.8,.85,2.5,x<0?0xe8dcc8:0xd9cfb8,-1));
 /* ---- rodapés, batentes, interruptores, lâmpadas pendentes, manchas de umidade ---- */
 const bbH=(x1,x2,z,s)=>box(x2-x1,.11,.03,(x1+x2)/2,.055,z+s*.015,cream,{cs:false,r:0}),bbV=(z1,z2,x,s)=>box(.03,.11,z2-z1,x+s*.015,.055,(z1+z2)/2,cream,{cs:false,r:0});
 bbH(-6.9,6.9,-5.9,1);bbH(-6.9,-.5,5.9,-1);bbH(.5,6.9,5.9,-1);bbV(-5.9,5.9,-6.9,1);bbV(-5.9,5.9,6.9,-1);
 [[-6.9,-2.5],[-1.5,2],[4.4,5.35],[6.45,6.9]].forEach(r=>{bbH(r[0],r[1],.1,1);bbH(r[0],r[1],-.1,-1)});bbV(-5.9,-.1,.1,1);bbV(-5.9,-.1,-.1,-1);
 const frame=(x,z,w,h,ax)=>{const d=.28;if(ax=='x'){box(.07,h+.04,d,x-w/2-.035,(h+.04)/2,z,cream,{cs:false,r:0});box(.07,h+.04,d,x+w/2+.035,(h+.04)/2,z,cream,{cs:false,r:0});box(w+.14,.07,d,x,h+.035,z,cream,{cs:false,r:0})}};
 frame(-2,0,1,2.1,'x');frame(5.9,0,1.1,2.1,'x');frame(3.2,0,2.4,2.2,'x');frame(0,6,1,2.1,'x');
 [[-1.3,1.2,.125],[-1.3,1.2,-.125],[1.7,1.2,.125],[-.8,1.2,5.86],[1.0,.35,-5.87],[6.86,1.2,-.5]].forEach(p=>{box(.08,.12,.015,p[0],p[1],p[2],cream,{r:.004,cs:false});box(.03,.05,.012,p[0],p[1],p[2]+(p[2]>0?.006:-.006),M(0xd9d2c0),{r:0,cs:false})});
 [[-3.3,3.0],[-3.0,-2.5],[1.5,2.2]].forEach(p=>{cyl(.005,.005,.5,p[0],2.45,p[1],darkM,null,4);cyl(.05,.22,.2,p[0],2.2,p[1],glowM(0xffd9a0,1.2),null,14)});
 {const stT=tex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,34);r.addColorStop(0,'rgba(70,52,34,.55)');r.addColorStop(.6,'rgba(70,52,34,.22)');r.addColorStop(1,'rgba(70,52,34,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
  const stain=(x,y,z,ry,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:stT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m)};
  stain(-6.88,2.3,-5.2,Math.PI/2,1.4,1);stain(-6.88,.5,-3.5,Math.PI/2,.5,1.2);stain(6.88,2.3,-5.6,-Math.PI/2,1.2,.9);stain(-6.2,2.35,5.88,Math.PI,1.3,.9);stain(2.0,2.4,-5.88,0,1.5,.8);stain(6.88,.4,4.4,-Math.PI/2,.7,.8)}
 BKI.count=bk;BKI.castShadow=false;BKI.frustumCulled=false;scene.add(BKI)}

/* exterior da porta: varanda */
box(3,.1,1.5,0,.05,6.75,M(0x6d5a47,{map:woodT}),{});[-1.5,1.5].forEach(x=>box(.1,2.6,.1,x,1.3,7.7,woodM));
box(.9,.02,.5,0,.11,6.8,M(0x5a3b2b,{roughness:1}),{cs:false});cyl(.07,.07,.18,1.1,2.35,6.5,glowM(0xffd9a0,2));
CS.alpendre();CS.feixes();

/* junta as ~1000 malhas da casa em poucas dezenas (o que se mexe ou é interativo fica de fora) */
window.MERGE1=OPT.mergeStatic(scene,{from:HOUSE0,anims,exclude:[...doors.map(d=>d.pv),tvScr]});

/* =================== O BOSQUE =================== */
const pathX=z=>Math.sin(z*.07)*4+Math.sin(z*.19)*1.2,BX=pathX(28);
const nz=(x,z)=>Math.sin(x*.13+Math.cos(z*.11)*2)*Math.cos(z*.09+Math.sin(x*.07)*3)+.5*Math.sin(x*.31+z*.27);
function H(x,z){const m=sm(8,16,z)*sm(1.5,6,Math.abs(z-28));let h=nz(x,z)*.6*m;h+=-.7*Math.exp(-Math.pow((z-28)/2.2,2));
 h*=1-.6*(1-sm(0,3,Math.abs(x-pathX(z))))*(z>6?1:0);h+=sm(52,105,Math.max(Math.abs(x),Math.abs(z-30)*.85))*(24+9*nz(x*.5,z*.5));return h}
{const MOSS=new T.Color(0x3e6a30),LITT=new T.Color(0x6b5334),TSEG=[120,160,190][QL],g=new T.PlaneGeometry(300,300,TSEG,TSEG);g.rotateX(-Math.PI/2);const p=g.attributes.position,c=new Float32Array(p.count*3),col=new T.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i)+30;p.setZ(i,p.getZ(i)+30);const h=H(x,z);p.setY(i,h);
  {const n1=nz(x*.5+3,z*.5),n2=nz(x*1.7,z*1.7+5);col.setHSL(.26+n1*.025,.36+n2*.06,.3+nz(x,z*1.3)*.05+n2*.025);if(n2>.45)col.lerp(MOSS,clamp((n2-.45)*1.6,0,.6));else if(n1<-.35)col.lerp(LITT,clamp((-n1-.35)*1.4,0,.55))}if(h<-.25)col.setHSL(.08,.3,.22);if(h>9)col.lerp(new T.Color(0x6a7377),clamp((h-9)/12,0,1));
  if(z<6&&Math.abs(x)<9&&z>-8)col.setHSL(.27,.3,.28);c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b}
 g.setAttribute('color',new T.BufferAttribute(c,3));g.computeVertexNormals();
 const t=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,map:MX.TX.ground,roughness:.65}));t.receiveShadow=true;t.position.y=-.02;scene.add(t)}
/* caminho de terra (duas faixas, interrompidas pela ponte) */
function ribbon(z0,z1){const n=Math.ceil((z1-z0)/.8),pos=[],uv=[],idx=[];for(let i=0;i<=n;i++){const z=z0+(z1-z0)*i/n,x=pathX(z),y=H(x,z)+.07;pos.push(x-1.15,y,z,x+1.15,y,z);uv.push(0,z*.12,1,z*.12);if(i<n){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({map:pathT,roughness:.35,polygonOffset:true,polygonOffsetFactor:-2}));m.receiveShadow=true;scene.add(m)}
ribbon(6.5,24.6);ribbon(31.4,86);
/* riacho com água em movimento + ponte */
const water=new T.Mesh(new T.PlaneGeometry(130,4.4),new T.MeshStandardMaterial({map:waterT,color:0xbfe2ea,roughness:.1,metalness:.25,envMap:skyCube,envMapIntensity:.5,transparent:true,opacity:.88}));water.rotation.x=-Math.PI/2;water.position.set(0,-.2,28);scene.add(water);
cols.push({a:-70,b:BX-.9,c:26,d:30},{a:BX+.9,b:70,c:26,d:30},{a:BX-1.12,b:BX-.88,c:24.8,d:31.2},{a:BX+.88,b:BX+1.12,c:24.8,d:31.2});
box(1.7,.12,6.8,BX,0,28,M(0x6d5236,{map:woodT}));for(let i=0;i<14;i++)box(1.7,.02,.06,BX,.07,24.8+i*.5,darkM,{cs:false});
[-.88,.88].forEach(s=>{box(.06,.06,6.8,BX+s,.95,28,woodM);for(let k=0;k<5;k++)box(.08,1,.08,BX+s,.5,25+k*1.5,woodM)});
inter.push({x:BX,z:28,r:2.2,low:true,label:()=>'Ouvir o riacho',act:()=>say('Sob a ponte, a água leva folhas amarelas rio abaixo. Uma gira num redemoinho e escapa.')});
/* sol quebrando as nuvens + arco-íris (aparecem na revelação) */
const rg=new T.RingGeometry(70,82,64,6,0,Math.PI),rc=new Float32Array(rg.attributes.position.count*3),tc=new T.Color();
for(let i=0;i<rg.attributes.position.count;i++){const r=Math.hypot(rg.attributes.position.getX(i),rg.attributes.position.getY(i));tc.setHSL(.75-(r-70)/12*.75,.9,.6);rc.set([tc.r,tc.g,tc.b],i*3)}
rg.setAttribute('color',new T.BufferAttribute(rc,3));const rainbow=new T.Mesh(rg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,fog:false}));rainbow.position.set(25,-6,190);scene.add(rainbow);
const rays=[];for(let i=0;i<6;i++){const m=new T.Mesh(new T.PlaneGeometry(5+rnd()*5,46),new T.MeshBasicMaterial({map:rayT,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));m.position.set(-2+i*5+R(-3,3),18,38+i*7);m.rotation.set(0,R(-.5,.5),.38);scene.add(m);rays.push(m)}

/* --- árvores instanciadas --- */
function put(im,i,x,y,z,sx,sy,sz,ry){D.position.set(x,y,z);D.scale.set(sx,sy,sz);D.rotation.set(0,ry||0,0);D.updateMatrix();im.setMatrixAt(i,D.matrix)}
function okPos(x,z){return !(Math.abs(x)<13&&z>-13&&z<10)&&!(z>6&&Math.abs(x-pathX(z))<2.8)&&Math.abs(z-28)>3.6&&Math.hypot(x-7,z-54)>7&&!MX.inZona(x,z,0)}
function spots(n,rng){const a=[];let k=0;while(a.length<n&&k++<n*30){const x=R(-rng,rng),z=R(-60,rng+20);if(okPos(x,z)&&H(x,z)<14)a.push([x,z,H(x,z)])}return a}
const conif=spots([170,250,330][QL],88),broad=spots([90,130,170][QL],88),trunkM=M(0xd0bfa8,{map:barkT,roughness:1});
/* árvores orgânicas: troncos com raízes, galhos ramificados e folhagem com vento por galho */
const TM=MD.Tree.mats(U),TV=[MD.Tree.broad(17),MD.Tree.broad(53),MD.Tree.broad(91),MD.Tree.pine(31),MD.Tree.pine(77),MD.Tree.pine(113)],mossC=()=>{cc.setHSL(R(.2,.3),R(.1,.35),R(.55,.9));return cc};
const vcount=[0,0,0,0,0,0],assign=[];
conif.forEach((p,i)=>{const v=3+i%3;assign.push([p,v]);vcount[v]++});broad.forEach((p,i)=>{const v=i%3;assign.push([p,v]);vcount[v]++});
const TN=[24,32,40][QL],TF=[70,90,115][QL];
const tvar=TV.map((v,k)=>{const n=Math.max(1,vcount[k]);return{v,n,i:0,pos:new Float32Array(n*3),mats:new Float32Array(n*16),cT:new Float32Array(n*3),cL:new Float32Array(n*3),rad:new Float32Array(n)}});
assign.forEach(([p,v])=>{const m=tvar[v],k=m.i++,pine=m.v.kind=='pine',s=pine?R(.75,1.7):R(.85,1.9),ry=rnd()*6.28,sy=s*R(.9,1.12);p[3]=s;
 D.position.set(p[0],p[2],p[1]);D.scale.set(s,sy,s);D.rotation.set(0,ry,0);D.updateMatrix();D.matrix.toArray(m.mats,k*16);
 m.pos[k*3]=p[0];m.pos[k*3+1]=p[2]+4*s;m.pos[k*3+2]=p[1];m.rad[k]=(pine?6:7)*s;
 const c1=mossC();m.cT[k*3]=c1.r;m.cT[k*3+1]=c1.g;m.cT[k*3+2]=c1.b;
 circ.push({x:p[0],z:p[1],r:(pine?.4:.5)*s});
 if(pine)cc.setHSL(.36+R(-.03,.03),.34,R(.62,.9));else if(rnd()<.05)cc.setHSL(R(.09,.13),.5,R(.45,.62));else cc.setHSL(.27+R(-.03,.05),.4,R(.56,.84));
 m.cL[k*3]=cc.r;m.cL[k*3+1]=cc.g;m.cL[k*3+2]=cc.b});
/* cada variante vira 4 malhas instanciadas (tronco/folhas, perto/longe); o OPT escolhe por instância conforme distância e visão */
tvar.forEach(m=>{const mk=(g,mat,sh)=>{const im=new T.InstancedMesh(g,mat,m.n);im.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.n*3),3);im.castShadow=sh;scene.add(im);return im},lm=m.v.kind=='pine'?TM.pine:TM.broad;
 OPT.cullSet({n:m.i,pos:m.pos,rad:m.rad,mats:m.mats,maxD:TF,nearAll:10,layers:[
  {mesh:mk(m.v.trunk,TM.bark,true),cols:m.cT,d1:TN,keep:30},{mesh:mk(m.v.leaves,lm,false),cols:m.cL,d1:TN},
  {mesh:mk(m.v.trunkLow,TM.bark,false),cols:m.cT,d0:TN},{mesh:mk(m.v.leavesLow,lm,false),cols:m.cL,d0:TN}]})});
/* árvore especial, iluminada */
const SX=7,SZ=54,SY=H(SX,SZ);{const hv=MD.Tree.broad(7);hv.trunk.computeBoundingBox();hv.leaves.computeBoundingBox();const hh=Math.max(2,hv.trunk.boundingBox.max.y,hv.leaves.boundingBox.max.y),s0=Math.min(3.4,13/hh),tt0=new T.InstancedMesh(hv.trunk,TM.bark,1),ll0=new T.InstancedMesh(hv.leaves,TM.broad,1);
 put(tt0,0,SX,SY,SZ,s0,s0,s0,.6);put(ll0,0,SX,SY,SZ,s0,s0,s0,.6);tt0.setColorAt(0,new T.Color(1,1,1));ll0.setColorAt(0,new T.Color(.82,1,.78));[tt0,ll0].forEach(o=>{o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;o.frustumCulled=false;scene.add(o)});tt0.castShadow=true;window.heroS=s0;
 circ.push({x:SX,z:SZ,r:1.5});const sp=new T.SpotLight(0xffe2b0,0,60,.5,.6,1);sp.position.set(SX-6,SY+22,SZ-10);sp.target.position.set(SX,SY+5,SZ);scene.add(sp,sp.target);window.treeSpot=sp;OPT.LM.bosque.push(sp)}
inter.push({x:SX,z:SZ,r:4,label:()=>'Tocar a árvore',act:()=>{say('Alguém gravou duas iniciais no tronco, há tanto tempo que a casca quase fechou as letras. Luzes pequenas acordam entre as folhas.');ffBoost=1;swell();MS.evento('arvore')}});

/* --- vegetação: grama, flores, arbustos, pedras, cogumelos --- */
function wind(m){m.onBeforeCompile=sh=>{sh.uniforms.uT=U.t;sh.uniforms.uG=U.g;sh.uniforms.uD=U.d;sh.uniforms.uP=U.p;sh.uniforms.uF=U.f;sh.vertexShader='uniform float uT;uniform float uG;uniform vec4 uD;uniform vec4 uP;uniform vec4 uF;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
float ph=instanceMatrix[3].x*.4+instanceMatrix[3].z*.3;float wa=1.+uG*3.2;
transformed.x+=sin(uT*1.6+ph)*.14*position.y*wa+sin(uT*3.1+ph*2.)*.03*position.y*uG*2.;transformed.z+=cos(uT*1.3+ph)*.09*position.y*wa;
vec2 d1=instanceMatrix[3].xz-uD.xy;float f1=smoothstep(uD.z,0.,length(d1))*uD.w;transformed.xz+=normalize(d1+vec2(.0001))*f1*position.y*.9+vec2(sin(uT*22.+ph)*f1*.12*position.y,0.);
vec2 d2=instanceMatrix[3].xz-uP.xy;float f2=smoothstep(uP.z,0.,length(d2))*uP.w;transformed.xz+=normalize(d2+vec2(.0001))*f2*position.y*.7;
vec2 d3=uF.xy-instanceMatrix[3].xz;float f3=smoothstep(uF.z,0.,length(d3))*uF.w;transformed.xz+=normalize(d3+vec2(.0001))*f3*position.y*.16;transformed.y+=f3*position.y*.07;`)}}
/* registra um InstancedMesh já preenchido no descarte por frustum/distância */
const VD=[34,46,60][QL];
function cullIM(im,o){o=o||{};const n=im.count,mats=im.instanceMatrix.array.slice(0,n*16),pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=mats[i*16+12];pos[i*3+1]=mats[i*16+13];pos[i*3+2]=mats[i*16+14]}
 const cols=im.instanceColor?im.instanceColor.array.slice(0,n*3):null;OPT.cullSet({n,pos,rad:o.rad||1.2,mats,maxD:o.d1||VD,nearAll:o.nearAll==null?7:o.nearAll,layers:[{mesh:im,cols,d1:o.d1||VD,keep:o.keep||0}]})}
function scatter(n,spread,fn){let k=0,i=0;while(i<n&&k++<n*8){const z=R(8,86),x=pathX(z)+R(-spread,spread);if(Math.abs(z-28)<3.4||Math.abs(x-pathX(z))<1.4)continue;fn(i++,x,z,H(x,z))}}
{const g1=new T.PlaneGeometry(.7,.55).translate(0,.275,0),g2=g1.clone().rotateY(Math.PI/2);const gg=T.BufferGeometryUtils?null:null;
 const gm=new T.MeshLambertMaterial({map:bladeT,alphaTest:.45,side:T.DoubleSide});wind(gm);
 [g1,g2].forEach(g=>{const N=[2200,3400,4400][QL],im=new T.InstancedMesh(g,gm,N);scatter(N,24,(i,x,z,y)=>{const s=R(.7,1.7);put(im,i,x,y,z,s,s*R(.8,1.4),s,rnd()*6);cc.setHSL(R(.2,.32),.5,R(.55,.95));im.setColorAt(i,cc)});im.receiveShadow=false;scene.add(im);cullIM(im,{d1:VD,rad:1.1})});
 MX.vegetacao();
}
/* samambaias: folhas em arco com folíolos, para o sub-bosque denso */
{const ft=tex(64,128,g=>{g.strokeStyle='#4f8c46';g.lineWidth=3;g.beginPath();g.moveTo(32,128);g.lineTo(32,4);g.stroke();for(let y=10;y<122;y+=5){const L=26*(1-y/150)+4;g.lineWidth=2.2;g.strokeStyle=`hsl(${100+rnd()*22},54%,${38+rnd()*12}%)`;g.beginPath();g.moveTo(32,y+8);g.lineTo(32-L,y);g.moveTo(32,y+8);g.lineTo(32+L,y);g.stroke()}});
 const pos=[],uv=[],idx=[];for(let f=0;f<8;f++){const a=f/8*6.283,ca=Math.cos(a),sa=Math.sin(a);for(let j=0;j<=5;j++){const t=j/5,r=t,h=.35+Math.sin(t*2.2)*.5-t*t*.35,w=.28*(1-t*.5),bx=ca*r,bz=sa*r;pos.push(bx-sa*w,h,bz+ca*w,bx+sa*w,h,bz-ca*w);uv.push(0,t,1,t);if(j<5){const k=(f*6+j)*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const fm=new T.MeshLambertMaterial({map:ft,alphaTest:.4,side:T.DoubleSide});wind(fm);const n=[360,560,760][QL],fi=new T.InstancedMesh(g,fm,n);scatter(n,20,(i,x,z,y)=>{const s=R(.6,1.4);put(fi,i,x,y,z,s,s,s,rnd()*6);cc.setHSL(R(.22,.34),.5,R(.6,1));fi.setColorAt(i,cc)});scene.add(fi);cullIM(fi,{d1:VD,rad:1.6})}
/* pedra com musgo e cogumelos para examinar */
const rk=new T.Mesh(MX.rockGeo(5,true),M(0xffffff,{roughness:1,vertexColors:true}));rk.position.set(pathX(16)+2.3,H(pathX(16)+2.3,16)+.4,16);rk.scale.set(1.5,1.0,1.1);rk.castShadow=true;scene.add(rk);
inter.push({x:rk.position.x,z:16,r:2.4,label:()=>'Examinar pedra',act:()=>say('O musgo é tão fofo que o dedo afunda. No topo, a chuva juntou uma poça do tamanho de uma moeda.')});
const lamp={x:pathX(76),z:76};box(.12,2.6,.12,lamp.x+1.8,H(lamp.x+1.8,76)+1.3,76,woodM);const lant=new T.Mesh(new T.BoxGeometry(.3,.4,.3),glowM(0xffb060,0));lant.position.set(lamp.x+1.8,H(lamp.x+1.8,76)+2.4,76);scene.add(lant);const lantL=plight(0xffb060,0,16,lamp.x+1.8,H(lamp.x+1.8,76)+2.4,76,'bosque');
inter.push({x:lamp.x+1.8,z:76,r:2.6,label:()=>'Acender lanterna',act:()=>{lant.material.emissiveIntensity=2.5;lantL.intensity=2.2;say('O vidro da lanterna está embaçado por dentro. A chama pega de primeira, como se alguém a tivesse apagado ontem.');swell()}});

/* névoa baixa entre a vegetação e poças no caminho */
const puddles=[],pdG=[],pdM=new T.MeshStandardMaterial({color:0x6a8a96,roughness:.05,metalness:.35,envMap:skyCube,envMapIntensity:1.1,transparent:true,opacity:.7,polygonOffset:true,polygonOffsetFactor:-4});
for(let i=0;i<16;i++){const z=R(9,80);if(Math.abs(z-28)<4)continue;const x=pathX(z)+R(-.7,.7),rr=R(.3,.8),sy=R(.6,1.3),y=H(x,z)+.09,pg=new T.CircleGeometry(rr,18);pg.rotateX(-Math.PI/2);pg.scale(1,1,sy);pg.translate(x,y,z);pdG.push(pg);puddles.push({x,z,y,r:rr})}
{const pm=new T.Mesh(MD.mergeG(pdG),pdM);scene.add(pm)}
MX.cobertura();MX.atmosfera();
/* =================== QUINTAL, MARGENS DO RIACHO E MAIS BOSQUE =================== */
const H1=scene.children.length;
{const gw=M(0x5f503f,{map:woodT,roughness:1}),metal=M(0x3a3f44,{metalness:.7,roughness:.45}),bark2=M(0x5c4a3a,{map:barkT,roughness:1});
 const fcol=(x1,z1,x2,z2)=>cols.push({a:Math.min(x1,x2)-.1,b:Math.max(x1,x2)+.1,c:Math.min(z1,z2)-.1,d:Math.max(z1,z2)+.1,on:true});
 /* cerca de ripas do jardim */
 function fence(x1,z1,x2,z2){const L=Math.hypot(x2-x1,z2-z1),n=Math.max(2,Math.round(L/1.5)),a=Math.atan2(z2-z1,x2-x1);
  for(let i=0;i<=n;i++){const x=x1+(x2-x1)*i/n,z=z1+(z2-z1)*i/n;const p=cyl(.05,.06,1.15,x,.575,z,gw,null,6);p.rotation.z=R(-.03,.03)}
  for(let k=0;k<2;k++){const b=box(L,.08,.04,(x1+x2)/2,.42+k*.42,(z1+z2)/2,gw,{cs:false,r:0});b.rotation.y=-a;b.rotation.z=R(-.01,.01)}
  fcol(x1,z1,x2,z2)}
 fence(-13,9,-1.9,9);fence(5.3,9,13,9);fence(-13,9,-13,-9);fence(13,9,13,-9);
 /* galpão de ferramentas */
 {const sx=10.6,sz=-8.4;box(3,2.3,2.4,sx,1.15,sz,gw,{col:1,r:0});
  [-1,1].forEach(s=>{const r=box(3.5,.08,1.7,sx,2.55,sz+s*.72,M(0x3b3f43,{roughness:.7,metalness:.3}),{r:0});r.rotation.x=-s*.42});
  box(.95,1.85,.05,sx,.95,sz+1.23,M(0x6a4a30,{map:woodT}),{r:0,cs:false});cyl(.025,.025,.1,sx+.3,.95,sz+1.29,goldM,null,6);
  const lk=box(.08,.1,.04,sx+.3,.8,sz+1.28,metal,{r:0,cs:false});
  box(.6,.5,.04,sx-1.0,1.4,sz+1.22,M(0x1c2328,{roughness:.1}),{r:0,cs:false});
  inter.push({x:sx,z:sz+2,r:2,label:()=>'Examinar galpão',act:()=>say('O galpão está trancado com um cadeado enferrujado. Lá dentro, algo bate de leve no telhado de zinco: é só a chuva.')})}
 /* pilha de lenha encostada na parede da casa */
 {const n=3*4*2,lg=new T.InstancedMesh(new T.CylinderGeometry(.09,.09,1.05,8).rotateX(Math.PI/2),M(0xffffff,{map:barkT,roughness:1}),n);let k=0;
  for(let x=0;x<3;x++)for(let y=0;y<4;y++)for(let h=0;h<2;h++){const px0=-7.55-x*.2-(y%2)*.1,z0=-2.8+h*1.1+(y%2)*.12;put(lg,k,px0,.1+y*.18,z0,R(.9,1.15),R(.9,1.15),1,0);cc.setHSL(R(.06,.1),.35,R(.35,.65));lg.setColorAt(k,cc);k++}
  lg.castShadow=true;lg.frustumCulled=false;scene.add(lg);box(.7,.02,2.5,-7.8,.01,-1.7,M(0x2a241e),{cs:false,r:0})}
 /* barril de chuva debaixo do beiral */
 {const bx=7.6,bz=5.2,b=cyl(.42,.36,.9,bx,.45,bz,M(0x5a4126,{map:woodT}),null,16);[.2,.7].forEach(y=>{const h=new T.Mesh(new T.TorusGeometry(.4,.016,5,18),metal);h.rotation.x=Math.PI/2;h.position.set(bx,y,bz);scene.add(h)});
  const w=new T.Mesh(new T.CircleGeometry(.38,18),new T.MeshStandardMaterial({color:0x2d4a55,roughness:.02,metalness:.6,envMap:skyCube,envMapIntensity:1}));w.rotation.x=-Math.PI/2;w.position.set(bx,.86,bz);scene.add(w);circ.push({x:bx,z:bz,r:.5});window.barrel={x:bx,z:bz,y:.86}}
 /* varal com roupas molhadas que balançam */
 {const lx=-11;[3.7,-3.7].forEach(z=>cyl(.05,.06,2.3,lx,1.15,z,gw,null,6));const ln=cyl(.007,.007,7.4,lx,2.2,0,M(0xcfc8b8),null,4);ln.rotation.x=Math.PI/2;
  [[2.6,0xd9c7a0],[1.55,0x6f8fa6],[.5,0xb9605a],[-.6,0xe8e2d2],[-1.65,0x7a8a62],[-2.7,0x8a6a7a]].forEach(c=>curtain(lx,1.72,c[0],1,.62,.95,c[1]));
  inter.push({x:lx+1.2,z:0,r:3.2,label:()=>'Examinar varal',act:()=>say('Roupas penduradas desde ontem, pesadas de chuva. Pingam no mesmo ritmo, uma de cada vez. Ninguém lembrou de recolher.')})}
 /* horta com canteiros */
 {const soil=M(0x2b2118,{roughness:1}),cab=new T.InstancedMesh(new T.IcosahedronGeometry(.17,1),M(0xffffff,{roughness:.8}),30);let k=0;
  [1.2,3.2,5.2].forEach((z,bi)=>{box(2.5,.3,1.05,10.8,.15,z,gw,{col:1,r:0});box(2.3,.04,.88,10.8,.31,z,soil,{cs:false,r:0});
   for(let i=0;i<10;i++){const x=9.8+(i%5)*.45,zz=z+(i<5?-.22:.22);put(cab,k,x,.42,zz,R(.9,1.3),R(.7,1),R(.9,1.3),rnd()*6);cc.setHSL(bi==1?R(.78,.86):R(.25,.32),bi==1?.3:.45,R(.3,.45));cab.setColorAt(k,cc);k++}});
  cab.count=k;cab.castShadow=true;cab.frustumCulled=false;scene.add(cab);
  /* espantalho */
  const sc=new T.Group();sc.position.set(12.1,0,-1.2);sc.rotation.y=-.6;scene.add(sc);cyl(.04,.05,1.9,0,.95,0,bark2,sc,6);const ar=cyl(.03,.03,1.5,0,1.45,0,bark2,sc,6);ar.rotation.z=Math.PI/2;
  box(.5,.65,.2,0,1.3,0,M(0x6a5a3a,{roughness:1}),{p:sc,cs:false});sph(.14,0,1.82,0,M(0xb9a37a,{roughness:1}),1,1.1,1,sc);cyl(.01,.3,.18,0,2.03,0,M(0x3a3025),sc,10);cyl(.3,.3,.02,0,1.95,0,M(0x3a3025),sc,10);
  [-.55,.55].forEach(s=>{box(.05,.3,.04,s,1.2,0,M(0xb9a46a,{roughness:1}),{p:sc,cs:false})});anims.push(t=>{sc.rotation.z=Math.sin(t*1.1)*.025;ar.rotation.y=Math.sin(t*1.5)*.06});
  circ.push({x:12.1,z:-1.2,r:.4})}
 /* casinha de passarinho, caixa de correio, carrinho de mão */
 {const g=new T.Group();g.position.set(-9,0,6.6);scene.add(g);cyl(.04,.05,2.1,0,1.05,0,bark2,g,6);box(.4,.34,.34,0,2.25,0,M(0x8a5a3a,{map:woodT}),{p:g,r:0});[-1,1].forEach(s=>{const r=box(.5,.04,.26,s*.14,2.5,0,M(0x5b3a28),{p:g,r:0,cs:false});r.rotation.z=s*.7});cyl(.06,.06,.02,0,2.25,.18,darkM,g,10).rotation.x=Math.PI/2;
  const mp=new T.Group();mp.position.set(5.6,0,9.7);scene.add(mp);cyl(.05,.06,1.1,0,.55,0,gw,mp,6);const mb=box(.28,.26,.5,0,1.2,0,M(0x3d5a4a,{roughness:.5,metalness:.3}),{p:mp,r:.08});box(.03,.2,.04,.16,1.32,.1,M(0xb34a3a),{p:mp,r:0,cs:false});
  inter.push({x:5.6,z:9.2,r:2,label:()=>'Abrir caixa de correio',act:()=>say('Cheia de folhetos encharcados. Um envelope com o nome dele está colado nos outros, a tinta já escorrendo.')});circ.push({x:5.6,z:9.7,r:.25});
  const wb=new T.Group();wb.position.set(-9.6,0,-6);wb.rotation.y=.5;scene.add(wb);const tub=box(.8,.28,.55,0,.5,0,M(0x4a5a52,{roughness:.6,metalness:.4}),{p:wb,r:.04});const ww=new T.Mesh(new T.CircleGeometry(.3,12),new T.MeshStandardMaterial({color:0x2d4a55,roughness:.03,metalness:.5,envMap:skyCube}));ww.rotation.x=-Math.PI/2;ww.position.set(0,.63,0);wb.add(ww);
  const wh=cyl(.2,.2,.08,.55,.2,0,darkM,wb,12);wh.rotation.x=Math.PI/2;[-1,1].forEach(s=>box(.9,.04,.04,-.55,.38,s*.22,gw,{p:wb,r:0,cs:false}).rotation.z=.12);circ.push({x:-9.6,z:-6,r:.7})}
 /* cadeira de balanço e vasos na varanda */
 {const c=new T.Group();c.position.set(-1.0,.1,7.15);c.rotation.y=.25;scene.add(c);box(.55,.06,.5,0,.4,0,gw,{p:c,r:0});box(.55,.55,.05,0,.7,-.22,gw,{p:c,r:0}).rotation.x=-.18;[-1,1].forEach(s=>{box(.04,.04,.6,s*.26,.28,0,gw,{p:c,r:0,cs:false});box(.04,.3,.04,s*.24,.55,.05,gw,{p:c,r:0,cs:false})});
  anims.push(t=>{c.rotation.x=Math.sin(t*.6)*.015*(.5+gust)});box(.5,.04,.4,0,.46,0,M(0x8a6a58,{roughness:1}),{p:c,r:.02,cs:false});
  plant(1.15,7.3,.8);plant(-1.4,6.4,.7)}
 /* troncos caídos de verdade, com galhos e musgo (substitui os cilindros) */
 for(let i=0;i<16;i++){const z=R(10,82),x=pathX(z)+(rnd()<.5?-1:1)*R(3,12);if(Math.abs(z-28)<4)continue;const y=H(x,z),L=R(2.2,4.5),a=rnd()*6.28,ca=Math.cos(a),sa=Math.sin(a),rr=R(.16,.3);
  const pts=[0,.33,.66,1].map((t,j)=>new T.Vector3((t-.5)*L*ca,y+rr*.8+Math.sin(t*3+i)*.06+(j==3?.1:0),(t-.5)*L*sa).add(new T.Vector3(x,0,z)));
  const lg=new T.Mesh(MD.tube(pts,[rr*.9,rr,rr*.95,rr*.7],{seg:14,rad:9}),bark2);lg.castShadow=true;lg.receiveShadow=true;scene.add(lg);
  const mo=new T.Mesh(new T.SphereGeometry(rr*1.1,8,6),M(0x3f6a34,{roughness:1}));mo.scale.set(L*.22,.35,.9);mo.position.set(x+R(-.3,.3)*ca,y+rr*1.3,z+R(-.3,.3)*sa);mo.rotation.y=-a;scene.add(mo);
  for(let k=0;k<3;k++){const m=new T.Mesh(new T.SphereGeometry(.05,6,5),M(0xd9a05b,{roughness:.6}));m.scale.set(1.3,.6,1.3);m.position.set(x+R(-.5,.5)*L*.4*ca,y+rr*1.5,z+R(-.5,.5)*L*.4*sa);scene.add(m)}
  circ.push({x,z,r:rr+.3})}
 /* juncos nas duas margens do riacho + vitórias-régias */
 {const g1=new T.PlaneGeometry(.5,.55).translate(0,.275,0),g2=g1.clone().rotateY(Math.PI/2),rm=new T.MeshLambertMaterial({map:bladeT,alphaTest:.45,side:T.DoubleSide});wind(rm);const n=QL?[0,150,220][QL]:80;
  [g1,g2].forEach(g=>{const im=new T.InstancedMesh(g,rm,n);for(let i=0;i<n;i++){let x=R(-45,45)+BX*.3;if(Math.abs(x-BX)<3.6)x+=x<BX?-4:4;const side=rnd()<.5?-1:1,z=28+side*R(2.05,3.1),s=R(.8,1.3);put(im,i,x,H(x,z),z,s,s*R(2,3.2),s,rnd()*6);cc.setHSL(R(.17,.26),.4,R(.4,.7));im.setColorAt(i,cc)}scene.add(im);cullIM(im,{d1:VD,rad:1.3})});
  const pn=QL?30:16,pads=new T.InstancedMesh(new T.CircleGeometry(.24,10).rotateX(-Math.PI/2),M(0x3a6a3a,{roughness:.6,side:T.DoubleSide}),pn);
  for(let i=0;i<pn;i++){const x=R(-30,30)+BX*.2,z=28+R(-1.5,1.5);put(pads,i,x,-.17,z,R(.7,1.3),1,R(.7,1.3),rnd()*6);cc.setHSL(R(.27,.36),.45,R(.25,.4));pads.setColorAt(i,cc)}pads.frustumCulled=false;scene.add(pads)}
 /* pedregulhos grandes cobertos de musgo */
 {const bn=14,bi=new T.InstancedMesh(MX.rockGeo(77,true),M(0xffffff,{roughness:1,vertexColors:true}),bn);let k=0;
  for(let i=0;i<60&&k<bn;i++){const z=R(10,84),x=pathX(z)+(rnd()<.5?-1:1)*R(4,18);if(Math.abs(z-28)<5)continue;const s=R(.9,2),y=H(x,z);put(bi,k,x,y+s*.35,z,s*1.4,s*.9,s*1.1,rnd()*6);cc.setHSL(R(.1,.2),R(.04,.1),R(.6,.95));bi.setColorAt(k,cc);circ.push({x,z,r:s*1.1});k++}
  bi.count=k;bi.castShadow=true;bi.frustumCulled=false;scene.add(bi)}
}

window.MERGE2=OPT.mergeStatic(scene,{from:H1,anims});
MS.init();LCS.init();
/* =================== VIDA: pássaros, cervo, raposa, vagalumes =================== */
const deer=MD.Fauna.deer();scene.add(deer.g);deer.g.traverse(o=>{if(o.isMesh)o.castShadow=true});
let dy=H(-11,46);deer.g.position.set(-11,dy,46);deer.g.rotation.y=Math.PI/2;let deerS=0,deerSeen=false,deerLook=0;
const fox=MD.Fauna.fox();scene.add(fox.g);fox.g.traverse(o=>{if(o.isMesh)o.castShadow=true});fox.g.visible=false;let foxS=0,foxDone=false,foxP=0,foxPaused=false;
/* bandos pousados em lugares diferentes: no chão, na pedra e no poste da lanterna */
const BP=[];function mkBird(i){const b=MD.Fauna.bird(i);b.g.rotation.order='YXZ';b.g.visible=false;scene.add(b.g);return{b,st:0,t:0,v:new T.Vector3(),ph:R(0,6),life:0,f:26,snd:0,home:new T.Vector3(),hop:R(0,6)}}
for(let i=0;i<20;i++)BP.push(mkBird(i));
const flocks=[];
function mkFlock(x,z,y,n,rad,trig,msg){const f={x,z,y,n,rad,trig,msg,o:[],cd:0,st:1};for(let i=0;i<n;i++){const o=mkBird(flocks.length*3+i);f.o.push(o)}flocks.push(f);perch(f)}
function perch(f){f.st=1;f.o.forEach(o=>{const a=R(0,6.28),r=f.rad*Math.sqrt(rnd()),x=f.x+Math.cos(a)*r,z=f.z+Math.sin(a)*r,y=f.y==null?H(x,z)+.09:f.y;o.st=1;o.home.set(x,y,z);o.b.g.position.copy(o.home);o.b.g.rotation.set(0,R(0,6.28),0);o.b.fold(1);o.b.g.visible=true})}
mkFlock(pathX(20)+3,20,null,7,1.4,7,'Sete pássaros decolam de uma vez e sacodem os galhos, num aguaceiro em miniatura.');
mkFlock(pathX(46)-4.5,46,null,4,1.2,7);
mkFlock(pathX(64)+5,64,null,5,1.3,7);
mkFlock(rk.position.x,16,rk.position.y+.5,2,.3,5);
mkFlock(lamp.x+1.8,76,H(lamp.x+1.8,76)+2.7,1,0,4);
function launch(o,x,y,z,dx,dz,sp,cl,delay){o.st=2;o.t=-(delay||0);o.life=R(7,10);o.v.set(dx*sp,cl,dz*sp);o.b.g.position.set(x,y,z);o.b.fold(0);o.b.g.visible=o.t>=0;o.ph=R(0,6);o.f=R(22,30);o.snd=R(.3,1.5)}
function updBird(o,dt){if(o.st!=2)return;if(o.t<0){o.t+=dt;o.b.g.visible=o.t>=0;if(o.t<0)return}
 o.t+=dt;const g=o.b.g,v=o.v,ang=Math.sin(tt*.7+o.ph)*.35*dt;const c=Math.cos(ang),s=Math.sin(ang),vx0=v.x;v.x=vx0*c+v.z*s;v.z=-vx0*s+v.z*c;
 const tgt=o.t<2.5?(o.sky?0:2.2):(o.sky?0:.35);v.y+=(tgt-v.y)*dt*.9;g.position.addScaledVector(v,dt);
 g.rotation.y=Math.atan2(v.x,v.z);g.rotation.x=-Math.atan2(v.y,Math.hypot(v.x,v.z))*.8;
 const glide=Math.sin(tt*.6+o.ph*3)>.72,amp=glide?.18:.95;o.b.w1.rotation.z=Math.sin(tt*o.f+o.ph)*amp;o.b.w2.rotation.z=-Math.sin(tt*o.f+o.ph)*amp;
 o.snd-=dt;if(o.snd<=0){o.snd=R(1.2,3);vox(rnd()<.3?'trill':'chirp',g.position.x,g.position.z,.5)}
 if(o.t>o.life||Math.hypot(g.position.x-px,g.position.z-pz)>110){o.st=0;g.visible=false}}
function updFlocks(dt){for(const f of flocks){const d=Math.hypot(px-f.x,pz-f.z);
  if(f.st==1){if(d<60)f.o.forEach(o=>{const b=o.b.g;o.hop+=dt;/* pássaros pousados: viram a cabeça, dão pulinhos curtos */
    const k=Math.sin(o.hop*.9+o.ph);b.rotation.y+=Math.sin(o.hop*.35+o.ph*2)*dt*.6;b.position.y=o.home.y+(k>.96?(k-.96)*1.2:0);b.rotation.x=k>.96?-.15:0});
   if(d<f.trig&&started){f.st=2;f.cd=tt+80;if(f.msg){say(f.msg,4000)}let i=0;
    f.o.forEach(o=>{const dx=o.home.x-px,dz=o.home.z-pz,l=Math.hypot(dx,dz)||1,a=Math.atan2(dz,dx)+R(-.9,.9);launch(o,o.home.x,o.home.y,o.home.z,Math.cos(a),Math.sin(a),R(3.2,5),R(3,5),i*.07+R(0,.15));i++;setTimeout(()=>vox('chirp',o.home.x,o.home.z,.9),i*120)});
    if(f.o.length>2){leafBurst(f.x,(f.y==null?H(f.x,f.z):f.y)+1.5,f.z,10)}}}
  else{f.o.forEach(o=>updBird(o,dt));if(tt>f.cd&&f.o.every(o=>o.st==0)&&d>40)perch(f)}}
 BP.forEach(o=>updBird(o,dt))}
/* bando que atravessa o céu */
function skyFlock(){const n=5+(rnd()*5|0),side=rnd()<.5?-1:1,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),dist=R(26,50),h=R(20,34);
 const sx=px+fx*dist-rx*side*60,sz=pz+fz*dist-rz*side*60,dx=rx*side,dz=rz*side;let k=0;
 for(const o of BP){if(o.st!=0)continue;const row=Math.ceil(k/2)*(k%2?1:-1);launch(o,sx-dz*row*2.2-dx*Math.abs(row)*2.4,h+R(-1,1),sz+dx*row*2.2-dz*Math.abs(row)*2.4,dx,dz,R(8,10),0,0);o.sky=true;o.life=18;o.f=R(16,20);o.snd=R(.2,2);if(++k>=n)break}}
function canopyBirds(){let best=null;for(let k=0;k<60;k++){const p=broad[rnd()*broad.length|0],dx=p[0]-px,dz=p[1]-pz,d=Math.hypot(dx,dz);if(d<8||d>32)continue;const fd=(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/d;if(fd<.2)continue;best=p;break}
 if(!best)return;const n=3+(rnd()*4|0),hy=best[2]+R(3.5,5.5);let i=0;const ax=best[0]-px,az=best[1]-pz,al=Math.hypot(ax,az);
 for(const o of BP){if(o.st!=0)continue;o.sky=false;const a=Math.atan2(az,ax)+R(-1.3,1.3);launch(o,best[0]+R(-.8,.8),hy+R(-.5,.5),best[1]+R(-.8,.8),Math.cos(a),Math.sin(a),R(3.5,5.5),R(1.5,3),i*.06);if(++i>=n)break}
 treeShake(best[0],hy,best[1]);for(let j=0;j<i;j++)setTimeout(()=>vox(rnd()<.5?'chirp':'trill',best[0],best[1],1),j*90)}
function treeShake(x,y,z){leafBurst(x,y,z,12);for(let i=0;i<7;i++)setTimeout(()=>dropAt(x+R(-1.6,1.6),y+R(-1,1),z+R(-1.6,1.6)),i*140+R(0,100));creakAt(x,z)}
const FF=240,ffp=new Float32Array(FF*3),ffb=[];for(let i=0;i<FF;i++){const z=i<FF*.4?R(30,60):R(8,84),x=i<FF*.4?SX+R(-9,9):pathX(z)+R(-12,12);ffb.push([x,H(x,z)+R(.3,3.5),z,R(0,6.3)])}
const ffg=new T.BufferGeometry();ffg.setAttribute('position',new T.BufferAttribute(ffp,3));const ffm=new T.PointsMaterial({map:glowT,size:.55,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.7});const ffs=new T.Points(ffg,ffm);ffs.frustumCulled=false;scene.add(ffs);let ffBoost=0;
/* chuva: riscos que envolvem a câmera; não caem dentro de casa */
const NR=[1300,2000,2600][QL],rp=new Float32Array(NR*6),rs=[];for(let i=0;i<NR;i++)rs.push({x:R(-18,18),y:R(0,18),z:R(-18,18),v:R(15,21)});
const rgm=new T.BufferGeometry();rgm.setAttribute('position',new T.BufferAttribute(rp,3));const rainM=new T.LineSegments(rgm,new T.LineBasicMaterial({color:0xdcebf2,transparent:true,opacity:.28,depthWrite:false}));rainM.frustumCulled=false;scene.add(rainM);
function rain(dt,gy){const cx=cam.position.x,cz=cam.position.z;for(let i=0;i<NR;i++){const d=rs[i];d.y-=d.v*dt*(.7+.3*rainK);if(d.y<0)d.y+=18;
 let wx=d.x-cx,wz=d.z-cz;wx-=36*Math.floor((wx+18)/36);wz-=36*Math.floor((wz+18)/36);const x=cx+wx,z=cz+wz,y=gy+d.y,k=i*6;
 const hide=(Math.abs(x)<7.3&&Math.abs(z)<6.3&&y<3.5)||(Math.abs(x)<1.8&&z>6&&z<8&&y<2.7);
 if(hide){rp[k+1]=rp[k+4]=-100;continue}rp[k]=x;rp[k+1]=y;rp[k+2]=z;rp[k+3]=x+.05;rp[k+4]=y+.6;rp[k+5]=z}rgm.attributes.position.needsUpdate=true}

/* =================== ÁUDIO PROCEDURAL =================== */
let AC,master,NB,rainS,strS,windS,musicG;
function startAudio(){try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.85;master.connect(AC.destination);
 NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const loop=(f,type,q)=>{const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q||.7;const g=AC.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(master);s.start();return{g,fl}};
 rainS=loop(2400,'lowpass');strS=loop(900,'bandpass',.9);windS=loop(300,'lowpass');
 musicG=AC.createGain();musicG.gain.value=.25;musicG.connect(master);
 [130.8,196,261.6,329.6,392].forEach((f,i)=>{const o=AC.createOscillator();o.frequency.value=f;const g=AC.createGain();g.gain.value=.05;const l=AC.createOscillator();l.frequency.value=.07+i*.03;const lg=AC.createGain();lg.gain.value=.03;l.connect(lg);lg.connect(g.gain);o.connect(g);g.connect(musicG);o.start();l.start()});
 const pent=[523,587,659,784,880,1047];setInterval(()=>{const o=AC.createOscillator();o.type='triangle';o.frequency.value=pent[rnd()*pent.length|0];const g=AC.createGain(),n=AC.currentTime;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.05,n+.05);g.gain.exponentialRampToValueAtTime(.0005,n+3);o.connect(g);g.connect(musicG);o.start(n);o.stop(n+3.2)},2600)}catch(e){}}
function burst(f,q,dur,vol,type){if(!AC)return;const s=AC.createBufferSource();s.buffer=NB;const fl=AC.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.value=f;fl.Q.value=q;const g=AC.createGain(),n=AC.currentTime;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(vol,n+.01);g.gain.exponentialRampToValueAtTime(.001,n+dur);s.connect(fl);fl.connect(g);g.connect(master);s.start(n,rnd()*1.5,dur+.1)}
const foot=()=>inside()?burst(240+R(0,60),3,.14,.25):burst(750+R(0,250),.8,.2,.14);
function creak(){if(!AC)return;const o=AC.createOscillator();o.type='sawtooth';const n=AC.currentTime;o.frequency.setValueAtTime(95,n);o.frequency.linearRampToValueAtTime(190,n+.5);o.frequency.linearRampToValueAtTime(130,n+1.2);const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=420;f.Q.value=4;const g=AC.createGain();g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.07,n+.2);g.gain.linearRampToValueAtTime(0,n+1.3);o.connect(f);f.connect(g);g.connect(master);o.start(n);o.stop(n+1.4)}
function chirp(){if(!AC)return;const o=AC.createOscillator(),n=AC.currentTime,f=2600+R(0,1500);o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(f*1.4,n+.08);o.frequency.exponentialRampToValueAtTime(f*.9,n+.16);const g=AC.createGain();g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.05,n+.02);g.gain.exponentialRampToValueAtTime(.001,n+.2);o.connect(g);g.connect(master);o.start(n);o.stop(n+.25)}
function thunder(){burst(110,.5,4.5,.9,'lowpass')}
function tone(f1,f2,d,v){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime;o.frequency.setValueAtTime(f1,n);o.frequency.linearRampToValueAtTime(f2,n+d);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+d*.3);g.gain.linearRampToValueAtTime(0,n+d);o.connect(g);g.connect(master);o.start(n);o.stop(n+d+.05)}
function coo(){tone(420,640,.35,.05);setTimeout(()=>tone(600,480,.3,.04),380)}
function hoot(){tone(330,300,.5,.06);setTimeout(()=>tone(310,290,.7,.06),700)}
function swell(){if(AC)musicG.gain.setTargetAtTime(.9,AC.currentTime,2.5)}

/* =================== ECOSSISTEMA: som posicional, folhas, gotas, ondulações e eventos =================== */
const WD={x:.8,z:.6};let rainK=1,squall=0;
function SP(x,z,v){if(!AC)return null;const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz);if(d>85)return null;const ins=inside(),g=AC.createGain();g.gain.value=v/(1+d*d*.012)*(ins?.35:1);
 const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.max(600,9000/(1+d*.12))*(ins?.25:1);g.connect(f);
 if(AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=clamp((dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(d,.5),-1,1)*.85;f.connect(p);p.connect(master)}else f.connect(master);return g}
function nzAt(dst,t,f,q,dur,vol,type){const s=AC.createBufferSource();s.buffer=NB;const fl=AC.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.value=f;fl.Q.value=q;const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(fl);fl.connect(g);g.connect(dst);s.start(t,rnd()*1.5,dur+.1)}
function burstAt(x,z,f,q,dur,vol,type){if(!AC)return;const o=SP(x,z,1);if(o)nzAt(o,AC.currentTime,f,q,dur,vol,type)}
function creakAt(x,z){if(!AC)return;const o=SP(x,z,1);if(!o)return;const os=AC.createOscillator(),n=AC.currentTime;os.type='sawtooth';os.frequency.setValueAtTime(90,n);os.frequency.linearRampToValueAtTime(170,n+.5);os.frequency.linearRampToValueAtTime(120,n+1.3);const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=400;f.Q.value=5;const g=AC.createGain();g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.12,n+.25);g.gain.linearRampToValueAtTime(0,n+1.4);os.connect(f);f.connect(g);g.connect(o);os.start(n);os.stop(n+1.5)}
function vox(kind,x,z,v){if(!AC)return;const o=SP(x,z,v==null?1:v);if(!o)return;const n=AC.currentTime;
 const osc=(type,f0,f1,t,d,vol,fl)=>{const os=AC.createOscillator(),g=AC.createGain();os.type=type;os.frequency.setValueAtTime(f0,t);os.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d*.6);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.02,d*.2));g.gain.exponentialRampToValueAtTime(.001,t+d);let src=os;if(fl){const b=AC.createBiquadFilter();b.type='lowpass';b.frequency.value=fl;os.connect(b);src=b}src.connect(g);g.connect(o);os.start(t);os.stop(t+d+.05)};
 if(kind=='chirp'||kind=='whistle'){const c=kind=='whistle'?2:1+(rnd()*2|0),b=2400+R(0,1800);for(let i=0;i<c;i++){const f=b*(1+R(-.12,.2));osc('sine',f,f*(kind=='whistle'?1.6:1.3),n+i*.2,.15,.06)}}
 else if(kind=='trill'){const c=6+(rnd()*6|0),b=3000+R(0,1400);for(let i=0;i<c;i++){const f=b*(1+.12*Math.sin(i*1.3));osc('sine',f,f*1.25,n+i*.065,.07,.04)}}
 else if(kind=='caw'){const c=2+(rnd()*2|0);for(let i=0;i<c;i++){osc('sawtooth',430,240,n+i*.5,.32,.08,1400)}}
 else if(kind=='frog'){const c=3+(rnd()*4|0);for(let i=0;i<c;i++){osc('square',190+R(-10,10),270,n+i*.15,.1,.05,650)}}
 else if(kind=='hoot'){osc('sine',340,300,n,.5,.07);osc('sine',320,285,n+.7,.7,.07)}
 else if(kind=='tap'){const c=8+(rnd()*6|0);for(let i=0;i<c;i++)nzAt(o,n+i*.062,1700,1.1,.035,.5)}}
/* folhas: caem, são carregadas pelas rajadas e pousam no chão */
const LN=[40,70,90][QL],LS=[],leafGeo=(()=>{const s=new T.Shape();s.moveTo(0,.075);s.quadraticCurveTo(.07,.02,0,-.065);s.quadraticCurveTo(-.07,.02,0,.075);return new T.ShapeGeometry(s,3)})(),leafI=new T.InstancedMesh(leafGeo,new T.MeshLambertMaterial({side:T.DoubleSide}),LN),leafCols=[[.27,.5,.32],[.24,.55,.28],[.14,.65,.42],[.08,.6,.34]];
function leafColor(i){const c=leafCols[rnd()*leafCols.length|0];cc.setHSL(c[0]+R(-.02,.02),c[1],c[2]+R(-.05,.05));leafI.setColorAt(i,cc)}
function leafHide(i){D.position.set(0,-100,0);D.scale.setScalar(.0001);D.rotation.set(0,0,0);D.updateMatrix();leafI.setMatrixAt(i,D.matrix)}
for(let i=0;i<LN;i++){LS.push({a:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,r1:0,r2:0,r3:0,ph:R(0,6),rest:0,s:1});leafColor(i);leafHide(i)}
leafI.frustumCulled=false;scene.add(leafI);
function leafBurst(x,y,z,n){let k=0;for(let i=0;i<LN&&k<n;i++){const l=LS[i];if(l.a)continue;l.a=1;l.x=x+R(-1.2,1.2);l.y=y+R(-.6,.8);l.z=z+R(-1.2,1.2);l.vx=R(-1.2,1.2)+WD.x*R(.5,2);l.vz=R(-1.2,1.2)+WD.z*R(.5,2);l.vy=R(-.2,.5);l.r1=R(0,6);l.r2=R(0,6);l.s=R(.8,1.4);leafColor(i);k++}if(k)leafI.instanceColor.needsUpdate=true}
function leafSwirl(cx,cz,r){const n=14+(rnd()*10|0);for(let i=0;i<n;i++){const a=R(0,6.28),d=R(2,r),x=cx+Math.cos(a)*d-WD.x*6,z=cz+Math.sin(a)*d-WD.z*6;leafBurst(x,H(x,z)+R(.6,4.5),z,1)}}
function updLeaves(dt){let any=false;for(let i=0;i<LN;i++){const l=LS[i];if(!l.a)continue;any=true;
  if(l.a==1){const w=.3+gust*4.5;l.vx+=(WD.x*w-l.vx)*dt*.8;l.vz+=(WD.z*w-l.vz)*dt*.8;const fall=-(.55+.25*Math.sin(l.ph+tt*2))+gust*1.6*Math.max(0,Math.sin(tt*3+l.ph*2));l.vy+=(fall-l.vy)*dt*1.5;
   l.x+=(l.vx+Math.sin(tt*1.7+l.ph)*.45)*dt;l.z+=(l.vz+Math.cos(tt*1.3+l.ph)*.45)*dt;l.y+=l.vy*dt;l.r1+=dt*(1.5+Math.sin(l.ph)*1.5);l.r2+=dt*2.2;
   const gy0=H(l.x,l.z)+.02,inH=Math.abs(l.x)<7.4&&Math.abs(l.z)<6.4;
   if(inH&&l.y<3.7){l.a=0;leafHide(i);continue}
   if(l.y<=gy0){l.y=gy0;l.a=2;l.rest=R(25,70);l.r3=R(0,6)}else if(Math.hypot(l.x-px,l.z-pz)>60){l.a=0;leafHide(i);continue}
   D.rotation.set(l.r1,l.r2,0)}
  if(l.a==2){l.rest-=dt;if(l.rest<0){l.s*=1-dt*.8;if(l.s<.06){l.a=0;l.s=1;leafHide(i);continue}}D.rotation.set(-Math.PI/2,0,l.r3)}
  D.position.set(l.x,l.y,l.z);D.scale.setScalar(l.s);D.updateMatrix();leafI.setMatrixAt(i,D.matrix)}
 if(any)leafI.instanceMatrix.needsUpdate=true}
/* ondulações em poças e riacho */
const RN=30,RS=[],ringG=new T.RingGeometry(.86,1,22).rotateX(-Math.PI/2);let rIdx=0;
for(let i=0;i<RN;i++){const m=new T.Mesh(ringG,new T.MeshBasicMaterial({color:0xdfeef4,transparent:true,opacity:0,depthWrite:false}));m.visible=false;scene.add(m);RS.push({m,t:9,r:.3})}
function ripple(x,y,z,r){const o=RS[rIdx++%RN];o.t=0;o.r=r||.3;o.m.position.set(x,y+.012,z);o.m.visible=true}
function updRipples(dt){for(const o of RS){if(o.t>=1){if(o.m.visible)o.m.visible=false;continue}o.t+=dt*1.15;const s=o.r*(.15+o.t*.85);o.m.scale.set(s,1,s);o.m.material.opacity=.5*(1-o.t)*(1-o.t)}}
function rainRipples(dt){const rate=(QL?14:8)*clamp(rainK,.3,1.6)*dt;let n=Math.floor(rate)+(rnd()<rate%1?1:0);
 while(n--){if(rnd()<.6&&puddles.length){const p=puddles[rnd()*puddles.length|0];if(Math.hypot(p.x-px,p.z-pz)<16){const a=R(0,6.28),r=Math.sqrt(rnd())*p.r*.8;ripple(p.x+Math.cos(a)*r,p.y,p.z+Math.sin(a)*r*.8,R(.16,.28))}}
  else if(Math.abs(pz-28)<18)ripple(px+R(-10,10),-.2,28+R(-1.9,1.9),R(.2,.4))}}
/* gotas que se soltam de galhos e do beiral do telhado */
const DN=40,DS=[],dropI=new T.InstancedMesh(new T.CylinderGeometry(.007,.007,.08,5),new T.MeshBasicMaterial({color:0xcfe3ee,transparent:true,opacity:.75}),DN);
for(let i=0;i<DN;i++){DS.push({a:0,x:0,y:0,z:0,vy:0});D.position.set(0,-100,0);D.scale.setScalar(.0001);D.rotation.set(0,0,0);D.updateMatrix();dropI.setMatrixAt(i,D.matrix)}dropI.frustumCulled=false;scene.add(dropI);
function dropAt(x,y,z){for(let i=0;i<DN;i++){const d=DS[i];if(!d.a){d.a=1;d.x=x;d.y=y;d.z=z;d.vy=0;return}}}
function updDrops(dt){let any=false;for(let i=0;i<DN;i++){const d=DS[i];if(!d.a)continue;any=true;d.vy=Math.max(-8,d.vy-9.8*dt);d.y+=d.vy*dt;
  const roof=Math.abs(d.x)<7.4&&Math.abs(d.z)<6.4&&d.y>3.4?1:0,bar=window.barrel&&Math.hypot(d.x-window.barrel.x,d.z-window.barrel.z)<.36&&d.y>.8?1:0,gy0=roof?3.3:bar?.86:H(d.x,d.z)+.02;
  if(d.y<=gy0){d.a=0;if(bar)ripple(d.x,.86,d.z,.14);if(!roof&&!bar){const wet=Math.abs(d.z-28)<2.2?-.2:null;let pu=null;for(const p of puddles)if(Math.hypot(p.x-d.x,p.z-d.z)<p.r){pu=p;break}
    if(wet!=null)ripple(d.x,wet,d.z,.22);else if(pu)ripple(d.x,pu.y,d.z,.2);if(Math.hypot(d.x-px,d.z-pz)<10&&rnd()<.5)burstAt(d.x,d.z,2300+R(0,900),2,.05,.07)}
   D.position.set(0,-100,0);D.scale.setScalar(.0001)}
  else{D.position.set(d.x,d.y,d.z);D.scale.set(1,1+Math.abs(d.vy)*.12,1)}
  D.rotation.set(0,0,0);D.updateMatrix();dropI.setMatrixAt(i,D.matrix)}
 if(any)dropI.instanceMatrix.needsUpdate=true}
let dripAcc=0;
function dripAmbient(dt){if(inside())return;dripAcc+=dt*(1.2+rainK);while(dripAcc>.6){dripAcc-=.6;if(window.barrel&&Math.hypot(px-7.6,pz-5.2)<30&&rnd()<.5)dropAt(7.36,3.3,5.2+R(-.18,.18));
  const dh=Math.hypot(px,pz);if(dh<24&&rnd()<.55){/* beiral */const side=rnd()<.5;const x=side?R(-7,7):(rnd()<.5?-7.35:7.35),z=side?(rnd()<.5?-6.35:6.35):R(-6,6);dropAt(x,3.3,z)}
  else if(pz>8){const a=R(0,6.28),d=R(2,11),x=px+Math.cos(a)*d,z=pz+Math.sin(a)*d;dropAt(x,H(x,z)+R(2.4,6),z)}}}
/* pequeno animal passando entre os arbustos: a vegetação se mexe em sequência */
const CR={a:0,x:0,z:0,dx:0,dz:0,len:0,snd:0,pause:0};
function startCritter(len0){const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),side=rnd()<.5?-1:1,d=R(5,12),s=R(4,9)*side;CR.x=px+fx*d+rx*s;CR.z=pz+fz*d+rz*s;
 let dx=-rx*side+fx*R(-.5,.5),dz=-rz*side+fz*R(-.5,.5);const l=Math.hypot(dx,dz);CR.dx=dx/l;CR.dz=dz/l;CR.len=len0||R(9,17);CR.a=1;CR.snd=0;CR.pause=0}
function updCritter(dt){if(!CR.a){U.d.value.w+=(0-U.d.value.w)*Math.min(1,dt*6);return}
 if(CR.pause>0){CR.pause-=dt}else{const sp=3.6;CR.x+=CR.dx*sp*dt;CR.z+=CR.dz*sp*dt;CR.len-=sp*dt;if(rnd()<dt*.35)CR.pause=R(.3,.8)}
 U.d.value.set(CR.x,CR.z,1.4,CR.pause>0?.35:.95);CR.snd-=dt;if(CR.snd<=0&&CR.pause<=0){CR.snd=.11;burstAt(CR.x,CR.z,3600+R(-600,900),1.2,.09,.09);if(rnd()<.3)leafBurst(CR.x,H(CR.x,CR.z)+.5,CR.z,1)}
 if(CR.len<=0)CR.a=0}
/* insetos perto da água */
const MN=QL?70:36,midP=new Float32Array(MN*3),midA=[];for(let i=0;i<MN;i++){const cx=BX+[0,-16,17,-33,35][i%5],x=cx+R(-4,4),z=28+R(-5,5);midA.push([x,H(x,z)+R(.7,2.2),z,R(0,6.3),R(.6,1.6)])}
const midG=new T.BufferGeometry();midG.setAttribute('position',new T.BufferAttribute(midP,3));const midS=new T.Points(midG,new T.PointsMaterial({color:0x2b2f2e,size:.07,transparent:true,opacity:.55,depthWrite:false}));midS.frustumCulled=false;scene.add(midS);
function updMidges(){midS.visible=Math.abs(pz-28)<24&&pz>4;if(!midS.visible)return;for(let i=0;i<MN;i++){const a=midA[i],t=tt*a[4]+a[3];midP[i*3]=a[0]+Math.sin(t*1.3)*.9+Math.sin(t*3.1)*.25;midP[i*3+1]=a[1]+Math.sin(t*1.7)*.4;midP[i*3+2]=a[2]+Math.cos(t*1.1)*.9}midG.attributes.position.needsUpdate=true}
/* =================== ANIMAIS QUE CRUZAM O BOSQUE E EVENTOS EXTRAS =================== */
const angLerp=(a,b,k)=>{const d=Math.atan2(Math.sin(b-a),Math.cos(b-a));return a+d*Math.min(1,k)};
const WK={doe:MD.Fauna.deer({doe:true}),fox2:MD.Fauna.fox(),rab:MD.Fauna.rabbit()},WL=[];
Object.keys(WK).forEach(k=>{const w=WK[k];w.g.visible=false;w.act=false;scene.add(w.g);w.g.traverse(o=>{if(o.isMesh)o.castShadow=true})});WK.doe.g.scale.setScalar(.92);
function spawnWalker(kind,sx,sz,dx,dz,sp,len){const w=WK[kind];if(w.act)return false;Object.assign(w,{act:true,kind,x:sx,z:sz,dx,dz,sp,sp0:sp,len,pause:0,t:0,fl:0,paused:false,ps:0});w.g.visible=true;w.g.position.set(sx,H(sx,sz),sz);w.g.rotation.y=Math.atan2(dx,dz);w.B.rotation.x=0;WL.push(w);return true}
function crossSpawn(kind,dMin,dMax,sMin,sMax,len,sp){const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),side=rnd()<.5?-1:1,d=R(dMin,dMax),s=R(sMin,sMax)*side;
 const x=px+fx*d+rx*s,z=pz+fz*d+rz*s;let dx=-rx*side+fx*R(-.4,.4),dz=-rz*side+fz*R(-.4,.4);const l=Math.hypot(dx,dz);return spawnWalker(kind,x,z,dx/l,dz/l,sp,len)}
function updWalkers(dt){for(let i=WL.length-1;i>=0;i--){const w=WL[i],g=w.g,dxp=px-w.x,dzp=pz-w.z,d=Math.hypot(dxp,dzp),ph0=w.t;w.t+=dt;
 if(w.kind=='rab'){
  if(!w.fl&&d<4.5){w.fl=1;w.sp=6;const l=d||1;w.dx=-dxp/l;w.dz=-dzp/l;w.pause=0}
  if(w.pause>0){w.pause-=dt;g.position.y=H(w.x,w.z);w.B.rotation.x*=.9;w.head.rotation.x=Math.sin(w.t*5)*.06;w.head.earL.rotation.x=-.15+Math.max(0,Math.sin(w.t*3))**8*.4;w.L.forEach(l=>l.rotation.x*=.85)}
  else{w.x+=w.dx*w.sp*dt;w.z+=w.dz*w.sp*dt;w.len-=w.sp*dt;const ph=w.t*(w.fl?11:8),s=Math.sin(ph),ps=Math.sin(ph0*(w.fl?11:8));g.position.y=H(w.x,w.z)+Math.max(0,s)*(w.fl?.26:.18);w.B.rotation.x=-Math.cos(ph)*.28;w.L.forEach((l,k)=>l.rotation.x=(k<2?-1:1)*s*.9);
   if(ps>0&&s<=0)burstAt(w.x,w.z,3000,1,.06,.07);if(!w.fl&&rnd()<dt*.5)w.pause=R(.5,1.4);U.d.value.set(w.x,w.z,1.2,.85)}
  g.rotation.y=angLerp(g.rotation.y,Math.atan2(w.dx,w.dz),dt*8)}
 else if(w.kind=='doe'){
  if(!w.fl&&d<9){w.fl=1;w.sp=7.5;const l=d||1;w.dx=-dxp/l;w.dz=-dzp/l;w.pause=0}
  if(w.fl){w.x+=w.dx*w.sp*dt;w.z+=w.dz*w.sp*dt;w.len-=w.sp*dt;g.position.set(w.x,H(w.x,w.z),w.z);g.rotation.y=angLerp(g.rotation.y,Math.atan2(w.dx,w.dz),dt*6);
   const ph=w.t*13;w.L.forEach((l,k)=>l.rotation.x=Math.sin(ph+(k>1?1.3:0)+(k%2)*.35)*.85);w.B.position.y=Math.abs(Math.sin(ph))*.09;w.B.rotation.x=Math.sin(ph+.6)*.05;w.neck.rotation.x+=(.1-w.neck.rotation.x)*Math.min(1,dt*4);w.head.rotation.x+=(.2-w.head.rotation.x)*Math.min(1,dt*4);w.tail.rotation.x=-.7}
  else if(w.pause>0){w.pause-=dt;const al=d<18?1:0;w.neck.rotation.x+=((al?-.1:1.5+.3*Math.sin(w.t*.8))-w.neck.rotation.x)*Math.min(1,dt*1.5);w.head.rotation.x+=((al?0:.5)-w.head.rotation.x)*Math.min(1,dt*1.5);
   if(al)g.rotation.y=angLerp(g.rotation.y,Math.atan2(dxp,dzp),dt*1.2);w.L.forEach(l=>l.rotation.x*=.88);w.B.position.y*=.9;w.tail.rotation.x=-.1+Math.sin(w.t*3)*.08;w.head.earL.rotation.x=-.25-Math.max(0,Math.sin(w.t*2.3))**10*.45}
  else{w.x+=w.dx*w.sp*dt;w.z+=w.dz*w.sp*dt;w.len-=w.sp*dt;g.position.set(w.x,H(w.x,w.z),w.z);g.rotation.y=angLerp(g.rotation.y,Math.atan2(w.dx,w.dz),dt*2);
   const ph=w.t*4.4;w.L.forEach((l,k)=>l.rotation.x=Math.sin(ph+((k==0||k==3)?0:Math.PI))*.36);w.B.position.y=Math.abs(Math.sin(ph))*.02;w.neck.rotation.x+=(.3+Math.sin(ph)*.08-w.neck.rotation.x)*Math.min(1,dt*3);w.head.rotation.x+=(.3-w.head.rotation.x)*Math.min(1,dt*3);w.tail.rotation.x=-.1;
   if(rnd()<dt*.12)w.pause=R(3,7)}}
 else{ /* raposa que cruza */
  if(w.fl==0&&d<5){w.fl=1;w.sp=7.2}
  if(w.paused&&w.pause>0){w.pause-=dt;w.L.forEach(l=>l.rotation.x*=.8);w.B.position.y*=.8;const a=Math.atan2(dxp,dzp)-g.rotation.y,d2=Math.atan2(Math.sin(a),Math.cos(a));w.head.rotation.y+=(clamp(d2,-1.1,1.1)-w.head.rotation.y)*Math.min(1,dt*6);w.tail.rotation.y=Math.sin(w.t*3)*.3;if(w.pause<=0)w.paused=false}
  else{w.x+=w.dx*w.sp*dt;w.z+=w.dz*w.sp*dt;w.len-=w.sp*dt;g.position.set(w.x,H(w.x,w.z),w.z);g.rotation.y=angLerp(g.rotation.y,Math.atan2(w.dx,w.dz),dt*5);const ph=w.t*16;w.L.forEach((l,k)=>l.rotation.x=Math.sin(ph+((k==0||k==3)?0:Math.PI))*.75);w.B.position.y=Math.abs(Math.sin(ph))*.025;w.tail.rotation.y=Math.sin(ph*.5)*.2;w.head.rotation.y*=.9;
   if(!w.ps&&!w.fl&&w.t>1.5&&d<24&&rnd()<dt*.3){w.ps=1;w.paused=true;w.pause=1.5}}}
 if(w.len<=0||d>75){w.act=false;g.visible=false;WL.splice(i,1)}}}
/* galho seco que cai de uma árvore */
const STK=new T.Group(),SKS={a:0,x:0,y:0,z:0,vy:0,t:0,rest:0};
{const bm=M(0x5c4a3a,{map:barkT,roughness:1}),c=cyl(.03,.035,1.3,0,0,0,bm,STK,6);c.rotation.z=Math.PI/2;[.3,-.25].forEach(x=>{const t=cyl(.012,.018,.4,x,.08,0,bm,STK,5);t.rotation.z=.7});STK.visible=false;scene.add(STK)}
function branchFall(){let p=null;for(let k=0;k<50;k++){const q=broad[rnd()*broad.length|0],dx=q[0]-px,dz=q[1]-pz,d=Math.hypot(dx,dz);if(d<6||d>24)continue;if((-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/d<.25)continue;p=q;break}if(!p||SKS.a)return;
 SKS.a=1;SKS.x=p[0]+R(-1,1);SKS.z=p[1]+R(-1,1);SKS.y=p[2]+R(5,7);SKS.vy=0;SKS.t=-.4;STK.visible=true;STK.rotation.set(R(0,3),R(0,6),R(0,3));STK.position.set(SKS.x,SKS.y,SKS.z);burstAt(SKS.x,SKS.z,2600,5,.12,.4);creakAt(SKS.x,SKS.z)}
function updStick(dt){if(!SKS.a)return;if(SKS.a==1){SKS.t+=dt;if(SKS.t<0)return;SKS.vy=Math.max(-12,SKS.vy-9.8*dt);SKS.y+=SKS.vy*dt;STK.rotation.x+=dt*3;STK.rotation.z+=dt*2;const gy0=H(SKS.x,SKS.z)+.04;
  if(SKS.y<=gy0){SKS.y=gy0;SKS.a=2;SKS.rest=45;STK.rotation.set(0,R(0,6),0);burstAt(SKS.x,SKS.z,160,2,.3,.5,'lowpass');burstAt(SKS.x,SKS.z,2200,2,.1,.15);leafBurst(SKS.x,SKS.y+.4,SKS.z,6);for(let i=0;i<4;i++)setTimeout(()=>dropAt(SKS.x+R(-.6,.6),SKS.y+R(1,2),SKS.z+R(-.6,.6)),i*120)}}
 else{SKS.rest-=dt;if(SKS.rest<0){SKS.a=0;STK.visible=false}}STK.position.set(SKS.x,SKS.y,SKS.z)}
function plopAt(x,z){const y=-.2;ripple(x,y,z,.3);setTimeout(()=>ripple(x,y,z,.5),180);setTimeout(()=>ripple(x,y,z,.75),380);burstAt(x,z,950,3,.2,.14);setTimeout(()=>burstAt(x,z,1800,2,.06,.07),90)}

/* escolha dos acontecimentos conforme o lugar onde o jogador está */
let nextEco=6;
function ecoEvent(){const out=!inside(),nearS=Math.abs(pz-28)<18&&pz>6,forest=pz>8&&out,pool=[];
 if(forest){pool.push('canopy','canopy','sky','sky','bush','bush','rabbit','rabbit','doe','fox','branch','shake','shake','leaves','leaves','creak','creak','drip','drip','call','call','call','squall','crow','fogwave','twitch','twitch','rumble');if(nearS)pool.push('frog','frog','frog','plop','plop','plop','plop');if(pz>40)pool.push('tap','owl')}
 else if(out)pool.push('leaves','call','drip','creak','sky','shake','rumble','twitch');else pool.push('creak','drip','call','rumble');
 const e=pool[rnd()*pool.length|0],fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),spot=(a,b,s)=>{const d=R(a,b),q=R(-s,s);return[px+fx*d+rx*q,pz+fz*d+rz*q]};
 if(e=='canopy')canopyBirds();else if(e=='sky')skyFlock();else if(e=='bush'){if(rnd()<.5)crossSpawn('rab',6,14,6,12,R(10,18),2.3)||startCritter();else startCritter()}
 else if(e=='rabbit'){if(!crossSpawn('rab',6,14,6,12,R(10,18),2.3))startCritter()}
 else if(e=='doe'){if(!crossSpawn('doe',16,30,14,24,52,1.15))canopyBirds()}
 else if(e=='fox'){if(!crossSpawn('fox2',14,26,14,22,50,4.6))startCritter()}
 else if(e=='branch')branchFall();
 else if(e=='shake'){let p=null;for(let k=0;k<30;k++){const q=broad[rnd()*broad.length|0],d=Math.hypot(q[0]-px,q[1]-pz);if(d>5&&d<24){p=q;break}}if(p){treeShake(p[0],p[2]+R(4,6),p[1]);gust=Math.max(gust,.5)}}
 else if(e=='leaves'){gust=Math.max(gust,R(.6,1));leafSwirl(px,pz,16);if(AC)burst(110,5,.8,.15)}
 else if(e=='creak'){let p=null;for(let k=0;k<30;k++){const q=broad[rnd()*broad.length|0],d=Math.hypot(q[0]-px,q[1]-pz);if(d>5&&d<28){p=q;break}}const s=p?[p[0],p[1]]:spot(6,20,10);creakAt(s[0],s[1]);gust=Math.max(gust,.35)}
 else if(e=='drip'){const s=spot(1.5,6,3);for(let i=0;i<5;i++)setTimeout(()=>dropAt(s[0]+R(-.5,.5),H(s[0],s[1])+R(3,5),s[1]+R(-.5,.5)),i*R(300,800))}
 else if(e=='call'){const s=spot(10,40,30),k=['chirp','trill','whistle'][rnd()*3|0];vox(k,s[0],s[1],.9);if(rnd()<.6)setTimeout(()=>vox(['chirp','trill'][rnd()*2|0],s[0]+R(-6,6),s[1]+R(-6,6),.7),R(1100,2600))}
 else if(e=='crow'){const s=spot(35,60,40);vox('caw',s[0],s[1],1);if(rnd()<.5)setTimeout(()=>vox('caw',s[0]+R(-8,8),s[1]+R(-8,8),.8),R(900,1800))}
 else if(e=='frog'){const x=px+R(-10,10),z=28+R(-3,3)*(rnd()<.5?-1:1)*1.3;for(let i=0;i<3;i++)setTimeout(()=>vox('frog',x+R(-2,2),z,.9),i*R(500,1100))}
 else if(e=='plop'){plopAt(px+R(-12,12),28+R(-1.7,1.7))}
 else if(e=='tap'){const s=spot(18,35,25);vox('tap',s[0],s[1],1)}
 else if(e=='owl'){const s=spot(25,50,35);vox('hoot',s[0],s[1],1)}
 else if(e=='fogwave'){fogPulse+=R(.007,.013)}
 else if(e=='twitch'){startCritter(R(1.2,2.4))}
 else if(e=='rumble'){if(AC)burst(58,1,R(2,3.5),.22,'lowpass')}
 else if(e=='squall'){squall=R(.45,.8);gust=Math.max(gust,.7)}
 if(rnd()<.3)setTimeout(()=>{if(started&&!inside())nextEco=Math.min(nextEco,tt+1.2)},50)}
function ecoAmbient(dt){if(inside())return;if(rnd()<dt*.45){const x=px+R(-9,9),z=pz+R(-9,9);if(pz>8)leafBurst(x,H(x,z)+R(4,8),z,1)}dripAmbient(dt)}

/* =================== ESTADO, ENTRADA, EVENTOS =================== */
let px=-2.3,pz=-1.6,yaw=.48,pitch=-.1,tyaw=yaw,tpitch=pitch,vx=0,vz=0,bob=0,lastStep=0,camY=1.62,started=false,rev=0,revOn=false,flash=0,nextL=26,nextEv=20,gy=.02,outF=0,capT;
const inside=()=>Math.abs(px)<7&&Math.abs(pz)<6;
function say(s,ms){const e=$('cap');e.textContent=s;e.classList.add('on');clearTimeout(capT);capT=setTimeout(()=>e.classList.remove('on'),ms||5200)}
function reveal(){if(revOn)return;revOn=true;const f=$('flash');f.style.transition='none';f.style.opacity=.95;setTimeout(()=>{f.style.transition='opacity 4s ease';f.style.opacity=0},60);swell();say('A luz entra antes de você. Lá fora o sol aparece por uma fresta e a chuva continua, cada gota acesa.',7500)}
function groundY(x,z){if(Math.abs(x)<7.1&&Math.abs(z)<6.1)return .02;if(Math.abs(x)<1.5&&z>6&&z<7.5)return .1;if(Math.abs(z-28)<3.4&&Math.abs(x-BX)<.9)return .07;return H(x,z)}
function collide(){const r=.3;for(const c of cols){if(c.on===false)continue;const nx=clamp(px,c.a,c.b),nz2=clamp(pz,c.c,c.d),dx=px-nx,dz=pz-nz2,d=Math.hypot(dx,dz);
 if(d<r){if(d>1e-4){px=nx+dx/d*r;pz=nz2+dz/d*r}else{const l=px-c.a,rr=c.b-px,u=pz-c.c,dn=c.d-pz,m=Math.min(l,rr,u,dn);if(m==l)px=c.a-r;else if(m==rr)px=c.b+r;else if(m==u)pz=c.c-r;else pz=c.d+r}}}
 for(const t of circ){const dx=px-t.x,dz=pz-t.z,d=Math.hypot(dx,dz),m=r+t.r;if(d<m&&d>1e-4){px=t.x+dx/d*m;pz=t.z+dz/d*m}}
 px=clamp(px,-52,52);pz=clamp(pz,-30,86)}
/* analógico virtual, arrastar para olhar e botão de interação */
const joy={x:0,y:0,id:null},keys={w:0,a:0,s:0,d:0},look={id:null,x:0,y:0},jb=$('joy'),kn=$('knob'),actB=$('act');
const jm=e=>{const r=jb.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,rr=r.width/2-14;let dx=e.clientX-cx,dy=e.clientY-cy;const l=Math.hypot(dx,dy);if(l>rr){dx*=rr/l;dy*=rr/l}joy.x=dx/rr;joy.y=-dy/rr;kn.style.transform=`translate(${dx}px,${dy}px)`};
jb.addEventListener('pointerdown',e=>{joy.id=e.pointerId;jb.setPointerCapture(e.pointerId);jm(e);e.preventDefault()});
jb.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)jm(e)});
const jend=e=>{if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;kn.style.transform=''}};jb.addEventListener('pointerup',jend);jb.addEventListener('pointercancel',jend);
cv.addEventListener('pointerdown',e=>{look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(e.pointerId===look.id&&started){tyaw-=(e.clientX-look.x)*.0045;tpitch=clamp(tpitch-(e.clientY-look.y)*.0045,-1.1,1.1);look.x=e.clientX;look.y=e.clientY}});
const lend=e=>{if(e.pointerId===look.id)look.id=null};cv.addEventListener('pointerup',lend);cv.addEventListener('pointercancel',lend);
let cur=null;const doAct=()=>{if(started&&cur&&!MS.block())cur.act()};actB.addEventListener('pointerdown',e=>{e.preventDefault();doAct()});
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k=='w'||k=='arrowup')keys.w=1;if(k=='s'||k=='arrowdown')keys.s=1;if(k=='a'||k=='arrowleft')keys.a=1;if(k=='d'||k=='arrowright')keys.d=1;if(k=='e'||k=='enter'||k==' ')doAct()});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k=='w'||k=='arrowup')keys.w=0;if(k=='s'||k=='arrowdown')keys.s=0;if(k=='a'||k=='arrowleft')keys.a=0;if(k=='d'||k=='arrowright')keys.d=0});
let warm=true;
{const P0=[px,pz,yaw,pitch],poses=[[-2.3,-1.6,.48],[-4,3.5,-1.2],[0,6.5,Math.PI],[0,12,Math.PI],[3,40,Math.PI],[1,70,Math.PI],[-14,24.5,.5],[-21,66,Math.PI/2],[-8,62,Math.PI]];
 OPT.warmup(ren,scene,cam,poses,p=>{cam.position.set(p[0],1.62,p[1]);cam.rotation.set(0,p[2],0);OPT.update(cam,true);LCS.warmAt(cam);MS.warmAt(cam)},()=>{
  px=P0[0];pz=P0[1];yaw=P0[2];pitch=P0[3];cam.position.set(px,1.62,pz);cam.rotation.set(pitch,yaw,0);OPT.update(cam,true);LCS.warmEnd();MS.warmEnd();OPT.modoLuz('casa');warm=false;$('go').disabled=false;$('go').textContent='Começar'})}
$('go').onclick=()=>{startAudio();$('start').style.display='none';jb.style.display='block';actB.style.display='flex';started=true;$('fade').style.opacity=0;setTimeout(()=>say('Sábado, 6h40. Ninguém te acordou, pela primeira vez em semanas.',6000),2500)};
setTimeout(()=>$('fade').style.opacity=.55,100);
/* seletor de qualidade na tela inicial: Auto detecta aparelho; a escolha fica salva e recarrega o jogo */
{const row=document.createElement('div');row.id='qsel';let cur='auto';try{cur=localStorage.getItem('mdc_q')||'auto'}catch(e){}if(new URLSearchParams(location.search).get('q')!==null)cur=new URLSearchParams(location.search).get('q');
 [['auto','Auto'],['0','Baixa'],['1','Média'],['2','Alta']].forEach(([v,t])=>{const b=document.createElement('button');b.textContent=t;b.className=String(v)===String(cur)?'on':'';b.onclick=()=>{try{localStorage.setItem('mdc_q',v)}catch(e){}const u=new URL(location.href);u.searchParams.delete('q');location.href=u.toString()};row.appendChild(b)});
 $('start').insertBefore(row,$('go'));const lab=document.createElement('div');lab.id='qlab';lab.textContent='Qualidade gráfica';$('start').insertBefore(lab,row)}

/* =================== LOOP PRINCIPAL =================== */
cam.position.set(px,1.62,pz);cam.rotation.set(pitch,yaw,0);
let last=performance.now(),tt=0;const ground=new T.Vector3(),cF=new T.Color(),cW=new T.Color(0xffe2b0),cC=new T.Color(0xb6c9d3);
/* resolução dinâmica: reduz a escala quando o quadro demora, recupera quando sobra folga */
let fpsAcc=0,fpsN=0;function adapt(dt){if(!started)return;fpsAcc+=dt;fpsN++;if(fpsAcc>2.5){const avg=fpsAcc/fpsN;fpsAcc=0;fpsN=0;
 if(avg>.034&&curPR>.6){curPR=Math.max(.6,curPR*.85);ren.setPixelRatio(curPR);resize();if(curPR<=.7&&sun.castShadow&&QL<2)sun.castShadow=false}
 else if(avg<.019&&curPR<PRMAX){curPR=Math.min(PRMAX,curPR*1.12);ren.setPixelRatio(curPR);resize()}}}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;tt+=dt;U.t.value+=dt*(1+gust*2.5);
 if(started){
  const bk=MS.block()?0:1,ix=bk*clamp(joy.x+keys.d-keys.a,-1,1),iy=bk*clamp(joy.y+keys.w-keys.s,-1,1),mag=Math.min(1,Math.hypot(ix,iy));
  yaw+=(tyaw-yaw)*Math.min(1,dt*12);pitch+=(tpitch-pitch)*Math.min(1,dt*12);
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=inside()?1.8:2.2;
  vx+=((-sy*iy+cy*ix)*mag*sp-vx)*Math.min(1,dt*8);vz+=((-cy*iy-sy*ix)*mag*sp-vz)*Math.min(1,dt*8);
  px+=vx*dt;pz+=vz*dt;collide();
  const spd=Math.hypot(vx,vz);bob+=spd*dt*2.4;if(Math.floor(bob/Math.PI)!=lastStep&&spd>.5){lastStep=Math.floor(bob/Math.PI);foot()}
  gy+=(groundY(px,pz)-gy)*Math.min(1,dt*7);
  camY=gy+1.62+Math.sin(bob*2)*.035*Math.min(1,spd/2);
  cam.position.set(px+Math.cos(bob)*.012*Math.min(1,spd),camY,pz);cam.rotation.set(pitch+Math.sin(bob*2)*.004*spd,yaw,Math.sin(bob)*.004*spd);
  LCS.camera(dt);MS.camera(dt);
  /* interação contextual: o mais próximo, com preferência para o que está à frente */
  let best=null,bs=1e9;for(const it of inter){const dx=it.x-px,dz=it.z-pz,d=Math.hypot(dx,dz);if(d>it.r)continue;const fd=(-sy*dx-cy*dz)/(d||1),s=d-fd*.8+(it.low?3:0);if(s<bs){bs=s;best=it}}
  if(best!==cur){cur=best;actB.classList.toggle('on',!!cur);if(cur)actB.textContent=cur.label()}else if(cur&&actB.textContent!==cur.label())actB.textContent=cur.label();
  /* eventos naturais */
  if(!deerSeen&&pz>34&&Math.hypot(px+11,pz-46)<24){deerSeen=true;say('Um cervo para de mastigar e te encara. A chuva escorre pela galhada, mas ele não pisca.',5000)}
  if(!foxDone&&pz>36){foxDone=true;fox.g.visible=true;foxS=1;say('Uma raposa cruza o caminho com pressa, a cauda molhada arrastando nas samambaias.',4500);const x=pathX(42)+16;fox.g.position.set(x,H(x,42),42);fox.g.rotation.y=-Math.PI/2}
 }
 /* animações da cena */
 for(const a of anims)a(tt);
 for(const d of doors){d.a+=(d.tgt-d.a)*Math.min(1,dt*2.6);d.pv.rotation.y=d.a}
 water.material.map.offset.x=-tt*.05;
/* cervo: pasta, observa, se alerta e foge em galope; raposa: trota, para no caminho e olha */
 {const dd=deer.g,dxp=px-dd.position.x,dzp=pz-dd.position.z,dist=Math.hypot(dxp,dzp),ang=(a,b,k)=>{let d=Math.atan2(Math.sin(b-a),Math.cos(b-a));return a+d*Math.min(1,k)};
  if(deerS==0&&started&&dist<11)deerS=1;
  if(deerS==0){const alert=sm(26,13,dist);deerLook+=(alert-deerLook)*Math.min(1,dt*2);
   const graze=1.35+.5*Math.max(0,Math.sin(tt*.35)),tg=graze*(1-deerLook)+(-.1)*deerLook;
   deer.neck.rotation.x+=(tg-deer.neck.rotation.x)*Math.min(1,dt*1.5);deer.head.rotation.x+=((.5*(1-deerLook))-deer.head.rotation.x)*Math.min(1,dt*1.5);
   dd.rotation.y=ang(dd.rotation.y,Math.atan2(dxp,dzp),dt*deerLook*1.2);deer.head.rotation.y=Math.sin(tt*.5)*.15*(1-deerLook);
   deer.tail.rotation.x=-.1+Math.sin(tt*3.1)*.07+Math.max(0,Math.sin(tt*.9))**12*.5;
   const fl=Math.max(0,Math.sin(tt*2.3))**10*.45;deer.head.earL.rotation.x=-.25-fl;deer.head.earR.rotation.x=-.25-Math.max(0,Math.sin(tt*1.7+2))**10*.45;
   deer.B.scale.y=1+Math.sin(tt*1.4)*.008;deer.B.position.y*=.9;deer.B.rotation.x*=.9;deer.L.forEach(l2=>l2.rotation.x*=.9)}
  else if(deerS==1&&dd.visible){const l=dist||1,ax=-dxp/l,az=-dzp/l;dd.position.x+=ax*7.5*dt;dd.position.z+=az*7.5*dt;dd.position.y=H(dd.position.x,dd.position.z);dd.rotation.y=ang(dd.rotation.y,Math.atan2(ax,az),dt*6);
   const ph=tt*13;deer.L.forEach((l2,i)=>l2.rotation.x=Math.sin(ph+(i>1?1.3:0)+(i%2)*.35)*.85);deer.B.position.y=Math.abs(Math.sin(ph))*.09;deer.B.rotation.x=Math.sin(ph+.6)*.05;
   deer.neck.rotation.x+=(.1-deer.neck.rotation.x)*Math.min(1,dt*4);deer.head.rotation.x+=(.2-deer.head.rotation.x)*Math.min(1,dt*4);deer.head.rotation.y*=.9;deer.tail.rotation.x=-.7;
   if(l>45)dd.visible=false}}
 if(foxS==1||foxS==3){const f=fox.g;
  if(foxS==1){f.position.x-=5.5*dt;f.position.y=H(f.position.x,42);const ph=tt*16;fox.L.forEach((l2,i)=>l2.rotation.x=Math.sin(ph+((i==0||i==3)?0:Math.PI))*.75);fox.B.position.y=Math.abs(Math.sin(ph))*.025;fox.tail.rotation.y=Math.sin(ph*.5)*.2;fox.head.rotation.y*=.9;
   if(!foxPaused&&Math.abs(f.position.x-pathX(42))<2.2){foxS=3;foxP=1.7;foxPaused=true}
   if(f.position.x<pathX(42)-18){foxS=2;f.visible=false}}
  else{foxP-=dt;fox.L.forEach(l2=>l2.rotation.x*=.8);fox.B.position.y*=.8;const a=Math.atan2(px-f.position.x,pz-f.position.z)-f.rotation.y,d2=Math.atan2(Math.sin(a),Math.cos(a));fox.head.rotation.y+=(clamp(d2,-1.1,1.1)-fox.head.rotation.y)*Math.min(1,dt*6);fox.tail.rotation.y=Math.sin(tt*3)*.3;fox.head.earL.rotation.x=-.15+Math.sin(tt*5)*.12;if(foxP<=0)foxS=1}}
 ffBoost*=Math.exp(-dt*.15);const fa=(FF);for(let i=0;i<FF;i++){const b=ffb[i];ffp[i*3]=b[0]+Math.sin(tt*.5+b[3])*.9;ffp[i*3+1]=b[1]+Math.sin(tt*.7+b[3]*2)*.4;ffp[i*3+2]=b[2]+Math.cos(tt*.4+b[3])*.9}ffg.attributes.position.needsUpdate=true;ffm.opacity=.45+.25*Math.sin(tt*1.7)+.5*ffBoost;ffm.size=.5+ffBoost*.5;
 /* revelação: sol atravessando a chuva */
 if(revOn)rev=Math.min(1,rev+dt*.28);
 cF.lerpColors(cC,cW,rev);sun.color.copy(cF);sun.intensity=.36+1.3*rev;scene.fog.density=(.0165-.0035*rev)*(1+.18*Math.sin(tt*.07)+.1*Math.sin(tt*.19+2))+fogPulse;fogPulse*=Math.exp(-dt*.15);scene.fog.color.lerpColors(cFd,cFr,rev);hemi.intensity=(.30+.20*outF)+flash*2+.25*rev;porchL.intensity=.9+2.1*rev*(front.open?1:0);
 rays.forEach((r,i)=>r.material.opacity=rev*(.07+.035*Math.sin(tt*.6+i)));rainbow.material.opacity=rev*.28;window.treeSpot.intensity=rev*1.6;
 /* acontecimentos aleatórios: pequenos sinais de que o lugar está vivo */
 gust*=Math.exp(-dt*.6);if(started&&tt>(window._ng||(window._ng=20))){window._ng=tt+R(7,18);gust=Math.max(gust,R(.35,1));if(!inside()&&rnd()<.6)burst(110,5,.6,.18);}U.g.value=.22+.18*Math.sin(tt*.17)+gust*1.1;if(started&&tt>nextEv){nextEv=tt+R(16,34);const pool=inside()?['creak','flicker','coo','thump']:['gust','owl','splash','crack'],e=pool[rnd()*pool.length|0];
  if(e=='creak')burst(120,5,.5,.25);if(e=='thump')burst(70,2,.3,.4,'lowpass');if(e=='coo'&&px<0&&pz<0)coo();
  if(e=='flicker'){const L=pz<0?(px<0?bedL:kitL):livL,v=L.intensity;L.intensity=0;setTimeout(()=>L.intensity=v*.5,90);setTimeout(()=>L.intensity=0,160);setTimeout(()=>L.intensity=v,300)}
  if(e=='gust')gust=1;if(e=='owl')hoot();if(e=='splash')burst(1800,1,.4,.12);if(e=='crack')burst(2500,4,.08,.3)}
 /* relâmpago e trovão */
 if(tt>nextL){flash=1;nextL=tt+R(28,55);setTimeout(()=>{flash=.7;setTimeout(()=>flash=1,90)},120);setTimeout(thunder,1500)}
 flash*=Math.exp(-dt*5);skyM.color.setScalar(1+flash*1.4+rev*.6);
 /* som: dentro/fora, perto do riacho */
 const tgtOut=inside()?(front.open?.45:0):1;outF+=(tgtOut-outF)*Math.min(1,dt*2);
 if(AC){const n=AC.currentTime,sd=Math.abs(pz-28),nearS=clamp(1-Math.max(0,sd-2)/18,0,1)*(pz>6?1:0);
  rainS.g.gain.setTargetAtTime((.2+.3*outF)*clamp(rainK,.5,1.4),n,.3);rainS.fl.frequency.setTargetAtTime(650+2600*outF,n,.3);
  strS.g.gain.setTargetAtTime(.12*nearS*nearS*outF,n,.3);windS.g.gain.setTargetAtTime(.04+.1*outF+.25*gust*outF,n,.4);
  if(started&&outF>.5&&rnd()<dt*.12)vox('chirp',px+R(-20,20),pz+R(-20,20),.7)}
 /* ambiente segue o jogador */
 sky.position.copy(cam.position);sun.position.set(px-18,gy+28,pz+30);sun.target.position.set(px,gy,pz);
 rainK=.88+.2*Math.sin(tt*.043)+.1*Math.sin(tt*.131+1)+gust*.3+squall;squall*=Math.exp(-dt*.1);rainM.material.opacity=.32*clamp(rainK,.45,1.35);
 dropT.offset.y+=dt*.012;U.p.value.set(px,pz,1.15,.5*clamp(Math.hypot(vx,vz)/2.2,0,1));
 if(started){updFlocks(dt);updLeaves(dt);updDrops(dt);updRipples(dt);rainRipples(dt);updCritter(dt);updWalkers(dt);updStick(dt);ecoAmbient(dt);updMidges();if(tt>nextEco){nextEco=tt+R(2.5,6.5);ecoEvent()}}
 adapt(dt);
 if(!warm)OPT.modoLuz(OPT.LM.modo=='casa'?(pz>19?'bosque':'casa'):(pz<14?'casa':'bosque'));
 OPT.update(cam);
 MX.atualizar(dt,tt);
 LCS.update(dt,tt);CS.update(dt,tt);MS.update(dt,tt);
 rain(dt,gy);
 ren.render(scene,cam)}
requestAnimationFrame(frame);
