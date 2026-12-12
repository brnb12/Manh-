/* =========================================================
   LOCAIS.JS — lugares para explorar, fada, borboletas e câmera cinematográfica
   Chamado pelo game.js:  LCS.init() (após MERGE2), LCS.update(dt,tt), LCS.camera(dt), LCS.warmAt(cam)/warmEnd()
   Nada aqui usa luzes reais; brilho é emissivo/aditivo. Geometrias estáticas são fundidas por material.
   ========================================================= */
const LCS=(function(){
const T=THREE;
const SM=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});
const V3=(x,y,z)=>new T.Vector3(x,y,z),MT=new T.Matrix4(),EU=new T.Euler(),QU=new T.Quaternion();
let fada=null,zoomT=0,zoomK=0,zoomHold=0;
const sit={on:false,k:0,x:0,y:0,z:0,yaw:0};
const spots=[];                    // poleiros da fada
const falls={};                    // cachoeira
let snd=null,waterT=null,butt=null,flames=[];

/* ---------- utilidades ---------- */
function vc(g,hex,jit){const c=new T.Color(hex).convertSRGBToLinear(),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){const j=jit?1+(rnd()-.5)*jit:1;a[i*3]=c.r*j;a[i*3+1]=c.g*j;a[i*3+2]=c.b*j}g.setAttribute('color',new T.BufferAttribute(a,3));return g}
function put3(g,x,y,z,rx,ry,rz,sx,sy,sz){EU.set(rx||0,ry||0,rz||0);QU.setFromEuler(EU);MT.compose(V3(x,y,z),QU,V3(sx==null?1:sx,sy==null?(sx==null?1:sx):sy,sz==null?(sx==null?1:sx):sz));return g.clone().applyMatrix4(MT)}
function bx(w,h,d,hex,x,y,z,ry,jit){return put3(vc(new T.BoxGeometry(w,h,d),hex,jit||.12),x,y,z,0,ry||0,0)}
function ensureIdx(g){return g.index?g.toNonIndexed():g}
function addStatic(list,mat,castS){if(!list.length)return null;const m=new T.Mesh(MD.mergeG(list.map(ensureIdx)),mat||SM);m.castShadow=!!castS;m.receiveShadow=true;scene.add(m);return m}
/* malha plana que acompanha o terreno */
function disc(cx,cz,r,rings,seg,dy){const P=[],UV=[],I=[];P.push(cx,H(cx,cz)+dy,cz);UV.push(.5,.5);
 for(let i=1;i<=rings;i++)for(let j=0;j<seg;j++){const a=j/seg*6.283,d=r*i/rings,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;P.push(x,H(x,z)+dy,z);UV.push(.5+Math.cos(a)*.5*i/rings,.5+Math.sin(a)*.5*i/rings)}
 for(let j=0;j<seg;j++){I.push(0,1+j,1+(j+1)%seg)}
 for(let i=1;i<rings;i++)for(let j=0;j<seg;j++){const a=1+(i-1)*seg+j,b=1+(i-1)*seg+(j+1)%seg,c=a+seg,d=b+seg;I.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setIndex(I);g.computeVertexNormals();return g}
function strip(pts,w,dy,uvk){const P=[],UV=[],I=[];let len=0;for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],tx=b[0]-a[0],tz=b[1]-a[1],l=Math.hypot(tx,tz)||1,nx=-tz/l,nz=tx/l;
  if(i)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
  const ww=typeof w=='function'?w(i/(pts.length-1)):w;for(const s of[-1,1]){const x=pts[i][0]+nx*ww*s,z=pts[i][1]+nz*ww*s;P.push(x,H(x,z)+dy,z);UV.push(s>0?1:0,len*(uvk||.25))}}
 for(let i=0;i<pts.length-1;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setIndex(I);g.computeVertexNormals();return g}
const rad=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,4,32,32,31);r.addColorStop(0,'#fff');r.addColorStop(.6,'#bbb');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
function interagir(x,z,r,label,fn,zoom){inter.push({x,z,r,label:typeof label=='function'?label:()=>label,act:()=>{if(zoom){zoomT=zoom;zoomHold=3.2}fn()}})}
function mush(n,cx,cz,rr,glow){const g=MX.mushGeo(),m=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,emissive:glow?0x7fdcb0:0x000000,emissiveIntensity:glow?.9:0}),im=new T.InstancedMesh(g,m,n),hp=[];
 for(let i=0;i<n;i++){const a=i/n*6.283+R(-.12,.12),d=rr*R(.92,1.08),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,s=R(.9,1.6);put(im,i,x,H(x,z)-.01,z,s,s*R(.9,1.3),s,rnd()*6);cc.setHSL(glow?R(.38,.46):R(.05,.1),glow?.4:.35,glow?R(.62,.8):R(.65,.9));im.setColorAt(i,cc);hp.push(x,H(x,z)+.22*s,z)}
 scene.add(im);if(glow){const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(hp,3));const p=new T.Points(pg,new T.PointsMaterial({map:glowT,size:.6,color:0xa8ffd8,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.4}));p.frustumCulled=false;scene.add(p)}return im}

/* =========================================================
   LOCAIS
   ========================================================= */
