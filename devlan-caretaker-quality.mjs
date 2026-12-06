import {applyMaterialRelief} from './devlan-relief.mjs';
// Local caretaker material profile. Reuse GPU textures across independently tinted materials.
const textures=new Map();
export function loadCaretakerTexture(T, url, callback, anisotropy=4) {
 let entry=textures.get(url);
 if(entry){if(entry.ready)callback(entry.texture);else entry.callbacks.push(callback);return entry.texture;}
 entry={ready:false,callbacks:[callback],texture:null};textures.set(url,entry);
 entry.texture=new T.TextureLoader().load(url,t=>{
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=anisotropy;
  entry.ready=true;entry.texture=t;for(const cb of entry.callbacks)cb(t);entry.callbacks.length=0;
 },undefined,()=>{textures.delete(url);console.warn('DevLAN: texture custode non caricata',url);});
 return entry.texture;
}
export function applyCaretakerSurface(T,material,{strength=.025,bump=.012,variation=0,relief=true}={}){
 if(!material.map)return;
 material.bumpMap=bump>0?material.map:null;material.bumpScale=bump;
 // Use the existing DevLAN relief profile with screen-footprint and distance fading.
 if(relief)applyMaterialRelief(material,{strength,chunks:T.ShaderChunk});
 // Low-frequency variation reduces conspicuous repetition without extra texture fetches.
 // This is a material variation, not geometric virtualisation.
 if(variation>0){const prev=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){prev.call(this,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    #ifdef USE_MAP
      vec2 dlUv=vMapUv;
      float dlWear=sin(dlUv.x*1.41+sin(dlUv.y*.77))*sin(dlUv.y*1.73+dlUv.x*.23);
      float dlPatch=sin(dlUv.x*3.13+dlUv.y*2.39)*.25;
      diffuseColor.rgb*=1.0+${variation.toFixed(3)}*(dlWear+dlPatch);
    #endif`);};
  material.customProgramCacheKey=()=>`${key}:custode-v8-${variation}`;
 }
 material.needsUpdate=true;
}
