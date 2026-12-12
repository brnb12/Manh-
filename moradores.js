/* =========================================================
   MORADORES.JS — o homem e o bebê agora vivem a manhã de chuva:
   personagens estilizados (bonequinhos de livro ilustrado, sem rosto
   realista) que andam pela casa, abrem portas, olham para a pessoa que
   joga e param para cumprimentar.
   - Caminhos: grade de navegação montada a partir dos colisores reais
     da casa (cols/circ), A* + suavização; sem mexer em nenhum objeto.
   - Cada personagem tem poucas malhas (membros fundidos, cor por vértice).
   Carrega depois do game.js (usa scene, cols, circ, doors, inter, anims, say, px, pz).
   ========================================================= */
const MOR=(function(){
const T=THREE,PI=Math.PI;
const lin=h=>new T.Color(h).convertSRGBToLinear();
const M4=new T.Matrix4(),Q4=new T.Quaternion(),E4=new T.Euler(),P4=new T.Vector3(),S4=new T.Vector3();
/* peças com cor por vértice */
function paint(g,hex){const c=lin(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new T.BufferAttribute(a,3));return g}
function xf(g,x,y,z,sx,sy,sz,rx,ry,rz){E4.set(rx||0,ry||0,rz||0);Q4.setFromEuler(E4);P4.set(x||0,y||0,z||0);S4.set(sx==null?1:sx,sy==null?(sx==null?1:sx):sy,sz==null?(sx==null?1:sx):sz);M4.compose(P4,Q4,S4);g.applyMatrix4(M4);return g}
const ball=(r,hex,x,y,z,sx,sy,sz,rx,ry,rz,ws,hs)=>xf(paint(new T.SphereGeometry(r,ws||14,hs||10),hex),x,y,z,sx,sy,sz,rx,ry,rz);
const tube=(rt,rb,h,hex,x,y,z,sx,sy,sz,rx,ry,rz)=>xf(paint(new T.CylinderGeometry(rt,rb,h,12),hex),x,y,z,sx,sy,sz,rx,ry,rz);
const mergeP=l=>MD.mergeG(l);
const MAT=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:0,emissive:0x2b1d14,emissiveIntensity:.14});
const mesh=(g)=>{const m=new T.Mesh(g,MAT);m.castShadow=false;m.receiveShadow=false;return m};

/* ---------- construção do boneco ----------
   frente = +z, origem nos pés. Todas as medidas em metros (antes da escala). */