function clareira(){
 const C={x:-26,z:64};
 /* trilha de terra batida até a clareira */
 const tr=MX.trilha,pts=[];for(let i=0;i<=24;i++)pts.push(tr(i/24));
 const dirt=new T.Mesh(strip(pts,t=>.55+.25*Math.sin(t*9)*.3+.15,.045,.3),new T.MeshStandardMaterial({map:pathT,color:0xa89478,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,}));dirt.receiveShadow=true;scene.add(dirt);
 /* chão de musgo claro com borda suave */
 const gt=MX.TX.ground.clone();gt.repeat.set(5,5);gt.needsUpdate=true;
 const gm=new T.Mesh(disc(C.x,C.z,7.2,6,28,.05),new T.MeshStandardMaterial({map:gt,color:0xc4d49a,alphaMap:rad,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));gm.receiveShadow=true;scene.add(gm);
 /* círculo de cogumelos com brilho suave e flores */
 mush(15,C.x,C.z,2.1,true);mush(9,C.x+.3,C.z-.2,3.4,false);
 MX.cluster(C.x,C.z,6.4,[150,230,330][QL],{avoid:(x,z)=>Math.hypot(x-C.x,z-C.z)<1.7});
 /* toco central, tronco caído e pedras */
 const L=[];const st=put3(vc(new T.CylinderGeometry(.5,.62,.42,10),0x6b5a46,.2),C.x+.2,H(C.x,C.z)+.2,C.z,0,0,0);L.push(st);
 const top=put3(vc(new T.CylinderGeometry(.46,.46,.04,10),0xb69b72,.15),C.x+.2,H(C.x,C.z)+.43,C.z);L.push(top);
 const lg=MD.tube([V3(C.x-4.2,H(C.x-4.2,C.z+2.6)+.34,C.z+2.6),V3(C.x-2.8,H(C.x-2.8,C.z+3)+.33,C.z+3),V3(C.x-1.2,H(C.x-1.2,C.z+3.1)+.34,C.z+2.9)],[.34,.38,.3],{seg:10,rad:8});L.push(vc(lg,0x5f5040,.25));
 const lm=MD.tube([V3(C.x-4.2,H(C.x-4.2,C.z+2.6)+.58,C.z+2.6),V3(C.x-2.8,H(C.x-2.8,C.z+3)+.55,C.z+3)],[.2,.22],{seg:6,rad:5});L.push(vc(lm,0x3f6a34,.4));
 const rk=MX.rockGeo(52,true);for(let i=0;i<7;i++){const a=i*.9+1,d=R(4.6,5.6),x=C.x+Math.cos(a)*d,z=C.z+Math.sin(a)*d,s=R(.5,1.1);L.push(put3(rk,x,H(x,z)+s*.2,z,0,rnd()*6,0,s*1.2,s,s));circ.push({x,z,r:s*.95})}
 addStatic(L,SM,true);circ.push({x:C.x+.2,z:C.z,r:.62},{x:C.x-2.8,z:C.z+3,r:.8},{x:C.x-1.8,z:C.z+3,r:.7},{x:C.x-3.7,z:C.z+2.7,r:.7});
 MX.shaft(C.x+1,C.z-1,5.2,15,1.4);MX.shaft(C.x-2.5,C.z+1.5,3.4,13,1);
 interagir(C.x,C.z,5.2,'Observar a clareira',()=>say('As árvores se afastam aqui como quem guarda um segredo. O chão é macio, as flores seguem em volta dos cogumelos, e tudo cheira a terra limpa.',6800),.3);
 spots.push({x:C.x+.2,z:C.z,y:H(C.x,C.z)+.5,tag:'toco'},{x:C.x+2.2,z:C.z-1.5,y:H(C.x+2.2,C.z-1.5)+.55},{x:C.x-1.8,z:C.z-2.6,y:H(C.x-1.8,C.z-2.6)+.5},{x:C.x-2.8,z:C.z+3,y:H(C.x-2.8,C.z+3)+.85,tag:'tronco'});
 return C}

function cachoeira(){
 const W={x:-17,z:21};falls.W=W;const yB=H(W.x,W.z),yTop=yB+2.5,pz0=W.z+1.5;
 const L=[],rk=MX.rockGeo(21,true),rk2=MX.rockGeo(33,true);
 /* parede de rochas com musgo: duas pilhas laterais e uma laje por cima, deixando a calha no meio */
 [[-1.5,-.2,1.0,1.7,1.1],[-2.1,.7,.9,1.0,1.0],[1.55,-.1,1.1,1.5,1.2],[2.1,.7,.8,.9,.8],[0,-1.3,2.4,3.0,1.2],[-1.0,.9,.6,.5,.6],[1.0,.8,.6,.45,.6]].forEach((q,i)=>{const x=W.x+q[0],z=W.z+q[1]*.6-.2,s=q[2];L.push(put3(i%2?rk:rk2,x,yB+q[3]*.38,z,0,i*1.7,0,s*1.2,q[3]*.55,q[4]*.9))});
 L.push(put3(rk,W.x,yTop-.55,W.z-.35,0,.4,0,.9,.35,.7));
 /* bacia: pedras em volta da poça */
 for(let i=0;i<9;i++){const a=.35+i*.62+(i>4?.2:0),d=1.55,x=W.x+Math.cos(a)*d*1.1,z=pz0-.2+Math.sin(a)*d*.8;if(Math.sin(a)<.3&&Math.sin(a)>-.9)continue;const s=R(.22,.4);L.push(put3(rk,x,H(x,z)+s*.3,z,0,rnd()*6,0,s*1.3,s,s))}
 addStatic(L,SM,true);cols.push({a:W.x-3.1,b:W.x+3.1,c:W.z-2.4,d:W.z+.35});
 /* água: poça, canal até o riacho e véu da queda */
 const wt=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.fillStyle='rgba(255,255,255,.0)';g.fillRect(0,0,64,128);
  for(let i=0;i<11;i++){const x=rnd()*64,w=1+rnd()*2.4,y0=rnd()*128,l=30+rnd()*60;const gr=g.createLinearGradient(0,y0,0,y0+l);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.3,`rgba(235,248,255,${.3+rnd()*.5})`);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,y0,w,l);g.fillRect(x,y0-128,w,l);g.fillRect(x,y0+128,w,l)}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,1.6);return t})();waterT=wt;
 const wmat=new T.MeshStandardMaterial({color:0x7fb0b8,roughness:.12,metalness:.05,transparent:true,opacity:.82,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,depthWrite:false});
 const lv=Math.min(H(W.x,pz0),H(W.x,pz0+1.2))+.14;falls.lv=lv;
 const pool=new T.Mesh(disc(W.x,pz0,1.35,3,20,0),wmat);{const p=pool.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,Math.max(p.getY(i),lv));pool.geometry.computeVertexNormals()}
 scene.add(pool);
 const can=[];for(let i=0;i<=8;i++){const t=i/8;can.push([W.x+Math.sin(t*3)*.5,pz0+1.1+t*(25.6-pz0-1.1)])}
 const canal=new T.Mesh(strip(can,.42,.16,.4),wmat);scene.add(canal);
 const fm=new T.MeshBasicMaterial({map:wt,transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide,color:0xd4e8f0,blending:T.NormalBlending});
