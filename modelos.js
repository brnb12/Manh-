/* =========================================================
   MODELOS.JS — modelagem procedural orgânica (Three.js r128)
   Cabeça esculpida, mãos, pés, cabelo, tecidos drapeados,
   homem dormindo e bebê. Não depende do game.js.
   ========================================================= */
const MD=(function(){
const T=THREE,PI=Math.PI;
let _s=11;const rn=()=>(_s=_s*16807%2147483647)/2147483647,RR=(a,b)=>a+(b-a)*rn();
const hash=(x,y,z)=>{const h=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return h-Math.floor(h)};
const sm=t=>t*t*(3-2*t),cl=(v,a,b)=>Math.min(b,Math.max(a,v));
function vn(x,y,z){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=sm(x-ix),fy=sm(y-iy),fz=sm(z-iz);let v=0;
 for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++)v+=hash(ix+a,iy+b,iz+c)*(a?fx:1-fx)*(b?fy:1-fy)*(c?fz:1-fz);return v}
const lerpA=(a,t)=>{const f=t*(a.length-1),i=Math.min(a.length-2,Math.floor(f));return a[i]+(a[i+1]-a[i])*(f-i)};
function ctex(w,h,f,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=4;return t}

/* ---- junta várias geometrias em uma só ---- */
function mergeG(list){const P=[],N=[],U=[],C=[],I=[];let o=0,hasC=false;
 list.forEach(g=>{if(g.attributes.color)hasC=true});
 list.forEach(g=>{const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color;
  for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));U.push(u?u.getX(i):0,u?u.getY(i):0);
   if(hasC){if(c)C.push(c.getX(i),c.getY(i),c.getZ(i));else C.push(1,1,1)}}
  if(g.index)for(let i=0;i<g.index.count;i++)I.push(g.index.getX(i)+o);else for(let i=0;i<p.count;i++)I.push(i+o);o+=p.count});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
 if(hasC)g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g}

/* ---- tubo de raio variável ao longo de uma curva (membros, dedos, galhos, patas) ---- */
function tube(pts,radii,o){o=o||{};const seg=o.seg||18,rad=o.rad||10,ex=o.ex||1,cv=new T.CatmullRomCurve3(pts),fr=cv.computeFrenetFrames(seg,false);
 const P=[],U=[],I=[];
 for(let i=0;i<=seg;i++){const t=i/seg,p=cv.getPointAt(t);let r=lerpA(radii,t);if(o.wr)r*=1+o.wr*(vn(p.x*o.wf,p.y*o.wf,p.z*o.wf)-.5)*2;
  const n=fr.normals[i],b=fr.binormals[i];
  for(let j=0;j<=rad;j++){const a=j/rad*PI*2,c=Math.cos(a)*ex,s=Math.sin(a);P.push(p.x+(n.x*c+b.x*s)*r,p.y+(n.y*c+b.y*s)*r,p.z+(n.z*c+b.z*s)*r);U.push(j/rad,t*(o.uvl||1))}}
 for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;I.push(a,b,a+1,b,b+1,a+1)}
 if(o.cap!==false){[0,seg].forEach((ring,k)=>{const c=cv.getPointAt(ring/seg),ci=P.length/3;P.push(c.x,c.y,c.z);U.push(.5,ring/seg);
  for(let j=0;j<rad;j++){const a=ring*(rad+1)+j;k?I.push(a,a+1,ci):I.push(a+1,a,ci)}})}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}

/* ---- loft: corpo por seções elípticas (tronco) ---- */
function loft(secs,o){o=o||{};const rad=o.rad||22,seg=o.seg||24,P=[],U=[],I=[];
 const k=f=>secs.map(s=>s[f]);
 for(let i=0;i<=seg;i++){const t=i/seg,y=lerpA(k('y'),t),rx=lerpA(k('rx'),t),rz=lerpA(k('rz'),t),cx=lerpA(k('cx'),t),cz=lerpA(k('cz'),t);
  for(let j=0;j<=rad;j++){const a=j/rad*PI*2;let w=1;if(o.wr)w=1+o.wr*(vn(Math.cos(a)*3,y*o.wf,Math.sin(a)*3)-.5)*2;
   P.push(cx+Math.cos(a)*rx*w,y,cz+Math.sin(a)*rz*w);U.push(j/rad,t)}}
 for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;I.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}

/* ---- elipsoide deformável ---- */
function blob(rx,ry,rz,x,y,z,fn,ws,hs){const g=new T.SphereGeometry(1,ws||14,hs||10),p=g.attributes.position;
 for(let i=0;i<p.count;i++){let a=p.getX(i),b=p.getY(i),c=p.getZ(i);if(fn){const q=fn(a,b,c);a=q[0];b=q[1];c=q[2]}p.setXYZ(i,a*rx+x,b*ry+y,c*rz+z)}g.computeVertexNormals();return g}

/* =========================================================
   CABEÇA — esfera esculpida: nariz, arcada, órbitas,
   bochechas, queixo. Cores por vértice (barba rala, lábios)
   ========================================================= */
const SK={man:[.78,.50,.38],baby:[.90,.60,.50]};
function mkHead(B){const rx=B.rx,ry=B.ry,rz=B.rz,g2=(a,b)=>Math.exp(-(a*a+b*b));
 function f(dx,dy,dz){let x=dx,y=dy,z=dz;const lo=Math.max(0,-y),fr=Math.max(0,z);
  x*=1-B.taper*Math.pow(lo,1.35);z*=1-B.taperZ*lo;
  let px=x*rx,py=y*ry,pz=z*rz;
  pz+=B.nose*g2(x/.12,(y+.12)/.32)*fr*fr+B.nose*.35*g2(x/.07,(y-.12)/.32)*fr;
  const wing=g2((Math.abs(x)-.2)/.1,(y+.24)/.09)*fr;pz+=B.nose*.35*wing;px+=Math.sign(x)*B.nose*.12*wing;
  pz+=B.brow*g2(x/.75,(y-.3)/.09)*fr;
  pz-=B.sock*g2((Math.abs(x)-.36)/.15,(y-.12)/.11)*fr;
  pz+=B.cheek*g2((Math.abs(x)-.5)/.22,(y+.3)/.2)*fr;px+=Math.sign(x)*B.cheek*.4*g2((Math.abs(x)-.55)/.2,(y+.3)/.2)*fr;
  pz+=B.chin*sm(cl((-y-.55)/.4,0,1))*fr;pz-=B.lipdent*g2(x/.4,(y+.55)/.05)*fr;
  px+=(vn(dx*4,dy*4,dz*4)-.5)*B.irr;py+=(vn(dx*4+9,dy*4,dz*4)-.5)*B.irr;
  return [px,py,pz]}
 const g=new T.SphereGeometry(1,56,44),p=g.attributes.position,col=[],sk=B.skin;
 for(let i=0;i<p.count;i++){const dx=p.getX(i),dy=p.getY(i),dz=p.getZ(i),q=f(dx,dy,dz);p.setXYZ(i,q[0],q[1],q[2]);
  let r=sk[0],gg=sk[1],b=sk[2];const fr=Math.max(0,dz),n=vn(dx*30,dy*30,dz*30)*.06-.03;
  const st=B.stubble*sm(cl((-dy-.2)/.35,0,1))*sm(cl((fr-.1)/.3,0,1))*(1-g2(dx/.3,(dy+.55)/.12)*.9);
  r=r*(1-.3*st)+.1*st;gg=gg*(1-.3*st)+.07*st;b=b*(1-.28*st)+.06*st;
  const lip=g2(dx/.32,(dy+.55)/.075)*fr;r+=.1*lip;gg-=.06*lip;b-=.03*lip;
  const ch=g2((Math.abs(dx)-.5)/.22,(dy+.28)/.2)*fr*B.blush;r+=.1*ch;gg-=.01*ch;
  const ey=g2((Math.abs(dx)-.36)/.2,(dy-.0)/.1)*fr;r-=.03*ey;gg-=.03*ey;
  col.push(r+n,gg+n,b+n)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
 function P(ux,uy,off){const z=Math.sqrt(Math.max(.0001,1-ux*ux-uy*uy)),a=f(ux,uy,z),e=.02,
   zx=Math.sqrt(Math.max(.0001,1-(ux+e)*(ux+e)-uy*uy)),zy=Math.sqrt(Math.max(.0001,1-ux*ux-(uy+e)*(uy+e))),
   bx=f(ux+e,uy,zx),by=f(ux,uy+e,zy),t1=new T.Vector3(bx[0]-a[0],bx[1]-a[1],bx[2]-a[2]),t2=new T.Vector3(by[0]-a[0],by[1]-a[1],by[2]-a[2]),
   n=new T.Vector3().crossVectors(t1,t2).normalize();if(n.z<0)n.negate();return{p:new T.Vector3(a[0],a[1],a[2]).addScaledVector(n,off||0),n}}
 return{geo:g,P,f,rx,ry,rz}}

const LC=h=>new T.Color(h).convertSRGBToLinear();
const mat={
 plain:h=>new T.MeshStandardMaterial({color:LC(h),roughness:.7,emissive:0x4a1a10,emissiveIntensity:.26}),
 skin:()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:0,emissive:0x3a1208,emissiveIntensity:.28}),
 soft:(c,r)=>new T.MeshStandardMaterial({color:LC(c),roughness:r==null?.7:r}),
 cloth:(map,c,r)=>new T.MeshStandardMaterial({map:map,color:LC(c||0xffffff),roughness:r==null?.95:r,side:T.DoubleSide})};

