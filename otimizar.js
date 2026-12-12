/* =========================================================
   OTIMIZAR.JS — ferramentas de desempenho (Three.js r128)
   1) mergeStatic: junta malhas estáticas iguais em poucas malhas (menos draw calls e geometrias)
   2) CullSet: descarte por frustum + LOD por distância para InstancedMesh (r128 não faz isso sozinho)
   3) modos de luz: luzes da casa só existem perto da casa, luzes do bosque só no bosque
   4) warmup: compila os shaders atrás da tela de título
   Não depende do game.js: recebe cena, câmera e renderer como parâmetros.
   ========================================================= */
const OPT=(function(){
const T=THREE;

/* ---------- 1. junção de malhas estáticas ---------- */
/* A cor do material vai para as cores de vértice, então malhas de cores diferentes (mesmo tipo de material) cabem na mesma malha */
function matKey(m){
 if(!m||Array.isArray(m)||m.transparent||m.isSpriteMaterial||m.isPointsMaterial||m.isLineBasicMaterial||m.isShaderMaterial)return null;
 if(Object.prototype.hasOwnProperty.call(m,'onBeforeCompile'))return 'u'+m.uuid;
 return [m.type,m.roughness,m.metalness,m.emissive?m.emissive.getHex():0,m.emissiveIntensity,m.opacity,m.side,
  m.map?m.map.uuid:'',m.vertexColors?1:0,m.envMap?m.envMap.uuid:'',m.envMapIntensity,m.alphaTest,m.depthWrite,m.polygonOffset?m.polygonOffsetFactor:'',m.flatShading?1:0,m.fog===false?0:1].join('|')}
const snapW=m=>{const mt=m.material;return m.matrixWorld.elements.join(',')+'|'+(m.visible?1:0)+'|'+(mt.emissiveIntensity||0)+'|'+mt.opacity+'|'+m.geometry.attributes.position.version+'|'+(mt.color?mt.color.getHex():0)};
const snapL=o=>o.matrix.elements.join(',')+'|'+(o.visible?1:0)+(o.isMesh?'|'+o.geometry.attributes.position.version+'|'+(o.material.emissiveIntensity||0)+'|'+(o.material.color?o.material.color.getHex():0):'');

/* from: índice do primeiro filho da cena a considerar; exclude: objetos (e descendentes) que nunca devem ser fundidos;
   anims: funções(t) chamadas pelo jogo — o que mudar quando elas rodam é dinâmico.
   Malhas que só se mexem porque um ancestral se mexe (cabeça que respira, etc.) são fundidas no espaço local desse ancestral. */
function mergeStatic(scene,o){
 o=o||{};const from=o.from||0,anims=o.anims||[],ex=new Set();
 (o.exclude||[]).forEach(x=>x&&x.traverse(c=>ex.add(c)));
 const roots=scene.children.slice(from),cand=[],nodes=[];
 roots.forEach(r=>r.traverse(m=>{nodes.push(m);if(m.isMesh&&!m.isInstancedMesh&&!m.isSkinnedMesh&&m.visible&&!ex.has(m)&&!(m.userData&&m.userData.nobatch)&&m.geometry&&m.geometry.attributes&&m.geometry.attributes.position&&matKey(m.material)!==null)cand.push(m)}));
 const frames=[];[3.1,9.77,17.43].forEach(t=>{for(let k=0;k<3;k++)anims.forEach(a=>a(t));scene.updateMatrixWorld(true);frames.push({w:cand.map(snapW),l:nodes.map(snapL)})});
 const changedL=new Set();nodes.forEach((n,i)=>{if(frames[0].l[i]!==frames[1].l[i]||frames[1].l[i]!==frames[2].l[i])changedL.add(n)});
 const worldStatic=cand.map((m,i)=>frames[0].w[i]===frames[1].w[i]&&frames[1].w[i]===frames[2].w[i]);
 scene.updateMatrixWorld(true);
 /* destino de cada malha: null = fica solta; 'mundo' = junta no mundo; Object3D = junta no espaço local desse ancestral */
 const dest=cand.map((m,i)=>{if(worldStatic[i])return 'mundo';if(changedL.has(m))return null;let a=m.parent;while(a&&a!==scene&&!changedL.has(a))a=a.parent;return(a&&a!==scene&&!ex.has(a))?a:null});
 const groups=new Map(),v=new T.Vector3(),inv=new T.Matrix4();let nStat=0,nLoc=0;
 cand.forEach((m,i)=>{const d=dest[i];if(!d)return;const g=m.geometry;if(!g.boundingBox)g.computeBoundingBox();g.boundingBox.getCenter(v).applyMatrix4(m.matrixWorld);
  const cell=d==='mundo'?Math.floor(v.x/6)+','+Math.floor(v.z/6)+','+(v.y>2.9?1:0):d.uuid;
  const k=matKey(m.material)+'#'+(m.castShadow?1:0)+(m.receiveShadow?1:0)+'#'+cell;
  let e=groups.get(k);if(!e){e={mat:m.material,key:matKey(m.material),cs:m.castShadow,rs:m.receiveShadow,dest:d,list:[]};groups.set(k,e)}e.list.push(m);d==='mundo'?nStat++:nLoc++});
 let made=0;const nm=new T.Matrix3(),mm=new T.Matrix4(),col=new T.Color(),bakedMats=new Map();
 const flush=(e,list)=>{let nv=0,ni=0;list.forEach(m=>{const g=m.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count});
  const baked=e.key[0]!=='u',P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),C=baked?new Float32Array(nv*3).fill(1):null,I=nv>65000?new Uint32Array(ni):new Uint16Array(ni);let vo=0,io=0;
  if(e.dest!=='mundo')inv.copy(e.dest.matrixWorld).invert();
  list.forEach(m=>{const g=m.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color;
   if(e.dest==='mundo')mm.copy(m.matrixWorld);else mm.multiplyMatrices(inv,m.matrixWorld);
   const flip=mm.determinant()<0;nm.getNormalMatrix(mm);const mc=m.material.color;
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mm);const q=(vo+i)*3;P[q]=v.x;P[q+1]=v.y;P[q+2]=v.z;
    if(n){v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N[q]=v.x;N[q+1]=v.y;N[q+2]=v.z}
    if(u){U[(vo+i)*2]=u.getX(i);U[(vo+i)*2+1]=u.getY(i)}
    if(baked){const cr=mc?mc.r:1,cg=mc?mc.g:1,cb=mc?mc.b:1;if(c){C[q]=c.getX(i)*cr;C[q+1]=c.getY(i)*cg;C[q+2]=c.getZ(i)*cb}else{C[q]=cr;C[q+1]=cg;C[q+2]=cb}}}
   const cnt=g.index?g.index.count:p.count;
   for(let i=0;i<cnt;i+=3){const a=g.index?g.index.getX(i):i,b=g.index?g.index.getX(i+1):i+1,d=g.index?g.index.getX(i+2):i+2;
    if(flip){I[io++]=vo+a;I[io++]=vo+d;I[io++]=vo+b}else{I[io++]=vo+a;I[io++]=vo+b;I[io++]=vo+d}}
   vo+=p.count});
  const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(N,3));G.setAttribute('uv',new T.BufferAttribute(U,2));if(C)G.setAttribute('color',new T.BufferAttribute(C,3));G.setIndex(new T.BufferAttribute(I,1));G.computeBoundingSphere();
  let mat=e.mat;if(baked){mat=bakedMats.get(e.key);if(!mat){mat=e.mat.clone();if(mat.color)mat.color.setRGB(1,1,1);mat.vertexColors=true;bakedMats.set(e.key,mat)}}
  const me=new T.Mesh(G,mat);me.castShadow=e.cs;me.receiveShadow=e.rs;me.userData.merged=true;
  if(e.dest==='mundo'){me.matrixAutoUpdate=false;scene.add(me)}else e.dest.add(me);made++};
 groups.forEach(e=>{let cur=[],verts=0;e.list.forEach(m=>{const n=m.geometry.attributes.position.count;if(verts+n>60000&&cur.length){flush(e,cur);cur=[];verts=0}cur.push(m);verts+=n});if(cur.length)flush(e,cur)});
 cand.forEach((m,i)=>{if(dest[i]){if(m.parent)m.parent.remove(m);m.geometry.dispose()}});
 return{candidatas:cand.length,soltas:cand.length-nStat-nLoc,mundo:nStat,locais:nLoc,malhas:made}}