const back=new T.Mesh(new T.PlaneGeometry(1.5,yTop-falls.lv),new T.MeshStandardMaterial({color:0x1d2a1f,roughness:.6}));back.position.set(W.x,(yTop+falls.lv)/2,W.z+.5);scene.add(back);
 const sheet=new T.Mesh(new T.PlaneGeometry(1.1,yTop-falls.lv+.05,1,6),fm);sheet.position.set(W.x,(yTop+falls.lv)/2,W.z+.62);sheet.rotation.x=-.12;scene.add(sheet);falls.sheet=sheet;falls.tex=wt;
 const sheet2=new T.Mesh(new T.PlaneGeometry(.7,yTop-falls.lv,1,1),new T.MeshBasicMaterial({map:wt,transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide,color:0xffffff}));sheet2.position.set(W.x+.1,(yTop+falls.lv)/2,W.z+.7);sheet2.rotation.x=-.16;scene.add(sheet2);falls.sheet2=sheet2;
 /* respingos: pontos que sobem e caem */
 const NP=[24,40,64][QL],pg=new T.BufferGeometry(),pp=new Float32Array(NP*3),pv=[];for(let i=0;i<NP;i++){pv.push({x:R(-.5,.5),y:0,vx:R(-.4,.4),vy:R(-2,2),zz:R(.3,1.2)});}
 pg.setAttribute('position',new T.BufferAttribute(pp,3));const sp=new T.Points(pg,new T.PointsMaterial({map:glowT,size:.14,color:0xeaf8ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.75}));sp.frustumCulled=false;scene.add(sp);falls.sp=sp;falls.pv=pv;falls.pp=pp;
 /* névoa fina na base */
 const ms=new T.Sprite(new T.SpriteMaterial({map:MX.TX.mist,color:0xdfeeee,transparent:true,opacity:.34,depthWrite:false}));ms.scale.set(3.6,2.2,1);ms.position.set(W.x,falls.lv+.9,pz0+.1);scene.add(ms);falls.mist=ms;
 /* samambaias/flores ao redor */
 MX.cluster(W.x-3,W.z+2.8,2.4,40,{bells:.6,avoid:(x,z)=>Math.hypot(x-W.x,z-pz0)<1.9});MX.cluster(W.x+3,W.z+2.6,2.2,36,{bells:.2,avoid:(x,z)=>Math.hypot(x-W.x,z-pz0)<1.9});
 interagir(W.x,pz0+1.6,2.9,'Ouvir a cachoeira',()=>say('Uma queda de nada, mas a água fala sem parar. Dá para ficar um minuto aqui, só escutando.',5600),.28);
 spots.push({x:W.x-1.9,z:W.z+1.8,y:H(W.x-1.9,W.z+1.8)+.55},{x:W.x+1.7,z:W.z+1.2,y:yB+1.05,tag:'pedra'})}

function banco(){
 const z0=37,B={x:pathX(z0)-3.3,z:z0},y0=H(B.x,B.z),L=[];const wood=0x8a6a48,dark=0x5c4630;
 /* banco de madeira de costas para a mata, voltado para a trilha */
 const g=[];g.push(bx(.5,.06,1.7,wood,0,.46,0),bx(.06,.5,1.7,wood,-.23,.74,0),bx(.4,.05,1.65,wood,-.02,.5,0,0,.1));
 g.push(bx(.07,.46,.07,dark,.15,.23,.72),bx(.07,.46,.07,dark,.15,.23,-.72),bx(.07,.8,.07,dark,-.24,.4,.72),bx(.07,.8,.07,dark,-.24,.4,-.72),bx(.06,.06,1.6,dark,.1,.2,0));
 const bg=MD.mergeG(g.map(ensureIdx)),bm=new T.Mesh(bg,SM);bm.position.set(B.x,y0,B.z);bm.rotation.y=Math.PI/2;bm.castShadow=true;bm.receiveShadow=true;scene.add(bm);
 /* lampião pendurado num poste torto e um vaso com flores */
 const post=MD.tube([V3(B.x-.9,y0-.05,B.z+1.2),V3(B.x-.95,y0+1.3,B.z+1.2),V3(B.x-.55,y0+2.1,B.z+1.25),V3(B.x-.15,y0+2.2,B.z+1.25)],[.06,.05,.04,.03],{seg:8,rad:5});vc(post,dark,.2);
 const lan=MD.mergeG([vc(new T.CylinderGeometry(.11,.09,.2,6),0x2e2a26),vc(new T.ConeGeometry(.13,.1,6),0x2e2a26).translate(0,.15,0)].map((g2,i)=>i?g2:g2));
 const pm=new T.Mesh(MD.mergeG([post].map(ensureIdx)),SM);scene.add(pm);
 const lm=new T.Mesh(lan,SM);lm.position.set(B.x-.15,y0+2.0,B.z+1.25);scene.add(lm);
 const glow=new T.Mesh(new T.SphereGeometry(.07,8,6),new T.MeshBasicMaterial({color:0xffd9a0}));glow.position.copy(lm.position);glow.position.y-=.02;scene.add(glow);
 const hl=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xffcf8a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.7}));hl.scale.set(1.1,1.1,1);hl.position.copy(glow.position);scene.add(hl);flames.push({s:hl,b:.7});
 MX.cluster(B.x,B.z-1.6,1.4,30,{bells:.5});MX.cluster(B.x-1,B.z+.4,1.2,24,{bells:.4,avoid:(x,z)=>Math.abs(x-B.x)<.6&&Math.abs(z-B.z)<1.0});
 cols.push({a:B.x-.38,b:B.x+.42,c:B.z-.9,d:B.z+.9});circ.push({x:B.x-.9,z:B.z+1.2,r:.12});
 sit.bx=B.x;sit.bz=B.z;sit.by=y0;
 interagir(B.x+1.0,B.z,1.7,()=>sit.on?'Levantar':'Sentar no banco',()=>{
  if(sit.on){sit.on=false;zoomT=0;return}
  sit.on=true;sit.x=B.x+.0;sit.y=y0+.46+.7;sit.z=B.z;const ty=-Math.PI/2;tyaw=ty+Math.PI*2*Math.round((yaw-ty)/(Math.PI*2));tpitch=-.04;zoomT=.22;zoomHold=1e9;
  say('A chuva cai em fios finos na folhagem. Daqui, a trilha parece outro lugar.',6200)},0);
 spots.push({x:B.x-.2,z:B.z-1.6,y:H(B.x-.2,B.z-1.6)+.55},{x:B.x,z:B.z+.2,y:y0+1.32,tag:'encosto'})}