/* ---- mão: palma + dedos com articulação + polegar + unhas ---- */
function hand(S,skinM,o){o=o||{};const g=new T.Group(),curl=o.curl==null?.3:o.curl,fingers=[];
 g.add(new T.Mesh(blob(.040*S,.046*S,.015*S,0,0,0,(a,b,c)=>[a*(1-.12*b),b,c*(1+.15*(1-Math.abs(a)))],18,12),skinM));
 const nailM=mat.soft(0xe8c4b4,.35);
 [[-.027,.040,.034,.8],[-.009,.044,.040,1],[.010,.044,.041,1.02],[.028,.040,.033,.82]].forEach((d,i)=>{
  const fg=new T.Group();fg.position.set(d[0]*S,d[1]*S,0);const L=d[2]*S,c=curl*(1+i*.08);
  const pts=[new T.Vector3(0,0,0),new T.Vector3(0,L*.5,L*.12*c),new T.Vector3(0,L*.88,L*.12*c+L*.2*c*c),new T.Vector3(0,L*1.15,L*.2*c+L*.38*c*c)];
  fg.add(new T.Mesh(tube(pts,[.0092*S*d[3],.0085*S*d[3],.0076*S*d[3],.0058*S*d[3]],{seg:10,rad:8}),skinM));
  const n=new T.Mesh(blob(.0045*S,.0058*S,.0014*S,0,0,0),nailM);const e=pts[3];n.position.set(0,e.y-.004*S,e.z+.0055*S);n.rotation.x=-c*.9;fg.add(n);
  g.add(fg);fingers.push(fg)});
 const th=new T.Group();th.position.set(o.side*.034*S,-.012*S,.004*S);th.rotation.set(0,0,-o.side*.9);
 const tp=[new T.Vector3(0,0,0),new T.Vector3(0,.022*S,.006*S*curl*2),new T.Vector3(0,.042*S,.014*S*curl*2+.004*S)];
 th.add(new T.Mesh(tube(tp,[.0125*S,.0105*S,.0078*S],{seg:8,rad:8}),skinM));g.add(th);fingers.push(th);
 return{g,fingers}}

/* ---- pé descalço com dedos e unhas ---- */
function foot(S,skinM){const g=new T.Group();
 g.add(new T.Mesh(blob(.043*S,.036*S,.125*S,0,.04*S,.07*S,(a,b,c)=>[a*(1-.25*Math.max(0,c)),b*(1-.35*Math.max(0,c)+.1*Math.max(0,-c)),c],16,12),skinM));
 [[-.026,.017],[-.013,.013],[0,.011],[.013,.010],[.025,.009]].forEach((t,i)=>{
  g.add(new T.Mesh(blob(t[1]*S,t[1]*.85*S,t[1]*1.4*S,t[0]*S,.034*S,(.205-i*.004)*S),skinM));
  g.add(new T.Mesh(blob(t[1]*.6*S,.0018*S,t[1]*.8*S,t[0]*S,.034*S+t[1]*.8*S,(.208-i*.004)*S),mat.soft(0xe6c7b8,.3)))});
 return g}

/* ---- orelha ---- */
function ear(S,skinM,side){const g=new T.Group();
 const rim=new T.Mesh(blob(.007*S,.028*S,.018*S,0,0,0,null,12,10),skinM);rim.rotation.y=side*.35;g.add(rim);
 const inn=new T.Mesh(blob(.004*S,.018*S,.011*S,side*.002*S,.002*S,.002*S),new T.MeshStandardMaterial({color:LC(0xa5584a),roughness:.7}));inn.rotation.y=side*.35;g.add(inn);
 g.add(new T.Mesh(blob(.007*S,.008*S,.008*S,side*.002*S,-.03*S,.003*S),skinM));return g}

/* ---- cabelo: casca irregular + mechas em fita ---- */
let strandT=null;
function hair(h,o){const rx=h.rx,sg=new T.SphereGeometry(1,48,36),p=sg.attributes.position,keep=[],col=[],c0=new T.Color(o.color).convertSRGBToLinear();
 const hl=(dx,dy,dz)=>{let v=o.line+(-.55-o.line)*sm(cl((.45-dz)/.95,0,1));if(Math.abs(dx)>.8&&dz>-.3&&dz<.7)v=Math.max(v,.0);return v};
 for(let i=0;i<p.count;i++){const dx=p.getX(i),dy=p.getY(i),dz=p.getZ(i),q=h.f(dx,dy,dz),n=vn(dx*9,dy*9,dz*9);
  keep.push(dy>hl(dx,dy,dz)+(vn(dx*14,dy*14,dz*14)-.5)*.1);const th=o.th+n*o.tuft;
  const nx=dx/h.rx,ny=dy/h.ry,nz=dz/h.rz,nl=Math.hypot(nx,ny,nz)||1;
  p.setXYZ(i,q[0]+nx/nl*th,q[1]+ny/nl*th,q[2]+nz/nl*th);
  const s=.8+n*.5+(vn(dx*40,dy*40,dz*40)-.5)*.3;col.push(c0.r*s,c0.g*s,c0.b*s)}
 const I=[],id=sg.index;for(let i=0;i<id.count;i+=3){const a=id.getX(i),b=id.getX(i+1),c=id.getX(i+2);if(keep[a]&&keep[b]&&keep[c])I.push(a,b,c)}
 sg.setIndex(I);sg.setAttribute('color',new T.Float32BufferAttribute(col,3));sg.computeVertexNormals();
 if(!strandT)strandT=ctex(32,64,(g,w,hh)=>{g.clearRect(0,0,w,hh);for(let i=0;i<7;i++){const x=3+i*4.2;g.strokeStyle=`rgba(255,255,255,${.5+rn()*.5})`;g.lineWidth=1.3+rn();g.beginPath();g.moveTo(w/2+(x-w/2)*.2,0);g.quadraticCurveTo(x,hh*.5,w/2+(x-w/2)*.35,hh);g.stroke()}});
 const strips=[];
 for(let k=0;k<o.strands;k++){let dx,dy,dz,tries=0;do{dx=RR(-1,1);dy=RR(-.3,1);dz=RR(-1,1);const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l}while(dy<=hl(dx,dy,dz)+.05&&++tries<40);
  const q=h.f(dx,dy,dz),pos=new T.Vector3(q[0],q[1],q[2]),n=new T.Vector3(dx/h.rx,dy/h.ry,dz/h.rz).normalize();
  const fl=new T.Vector3(dx,dy-.9,dz*.5-.2).normalize();fl.addScaledVector(n,-fl.dot(n)).normalize();if(dy>.85)fl.set(dx*2,0,dz*2-.3).normalize();
  const L=o.len*RR(.7,1.3),w=.0042*rx/.078*RR(.8,1.4),sd=new T.Vector3().crossVectors(n,fl).normalize().multiplyScalar(w);
  const a=pos.clone().addScaledVector(n,o.th*.8),b=a.clone().addScaledVector(fl,L*.5).addScaledVector(n,.005*rx/.078),c=b.clone().addScaledVector(fl,L*.5).addScaledVector(n,-.003-L*.25);
  const g=new T.BufferGeometry(),V=[a.clone().sub(sd),a.clone().add(sd),b.clone().sub(sd),b.clone().add(sd),c.clone().sub(sd.clone().multiplyScalar(.2)),c.clone().add(sd.clone().multiplyScalar(.2))],Pp=[];V.forEach(v=>Pp.push(v.x,v.y,v.z));
  g.setAttribute('position',new T.Float32BufferAttribute(Pp,3));g.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,0,.5,1,.5,0,0,1,0],2));g.setIndex([0,2,1,1,2,3,2,4,3,3,4,5]);
  const s=.7+rn()*.6,cc=[];for(let i=0;i<6;i++)cc.push(c0.r*s,c0.g*s,c0.b*s);g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.computeVertexNormals();strips.push(g)}
 const gr=new T.Group();
 gr.add(new T.Mesh(sg,new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide})));
 if(strips.length)gr.add(new T.Mesh(mergeG(strips),new T.MeshStandardMaterial({vertexColors:true,map:strandT,alphaTest:.4,roughness:.7,side:T.DoubleSide})));
 return gr}

