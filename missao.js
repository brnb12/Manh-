/* =========================================================
   MISSAO.JS — 5 objetivos, mapa de papel, buquê e a caixa que cai do céu com a carta
   Chamado pelo game.js:  MS.init() (antes de LCS.init), MS.update(dt,tt), MS.camera(dt),
                          MS.warmAt(cam)/warmEnd(), MS.block(), MS.evento('arvore')
   O texto da carta fica em carta.js.
   Progresso salvo no navegador (chave mdc_prog). Para recomeçar: abra com ?novo
   ========================================================= */
const MS=(function(){
const T=THREE;
const V3=(x,y,z)=>new T.Vector3(x,y,z);
const MT=new T.Matrix4(),EU=new T.Euler(),QU=new T.Quaternion();
const SM=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
const SMF=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,depthTest:false});   // buquê na mão: sempre por cima
const KEY='mdc_prog',C0={x:-26,z:64},TREE={x:7,z:54};
const NOMES=['Pegar o mapa no aparador da entrada','Soltar uma folha no riacho, de cima da ponte','Colher 3 flores do bosque','Descobrir o segredo da árvore gigante','Levar o buquê à clareira escondida'];
let done=[0,0,0,0,0],flores=0,temMapa=false,lido=false,caixaPos=null;
let el={},mapaAberto=false,cartaAberta=false,hudOn=false,tIni=0;
let arrows=[],mapaMesh,flowers=[],held=[],groundBq,beam,beamSpr,leaf=null,box=null,pts=null,shake=0,aim=0;
let warmSave=null,temFolha=false,folhas=[],heldLeaf=null,heldK=0,fly=[],tosses=[],rings=[],throwK=0,floresVis=0,heldPop=0;

/* ---------- utilidades de geometria (cores de vértice em linear, como no resto do jogo) ---------- */
function vc(g,hex,jit){const c=new T.Color(hex).convertSRGBToLinear(),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){const j=jit?1+(rnd()-.5)*jit:1;a[i*3]=c.r*j;a[i*3+1]=c.g*j;a[i*3+2]=c.b*j}g.setAttribute('color',new T.BufferAttribute(a,3));return g}
function put3(g,x,y,z,rx,ry,rz,sx,sy,sz){EU.set(rx||0,ry||0,rz||0);QU.setFromEuler(EU);MT.compose(V3(x,y,z),QU,V3(sx==null?1:sx,sy==null?(sx==null?1:sx):sy,sz==null?(sx==null?1:sx):sz));return g.clone().applyMatrix4(MT)}
const ni=g=>g.index?g.toNonIndexed():g;
const bx=(w,h,d,hex,x,y,z,ry,jit)=>put3(vc(new T.BoxGeometry(w,h,d),hex,jit==null?.1:jit),x,y,z,0,ry||0,0);
const merge=list=>MD.mergeG(list.map(ni));
function flor(cx,cy,cz,h,pet,ctr,ry){const g=[];
 g.push(put3(vc(new T.CylinderGeometry(.007,.011,h,4),0x3f6a34,.2),cx,cy+h/2,cz));
 g.push(put3(vc(new T.SphereGeometry(.05,5,3),0x4b7a3a,.2),cx+.035,cy+h*.35,cz,0,0,-.5,1,.2,.45));
 for(let i=0;i<6;i++){const a=i/6*6.283+(ry||0);g.push(put3(vc(new T.SphereGeometry(.05,5,4),pet,.1),cx+Math.cos(a)*.055,cy+h,cz+Math.sin(a)*.055,0,-a,0,1.05,.35,.6))}
 g.push(put3(vc(new T.SphereGeometry(.032,6,4),ctr),cx,cy+h+.014,cz,0,0,0,1,.8,1));return g}
const PAL=[[0xf4ecd6,0xd9a441],[0xeab6ae,0xf3d9a0],[0xbdb6e6,0xf3d9a0]];
const ang=(a)=>{while(a>Math.PI)a-=6.283185;while(a<-Math.PI)a+=6.283185;return a};
const pr=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}};
const salvar=()=>{try{localStorage.setItem(KEY,JSON.stringify({d:done,f:flores,c:caixaPos,l:lido?1:0}))}catch(e){}};
function ping(f,d,v){try{if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v||.05,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+(d||1.2));o.connect(g);g.connect(master);o.start(t);o.stop(t+(d||1.2)+.05)}catch(e){}}
const acorde=()=>{[660,880,1175].forEach((f,i)=>setTimeout(()=>ping(f,1.6,.05),i*140))};
const gradTex=()=>{const c=document.createElement('canvas');c.width=4;c.height=128;const g=c.getContext('2d'),r=g.createLinearGradient(0,0,0,128);r.addColorStop(0,'rgba(255,205,120,0)');r.addColorStop(.6,'rgba(255,205,120,.25)');r.addColorStop(1,'rgba(255,214,140,.75)');g.fillStyle=r;g.fillRect(0,0,4,128);return new T.CanvasTexture(c)};

/* ---------- estado dos objetivos ---------- */
const atual=()=>{for(let i=0;i<5;i++)if(!done[i])return i;return 5};
const prontoFinal=()=>done[0]&&done[1]&&done[2]&&done[3]&&!done[4];
function textoHud(){const a=atual();if(a==1&&!(temFolha||flores>0))return'Pegar uma folha e soltá-la no riacho';if(a<5)return a==2?`Colher 3 flores do bosque (${flores}/3)`:NOMES[a];return lido?'Tudo pronto':'Abrir o baú que caiu do céu'}
const DICAS=['Siga a seta dourada até o aparador da entrada e pegue o mapa.','Siga a seta até a ponte do riacho e toque em Soltar uma folha.','Siga as setas: as flores do bosque brilham de leve. Chegue perto e toque em Colher.','Siga a seta até a árvore gigante e toque nela (ou espie o oco).','Leve o buquê até a seta, na clareira escondida, e deixe no chão.'],ALVN=['Mapa','Ponte','Flor','Árvore gigante','Clareira','Baú'];
const dica=()=>{const a=atual();if(a==1&&!(temFolha||flores>0))return'Pegue uma folha dourada caída na trilha, antes da ponte. Siga a seta.';return a<5?DICAS[a]:(lido?'':'Siga a seta até o baú, toque em Abrir o baú e leia a carta.')};
function toast(t){const e=el.toast;e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3600)}
function concluir(i,msg,ms){if(done[i])return;done[i]=1;acorde();salvar();toast('✓ '+(i==2?'Buquê completo':NOMES[i]));if(msg)say(msg,ms||6500);hud()}
function hud(){if(!el.hud)return;const a=atual();el.n.textContent=a<5?`Objetivo ${a+1} de 5`:(lido?'Objetivos concluídos':'Quase lá');el.t.textContent=textoHud();if(el.h)el.h.textContent=dica();
 el.dots.forEach((d,i)=>d.className=done[i]?'on':(i==a?'cur':''));el.hud.classList.toggle('mapa',temMapa);el.btn.style.display=temMapa?'flex':'none';
 el.hud.classList.add('pulse');setTimeout(()=>el.hud.classList.remove('pulse'),900)}

