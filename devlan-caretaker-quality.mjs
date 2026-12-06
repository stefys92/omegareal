import {projectMasonryMaterial} from './devlan-cemetery.mjs?v=108';
import {applyMaterialRelief} from './devlan-relief.mjs?v=108';
// DevLAN caretaker close-up profile: shared immutable texture channels and metric UVs.
const textures=new Map();
const pbrNames=new Set(['muro_scrostato','intonaco_umido','pietra_muschio','legno_vecchio','pavimento_usurato','legno_porta_verticale','metallo_arrugginito','lino_trama_v8','tessuto_polveroso','velluto_damasco_v9','sedile_pelle','tappeto_damasco_v10','tegole_v8']);
const pbrDir='assets/devlan-materials/';
export function loadCaretakerTexture(T,url,callback,anisotropy=8,{data=false,clamp=false}={}){
 const address=new URL(url,import.meta.url);address.searchParams.set('v','108');
 const key=`${address.href}:${data}:${clamp}`;let entry=textures.get(key);
 if(entry){entry.texture.anisotropy=Math.max(entry.texture.anisotropy,anisotropy);if(entry.ready)callback(entry.result);else entry.callbacks.push(callback);return entry.texture;}
 entry={ready:false,callbacks:[callback],texture:null,result:null};textures.set(key,entry);
 const done=t=>{entry.ready=true;entry.result=t;for(const cb of entry.callbacks)cb(t);entry.callbacks.length=0;};
 entry.texture=new T.TextureLoader().load(address.href,t=>done(t),undefined,()=>{console.warn('DevLAN: texture custode non caricata',url);done(null);textures.delete(key);});
 const t=entry.texture;t.colorSpace=data?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=clamp?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=anisotropy;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;
 return t;
}
// Close detail is normal-only and uses one shared small texture; no extra mesh or draw call.
export function applyCaretakerSurface(T,material,{strength=.018,bump=.008,variation=0,relief=true,micro=null,microScale=18,microStrength=.28}={}){
 if(!material.map)return;
 material.bumpMap=material.normalMap?null:bump>0?material.map:null;material.bumpScale=bump;
 if(relief)applyMaterialRelief(material,{strength,chunks:T.ShaderChunk});
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 if(variation>0||micro){
  material.onBeforeCompile=function(shader,renderer){previous.call(this,shader,renderer);
   if(variation>0)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    #ifdef USE_MAP
      vec2 dlUv=vMapUv;
      float dlWear=sin(dlUv.x*.79+sin(dlUv.y*.41))*sin(dlUv.y*.93+dlUv.x*.23);
      float dlPatch=sin(dlUv.x*1.31+dlUv.y*1.19)*.25;
      diffuseColor.rgb*=1.0+${variation.toFixed(3)}*(dlWear+dlPatch);
    #endif`);
   if(micro){shader.uniforms.devlanMicroNormal={value:micro};shader.fragmentShader='uniform sampler2D devlanMicroNormal;\n'+shader.fragmentShader;
    const token='mapN.xy *= normalScale;';
    const patch=`${token}
      vec2 dlMicroUv=vNormalMapUv*${microScale.toFixed(2)};
      vec2 dlMicroDx=dFdx(dlMicroUv),dlMicroDy=dFdy(dlMicroUv);
      float dlMicroFade=(1.0-smoothstep(0.7,2.4,length(vViewPosition)))*(1.0-smoothstep(.04,.18,max(length(dlMicroDx),length(dlMicroDy))));
      if(dlMicroFade>0.0){vec3 dlMicroN=textureGrad(devlanMicroNormal,dlMicroUv,dlMicroDx,dlMicroDy).xyz*2.0-1.0;
        mapN.xy+=dlMicroN.xy*(${microStrength.toFixed(3)}*dlMicroFade);}
      mapN=normalize(mapN);`;
    if(shader.fragmentShader.includes('#include <normal_fragment_maps>'))shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps);
    shader.fragmentShader=shader.fragmentShader.replace(token,patch);
   }
  };
  material.customProgramCacheKey=()=>`${key}:custode-v11-${variation}-${Boolean(micro)}-${microScale}-${microStrength}`;
 }
 material.needsUpdate=true;
}
export function configureCaretakerMaterial(T,material,url,anisotropy=8,overrides={}){
 const name=url.split('/').pop().replace(/\.\w+$/,'');
 const masonry=/muro|intonaco|pietra|tegole|stone-color/.test(name),fabric=/tessuto|lino|velluto|tappeto|pelle/.test(name),label=/fiammiferi/.test(name),rug=/tappeto_damasco/.test(name);
 const mausoleumWall=/^(muro_scrostato|intonaco_umido|pietra_muschio)$/.test(name);
 const profile={strength:masonry?.010:fabric?.004:.010,bump:masonry?.012:.006,variation:masonry?.10:fabric?0:.05,relief:!fabric&&!label,microScale:rug?60:masonry?24:fabric?24:18,microStrength:masonry?.32:fabric?.32:.24,...overrides};
 // Printed labels must never acquire a relief from the printed letters.
 if(label){profile.relief=false;profile.bump=0;profile.variation=0;}
 const read=(path,data=false,clamp=false)=>new Promise(resolve=>loadCaretakerTexture(T,path,resolve,anisotropy,{data,clamp}));
 const existingStone=name==='stone-color';
 const maps=existingStone?['assets/devlan-materials/stone-normal.jpg','assets/devlan-materials/stone-rough.jpg']:pbrNames.has(name)?[pbrDir+name+'-normal.webp',pbrDir+name+'-rough.webp']:[];
 // Set matching maps atomically, so a new color never uses a previous material's normals.
 Promise.all([read(url,false,rug||label),...maps.map(path=>read(path,true,rug)),maps.length&&!mausoleumWall?read(pbrDir+'micro-normal.webp',true):Promise.resolve(null)]).then(([color,...rest])=>{
  if(!color)return;
  const normal=maps.length?rest[0]:null,rough=maps.length?rest[1]:null,micro=maps.length?rest[2]:null;
  material.map=color;material.normalMap=normal;material.roughnessMap=rough;material.aoMap=null;material.bumpMap=null;
  if(normal)material.normalScale.set(masonry?1.05:fabric?.70:.90,masonry?1.05:fabric?.70:.90);
  if(rough)material.roughness=1;
  if(mausoleumWall&&normal&&rough){
   material.normalScale.set(.9,.9);material.roughness=.98;material.metalness=0;material.bumpMap=null;
   projectMasonryMaterial(material,2.1);material.needsUpdate=true;
  }else applyCaretakerSurface(T,material,{...profile,micro:normal?micro:null});
 });
 return material;
}