/* ---- rosto completo: cabeça, pálpebras fechadas, cílios, sobrancelhas, boca, ouvidos, narinas, cabelo ---- */
function face(o){const B=Object.assign({rx:.078,ry:.116,rz:.098,taper:.30,taperZ:.1,nose:.034,brow:.008,sock:.010,cheek:.008,chin:.010,lipdent:.002,irr:.003,stubble:0,blush:.95,skin:SK.man},o),
 S=B.rx/.078,h=mkHead(B),g=new T.Group(),skM=mat.skin(),skP=mat.plain(o.plain||0xd4a891);
 g.add(new T.Mesh(h.geo,skM));
 const lidM=new T.MeshStandardMaterial({color:LC(B.lid||0xc9937e),roughness:.55,emissive:0x2a0c06,emissiveIntensity:.25}),dark=new T.MeshStandardMaterial({color:LC(o.lash||0x1a1009),roughness:.8});
 [-1,1].forEach(s=>{const e=h.P(s*.36,.13,.0015*S),L=new T.Mesh(blob(.0205*S,.0105*S,.0075*S,0,0,0,null,14,10),lidM);L.position.copy(e.p);L.lookAt(e.p.clone().add(e.n));L.rotateZ(s*-.08);g.add(L);
  const la=new T.Mesh(new T.TorusGeometry(.0185*S,.0013*S*(o.lashW||1),5,16,PI*.82),dark);la.position.copy(e.p).addScaledVector(e.n,.0045*S);la.quaternion.copy(L.quaternion);la.rotateZ(PI+(PI-PI*.82)/2);la.position.y-=.0015*S;g.add(la);
  const pts=[];for(let i=0;i<=6;i++){const u=i/6,q=h.P(s*(.14+u*.5),.31+Math.sin(u*PI)*.04*(o.brow2||1)-u*.04,.003*S);pts.push(q.p)}
  const bw=(o.browW||.0042)*S;g.add(new T.Mesh(tube(pts,[bw*1.1,bw*1.2,bw,bw*.8,bw*.45],{seg:10,rad:6}),new T.MeshStandardMaterial({color:LC(o.hairColor||0x2a1a10),roughness:.8})));
  const E=ear(S,skP,s);E.position.set(s*B.rx*.98,-.008*S,-.012*S);g.add(E)});
 const open=o.mouthOpen||0,mY=-.56,up=[],lw=[];
 for(let i=0;i<=8;i++){const u=i/8*2-1,ux=u*.3,cup=Math.abs(u)<.35?.012*(1-Math.abs(u)/.35):0;
  up.push(h.P(ux,mY+.012*(1-u*u)+.02-Math.abs(u)*.01+cup,.0035*S).p);lw.push(h.P(ux*.92,mY-.03*(1-u*u)-open*.05-.02+(1-u*u)*.02-Math.abs(u)*.012,.003*S).p)}
 const lipM=new T.MeshStandardMaterial({color:LC(o.lipColor||0xa9605a),roughness:.45,emissive:0x2a0808,emissiveIntensity:.2});
 g.add(new T.Mesh(tube(up,[.003*S,.0045*S,.0055*S,.0045*S,.0038*S,.0045*S,.0055*S,.0045*S,.003*S],{seg:16,rad:6}),lipM));
 g.add(new T.Mesh(tube(lw,[.0028*S,.0055*S,.0072*S,.0078*S,.0075*S,.0078*S,.0072*S,.0055*S,.0028*S],{seg:16,rad:6}),lipM));
 if(open>0){const m=h.P(0,mY-.012-open*.02,-.002*S),gap=new T.Mesh(blob(.021*S,.004*S+open*.004*S,.006*S,0,0,0),new T.MeshStandardMaterial({color:LC(0x2a0c0c),roughness:.9}));gap.position.copy(m.p);gap.lookAt(m.p.clone().add(m.n));g.add(gap)}
 [-1,1].forEach(s=>{const n=h.P(s*.075,-.255,-.001*S),m=new T.Mesh(blob(.0055*S,.0032*S,.004*S,0,0,0),new T.MeshStandardMaterial({color:LC(0x3a1810),roughness:.9}));m.position.copy(n.p);m.lookAt(n.p.clone().add(n.n));m.rotateX(.6);g.add(m)});
 if(o.hair)g.add(hair(h,o.hair));
 return g}

/* ---- tecido drapeado: malha com altura/forma calculadas por função (cobertor, mantinha) ---- */
function cloth(o){const nx=o.nx,nz=o.nz,U=[],I=[];
 function build(t){const pos=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const q=o.at(i/nx,j/nz,t||0);pos.push(q[0],q[1],q[2])}return pos}
 const pos=build(0),g=new T.BufferGeometry();
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)U.push(i/nx*(o.uv||3),j/nz*(o.uv||3)*(o.aspect||1));
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;I.push(a,b,a+1,b,b+1,a+1)}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 const mesh=new T.Mesh(g,o.mat);mesh.castShadow=true;mesh.receiveShadow=true;
 return{mesh,update:t=>{const p=g.attributes.position.array,q=build(t);for(let i=0;i<q.length;i++)p[i]=q[i];g.attributes.position.needsUpdate=true;g.computeVertexNormals()}}}

/* ---- tecidos procedurais ---- */
const TX={};
TX.flannel=()=>TX._f||(TX._f=ctex(128,128,(g,w,h)=>{g.fillStyle='#a9bccb';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){g.fillStyle='rgba(90,120,160,.22)';g.fillRect(i*16,0,6,h);g.fillRect(0,i*16,w,6)}g.fillStyle='rgba(235,240,245,.35)';for(let i=0;i<8;i++){g.fillRect(i*16+9,0,1.5,h);g.fillRect(0,i*16+9,w,1.5)}
 for(let i=0;i<2200;i++){g.fillStyle=`rgba(${rn()<.5?255:20},${rn()<.5?255:20},${rn()<.5?255:30},.025)`;g.fillRect(rn()*w,rn()*h,1,1)}},3,3));
TX.wool=(base,line,rep)=>ctex(128,128,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let y=0;y<h;y+=3){g.strokeStyle='rgba(0,0,0,.09)';g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
 for(let x=0;x<w;x+=3){g.strokeStyle='rgba(255,255,255,.07)';g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
 for(let i=0;i<3000;i++){g.fillStyle=`rgba(${rn()<.5?255:0},${rn()<.5?255:0},${rn()<.5?255:0},.05)`;g.fillRect(rn()*w,rn()*h,1+rn()*2,1)}
 if(line){g.fillStyle=line;g.fillRect(0,h*.2,w,6);g.fillRect(0,h*.2+11,w,3)}},rep||4,rep||4);
TX.stars=()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#f4ecd6';g.fillRect(0,0,w,h);g.fillStyle='rgba(226,176,90,.8)';
 [[20,22],[84,60],[52,100],[108,16],[10,80]].forEach(p=>{g.beginPath();for(let i=0;i<10;i++){const r=i%2?3:7,a=i/10*PI*2-PI/2;g.lineTo(p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r)}g.fill()});
 for(let i=0;i<1800;i++){g.fillStyle=`rgba(${rn()<.5?255:90},${rn()<.5?255:70},60,.05)`;g.fillRect(rn()*w,rn()*h,1,1)}},2,2);

/* =========================================================
   HOMEM DORMINDO — figura em pé (y = altura, rosto +z);
   o jogo deita o grupo com rotation.x = -90°.
   ========================================================= */
