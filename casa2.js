/* =========================================================
   CASA2.JS — telhado de duas águas, cortinas plissadas (GPU), banheiro, varanda e feixes de luz de janela
   Funções chamadas pelo game.js dentro do bloco da casa, antes da fusão estática (MERGE1).
   ========================================================= */
const CS=(function(){
const T=THREE;
const rr=(a,b)=>a+Math.random()*(b-a);
let smoke=[],lamps=[],shaftsW=[];

/* ---------- telhado ---------- */
function shingleTex(){return tex(256,256,(g,w,h)=>{
 const rows=14,rh=h/rows;g.fillStyle='#4b4d4a';g.fillRect(0,0,w,h);
 for(let r=0;r<rows;r++){const off=(r%2)*14;for(let x=-14;x<w+14;x+=28){const l=34+Math.random()*14,hu=Math.random()<.2?96:30+Math.random()*10;g.fillStyle=`hsl(${hu},${hu>90?16:10}%,${l}%)`;g.beginPath();g.moveTo(x+off+1,r*rh);g.lineTo(x+off+27,r*rh);g.lineTo(x+off+27,r*rh+rh-1);g.quadraticCurveTo(x+off+14,r*rh+rh+3,x+off+1,r*rh+rh-1);g.fill()}
  g.fillStyle='rgba(0,0,0,.34)';g.fillRect(0,r*rh+rh-3,w,3)}
 for(let i=0;i<26;i++){const x=Math.random()*w,y=Math.random()*h,gr=g.createRadialGradient(x,y,0,x,y,10+Math.random()*16);gr.addColorStop(0,'rgba(70,110,52,.5)');gr.addColorStop(1,'rgba(70,110,52,0)');g.fillStyle=gr;g.fillRect(x-30,y-30,60,60)}
 for(let i=0;i<500;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.08)':'rgba(255,255,255,.05)';g.fillRect(Math.random()*w,Math.random()*h,2,1)}})}
function telhado(){
 const th=23*Math.PI/180,eave=2.8,E=6.95,rise=E*Math.tan(th),ridge=eave+rise,L=E/Math.cos(th),LX=15.4;
 const st=shingleTex();st.wrapS=st.wrapT=T.RepeatWrapping;st.repeat.set(5,3);
 const sm=M(0xffffff,{map:st,roughness:.95});
 [1,-1].forEach(s=>{const m=new T.Mesh(new T.BoxGeometry(LX,.14,L+.1),sm);m.position.set(0,(eave+ridge)/2+.05,s*E/2);m.rotation.x=s*th;m.castShadow=true;m.receiveShadow=true;scene.add(m)});
 /* cumeeira e beiral */
 const cream=M(0xf0e8da,{roughness:.7}),dark=M(0x3b3a37,{roughness:.9});
 box(LX+.1,.14,.3,0,ridge+.1,0,dark,{r:.02});
 [1,-1].forEach(s=>{box(LX,.17,.06,0,eave-.08,s*(E+.02),cream,{r:0,cs:false});box(LX,.06,.5,0,eave-.14,s*(E-.22),cream,{r:0,cs:false})});
 /* empena (triângulo) nas duas pontas + faixa de parede acima das paredes longas */
 [1,-1].forEach(sx=>{const g=new T.BufferGeometry(),X=sx*7.12;g.setAttribute('position',new T.Float32BufferAttribute([X,2.69,-6.12,X,2.69,6.12,X,ridge-.02,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));g.setIndex(sx>0?[0,1,2]:[0,2,1]);g.computeVertexNormals();const m=new T.Mesh(g,wallM);m.castShadow=true;scene.add(m);
  box(.06,.12,12.4,sx*7.13,2.68,0,cream,{r:0,cs:false})});
 [1,-1].forEach(s=>box(14.2,.5,.2,0,2.95,s*6,wallM,{r:0,cs:false}));
 /* calhas e prumadas */
 const gm=M(0x7e8588,{metalness:.5,roughness:.5,side:T.DoubleSide});
 [1,-1].forEach(s=>{const gt=new T.Mesh(new T.CylinderGeometry(.065,.065,LX-.2,10,1,true,Math.PI/2,Math.PI),gm);gt.rotation.z=Math.PI/2;gt.rotation.y=0;gt.position.set(0,eave-.2,s*(E+.07));gt.rotation.x=0;scene.add(gt);
  [-1,1].forEach(sx=>{const x=sx*7.1;cyl(.035,.035,eave-.35,x*1.02,(eave-.35)/2,s*(E+.07),gm,null,8);box(.12,.05,.14,x*1.02,eave-.3,s*(E+.07),gm,{r:0,cs:false});box(.14,.06,.14,x*1.02,.04,s*(E+.07)+s*.05,gm,{r:0,cs:false})})});
 /* chaminé de pedra com chapéu e fumaça leve */
 const cx=-4.1,cz=-2.3,cy=ridge-Math.abs(cz)*Math.tan(th)+.35;
 const stoneT=tex(64,64,(g,w,h)=>{g.fillStyle='#8c8780';g.fillRect(0,0,w,h);for(let r=0;r<8;r++){for(let c=0;c<4;c++){const x=c*16+(r%2)*8,l=48+Math.random()*16;g.fillStyle=`hsl(${28+Math.random()*10},${6+Math.random()*8}%,${l}%)`;g.fillRect(x+1,r*8+1,14,6)}}});
 const chm=M(0xffffff,{map:stoneT,roughness:1});stoneT.wrapS=stoneT.wrapT=T.RepeatWrapping;stoneT.repeat.set(1,2);
 box(.8,2.6,.8,cx,cy+.9,cz,chm,{r:0});box(1.0,.12,1.0,cx,cy+2.25,cz,M(0x6e6a64),{r:0});cyl(.13,.15,.36,cx,cy+2.5,cz,M(0xa4623e,{roughness:1}),null,10);
 const sT=MX.TX.mist;for(let i=0;i<4;i++){const s=new T.Sprite(new T.SpriteMaterial({map:sT,color:0xcfd6d8,transparent:true,depthWrite:false,opacity:0}));s.userData={k:i/4};scene.add(s);smoke.push(s)}
 smoke.base=[cx,cy+2.75,cz];
 /* telhadinho da varanda: levemente inclinado e com o mesmo telhado */
 const pm=new T.Mesh(new T.BoxGeometry(3.6,.12,2.0),sm);pm.position.set(0,2.62,6.95);pm.rotation.x=.1;pm.castShadow=true;scene.add(pm);
 box(3.6,.1,.05,0,2.5,7.93,cream,{r:0,cs:false});
 return{ridge,eave}}

/* ---------- cortinas plissadas, animadas na GPU ---------- */
let linen=null;const cmat=new Map();
function cmatFor(col,cloth){const key=col+'|'+cloth;if(cmat.has(key))return cmat.get(key);
 if(!linen){linen=tex(64,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<w;i+=2){g.fillStyle=`rgba(0,0,0,${.03+Math.random()*.05})`;g.fillRect(i,0,1,h);g.fillRect(0,i,w,1)}});linen.wrapS=linen.wrapT=T.RepeatWrapping;linen.repeat.set(4,6)}
 const m=M(col,{map:linen,roughness:1,side:T.DoubleSide,transparent:true,opacity:cloth?1:.9});
 m.onBeforeCompile=sh=>{sh.uniforms.uT=U.t;sh.uniforms.uG=U.g;sh.vertexShader='uniform float uT;uniform float uG;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float kk=clamp(1.-uv.y,0.,1.);float ph=modelMatrix[3].x*.7+modelMatrix[3].z*.9+modelMatrix[3].y;
 float sw=kk*kk*(.04+.1*(.5+.5*sin(uT*.9+position.x*2.5+position.y*.8+ph)))*(1.+uG*2.5)+kk*.012*sin(uT*2.3+position.x*9.+ph)*(1.+uG*3.);
 transformed.z+=sw;transformed.x+=sw*.15*sin(uT*.7+ph);`)};
 cmat.set(key,m);return m}
/* nx,nz: normal do plano da cortina (aponta para dentro do cômodo) */
function cortina(x,y,z,nx,nz,w,h,col,rodSim){
 const cloth=h<1.5&&!rodSim,Ns=Math.max(10,Math.round(w/.07)),Nv=cloth?4:8,g=new T.PlaneGeometry(w,h,Ns,Nv),p=g.attributes.position,P=Math.max(3,Math.round(w/(cloth?.18:.11))),A=cloth?.018:.034;
 for(let i=0;i<p.count;i++){const u=p.getX(i)/w+.5,yy=p.getY(i)/h+.5;let px=p.getX(i);
  if(!cloth){const tie=Math.exp(-Math.pow((yy-.38)/.12,2));px*=1-.2*tie;p.setZ(i,Math.sin(u*Math.PI*2*P)*A*(.55+.45*(1-yy*.4))+tie*.03)}else p.setZ(i,Math.sin(u*Math.PI*2*P)*A);p.setX(i,px)}
 g.computeVertexNormals();
 const gr=new T.Group();gr.position.set(x,y,z);gr.rotation.y=Math.atan2(nx,nz);scene.add(gr);
 const m=new T.Mesh(g,cmatFor(col,cloth));m.castShadow=!cloth;gr.add(m);
 if(!cloth){const rod=cyl(.014,.014,w+.16,0,h/2-.03,.03,goldM,gr,6);rod.rotation.z=Math.PI/2;[-1,1].forEach(s=>sph(.028,s*(w/2+.09),h/2-.03,.03,goldM,1,1,1,gr))}
 return gr}

/* ---------- banheiro ---------- */
function banheiro(){
 const wh=M(0xf1f1ee,{roughness:.25}),wood=M(0x8a6a48,{map:woodT,roughness:.7}),chrome=M(0xcfd3d6,{metalness:1,roughness:.2}),tile=M(0xdfe7e4,{roughness:.35});
 /* divisórias */
 wall('z',4.9,-3.7,0,[]);wall('x',-3.7,4.9,7,[]);
 /* faixa de azulejo até a altura do peito, nas faces internas */
 box(.02,1.1,3.55,5.0,.55,-1.88,tile,{r:0,cs:false});box(2.0,1.1,.02,5.95,.55,-3.59,tile,{r:0,cs:false});box(.02,1.1,3.5,6.89,.55,-1.85,tile,{r:0,cs:false});
 box(.03,.04,3.55,5.0,1.12,-1.88,M(0x6f8f8a),{r:0,cs:false});box(2.0,.04,.03,5.95,1.12,-3.59,M(0x6f8f8a),{r:0,cs:false});
 /* banheira junto à parede leste */
 box(.74,.55,1.62,6.5,.275,-2.75,wh,{col:1,r:.07});box(.58,.02,1.46,6.5,.56,-2.75,M(0xdce6ea,{roughness:.15}),{cs:false,r:0});
 cyl(.025,.025,.14,6.5,.66,-3.45,chrome,null,8);const sp=cyl(.015,.015,.14,6.5,.72,-3.38,chrome,null,6);sp.rotation.x=Math.PI/2;cyl(.035,.035,.04,6.4,.66,-3.45,chrome,null,8);cyl(.035,.035,.04,6.6,.66,-3.45,chrome,null,8);
 /* toalha dobrada na borda e esponja */
 box(.25,.06,.5,6.5,.6,-1.97,M(0xe8dcc8),{r:.02});sph(.06,6.38,.6,-3.2,M(0xd9c14a,{roughness:1}),1,.7,1);
 /* vaso sanitário na parede oeste */
 box(.22,.42,.42,5.14,.62,-3.18,wh,{r:.04});const bowl=sph(.22,5.4,.34,-3.18,wh,1.25,.8,.95);box(.5,.34,.4,5.34,.2,-3.18,wh,{col:1,r:.1});box(.4,.04,.36,5.4,.52,-3.18,M(0xf8f6f0,{roughness:.3}),{r:.02});
 cyl(.03,.03,.02,5.14,.84,-3.18,chrome,null,8);
 /* pia com gabinete e espelho na parede oeste */
 box(.46,.78,.8,5.25,.39,-1.0,wood,{col:1,r:.02});box(.5,.04,.86,5.25,.8,-1.0,M(0xe9e4d8,{roughness:.3}),{r:.01});sph(.2,5.27,.8,-1.0,wh,1,.18,1.3);
 cyl(.015,.015,.2,5.1,.92,-1.0,chrome,null,6);const sp2=cyl(.012,.012,.12,5.17,1.02,-1.0,chrome,null,6);sp2.rotation.z=Math.PI/2;
 box(.03,.74,.58,5.01,1.62,-1.0,M(0x3b2a1e),{r:0,cs:false});
 const mr=new T.Mesh(new T.PlaneGeometry(.52,.68),new T.MeshStandardMaterial({color:0xcfd8dc,metalness:1,roughness:.06,envMap:skyCube,envMapIntensity:.8}));mr.rotation.y=Math.PI/2;mr.position.set(5.025,1.62,-1.0);scene.add(mr);
 /* frascos, sabonete, escova, copo */
 [[5.2,-.75,0xb9d8c8,.09],[5.3,-.68,0xd9a05b,.07],[5.18,-1.25,0xe8ddca,.06]].forEach(q=>cyl(.03,.03,q[3]+.05,q[0],.82+q[3]/2,q[1],M(q[2],{roughness:.3}),null,8));
 box(.1,.03,.07,5.35,.83,-1.3,M(0xf0e2c6),{r:.012});cyl(.03,.025,.09,5.14,.86,-1.2,M(0x9bb5c4,{roughness:.1}),null,8);
 /* prateleira de parede, cesto e papel higiênico */
 box(.18,.03,.7,5.06,1.35,-3.0,wood,{r:0});cyl(.06,.06,.1,5.07,1.41,-3.15,M(0xf4efe6),null,10);cyl(.04,.04,.1,5.07,1.4,-2.92,M(0xc9a27a),null,8);
 box(.3,.3,.3,5.35,.15,-2.55,M(0xb98a5a,{roughness:1}),{col:0,r:.04});
 /* varão com toalhas na divisória sul */
 const rod=cyl(.012,.012,.9,5.95,1.35,-3.55,goldM,null,6);rod.rotation.z=Math.PI/2;box(.46,.7,.03,5.7,1.0,-3.54,M(0xe8e2d2,{roughness:1}),{r:.01});box(.4,.64,.03,6.2,1.02,-3.54,M(0x8fb0b4,{roughness:1}),{r:.01});
 /* tapete e piso */
 box(.55,.015,.85,5.75,.035,-1.6,M(0xd9c7a0,{roughness:1}),{cs:false,r:0});box(.4,.016,.7,5.75,.04,-1.6,M(0x6f8f9a,{roughness:1}),{cs:false,r:0});
 /* janelinha alta e cortina curta */
 win('z',-1.95,1.4,2.0,7,.6);cortina(6.92,1.7,-1.95,-1,0,.6,.7,0xe8dcc8,true);
 /* luz */
 const bl=plight(0xffe6c0,.75,6,5.9,2.2,-1.9);const lamp=cyl(.01,.01,.35,5.9,2.5,-1.9,darkM,null,4);const gl=sph(.1,5.9,2.3,-1.9,glowM(0xffe6c0,1.8));lamps.push({s:gl,l:bl});
 inter.push({x:5.5,z:-1.0,r:1.5,label:()=>'Olhar no espelho',act:()=>say('O rosto de quem acordou cedo demais. O vapor de um banho antigo ainda marca o canto do espelho.')});
 inter.push({x:6.0,z:-2.9,r:1.6,label:()=>'Examinar a banheira',act:()=>say('Há um patinho de borracha de pé na borda da banheira e uma toalha dobrada. Alguém aqui mora com um bebê.')});
 /* patinho */
 {const y=M(0xf0c230,{roughness:.4});sph(.05,6.5,.64,-2.2,y,1,.85,1.1);sph(.032,6.5,.71,-2.24,y);box(.03,.012,.03,6.5,.7,-2.28,M(0xe07a24),{r:.004,cs:false})}
}

/* ---------- varanda ---------- */
function alpendre(){
 const wood=M(0x8a6a48,{map:woodT,roughness:.7}),dk=M(0x5c4630);
 /* banco com almofada e manta */
 box(.95,.06,.38,-1.0,.5,6.35,wood,{col:1,r:.01});box(.95,.5,.06,-1.0,.78,6.15,wood,{r:.01});[-.42,.42].forEach(dx=>box(.06,.46,.06,-1.0+dx,.25,6.35,dk,{r:0}));
 box(.4,.12,.3,-1.2,.58,6.35,M(0xb9605a,{roughness:1}),{r:.05});box(.5,.05,.34,-.82,.56,6.35,M(0x6f8fa6,{roughness:1}),{r:.02}).rotation.z=.04;
 /* tapete na entrada */
 box(1.1,.015,.6,0,.108,7.1,M(0xb98a5a,{roughness:1}),{cs:false,r:0});box(.9,.016,.46,0,.112,7.1,M(0x5a3b2b,{roughness:1}),{cs:false,r:0});
 /* vasos de flores */
 [[1.25,7.35,.4],[-1.3,7.4,.3],[1.2,6.25,.28]].forEach(([x,z,s],k)=>{cyl(.17*s/.3,.12*s/.3,.3*s/.3,x,.1+.15*s/.3,z,M(0xa8573a,{roughness:1}),null,10);const ff=[0xf5b9c8,0xf0d060,0xfffff2][k];for(let i=0;i<7;i++){const a=i*.9,d=.1*Math.random();sph(.05,x+Math.cos(a)*d,.5*s/.3+Math.random()*.1+.06,z+Math.sin(a)*d,M(ff,{roughness:.8}));}
  sph(.2*s/.3,x,.4*s/.3+.1,z,M(0x3f6a34,{roughness:1}),1,.7,1)});
 /* lanternas nos postes */
 [-1.5,1.5].forEach((x,i)=>{const y=2.05;box(.04,.04,.3,x,2.3,7.55,dk,{r:0,cs:false});cyl(.003,.003,.2,x,2.2,7.4,dk,null,3);const l=cyl(.06,.05,.14,x,y,7.4,glowM(0xffd9a0,2.2),null,8);cyl(.07,.07,.02,x,y+.1,7.4,dk,null,8);cyl(.07,.07,.02,x,y-.09,7.4,dk,null,8);
  const h=new T.Sprite(new T.SpriteMaterial({map:glowT,color:0xffcf8a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.6}));h.scale.set(.9,.9,1);h.position.set(x,y,7.4);scene.add(h);lamps.push({h,b:.6,i})});
 /* lenha empilhada ao lado da porta */
 {const n=21,im=new T.InstancedMesh(new T.CylinderGeometry(.065,.065,.55,7),M(0xffffff,{roughness:1}),n);let k=0;for(let r=0;r<4;r++)for(let c=0;c<6-r*1;c++){if(k>=n)break;const x=.82+c*.13+r*.065,y=.18+r*.115;D.position.set(x,y,6.18);D.rotation.set(0,0,0);D.rotateX(Math.PI/2);D.scale.set(1,1,1);D.updateMatrix();im.setMatrixAt(k,D.matrix);cc.setHSL(.07+Math.random()*.03,.35,.2+Math.random()*.12);im.setColorAt(k,cc);k++}
  im.count=k;im.castShadow=true;scene.add(im);box(.05,.4,.55,.74,.3,6.18,dk,{r:0});box(.05,.4,.55,1.66,.3,6.18,dk,{r:0});}
 /* floreiras nas janelas da frente */
 [-4.5,4.5].forEach(x=>{box(1.3,.17,.24,x,.8,6.14,wood,{r:.01});for(let i=0;i<16;i++){const a=-.6+i*.08;sph(.06,x+(i/15-.5)*1.15,.93+Math.random()*.06,6.14+Math.random()*.05,M(i%3==0?0xf5b9c8:i%3==1?0xfffff2:0x3f6a34,{roughness:.9}),1,.8,1)}});
 /* trepadeiras na fachada */
 const hg=new T.PlaneGeometry(.5,1.6,1,4).translate(0,-.8,0),N=22,hi=new T.InstancedMesh(hg,MX.hangMat(MX.TX.vine),N);
 for(let i=0;i<N;i++){const side=i%2?1:-1,x=side*(5.2+Math.random()*1.7),s=rr(.8,1.4);D.position.set(x,2.7-Math.random()*.2,6.14);D.rotation.set(0,Math.random()*.5-.25,0);D.scale.set(s,s*rr(.8,1.3),s);D.updateMatrix();hi.setMatrixAt(i,D.matrix);cc.setHSL(rr(.24,.32),rr(.25,.4),rr(.5,.8));hi.setColorAt(i,cc)}
 scene.add(hi);
 /* mesma trepadeira, na empena lateral */
 const h2=new T.InstancedMesh(hg,MX.hangMat(MX.TX.vine),10);for(let i=0;i<10;i++){const s=rr(.8,1.4);D.position.set(7.14,2.7-Math.random()*.2,-4+i*.9);D.rotation.set(0,Math.PI/2,0);D.scale.set(s,s,s);D.updateMatrix();h2.setMatrixAt(i,D.matrix);cc.setHSL(rr(.24,.32),rr(.25,.4),rr(.5,.8));h2.setColorAt(i,cc)}scene.add(h2);
}

/* ---------- feixes de luz que entram pelas janelas (aditivos, só decorativos) ---------- */
function feixes(){
 /* [x,z,nx,nz]: posição da janela e direção para dentro do cômodo */
 [[-4.5,6,0,-1],[4.5,6,0,-1],[7,3,-1,0],[4,-6,0,1],[-7,-3.5,1,0]].forEach(([x,z,nx,nz],i)=>{
  const w=1.5,len=3.6,g=new T.PlaneGeometry(w,len).translate(0,len/2,0),mat=new T.MeshBasicMaterial({map:rayT,transparent:true,opacity:.0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,color:0xd7e4f0});
  const gr=new T.Group();gr.position.set(x-nx*.1*0,1.9,z);const dir=new T.Vector3(nx*.55,-.82,nz*.55).normalize();gr.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().negate().multiplyScalar(-1));
  /* a malha cresce na direção "dir": o eixo +y do plano aponta para onde a luz vai */
  gr.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);
  gr.add(new T.Mesh(MX.cross(g),mat));gr.userData={ph:i*1.7};scene.add(gr);shaftsW.push({gr,mat})})}

function update(dt,tt){
 const fora=!inside(),r=typeof rev=='number'?rev:0;
 smoke.forEach((s,i)=>{const k=(tt*.07+s.userData.k)%1;s.position.set(smoke.base[0]+k*1.4+Math.sin(tt*.5+i)*.2,smoke.base[1]+k*2.6,smoke.base[2]+Math.sin(tt*.3+i*2)*.15);s.scale.setScalar(.5+k*1.8);s.material.opacity=Math.sin(Math.PI*k)*.2;s.visible=fora})
 lamps.forEach((q,i)=>{if(q.h){q.h.material.opacity=q.b*(.85+.15*Math.sin(tt*7.3+i*3)*Math.sin(tt*3.1+i))}});
 shaftsW.forEach((q,i)=>{q.mat.opacity=(.035+.05*(.5+.5*Math.sin(tt*.2+q.gr.userData.ph)))*(.5+r*.8)});
 /* goteiras do beiral */
 if(fora&&typeof dropAt=='function'&&Math.random()<dt*(1.5+rainK*3)){const s=Math.random()<.5?1:-1,x=rr(-6.8,6.8);if(Math.hypot(x-px,7-pz)<30)dropAt(x,2.6,s*7.0)}}

return{telhado,cortina,banheiro,alpendre,feixes,update}})();
