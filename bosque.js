/* =========================================================
   BOSQUE.JS — vegetação em camadas, chão, atmosfera (Three.js r128)
   Funções chamadas pelo game.js em pontos definidos:
     MX.texturas()      cria as texturas procedurais (cartões de folha, flores, serapilheira, musgo...)
     MX.vegetacao()     arbustos, flores em grupos, cogumelos, pedras com musgo, serapilheira, musgo no chão
     MX.cobertura()     galhos sobre o caminho, vegetação pendurada, raízes, margens do riacho
     MX.atmosfera()     névoa instanciada (1 draw), raios de luz, chuva em camadas
     MX.atualizar(dt,t) animações leves da atmosfera
   Tudo reaproveita geometrias/materiais e passa pelo OPT (descarte e LOD por distância).
   ========================================================= */
const MX=(function(){
const T=THREE;
const TX={};
const lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- texturas procedurais ---------- */
function texturas(){
 const mkc=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
 const ct=(c,srgb)=>{const t=new T.CanvasTexture(c);if(srgb!==false)t.encoding=T.sRGBEncoding;t.anisotropy=2;return t};
 /* cartão de folhagem para arbustos e galhos: folhas ovais com nervura, em verdes profundos e raros toques dourados */
 TX.shrub=ct(mkc(128,128,(g,w,h)=>{
  for(let i=0;i<30;i++){const a=rnd()*6.28,d=8+rnd()*46,x=w/2+Math.cos(a)*d,y=h/2+Math.sin(a)*d,L=13+rnd()*11,W=5+rnd()*4,gold=rnd()<.06,hu=gold?44+rnd()*8:96+rnd()*30,l=gold?52+rnd()*8:32+rnd()*20;
   g.save();g.translate(x,y);g.rotate(a+(rnd()-.5)*.8);g.fillStyle=`hsl(${hu},${gold?52:36+rnd()*16}%,${l}%)`;g.beginPath();g.moveTo(-L,0);g.quadraticCurveTo(0,-W*2,L,0);g.quadraticCurveTo(0,W*2,-L,0);g.fill();
   g.strokeStyle=`hsla(${hu},26%,${l+14}%,.75)`;g.lineWidth=.9;g.beginPath();g.moveTo(-L,0);g.lineTo(L,0);g.stroke();g.restore()}}));
 /* serapilheira: folhas caídas em marrons e ocres */
 TX.litter=ct(mkc(128,128,(g,w,h)=>{
  for(let i=0;i<46;i++){const x=rnd()*w,y=rnd()*h,a=rnd()*6.28,L=5+rnd()*8,W=2.2+rnd()*2.6,k=rnd(),hu=k<.5?22+rnd()*18:k<.8?38+rnd()*10:90+rnd()*25,l=k<.8?38+rnd()*16:30+rnd()*14;
   g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`hsl(${hu},${34+rnd()*22}%,${l}%)`;g.beginPath();g.moveTo(-L,0);g.quadraticCurveTo(0,-W*2,L,0);g.quadraticCurveTo(0,W*2,-L,0);g.fill();g.restore()}}));
 /* manchas de musgo: aglomerados de pontos verdes com borda irregular */
 TX.moss=ct(mkc(128,128,(g,w,h)=>{
  for(let i=0;i<7;i++){const cx=30+rnd()*68,cy=30+rnd()*68,r=14+rnd()*22;for(let k=0;k<170;k++){const a=rnd()*6.28,d=Math.sqrt(rnd())*r,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d,s=2+rnd()*4.5;
    g.fillStyle=`hsla(${88+rnd()*34},${38+rnd()*24}%,${16+rnd()*20}%,${.55+rnd()*.45})`;g.beginPath();g.arc(x,y,s,0,7);g.fill()}}}));
 /* terra úmida das margens */
 TX.wet=ct(mkc(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(34,26,18,.95)');r.addColorStop(.6,'rgba(40,30,20,.7)');r.addColorStop(1,'rgba(40,30,20,0)');g.fillStyle=r;g.fillRect(0,0,w,h);
  for(let i=0;i<40;i++){g.fillStyle='rgba(20,15,10,.4)';g.fillRect(rnd()*w,rnd()*h,2,2)}}));
 /* flores: margarida (esquerda) e sino/lavanda (direita), em tons claros que o instanceColor tinge */
 TX.flower=ct(mkc(128,64,(g,w,h)=>{
  g.save();g.translate(32,32);for(let i=0;i<9;i++){g.rotate(6.283/9);g.fillStyle=i%2?'#f4f2ee':'#fffefa';g.beginPath();g.ellipse(14,0,13,4.2,0,0,7);g.fill()}g.fillStyle='#e9b92f';g.beginPath();g.arc(0,0,6.5,0,7);g.fill();g.fillStyle='#b8801a';g.beginPath();g.arc(1,1,3,0,7);g.fill();g.restore();
  g.save();g.translate(96,34);for(let k=0;k<5;k++){const a=-1.2+k*.6,x=Math.sin(a)*16,y=-Math.cos(a)*10;g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#f3eef8';g.beginPath();g.moveTo(-5,0);g.quadraticCurveTo(-8,13,0,16);g.quadraticCurveTo(8,13,5,0);g.quadraticCurveTo(0,-5,-5,0);g.fill();g.fillStyle='#d9cde6';g.beginPath();g.ellipse(0,15,4,2,0,0,7);g.fill();g.restore()}g.restore()}));
 /* cortina de musgo pendurado */
 TX.vine=ct(mkc(64,128,(g,w,h)=>{
  for(let i=0;i<7;i++){const x=6+i*8.6+(rnd()-.5)*3,L=50+rnd()*76;g.strokeStyle=`hsl(${98+rnd()*24},${40+rnd()*16}%,${34+rnd()*18}%)`;g.lineWidth=1.8+rnd()*1.4;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+(rnd()-.5)*8,L*.35,x+(rnd()-.5)*10,L*.7,x+(rnd()-.5)*8,L);g.stroke();
   for(let k=0;k<6;k++){const y=10+rnd()*(L-14);g.fillStyle=`hsl(${95+rnd()*30},${42+rnd()*16}%,${38+rnd()*18}%)`;g.beginPath();g.ellipse(x+(rnd()-.5)*7,y,3.2,1.8,rnd()*3,0,7);g.fill()}}}));
 /* chão: verde profundo com manchas, folhas e musgo (substitui a textura de grama lisa) */
 TX.ground=(()=>{const c=mkc(256,256,(g,w,h)=>{g.fillStyle='#92ab6c';g.fillRect(0,0,w,h);
  for(let i=0;i<70;i++){const x=rnd()*w,y=rnd()*h,r=8+rnd()*22,gr=g.createRadialGradient(x,y,0,x,y,r);const mossy=rnd()<.5;gr.addColorStop(0,mossy?'rgba(84,128,60,.32)':'rgba(140,112,70,.22)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  for(let i=0;i<900;i++){g.fillStyle=rnd()<.5?`rgba(0,0,0,.04)`:`rgba(255,255,230,.05)`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)}
  for(let i=0;i<120;i++){const x=rnd()*w,y=rnd()*h,a=rnd()*6.28;g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`hsla(${24+rnd()*30},${30+rnd()*22}%,${22+rnd()*14}%,.55)`;g.beginPath();g.ellipse(0,0,3+rnd()*3,1.1+rnd(),0,0,7);g.fill();g.restore()}});
  const t=ct(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(70,70);return t})();
 /* chuva distante: riscos finos, ligeiramente inclinados */
 TX.rainfar=(()=>{const t=ct(mkc(128,256,(g,w,h)=>{for(let i=0;i<46;i++){const x=rnd()*w,y=rnd()*h,L=30+rnd()*60;g.strokeStyle=`rgba(225,238,245,${.12+rnd()*.34})`;g.lineWidth=.8+rnd()*.9;g.beginPath();g.moveTo(x,y);g.lineTo(x-L*.06,y+L);g.stroke()}}),false);t.wrapS=t.wrapT=T.RepeatWrapping;return t})();
 /* névoa */
 TX.mist=ct(mkc(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,.62)');r.addColorStop(.55,'rgba(255,255,255,.26)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}),false);
 return TX}

/* ---------- geometrias ---------- */
function cardsGeo(seed,n,rmax,hmax,szMin,szMax,opt){opt=opt||{};let s=seed;const rr=()=>(s=s*16807%2147483647)/2147483647,P=[],N=[],UV=[],C=[],I=[],v=new T.Vector3();
 for(let i=0;i<n;i++){const a=rr()*6.283,rho=Math.sqrt(rr())*rmax,h=(opt.low||.1)+(1-rho/rmax)*hmax*(.45+.55*rr()),c=new T.Vector3(Math.cos(a)*rho,h,Math.sin(a)*rho);
  const nrm=c.clone().sub(new T.Vector3(0,opt.cy==null?-.25:opt.cy,0)).normalize(),t=new T.Vector3(-nrm.z,0,nrm.x);if(t.lengthSq()<1e-4)t.set(1,0,0);t.normalize();
  const b=new T.Vector3().crossVectors(nrm,t).normalize(),rot=rr()*6.283;t.applyAxisAngle(nrm,rot);b.applyAxisAngle(nrm,rot);
  const sz=szMin+rr()*(szMax-szMin),k=.58+.42*Math.min(1,rho/rmax+h/(hmax+.3))*(.75+.25*rr()),o=P.length/3;
  [[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]].forEach(q=>{v.copy(c).addScaledVector(t,q[0]*sz).addScaledVector(b,q[1]*sz);P.push(v.x,v.y,v.z);N.push(nrm.x,nrm.y*.8+.3,nrm.z);UV.push(q[2],q[3]);C.push(k,k,k)});
  I.push(o,o+1,o+2,o,o+2,o+3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g}

/* pedra com vértices deslocados e musgo nas faces voltadas para cima */
function rockGeo(seed,mossy){let s=seed;const rr=()=>(s=s*16807%2147483647)/2147483647,g=new T.IcosahedronGeometry(1,1),p=g.attributes.position,col=new Float32Array(p.count*3),ph=[rr()*9,rr()*9,rr()*9];
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.74+.5*MD.vn(x*1.7+ph[0],y*1.7+ph[1],z*1.7+ph[2]);p.setXYZ(i,x*k*1.12,y*k*.78,z*k)}
 const n=g.index?g.toNonIndexed():g;n.computeVertexNormals();const q=n.attributes.position,nn=n.attributes.normal,cc2=new Float32Array(q.count*3);
 for(let f=0;f<q.count;f+=3){const ny=(nn.getY(f)+nn.getY(f+1)+nn.getY(f+2))/3,jx=(rr()-.5)*.12,m=mossy?Math.max(0,Math.min(1,(ny-.12)*2.2+(rr()-.5)*.5)):0;
  for(let k=0;k<3;k++){const j=(f+k)*3,base=.27+jx*.4,r=base*(1-m)+.10*m,gg=base*.98*(1-m)+.26*m,b=base*.9*(1-m)+.07*m;cc2[j]=r;cc2[j+1]=gg;cc2[j+2]=b}}
 n.setAttribute('color',new T.BufferAttribute(cc2,3));return n}

function mushGeo(){const stem=new T.CylinderGeometry(.03,.05,.15,6,1).translate(0,.075,0),cap=new T.SphereGeometry(.12,9,5,0,Math.PI*2,0,Math.PI*.55);cap.scale(1,.62,1);cap.translate(0,.15,0);
 const add=(g,r)=>{const a=new Float32Array(g.attributes.position.count*3).fill(r);g.setAttribute('color',new T.BufferAttribute(a,3))};add(stem,1);add(cap,.78);
 return MD.mergeG([stem.toNonIndexed(),cap.toNonIndexed()])}

/* material de folhagem com vento (reaproveita wind() do game.js) */
function leafMat(map,opt){const m=new T.MeshLambertMaterial(Object.assign({map,alphaTest:.45,side:T.DoubleSide,vertexColors:true},opt||{}));wind(m);return m}
/* material de vegetação que pende: balança mais na ponta de baixo */
function hangMat(map){const m=new T.MeshLambertMaterial({map,alphaTest:.4,side:T.DoubleSide});m.onBeforeCompile=sh=>{sh.uniforms.uT=U.t;sh.uniforms.uG=U.g;
 sh.vertexShader='uniform float uT;uniform float uG;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.23;float dn=max(0.,-position.y);float wa=1.+uG*2.8;transformed.x+=sin(uT*1.15+ph+dn*.9)*.07*dn*wa;transformed.z+=cos(uT*.9+ph*1.3+dn*.7)*.05*dn*wa;')};return m}


function cross(g){return MD.mergeG([g.clone(),g.clone().rotateY(Math.PI/2)])}
/* kit de flores compartilhado (geometrias e materiais únicos para o jogo todo) */
let _kit=null;
function kit(){if(_kit)return _kit;const stemG=new T.CylinderGeometry(.007,.011,.5,4).translate(0,.25,0),sm=new T.MeshLambertMaterial({color:0x5f9a48});wind(sm);
 const head=(u0,u1)=>{const g=new T.PlaneGeometry(.34,.34).translate(0,.54,0),g2=g.clone().rotateY(Math.PI/2),m=MD.mergeG([g,g2]),uv=m.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,u0+uv.getX(i)*(u1-u0));return m};
 const fm=new T.MeshLambertMaterial({map:TX.flower,alphaTest:.4,side:T.DoubleSide});wind(fm);
 return _kit={stemG,sm,fm,headD:head(0,.5),headB:head(.5,1),pal:[[0xfffff2,0xffe27a,0xffb0c6,0xffffff],[0xc7b0ff,0xff9ec0,0x9ec4ff,0xffd0ea]]}}
/* grupo de flores em um local (clareira, junto ao banco...) */
function cluster(cx,cz,r,n,opt){opt=opt||{};const K=kit(),hd=new T.InstancedMesh(K.headD,K.fm,n),hb=new T.InstancedMesh(K.headB,K.fm,n),st=new T.InstancedMesh(K.stemG,K.sm,n);let kd=0,kb=0;
 for(let i=0;i<n;i++){const a=R(0,6.28),d=Math.sqrt(rnd())*r,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;if(opt.avoid&&opt.avoid(x,z))continue;const y=H(x,z),s=R(.8,1.7),bell=rnd()<(opt.bells==null?.35:opt.bells),im=bell?hb:hd,k=bell?kb++:kd++;
  put(im,k,x,y,z,s,s,s,rnd()*6);cc.setHex(K.pal[bell?1:0][rnd()*4|0]);im.setColorAt(k,cc);put(st,kd+kb-1,x,y,z,s,s,s,0)}
 hd.count=kd;hb.count=kb;st.count=kd+kb;scene.add(hd,hb,st);[hd,hb,st].forEach(m=>cullIM(m,{d1:VD*.9,rad:.5,nearAll:12}));return{hd,hb}}
/* feixe de luz fixo (clareira) */
function shaft(x,z,w,h,k){const sunDir=new T.Vector3(-18,28,30).normalize(),qt=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),sunDir),g=new T.PlaneGeometry(w,h).translate(0,h/2,0),
 mat=new T.MeshBasicMaterial({map:rayT,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,color:0xffe2ae}),grp=new T.Group();
 grp.position.set(x,H(x,z)-.3,z);grp.quaternion.copy(qt);grp.add(new T.Mesh(cross(g),mat));grp.userData={ph:R(0,6.28),k:k||1};grp.visible=false;scene.add(grp);shafts.push(grp);return grp}

/* posições de grupos naturais: centros espalhados e membros em torno de cada centro */
function grupos(nCentros,nPor,raio,spread,fn,exclPath){let k=0;
 scatter(nCentros,spread,(i,cx,cz)=>{const cnt=Math.max(1,Math.round(nPor*R(.5,1.4)));for(let j=0;j<cnt;j++){const a=R(0,6.28),d=Math.sqrt(rnd())*raio,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;
  if(Math.abs(x-pathX(z))<(exclPath==null?1.5:exclPath)||Math.abs(z-28)<3.3||inZona(x,z,1))continue;fn(k++,x,z,H(x,z),i,j)}});return k}

/* =========================================================
   VEGETAÇÃO
   ========================================================= */
function vegetacao(){
 const Nq=[0,1,2][QL];
 /* --- arbustos densos: cartões de folhas em cúpula, 3 variantes, em grupos --- */
 {const mats=leafMat(TX.shrub),geos=[cardsGeo(11,34,.7,.7,.22,.38),cardsGeo(23,44,.95,.85,.24,.4),cardsGeo(37,28,.55,1.0,.2,.34,{low:.2})],
   per=[[34,70,90][QL],[26,52,72][QL],[22,40,60][QL]],mine=[];
  geos.forEach((g,gi)=>{const N=per[gi]*3;const im=new T.InstancedMesh(g,mats,N);let k=0;
   grupos(Math.ceil(N/5),4,2.6,16,(i,x,z,y)=>{if(k>=N)return;const dp=Math.abs(x-pathX(z)),s=Math.min(R(.85,1.8),Math.max(.5,(dp-1.5)*.9));put(im,k,x,y-.05,z,s,s*R(.8,1.3),s,rnd()*6.28);cc.setHSL(R(.25,.34),R(.2,.34),R(.42,.7));im.setColorAt(k,cc);
    if(Math.abs(x-pathX(z))>2.6&&s>1.3)circ.push({x,z,r:.45*s});k++},1.9);
   im.count=k;scene.add(im);cullIM(im,{d1:VD*1.25,rad:1.9})})}
 /* --- flores silvestres em grupos: haste + cabeça em duas faces cruzadas --- */
 {const K=kit(),N=[300,460,620][QL],hd=new T.InstancedMesh(K.headD,K.fm,N),hb=new T.InstancedMesh(K.headB,K.fm,N),st=new T.InstancedMesh(K.stemG,K.sm,N*2);
  let kd=0,kb=0,ks=0;
  grupos(Math.ceil(N/9),9,2.1,17,(i,x,z,y,ci)=>{const bell=ci%3==0,s=R(.75,1.5);let im=bell?hb:hd,k=bell?kb++:kd++;if(k>=N)return;
   put(im,k,x,y,z,s,s,s,rnd()*6);cc.setHex(K.pal[bell?1:0][(ci+k)%4]);im.setColorAt(k,cc);if(ks<N*2){put(st,ks,x,y,z,s,s,s,0);ks++}},1.3);
  hd.count=kd;hb.count=kb;st.count=ks;scene.add(hd,hb,st);[hd,hb].forEach(m=>cullIM(m,{d1:VD*.85,rad:.5}));cullIM(st,{d1:VD*.85,rad:.5})}
 /* --- cogumelos em grupos; alguns com luminescência suave --- */
 {const g=mushGeo(),mm=new T.MeshStandardMaterial({vertexColors:true,roughness:.7}),N=[70,120,180][QL],im=new T.InstancedMesh(g,mm,N);let k=0;
  const pal=[0xe08a5a,0xf4e6c8,0xd9694e,0xf2d7b0,0xb8805e,0xeb9a62];
  grupos(Math.ceil(N/6),6,.9,16,(i,x,z,y)=>{if(k>=N)return;const s=R(.5,1.6);put(im,k,x,y-.01,z,s,s*R(.8,1.3),s,rnd()*6);cc.setHex(pal[rnd()*pal.length|0]);im.setColorAt(k,cc);k++},1.7);
  im.count=k;scene.add(im);cullIM(im,{d1:VD*.8,rad:.4});
  /* luminescentes: poucas, longe do caminho, em torno de raízes e troncos */
  const gm=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,emissive:0x7fdcb0,emissiveIntensity:.85}),NG=[22,36,54][QL],gi=new T.InstancedMesh(g,gm,NG),hp=new Float32Array(NG*3);let kg=0;
  grupos(Math.ceil(NG/5),5,.7,15,(i,x,z,y)=>{if(kg>=NG)return;const s=R(.55,1.2);put(gi,kg,x,y-.01,z,s,s,s,rnd()*6);cc.setHSL(R(.36,.46),.45,R(.55,.75));gi.setColorAt(kg,cc);hp[kg*3]=x;hp[kg*3+1]=y+.2*s;hp[kg*3+2]=z;kg++},3.2);
  gi.count=kg;scene.add(gi);cullIM(gi,{d1:VD,rad:.4});
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(hp.slice(0,kg*3),3));
  MX.halos=new T.Points(pg,new T.PointsMaterial({map:glowT,size:.55,color:0xa8ffd8,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.34}));MX.halos.frustumCulled=false;scene.add(MX.halos)}
 /* --- pedras com musgo (pequenas) --- */
 {const mats=new T.MeshStandardMaterial({vertexColors:true,roughness:1}),N=[50,80,110][QL],ims=[rockGeo(3,true),rockGeo(8,true),rockGeo(15,true)].map(g=>new T.InstancedMesh(g,mats,N));const ks=[0,0,0];
  grupos(Math.ceil(N/3),3,2.2,22,(i,x,z,y,ci,j)=>{const v=(ci+j)%3,im=ims[v],k=ks[v];if(k>=N)return;const s=Math.pow(rnd(),1.9)*.7+.18;put(im,k,x,y+s*.18,z,s*1.15,s,s,rnd()*6);cc.setHSL(R(.08,.16),.06,R(.62,.95));im.setColorAt(k,cc);
   if(s>.55&&Math.abs(x-pathX(z))>2)circ.push({x,z,r:s*.95});ks[v]++},1.9);
  ims.forEach((im,v)=>{im.count=ks[v];im.castShadow=true;scene.add(im);cullIM(im,{d1:VD*1.5,rad:1.5,keep:28})})}
 /* --- serapilheira e musgo no chão (decalques achatados), mais densos sob as árvores --- */
 {const pg=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),dec=(map,N,smin,smax,y0,op)=>{const m=new T.MeshLambertMaterial({map,alphaTest:op||.3,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexColors:false}),im=new T.InstancedMesh(pg,m,N);let k=0;
   scatter(N,26,(i,x,z,y)=>{const s=R(smin,smax);if(inZona(x,z,0)||k>=N||Math.abs(x-pathX(z))<s*.7+1.2)return;put(im,k,x,y+y0,z,s,1,s,rnd()*6.28);cc.setHSL(R(.06,.16),R(.1,.25),R(.62,1));im.setColorAt(k,cc);k++});
   im.count=k;im.receiveShadow=true;scene.add(im);cullIM(im,{d1:VD*.9,rad:2.4,nearAll:10})};
  dec(TX.litter,[160,260,380][QL],1.2,2.4,.07);dec(TX.moss,[90,150,220][QL],1.4,2.8,.075,.22)}
 /* --- samambaias extras no primeiro plano, junto do caminho (reaproveitam a geometria do game.js) --- */
 if(window.FERN)window.FERN()}