function man(){const G=new T.Group(),skM=mat.plain(0xe6b79d),fab=mat.cloth(TX.flannel(),0xffffff,.92);fab.side=T.FrontSide;const V=(x,y,z)=>new T.Vector3(x,y,z);
 const hd=face({stubble:.3,mouthOpen:.4,browW:.0052,hairColor:0x4a2e1c,lash:0x2a1a10,hair:{color:0x5a3822,line:.34,th:.0045,tuft:.007,strands:900,len:.03}});
 const head=new T.Group();head.add(hd);head.position.set(0,1.665,.16);head.rotation.set(-.12,.62,.08);head.scale.setScalar(1.13);G.add(head);
 G.add(new T.Mesh(tube([V(0,1.46,0),V(0,1.55,.06),V(0,1.61,.115)],[.062,.055,.05],{seg:8,rad:12}),skM));
 const tors=new T.Mesh(loft([{y:.90,rx:.175,rz:.115,cx:0,cz:0},{y:1.00,rx:.158,rz:.105,cx:0,cz:.005},{y:1.15,rx:.172,rz:.118,cx:0,cz:.01},{y:1.30,rx:.192,rz:.132,cx:0,cz:.016},{y:1.40,rx:.205,rz:.118,cx:0,cz:.01},{y:1.47,rx:.150,rz:.090,cx:0,cz:0},{y:1.50,rx:.07,rz:.06,cx:0,cz:.01}],{wr:.03,wf:5,seg:22,rad:26}),fab);
 tors.castShadow=true;G.add(tors);
 [-1,1].forEach(s=>G.add(new T.Mesh(tube([V(s*.045,1.505,.085),V(s*.075,1.50,.105),V(s*.115,1.465,.12)],[.012,.016,.012],{seg:6,rad:6}),fab)));
 const btn=mat.soft(0xeee6d6,.3);for(let i=0;i<5;i++){const b=new T.Mesh(blob(.007,.007,.003,0,0,0),btn);b.position.set(0,1.45-i*.1,.118+(i>1?.012:0)+.012);G.add(b)}
 const sl=(p,r)=>{const m=new T.Mesh(tube(p,r,{seg:16,rad:14,wr:.09,wf:22}),fab);m.castShadow=true;G.add(m)};
 sl([V(.195,1.43,0),V(.275,1.28,.025),V(.31,1.19,.055),V(.205,1.11,.118),V(.115,1.06,.168)],[.058,.052,.047,.043,.040]);
 sl([V(-.195,1.43,0),V(-.27,1.28,0),V(-.29,1.17,.01),V(-.265,1.04,0)],[.058,.052,.047,.042]);
 const hr=hand(1,skM,{side:1,curl:.45});hr.g.position.set(.075,1.015,.178);hr.g.rotation.order='YXZ';hr.g.rotation.set(-1.45,0,-.9);G.add(hr.g);
 [-1,1].forEach(s=>{const sx=s*.095,out=s>0;
  const lg=new T.Mesh(tube([V(sx,.93,0),V(sx*1.1,.62,.03),V(sx*1.16,.30,.04),V(sx*1.2,.085,.018)],[.092,.074,.060,.048],{seg:14,rad:12,wr:.09,wf:14}),fab);lg.castShadow=true;G.add(lg);
  const ft=foot(1,skM);ft.position.set(sx*1.2,0,-.03);ft.rotation.set(-.12,s*.2,0);if(out)ft.rotation.set(-.2,.25,0);G.add(ft)});
 G.userData.update=t=>{const b=Math.sin(t*1.45)*.5+.5;tors.scale.set(1+.012*b,1,1+.05*b);head.rotation.x=-.12+Math.sin(t*1.45)*.006};
 G.userData.head=head;return G}

/* =========================================================
   BEBÊ — cabeça proporcionalmente grande, bochechas cheias,
   mãozinhas que abrem e fecham. Deitado de costas, rosto +z
   (o grupo é orientado pelo jogo).
   ========================================================= */
function baby(){const G=new T.Group(),skM=mat.plain(0xf3cbb8),V=(x,y,z)=>new T.Vector3(x,y,z),on=mat.cloth(TX.stars(),0xffffff,.95);on.side=T.FrontSide;
 const hd=face({rx:.064,ry:.07,rz:.066,taper:.2,taperZ:.04,nose:.0075,brow:.0015,sock:.003,cheek:.011,chin:.0025,lipdent:.0005,irr:.0008,stubble:0,blush:1.35,skin:SK.baby,plain:0xf3cbb8,lid:0xd9a592,
  lashW:.7,browW:.0018,brow2:.7,hairColor:0x6b4a2a,lipColor:0xc07a72,mouthOpen:0,lash:0x3a2414,hair:{color:0x7a5230,line:.62,th:.0018,tuft:.003,strands:170,len:.02}});
 hd.rotation.x=-PI/2;const head=new T.Group();head.add(hd);head.position.set(0,0,-.36);head.scale.setScalar(1.15);G.add(head);
 const bodyG=new T.Group(),sq=new T.Mesh(loft([{y:.0,rx:.05,rz:.046,cx:0,cz:0},{y:.08,rx:.062,rz:.05,cx:0,cz:0},{y:.17,rx:.066,rz:.052,cx:0,cz:0},{y:.24,rx:.07,rz:.05,cx:0,cz:0},{y:.275,rx:.046,rz:.04,cx:0,cz:0}],{wr:.03,wf:14,seg:12,rad:16}),on);
 bodyG.add(sq);bodyG.add(new T.Mesh(tube([V(0,.26,0),V(0,.30,.008),V(0,.325,.016)],[.028,.026,.024],{seg:4,rad:10}),skM));
 const arms=[];[-1,1].forEach(s=>{bodyG.add(new T.Mesh(tube([V(s*.062,.235,0),V(s*.085,.2,.012),V(s*.088,.155,.03)],[.022,.02,.018],{seg:8,rad:10,wr:.1,wf:60}),on));
  const h=hand(.46,skM,{side:s,curl:.7});h.g.position.set(s*.088,.135,.034);h.g.rotation.set(-1.0,0,s*.3);bodyG.add(h.g);arms.push(h);
  bodyG.add(new T.Mesh(tube([V(s*.03,.02,0),V(s*.045,-.06,.012),V(s*.05,-.14,0)],[.031,.026,.022],{seg:8,rad:10,wr:.1,wf:50}),on));
  const sock=new T.Mesh(blob(.02,.02,.04,s*.05,-.165,.012),new T.MeshStandardMaterial({color:LC(0xe8d9b8),roughness:.95}));sock.rotation.x=-.5;bodyG.add(sock)});
 bodyG.rotation.x=-PI/2;bodyG.position.set(0,-.014,0);G.add(bodyG);
 /* o tronco "em pé" (y) fica deitado ao longo de -z: cabeça em z=0, pés em z>0 */
 G.userData.update=t=>{const b=Math.sin(t*2.1)*.5+.5;sq.scale.set(1+.02*b,1,1+.07*b);
  arms.forEach((h,i)=>h.fingers.forEach((f,k)=>{if(f.userData.r0==null)f.userData.r0=f.rotation.x;const w=.5+.5*Math.sin(t*.7+i*1.7+k*.5);f.rotation.x=f.userData.r0+(w-.5)*.5}));
  head.rotation.z=-.6+Math.sin(t*.37)*.035};
 G.userData.head=head;G.userData.arms=arms;return G}


/* =========================================================
   CENA DO QUARTO: homem na cama (cobertor drapeado + travesseiro)
   e bebê no berço (mantinha). Coordenadas do mundo do jogo.
   ========================================================= */
function pillow(rx,ry,rz,x,y,z,matr){const sg=n=>n<0?-1:1,g=blob(rx,ry,rz,0,0,0,(a,b,c)=>{const k=Math.abs(a)*Math.abs(c);return[sg(a)*Math.pow(Math.abs(a),.62),b*(1-.55*k*k)*(1+.15*Math.cos(a*3)*Math.cos(c*3)),sg(c)*Math.pow(Math.abs(c),.62)]},28,20);
 const m=new T.Mesh(g,matr);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m}
function dorminhocos(scene,anims){
 const Ym=.57,X0=-4.45,tab=(a,v,y)=>lerpA(v,cl(y/a[a.length-1],0,1));
 const ys=[0,.3,.5,.75,.92,1.15,1.3],vs=[.215,.215,.2,.235,.25,.24,.24],hb=y=>{const f=cl(y/1.3,0,1)*(ys.length-1),i=Math.min(ys.length-2,Math.floor(f)),a=ys[i],b=ys[i+1];return vs[i]+(vs[i+1]-vs[i])*cl((y-a)/(b-a),0,1)};
 const bump=(d,w)=>Math.pow(Math.max(0,1-(d/w)*(d/w)),.6);
 let br=0;
 const lift=(x,z)=>{const y=(-3.9-z)/.96;if(y<-.05)return 0;const s=sm(cl((y-.74)/.22,0,1)),
   L=(1-s)*Math.max(bump(x-X0-.1,.1),bump(x-X0+.1,.1))+s*bump(x-X0,.2),ch=sm(cl((y-.85)/.25,0,1)),
   tent=.14*bump(x-(X0-.11),.09)*(1-sm(cl(y/.4,0,1)));
  return 0};   /* cama arrumada: os moradores agora andam pela casa (ver moradores.js) */
 const mk=(v0,v1,dy,matr,uv)=>cloth({nx:56,nz:60,uv:uv||5,aspect:.6,mat:matr,at:(u,v)=>{
  const xr=-5.12+u*2.24,de=Math.abs(xr+4);let xx=xr,drop=0;if(de>.9){const s=de-.9;xx=-4+Math.sign(xr+4)*(.9+.04*(1-Math.exp(-s*18)));drop=s*.96}
  const zt=-4.98,zH=-3.84+(-4.12+3.84)*sm(cl((xx+4.55)/.18,0,1)),vv=v0+(v1-v0)*v,z=zt+(zH-zt)*vv;
  let h=Ym+.028+dy+lift(xx,z)+.006*(vn(xx*13,z*13,3)-.5)*2+.004*Math.sin(xx*26+z*4)*(lift(xx,z)>.05?1:.3)-drop;
  if(vv>.93)h-=(vv-.93)/.07*.1;return[xx,h,z]}});
 const blanketM=mat.cloth(TX.wool('#6f8fa6',null,6),0xffffff,1),sheetM=mat.cloth(TX.wool('#f1eee8',null,5),0xffffff,1);
 const bl=mk(.06,1,0,blanketM,6),sh=mk(-.03,.07,.012,sheetM,2);scene.add(bl.mesh,sh.mesh);
 /* travesseiros */
 const pm=mat.cloth(TX.wool('#f1eee8',null,3),0xffffff,1);
 scene.add(pillow(.38,.11,.25,-4.45,.66,-5.62,pm),pillow(.38,.1,.25,-3.55,.64,-5.62,pm));
 const bmat=mat.cloth(TX.wool('#cfe0ea',null,5),0xffffff,1);
 const bc=cloth({nx:24,nz:24,uv:3,mat:bmat,at:(u,v)=>{const x=-1.6+(u-.5)*.5,z=-5.0+v*.55,y0=.592;
  const lf=0;
  return[x,y0+lf+.004*(vn(x*30,z*30,1)-.5)*2,z]}});
 scene.add(bc.mesh);
 let k=0;anims.push(t=>{br=Math.sin(t*1.45)*.5+.5;if(++k%3==0){bl.update(t);sh.update(t)}});
 return{}}