/* ---------- interface ---------- */
function mkUI(){const d=document,mk=(t,id,cls,p)=>{const e=d.createElement(t);if(id)e.id=id;if(cls)e.className=cls;(p||d.body).appendChild(e);return e};
 el.hud=mk('div','obj');el.n=mk('div',null,'n',el.hud);el.t=mk('div',null,'t',el.hud);el.h=mk('div',null,'h',el.hud);
 el.guia=mk('div',null,'guia',el.hud);el.gA=mk('div',null,'a',el.guia);el.gA.textContent='➤';el.gT=mk('div',null,'g',el.guia);const dd=mk('div',null,'dots',el.hud);el.dots=[0,1,2,3,4].map(()=>mk('i',null,'',dd));
 el.hud.onclick=()=>{if(temMapa)abrirMapa(true)};
 el.btn=mk('button','mapBtn');el.btn.textContent='Mapa';el.btn.onclick=e=>{e.stopPropagation();abrirMapa(!mapaAberto)};
 el.toast=mk('div','toast');
 /* mapa */
 el.ov=mk('div','mapOv','ov');const card=mk('div',null,'mcard',el.ov);el.cv=mk('canvas','mapCv',null,card);el.cv.width=520;el.cv.height=1020;
 el.leg=mk('div',null,'leg',card);el.legT=mk('h3',null,'',el.leg);el.legT.textContent='Objetivos';el.legL=mk('ol',null,'',el.leg);for(let i=0;i<5;i++)mk('li',null,'',el.legL);
 const fx=mk('button',null,'fecha',card);fx.textContent='×';fx.onclick=()=>abrirMapa(false);el.ov.addEventListener('pointerdown',e=>{if(e.target===el.ov)abrirMapa(false)});
 /* carta */
 el.carta=mk('div','carta','ov');const pp=mk('div',null,'papel',el.carta);el.cTit=mk('h2',null,'',pp);el.cCorpo=mk('div',null,'corpo',pp);el.cAss=mk('p',null,'ass',pp);const cf=mk('button',null,'cfecha',pp);cf.textContent='Fechar';cf.onclick=fecharCarta;
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!started)return;if(k=='m'&&temMapa&&!cartaAberta)abrirMapa(!mapaAberto);else if(k=='escape'){abrirMapa(false);fecharCarta()}})}
function abrirMapa(v){if(v&&(!temMapa||cartaAberta))return;mapaAberto=v;el.ov.classList.toggle('on',v);if(v){legenda();desenhar(0)}}
function legenda(){const a=atual();[...el.legL.children].forEach((li,i)=>{li.textContent=(i==2?`Colher 3 flores do bosque (${flores}/3)`:NOMES[i]);li.className=done[i]?'ok':(i==a?'cur':'')})}
function abrirCarta(){const c=typeof CARTA!='undefined'?CARTA:{titulo:'',corpo:[''],assinatura:''};el.cTit.textContent=c.titulo||'';el.cTit.style.display=c.titulo?'':'none';el.cCorpo.textContent='';
 (c.corpo||[]).forEach(t=>{const p=document.createElement('p');String(t).split('\n').forEach((l,i)=>{if(i)p.appendChild(document.createElement('br'));p.appendChild(document.createTextNode(l))});el.cCorpo.appendChild(p)});el.cAss.textContent=c.assinatura||'';
 cartaAberta=true;mapaAberto=false;el.ov.classList.remove('on');el.carta.classList.add('on');el.carta.scrollTop=0}
function fecharCarta(){if(!cartaAberta)return;cartaAberta=false;el.carta.classList.remove('on');if(!lido){lido=true;salvar();hud();acorde();setTimeout(()=>{el.hud.classList.add('fim')},5000);say('A chuva continua lá fora, e a caixa fica aqui, caso você queira reler.',7500)}}

/* ---------- desenho do mapa ---------- */
const WX0=14,WX1=-38,WZ0=-12,WZ1=90,MW=520,MH=1020;      // x invertido: o que está à direita de quem olha para o bosque fica à direita no papel
const mx=x=>(WX0-x)/(WX0-WX1)*MW,my=z=>MH-(z-WZ0)/(WZ1-WZ0)*MH;
let mapaBase=null;
function baseMapa(){const c=document.createElement('canvas');c.width=520;c.height=1020;const g=c.getContext('2d');
 const bg=g.createLinearGradient(0,0,520,1020);bg.addColorStop(0,'#efe3c4');bg.addColorStop(.5,'#e6d6b0');bg.addColorStop(1,'#d9c598');g.fillStyle=bg;g.fillRect(0,0,520,1020);
 let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;
 for(let i=0;i<1400;i++){g.fillStyle=`rgba(110,84,50,${r()*.06})`;g.fillRect(r()*520,r()*1020,1+r()*2,1+r()*2)}
 /* manchas verdes de mata */
 g.fillStyle='rgba(88,120,70,.13)';for(let i=0;i<60;i++){g.beginPath();g.ellipse(r()*520,r()*900,28+r()*50,20+r()*40,r()*3,0,6.3);g.fill()}
 /* riacho */
 g.fillStyle='rgba(98,150,160,.55)';g.beginPath();g.moveTo(0,my(30.2));for(let x=0;x<=520;x+=20)g.lineTo(x,my(30.2)+Math.sin(x*.05)*2);for(let x=520;x>=0;x-=20)g.lineTo(x,my(25.8)+Math.sin(x*.05+1)*2);g.closePath();g.fill();
 g.strokeStyle='rgba(60,100,112,.6)';g.lineWidth=1.2;for(let i=0;i<14;i++){const x=r()*500,y=my(28)+(r()-.5)*14;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+8,y-3,x+16,y);g.stroke()}
 /* árvores (tinta) */
 g.lineWidth=1.3;for(let i=0;i<230;i++){const wx=-38+r()*50,wz=-8+r()*94;if(Math.abs(wx-pathX(wz))<3.6&&wz>5)continue;if(Math.abs(wz-28)<3.6)continue;if(Math.abs(wx)<9&&Math.abs(wz)<8)continue;
  if(Math.hypot(wx-C0.x,wz-C0.z)<9.5)continue;const x=mx(wx),y=my(wz),rr=5+r()*5;g.strokeStyle='rgba(52,78,44,.65)';g.fillStyle='rgba(88,126,66,.32)';g.beginPath();g.arc(x,y-rr*.6,rr,0,6.3);g.fill();g.stroke();g.strokeStyle='rgba(86,62,38,.7)';g.beginPath();g.moveTo(x,y-rr*.1);g.lineTo(x,y+rr*.7);g.stroke()}
 /* trilhas */
 g.lineCap='round';g.strokeStyle='rgba(122,88,52,.75)';g.lineWidth=7;g.setLineDash([2,11]);
 const trace=(f,a,b,n)=>{g.beginPath();for(let i=0;i<=n;i++){const t=a+(b-a)*i/n,p=f(t);i?g.lineTo(mx(p[0]),my(p[1])):g.moveTo(mx(p[0]),my(p[1]))}g.stroke()};
 trace(z=>[pathX(z),z],6.5,24.6,30);trace(z=>[pathX(z),z],31.4,84,60);
 g.lineWidth=5;if(typeof MX!='undefined'&&MX.trilha)trace(t=>MX.trilha(t),0,1,40);g.setLineDash([]);
 /* ponte */
 g.fillStyle='#8a6a48';g.strokeStyle='#4a3622';g.lineWidth=1.5;g.fillRect(mx(BX)-9,my(31.2),18,my(24.8)-my(31.2));g.strokeRect(mx(BX)-9,my(31.2),18,my(24.8)-my(31.2));
 /* casa */
 const hx=mx(7),hy=my(6),hw=mx(-7)-mx(7),hh=my(-6)-my(6);g.fillStyle='#c9ab7c';g.strokeStyle='#4a3622';g.lineWidth=2.2;g.fillRect(hx,hy,hw,hh);g.strokeRect(hx,hy,hw,hh);
 g.strokeStyle='rgba(74,54,34,.6)';g.lineWidth=1.2;g.beginPath();g.moveTo(hx,hy+hh*.5);g.lineTo(hx+hw,hy+hh*.5);g.moveTo(hx+hw/2,hy);g.lineTo(hx+hw/2,hy+hh);g.stroke();
 g.fillStyle='#6b4a2e';g.fillRect(mx(0)-7,hy-3,14,5);
 /* cachoeira, banco, lampião, árvore gigante, clareira */
 const ic=(x,z,fn)=>{g.save();g.translate(mx(x),my(z));fn();g.restore()};
 ic(-17,21,()=>{g.strokeStyle='#4f808c';g.lineWidth=2;for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(i*5,-6);g.lineTo(i*5,6);g.stroke()}g.strokeStyle='#6b6b60';g.beginPath();g.arc(0,8,9,Math.PI,0);g.stroke()});
 const B={x:pathX(37)-3.3,z:37};ic(B.x,B.z,()=>{g.strokeStyle='#4a3622';g.lineWidth=2;g.beginPath();g.moveTo(-8,0);g.lineTo(8,0);g.moveTo(-6,0);g.lineTo(-6,6);g.moveTo(6,0);g.lineTo(6,6);g.stroke()});
 ic(pathX(76)+1.8,76,()=>{g.strokeStyle='#4a3622';g.lineWidth=2;g.strokeRect(-4,-9,8,9);g.beginPath();g.moveTo(0,0);g.lineTo(0,10);g.stroke();g.fillStyle='#e0a840';g.fillRect(-2.5,-7.5,5,6)});
 ic(TREE.x,TREE.z,()=>{g.fillStyle='rgba(70,108,52,.55)';g.strokeStyle='#2f4a2a';g.lineWidth=2;for(const [a,b,rr] of[[-9,-6,13],[9,-4,12],[0,-15,14]]){g.beginPath();g.arc(a,b,rr,0,6.3);g.fill();g.stroke()}g.strokeStyle='#5a3f26';g.lineWidth=5;g.beginPath();g.moveTo(0,-4);g.lineTo(0,10);g.stroke()});
 ic(C0.x,C0.z,()=>{g.fillStyle='rgba(214,226,160,.5)';g.strokeStyle='rgba(88,120,70,.8)';g.lineWidth=2;g.setLineDash([5,5]);g.beginPath();g.arc(0,0,mx(C0.x-9)-mx(C0.x),0,6.3);g.fill();g.stroke();g.setLineDash([]);for(let i=0;i<9;i++){const a=i/9*6.283,rr=26;g.fillStyle=['#f4ecd6','#eab6ae','#bdb6e6'][i%3];g.beginPath();g.arc(Math.cos(a)*rr,Math.sin(a)*rr,3.4,0,6.3);g.fill()}});
 /* rótulos */
 g.fillStyle='#3b2a1e';g.textAlign='center';g.font='italic 17px Georgia,serif';
 const lb=(t,x,z,dy)=>g.fillText(t,mx(x),my(z)+(dy||0));
 lb('Casa',0,-6.2,24);lb('Riacho',-26+60*0,28.7,-0);lb('Cachoeira',-17,21,-22);lb('Banco',B.x,B.z,-14);lb('Árvore gigante',TREE.x-1,TREE.z,34);lb('Clareira escondida',C0.x,C0.z,-mx(C0.x-9)+mx(C0.x)-6);lb('Lampião',pathX(76)+1.8,76,-20);
 /* moldura e título */
 g.strokeStyle='#7a5a2e';g.lineWidth=3;g.strokeRect(10,10,500,1000);g.strokeStyle='rgba(201,162,74,.9)';g.lineWidth=1.2;g.strokeRect(17,17,486,986);
 g.font='italic 24px Georgia,serif';g.fillStyle='#5a3f26';g.fillText('O bosque depois da chuva',260,52);
 const vg=g.createRadialGradient(260,510,280,260,510,680);vg.addColorStop(0,'rgba(80,50,20,0)');vg.addColorStop(1,'rgba(80,50,20,.3)');g.fillStyle=vg;g.fillRect(0,0,520,1020);
 return c}