/* ---------- 2. descarte por frustum + LOD para InstancedMesh ---------- */
const sets=[];let rrIdx=0;const F={x:0,y:0,z:0,fx:0,fy:0,fz:0,rx:0,rz:0,ux:0,uy:0,uz:0,tx:1,ty:1};
function camInfo(cam,hMargin,vMargin){cam.updateMatrixWorld();const e=cam.matrixWorld.elements;
 F.x=e[12];F.y=e[13];F.z=e[14];F.rx=e[0];F.ry=e[1];F.rz=e[2];F.ux=e[4];F.uy=e[5];F.uz=e[6];F.fx=-e[8];F.fy=-e[9];F.fz=-e[10];
 const vf=cam.fov*Math.PI/360,hf=Math.atan(Math.tan(vf)*cam.aspect);F.tx=Math.tan(Math.min(1.4,hf+hMargin));F.ty=Math.tan(Math.min(1.4,vf+vMargin))}
/* d.n instâncias; d.pos [x,y,z]*n; d.rad raio (número ou array); d.mats 16*n; d.layers: [{mesh,cols,d0,d1,keep}]
   keep = distância dentro da qual a camada é sempre desenhada (para quem projeta sombra) */
function cullSet(d){const s={n:d.n,pos:d.pos,rad:d.rad,mats:d.mats,layers:d.layers,maxD:d.maxD||1e9,nearAll:d.nearAll==null?9:d.nearAll,stamp:-1e9,cx:1e9,cz:1e9,cyaw:9,dirty:true,force:true};
 s.layers.forEach(l=>{l.mesh.frustumCulled=false;l.mesh.count=0;l.d0=l.d0||0;l.d1=l.d1==null?1e9:l.d1;l.keep=l.keep||0});sets.push(s);return s}