/* =========================================================
   ÁRVORES ORGÂNICAS — tronco com raízes e forquilhas, galhos
   ramificados, folhagem em cartões (alpha) com fase de vento
   própria por galho. Folhosa e pinheiro, várias variantes.
   ========================================================= */
const Tree=(function(){
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 let bark=null,leafB=null,leafP=null;
 const barkT=()=>bark||(bark=ctex(128,256,(g,w,h)=>{g.fillStyle='#95724f';g.fillRect(0,0,w,h);
  for(let i=0;i<34;i++){const x=rn()*w;g.strokeStyle=`rgba(${70+rn()*20},${46+rn()*12},${30+rn()*8},${.18+rn()*.22})`;g.lineWidth=2+rn()*4;g.lineCap='round';g.beginPath();g.moveTo(x,0);for(let y=0;y<=h;y+=24)g.lineTo(x+Math.sin(y*.04+i)*5+rn()*2,y);g.stroke()}
  for(let i=0;i<14;i++){const x=rn()*w;g.strokeStyle=`rgba(${190+rn()*25},${150+rn()*20},${108+rn()*15},.20)`;g.lineWidth=2+rn()*3;g.lineCap='round';g.beginPath();g.moveTo(x,rn()*h*.5);g.lineTo(x+rn()*6-3,h*.5+rn()*h*.5);g.stroke()}
  for(let i=0;i<9;i++){g.fillStyle=`rgba(${118+rn()*20},${150+rn()*20},${86+rn()*16},.20)`;g.beginPath();g.ellipse(rn()*w,rn()*h,7+rn()*13,12+rn()*26,0,0,7);g.fill()}},1,3));
 const leafBT=()=>leafB||(leafB=ctex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);
  for(let i=0;i<26;i++){const x=14+rn()*100,y=14+rn()*100,a=rn()*6.28,L=11+rn()*9,W=4.5+rn()*3,gold=rn()<.07,l=gold?44+rn()*10:24+rn()*24,hu=gold?42+rn()*10:94+rn()*34;
   g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`hsl(${hu},${gold?48:30+rn()*18}%,${l}%)`;g.beginPath();g.moveTo(-L,0);g.quadraticCurveTo(0,-W*2,L,0);g.quadraticCurveTo(0,W*2,-L,0);g.fill();
   g.strokeStyle=`hsla(${hu},30%,${l+16}%,.7)`;g.lineWidth=.8;g.beginPath();g.moveTo(-L,0);g.lineTo(L,0);g.stroke();g.restore()}}));
 const leafPT=()=>leafP||(leafP=ctex(128,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#4a3a28';g.lineWidth=2;g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();
  for(let i=0;i<46;i++){const x=4+i*2.6,L=(h*.46)*(1-i/70),sd=i%2?1:-1;g.strokeStyle=`hsl(${112+rn()*16},${34+rn()*18}%,${28+rn()*22}%)`;g.lineWidth=1.6;g.beginPath();g.moveTo(x,h/2);g.lineTo(x+7,h/2+sd*L);g.stroke()}}));
 /* acumulador de cartões */
 function acc(){return{P:[],U:[],C:[],A:[],B:[],I:[],n:0}}
 function quad(L,p0,p1,p2,p3,col,ph,amp){const b=L.n;[p0,p1,p2,p3].forEach(p=>{L.P.push(p.x,p.y,p.z);L.C.push(col,col,col);L.A.push(amp);L.B.push(ph)});
  L.U.push(0,0,1,0,1,1,0,1);L.I.push(b,b+1,b+2,b,b+2,b+3);L.n+=4}
 function leafGeo(L,cx,cy,cz){const g=new T.BufferGeometry(),N=[];
  for(let i=0;i<L.n;i++){const x=L.P[i*3]-cx,y=L.P[i*3+1]-cy,z=L.P[i*3+2]-cz,l=Math.hypot(x,y,z)||1;N.push(x/l,y/l*.8+.25,z/l)}
  g.setAttribute('position',new T.Float32BufferAttribute(L.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(L.U,2));
  g.setAttribute('color',new T.Float32BufferAttribute(L.C,3));g.setAttribute('aAmp',new T.Float32BufferAttribute(L.A,1));g.setAttribute('aPh',new T.Float32BufferAttribute(L.B,1));g.setIndex(L.I);return g}
 /* versão distante da folhagem: cada 'keep'-ésimo cartão, ampliado em torno do próprio centro */
 function lowL(L,keep,s,cx,cy,cz){const o=acc();for(let q=0;q<L.n/4;q+=keep){let mx=0,my=0,mz=0;for(let k=0;k<4;k++){const i=q*4+k;mx+=L.P[i*3];my+=L.P[i*3+1];mz+=L.P[i*3+2]}mx/=4;my/=4;mz/=4;const b=o.n;
   for(let k=0;k<4;k++){const i=q*4+k;o.P.push(mx+(L.P[i*3]-mx)*s,my+(L.P[i*3+1]-my)*s,mz+(L.P[i*3+2]-mz)*s);o.C.push(L.C[i*3],L.C[i*3+1],L.C[i*3+2]);o.A.push(L.A[i]);o.B.push(L.B[i]);o.U.push(L.U[i*2],L.U[i*2+1])}
   o.I.push(b,b+1,b+2,b,b+2,b+3);o.n+=4}return leafGeo(o,cx,cy,cz)}
 function cluster(L,c,size,k,amp,ph,dark){for(let i=0;i<k;i++){const a=rn()*PI*2,t=(rn()-.3)*1.6,r=V(Math.cos(a)*Math.cos(t),Math.sin(t),Math.sin(a)*Math.cos(t)).normalize(),
   u=new T.Vector3(0,1,0).cross(r).normalize(),w=r.clone().cross(u).normalize(),sz=size*RR(.8,1.25),col=(dark||1)*RR(.78,1.18);
  const o=c.clone().add(V(RR(-.25,.25),RR(-.2,.2),RR(-.25,.25)));
  quad(L,o.clone().addScaledVector(u,-sz).addScaledVector(w,-sz),o.clone().addScaledVector(u,sz).addScaledVector(w,-sz),o.clone().addScaledVector(u,sz).addScaledVector(w,sz),o.clone().addScaledVector(u,-sz).addScaledVector(w,sz),col,ph,amp)}}
 /* ===== COPAS EM VOLUMES ARREDONDADOS (estilo livro ilustrado) =====
    Cada copa é um conjunto de "nuvens" de folhas (icosfera deformada por ruído),
    com normais voltadas para fora (sombreamento macio) e cor pintada por vértice.
    Mantém os atributos aAmp/aPh que o vento do windPatch usa. */
 const _ico={};const ico=d=>_ico[d]||(_ico[d]=new T.IcosahedronGeometry(1,d));
 const pacc=()=>({P:[],N:[],C:[],A:[],B:[],I:[],n:0});
 function puff(S,d,sp){const g=ico(d),p=g.attributes.position,ix=g.index,base=S.n,sd=sp.seed||0,top=sp.top,bot=sp.bot,lump=sp.lump==null?.11:sp.lump,sh=sp.shape;
  for(let i=0;i<p.count;i++){let ux=p.getX(i),uy=p.getY(i),uz=p.getZ(i);const l=Math.hypot(ux,uy,uz)||1;ux/=l;uy/=l;uz/=l;
   const k=1+lump*(vn(ux*2.1+sd,uy*2.1+sd*.7,uz*2.1+sd*1.3)-.5)*2;let sx=1;if(sh)sx=sh(ux,uy,uz);
   const x=sp.x+ux*sp.rx*k*sx,y=sp.y+uy*sp.ry*k,z=sp.z+uz*sp.rz*k*sx;S.P.push(x,y,z);
   const ny=uy*.85+.2,nl=Math.hypot(ux,ny,uz)||1;S.N.push(ux/nl,ny/nl,uz/nl);
   const t=Math.pow(cl((uy+1)/2,0,1),.85),v=.93+.14*vn(x*1.7+sd,y*1.7,z*1.7);
   S.C.push((bot[0]+(top[0]-bot[0])*t)*v,(bot[1]+(top[1]-bot[1])*t)*v,(bot[2]+(top[2]-bot[2])*t)*v);S.A.push(sp.amp==null?.6:sp.amp);S.B.push(sp.ph||0)}
  if(ix)for(let i=0;i<ix.count;i++)S.I.push(ix.getX(i)+base);else for(let i=0;i<p.count;i++)S.I.push(i+base);S.n+=p.count}
 function puffGeo(S){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(S.P,3));g.setAttribute('normal',new T.Float32BufferAttribute(S.N,3));
  g.setAttribute('color',new T.Float32BufferAttribute(S.C,3));g.setAttribute('aAmp',new T.Float32BufferAttribute(S.A,1));g.setAttribute('aPh',new T.Float32BufferAttribute(S.B,1));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(S.n*2),2));g.setIndex(S.I);return g}
 function puffsBuild(specs,d){const S=pacc();specs.forEach(sp=>puff(S,d,sp));return puffGeo(S)}
 /* folhosa: tronco grosso e amigável, raízes rechonchudas, galhos curtos e copa de nuvens de folhas */
 function broad(seed){_s=seed;const tg=[],specs=[],lean=V(RR(-.45,.45),0,RR(-.45,.45)),top=V(lean.x*.8,3.1,lean.z*.8);
  tg.push(tube([V(0,-.25,0),V(lean.x*.18,.9,lean.z*.18),V(lean.x*.45,2.0,lean.z*.45),top],[.55,.40,.31,.23],{seg:12,rad:12,wr:.05,wf:1.4,uvl:2}));
  for(let i=0;i<5;i++){const a=i*1.26+rn();tg.push(tube([V(Math.cos(a)*.16,.62,Math.sin(a)*.16),V(Math.cos(a)*.5,.18,Math.sin(a)*.5),V(Math.cos(a)*.9,-.1,Math.sin(a)*.9)],[.22,.14,.06],{seg:5,rad:7,uvl:1}))}
  const stub=[];for(let i=0;i<3;i++){const a=i*2.09+rn()*.7,d=V(Math.cos(a),.0,Math.sin(a)),y=2.2+i*.3,p0=V(lean.x*y/3.4*.8,y,lean.z*y/3.4*.8),e=p0.clone().addScaledVector(d,1.5).add(V(0,.95,0));
   tg.push(tube([p0,p0.clone().addScaledVector(d,.65).add(V(0,.3,0)),e],[.2,.13,.08],{seg:6,rad:7,wr:.06,wf:2,uvl:1}));stub.push(e)}
  const tn=(t,b)=>b.map((v,i)=>v+(t[i]-v)*0),tint=()=>{const w=rn()<.12;return w?{top:[.88,.88,.40],bot:[.55,.58,.28]}:{top:[.72*RR(.94,1.06),.90*RR(.95,1.05),.44*RR(.9,1.1)],bot:[.38*RR(.95,1.05),.58*RR(.95,1.05),.31*RR(.9,1.1)]}};
  const add=(x,y,z,rx,ry,rz,amp)=>{const c=tint();specs.push({x:x+lean.x*.8*Math.min(1,y/4),y,z:z+lean.z*.8*Math.min(1,y/4),rx,ry,rz,top:c.top,bot:c.bot,amp,ph:rn()*6.28,seed:rn()*40,lump:.1})};
  add(0,4.5,0,2.15,1.75,2.15,.5);
  for(let i=0;i<6;i++){const a=i*1.047+rn()*.5,r=RR(1.45,2.05);add(Math.cos(a)*r,RR(3.5,5.3),Math.sin(a)*r,RR(1.15,1.5),RR(1.0,1.3),RR(1.15,1.5),RR(.55,.8))}
  stub.forEach(e=>add(e.x,e.y+.35,e.z,RR(1.0,1.25),RR(.85,1.05),RR(1.0,1.25),.7));
  add(RR(-.3,.3),5.85,RR(-.3,.3),1.35,1.05,1.35,.45);
  return{trunk:mergeG(tg),leaves:puffsBuild(specs,2),trunkLow:mergeG([tg[0]]),leavesLow:puffsBuild(specs,1),kind:'broad'}}
 /* pinheiro: tronco liso e camadas arredondadas, como um abeto de livro infantil */
 function pine(seed){_s=seed;const tg=[],specs=[],bend=V(RR(-.3,.3),0,RR(-.3,.3)),H=8.4;
  tg.push(tube([V(0,-.2,0),V(bend.x*.3,2.5,bend.z*.3),V(bend.x*.7,5.5,bend.z*.7),V(bend.x,H-.7,bend.z)],[.40,.28,.17,.06],{seg:12,rad:10,wr:.04,wf:2,uvl:3}));
  const cone=(ux,uy,uz)=>1-.72*Math.pow(cl((uy+1)/2,0,1),1.3);
  const N=5;for(let j=0;j<N;j++){const f=j/(N-1),y=1.75+j*1.3,w=2.2*(1-f*.72)+.45,ry=1.0*(1-f*.2)+.15,c=y+.5;
   const sh=1-j*.05,col={top:[.46*sh,.70*sh,.50*sh],bot:[.26,.45,.36]};
   specs.push({x:bend.x*c/H,y:c,z:bend.z*c/H,rx:w,ry:ry*1.25,rz:w,top:col.top,bot:col.bot,amp:.35+.25*f,ph:rn()*6.28,seed:rn()*40,lump:.08,shape:cone});
   if(j<N-1)specs.push({x:bend.x*(c-.1)/H+RR(-.12,.12),y:c-.28,z:bend.z*(c-.1)/H+RR(-.12,.12),rx:w*.84,ry:ry*.9,rz:w*.84,top:col.top,bot:col.bot,amp:.35+.2*f,ph:rn()*6.28,seed:rn()*40,lump:.1,shape:cone})}
  return{trunk:mergeG(tg),leaves:puffsBuild(specs,2),trunkLow:mergeG([tg[0]]),leavesLow:puffsBuild(specs,1),kind:'pine'}}
 /* materiais com vento por galho (fase/amplitude por vértice + rajada global) */
 function windPatch(m,leaf){m.onBeforeCompile=s=>{s.uniforms.uT=Tree.U.t;s.uniforms.uG=Tree.U.g;
  const head='uniform float uT;uniform float uG;\n'+(leaf?'attribute float aAmp;attribute float aPh;\n':'');
  s.vertexShader=head+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+
   'float tw=instanceMatrix[3].x*.37+instanceMatrix[3].z*.29;\n'+
   (leaf?'float sw=sin(uT*1.7+aPh+tw)*.6+sin(uT*3.1+aPh*1.7+tw)*.4;float gu=uG*(.6+.4*sin(uT*2.3+aPh));\n'+
         'transformed.x+=(sw*.05+gu*.17)*aAmp*(.6+position.y*.06);transformed.z+=(cos(uT*1.4+aPh+tw)*.04+gu*.09*sin(aPh))*aAmp;transformed.y+=sin(uT*2.2+aPh)*.018*aAmp*(1.+uG);\n'
        :'float sh=max(position.y,0.);transformed.x+=sin(uT*1.1+tw)*.006*sh*sh*(1.+uG*1.5);transformed.z+=cos(uT*.9+tw)*.004*sh*sh*(1.+uG*1.5);\n'))}}
 function mats(U){Tree.U=U;
  const bm=new T.MeshStandardMaterial({map:barkT(),roughness:.95,color:0xffffff}),
   lb=new T.MeshLambertMaterial({vertexColors:true,emissive:0x1d2a16}),
   lp=new T.MeshLambertMaterial({vertexColors:true,emissive:0x16261e});
  windPatch(bm,false);windPatch(lb,true);windPatch(lp,true);return{bark:bm,broad:lb,pine:lp}}
 return{broad,pine,mats,U:null}})();

