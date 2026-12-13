// DevLAN static irradiance / contact-occlusion atlas.
// Baked once at scene load, shared across materials and both XR eyes.
// Dynamic lantern, puzzle candles, lightning and existing shaders remain intact.
export function bakeGlobalLighting(T,scene,{posts=[],votives=[],graves=[],masonry=[],houseBoxes=[],candles=[]}={}){
 const N=256,L=24,C=8,R=3,lo=-64,hi=64,y0=-12,y1=8,step=(hi-lo)/(N-1),dy=(y1-y0)/(L-1);
 const W=N*C,H=N*R,data=new Uint8Array(W*H*4);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const offset=(i,j,k)=>4*((Math.floor(k/C)*N+j)*W+(k%C)*N+i);
 const xyz=(i,j,k)=>[lo+i*step,y0+k*dy,lo+j*step];
 function zone(x,y,z){
  if(y<-.25&&x>-1.5&&x<3.9&&z<-28.7&&z>-34.3)return 1;
  if(y<.4&&x>1&&x<3.4&&z<-23&&z>-29.2)return 1;
  if(y>=.4&&y<4.2&&Math.abs(x)<3.15&&z<-22.1&&z>-27.9)return 2;
  if(y>.12&&y<3.7&&Math.abs(x-11)<2.13&&Math.abs(z+25)<2.3)return 3;
  if(y>=0&&y<6&&Math.abs(x-40)<6.9&&Math.abs(z-17)<3.9)return y<3?4:5;
  if(y<-.25)return 6;
  return 0;
 }
 for(let k=0;k<L;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const [x,y,z]=xyz(i,j,k),p=offset(i,j,k),q=zone(x,y,z);
  // Darker interiors retain the lantern-dependent gameplay.
  data[p+3]=q===0?255:q===1?116:q===2?157:q===3?145:q===4?155:q===5?105:105;
 }
 function region(x,y,z,r,ry,fn){
  const a=clamp(Math.floor((x-r-lo)/step),0,N-1),b=clamp(Math.ceil((x+r-lo)/step),0,N-1);
  const c=clamp(Math.floor((z-r-lo)/step),0,N-1),d=clamp(Math.ceil((z+r-lo)/step),0,N-1);
  const e=clamp(Math.floor((y-ry-y0)/dy),0,L-1),f=clamp(Math.ceil((y+ry-y0)/dy),0,L-1);
  for(let k=e;k<=f;k++)for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const [px,py,pz]=xyz(i,j,k);fn(offset(i,j,k),px,py,pz);}
 }
 function contact(x,y,z,w,h,d){
  if(![x,y,z,w,h,d].every(Number.isFinite))return;
  region(x,y,z,Math.max(w,d)+.9,h+.9,(p,px,py,pz)=>{
   const dx=Math.max(0,Math.abs(px-x)-w), dz=Math.max(0,Math.abs(pz-z)-d), yy=Math.max(0,Math.abs(py-y)-h);
   const dist=Math.hypot(dx,dz,yy);if(dist>.82)return;
   const shade=1-.30*(1-dist/.82)**2;
   data[p+3]=Math.min(data[p+3],Math.round((zone(px,py,pz)===0?255:zone(px,py,pz)===2?157:zone(px,py,pz)===3?145:zone(px,py,pz)===4?155:zone(px,py,pz)===1?116:105)*shade));
  });
 }
 for(const g of graves)contact(g.x,.38,g.z,g.w,.38,g.d);
 for(const b of [...masonry,...houseBoxes])contact(...b);
 function source(x,y,z,r,power,color,allowed){
  region(x,y,z,r,r,(p,px,py,pz)=>{
   if(!allowed(zone(px,py,pz)))return;
   const d=Math.hypot(px-x,py-y,pz-z);if(d>=r)return;
   const f=power*(1-d/r)**2/(1+.24*d*d);
   for(let c=0;c<3;c++)data[p+c]=Math.min(255,data[p+c]+Math.round(255*f*color[c]));
  });
 }
 for(const p of posts)source(p.x,2.59,p.z,7,.55,[1,.46,.17],q=>q===0);
 for(const v of votives)if(v.mounted)source(v.x,v.y+.19,v.z,2.1,.19,[1,.49,.20],q=>q===0);
 for(const c of candles){const q=zone(c.x,c.y+c.h,c.z);if(q===1||q===2)source(c.x,c.y+c.h,c.z,2.3,.24,[1,.48,.19],a=>a===q);}
 // Fixed porch spill only: do not pre-light rooms whose lights are puzzle-controlled.
 source(40,2.8,22,4,.10,[.62,.75,1],q=>q===0);
 const tex=new T.DataTexture(data,W,H,T.RGBAFormat,T.UnsignedByteType);
 tex.colorSpace=T.NoColorSpace;tex.minFilter=tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
 const cryptEnabled={value:0},seen=new Set();
 function install(m){
  if(!m||seen.has(m)||!(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial)||m.transparent)return;
  seen.add(m);const previous=m.onBeforeCompile,key=m.customProgramCacheKey(); 
  m.onBeforeCompile=function(s,r){
   previous.call(this,s,r);
   s.uniforms.devlanBakeAtlas={value:tex};s.uniforms.devlanCryptEnabled=cryptEnabled;
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 devlanBakeWorld;').replace('#include <project_vertex>',`#include <project_vertex>
    vec4 devlanWorldP=vec4(transformed,1.0);
    #ifdef USE_INSTANCING
     devlanWorldP=instanceMatrix*devlanWorldP;
    #endif
    devlanBakeWorld=(modelMatrix*devlanWorldP).xyz;`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 devlanBakeWorld;
    uniform sampler2D devlanBakeAtlas;
    uniform float devlanCryptEnabled;
    vec4 devlanLayer(vec2 uv,float layer){
     vec2 tile=vec2(mod(layer,8.0),floor(layer/8.0));
     return texture2D(devlanBakeAtlas,(tile*256.0+uv*255.0+0.5)/vec2(2048.0,768.0));
    }
    vec4 devlanSample(vec3 p){
     vec2 uv=clamp((p.xz+64.0)/128.0,0.0,1.0);
     float y=clamp((p.y+12.0)/20.0,0.0,1.0)*23.0;
     return mix(devlanLayer(uv,floor(y)),devlanLayer(uv,min(23.0,floor(y)+1.0)),fract(y));
    }`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     vec4 dl=devlanSample(devlanBakeWorld);
     float cryptZone=step(-34.5,devlanBakeWorld.z)*(1.0-step(-22.0,devlanBakeWorld.z))*(1.0-step(4.0,abs(devlanBakeWorld.x)));
     reflectedLight.indirectDiffuse*=dl.a;
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*dl.rgb*mix(1.0,devlanCryptEnabled,cryptZone)*0.65;
    `);
  };
  m.customProgramCacheKey=()=>key+'|devlan-global-bake-v1';m.needsUpdate=true;
 }
 function refresh(){scene.traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material])install(m);}});}
 refresh();
 return {refresh,setCryptEnabled(v){cryptEnabled.value=v?1:0;},materials:seen.size,texture:tex};
}