function marcadores(){const L=[[1.3,5.4],[BX,28],null,[TREE.x,TREE.z],[C0.x,C0.z]];return L}
function desenhar(tt){if(!mapaAberto)return;if(!mapaBase)mapaBase=baseMapa();const g=el.cv.getContext('2d');g.drawImage(mapaBase,0,0);const a=atual();
 /* flores */
 flowers.forEach(f=>{if(f.got)return;const x=mx(f.x),y=my(f.z);g.fillStyle=PAL[f.k][0];g.strokeStyle='#4a3622';g.lineWidth=1;g.beginPath();g.arc(x,y,6,0,6.3);g.fill();g.stroke();g.fillStyle='#d9a441';g.beginPath();g.arc(x,y,2.2,0,6.3);g.fill()});
 /* objetivos numerados */
 const L=marcadores();L.forEach((p,i)=>{if(!p)return;const x=mx(p[0]),y=my(p[1]),ok=done[i];
  if(i==a){const k=(Math.sin(tt*3)+1)/2;g.strokeStyle=`rgba(201,150,40,${.9-k*.5})`;g.lineWidth=3;g.beginPath();g.arc(x,y,17+k*9,0,6.3);g.stroke()}
  g.fillStyle=ok?'#c9a24a':(i==a?'#fff3d0':'#efe3c4');g.strokeStyle=ok?'#7a5a2e':'#4a3622';g.lineWidth=2.2;g.beginPath();g.arc(x,y,14,0,6.3);g.fill();g.stroke();
  g.fillStyle=ok?'#fff':'#3b2a1e';g.font='bold 17px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ok?'✓':String(i+1),x,y+1);g.textBaseline='alphabetic'});
 /* o 3 aponta para a flor mais próxima ainda não colhida, ou a primeira */
 const fl=flowers.filter(f=>!f.got)[0]||flowers[0];if(fl){const x=mx(fl.x),y=my(fl.z)-20,ok=done[2];if(a==2){const k=(Math.sin(tt*3)+1)/2;g.strokeStyle=`rgba(201,150,40,${.9-k*.5})`;g.lineWidth=3;g.beginPath();g.arc(x,y,15+k*8,0,6.3);g.stroke()}
  g.fillStyle=ok?'#c9a24a':(a==2?'#fff3d0':'#efe3c4');g.strokeStyle=ok?'#7a5a2e':'#4a3622';g.lineWidth=2.2;g.beginPath();g.arc(x,y,13,0,6.3);g.fill();g.stroke();g.fillStyle=ok?'#fff':'#3b2a1e';g.font='bold 16px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ok?'✓':'3',x,y+1);g.textBaseline='alphabetic'}
 /* você */
 const x=mx(px),y=my(pz);g.save();g.translate(x,y);g.rotate(Math.PI-yaw);g.fillStyle='#a63a2c';g.strokeStyle='#fff3d0';g.lineWidth=2;g.beginPath();g.moveTo(0,-14);g.lineTo(9,10);g.lineTo(0,5);g.lineTo(-9,10);g.closePath();g.fill();g.stroke();g.restore();
 g.fillStyle='#a63a2c';g.font='bold 15px Georgia,serif';g.textAlign='center';g.fillText('você',x,y+27)}

/* ---------- partículas (poça, brilho) ---------- */
function mkPts(){const N=110,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(N*3),3));
 const m=new T.PointsMaterial({map:glowT,size:.16,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.95});pts={N,g,p:new Array(N).fill(0).map(()=>({l:0,x:0,y:-99,z:0,vx:0,vy:0,vz:0,gr:0,c:[1,1,1]})),m};
 const o=new T.Points(g,m);o.frustumCulled=false;scene.add(o);pts.o=o}
function emit(x,y,z,vx,vy,vz,l,gr,c){const P=pts.p;for(let i=0;i<pts.N;i++){const q=P[i];if(q.l<=0){q.l=l;q.L=l;q.x=x;q.y=y;q.z=z;q.vx=vx;q.vy=vy;q.vz=vz;q.gr=gr;q.c=c;return}}}
function updPts(dt){if(!pts)return;const a=pts.g.attributes.position.array,c=pts.g.attributes.color.array;pts.p.forEach((q,i)=>{if(q.l>0){q.l-=dt;q.vy-=q.gr*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;const k=Math.max(0,q.l/q.L);a[i*3]=q.x;a[i*3+1]=q.y;a[i*3+2]=q.z;c[i*3]=q.c[0]*k;c[i*3+1]=q.c[1]*k;c[i*3+2]=q.c[2]*k}else{a[i*3+1]=-99;c[i*3]=c[i*3+1]=c[i*3+2]=0}});pts.g.attributes.position.needsUpdate=true;pts.g.attributes.color.needsUpdate=true}
const GOLDC=[1,.82,.45],WATC=[.7,.85,1];

/* ---------- a caixa ---------- */
function mkCaixa(){const g=new T.Group();g.visible=false;scene.add(g);
 const wood=0x8a6a48,dark=0x5c4630,gold=0xc9a24a,cream=0xe8dcc0;
 const body=[bx(.8,.4,.54,wood,0,.2,0,0,.18),bx(.84,.04,.58,dark,0,.02,0),bx(.84,.04,.58,dark,0,.38,0)];
 for(const s of[-1,1])for(const t of[-1,1])body.push(bx(.06,.42,.06,gold,s*.4,.21,t*.27,0,.05));
 for(let i=0;i<3;i++)body.push(bx(.81,.012,.545,dark,0,.1+i*.1,0,0,.1));
 body.push(bx(.1,.405,.555,cream,0,.2,0,0,.04),bx(.805,.405,.1,cream,0,.2,0,0,.04));
 body.push(bx(.7,.012,.46,0xefe6d0,0,.402,0,0,.03));          // forro de papel dentro da caixa
 const bm=new T.Mesh(merge(body),SM);bm.castShadow=true;bm.receiveShadow=true;g.add(bm);
 const lidP=new T.Group();lidP.position.set(0,.4,-.27);g.add(lidP);
 const lid=[bx(.84,.07,.58,wood,0,.035,.27,0,.18),bx(.1,.075,.585,cream,0,.036,.27,0,.04),bx(.845,.075,.1,cream,0,.036,.27,0,.04)];
 lid.push(put3(vc(new T.SphereGeometry(.09,7,5),cream),0,.1,.27,0,0,0,1.5,.5,.7),put3(vc(new T.SphereGeometry(.09,7,5),cream),0,.1,.27,0,.9,0,1.5,.5,.7),put3(vc(new T.CylinderGeometry(.055,.055,.04,10),gold),0,.12,.27),
  put3(vc(new T.BoxGeometry(.06,.01,.3),cream),.05,.075,.45,0,.5,0));
 const lm=new T.Mesh(merge(lid),SM);lm.castShadow=true;lidP.add(lm);
 const env=new T.Group();env.position.set(0,.42,0);g.add(env);const em=new T.Mesh(merge([bx(.36,.012,.25,0xf1e8d2,0,0,0,0,.03),put3(vc(new T.CylinderGeometry(.04,.04,.012,10),0xa6392c),0,.012,.02),bx(.3,.002,.003,0xcdbf9a,0,.007,-.06,0,0)]),SM);env.add(em);
 const aura=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xffd98a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0}));aura.scale.set(2.4,2.4,1);aura.position.y=.45;g.add(aura);
 g.scale.setScalar(1.25);box={g,lidP,env,aura,st:'oculta',t:0,x:0,z:0,y:0,vy:0,ang:0,hop:0,sq:0,yaw:0}}