function boneco(c){
 const G=new T.Group(),H=c.headR,legH=c.legH,TY=c.torsoRy,hipY=legH,neckY=hipY+TY*2*.92;
 /* pernas: pivô no quadril */
 const mkLeg=s=>{const p=new T.Group();p.position.set(s*c.hipX,hipY,0);
  p.add(mesh(mergeP([tube(c.legR,c.legR*.9,legH*.92,c.pants,0,-legH*.46,0),ball(c.legR*1.35,c.shoe,0,-legH+c.legR*.7,c.legR*.9,1,.62,1.5)])));G.add(p);return p};
 const legL=mkLeg(-1),legR=mkLeg(1);
 /* tronco (grupo que respira) */
 const body=new T.Group();body.position.y=hipY;G.add(body);
 const tg=[ball(1,c.top,0,TY*.95,0,c.torsoRx,TY,c.torsoRz,0,0,0,16,12),
  ball(1,c.pants,0,TY*.12,0,c.torsoRx*.95,TY*.34,c.torsoRz*.95,0,0,0,14,8)];
 if(c.collar)tg.push(xf(paint(new T.TorusGeometry(c.torsoRx*.46,c.torsoRx*.11,8,16),c.collar),0,TY*1.86,0,1,1,1,PI/2,0,0));
 if(c.band)tg.push(xf(paint(new T.TorusGeometry(c.torsoRx*.98,c.torsoRx*.06,6,18),c.band),0,TY*.82,0,1,1,c.torsoRz/c.torsoRx*1.02,PI/2,0,0));
 if(c.diaper)tg.push(ball(1,c.diaper,0,TY*.02,-c.torsoRz*.45,c.torsoRx*.9,TY*.42,c.torsoRz*.8,0,0,0,12,8));
 body.add(mesh(mergeP(tg)));body.position.y=hipY-TY*.02;
 /* braços: pivô no ombro */
 const mkArm=s=>{const p=new T.Group();p.position.set(s*(c.torsoRx+c.armR*.55),hipY+TY*1.7,0);
  p.add(mesh(mergeP([tube(c.armR,c.armR*.88,c.armL,c.top,0,-c.armL*.48,0),ball(c.armR*1.28,c.skin,0,-c.armL-c.armR*.2,0,1,1,1,0,0,0,10,8)])));p.rotation.z=s*.1;G.add(p);return p};
 const armL=mkArm(-1),armR=mkArm(1);
 /* cabeça */
 const head=new T.Group();head.position.set(0,neckY+H*.74,0);G.add(head);
 const hg=[ball(H,c.skin,0,0,0,1,.95,.98,0,0,0,22,16)];
 hg.push(ball(H*.16,c.skin,-H*.97,-H*.04,0,1,1.25,.7),ball(H*.16,c.skin,H*.97,-H*.04,0,1,1.25,.7));
 const sz=(x,y)=>H*.98*Math.sqrt(Math.max(0,1-(x*x)/(H*H)-(y*y)/(H*H*.9)));
 /* olhos grandes, simples e brilhantes; bochechas; sorriso */
 [-1,1].forEach(s=>{const ex=s*H*.34,ey=-H*.02,ez=sz(ex,ey);
  hg.push(ball(H*.115,0x2a1c17,ex,ey,ez-H*.04,1,1.32,.5,0,0,0,12,8),ball(H*.042,0xffffff,ex+s*-H*.03,ey+H*.07,ez+H*.012,1,1,.6,0,0,0,6,5),ball(H*.02,0xffffff,ex+s*H*.04,ey-H*.05,ez+H*.008,1,1,.6,0,0,0,5,4));
  const cx=s*H*.5,cy=-H*.26;hg.push(ball(H*.15,c.cheek,cx,cy,sz(cx,cy)-H*.05,1.1,.72,.45,0,0,0,10,6));
  const bx=s*H*.34,by=H*.28;hg.push(xf(paint(new T.CylinderGeometry(H*.026,H*.026,H*.2,6),c.hairC),bx,by,sz(bx,by)-H*.03,1,1,1,0,0,PI/2+s*-.18))});
 hg.push(ball(H*.075,c.skin,0,-H*.2,sz(0,-H*.2)+H*.01,1,.9,.8,0,0,0,8,6));
 hg.push(xf(paint(new T.TorusGeometry(H*.15,H*.024,6,12,PI),0x8a3f3a),0,-H*.34,sz(0,-H*.34)-H*.02,1,.9,1,0,0,PI));
 /* cabelo */
 if(c.hair=='man'){
  hg.push(xf(paint(new T.SphereGeometry(H*1.07,20,12,0,PI*2,0,PI*.56),c.hairC),0,H*.03,-H*.05,1,.98,1,-.28,0,0));
  hg.push(ball(H*.5,c.hairC,0,-H*.02,-H*.55,1,1,.75,0,0,0,12,8));
  [[-.5,.78,.12,.6],[0,.9,.14,.7],[.5,.8,.1,-.5],[.24,.97,-.05,.4]].forEach(f=>hg.push(ball(H*.26,c.hairC,f[0]*H,f[1]*H,H*.0+f[2]*H*1.6,1,.8,1.1,f[3]*.2,0,f[3]*.5,8,6)));
 }else{
  hg.push(xf(paint(new T.SphereGeometry(H*1.04,18,10,0,PI*2,0,PI*.36),c.hairC),0,H*.06,-H*.03,1,.9,1,-.2,0,0));
  hg.push(ball(H*.15,c.hairC,0,H*1.02,H*.1,1,1.8,1,.5,0,0,8,6),ball(H*.1,c.hairC,H*.16,H*.98,H*.12,1,1.6,1,.6,0,.5,8,6))}
 head.add(mesh(mergeP(hg)));
 /* sombra suave no chão */
 const sh=new T.Mesh(new T.CircleGeometry(c.shadow,18).rotateX(-PI/2),SHM);sh.position.y=.012;sh.renderOrder=2;G.add(sh);
 return{g:G,body,head,legL,legR,armL,armR,sh,TY,H,neckY};
}
const SHM=new T.MeshBasicMaterial({map:(()=>{const k=document.createElement('canvas');k.width=k.height=64;const g=k.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(20,12,8,.34)');r.addColorStop(1,'rgba(20,12,8,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(k)})(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,fog:true});

/* ---------- grade de navegação (a partir dos colisores reais) ---------- */
const GX0=-6.9,GX1=6.9,GZ0=-5.9,GZ1=5.9,CS=.12,NX=Math.ceil((GX1-GX0)/CS),NZ=Math.ceil((GZ1-GZ0)/CS),RAD=.27;
let blocked=null,reach=null;
const ci=x=>Math.floor((x-GX0)/CS),ck=z=>Math.floor((z-GZ0)/CS),cx=i=>GX0+(i+.5)*CS,cz=k=>GZ0+(k+.5)*CS;
function buildGrid(){blocked=new Uint8Array(NX*NZ);const dc=new Set(doors.map(d=>d.col));
 for(let k=0;k<NZ;k++)for(let i=0;i<NX;i++){const x=cx(i),z=cz(k);let b=0;
  for(const c of cols){if(c.on===false||dc.has(c))continue;const nx=Math.min(Math.max(x,c.a),c.b),nz=Math.min(Math.max(z,c.c),c.d);if(Math.hypot(x-nx,z-nz)<RAD){b=1;break}}
  if(!b)for(const t of circ){if(Math.hypot(x-t.x,z-t.z)<t.r+RAD){b=1;break}}
  blocked[k*NX+i]=b}}
const free=(x,z)=>{const i=ci(x),k=ck(z);return i>=0&&k>=0&&i<NX&&k<NZ&&!blocked[k*NX+i]};
function snap(x,z,max){if(free(x,z))return[x,z];for(let r=1;r<=(max||14);r++){let best=null,bd=1e9;for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){if(Math.max(Math.abs(a),Math.abs(b))!=r)continue;const xx=x+a*CS,zz=z+b*CS;if(free(xx,zz)){const d=a*a+b*b;if(d<bd){bd=d;best=[xx,zz]}}}if(best)return best}return null}
function bfs(x,z){const s=snap(x,z);if(!s)return null;const R=new Uint8Array(NX*NZ),q=[ck(s[1])*NX+ci(s[0])];R[q[0]]=1;
 for(let h=0;h<q.length;h++){const id=q[h],i=id%NX,k=(id/NX)|0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const ii=i+a,kk=k+b;if(ii<0||kk<0||ii>=NX||kk>=NZ)continue;const j=kk*NX+ii;if(R[j]||blocked[j])continue;if(a&&b&&(blocked[k*NX+ii]||blocked[kk*NX+i]))continue;R[j]=1;q.push(j)}}return R}