function passagem(){
 const L=[],lv=[],V=[];const z1=57,z2=67;let n=0;
 for(let z=z1;z<=z2;z+=1.9){const cx=pathX(z),w=R(2.6,3.1),h=R(3.2,3.9),jz=R(-.3,.3);
  for(const side of[-1,1]){const bx0=cx+side*w,by=H(bx0,z)-.1,mid=V3(cx+side*w*.72+R(-.2,.2),by+h*.62,z+jz),top=V3(cx+R(-.5,.5)+side*.1,by+h+R(-.2,.15),z+R(-.4,.4));
   const t1=MD.tube([V3(bx0,by,z),V3(bx0+side*.1,by+h*.3,z+jz*.4),mid,top],[.15,.11,.075,.035],{seg:10,rad:5});L.push(vc(t1,0x5a4a3a,.3));
   [.45,.7,.95].forEach((f,i)=>{const p=new T.CatmullRomCurve3([V3(bx0,by,z),V3(bx0+side*.1,by+h*.3,z+jz*.4),mid,top]).getPointAt(f);lv.push(MX.cardsGeo(z*3+i+side*9,8,.5,.4,.24,.4,{cy:-.1}).translate(p.x,p.y-.05,p.z));
    V.push([p.x,p.y-.1,p.z])});
   circ.push({x:bx0,z,r:.2});n++}}
 addStatic(L,SM,false);const lm=new T.InstancedMesh(MD.mergeG(lv.map(ensureIdx)),MX.leafMat(MX.TX.shrub),1);put(lm,0,0,0,0,1,1,1,0);scene.add(lm);lm.frustumCulled=true;
 /* cortinas de vegetação pendurada */
 const hg=new T.PlaneGeometry(.5,1.5,1,4).translate(0,-.75,0),hi=new T.InstancedMesh(hg,MX.hangMat(MX.TX.vine),V.length);V.forEach((p,i)=>{const s=R(.8,1.5);put(hi,i,p[0]+R(-.3,.3),p[1],p[2]+R(-.3,.3),s,s*R(.8,1.3),s,rnd()*6);cc.setHSL(R(.24,.32),R(.25,.4),R(.5,.8));hi.setColorAt(i,cc)});scene.add(hi);
 interagir(pathX(62),62,3.2,'Atravessar a passagem',()=>say('Os galhos se fecham sobre a trilha como mãos de um velho amigo. Dá para sentir o cheiro de folha molhada.',5400),.2);
 spots.push({x:pathX(60)-1.9,z:60,y:H(pathX(60)-1.9,60)+.6},{x:pathX(64)+2,z:64,y:H(pathX(64)+2,64)+.6})}

function arvore(){
 const S=heroS||1.5,X=7,Z=54,yg=H(X,Z),L=[];const R0=1.25*S;
 /* raízes grossas que saem do tronco e afundam no chão */
 for(let i=0;i<9;i++){const a=i*.7+R(-.2,.2)+1.3,len=R(1.8,3.3),r0=R(.3,.5),p0=V3(X+Math.cos(a)*R0*.6,yg+R(1.0,1.5),Z+Math.sin(a)*R0*.6),
  p1=V3(X+Math.cos(a)*(R0+len*.35),yg+R(.3,.6),Z+Math.sin(a)*(R0+len*.35)),p2=V3(X+Math.cos(a)*(R0+len*.75)+R(-.2,.2),yg+R(.05,.2),Z+Math.sin(a)*(R0+len*.75)),p3=V3(X+Math.cos(a)*(R0+len),yg-.2,Z+Math.sin(a)*(R0+len));
  const g=MD.tube([p0,p1,p2,p3],[r0*1.3,r0,r0*.55,r0*.2],{seg:10,rad:7}),n=g.attributes.position,col=new Float32Array(n.count*3);
  for(let j=0;j<n.count;j++){const up=Math.max(0,Math.min(1,(n.getY(j)-yg-.2)*2));const m=up*(.35+.65*rnd());col[j*3]=.06*(1-m)+.02*m;col[j*3+1]=.045*(1-m)+.045*m;col[j*3+2]=.03*(1-m)+.015*m}
  g.setAttribute('color',new T.BufferAttribute(col,3));L.push(g);if(len>2.4)circ.push({x:p2.x,z:p2.z,r:.4})}
 /* oco: abertura escura no tronco voltada para a trilha, com borda de casca e musgo */
 const ang=Math.PI*1.04,dx0=Math.cos(ang),dz0=Math.sin(ang);
 /* raio real do tronco naquela direção (varre os vértices do tronco já rotacionados/escalados) */
 let rs=1.2*S;{const tg=MD.Tree.broad(7).trunk.attributes.position,cr=Math.cos(.6),sr=Math.sin(.6);let best=0;
  for(let i=0;i<tg.count;i++){const y=tg.getY(i)*S;if(y<.9||y>2.1)continue;const lx=tg.getX(i)*S,lz=tg.getZ(i)*S,wx=lx*cr+lz*sr,wz=-lx*sr+lz*cr,d=Math.hypot(wx,wz);if(d<.3)continue;const dot=(wx*dx0+wz*dz0)/d;if(dot>.93)best=Math.max(best,d*dot)}if(best>.4)rs=best}
 const hx=X+dx0*(rs+.04),hz=Z+dz0*(rs+.04),hy=yg+1.45,th=Math.PI/2-ang;
 const rim=put3(vc(new T.TorusGeometry(.5,.1,7,16),0x4e4034,.3),hx,hy,hz,0,th,0,1,1.45,1);L.push(rim);
 const mo=put3(vc(new T.SphereGeometry(.2,6,4),0x3f6a34,.4),hx+dx0*.1,hy+.8,hz+dz0*.1,0,th,0,1.3,.5,1);L.push(mo);
 addStatic(L,SM,false);
 const hole=new T.Mesh(new T.CircleGeometry(.47,16),new T.MeshBasicMaterial({color:0x07050a,side:T.DoubleSide}));hole.scale.y=1.45;hole.position.set(hx-dx0*.01,hy,hz-dz0*.01);hole.rotation.y=th;scene.add(hole);
 const gl=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xffd88a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.3}));gl.scale.set(.8,.8,1);gl.position.set(hx+dx0*.1,hy-.35,hz+dz0*.1);scene.add(gl);flames.push({s:gl,b:.3});
 const tx=hx+dx0*1.1,tz=hz+dz0*1.1;
 interagir(tx,tz,2.3,'Espiar o oco da árvore',()=>{say('No fundo do oco, alguém guardou botões, uma pena azul e uma bolotinha polida. Nada é seu. Você devolve o olhar com cuidado.',7200);MS.evento('arvore')},.35);
 spots.push({x:X+Math.cos(1.2)*(R0+1.4),z:Z+Math.sin(1.2)*(R0+1.4),y:yg+.55},{x:hx+dx0*.7,z:hz+dz0*.7+.3,y:yg+1.0,tag:'oco'})}