function pousar(x,z,instante){const b=box;b.x=x;b.z=z;b.y=H(x,z);b.g.position.set(x,b.y,z);b.g.visible=true;b.yaw=instante?Math.atan2(-21-x,62-z):Math.atan2(px-x,pz-z);b.g.rotation.set(0,b.yaw,0);circ.push({x,z,r:.65})}

function semObservar(){inter.forEach(i=>{if(typeof i.label=='function'&&i.label()=='Observar a clareira')i.r=-1})}
function cair(){const b=box;let fx=-Math.sin(yaw),fz=-Math.cos(yaw),x=px+fx*3.6,z=pz+fz*3.6;let dx=x-C0.x,dz=z-C0.z,d=Math.hypot(dx,dz)||.01;const dd=Math.max(2.8,Math.min(5,d));x=C0.x+dx/d*dd;z=C0.z+dz/d*dd;
 pousar(x,z);b.g.visible=false;b.st='pre';b.t=0;caixaPos=[x,z];
 /* buquê vai para o chão, no pé de quem está */
 groundBq.position.set(px+fx*1.0,H(px+fx*1.0,pz+fz*1.0)+.02,pz+fz*1.0);groundBq.rotation.y=yaw;groundBq.visible=true;heldK=0}
const TQ=2.7,ALT=30;
function updCaixa(dt,tt){const b=box;if(!b||b.st=='oculta')return;b.t+=dt;
 if(b.st=='pre'){aim=1;if(b.t>2.6){b.st='cai';b.t=0;b.g.visible=true;beam.visible=true;if(typeof burst=='function')burst(2400,2.5,2.4,.11,'bandpass')}return}
 if(b.st=='cai'){const u=Math.min(1,b.t/TQ),y=b.y+ALT*(1-u*u);b.g.position.set(b.x,y,b.z);const dm=1-u;b.g.rotation.set(Math.sin(b.t*2.3)*.7*dm,b.yaw+b.t*2.2*dm,Math.cos(b.t*1.7)*.6*dm);
  beam.position.set(b.x,b.y,b.z);beam.scale.set(1+(1-u)*.5,ALT/18,1+(1-u)*.5);beam.material.opacity=Math.min(.45,b.t*.5);b.aura.material.opacity=.85;b.aura.scale.set(3.2,3.2,1);beamSpr.visible=false;
  if(Math.random()<dt*40)emit(b.x+(Math.random()-.5)*.3,y+.1,b.z+(Math.random()-.5)*.3,0,0,0,.8,0,GOLDC);
  if(u>=1){b.st='pousada';b.t=0;b.vy=2.6;b.g.rotation.set(0,b.yaw,0);b.hop=1;shake=1;done[4]=1;semObservar();salvar();acorde();hud();
   if(typeof burst=='function'){burst(70,1,.7,.55,'lowpass');burst(380,2,.3,.25)}for(let i=0;i<40;i++){const a=Math.random()*6.283,s=1+Math.random()*2.2;emit(b.x+Math.cos(a)*.3,b.y+.08,b.z+Math.sin(a)*.3,Math.cos(a)*s,1.6+Math.random()*2.4,Math.sin(a)*s,.9+Math.random()*.6,12,WATC)}
   toast('✓ '+NOMES[4]);say('Um assobio, um estrondo macio... e um baú de madeira com laço de fita pousa entre as flores, como se sempre tivesse sido esperada.',8000);b.aura.material.opacity=0;b.aura.scale.set(2.4,2.4,1)}
  return}
 /* quicar e acomodar */
 if(b.hop){b.vy-=14*dt;b.g.position.y+=b.vy*dt;if(b.g.position.y<=b.y){b.g.position.y=b.y;if(b.vy<-1){b.vy=-b.vy*.35;shake=Math.max(shake,.35)}else{b.vy=0;b.hop=0}}}
 b.g.position.x=b.x;b.g.position.z=b.z;
 const pulse=.5+.5*Math.sin(tt*2.2);
 if(b.st=='pousada'){b.aura.material.opacity=Math.min(.5,b.t*.4)*(.65+.35*pulse);beam.position.set(b.x,b.y,b.z);beam.scale.set(.7,1,.7);beam.material.opacity=Math.min(.55,b.t*.3)*(.7+.3*pulse);beamSpr.visible=true;beamSpr.position.set(b.x,b.y+.3,b.z);
  if(Math.random()<dt*5)emit(b.x+(Math.random()-.5)*.8,b.y+.4,b.z+(Math.random()-.5)*.5,0,.35,0,1.6,0,GOLDC)}
 if(b.st=='abrindo'){const u=Math.min(1,b.t/1.2);b.lidP.rotation.x=-1.95*(1-Math.pow(1-u,3));
  const v=Math.max(0,Math.min(1,(b.t-.6)/1.4));b.env.position.y=.42+.55*v*(2-v);b.env.rotation.set(-.35*v,0,0);
  b.aura.material.opacity=Math.min(1,.35+v*.7);beam.material.opacity*=.96;
  if(Math.random()<dt*30)emit(b.x+(Math.random()-.5)*.5,b.y+.5,b.z+(Math.random()-.5)*.3,0,.6,0,1.2,0,GOLDC);
  if(b.t>2.4){b.st='aberta';abrirCarta()}}
 if(b.st=='aberta'){b.lidP.rotation.x=-1.95;b.env.position.y=.97+Math.sin(tt*1.6)*.03;b.env.rotation.y=Math.sin(tt*.8)*.15;b.aura.material.opacity=.3+.15*pulse;beam.visible=false;beamSpr.visible=false;
  if(Math.random()<dt*4)emit(b.x+(Math.random()-.5)*.6,b.y+.6,b.z+(Math.random()-.5)*.4,0,.3,0,1.6,0,GOLDC)}}