/* =========================================================
   COBERTURA: galhos sobre o caminho, vegetação pendurada, raízes, margens
   ========================================================= */
function cobertura(){
 const barkM=new T.MeshStandardMaterial({color:0x8a6a4a,roughness:1,vertexColors:false}),lm=leafMat(TX.shrub);
 /* galho com folhas: um tubo curvo, dois ramos e cartões de folhas ao longo deles */
 function twig(seed){let s=seed;const rr=()=>(s=s*16807%2147483647)/2147483647,V=(x,y,z)=>new T.Vector3(x,y,z),wood=[],leafP=[];const Lg=2.6+rr()*1.2;
  const main=[V(0,0,0),V(Lg*.35,.22+rr()*.2,(rr()-.5)*.5),V(Lg*.7,.1+rr()*.3,(rr()-.5)*.8),V(Lg,-.15+rr()*.3,(rr()-.5)*.6)];wood.push(MD.tube(main,[.09,.065,.04,.014],{seg:8,rad:5}));
  const sub=[[.45,1],[.65,-1],[.8,1]];sub.forEach(([f,sd])=>{const p0=new T.CatmullRomCurve3(main).getPointAt(f),e=p0.clone().add(V(.5+rr()*.5,.15,sd*(.7+rr()*.5)));wood.push(MD.tube([p0,p0.clone().lerp(e,.5).add(V(0,.1,0)),e],[.03,.02,.008],{seg:5,rad:4}));leafP.push(e)});
  const cv=new T.CatmullRomCurve3(main);for(let i=0;i<5;i++)leafP.push(cv.getPointAt(.45+i*.12));leafP.push(main[3]);
  const lg=[];leafP.forEach((p,i)=>{const c=cardsGeo(seed*7+i,7,.4,.35,.26,.4,{cy:-.05});c.translate(p.x,p.y-.05,p.z);lg.push(c)});
  return{wood:MD.mergeG(wood.map(g=>g.index?g:g)),leaves:MD.mergeG(lg),len:Lg}}
 const tw=[twig(5),twig(13),twig(29)];
 /* escolhe árvores folhosas a até 9 m do caminho e estende um galho em direção a ele, acima da cabeça */
 const N=[34,54,80][QL],byV=[[],[],[]];let tries=0;
 while(tries++<N*14&&byV[0].length+byV[1].length+byV[2].length<N){const t=broad[rnd()*broad.length|0],z=t[1],px0=pathX(z),dx=t[0]-px0;if(z<10||Math.abs(z-28)<4||Math.abs(dx)>7.5||Math.abs(dx)<2.2||inZona(t[0],z,2))continue;
  const v=rnd()*3|0,ang=dx>0?Math.PI:0,sc=t[3]||1,y=t[2]+R(2.7,3.6)*Math.min(sc,1.6);byV[v].push([t[0],y,z+R(-1.2,1.2),ang+R(-.35,.35),R(.9,1.4)*Math.min(sc,1.5)])}
tw.forEach((g,v)=>{const L=byV[v];if(!L.length)return;const n=L.length,mats=new Float32Array(n*16),pos=new Float32Array(n*3);
  L.forEach((q,i)=>{D.position.set(q[0],q[1],q[2]);D.rotation.set(R(-.08,.08),q[3],R(-.1,.1)-.05);D.scale.setScalar(q[4]);D.updateMatrix();D.matrix.toArray(mats,i*16);pos[i*3]=q[0]+Math.cos(q[3])*1.6*q[4];pos[i*3+1]=q[1];pos[i*3+2]=q[2]-Math.sin(q[3])*1.6*q[4]});
  const w=new T.InstancedMesh(g.wood,barkM,n),l=new T.InstancedMesh(g.leaves,lm,n);scene.add(w,l);
  OPT.cullSet({n,pos,rad:4.2,mats,maxD:VD*1.6,nearAll:8,layers:[{mesh:w,d1:VD*1.6},{mesh:l,d1:VD*1.6}]})});
 /* vegetação pendurada nas copas e nos galhos */
 {const NH=[90,150,230][QL],g=new T.PlaneGeometry(.5,1.5,1,4).translate(0,-.75,0),im=new T.InstancedMesh(g,hangMat(TX.vine),NH);let k=0,tries2=0;
  while(k<NH&&tries2++<NH*6){const t=broad[rnd()*broad.length|0],a=R(0,6.28),d=R(1.2,3.2),x=t[0]+Math.cos(a)*d,z=t[1]+Math.sin(a)*d;if(inZona(x,z,0))continue;const s=R(.8,1.8);put(im,k,x,t[2]+R(3.3,5.4),z,s,s*R(.8,1.4),s,rnd()*6.28);cc.setHSL(R(.22,.32),R(.25,.4),R(.5,.85));im.setColorAt(k,cc);k++}
  /* e sob os galhos que cruzam o caminho */
  byV.forEach(L=>L.forEach(q=>{if(k>=NH)return;const f=R(.5,.95),x=q[0]+Math.cos(q[3])*q[4]*2.6*f,z=q[2]-Math.sin(q[3])*q[4]*2.6*f;put(im,k,x,q[1]-.15,z,R(.7,1.2),R(.6,1.1),R(.7,1.2),rnd()*6.28);cc.setHSL(R(.24,.32),R(.25,.4),R(.55,.9));im.setColorAt(k,cc);k++}));
  im.count=k;scene.add(im);cullIM(im,{d1:VD,rad:1.8,nearAll:9})}
 /* raízes que afloram junto às árvores maiores perto do caminho (uma malha por faixa de z) */
 {const V=(x,y,z)=>new T.Vector3(x,y,z),bands=[[],[],[],[]],bm=new T.MeshStandardMaterial({vertexColors:true,roughness:1,map:null});let n=0;
  for(const t of broad){if(n>[26,44,70][QL])break;const z=t[1];if(z<10||Math.abs(z-28)<4||Math.abs(t[0]-pathX(z))>14||inZona(t[0],z,2))continue;n++;
   const cnt=3+(rnd()*3|0);for(let i=0;i<cnt;i++){const sc=t[3]||1,a=rnd()*6.28+i*1.05,L=R(1.3,2.6)*Math.sqrt(sc),r0=R(.12,.2)*Math.sqrt(sc),x=t[0],y=t[2];
    const pts=[V(x+Math.cos(a)*.3*sc,y+.45*sc,z+Math.sin(a)*.3*sc),V(x+Math.cos(a)*L*.45,y+R(.16,.34),z+Math.sin(a)*L*.45),V(x+Math.cos(a)*L,y-.08,z+Math.sin(a)*L)];
    const g=MD.tube(pts,[r0,r0*.6,r0*.18],{seg:5,rad:5}),cl2=new Float32Array(g.attributes.position.count*3),p=g.attributes.position;
    for(let j=0;j<p.count;j++){const up=p.getY(j)>y+.12?1:0,m=up*(.5+.5*rnd());cl2[j*3]=.12*(1-m)+.04*m;cl2[j*3+1]=.09*(1-m)+.08*m;cl2[j*3+2]=.065*(1-m)+.03*m}
    g.setAttribute('color',new T.BufferAttribute(cl2,3));bands[Math.min(3,Math.max(0,(z-8)/20|0))].push(g.toNonIndexed());
    if(L>1.9)circ.push({x:x+Math.cos(a)*L*.5,z:z+Math.sin(a)*L*.5,r:.28})}}
  bands.forEach(b=>{if(!b.length)return;const m=new T.Mesh(MD.mergeG(b),bm);m.castShadow=false;m.receiveShadow=true;scene.add(m)})}
 /* margens do riacho: terra úmida, pedras e seixos; juncos já existem */
 {const g=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),m=new T.MeshLambertMaterial({map:TX.wet,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),N=[60,90,130][QL],im=new T.InstancedMesh(g,m,N);
  let kw=0;for(let i=0;i<N;i++){const side=i%2?1:-1,x=R(-60,60),z=28+side*R(2.2,2.8),sc=R(1.2,2.6);if(Math.abs(x-BX)<2.4)continue;put(im,kw,x,H(x,z)+.05,z,sc,1,sc*R(.5,.9),rnd()*6.28);kw++}
  im.count=kw;  scene.add(im);cullIM(im,{d1:VD*.9,rad:2.5,nearAll:10});
  const rg=rockGeo(41,true),rm=new T.MeshStandardMaterial({vertexColors:true,roughness:1}),NR=[40,70,110][QL],ri=new T.InstancedMesh(rg,rm,NR);
  let kr=0;for(let i=0;i<NR;i++){const side=rnd()<.5?-1:1,x=R(-60,60),z=28+side*R(1.9,2.9),sc=R(.18,.6);if(Math.abs(x-BX)<2.4)continue;const y=Math.max(H(x,z),-.3)+sc*.28;put(ri,kr,x,y,z,sc*1.3,sc,sc,rnd()*6);cc.setHSL(R(.08,.16),.05,R(.65,1));ri.setColorAt(kr,cc);if(sc>.4)circ.push({x,z,r:sc*.7});kr++}
  ri.count=kr;  scene.add(ri);cullIM(ri,{d1:VD*1.2,rad:1.2})}
}