function ninhos(){
 const L=[],eggs=[],defs=[[pathX(46)+4.6,46,'Três ovinhos azul-claro, ainda mornos. Em algum galho, uma mãe pássaro está de olho em você.'],[pathX(15)-5.4,15,'Um ninho de palha e musgo, escondido entre as samambaias. Ovos pintadinhos, quietos.'],[-24.4,66.2,'Na clareira, um ninho trançado com fios de lã. Nem os pássaros dormem sem uma boa manta.']];
 defs.forEach((d,k)=>{const[x,z,txt]=d,y=H(x,z);const nest=put3(vc(new T.TorusGeometry(.17,.06,6,12),0x8a6a3a,.35),x,y+.07,z,Math.PI/2,0,0,1,1,.8);L.push(nest);L.push(put3(vc(new T.CylinderGeometry(.16,.12,.05,10),0x3a2c1c),x,y+.06,z));
  for(let i=0;i<3;i++){const a=i*2.1+k,e=put3(vc(new T.SphereGeometry(.045,8,6),k==1?0xe8e4d2:0xb7dbe0,.08),x+Math.cos(a)*.065,y+.13,z+Math.sin(a)*.065,0,0,0,1,1.3,1);eggs.push(e)}
  circ.push({x,z,r:.25});
  interagir(x,z,1.9,'Olhar o ninho',()=>say(txt,6200),.32);spots.push({x:x+.3,z:z+.3,y:y+.5})});
 addStatic(L,SM,false);addStatic(eggs,new T.MeshStandardMaterial({vertexColors:true,roughness:.5}),false)}

function tronco(){
 /* tronco oco caído à beira da trilha (esconderijo) e um segundo na mata */
 [[pathX(20)+6.2,20.6,.3],[pathX(50)-6.5,50,2.6]].forEach(([x,z,ry],k)=>{const L=[],y=H(x,z),dx=Math.cos(ry),dz=-Math.sin(ry),len=1.7;
  const pts=[V3(x-dx*len,H(x-dx*len,z-dz*len)+.5,z-dz*len),V3(x,y+.52,z),V3(x+dx*len,H(x+dx*len,z+dz*len)+.5,z+dz*len)],g=MD.tube(pts,[.48,.5,.46],{seg:12,rad:10,cap:false});
  L.push(vc(g,0x5f4f3f,.25));const inner=MD.tube(pts,[.4,.42,.38],{seg:12,rad:10,cap:false});const ig=vc(inner,0x120d09,.1);
  /* aro de musgo e cogumelos prateleira */
  L.push(put3(vc(new T.SphereGeometry(.28,6,4),0x3f6a34,.4),x,y+.98,z,0,0,0,2.2,.45,.9));
  addStatic(L,SM,true);const im=new T.Mesh(ig,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide}));scene.add(im);
  const px1=x-dx*len,pz1=z-dz*len;cols.push({a:Math.min(x-dx*len,x+dx*len)-.45,b:Math.max(x-dx*len,x+dx*len)+.45,c:Math.min(z-dz*len,z+dz*len)-.45,d:Math.max(z-dz*len,z+dz*len)+.45});
  interagir(x+dz*1.4,z+dx*1.4,2.0,'Espiar dentro do tronco',()=>say(k?'Dentro do tronco, folhas secas formam uma cama. Há penas e um cheiro de terra boa: alguém mora aqui.':'O tronco é oco de ponta a ponta. Um bom esconderijo para quem tem pouco mais que a altura de um joelho.',6000),.3);
  spots.push({x,z,y:y+1.05})})}

/* =========================================================
   FADA
   ========================================================= */
function wingTex(){const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,64,128);gr.addColorStop(0,'rgba(210,245,255,.85)');gr.addColorStop(.5,'rgba(235,230,255,.6)');gr.addColorStop(1,'rgba(255,225,240,.3)');
 g.fillStyle=gr;g.beginPath();g.moveTo(4,6);g.bezierCurveTo(64,0,70,70,34,126);g.bezierCurveTo(10,100,0,40,4,6);g.fill();
 g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;for(let i=0;i<6;i++){g.beginPath();g.moveTo(4,6);g.quadraticCurveTo(20+i*7,30+i*14,30+i*3,110-i*6+20);g.stroke()}
 g.strokeStyle='rgba(180,230,255,.7)';g.lineWidth=2;g.beginPath();g.moveTo(4,6);g.bezierCurveTo(64,0,70,70,34,126);g.stroke();const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t}