function olhar(dt,x,y,z,k){const dx=x-px,dz=z-pz,hd=Math.hypot(dx,dz),ty=Math.atan2(-dx,-dz),tp=Math.max(-.4,Math.min(1.1,Math.atan2(y-1.62-gy,hd)));tyaw+=ang(ty-tyaw)*Math.min(1,dt*k);tpitch+=(tp-tpitch)*Math.min(1,dt*k)}

/* ---------- objetos do mundo ---------- */
function init(){
 if(/[?&]novo\b/.test(location.search))try{localStorage.removeItem(KEY)}catch(e){}
 const p=pr();if(p&&Array.isArray(p.d)){done=p.d.slice(0,5).map(v=>v?1:0);flores=Math.max(0,Math.min(3,p.f|0));lido=!!p.l;caixaPos=p.c||null}
 temMapa=!!done[0];
 mkUI();mkPts();
 /* feixe de luz que guia */
 const bm=new T.MeshBasicMaterial({map:gradTex(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false,opacity:0});
 beam=new T.Mesh(new T.CylinderGeometry(.07,.16,18,8,1,true).translate(0,9,0),bm);beam.visible=false;beam.frustumCulled=false;scene.add(beam);
 beamSpr=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xffd98a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55,fog:false}));beamSpr.scale.set(1.6,1.6,1);beamSpr.visible=false;scene.add(beamSpr);
  /* setas indicadoras sobre os objetivos (sempre visíveis, mesmo atrás de paredes ou na neblina) */
 const arT=(()=>{const k=document.createElement('canvas');k.width=k.height=128;const g=k.getContext('2d');g.lineJoin='round';g.beginPath();g.moveTo(64,118);g.lineTo(18,56);g.lineTo(46,56);g.lineTo(46,10);g.lineTo(82,10);g.lineTo(82,56);g.lineTo(110,56);g.closePath();
  g.fillStyle='#ffd27a';g.fill();g.lineWidth=7;g.strokeStyle='#7a4a1c';g.stroke();g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.7)';g.stroke();return new T.CanvasTexture(k)})();
 arrows=[0,1,2].map(()=>{const sp=new T.Sprite(new T.SpriteMaterial({map:arT,transparent:true,depthTest:false,depthWrite:false,fog:false,opacity:.95}));sp.renderOrder=999;sp.visible=false;sp.frustumCulled=false;scene.add(sp);return sp});
 /* mapa dobrado no aparador da entrada */
 mapaMesh=new T.Mesh(merge([bx(.3,.014,.21,0xe9dcb8,0,0,0,0,.05),bx(.07,.016,.215,0xa6392c,0,.001,0,0,.05),bx(.3,.002,.003,0xb49a66,0,.009,.05,0,0),bx(.3,.002,.003,0xb49a66,0,.009,-.05,0,0)]),SM);mapaMesh.position.set(1.3,.915,5.4);mapaMesh.rotation.y=.35;scene.add(mapaMesh);
 mapaMesh.visible=!done[0];
 /* flores */
 const sp=[[41,-2.5,0],[47,2.9,1],[51.5,-2.3,2]];
 sp.forEach(([z,off,k],i)=>{const x=pathX(z)+off,y=H(x,z),g=[];const [pc,cc]=PAL[k];
  [[0,0,.78],[.14,.09,.66],[-.12,.12,.72]].forEach(([dx,dz,h],j)=>flor(dx,0,dz,h,pc,cc,j).forEach(q=>g.push(q)));
  const m=new T.Mesh(merge(g),SM);m.position.set(x,y,z);scene.add(m);
  const s=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xfff0c0,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55}));s.scale.set(1.3,1.3,1);s.position.set(x,y+.85,z);scene.add(s);
  const f={x,z,y,k,m,s,got:i<flores,gt:0,ph:i*2};if(f.got){m.visible=false;s.visible=false}flowers.push(f);
  const it={x,z,get r(){return f.got?-1:1.7},label:()=>'Colher a flor',act:()=>colher(f)};inter.push(it)});
 /* buquê na mão (3 versões) e no chão */
 for(let n=1;n<=3;n++){const g=[],pos=[[0,0],[-.05,0,.05,.02],[-.06,.01,.06,0,0,-.05]];const L=n==1?[[0,0,.3,0]]:n==2?[[-.045,0,.3,0],[.045,.02,.26,1]]:[[-.055,.01,.3,0],[.055,0,.26,1],[0,-.045,.34,2]];
  L.forEach(([dx,dz,h,k],i)=>flor(dx,.1,dz,h,PAL[k][0],PAL[k][1],i).forEach(q=>g.push(q)));
  g.push(put3(vc(new T.CylinderGeometry(.07,.022,.2,8),0xd2c19a,.05),0,.1,0),put3(vc(new T.CylinderGeometry(.038,.038,.025,8),0xc9a24a),0,.17,0));
  const m=new T.Mesh(merge(g),SMF);m.renderOrder=1000;m.frustumCulled=false;m.visible=false;cam.add(m);held.push(m)}
 groundBq=new T.Mesh(held[2].geometry,SM);groundBq.scale.set(1.6,1.6,1.6);groundBq.visible=false;groundBq.rotation.x=-1.25;scene.add(groundBq);
 /* folhas douradas caídas na trilha, antes da ponte (é preciso pegar uma para soltar no riacho) */
 folhas=[[1.9,23.3],[-2.1,22.4],[.6,19.6]].map(([dx,z],i)=>{const x=pathX(z)+dx,y=H(x,z)+.035,m=new T.Mesh(formaFolha(false).scale(1.6,1.6,1.6),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide,emissive:0x3a2208,emissiveIntensity:.4}));
  m.rotation.set(-Math.PI/2,0,i*2.1+.5);m.position.set(x,y,z);scene.add(m);
  const s2=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xffe3a0,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.5}));s2.scale.set(1.1,1.1,1);s2.position.set(x,y+.3,z);scene.add(s2);
  const f={x,z,y,m,s:s2,got:false,ph:i*1.7};inter.push({x,z,get r(){return f.got?-1:1.7},label:()=>'Pegar a folha',act:()=>pegarFolha(f)});return f});
 heldLeaf=new T.Mesh(formaFolha(false).scale(1.9,1.9,1.9),SMF);heldLeaf.renderOrder=1000;heldLeaf.frustumCulled=false;heldLeaf.visible=false;cam.add(heldLeaf);
 mkCaixa();
 /* caixa já pousada (progresso salvo) */
 if(done[4]&&caixaPos){pousar(caixaPos[0],caixaPos[1],true);semObservar();box.st=lido?'aberta':'pousada';box.t=5;if(lido){box.lidP.rotation.x=-1.95;box.env.position.y=.97}}
 /* interações */
 inter.push({x:1.3,z:5.4,get r(){return done[0]?-1:1.9},label:()=>'Pegar o mapa',act:()=>{mapaMesh.visible=false;temMapa=true;concluir(0,'Um mapa dobrado, desenhado à mão, com um laço vermelho. Alguém marcou cinco lugares. Toque em Mapa (ou aperte M) para abrir.',8500);setTimeout(()=>abrirMapa(true),1200)}});
 inter.push({x:BX,z:28,get r(){return(temFolha||flores>0)?3.4:-1},label:()=>temFolha?'Soltar a folha no riacho':'Soltar uma pétala no riacho',act:()=>soltarFolha()});
 inter.push({x:BX,z:28,get r(){return(!done[1]&&!temFolha&&flores<1)?3.4:-1},label:()=>'Faltou uma folha',act:()=>say('Para soltar na água você precisa de uma folha. Há folhas douradas caídas na trilha, antes da ponte.',5200)});
 inter.push({x:C0.x,z:C0.z,get r(){return prontoFinal()?6.2:-1},label:()=>'Deixar o buquê na clareira',act:()=>{if(!prontoFinal())return;cair();say('Você deixa o buquê entre as flores. Por um instante só se ouve a chuva... e então, lá do alto, um assobio.',6500)}});
 inter.push({get x(){return box?box.x:0},get z(){return box?box.z:0},get r(){return box&&(box.st=='pousada'||box.st=='aberta')?2.6:-1},label:()=>box&&box.st=='aberta'?'Ler a carta':'Abrir o baú',act:()=>{if(box.st=='pousada'){box.st='abrindo';box.t=0;box.aura.material.opacity=.5;if(typeof burst=='function')burst(1800,3,.5,.08,'bandpass');say('A fita se solta sozinha. A tampa levanta devagar, e dentro há um envelope.',5500)}else if(box.st=='aberta')abrirCarta()}});
 hud()}

