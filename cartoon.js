/* =========================================================
   CARTOON.JS — identidade visual "livro ilustrado"
   Gradação de cor global e barata (um trecho de GLSL injetado
   nos shaders de materiais iluminados do Three.js, sem trocar
   de versão e sem mexer em geometria, posição ou colisão):
   - comprime saturações agressivas (paleta harmoniosa)
   - levanta levemente as sombras (aspecto de ilustração, sem preto duro)
   - aquece de leve os tons de superfície (madeira, folhas, creme)
   - quantiza de forma suave a luz difusa (leve "pintado à mão")
   Precisa carregar logo depois do three.min.js e antes de qualquer outro script.
   ========================================================= */
(function(){
 const T=THREE,SC=T.ShaderChunk;
 const GRADE=`
 vec3 cgGrade(vec3 c){
  float l=dot(c,vec3(.2126,.7152,.0722));
  float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
  float sat=(mx-mn)/(mx+.0008);
  c=mix(vec3(l),c,1.-.32*smoothstep(.22,.78,sat));
  c+=(vec3(.82,.88,.80)-c)*.085*(1.-smoothstep(0.,.22,l));
  c*=vec3(1.045,1.008,.94);
  return c;}
 `;
 if(SC.emissivemap_fragment.indexOf('cgGrade')<0){
  SC.common=SC.common+'\n'+GRADE;          /* função global (fora de main) */
  SC.emissivemap_fragment=SC.emissivemap_fragment+'\n#ifndef CG_NO_GRADE\ndiffuseColor.rgb=cgGrade(diffuseColor.rgb);\n#endif\n';
 }
})();