function buildFada(){
 const g=new T.Group(),skin=new T.MeshStandardMaterial({color:0xf0d6c2,roughness:.7,transparent:true}),dress=new T.MeshStandardMaterial({color:0xd8efd2,roughness:.6,emissive:0x6fbf9a,emissiveIntensity:.5,transparent:true,side:T.DoubleSide}),
 hairM=new T.MeshStandardMaterial({color:0x8a4a2a,roughness:.6,transparent:true}),wingM=new T.MeshBasicMaterial({map:wingTex(),transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false,color:0xbfe6ff});
 const mats=[skin,dress,hairM],add=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x||0,y||0,z||0);g.add(o);return o};
 const lathe=[];for(let i=0;i<=8;i++){const t=i/8;lathe.push(new T.Vector2(.012+t*t*.05+.004*Math.sin(t*20),.125-t*.075))}
 const sk=new T.LatheGeometry(lathe,14);{const p=sk.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),r=Math.hypot(p.getX(i),p.getZ(i)),f=1+.12*Math.sin(a*7)*(1-(p.getY(i)-.05)/.075);p.setX(i,Math.cos(a)*r*f);p.setZ(i,Math.sin(a)*r*f)}sk.computeVertexNormals()}
 add(sk,dress);
 add(MD.tube([V3(0,.12,0),V3(0,.15,0),V3(0,.17,.002)],[.011,.009,.007],{seg:6,rad:6}),skin);
 add(new T.SphereGeometry(.0155,10,8),skin,0,.19,.002);
 const hair=add(new T.SphereGeometry(.0168,10,8,0,6.283,0,1.9),hairM,0,.1925,-.002);hair.rotation.x=-.25;
 add(new T.SphereGeometry(.008,8,6),hairM,0,.2,-.017);
 add(MD.tube([V3(0,.195,-.012),V3(0,.16,-.026),V3(.004,.12,-.03),V3(.0,.09,-.026)],[.007,.006,.004,.0015],{seg:7,rad:5}),hairM);
 [-1,1].forEach(s=>{add(new T.ConeGeometry(.003,.011,4),skin,s*.0165,.193,0).rotation.z=-s*1.1;add(new T.SphereGeometry(.0017,5,4),new T.MeshBasicMaterial({color:0x2a1a14}),s*.0065,.191,.0138);
  add(MD.tube([V3(s*.008,.165,0),V3(s*.022,.15,.008),V3(s*.03,.137,.02)],[.0035,.003,.0025],{seg:5,rad:4}),skin);
  add(MD.tube([V3(s*.005,.075,0),V3(s*.008,.04,.004),V3(s*.007,.008,.009)],[.005,.004,.003],{seg:5,rad:4}),skin)});
 /* asas: dois pares, pivôs nos ombros */
 const wg=new T.PlaneGeometry(.1,.17,1,1).translate(.05,.085,0);const wing=[];
 [[-1,.78,.9],[1,.78,.9],[-1,.5,.55],[1,.5,.55]].forEach((q,i)=>{const piv=new T.Group();piv.position.set(0,.165,-.012);const m=new T.Mesh(wg,wingM);m.scale.set(q[0]*q[2],i>1?-q[2]:q[2],1);m.rotation.set(0,0,i>1?q[0]*.5:-q[0]*.45);piv.add(m);g.add(piv);wing.push({piv,s:q[0],low:i>1,m})});
 /* brilho */
 const glow=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xfff0c0,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.6}));glow.scale.set(.5,.5,1);glow.position.set(0,.13,0);g.add(glow);
 g.scale.setScalar(1.5);g.visible=false;scene.add(g);
 /* rastro: pool de pontos com idade */
 const NT=[40,70,110][QL],tg=new T.BufferGeometry(),tp=new Float32Array(NT*3).fill(-999),ta=new Float32Array(NT).fill(1);tg.setAttribute('position',new T.BufferAttribute(tp,3));tg.setAttribute('aAge',new T.BufferAttribute(ta,1));
 const tm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{map:{value:glowT},uPR:{value:1}},
  vertexShader:`attribute float aAge;varying float vA;varying float vK;uniform float uPR;void main(){vA=aAge;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float s=(1.-aAge)*(.7+.5*fract(sin(position.x*91.3+position.z*17.7)*437.));gl_PointSize=clamp(s*34.*uPR/max(.5,-mv.z),1.,34.*uPR);}`,
  fragmentShader:`uniform sampler2D map;varying float vA;void main(){vec4 t=texture2D(map,gl_PointCoord);float a=t.a*pow(1.-vA,1.6)*.85;if(a<.01)discard;gl_FragColor=vec4(mix(vec3(1.,.9,.55),vec3(.6,1.,.85),vA),a);}`});
 const tr=new T.Points(tg,tm);tr.frustumCulled=false;scene.add(tr);
 return{g,wing,glow,mats,trail:{tp,ta,NT,head:0,acc:0,geo:tg,mat:tm},pos:V3(0,-50,0),st:'off',cool:rand(26,48),t:0,dur:1,from:V3(),to:V3(),ctl:V3(),op:0,perches:0,say:false,dir:0,fl:0,vis:false}}
const rand=(a,b)=>a+Math.random()*(b-a);
function emit(f,n,spread,v){const tr=f.trail;for(let i=0;i<n;i++){const k=tr.head;tr.head=(k+1)%tr.NT;tr.tp[k*3]=f.pos.x+R(-spread,spread);tr.tp[k*3+1]=f.pos.y+.2+R(-spread,spread);tr.tp[k*3+2]=f.pos.z+R(-spread,spread);tr.ta[k]=R(0,.25)*(v||1)}}
function chime(f,up){if(!AC)return;const o=SP(f.pos.x,f.pos.z,1);if(!o)return;const n=AC.currentTime,notes=up?[1568,1976,2349]:[2349,1760,1319];
 notes.forEach((fq,i)=>{const os=AC.createOscillator(),g=AC.createGain();os.type='sine';os.frequency.value=fq;g.gain.setValueAtTime(0,n+i*.13);g.gain.linearRampToValueAtTime(.04,n+i*.13+.02);g.gain.exponentialRampToValueAtTime(.0004,n+i*.13+1.1);os.connect(g);g.connect(o);os.start(n+i*.13);os.stop(n+i*.13+1.2)})}
function setOp(f,o){f.op=o;f.mats.forEach(m=>m.opacity=o);f.wing.forEach(w=>w.m.material.opacity=.6*o);f.glow.material.opacity=.6*o;f.g.visible=o>.01}
function pickSpot(f,fromP,minD,maxD,front){const c=[],fx=-Math.sin(yaw),fz=-Math.cos(yaw);for(const s of spots){const d=Math.hypot(s.x-px,s.z-pz),dd=fromP?Math.hypot(s.x-fromP.x,s.z-fromP.z):0;if(d<minD||d>maxD)continue;if(fromP&&(dd<3||dd>16))continue;
  const dot=((s.x-px)*fx+(s.z-pz)*fz)/(d||1);if(front&&dot<.1)continue;c.push(s)}return c.length?c[Math.random()*c.length|0]:null}