const PINKC=[1,.72,.8],LILC=[.8,.82,1],WY=-.17;
/* flor colhida: sai do chão, faz um arco no ar e pousa no buquê, na sua mão */
function colher(f){if(f.got)return;f.got=true;f.gt=0;flores++;salvar();
 const st=new T.Vector3();f.m.getWorldPosition(st);st.y+=.3;const c=f.m.clone(true);c.visible=true;c.scale.setScalar(1);c.position.copy(st);scene.add(c);
 f.m.visible=false;f.s.visible=false;
 fly.push({m:c,s:st.clone(),tg:new T.Vector3(),t:0,c:[GOLDC,PINKC,LILC][(flores-1)%3]});
 ping(980,.5,.03);if(typeof burstAt=='function')burstAt(f.x,f.z,2600,3,.1,.05,'bandpass');
 for(let i=0;i<10;i++)emit(f.x+(Math.random()-.5)*.3,f.y+.5,f.z+(Math.random()-.5)*.3,(Math.random()-.5)*.8,.5+Math.random()*.8,(Math.random()-.5)*.8,1,2,GOLDC)}
function pegarFolha(f){if(f.got||temFolha)return;f.got=true;f.m.visible=false;f.s.visible=false;
 const st=new T.Vector3(f.x,f.y+.2,f.z),c=f.m.clone(true);c.visible=true;c.position.copy(st);c.rotation.set(0,0,0);c.scale.setScalar(1.6);scene.add(c);
 fly.push({m:c,s:st.clone(),tg:new T.Vector3(),t:0,c:GOLDC,folha:true,tgL:[-.26,-.3,-.58]});ping(980,.5,.03);
 for(let i=0;i<8;i++)emit(f.x+(Math.random()-.5)*.3,f.y+.15,f.z+(Math.random()-.5)*.3,(Math.random()-.5)*.6,.4+Math.random()*.6,(Math.random()-.5)*.6,.9,2,GOLDC)}
function chegou(F){if(F.folha){temFolha=true;heldPop=1;ping(880,.8,.04);say('Uma folha dourada, leve como papel. Agora é só levá-la até a ponte.',4200);hud();return}
 floresVis=Math.min(3,floresVis+1);heldPop=1;ping(740+floresVis*120,1.2,.05);
 for(let i=0;i<12;i++)emit(F.tg.x+(Math.random()-.5)*.2,F.tg.y+(Math.random()-.5)*.2,F.tg.z+(Math.random()-.5)*.2,(Math.random()-.5)*.9,.3+Math.random()*.7,(Math.random()-.5)*.9,.8,1,F.c);
 if(floresVis>=3&&!done[2])concluir(2,'Três flores, de três cores. Você amarra com uma fita e o buquê fica pronto, ainda molhado de chuva.',6500);
 else{say(floresVis==1?'A primeira flor sai com um estalo macio. Ainda faltam duas.':'A segunda. As gotas escorrem pelas pétalas e caem na sua mão.',4800);hud()}}
/* folha / pétala: sai da mão, faz um arco, cai na água com respingo e ondas e vai embora na correnteza */
function formaFolha(pet){const sh=new T.Shape();
 if(pet){sh.moveTo(0,-.1);sh.bezierCurveTo(.1,-.09,.115,.07,0,.12);sh.bezierCurveTo(-.115,.07,-.1,-.09,0,-.1)}
 else{sh.moveTo(0,-.13);sh.bezierCurveTo(.12,-.06,.095,.09,0,.15);sh.bezierCurveTo(-.095,.09,-.12,-.06,0,-.13)}
 const g=new T.ShapeGeometry(sh,8),p=g.attributes.position,col=new Float32Array(p.count*3),a=pet?[1,.74,.78]:[.95,.72,.2],b=pet?[1,.9,.92]:[.78,.45,.12];
 for(let i=0;i<p.count;i++){const k=Math.min(1,Math.max(0,(p.getY(i)+.13)/.28));col[i*3]=a[0]+(b[0]-a[0])*k;col[i*3+1]=a[1]+(b[1]-a[1])*k;col[i*3+2]=a[2]+(b[2]-a[2])*k}
 g.setAttribute('color',new T.BufferAttribute(col,3));return g}