/* =========================================================
   ATMOSFERA: névoa em 1 draw, raios de luz, chuva distante em camadas
   ========================================================= */
const WARM=new THREE.Color(1,.96,.88);let mistMat,shafts=[],rainL=[],mistN=0;
function atmosfera(){
 /* névoa: quadros que sempre olham para a câmera, 1 draw call, sem ordenar */
 {const N=[46,80,120][QL],g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
  const ip=new Float32Array(N*3),isc=new Float32Array(N*3),iph=new Float32Array(N);
  for(let i=0;i<N;i++){const z=R(8,88),x=pathX(z)+R(-26,26),low=rnd()<.7,y=H(x,z)+(low?R(.5,1.8):R(2.5,6));ip.set([x,y,z],i*3);isc.set([R(9,19),low?R(2.6,4.6):R(4,8),R(.55,1)],i*3);iph[i]=R(0,6.28)}
  g.setAttribute('iPos',new T.InstancedBufferAttribute(ip,3));g.setAttribute('iSc',new T.InstancedBufferAttribute(isc,3));g.setAttribute('iPh',new T.InstancedBufferAttribute(iph,1));g.instanceCount=N;
  mistMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.t,map:{value:TX.mist},uCol:{value:new T.Color(.62,.71,.74)},uK:{value:.2}},
   vertexShader:`attribute vec3 iPos;attribute vec3 iSc;attribute float iPh;uniform float uT;varying vec2 vUv;varying float vA;
    void main(){vUv=uv;vec3 wp=iPos+vec3(sin(uT*.05+iPh)*1.8,sin(uT*.07+iPh*2.)*.15,cos(uT*.04+iPh)*1.8);
     vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);wp+=rt*position.x*iSc.x+vec3(0.,1.,0.)*position.y*iSc.y;
     vec4 mv=viewMatrix*vec4(wp,1.);float d=-mv.z;vA=iSc.z*smoothstep(2.,8.,d)*(1.-smoothstep(55.,100.,d));gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform sampler2D map;uniform vec3 uCol;uniform float uK;varying vec2 vUv;varying float vA;void main(){float a=texture2D(map,vUv).a*vA*uK;if(a<.003)discard;gl_FragColor=vec4(uCol,a);}`});
  const m=new T.Mesh(g,mistMat);m.frustumCulled=false;m.renderOrder=3;scene.add(m);mistN=N}
 /* raios de luz atravessando as copas: dois planos cruzados por raio, aditivos, com respiração lenta */
 {const N=[5,10,16][QL],sunDir=new T.Vector3(-18,28,30).normalize(),qt=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),sunDir),mats=[];
  for(let i=0;i<N;i++){const z=R(12,84),side=i%2?1:-1,x=pathX(z)+side*R(2.5,10),w=R(2.4,4.8),h=R(11,15),g=new T.PlaneGeometry(w,h).translate(0,h/2,0),
   mat=new T.MeshBasicMaterial({map:rayT,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,color:0xffe2ae}),grp=new T.Group();
   grp.position.set(x,H(x,z)-.3,z);grp.quaternion.copy(qt);grp.add(new T.Mesh(cross(g),mat));grp.userData={ph:R(0,6.28),k:R(.6,1)};grp.visible=false;scene.add(grp);shafts.push(grp);mats.push(mat)}}
 /* chuva distante: duas cascas cilíndricas com riscos que descem em velocidades diferentes */
 {const mk=(r,h,rep,op,sp)=>{const t=TX.rainfar.clone();t.needsUpdate=true;t.repeat.set(rep[0],rep[1]);const m=new T.Mesh(new T.CylinderGeometry(r,r,h,22,1,true),new T.MeshBasicMaterial({map:t,transparent:true,opacity:op,depthWrite:false,side:T.BackSide,fog:false,color:0xd0e0ea}));m.frustumCulled=false;m.renderOrder=2;scene.add(m);rainL.push({m,t,sp,h,op});return m};
  mk(8,14,[5,1.3],.22,2.8);mk(22,26,[9,1.6],.16,2.0);if(QL>0)mk(40,40,[14,2],.1,1.5)}
}
function atualizar(dt,tt){
 const out=!inside(),cx=cam.position.x,cz=cam.position.z;
 if(mistMat){mistMat.uniforms.uCol.value.copy(scene.fog.color).lerp(WARM,.18+.1*rev);mistMat.uniforms.uK.value=.17+.06*Math.sin(tt*.05)+fogPulseK()}
 shafts.forEach((g,i)=>{const d=Math.hypot(g.position.x-cx,g.position.z-cz),u=g.userData,vis=out&&rev>.02&&d<75&&d>1;g.visible=vis;if(!vis)return;
  const br=.5+.5*Math.sin(tt*.22+u.ph),f=OPTsm(2.5,9,d)*(1-OPTsm(40,75,d)),o=rev*u.k*(.045+.075*br)*f;g.children[0].material.opacity=o});
 rainL.forEach((l,i)=>{l.m.visible=out;if(!out)return;l.m.position.set(cx,gy-.5+l.h/2,cz);l.t.offset.y-=dt*l.sp;l.t.offset.x+=dt*.03;l.m.material.opacity=l.op*clamp(rainK,.45,1.4)})}