/* =========================================================
   FAUNA — cervo, raposa e pássaro com corpo em seções (loft),
   pescoço, cabeça esculpida, orelhas, galhada, patas articuladas
   e pelagem pintada por vértice + textura de fios.
   ========================================================= */
const Fauna=(function(){
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 let _furT=null;
 function furTex(){return _furT||(_furT=ctex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);
  for(let i=0;i<1800;i++){const x=Math.random()*w,y=Math.random()*h,l=3+Math.random()*8,v=Math.floor(150+Math.random()*105);
   g.strokeStyle='rgba('+v+','+v+','+v+',.5)';g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*2.5,y+l);g.stroke()}},2,2))}
 const fur=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0,emissive:0x2b1d14,emissiveIntensity:.18});
 const dark=h=>new T.MeshStandardMaterial({color:LC(h),roughness:.45});
 /* pinta cores por vértice: fn(x,y,z,nx,ny,nz) -> [hex, hex?] */
 function paint(g,fn){const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3),k=new T.Color();
  for(let i=0;i<p.count;i++){const h=fn(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i));k.set(h).convertSRGBToLinear();
   const j=.95+.1*vn(p.getX(i)*5,p.getY(i)*5,p.getZ(i)*5);c[i*3]=k.r*j;c[i*3+1]=k.g*j;c[i*3+2]=k.b*j}
  g.setAttribute('color',new T.BufferAttribute(c,3));return g}
 const mix=(a,b,t)=>{const A=new T.Color(a),B=new T.Color(b);return A.lerp(B,cl(t,0,1)).getHex()};
 /* corpo ao longo de z: secs = [z, meia-largura, meia-altura, centro y] */
 function body(secs,o){const cr=(a,b,c,d,t)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t),n=secs.length,out=[];
  for(let i=0;i<n-1;i++)for(let k=0;k<4;k++){const t=k/4,p=[secs[Math.max(0,i-1)],secs[i],secs[i+1],secs[Math.min(n-1,i+2)]];out.push(p[0].map((_,f)=>f==0?secs[i][0]+(secs[i+1][0]-secs[i][0])*t:cr(p[0][f],p[1][f],p[2][f],p[3][f],t)))}
  out.push(secs[n-1]);secs=out.map(r=>[r[0],Math.max(.004,r[1]),Math.max(.004,r[2]),r[3]]);
  const g=loft(secs.map(s=>({y:s[0],rx:s[1],rz:s[2],cx:0,cz:-s[3]})),Object.assign({rad:20,seg:secs.length*2},o||{}));g.rotateX(PI/2);g.computeVertexNormals();return g}
 /* patas articuladas: pivô no topo (rotation.x balança) */
 function leg(pts,radii,col,hoof,sock){const g=new T.Group(),geo=tube(pts,radii,{seg:12,rad:9}),L=pts[pts.length-1].y;
  paint(geo,(x,y)=>y<L*(sock||.55)?col[1]:col[0]);g.add(new T.Mesh(geo,fur()));
  if(hoof){const e=pts[pts.length-1],r=radii[radii.length-1],h=new T.Mesh(new T.CylinderGeometry(r*1.05,r*1.55,hoof*.8,9).translate(e.x,e.y+hoof*.05,e.z+r*.3),dark(0x1c1612));g.add(h)}
  return g}
 const _eyeM=new T.MeshStandardMaterial({color:0x14100e,roughness:.1,metalness:0}),_eyeH=new T.MeshBasicMaterial({color:0xffffff});
 /* olhos grandes e brilhantes, com reflexo — o centro da expressão cartoon */
 const eye=(r,x,y,z)=>{r*=1.8;const g=new T.Group(),sg=Math.sign(x)||1;g.add(new T.Mesh(blob(r,r*1.05,r*.85,x,y,z,null,10,7),_eyeM));
  g.add(new T.Mesh(blob(r*.34,r*.34,r*.2,x+sg*r*.62,y+r*.36,z+r*.34,null,6,4),_eyeH));g.add(new T.Mesh(blob(r*.16,r*.16,r*.12,x+sg*r*.7,y-r*.3,z+r*.1,null,5,3),_eyeH));return g};

 /* ------------------------- CERVO ------------------------- */
 function deer(opt){const doe=!!(opt&&opt.doe),G=new T.Group(),B=new T.Group();G.add(B);
  const bg=body([[-.95,.004,.004,1.02],[-.92,.07,.1,1.04],[-.82,.14,.2,1.07],[-.62,.215,.29,1.06],[-.35,.18,.26,1.04],[-.05,.16,.24,1.02],[.22,.18,.29,.99],[.45,.215,.32,1.01],[.66,.17,.28,1.08],[.82,.11,.2,1.2],[.9,.06,.1,1.28],[.93,.004,.004,1.3]]);
  paint(bg,(x,y,z,nx,ny)=>{let c=mix(doe?0x93704c:0x86593a,doe?0xc9a173:0xc4875a,(ny+1)/1.5);if(ny<-.25)c=mix(c,0xf1e2c4,(-ny-.25)*1.6);if(z<-.74&&y<1.25&&y>.85)c=mix(c,0xeee2c8,(-.74-z)*5);return c});
  B.add(new T.Mesh(bg,fur()));
  const neck=new T.Group();neck.position.set(0,1.18,.68);B.add(neck);const ng=tube([V(0,-.02,0),V(0,.28,.16),V(0,.55,.26)],[.14,.105,.075],{seg:12,rad:14});
  paint(ng,(x,y,z,nx,ny)=>mix(0xa8704a,0xe8d6b0,(-ny+.2)*.7));neck.add(new T.Mesh(ng,fur()));
  /* cabeça: pivô no topo do pescoço */
  const head=new T.Group();head.position.set(0,.58,.26);head.scale.setScalar(1.22);neck.add(head);const sk=new T.Group();sk.rotation.x=.55;head.add(sk);
  const hg=loft([[-.08,.01,.01],[-.05,.062,.075],[.03,.074,.088],[.13,.058,.066],[.25,.04,.044],[.33,.033,.034],[.355,.012,.014]].map(s=>({y:s[0],rx:s[1],rz:s[2],cx:0,cz:0})),{rad:18,seg:26});hg.rotateX(PI/2);hg.computeVertexNormals();
  paint(hg,(x,y,z,nx,ny)=>z>.3?0x3d2b25:mix(0x9a6a44,0xe6d3ac,(-ny+.15)*.9));sk.add(new T.Mesh(hg,fur()));
  sk.add(new T.Mesh(blob(.034,.026,.03,0,.006,.345),dark(0x2e211c)));
  [-1,1].forEach(s=>{sk.add(eye(.017,s*.066,.03,.1));
   const ear=new T.Group();ear.position.set(s*.06,.07,-.03);ear.rotation.set(-.25,0,-s*.75);
   const e1=new T.Mesh(blob(.04,.1,.012,0,.09,0,(a,b,c)=>[a*(1-.4*Math.max(0,b)),b,c]),mat.plain(0xa8704a));const e2=new T.Mesh(blob(.026,.07,.006,0,.085,.008),mat.plain(0xf3c9b9));ear.add(e1,ear.add(e2)&&e2);sk.add(ear);head['ear'+(s>0?'R':'L')]=ear;
   /* galhada: haste principal e pontas */
   if(doe)return;const bone=new T.MeshStandardMaterial({color:LC(0xcdb48c),roughness:.8});
   const beam=[V(s*.045,.08,-.03),V(s*.09,.24,-.1),V(s*.14,.42,-.07),V(s*.2,.57,.07)];
   sk.add(new T.Mesh(tube(beam,[.018,.014,.011,.006],{seg:14,rad:7,wr:.12,wf:30}),bone));
   [[V(s*.085,.22,-.09),V(s*.1,.36,.02),V(s*.1,.45,.09)],[V(s*.135,.4,-.075),V(s*.17,.56,-.12),V(s*.18,.67,-.1)],[V(s*.15,.47,-.03),V(s*.12,.6,.06),V(s*.11,.69,.1)]].forEach(p=>sk.add(new T.Mesh(tube(p,[.011,.008,.004],{seg:8,rad:6}),bone)))});
  /* rabo */
  const tail=new T.Group();tail.position.set(0,1.1,-.9);B.add(tail);const tg=blob(.06,.09,.05,0,-.07,-.03);paint(tg,(x,y,z,nx,ny)=>ny<.3?0xefe6d2:mix(0xefe6d2,0x8a5a34,.4));tail.add(new T.Mesh(tg,fur()));
  /* patas: ordem [FL,FR,BL,BR] */
  const fp=[V(0,0,0),V(0,-.32,.03),V(0,-.52,0),V(0,-.8,.03)],bp=[V(0,0,0),V(0,-.3,-.07),V(0,-.5,.01),V(0,-.8,.04)],cF=[doe?0xb08a60:0xa8704a,0x5c4232],legs=[];
  [[-.12,.5,fp,[.085,.055,.032,.026]],[.12,.5,fp,[.085,.055,.032,.026]],[-.12,-.55,bp,[.1,.065,.034,.026]],[.12,-.55,bp,[.1,.065,.034,.026]]].forEach(d=>{const l=leg(d[2],d[3],cF,.09,.5);l.position.set(d[0],.84,d[1]);G.add(l);legs.push(l)});
  G.userData={B,neck,head,tail,L:legs};return{g:G,B,neck,head,tail,L:legs}}

 /* ------------------------- RAPOSA ------------------------- */
 function fox(){const G=new T.Group(),B=new T.Group();G.add(B);
  const bg=body([[-.43,.004,.004,.42],[-.4,.05,.07,.42],[-.36,.07,.09,.42],[-.22,.1,.13,.42],[0,.1,.14,.41],[.22,.1,.13,.42],[.34,.07,.1,.44],[.42,.035,.05,.47],[.445,.004,.004,.47]]);
  paint(bg,(x,y,z,nx,ny)=>{let c=mix(0xd8662a,0xf5994a,(ny+1)/1.6);if(ny<-.3)c=mix(c,0xfbf1de,(-ny-.3)*1.8);return c});B.add(new T.Mesh(bg,fur()));
  const ng=tube([V(0,.44,.28),V(0,.52,.4)],[.075,.062],{seg:6,rad:12});paint(ng,(x,y,z,nx,ny)=>mix(0xe8742f,0xfbf1de,(-ny)*.8));B.add(new T.Mesh(ng,fur()));
  const head=new T.Group();head.position.set(0,.54,.42);head.scale.setScalar(1.3);B.add(head);const sk=new T.Group();sk.rotation.x=.12;head.add(sk);
  const hg=loft([[-.05,.01,.01],[-.03,.056,.06],[.04,.062,.066],[.12,.042,.046],[.2,.024,.027],[.245,.011,.014]].map(s=>({y:s[0],rx:s[1],rz:s[2],cx:0,cz:0})),{rad:16,seg:20});hg.rotateX(PI/2);hg.computeVertexNormals();
  paint(hg,(x,y,z,nx,ny)=>{if(z>.22)return 0x2a1e1a;let c=mix(0xe8742f,0xf5994a,.5);if(y<-.012&&z>.04)c=0xfff6e6;if(Math.abs(x)>.045&&y<.0)c=mix(c,0xfff6e6,.7);return c});sk.add(new T.Mesh(hg,fur()));
  sk.add(new T.Mesh(blob(.014,.011,.012,0,.003,.245),dark(0x2a1e1a)));
  [-1,1].forEach(s=>{sk.add(eye(.011,s*.045,.022,.085));
   const ear=new T.Group();ear.position.set(s*.042,.06,-.015);ear.rotation.set(-.15,0,-s*.28);
   const eg=new T.ConeGeometry(.035,.12,4,1,false).translate(0,.06,0);eg.scale(1,1,.35);eg.computeVertexNormals();paint(eg,(x,y)=>y>.035?0x4a342a:0xe8742f);ear.add(new T.Mesh(eg,fur()));
   const ei=new T.ConeGeometry(.02,.08,4).translate(0,.045,.008);ei.scale(1,1,.3);const im=new T.Mesh(ei,mat.plain(0xe8d3c0));ear.add(im);sk.add(ear);head['ear'+(s>0?'R':'L')]=ear});
  const tail=new T.Group();tail.position.set(0,.42,-.4);B.add(tail);
  const tg=tube([V(0,0,0),V(0,-.04,-.22),V(0,-.12,-.46),V(0,-.2,-.62)],[.035,.09,.1,.02],{seg:14,rad:12});paint(tg,(x,y,z)=>z<-.5?0xfff6e6:z<-.4?0x5a4034:mix(0xe8742f,0xf5994a,.5));tail.add(new T.Mesh(tg,fur()));
  const lp=[V(0,0,0),V(0,-.14,.02),V(0,-.23,-.01),V(0,-.31,.03)],legs=[];
  [[-.075,.28],[.075,.28],[-.075,-.28],[.075,-.28]].forEach(d=>{const l=leg(lp,[.042,.028,.02,.017],[0xe8742f,0x3a2a22],.03,.5);l.position.set(d[0],.31,d[1]);G.add(l);legs.push(l)});
  return{g:G,B,head,tail,L:legs}}

 /* ------------------------- PÁSSARO ------------------------- */
 /* geometria e material por espécie ficam em cache e são compartilhados; cada pássaro tem só 4 malhas
    (corpo+cabeça+bico+olhos+cauda fundidos, 2 asas, pernas) em vez de 10 */
 const _bc={};
 function birdParts(kind){if(_bc[kind])return _bc[kind];
  const P=[{b:0x6f88b5,u:0xf0e0c8,beak:0xf0a030},{b:0xb5784a,u:0xf5dcae,beak:0xd89038},{b:0x8fa07a,u:0xf6f0da,beak:0xe8a850}][kind],bm=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,emissive:0x2b1d14,emissiveIntensity:.15});
  const bg=blob(.05,.048,.085,0,0,0,null,14,10);paint(bg,(x,y,z,nx,ny)=>mix(P.b,P.u,(-ny+.2)*.9));
  const hg=blob(.033,.032,.036,0,.035,.078,null,12,8);paint(hg,(x,y,z,nx,ny)=>mix(P.b,P.u,(-ny)*.5));
  const bk=new T.ConeGeometry(.009,.032,6).rotateX(PI/2).translate(0,.032,.128);paint(bk,()=>P.beak);
  const eyes=[-1,1].map(s=>{const e=blob(.0075,.0075,.006,s*.028,.044,.097,null,7,5);paint(e,()=>0x0d0b0a);return e});
  const tg=blob(.026,.004,.07,0,-.004,-.145,(a,b,c)=>[a*(1+.5*(c>0?0:-c)),b,c],10,6);tg.rotateX(.18);paint(tg,()=>P.b);
  const wing=s=>{const wg=blob(.1,.007,.045,s*.09,0,-.01,(a,b,c)=>[a,b,c+(a>0?a*.5:-a*.5)*-.4*(1)],12,6);paint(wg,(x)=>mix(P.b,0x3a4a6a,Math.abs(x)*4));return wg};
  const lg=[-1,1].map(s=>{const g=tube([V(s*.02,-.03,.01),V(s*.02,-.07,.0),V(s*.022,-.095,.015)],[.004,.003,.003],{seg:3,rad:4});paint(g,()=>0x5a4636);return g});
  return _bc[kind]={bm,body:mergeG([bg,hg,bk,eyes[0],eyes[1],tg]),w1:wing(1),w2:wing(-1),legs:mergeG(lg)}}
 function bird(kind){const C=birdParts(kind%3),G=new T.Group();
  G.add(new T.Mesh(C.body,C.bm));
  const mk=(s,g)=>{const w=new T.Group();w.position.set(s*.04,.02,.015);w.add(new T.Mesh(g,C.bm));G.add(w);return w};
  const w1=mk(1,C.w1),w2=mk(-1,C.w2),lm=new T.Mesh(C.legs,C.bm);G.add(lm);const legs=[lm];
  function fold(f){w1.scale.x=w2.scale.x=1-.5*f;w1.rotation.y=f*1.35;w2.rotation.y=-f*1.35;w1.position.y=w2.position.y=.02-.012*f;legs.forEach(l=>l.visible=f>.5)}
  fold(0);G.userData={w1,w2,fold};return{g:G,w1,w2,fold}}

 /* ------------------------- COELHO ------------------------- */
 function rabbit(){const G=new T.Group(),B=new T.Group();G.add(B);
  const bg=body([[-.27,.004,.004,.17],[-.22,.06,.085,.18],[-.1,.095,.13,.2],[.08,.09,.12,.19],[.2,.065,.09,.19],[.26,.004,.004,.2]]);
  paint(bg,(x,y,z,nx,ny)=>{let c=mix(0xa8927a,0xcdb89c,(ny+1)/1.5);if(ny<-.3)c=mix(c,0xf4ecdd,(-ny-.3)*1.5);return c});B.add(new T.Mesh(bg,fur()));
  const head=new T.Group();head.position.set(0,.27,.2);head.scale.setScalar(1.32);B.add(head);
  const hg=blob(.05,.052,.075,0,0,.035);paint(hg,(x,y,z,nx,ny)=>mix(0xb8a288,0xeadfcc,(-ny)*.6));head.add(new T.Mesh(hg,fur()));
  head.add(new T.Mesh(blob(.012,.009,.01,0,-.005,.11),mat.plain(0xf2a6a6)));
  [-1,1].forEach(sd=>{head.add(eye(.011,sd*.042,.018,.05));const ear=new T.Group();ear.position.set(sd*.02,.04,-.01);ear.rotation.set(-.15,0,-sd*.18);
   const eg=blob(.022,.085,.008,0,.08,0);paint(eg,(x,y,z)=>mix(0xb8a288,0xf5bdb4,z>0?.6:0));ear.add(new T.Mesh(eg,fur()));head.add(ear);head['ear'+(sd>0?'R':'L')]=ear});
  const tail=blob(.03,.03,.03,0,.2,-.26);paint(tail,()=>0xfff8ec);B.add(new T.Mesh(tail,fur()));
  const legs=[];[[-.05,.14,.045,.14],[.05,.14,.045,.14],[-.07,-.15,.07,.17],[.07,-.15,.07,.17]].forEach((d,i)=>{const l=new T.Group();l.position.set(d[0],d[3],d[1]);
   const lg=blob(.026+(i>1?.03:0),d[3]*.5,.03+(i>1?.04:0),0,-d[3]*.5,i>1?.02:0);paint(lg,(x,y)=>mix(0xb8a288,0xf4ecdd,y<-.1?.8:0));l.add(new T.Mesh(lg,fur()));G.add(l);legs.push(l)});
  return{g:G,B,head,tail:null,L:legs}}
 return{deer,fox,bird,rabbit}})();

return{Tree,Fauna,dorminhocos,tube,loft,blob,mergeG,face,hand,foot,cloth,man,baby,TX,mat,vn,ctex,SK,hair}})();