const okReach=(x,z)=>{const i=ci(x),k=ck(z);return reach&&i>=0&&k>=0&&i<NX&&k<NZ&&reach[k*NX+i]};
function los(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.06);for(let s=0;s<=n;s++){const t=s/n;if(!free(ax+(bx-ax)*t,az+(bz-az)*t))return false}return true}
/* A* com heap binário */
function astar(ax,az,bx,bz){const s=snap(ax,az),e=snap(bx,bz);if(!s||!e)return null;const S=ck(s[1])*NX+ci(s[0]),E=ck(e[1])*NX+ci(e[0]);
 const g=new Float32Array(NX*NZ).fill(1e9),from=new Int32Array(NX*NZ).fill(-1),done=new Uint8Array(NX*NZ),hp=[],ei=E%NX,ek=(E/NX)|0;
 const hf=(i,k)=>{const dx=Math.abs(i-ei),dz=Math.abs(k-ek);return(dx+dz)+(1.414-2)*Math.min(dx,dz)};
 const push=(f,id)=>{hp.push([f,id]);let c=hp.length-1;while(c>0){const p=(c-1)>>1;if(hp[p][0]<=hp[c][0])break;[hp[p],hp[c]]=[hp[c],hp[p]];c=p}};
 const pop=()=>{const top=hp[0],last=hp.pop();if(hp.length){hp[0]=last;let c=0;for(;;){let l=c*2+1,r=l+1,m=c;if(l<hp.length&&hp[l][0]<hp[m][0])m=l;if(r<hp.length&&hp[r][0]<hp[m][0])m=r;if(m==c)break;[hp[m],hp[c]]=[hp[c],hp[m]];c=m}}return top};
 g[S]=0;push(hf(S%NX,(S/NX)|0),S);
 while(hp.length){const id=pop()[1];if(done[id])continue;done[id]=1;if(id==E)break;const i=id%NX,k=(id/NX)|0;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const ii=i+a,kk=k+b;if(ii<0||kk<0||ii>=NX||kk>=NZ)continue;const j=kk*NX+ii;if(blocked[j]||done[j])continue;if(a&&b&&(blocked[k*NX+ii]||blocked[kk*NX+i]))continue;
   const ng=g[id]+(a&&b?1.414:1);if(ng<g[j]){g[j]=ng;from[j]=id;push(ng+hf(ii,kk),j)}}}
 if(from[E]<0&&S!=E)return null;
 const raw=[];for(let id=E;id>=0;id=from[id])raw.push([cx(id%NX),cz((id/NX)|0)]);raw.reverse();
 /* suaviza: pula pontos enquanto houver linha livre */
 const out=[];let a=0;while(a<raw.length-1){let b=raw.length-1;while(b>a+1&&!los(raw[a][0],raw[a][1],raw[b][0],raw[b][1]))b--;out.push(raw[b]);a=b}
  if(out.length&&!los(ax,az,out[0][0],out[0][1]))out.unshift(raw[0]);
 return out}