function anel(x,z,delay,sz){const m=new T.Mesh(new T.RingGeometry(.06,.085,30),new T.MeshBasicMaterial({color:0xeaf6ff,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));
 m.rotation.x=-Math.PI/2;m.position.set(x,WY+.012,z);m.visible=false;scene.add(m);rings.push({m,t:-delay,sz:sz||1})}
function soltarFolha(){if(tosses.length>=4)return;const petala=!temFolha,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw);
 const side=Math.abs(fx)>.3?(fx>0?1:-1):(rx>=0?1:-1),ex=BX+side*(1.45+Math.random()*.5),ez=Math.min(30.4,Math.max(25.6,pz+fz*.9+(Math.random()-.5)*.7));
 const g=formaFolha(petala),m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide,transparent:true,emissive:petala?0x3a1a1e:0x3a2208,emissiveIntensity:.25}));
 if(!petala){const v=new T.Mesh(new T.PlaneGeometry(.011,.25),new T.MeshBasicMaterial({color:0x7a4a14,transparent:true,opacity:.55,side:T.DoubleSide}));v.position.set(0,.01,.002);m.add(v)}
 const st=new T.Vector3(petala?.22:-.2,-.2,-.5);cam.updateMatrixWorld();cam.localToWorld(st);m.position.copy(st);scene.add(m);if(!petala){temFolha=false;hud()}
 tosses.push({m,sx:st.x,sy:st.y,sz:st.z,ex,ez,t:0,D:.85,ph:Math.random()*6,pet:petala,fase:'ar',c:petala?PINKC:GOLDC,fim:0});throwK=1;
 ping(520,.8,.03);if(typeof burstAt=='function')burstAt(px,pz,5200,1.5,.12,.03,'highpass');
 if(!done[1])tosses[tosses.length-1].concl=petala?'A pétala gira uma vez, hesita, e a correnteza a leva embora. Um pedido pequeno também foi com ela.':'A folha gira uma vez, hesita, e a correnteza a leva embora. Um pedido pequeno também foi com ela.';
 else tosses[tosses.length-1].outra=petala?'Outra pétala parte, sem pressa.':'Outra folha parte, sem pressa.'}
function updToss(dt){
 for(let i=tosses.length-1;i>=0;i--){const L=tosses[i],m=L.m;L.t+=dt;
  if(L.fase=='ar'){const u=Math.min(1,L.t/L.D),e=u;m.position.set(L.sx+(L.ex-L.sx)*e,L.sy+(WY+.02-L.sy)*(u*u*.6+u*.4)+Math.sin(Math.PI*u)*.95,L.sz+(L.ez-L.sz)*e);
   const w=Math.pow(u,3);m.rotation.set((1-w)*L.t*8-w*Math.PI/2,(1-w)*L.t*5,(1-w)*L.t*10+w*L.ph);
   if(Math.random()<dt*55)emit(m.position.x,m.position.y,m.position.z,(Math.random()-.5)*.3,.1,(Math.random()-.5)*.3,.5,0,L.c);
   if(u>=1){L.fase='agua';L.t=0;m.position.y=WY+.012;anel(L.ex,L.ez,0,1);anel(L.ex,L.ez,.28,.8);anel(L.ex,L.ez,.6,.55);
    for(let k=0;k<16;k++){const a=Math.random()*6.283,sp=.4+Math.random()*1.1;emit(L.ex+Math.cos(a)*.05,WY+.05,L.ez+Math.sin(a)*.05,Math.cos(a)*sp,1.4+Math.random()*1.6,Math.sin(a)*sp,.75,9,WATC)}
    ping(660,.6,.03);if(typeof burstAt=='function')burstAt(L.ex,L.ez,1500,1.4,.3,.07,'bandpass');
    if(L.concl){const tx=L.concl;setTimeout(()=>concluir(1,tx,6500),900)}else if(L.outra)say(L.outra,3000)}}
  else{const t=L.t;m.position.x+=dt*(.28+.05*Math.sin(t*.7));m.position.z+=Math.sin(t*1.1+L.ph)*.12*dt;m.position.y=WY+.012+Math.sin(t*2.1+L.ph)*.006;
   m.rotation.set(-Math.PI/2+Math.sin(t*1.5+L.ph)*.14,Math.sin(t*1.1)*.1,L.ph+t*.45);
   if(t<4&&((t*1.1)%1)<dt*1.1)anel(m.position.x,m.position.z,0,.4);
   if(t>12){m.material.opacity=Math.max(0,1-(t-12)/3);if(t>15){scene.remove(m);tosses.splice(i,1)}}}}
 for(let i=rings.length-1;i>=0;i--){const R=rings[i];R.t+=dt;if(R.t<0)continue;R.m.visible=true;const k=R.t/1.8,s=(1+R.t*5.2)*R.sz;R.m.scale.set(s,s,s);R.m.material.opacity=.55*(1-k)*Math.min(1,R.sz+.2);if(k>=1){scene.remove(R.m);rings.splice(i,1)}}
 for(let i=fly.length-1;i>=0;i--){const F=fly[i];F.t+=dt;const u=Math.min(1,F.t/.8),e=1-Math.pow(1-u,3);cam.updateMatrixWorld();F.tg.set(F.tgL?F.tgL[0]:.3,F.tgL?F.tgL[1]:-.3,F.tgL?F.tgL[2]:-.58);cam.localToWorld(F.tg);
  F.m.position.lerpVectors(F.s,F.tg,e);F.m.position.y+=Math.sin(u*Math.PI)*.75*(1-u*.4);F.m.rotation.y+=dt*9*(1-u);F.m.rotation.z=Math.sin(u*Math.PI)*.5;F.m.scale.setScalar(F.folha?1.6*(1-.5*e):1-.55*e);
  if(Math.random()<dt*60)emit(F.m.position.x,F.m.position.y+.1,F.m.position.z,(Math.random()-.5)*.4,.3,(Math.random()-.5)*.4,.55,0,F.c);
  if(u>=1){scene.remove(F.m);fly.splice(i,1);chegou(F)}}
 if(!fly.length&&floresVis<flores)floresVis=flores;
 throwK=Math.max(0,throwK-dt*3.2);heldPop=Math.max(0,heldPop-dt*3)}
function evento(n){if(n=='arvore'&&!done[3])setTimeout(()=>concluir(3,null),600)}

/* ---------- atualização ---------- */
function alvo(){const a=atual();if(a==0)return{x:1.3,z:5.4,h:2.4};if(a==1){if(!(temFolha||flores>0)){let b=null,bd=1e9;folhas.forEach(f=>{if(f.got)return;const d=Math.hypot(f.x-px,f.z-pz);if(d<bd){bd=d;b=f}});if(b)return{x:b.x,z:b.z,h:.3,leaf:1,nm:'Folha'}}return{x:BX,z:28,h:1}}if(a==2){let b=null,bd=1e9;flowers.forEach(f=>{if(f.got)return;const d=Math.hypot(f.x-px,f.z-pz);if(d<bd){bd=d;b=f}});return b&&{x:b.x,z:b.z,h:.9}}
 if(a==3)return{x:TREE.x,z:TREE.z,h:1};if(a==4)return prontoFinal()?{x:C0.x,z:C0.z,h:1}:null;if(box&&box.st=='pousada')return{x:box.x,z:box.z,h:.3};return null}