const OPTsm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const fogPulseK=()=>Math.min(.15,fogPulse*7);

/* zonas de pontos de interesse onde árvores e vegetação grande não nascem */
const ZONAS=[{x:-26,z:64,r:9},{x:-17,z:21.5,r:5.5},{x:8,z:54,r:5.5}];
/* trilha até a clareira: ponto em t (0..1) e zonas ao longo dela para que árvores e arbustos não a fechem */
function trilha(t){const z=62+t*2+Math.sin(t*4)*1.6,x0=Math.sin(62*.07)*4+Math.sin(62*.19)*1.2-1.3,x=x0+(-26+4.5-x0)*t+Math.sin(t*3.2)*1.6;return[x,z]}
for(let i=0;i<=16;i++){const p=trilha(i/16);ZONAS.push({x:p[0],z:p[1],r:i<2?1.2:2.3})}
function zona(x,z,r){ZONAS.push({x,z,r});return ZONAS[ZONAS.length-1]}
function inZona(x,z,pad){for(const q of ZONAS)if(Math.hypot(x-q.x,z-q.z)<q.r+(pad||0))return true;return false}

return{cross,trilha,kit,cluster,shaft,texturas,vegetacao,cobertura,atmosfera,atualizar,zona,inZona,ZONAS,TX,rockGeo,cardsGeo,mushGeo,leafMat,hangMat,halos:null}})();