/* ---------- comportamento ---------- */
const GOALS=[[-1,3.6],[2.2,3.2],[-4.2,2.4],[4.6,4.6],[-4.5,4.8],[.9,1.2],[3.2,-1.1],[3.4,-3.6],[1.8,-4.6],[5.2,-4.8],[6,-1.2],[-5.8,-1.4],[-3.6,-2.2],[-1.4,-3.3],[-.8,-1],[-5.5,-4.6],[4.5,1.5],[-2.2,5]];
const rr=(a,b)=>a+Math.random()*(b-a);
const ang=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a};
const LINES={man:['Ele sorri, ainda de pantufa: “Bom dia! Dormiu bem?”','“Essa chuva não para… vai ser um sábado de ficar em casa.”','Ele cochicha: “Se for ao bosque, leve um casaco.”','“Tem pão quentinho se você quiser.”'],
 baby:['O bebê dá uma risadinha e bate palminhas.','Ele estende os bracinhos: “aaah!”','Dois passinhos tortos, e ele abraça a sua perna.','Ele aponta para a janela: “ua, ua!” (chuva).']};
function criar(cfg){
 const B=boneco(cfg.look);B.g.scale.setScalar(cfg.scale);scene.add(B.g);
 const N={B,x:0,z:0,rot:0,v:0,mode:'idle',t:rr(1,3),path:[],cool:0,stuck:0,ph:rr(0,6),line:0,look:0,wave:0,kind:cfg.kind,sp:cfg.speed,stride:cfg.stride,circ:{x:0,z:0,r:cfg.r}};
 return N}