function update(dt,tt){
 if(!el.hud)return;if(!started){return}
 if(!tIni)tIni=tt;if(!hudOn&&tt-tIni>3){hudOn=true;el.hud.classList.add('on')}
 if(el.hud.classList.contains('fim')&&!el.hud.classList.contains('off')){el.hud.classList.add('off')}
 /* guia: feixe de luz só enquanto cair/quando for o alvo atual */
 const ob=alvo();
 if(box&&(box.st=='cai'||box.st=='pousada'||box.st=='abrindo'||box.st=='aberta')){}
 else if(ob&&hudOn&&atual()<5){const d=Math.hypot(ob.x-px,ob.z-pz),y=H(ob.x,ob.z);beam.visible=ob.h>=1&&d>5;beam.position.set(ob.x,ob.z==5.4?.9:y,ob.z);beam.scale.set(1,ob.h>=1?(atual()==2?.5:1):1,1);beam.material.opacity=Math.min(.55,(d-5)*.04)*(.75+.25*Math.sin(tt*2));
  beamSpr.visible=d>2.2;beamSpr.position.set(ob.x,(ob.z==5.4?.9:y)+(atual()==2?.85:.5),ob.z);beamSpr.material.opacity=.5*Math.min(1,(d-2.2)*.4)*(.7+.3*Math.sin(tt*2.6))}
 else{beam.visible=false;beamSpr.visible=false}

 /* setas 3D sobre o(s) alvo(s) e seta/distância na tela */
 {const mk=[],a=atual(),on=hudOn&&!mapaAberto&&!cartaAberta&&started;
  if(on){if(a==2){flowers.forEach(f=>{if(!f.got&&f.gt<=0)mk.push({x:f.x,z:f.z,y:f.y+1.4})})}
   else{const o=alvo();if(o)mk.push({x:o.x,z:o.z,y:(o.z==5.4?.9:H(o.x,o.z))+(o.leaf?.9:a==0?1.0:a==1?1.9:a==3?3.4:a==4?2.1:1.6)})}}
  arrows.forEach((s,i)=>{const m=mk[i];if(!m){s.visible=false;return}const d=Math.hypot(m.x-px,m.z-pz),k=Math.min(2.3,Math.max(.42,.3+d*.035));
   s.visible=d>1.2;s.position.set(m.x,m.y+Math.sin(tt*3+i)*.14*k,m.z);s.scale.set(k*.62,k*.62,1);s.material.opacity=Math.min(.95,(d-1.2)*.5)});
  const o=on?alvo():null;
  if(o&&el.guia){const dx=o.x-px,dz=o.z-pz,d=Math.hypot(dx,dz),sy=Math.sin(yaw),cy=Math.cos(yaw),rg=dx*cy-dz*sy,fw=-dx*sy-dz*cy;
   el.guia.classList.add('on');el.gA.style.transform='rotate('+(Math.atan2(rg,fw)*57.2958-90)+'deg)';
   el.gT.textContent=(o.nm||ALVN[Math.min(5,a)])+' · '+(d<2.5?'bem aqui':Math.round(d)+' m')}
  else if(el.guia)el.guia.classList.remove('on')}
 /* flores balançam, somem ao colher */
 flowers.forEach(f=>{if(f.gt>0){f.gt=Math.max(0,f.gt-dt*3);f.m.scale.setScalar(Math.max(.001,f.gt));f.s.material.opacity=.55*f.gt;if(f.gt<=0){f.m.visible=false;f.s.visible=false}}
  else if(!f.got){f.m.rotation.z=Math.sin(tt*1.3+f.ph)*.05;f.m.rotation.x=Math.cos(tt*1.1+f.ph)*.04;f.s.material.opacity=.4+.2*Math.sin(tt*2.2+f.ph)}});
 /* folhas no chão balançam; folha na mão */
 folhas.forEach(f=>{if(f.got)return;f.m.position.y=f.y+Math.sin(tt*1.6+f.ph)*.012;f.s.material.opacity=.35+.2*Math.sin(tt*2.2+f.ph)});
 if(heldLeaf){const on=temFolha&&!mapaAberto&&!cartaAberta&&!LCS.sit.on;heldLeaf.visible=on;if(on){const sw=Math.sin((1-throwK)*Math.PI)*(throwK>0?1:0);heldLeaf.position.set(-.26+sw*.08,-.3+Math.sin(tt*1.5)*.006+sw*.06,-.6-sw*.25);heldLeaf.rotation.set(-.55-sw*.5,.35,.6+Math.sin(tt*1.2)*.04);heldLeaf.scale.setScalar(1+.3*Math.sin(heldPop*Math.PI))}}
 /* buquê na mão */
 const mostrar=floresVis>0&&!done[4]&&!mapaAberto&&!cartaAberta&&!LCS.sit.on;heldK+=((mostrar?1:0)-heldK)*Math.min(1,dt*6);
 held.forEach((m,i)=>{const on=(i+1==Math.min(3,floresVis))&&heldK>.02;m.visible=on;if(on){const sw=Math.sin((1-throwK)*Math.PI)*(throwK>0?1:0);m.position.set(.3-sw*.05,-.38-(1-heldK)*.4+sw*.07,-.62-sw*.3);m.rotation.set(-.42+Math.sin(tt*1.4)*.01-sw*.7,.15,.1+Math.sin(tt*1.1)*.015);m.scale.setScalar(heldK*(1+.28*Math.sin(heldPop*Math.PI)))}});
 /* folha/pétala no ar e na água, ondas e flores voando */
 updToss(dt);
 /* caixa */
 updCaixa(dt,tt);
 if(box&&box.st=='pre'||box&&box.st=='cai'){const b=box;if(look.id===null&&joy.id===null){const k=b.st=='pre'?1.6:2.2,y=b.st=='cai'?b.g.position.y:b.y+14;olhar(dt,b.x,y,b.z,k)}}
 if(box&&box.st=='pousada'&&box.t<3&&look.id===null&&joy.id===null)olhar(dt,box.x,box.y+.5,box.z,2.5);
 updPts(dt);
 shake*=Math.pow(.02,dt);
 if(mapaAberto)desenhar(tt)}
function camera(dt){if(shake>.01&&el.hud){cam.rotation.x+=Math.sin(performance.now()*.05)*.006*shake;cam.rotation.z+=Math.cos(performance.now()*.043)*.005*shake}}
const block=()=>mapaAberto||cartaAberta;
/* aquecimento dos shaders: mostra tudo por um instante durante o carregamento */
function warmAt(c){if(!box||warmSave)return;warmSave={b:box.g.visible,bv:beam.visible,sv:beamSpr.visible,m:mapaMesh.visible,h:held.map(m=>m.visible),gb:groundBq.visible,pt:pts&&pts.o.visible};
 const fx=-Math.sin(c.rotation.y),fz=-Math.cos(c.rotation.y),x=c.position.x+fx*2.5,z=c.position.z+fz*2.5;
 box.g.position.set(x,c.position.y-1.2,z);box.g.visible=true;box.g.rotation.set(0,0,0);beam.position.set(x+.6,c.position.y-1.4,z);beam.scale.set(1,1,1);beam.material.opacity=.4;beam.visible=true;beamSpr.position.set(x-.6,c.position.y-1,z);beamSpr.visible=true;
 groundBq.position.set(x+.9,c.position.y-1.4,z);groundBq.visible=true;held.forEach((m,i)=>{m.visible=i==2;m.position.set(.3,-.38,-.62);m.scale.setScalar(1)});emit(x,c.position.y-1,z,0,0,0,5,0,GOLDC)}
function warmEnd(){if(!warmSave)return;const s=warmSave;warmSave=null;box.g.visible=s.b;if(!s.b&&box.st!='oculta')box.g.visible=false;beam.visible=s.bv;beamSpr.visible=s.sv;held.forEach((m,i)=>m.visible=s.h[i]);groundBq.visible=s.gb;beam.material.opacity=0;if(box.st=='oculta')box.g.visible=false}
return{init,update,camera,block,evento,warmAt,warmEnd,estado:()=>({done:done.slice(),flores,temMapa,lido,st:box&&box.st,pos:caixaPos,mapa:mapaAberto,carta:cartaAberta}),get box(){return box}}
})();