function startFly(f,to,spd,ar){f.from.copy(f.pos);f.to.copy(to);const d=f.from.distanceTo(f.to);f.dur=Math.max(1.2,d/(spd||1.7));f.t=0;f.ctl.copy(f.from).lerp(f.to,.5);f.ctl.y+=ar==null?R(.8,1.8):ar;f.ctl.x+=R(-1.5,1.5);f.ctl.z+=R(-1.5,1.5);f.st='fly'}
function updFada(dt,tt){
 const f=fada;if(!f)return;const out=!inside()&&started&&pz>7.5;
 if(f.st==='off'){f.cool-=out?dt:0;if(f.cool<=0&&out){const s=pickSpot(f,null,7,24,true)||pickSpot(f,null,5,30,false);if(!s){f.cool=2;return}f.pos.set(s.x,s.y,s.z);f.cur=s;f.st='in';f.t=0;f.perches=0;emit(f,16,.12);chime(f,true);setOp(f,0);f.fl=0}else{U.f.value.w=0;return}}
 const pd=Math.hypot(f.pos.x-px,f.pos.z-pz);
 /* quando o jogador chega perto ou sai da mata, ela foge */
 if((f.st==='perch'||f.st==='in')&&(pd<3.2||(pd<5&&Math.hypot(vx,vz)>1.4&&Math.random()<dt*2))){const dx=f.pos.x-px,dz=f.pos.z-pz,l=Math.hypot(dx,dz)||1,to=V3(f.pos.x+dx/l*R(7,10)+R(-3,3),f.pos.y+R(1.4,2.6),f.pos.z+dz/l*R(7,10));startFly(f,to,4.4,1.2);f.st='flee';f.t=0;emit(f,10,.15);}
 if(!out&&f.st!=='off'&&f.st!=='flee'&&f.st!=='out'){f.st='out';f.t=0}
 const wing=f.wing;let flap=0;
 switch(f.st){
  case'in':f.t+=dt;setOp(f,Math.min(1,f.t/1.3));if(f.t>1.3){f.st='perch';f.t=0;f.dur=R(6,11);f.perches++;
    if(!f.said){f.said=true;say('Algo pequeno e luminoso pousa numa flor… e vira a cabeça para te observar.',5800)}}flap=.18;break;
  case'perch':f.t+=dt;flap=.12+.06*Math.sin(tt*2.2);if(f.t>f.dur){const last=f.perches>=2+(Math.random()<.4?1:0);
    if(last){const to=V3(f.pos.x+R(-5,5),f.pos.y+R(2,3.2),f.pos.z+R(-5,5)),dx=to.x-px,dz=to.z-pz;startFly(f,to,2.0,1.2);f.st='leave'}
    else{const s=pickSpot(f,f.pos,2,40,false);if(s){f.cur=s;startFly(f,V3(s.x,s.y,s.z),1.7)}else{f.st='leave';startFly(f,V3(f.pos.x+R(-3,3),f.pos.y+2.4,f.pos.z+R(-3,3)),1.8)}}}break;
  case'fly':case'leave':case'flee':case'out':{
   if(f.st==='out'){f.t+=dt;setOp(f,Math.max(0,f.op-dt*1.5));if(f.op<=.01){f.st='off';f.cool=rand(20,40);setOp(f,0)}flap=.9;break}
   f.t+=dt;const u=Math.min(1,f.t/f.dur),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2,a=1-e,p=f.pos,x=a*a*f.from.x+2*a*e*f.ctl.x+e*e*f.to.x,y=a*a*f.from.y+2*a*e*f.ctl.y+e*e*f.to.y,z=a*a*f.from.z+2*a*e*f.ctl.z+e*e*f.to.z;
   f.dir=Math.atan2(x-p.x,z-p.z);p.set(x,y+Math.sin(tt*6)*.03,z);flap=1;f.trail.acc+=dt;while(f.trail.acc>.028){f.trail.acc-=.028;emit(f,1,.03)}
   if(f.st==='leave'||f.st==='flee'){const fade=Math.max(0,Math.min(1,(1-u)/.35));setOp(f,fade*(f.st==='flee'?1:1))}
   if(u>=1){if(f.st==='fly'){f.st='perch';f.t=0;f.dur=R(5,10);f.perches++;f.pos.set(f.to.x,f.to.y,f.to.z)}else{emit(f,14,.18);chime(f,false);f.st='off';f.cool=f.st==='flee'?rand(30,60):rand(45,110);f.cool=rand(40,100);setOp(f,0)}}}
   break}
 if(f.st==='off')return;
 /* pose: corpo olhando para o jogador quando pousada; para a frente em voo */
 const g=f.g;g.position.copy(f.pos);
 const face=Math.atan2(px-f.pos.x,pz-f.pos.z);
 const tgt=(f.st==='perch'||f.st==='in')?face:f.dir;let dy=tgt-g.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));g.rotation.y+=dy*Math.min(1,dt*(f.st==='perch'?2.5:6));
 g.rotation.x=(f.st==='fly'||f.st==='leave'||f.st==='flee')?.28:Math.sin(tt*1.3)*.03;
 g.children[2].rotation.z=Math.sin(tt*.8)*.12;
 const ph=tt*(flap>.5?44:14)+0,amp=flap>.5?.55:.28*flap*4;
 wing.forEach((w,i)=>{const s=w.s,sw=Math.sin(ph+(w.low?.8:0))*amp,rest=(f.st==='perch'?.2:.0);w.piv.rotation.y=s*(.15+rest+(sw+amp)*.7)*1;});
 g.children[g.children.length-1].material.opacity=(.45+.15*Math.sin(tt*3))*f.op;
 /* flores se inclinam em direção a ela */
 U.f.value.set(f.pos.x,f.pos.z,2.6,f.st==='perch'?1:.55*f.op);
 /* rastro */
 const tr=f.trail;for(let i=0;i<tr.NT;i++){if(tr.ta[i]<1){tr.ta[i]+=dt*.7;tr.tp[i*3+1]-=dt*.05}else tr.tp[i*3+1]=-999}
 tr.geo.attributes.position.needsUpdate=true;tr.geo.attributes.aAge.needsUpdate=true;tr.mat.uniforms.uPR.value=curPR||1;
 /* pequeno zoom de descoberta quando está à vista e quieta */
 if(f.st==='perch'&&pd<13){const fx=-Math.sin(yaw),fz=-Math.cos(yaw),dot=((f.pos.x-px)*fx+(f.pos.z-pz)*fz)/(pd||1);if(dot>.93&&zoomHold<=0)zoomT=.3}else if(zoomHold<=0&&sit.k<.5&&zoomT===.3)zoomT=0}

/* =========================================================
   BORBOLETAS (1 draw, movimento todo no shader)
   ========================================================= */