const man=criar({kind:'man',scale:.93,speed:.82,stride:5.4,r:.28,look:{headR:.25,legH:.5,legR:.075,hipX:.09,torsoRx:.19,torsoRy:.27,torsoRz:.15,armR:.05,armL:.36,skin:0xf1bf9f,cheek:0xf29a94,hairC:0x5a3a24,hair:'man',top:0x79aea7,collar:0xf4ead3,band:0xe9c98a,pants:0x6f86a6,shoe:0x8a5a3a,shadow:.34}});
const baby=criar({kind:'baby',scale:.64,speed:.5,stride:7.2,r:.2,look:{headR:.29,legH:.2,legR:.07,hipX:.085,torsoRx:.2,torsoRy:.2,torsoRz:.17,armR:.055,armL:.2,skin:0xf6cdb5,cheek:0xf5a3a0,hairC:0x8a5a36,hair:'baby',top:0xf9e6a6,collar:0xffffff,pants:0xf9e6a6,diaper:0xfff6e4,shoe:0xffffff,shadow:.3}});
const NPC=[man,baby];

function entrarCasa(N,x,z){const s=snap(x,z,30)||[0,0];N.x=s[0];N.z=s[1];N.circ.x=N.x;N.circ.z=N.z}
function escolher(N){
 const other=N===man?baby:man;let g=null;
 if(N===baby&&Math.random()<.5){const a=Math.random()*6.28,s=snap(other.x+Math.cos(a)*.95,other.z+Math.sin(a)*.95,10);if(s&&okReach(s[0],s[1]))g=s}
 if(!g){const L=GOALS.map(p=>snap(p[0],p[1],8)).filter(p=>p&&okReach(p[0],p[1])&&Math.hypot(p[0]-N.x,p[1]-N.z)>2.2&&Math.hypot(p[0]-other.x,p[1]-other.z)>.9);if(L.length)g=L[Math.random()*L.length|0]}
 if(!g)return false;const p=astar(N.x,N.z,g[0],g[1]);if(!p||!p.length)return false;N.path=p;N.mode='walk';N.stuck=0;return true}
function abrirPortas(N){for(const d of doors){if(d.open||d.pv.position.z>5)continue;const dx=d.pv.position.x+.5-N.x,dz=d.pv.position.z-N.z;if(Math.hypot(dx,dz)<1.35){d.open=true;d.tgt=-1.6;d.col.on=false}}}