function refresh(s){const nL=s.layers.length,cnt=new Array(nL).fill(0),pos=s.pos,mats=s.mats,rad=s.rad,isArr=typeof rad!=='number';
 for(let i=0;i<s.n;i++){const x=pos[i*3]-F.x,y=pos[i*3+1]-F.y,z=pos[i*3+2]-F.z,r=isArr?rad[i]:rad,d=Math.sqrt(x*x+y*y+z*z);if(d>s.maxD+r)continue;
  const zf=x*F.fx+y*F.fy+z*F.fz;let vis=d<s.nearAll;
  if(!vis&&zf>-r-2){const xr=Math.abs(x*F.rx+y*F.ry+z*F.rz),yu=Math.abs(x*F.ux+y*F.uy+z*F.uz);vis=xr<zf*F.tx+r+3&&yu<zf*F.ty+r+6}
  for(let k=0;k<nL;k++){const l=s.layers[k];if(d<l.d0||d>=l.d1)continue;if(!vis&&d>l.keep)continue;
   const a=l.mesh.instanceMatrix.array,o=cnt[k]*16,q=i*16;for(let j=0;j<16;j++)a[o+j]=mats[q+j];
   if(l.cols&&l.mesh.instanceColor){const c=l.mesh.instanceColor.array,p=cnt[k]*3;c[p]=l.cols[i*3];c[p+1]=l.cols[i*3+1];c[p+2]=l.cols[i*3+2]}
   cnt[k]++}}
 s.layers.forEach((l,k)=>{l.mesh.count=cnt[k];l.mesh.instanceMatrix.needsUpdate=true;if(l.cols&&l.mesh.instanceColor)l.mesh.instanceColor.needsUpdate=true});
 s.cx=F.x;s.cz=F.z;s.cyaw=Math.atan2(F.fx,F.fz);s.stamp=performance.now();s.dirty=false;s.force=false}
/* atualiza os conjuntos mais desatualizados dentro de um orçamento de ~1,6 ms por quadro (pelo menos um) */
function update(cam,all){if(!sets.length)return;camInfo(cam,.38,.32);const yaw=Math.atan2(F.fx,F.fz),t0=performance.now();
 if(all){sets.forEach(s=>refresh(s));return}
 for(let n=0;n<sets.length;n++){const now=performance.now();let best=null,bs=0;
  for(const s of sets){const dy=Math.abs(Math.atan2(Math.sin(yaw-s.cyaw),Math.cos(yaw-s.cyaw))),mv=Math.hypot(F.x-s.cx,F.z-s.cz),age=now-s.stamp;
   let score=0;if(s.force)score=1e9;else if(dy>.22||mv>2.2)score=1000+age;else if(age>700)score=age;if(score>bs){bs=score;best=s}}
  if(!best)break;refresh(best);if(performance.now()-t0>1.6)break}}
function stats(){let n=0;sets.forEach(s=>s.layers.forEach(l=>n+=l.mesh.count));return{conjuntos:sets.length,instanciasVisiveis:n}}

/* ---------- 3. modos de luz ---------- */
const LM={casa:[],bosque:[],modo:null};
function modoLuz(m){if(LM.modo===m)return false;LM.casa.forEach(l=>l.visible=m==='casa');LM.bosque.forEach(l=>l.visible=m==='bosque');LM.modo=m;return true}

/* ---------- 4. aquecimento de shaders: renderiza poses nos dois modos antes de liberar o jogo ---------- */
function warmup(ren,scene,cam,poses,setPose,done){const steps=[];['casa','bosque'].forEach(m=>poses.forEach(p=>steps.push([m,p])));let i=0;
 const nextStep=()=>{if(i>=steps.length){done&&done();return}const[m,p]=steps[i++];modoLuz(m);setPose(p);try{ren.render(scene,cam)}catch(e){}setTimeout(nextStep,16)};nextStep()}

return{mergeStatic,cullSet,update,stats,LM,modoLuz,warmup}})();