function borboletas(C){
 const N=[16,26,40][QL],g=new T.InstancedBufferGeometry(),P=[],S=[],I=[];
 const wing=(s)=>{const o=P.length/3;[[0,0,-.025],[0,0,.03],[.075,0,.05],[.072,0,-.035]].forEach(q=>{P.push(q[0]*s,q[1],q[2]);S.push(s)});I.push(o,o+1,o+2,o,o+2,o+3)};
 wing(1);wing(-1);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('side',new T.Float32BufferAttribute(S,1));g.setIndex(I);
 const ic=new Float32Array(N*3),ip=new Float32Array(N*4),spots2=[[C.x,C.z],[C.x+2,C.z-1],[-17,25],[pathX(37)-2.5,37],[pathX(20),20],[pathX(68),68],[7,50],[pathX(44),44]];
 for(let i=0;i<N;i++){const s=spots2[i%spots2.length],a=R(0,6.28),d=R(0,2.5),x=s[0]+Math.cos(a)*d,z=s[1]+Math.sin(a)*d;ic.set([x,H(x,z),z],i*3);ip.set([R(0,6.28),R(.35,.7),R(.8,2.2),rnd()],i*4)}
 g.setAttribute('iC',new T.InstancedBufferAttribute(ic,3));g.setAttribute('iP',new T.InstancedBufferAttribute(ip,4));g.instanceCount=N;
 const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:false,uniforms:{uT:U.t,uK:{value:0}},
  vertexShader:`attribute vec3 iC;attribute vec4 iP;attribute float side;uniform float uT;uniform float uK;varying vec3 vC;varying float vE;
  vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
  void main(){float a=uT*iP.y+iP.x,r=iP.z;vec3 c=iC+vec3(cos(a)*r,.55+sin(a*1.7+iP.x)*.3+.25*sin(a*.5),sin(a*1.3)*r*.8);
   float dx=-sin(a)*r,dz=1.3*cos(a*1.3)*r*.8,yw=atan(dx,dz);float fl=sin(uT*17.+iP.x*3.)*.85;vec3 p=position;float ax=abs(p.x);
   p.y+=ax*sin(fl);p.x*=cos(fl);float cy=cos(yw),sy=sin(yw);vec3 w=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy)*uK*1.25;
   vC=mix(mix(vec3(.95,.82,.4),vec3(.95,.95,1.),step(.5,iP.w)),mix(vec3(.9,.55,.35),vec3(.55,.7,.95),step(.5,fract(iP.w*7.))),step(.35,iP.w))*(.75+.25*ax/.075);vE=ax/.075;
   gl_Position=projectionMatrix*viewMatrix*vec4(c+w,1.);}`,
  fragmentShader:`varying vec3 vC;varying float vE;void main(){vec3 c=vC*(.55+.6*vE)*(1.-.35*smoothstep(.85,1.,vE));gl_FragColor=vec4(c,1.);}`});
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);butt={mesh,m}}

/* =========================================================
   INIT / UPDATE / CÂMERA
   ========================================================= */
function init(){
 const C=clareira();cachoeira();banco();passagem();arvore();ninhos();tronco();borboletas(C);
 fada=buildFada();window.FADA=fada;
 /* aviso de som da cachoeira é criado quando o áudio existir */
}
function somAgua(){if(snd||!AC||!falls.W)return;try{const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1100;f.Q.value=.35;const f2=AC.createBiquadFilter();f2.type='highpass';f2.frequency.value=350;const g=AC.createGain();g.gain.value=0;s.connect(f);f.connect(f2);f2.connect(g);g.connect(master);s.start(0,rnd()*2);snd={g}}catch(e){}}
function update(dt,tt){
 if(AC&&!snd)somAgua();
 const out=!inside();
 if(snd&&falls.W){const d=Math.hypot(px-falls.W.x,pz-falls.W.z),v=out?Math.max(0,.38/(1+d*d*.045)-.01):.0;snd.g.gain.setTargetAtTime(v,AC.currentTime,.25)}
 if(falls.tex){const vis=out&&Math.hypot(px-falls.W.x,pz-falls.W.z)<60;falls.sheet.visible=falls.sheet2.visible=falls.sp.visible=falls.mist.visible=vis;
  if(vis){falls.tex.offset.y-=dt*1.7;falls.tex.offset.x=Math.sin(tt*.7)*.02;const pp=falls.pp,W=falls.W;falls.pv.forEach((q,i)=>{q.vy-=dt*4.6;q.y+=q.vy*dt;q.x+=q.vx*dt;if(q.y<falls.lv){q.y=falls.lv+.02;q.vy=R(.9,2.4);q.x=R(-.55,.55);q.vx=R(-.4,.4);q.zz=R(.3,1.2)}
    pp[i*3]=W.x+q.x;pp[i*3+1]=q.y;pp[i*3+2]=W.z+.75+q.zz});falls.sp.geometry.attributes.position.needsUpdate=true}}
 if(butt){const r=typeof rev=='number'?rev:0,k=Math.max(0,Math.min(1,(r-.25)*2.2))*(out?1:0);butt.m.uniforms.uK.value=k;butt.mesh.visible=k>.02}
 flames.forEach((q,i)=>{q.s.material.opacity=q.b*(.82+.18*Math.sin(tt*9+i*2.1)*Math.sin(tt*5.3+i))});
 updFada(dt,tt)}
function camera(dt){
 /* FOV suave: aproxima um pouco quando algo pede atenção */
 if(zoomHold>0){zoomHold-=dt;if(zoomHold<=0&&!sit.on)zoomT=0}
 zoomK+=(zoomT-zoomK)*Math.min(1,dt*2.2);
 const base=innerWidth/innerHeight<1?82:70,f=base-zoomK*9;if(Math.abs(cam.fov-f)>.03){cam.fov=f;cam.updateProjectionMatrix()}
 /* sentar no banco: a câmera desce e aproxima do assento; qualquer movimento levanta */
 if(sit.on){const ix=joy.x+keys.d-keys.a,iy=joy.y+keys.w-keys.s;if(Math.hypot(ix,iy)>.25){sit.on=false;zoomHold=0;zoomT=0}}
 sit.k+=((sit.on?1:0)-sit.k)*Math.min(1,dt*3);
 if(sit.k>.003){cam.position.x+=(sit.x-cam.position.x)*sit.k;cam.position.y+=(sit.y-cam.position.y)*sit.k;cam.position.z+=(sit.z-cam.position.z)*sit.k;if(sit.on){vx=vz=0}}}
function warmAt(c){if(!fada)return;const d=V3(0,0,-1.6).applyQuaternion(c.quaternion);fada.g.position.copy(c.position).add(d);fada.g.visible=true;fada.mats.forEach(m=>m.opacity=1);if(butt){butt.mesh.visible=true;butt.m.uniforms.uK.value=1}}
function warmEnd(){if(!fada)return;fada.g.visible=false;setOp(fada,0);if(butt){butt.mesh.visible=false;butt.m.uniforms.uK.value=0}}
return{init,update,camera,warmAt,warmEnd,sit,spots,falls,get fada(){return fada}}})();