let last=0,ready=false;
function passo(N,dt,t){
 const B=N.B,dxp=px-N.x,dzp=pz-N.z,dp=Math.hypot(dxp,dzp);
 N.cool=Math.max(0,N.cool-dt);
 /* cumprimentar quando a pessoa chega perto */
 if(N.mode!='greet'&&dp<1.55&&N.cool<=0){N.mode='greet';N.t=rr(3.2,4.6);N.wave=1}
 if(N.mode=='greet'){N.t-=dt;N.v+=(0-N.v)*Math.min(1,dt*6);const a=ang(Math.atan2(dxp,dzp)-N.rot);N.rot+=a*Math.min(1,dt*4);
  if(N.t<=0||dp>2.6){N.mode='idle';N.t=rr(.8,2);N.cool=9;N.wave=0}}
 else if(N.mode=='idle'){N.t-=dt;N.v+=(0-N.v)*Math.min(1,dt*7);if(N.t<=0){if(!escolher(N))N.t=rr(1,2.5)}}
 else if(N.mode=='walk'){
  const w=N.path[0];let dx=w[0]-N.x,dz=w[1]-N.z,d=Math.hypot(dx,dz);
  abrirPortas(N);
  if(d<.1){N.path.shift();if(!N.path.length){N.mode='idle';N.t=N.kind=='baby'?rr(2,5):rr(3.5,8)}}
  else{
   const ta=Math.atan2(dx,dz),da=ang(ta-N.rot);N.rot+=da*Math.min(1,dt*(N.kind=='baby'?5:6));
   /* espera se a pessoa estiver bem na frente */
   const front=dp<.85&&Math.abs(ang(Math.atan2(dxp,dzp)-N.rot))<1.1;
   const tv=front?0:N.sp*(Math.abs(da)>1.2?.3:1);N.v+=(tv-N.v)*Math.min(1,dt*4);
   const nx=N.x+Math.sin(N.rot)*N.v*dt,nz=N.z+Math.cos(N.rot)*N.v*dt;
   let moved=true;
   if(free(nx,nz)||!free(N.x,N.z)){N.x=nx;N.z=nz}else if(free(nx,N.z))N.x=nx;else if(free(N.x,nz))N.z=nz;else moved=false;
   if(front||N.v<.05||!moved)N.stuck+=dt;else N.stuck=Math.max(0,N.stuck-dt*2);
   if(N.stuck>3.5){N.mode='idle';N.t=rr(.5,1.5);N.path=[];N.stuck=0}}}
 N.circ.x=N.x;N.circ.z=N.z;
 /* pose e animação */
 const spd=N.v/N.sp,ph=t*N.stride+N.ph,sw=Math.sin(ph)*.62*spd,sw2=Math.sin(ph+PI)*.62*spd;
 B.legL.rotation.x=sw;B.legR.rotation.x=sw2;
 B.armL.rotation.x=sw2*.8;B.armR.rotation.x=sw*.8;
 const bob=Math.abs(Math.sin(ph))*.022*spd+Math.sin(t*1.6+N.ph)*.004;
 B.g.position.set(N.x,.03+bob,N.z);B.g.rotation.y=N.rot;B.g.rotation.z=Math.sin(ph)*(N.kind=='baby'?.1:.045)*spd;
 B.body.scale.y=1+Math.sin(t*1.7+N.ph)*.012;
 const lookP=N.mode=='greet'?1:0;N.look+=(lookP-N.look)*Math.min(1,dt*4);
 B.head.rotation.y=Math.sin(t*.55+N.ph)*.32*(1-N.look)*(N.mode=='idle'?1:.25);B.head.rotation.x=.05+Math.sin(t*1.1+N.ph)*.03+N.look*-.05;
 /* aceno */
 if(N.mode=='greet'){B.armR.rotation.x=-2.3;B.armR.rotation.z=-.25+Math.sin(t*9)*.35}else B.armR.rotation.z=.1;
 B.g.visible=Math.hypot(px-N.x,pz-N.z)<45}

function init(){
 buildGrid();
 reach=bfs(2.6,-2.8);
 if(!reach)return;
 entrarCasa(man,2.6,-2.8);entrarCasa(baby,1.2,3.4);
 NPC.forEach(N=>{circ.push(N.circ);N.rot=rr(0,6.28)});
 man.t=2;baby.t=.8;
 inter.push({get x(){return man.x},get z(){return man.z},r:2.1,label:()=>'Conversar',act:()=>{say(LINES.man[man.line++%LINES.man.length],5200)}});
 inter.push({get x(){return baby.x},get z(){return baby.z},r:1.9,label:()=>'Brincar com o bebê',act:()=>{say(LINES.baby[baby.line++%LINES.baby.length],4600)}});
 anims.push(t=>{if(!ready){last=t;ready=true}const dt=Math.min(.05,Math.max(0,t-last));last=t;if(dt>0)NPC.forEach(N=>passo(N,dt,t))});
}
init();
return{man,baby,init,free,okReach}
})();
