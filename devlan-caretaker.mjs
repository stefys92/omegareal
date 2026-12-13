import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {boltCutters,matchbox} from './devlan-pickups.mjs?v=102';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {projectGroundMaterial} from './devlan-cemetery.mjs?v=108.2';
import {makeFlameMaterial} from './devlan-flame.mjs?v=195';
import {applyMaterialRelief} from './devlan-relief.mjs?v=120.4-intonaco';
import {loadCaretakerTexture,configureCaretakerMaterial,createCaretakerFacadeMaterial,createCaretakerIvyTexture} from './devlan-caretaker-quality.mjs?v=169';
// DevLAN: external woodland and two-storey caretaker house.
export function createCaretaker({T,scene,rig,mode,worldBlocked,getViewCamera,maxAnisotropy=8,treeGeos,treeBark,leafMap,leafGeo,treeClock,materials,dirty}){
 const root=new T.Group(),outside=new T.Group(),house=new T.Group(),upper=new T.Group();scene.add(root);root.add(outside,house,upper);
 const state={lanterna:false,fiammiferi:false,tenaglie:false,straccio:false,innaffiatoio:false,lit:false,water:false,waterAmount:0,gate:false,drawer:false,lensDrawer:false,bathCandlesLit:false,lente:false,coachOpen:false};
 const hx=40,hz=17,level=3.0, stairX=1.48;let seed=8871;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,10),wheel=new T.TorusGeometry(1,.085,6,24),dummy=new T.Object3D();
 const staticBark=treeBark.clone();staticBark.onBeforeCompile=()=>{};
 const mats=materials, colliders=[],trees=[],batches=new Map(),items={}, cellarSolids=[]; const playerRadius=.22;
 // Metric UVs: preserve texel scale on each face instead of stretching a unit cube.
 const metricCache=new Map(),metricGeometries=new WeakSet(),treeLods=[],occlusionStatic=[];let lastTreeLod=-Infinity;const lodCenter=new T.Vector3();
 const tileSizes=new Map([[mats.wall,1.55],[mats.damp,1.55],[mats.floor,1.65],[mats.wood,.95],[mats.stone,1.25],[mats.roof,1.5],[mats.iron,.65],[mats.cloth,.85],[mats.carriage,1.4],[mats.velvet,.85]]);
 function metricBox(w,h,d,tile,x=0,y=0,z=0){const key=[w,h,d,tile,x,y,z].join('/');if(metricCache.has(key))return metricCache.get(key);const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<uv.count;i++){const pos=g.attributes.position,px=pos.getX(i)+x,py=pos.getY(i)+y,pz=pos.getZ(i)+z;
 const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
 // Follow the BoxGeometry face axes while keeping neighbouring slabs in phase.
 const u=nx?-nx*pz:nz?nz*px:px;
 const v=ny?-ny*pz:py;
 uv.setXY(i,u/tile,v/tile);}metricCache.set(key,g);metricGeometries.add(g);return g;}
 const anisotropy=Math.min(8,maxAnisotropy);
 const facadeTile=1.55;
 const ivyCanvas=document.createElement('canvas');ivyCanvas.width=1024;ivyCanvas.height=448;
 const ivyShadow=ivyCanvas.getContext('2d');
 const ivyContact=new T.CanvasTexture(ivyCanvas);
 const facadeMaterial=createCaretakerFacadeMaterial(T,anisotropy,ivyContact);
 // Give each outward face the same metric UV phase as its neighbouring wall sections.
 function facadeFace(parent,x,y,z,w,h,d){
  const px=x-hx,pz=z-hz;
  const frontBack=Math.abs(pz)===4;
  if(!frontBack&&Math.abs(px)!==7)return;
  const sign=Math.sign(frontBack?pz:px);
  const g=new T.PlaneGeometry(frontBack?w:d,h),uv=g.attributes.uv,pos=g.attributes.position;
  const offset=frontBack?sign*px:-sign*pz;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(pos.getX(i)+offset)/facadeTile+(frontBack&&sign>0?64:0),(pos.getY(i)+y)/facadeTile);
  metricGeometries.add(g);
  part(parent,g,facadeMaterial,x+(frontBack?0:sign*(w/2+.001)),y,z+(frontBack?sign*(d/2+.001):0),
    1,1,1,0,frontBack?(sign>0?0:Math.PI):sign*Math.PI/2);
 }
 function fabric(color,roughness=.95){const m=new T.MeshStandardMaterial({color,roughness});return finish(m,'lino_trama_v8',.85,{bump:.002,relief:false});}
 const curtainMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.98,side:T.DoubleSide});
 const seatMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.72});
 const rugMat=new T.MeshStandardMaterial({color:0x69473c,roughness:1});
 const entranceMat=new T.MeshStandardMaterial({color:0xc2ad93,roughness:.84});
 curtainMat.color.set(0xa89889);finish(curtainMat,'velluto_damasco_v9',1.0,{bump:.0015,relief:false});finish(seatMat,'sedile_pelle',.60,{bump:.002,relief:false});/* Restore the original damask colour directly, without waiting for optional PBR channels. */
 // V185: install an immediate patterned fallback and load the original independently of the shared cache.
 const rugCanvas=document.createElement('canvas');rugCanvas.width=256;rugCanvas.height=384;
 const rc=rugCanvas.getContext('2d');rc.fillStyle='#653a32';rc.fillRect(0,0,256,384);
 rc.strokeStyle='#c19a60';rc.lineWidth=5;rc.strokeRect(9,9,238,366);rc.lineWidth=2;rc.strokeRect(19,19,218,346);
 for(let y=48;y<370;y+=48)for(let x=40;x<240;x+=44){rc.strokeStyle='#ad8559';rc.beginPath();rc.moveTo(x,y-17);rc.quadraticCurveTo(x+20,y,x,y+17);rc.quadraticCurveTo(x-20,y,x,y-17);rc.stroke();}
 const fallbackRug=new T.CanvasTexture(rugCanvas);fallbackRug.colorSpace=T.SRGBColorSpace;fallbackRug.anisotropy=anisotropy;
 rugMat.map=fallbackRug;rugMat.color.setHex(0xffffff);rugMat.needsUpdate=true;
 function restoreRug(path,backup){
  const url=new URL(path,import.meta.url);url.searchParams.set('v','185');
  new T.TextureLoader().load(url.href,t=>{
   t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=anisotropy;
   rugMat.map=t;rugMat.needsUpdate=true;fallbackRug.dispose();
  },undefined,()=>{if(backup)restoreRug(backup,null);else console.warn('DevLAN: original rug unavailable; using patterned fallback');});
 }
 restoreRug('textures/casa_custode/tappeto_damasco_v10.webp','assets/devlan-materials/tappeto_damasco_v10.webp');
 rugMat.roughness=1;finish(entranceMat,'legno_porta_verticale',1.0,{bump:.006,strength:.009});mats.roof.color.setHex(0xe4d0c4);finish(mats.roof,'tegole-rosse-vr',2.1,{bump:0,variation:0,relief:false});
 const linen=fabric(0xc9c0aa),pillow=fabric(0xe0d6bf),blankets=[fabric(0x68776c),fabric(0x79504b)];
 const bedIron=new T.MeshStandardMaterial({color:0x302d29,metalness:.65,roughness:.65});
 const ceramic=new T.MeshStandardMaterial({color:0xc2bdb0,roughness:.42});
 const cabinetPaint=new T.MeshStandardMaterial({color:0x626e61,roughness:.87});
 const wornTrim=new T.MeshStandardMaterial({color:0xd9b995,roughness:.78});
 function projectSurfaceUV(g,scale){
  const pos=g.attributes.position,n=g.attributes.normal,uv=[];
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
   uv.push((ax>az&&ax>ay?z:x)/scale,(ay>ax&&ay>az?z:y)/scale);
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 }
 function finish(m,file,tile,profile={}){tileSizes.set(m,tile);return configureCaretakerMaterial(T,m,'assets/devlan-materials/'+file+'.webp',anisotropy,profile);}
 finish(cabinetPaint,'legno_vecchio',1.2);finish(wornTrim,'legno_vecchio',1.2);finish(bedIron,'metallo_arrugginito',.8);
 const waterMat=new T.MeshStandardMaterial({color:0x526d69,roughness:.22,metalness:.05,transparent:true,opacity:.83,depthWrite:false});
 const moving=[],movingTargets=[]; const ray=new T.Raycaster(),aimCenter=new T.Vector2(),aimObjectPos=new T.Vector3();
 function aimed(objects,max=3,controller){
  const camera=getViewCamera();
  if(controller){controller.updateWorldMatrix(true,false);ray.setFromXRController(controller);}
  else{if(!camera.isArrayCamera)camera.updateWorldMatrix(true,false);if(camera.isArrayCamera){ray.set(camera.getWorldPosition(new T.Vector3()),camera.getWorldDirection(new T.Vector3()));}else ray.setFromCamera(aimCenter,camera);}
  const nearby=objects.filter(object=>{for(let p=object;p;p=p.parent)if(!p.visible)return false;object.getWorldPosition(aimObjectPos);return aimObjectPos.distanceToSquared(ray.ray.origin)<(max+2.5)**2;});for(const object of nearby)object.updateWorldMatrix(true,true);
  ray.far=max;
  return ray.intersectObjects(nearby,true)[0]||null;
 }
 function panel(parent,mat,x,y,z,w,h,d,label,slide=false){const g=new T.Group();g.position.set(x-w/2,y,z);parent.add(g);const face=mesh(g,metricBox(w,h,d,tileSizes.get(mat)||1.2),mat,w/2,0,0);mesh(g,new T.BoxGeometry(.09,.045,.055),mats.iron,w-.13,0,d/2+.03);const a={g,x,y,z,w,h,d,label,slide,open:false};if(['armadio','pensile','anta cucina','anta inferiore'].includes(label))a.openRotation=-Math.PI*.94;
 moving.push(a);movingTargets.push(g);return a;}
 function lp(parent,mat,x,y,z,w,h,d,label,slide=false){return panel(parent,mat,hx+x,y,hz+z,w,h,d,label,slide);}
 function cabinet(parent,x,y,z,w,h,d){const t=.045;for(const sign of [-1,1])local(parent,mats.wood,x+sign*(w-t)/2,y+h/2,z,t,h,d);for(const yy of [t/2,h-t/2])local(parent,mats.wood,x,y+yy,z,w-2*t,t,d);local(parent,mats.wood,x,y+h/2,z-d/2+t/2,w,h,t);colliders.push({x:hx+x,z:hz+z,w:w/2,d:d/2,floor:y});const dh=Math.min(.30,h*.38),dw=w-2*t-.014,dd=d-.09;local(parent,mats.wood,x,y+(h-dh)/2,z+d/2+.006,w-.035,h-dh-.045,.045);local(parent,mats.wood,x,y+h-dh-.025,z,w-2*t,.045,d-.045);const g=new T.Group();g.position.set(hx+x,y+h-dh/2-.025,hz+z);parent.add(g);const piece=(mat,px,py,pz,ww,hh,depth)=>mesh(g,metricBox(ww,hh,depth,tileSizes.get(mat)||1.2),mat,px,py,pz);piece(mats.wood,0,-dh/2+.025,.026,dw,.045,dd+.052);for(const side of [-1,1])piece(mats.wood,side*(dw-.035)/2,0,.026,.035,dh-.055,dd+.052);piece(mats.wood,0,0,-dd/2+.018,dw,dh-.055,.035);piece(mats.wood,0,0,d/2+.02,w-.035,dh-.022,.045);piece(mats.iron,0,0,d/2+.065,Math.min(.18,w*.36),.035,.06);const a={g,x:hx+x,y:y+h-dh/2-.025,z:hz+z,w,d,h:dh,label:'cassetto del mobile',slide:true,travel:Math.min(.32,d*.65),open:false};moving.push(a);movingTargets.push(g);}
 const canopyLeaf=leafGeo.clone().translate(0,.5,0);
 canopyLeaf.name='caretaker-canopy-leaf';
 function part(parent,geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){if(geo===box&&tileSizes.has(mat)){geo=metricBox(sx,sy,sz,tileSizes.get(mat));sx=sy=sz=1;}const forestDetail=geo===canopyLeaf||geo===leafGeo||treeGeos.includes(geo);const cell=parent===outside&&forestDetail?`${Math.floor(x/10)},${Math.floor(z/10)}`:parent.name==='DevLAN-cellar'?`${Math.floor(x/8)},${Math.floor(z/8)}`:(parent===house||parent===upper)&&mat!==facadeMaterial&&mat!==mats.wall&&mat!==mats.damp?`room:${x<hx-2.65?'L':x>hx+2.65?'R':'C'}:${z<hz-2?'back':'front'}`:'';const key=parent.uuid+geo.uuid+mat.uuid+cell;let b=batches.get(key);if(!b){b={parent,geo,mat,cell,matrices:[]};batches.set(key,b);}dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();b.matrices.push(dummy.matrix.clone());}
 // Index the actual architectural boxes before they are merged for rendering.
 const lampCells=new Map(),cellSize=2;
 function registerLampBox(parent,x,y,z,w,h,d){
  if(parent.name==='DevLAN-carriage')z=2*cz-z;
  const bounds=new T.Box3(new T.Vector3(x-w/2-.14,y-h/2-.29,z-d/2-.14),new T.Vector3(x+w/2+.14,y+h/2+.18,z+d/2+.14));
  for(let ix=Math.floor(bounds.min.x/cellSize);ix<=Math.floor(bounds.max.x/cellSize);ix++)
   for(let iz=Math.floor(bounds.min.z/cellSize);iz<=Math.floor(bounds.max.z/cellSize);iz++){
    const key=ix+','+iz;if(!lampCells.has(key))lampCells.set(key,[]);lampCells.get(key).push(bounds);
   }
 }
 function B(parent,mat,x,y,z,w,h,d,solid=false,floor=0){/* V200: keep lower masonry top faces below the upper walking surface. */if(parent===house&&(mat===mats.wall||mat===mats.damp)&&Math.abs(y+h/2-level)<1e-6){h-=.012;y-=.006;}registerLampBox(parent,x,y,z,w,h,d);if(tileSizes.has(mat))part(parent,metricBox(w,h,d,tileSizes.get(mat),Math.round((x-hx)*100)/100,Math.round(y*100)/100,Math.round((z-hz)*100)/100),mat,x,y,z,1,1,1);else part(parent,box,mat,x,y,z,w,h,d);if(mat===mats.wall&&(parent===house||parent===upper))facadeFace(parent,x,y,z,w,h,d);if(solid)colliders.push({x,z,w:w/2,d:d/2,floor});}
 function local(parent,mat,x,y,z,w,h,d,solid=false,floor=0){B(parent,mat,hx+x,y,hz+z,w,h,d,solid,floor);}
 function wall(parent,x,z,w,d,y=0){local(parent,Math.abs(x)===2.65?mats.damp:mats.wall,x,y+1.5,z,w,3,d,true,y);}
 function mesh(parent,geo,mat,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
 // A continuous path around the enclosure and an external woodland floor.
 B(outside,mats.ground,54,-.18,0,8,.32,100);
 projectGroundMaterial(mats.ground,4.2);
 Object.assign(mats.path,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const paths=[[19,33,40,2.1],[39,29,2.1,10],[35,24,12,2.2],[40,23,2.1,4]];
 const bounds=paths.map(([x,z,w,d])=>[x-w/2,x+w/2,z-d/2,z+d/2]);
 const cuts=(axis)=>[...new Set(bounds.flatMap(rect=>rect.slice(axis,axis+2)))].sort((a,b)=>a-b);
 const xs=cuts(0),zs=cuts(2),pathPositions=[],pathUvs=[],pathIndices=[];
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
  const [left,right]=[xs[i-1],xs[i]], [back,front]=[zs[j-1],zs[j]];
  const x=(left+right)/2,z=(back+front)/2;
  if(!bounds.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d))continue;
  const first=pathPositions.length/3;
  for(const [px,pz] of [[left,back],[left,front],[right,front],[right,back]]){
   pathPositions.push(px,-.013,pz);pathUvs.push(px,pz);
  }
  pathIndices.push(first,first+1,first+2,first,first+2,first+3);
 }
 const pathGeometry=new T.BufferGeometry();
 pathGeometry.setAttribute('position',new T.Float32BufferAttribute(pathPositions,3));
 pathGeometry.setAttribute('uv',new T.Float32BufferAttribute(pathUvs,2));
 pathGeometry.setIndex(pathIndices);
 pathGeometry.computeVertexNormals();
 const approach=new T.Mesh(pathGeometry,mats.path);
 approach.name='DevLAN-viale-custode';
 approach.receiveShadow=mode==='pc';
 root.add(approach);
 projectGroundMaterial(mats.path,2.8,{map:mats.ground.map,tint:mats.ground.color,paths});
 applyMaterialRelief(mats.path,{strength:.028,chunks:T.ShaderChunk});
 const foliage=new T.MeshStandardMaterial({map:leafMap,color:0x526d3b,side:T.DoubleSide,roughness:.94});
 foliage.onBeforeCompile=s=>{s.uniforms.treeClock=treeClock;s.vertexShader='uniform float treeClock;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=.045*sin(treeClock*2.0+position.y*4.0)*position.y;');};
 const count=mode==='pc'?95:58;
 for(let i=0;i<count;i++){const x=31+rand()*23,z=-20+rand()*61;if(Math.hypot(x-40,z-9)<3||Math.abs(x-34)<3.6&&Math.abs(z-25.7)<3.2||Math.abs(x-hx)<11.5&&Math.abs(z-hz)<9.5||Math.abs(z-24)<2.1&&x<43||Math.abs(x-40)<2&&z>21||Math.abs(z-33)<2)continue;const k=.75+rand()*.65,green=i%3!==0;const close=z>5&&z<32&&x<49;const bark=treeGeos[i%treeGeos.length],angle=rand()*6.28,baseY=-.06;
 if(!close)continue;
 trees.push({x,z,r:.45*k});
 part(outside,bark,staticBark,x,baseY,z,k,k,k,0,angle);
 if(!green)continue;
 const anchors=bark.userData.leafAnchors,cos=Math.cos(angle),sin=Math.sin(angle);
 for(let j=0;j<(mode==='pc'?420:220);j++){
  const anchor=anchors[Math.floor(rand()*anchors.length)],roll=rand()*3;
  const px=x+k*(cos*anchor.x+sin*anchor.z),pz=z+k*(cos*anchor.z-sin*anchor.x);
  part(outside,canopyLeaf,foliage,px,baseY+k*anchor.y,pz,.16*k,.21*k,.16*k,rand()*3,rand()*6.28,rand()*3+roll);
 }
 }
 // Ground and first floor: door openings, hall, kitchen and bathroom.
 const entranceHeight=2.24,entranceWidth=1.94;
 local(house,mats.floor,-4.1,.03,0,5.8,.12,8);local(house,mats.floor,3.9,.03,0,6.2,.12,8);local(house,mats.floor,-.2,.03,2.25,2,.12,3.5);local(house,mats.floor,-.2,.03,-3.5,2,.12,1);
 for(const y of [0,level]){const p=y?upper:house;wall(p,-7,0,.22,8,y);wall(p,7,0,.22,8,y);wall(p,0,-4,14,.22,y);if(y){for(const x of [-4.9,0,4.9]){local(p,mats.wall,x,y+.55,4,1.55,1.10,.22,true,y);local(p,mats.wall,x,y+2.67,4,1.55,.66,.22,true,y);colliders.push({x:hx+x,z:hz+4,w:.775,d:.15,floor:y});}for(const [x,w] of [[-6.3375,1.325],[-2.45,3.35],[2.45,3.35],[6.3375,1.325]])wall(p,x,4,w,.22,y);}else{for(const x of [-4.9,4.9]){local(p,mats.wall,x,y+.50,4,1.55,1,.22,true,y);local(p,mats.wall,x,y+2.67,4,1.55,.66,.22,true,y);colliders.push({x:hx+x,z:hz+4,w:.775,d:.15,floor:y});}for(const [x,w] of [[-6.3375,1.325],[-2.5625,3.125],[2.5625,3.125],[6.3375,1.325]])wall(p,x,4,w,.22,y);}}
 // Close the masonry above the entrance leaf and the bathroom frame.
 const entranceLintelBase=entranceHeight+.01;
 local(house,mats.wall,0,(level+entranceLintelBase)/2,4,1.998,level-entranceLintelBase,.22);
 local(house,mats.damp,2.65,2.65,3.35,.16,.70,1.30);
 // Lower partitions with door openings.
 wall(house,-2.65,-1.705,.16,4.59);wall(house,-2.65,3.15,.16,1.70);wall(house,2.65,-.65,.16,6.7);
 // Kitchen doorway: complete the DevLAN damp-plaster partition around the existing timber frame.
 local(house,mats.damp,-2.65,2.66,1.445,.16,.68,1.71);
 // Central freestanding staircase: 16 risers, clear landing, continuous U-shaped hall.
 local(upper,mats.floor,-3.31,level-.09,0,7.38,.18,8);
 local(upper,mats.floor,4.79,level-.09,0,4.42,.18,8);
 local(upper,mats.floor,stairX,level-.09,-2.925,2.2,.18,2.15);
 local(upper,mats.floor,stairX,level-.09,3.325,2.2,.18,1.35);
 // Bedroom doors open directly from the wide rear landing.
 for(const x of [-2.65,2.65]){wall(upper,x,.9,.18,5.9,level);wall(upper,x,-3.85,.18,.3,level);local(upper,mats.wall,x,level+2.65,-2.875,.18,.7,1.65);}
 const stairStart=2.65,stairEnd=-1.85,stepDepth=(stairStart-stairEnd)/16,stepRise=level/16;
 for(let i=0;i<16;i++){const z=stairStart-(i+.5)*stepDepth,y=(i+1)*stepRise;local(house,mats.wood,stairX,y-stepRise/2,z,1.8,stepRise,stepDepth);}
 // V124: continuous stair stringers, supported balustrade and finished landing edge.
 for(const d of [-1,1]){
  const railX=stairX+d*1.15;
  part(house,box,mats.wood,hx+stairX+d*.78,1.42,hz+.4,.16,.28,Math.hypot(4.5,3),Math.atan2(3,4.5),0,0);
  local(house,mats.wood,stairX+d*.78,.17,2.53,.22,.16,.25);
  part(house,box,mats.wood,hx+stairX+d*.84,2.44,hz+.4,.085,.085,Math.hypot(4.5,3),Math.atan2(3,4.5),0,0);
  local(upper,mats.wood,railX,level+.035,.40,.20,.07,4.5);
  for(let i=1;i<10;i++)local(upper,mats.wood,railX,level+.49,2.65-i*.45,.09,.84,.09);
  local(upper,mats.wood,railX,level+.94,.40,.13,.10,4.39);
  local(upper,mats.wood,railX,level+.49,2.70,.16,.98,.16);
  local(upper,mats.wood,railX,level+.49,-1.85,.16,.98,.16);
 }
 // First riser already provides the base; avoid a second coplanar wooden face.
 // Landing edge trim stays inside the stair opening, below the floor surface.
 local(upper,mats.wood,stairX,level-.095,2.622,2.18,.166,.05);
 local(upper,mats.wood,stairX,level+.043,2.76,2.08,.084,.18);
 for(let i=1;i<5;i++)local(upper,mats.wood,stairX-1.15+i*.46,level+.49,2.76,.09,.84,.09);
 local(upper,mats.wood,stairX,level+.94,2.73,2.14,.102,.13);
 local(upper,mats.wood,0,level+3.05,0,14,.16,8);
 for(let z=-3.5;z<4;z+=1.1)local(upper,mats.wood,0,level+2.86,z,13.7,.20,.14);
 const pane=mats.glass.clone();pane.side=T.DoubleSide;pane.depthWrite=false;pane.forceSinglePass=true;
 // Pitched roof, eaves, chimney and shutter frames.
 // Mirror the tile laps so both slopes read downhill from the ridge.
 const roofSlope=metricBox(8.0,.18,8.8,tileSizes.get(mats.roof));
 const roofSlopeMirrored=roofSlope.clone();
 const roofUv=roofSlopeMirrored.attributes.uv;
 for(let i=0;i<roofUv.count;i++)roofUv.setX(i,-roofUv.getX(i));
 metricGeometries.add(roofSlopeMirrored);
 for(const side of [-1,1])part(house,side<0?roofSlopeMirrored:roofSlope,mats.roof,
  hx+side*3.7,7.44,hz,1,1,1,0,0,-side*.37);
 local(house,mats.stone,2,7.25,-2,.75,2,.75);
 for(const y of [1.65,4.65])for(const x of (y>3?[-4.9,0,4.9]:[-4.9,4.9])){const q=y>3?upper:house;for(const dx of [-.72,.72])local(q,mats.wood,x+dx,y,4.03,.12,1.16,.20);for(const dy of [-.64,.64])local(q,mats.wood,x,y+dy,4.03,1.55,.12,.20);local(q,mats.wood,x,y,4.03,.055,1.22,.30);local(q,mats.wood,x,y,4.03,1.32,.055,.10);mesh(q,new T.PlaneGeometry(1.33,1.18),pane,hx+x,y,hz+4.015);local(q,mats.wood,x,y-.71,4.08,1.7,.12,.36);}
 // Furniture: kitchen left, downstairs bathroom right, bedrooms upstairs.
 // Cabinet shell: actual empty drawer bay, solid collision footprint.
 colliders.push({x:hx-5.45,z:hz-2.9,w:1.05,d:.375,floor:0});
 for(const dx of [-1.025,1.025,-.36,.36])local(house,cabinetPaint,-5.45+dx,.46,-2.9,.05,.92,.75);
 local(house,cabinetPaint,-5.45,.05,-2.9,2.1,.10,.75);local(house,cabinetPaint,-5.45,.46,-3.25,2.1,.92,.05);
 local(house,cabinetPaint,-5.45,.57,-2.9,.72,.045,.70);for(const dx of [-.325,.325])local(house,mats.iron,-5.45+dx,.65,-2.9,.025,.035,.68);
 for(const dx of [-.70,.70])lp(house,cabinetPaint,-5.45+dx,.46,-2.49,.62,.82,.045,"anta cucina");
 lp(house,cabinetPaint,-5.45,.30,-2.49,.66,.48,.045,"anta inferiore");
 // Split the countertop around the recessed sink opening.
 for(const side of [-1,1]){
  local(house,mats.stone,-5.45+side*.7375,.97,-2.9,.675,.12,.8);
  local(house,mats.stone,-5.45,.97,-2.9+side*.335,.8,.12,.13);
 }
 const brass=agedFixture('ottone-brunito',.63);
 function applyFixtureBrass(piece){
  if(!/ottone/i.test(piece.material.name))return;
  if(!piece.geometry.attributes.uv)projectSurfaceUV(piece.geometry,.20);
  piece.material=brass;
 }
 const sinkGlaze=agedFixture('lavabo-calce',.06);
 function agedFixture(name,metalness){
  const m=new T.MeshStandardMaterial({metalness,roughness:1});
  for(const [suffix,slot] of [['','map'],['-rough','roughnessMap']]){
   loadCaretakerTexture(T,'assets/devlan-materials/'+name+suffix+'.png',map=>{
    if(map){m[slot]=map;m.needsUpdate=true;}
   },anisotropy,{data:!!suffix});
  }
  return m;
 }
 // Keep the basin above the sliding drawer throughout its travel.
 local(house,sinkGlaze,-5.45,.915,-2.9,.80,.028,.54);
 for(const side of [-1,1]){
  local(house,sinkGlaze,-5.45+side*.387,.978,-2.9,.026,.13,.54);
  local(house,sinkGlaze,-5.45,.978,-2.9+side*.257,.748,.13,.026);
 }
 mesh(house,new T.CylinderGeometry(.032,.032,.006,16),mats.iron,hx-5.45,.932,hz-2.9);
 const tapPath=new T.CatmullRomCurve3([[0,1.03,-.335],[0,1.23,-.335],[0,1.30,-.27],[0,1.30,-.18],[0,1.25,-.15]].map(v=>new T.Vector3(...v)));
 mesh(house,new T.TubeGeometry(tapPath,16,.014,8,false),brass,hx-5.45,0,hz-2.9);
 cabinet(house,-5.3,0,1.9,1.25,.8,.8);
 colliders.push({x:hx+4.84,z:hz-3.10,w:.958,d:.594,floor:0});
 colliders.push({x:hx+6.50,z:hz-1.60,w:.28,d:.38,floor:0});
 // Abandoned interior: framed doors, skirting, beams, worn furniture and clutter.
 for(const y of [0,level]){const q=y?upper:house;for(const x of [-6.78,6.78])local(q,mats.wood,x,y+.17,0,.12,.28,7.6);local(q,mats.wood,0,y+.17,-3.78,13.5,.28,.12);for(const x of [-2.65,2.65]){if(!y&&x>0){for(const z of [2.72,3.92])local(q,mats.wood,x,1.12,z,.24,2.24,.11);local(q,mats.wood,x,2.25,3.32,.24,.14,1.3);continue;}for(const z of (y?[-3.65,-2.15]:[.63,2.25]))local(q,mats.wood,x,y+1.12,z,.24,2.24,.11);local(q,mats.wood,x,y+2.25,y?-2.9:1.44,.24,.14,y?1.65:1.7);}}
 for(let z=-3;z<=3;z+=1.5)local(house,mats.wood,-5.02,2.82,z,3.05,.18,.17);
 // Kitchen table and chairs, cupboards, shelves, old dishes, pots and jars.
 const kitchenTable=new T.Group();
 kitchenTable.position.set(hx-5.65,0,hz-.35);house.add(kitchenTable);
 colliders.push({x:hx-5.65,z:hz-.35,w:.575,d:.425,floor:0});
 mesh(kitchenTable,metricBox(1.15,.13,.85,1),mats.wood,0,.84,0);
 for(const x of [-.46,.46])for(const z of [-.35,.35])
  mesh(kitchenTable,metricBox(.10,.82,.10,1),mats.wood,x,.41,z);
 for(const z of [-1.0,1.0]){colliders.push({x:hx-5.45,z:hz+z,w:.24,d:.24,floor:0});local(house,mats.wood,-5.45,.46,z,.48,.12,.47);local(house,mats.wood,-5.45,.83,z+(z<0?-.2:.2),.48,.68,.09);for(const dx of [-.17,.17])for(const dz of [-.17,.17])local(house,mats.wood,-5.45+dx,.22,z+dz,.055,.44,.055);}
 // One pantry atlas for both rows. Labels face the aisle on the +X side.
 const pantryNames=['SALE','ORZO','CAFFÈ','RISO','SALVIA','PEPE','TÈ','FARINA','ANICE','ALLORO'];
 const pantryColors=['#c2af8c','#56685b','#824b39','#9aabb0','#b9ac8e','#73624c','#667862','#cebda1','#925f46','#889999'];
 const pantryCanvas=document.createElement('canvas');
 pantryCanvas.width=1024;pantryCanvas.height=1024;
 const pantryInk=pantryCanvas.getContext('2d');
 let patinaSeed=173;
 function pantryRandom(){patinaSeed=(Math.imul(patinaSeed,1664525)+1013904223)>>>0;return patinaSeed/4294967296;}
 const pantryShapes=pantryNames.map((name,id)=>{
  const left=(id%2)*512,top=Math.floor(id/2)*200;
  pantryInk.save();pantryInk.translate(left,top);
  pantryInk.beginPath();pantryInk.rect(0,0,512,200);pantryInk.clip();
  pantryInk.fillStyle=pantryColors[id];pantryInk.fillRect(0,0,512,200);
  for(let n=0;n<1450;n++){
   pantryInk.fillStyle=n%3?'rgba(58,38,25,.15)':'rgba(249,231,192,.27)';
   pantryInk.fillRect(pantryRandom()*512,pantryRandom()*200,1+pantryRandom()*3,1+pantryRandom()*2);
  }
  for(const stripe of [15,19,175,180]){
   pantryInk.fillStyle=id%2?'#544d3d':'#54665a';pantryInk.fillRect(0,stripe,512,2);
  }
  pantryInk.fillStyle='#c9b68e';pantryInk.fillRect(66,62,124,70);
  pantryInk.strokeStyle='#776248';pantryInk.strokeRect(70,66,116,62);
  pantryInk.fillStyle='#4b3929';pantryInk.textAlign='center';
  pantryInk.font='bold 22px Georgia';pantryInk.fillText(name,128,104,108);
  pantryInk.restore();
  const g=new T.CylinderGeometry(.104,.103,.22,24);
  const uv=g.attributes.uv,normals=g.attributes.normal;
  for(let n=0;n<uv.count;n++){
   const side=Math.abs(normals.getY(n))<.5;
   uv.setXY(n,(left+(side?2+uv.getX(n)*508:240))/1024,
    1-(top+(side?2+(1-uv.getY(n))*196:30))/1024);
  }
  return g;
 });
 const pantryMap=new T.CanvasTexture(pantryCanvas);pantryMap.colorSpace=T.SRGBColorSpace;pantryMap.anisotropy=anisotropy;
 const pantryGlaze=new T.MeshStandardMaterial({map:pantryMap,roughness:.48});
 const pantryTin=new T.MeshStandardMaterial({map:pantryMap,roughness:.69,metalness:.28});
 const pantryLid=new T.CylinderGeometry(.108,.106,.023,24);
 const lidFinish=finish(new T.MeshStandardMaterial({color:0xbdb093,metalness:.48,roughness:.66}),'metallo_arrugginito',.55,{bump:.001});
 const jarShelfHeights=[1.65,2.15];
 for(const y of jarShelfHeights){
  // Both shelves and their jars share one footprint for player movement.
  local(house,mats.wood,-6.45,y,-1.65,.48,.10,1.4,y===jarShelfHeights[0]);
  for(let i=0;i<5;i++){
   const x=hx-6.45,z=hz-2.19+i*.27;
   const id=jarShelfHeights.indexOf(y)*5+i;
   part(house,pantryShapes[id],id%2?pantryTin:pantryGlaze,x,y+.16,z,1,1,1,0,(id%3-1)*.09);
   part(house,pantryLid,lidFinish,x,y+.281,z,1,1,1);
   registerLampBox(house,x,y+.17,z,.22,.25,.22);
  }
 }

 for(const y of [1.65,2.45])local(house,cabinetPaint,-5.45,y,-3.52,2.15,.05,.35);for(const x of [-6.5,-4.4])local(house,cabinetPaint,x,2.05,-3.52,.05,.85,.35);local(house,cabinetPaint,-5.45,2.05,-3.68,2.15,.85,.04);for(let i=0;i<3;i++){lp(house,cabinetPaint,-6.14+i*.69,2.05,-3.29,.62,.76,.045,"pensile");}
 // Entry coat rack and crooked pictures, dusty rug and boxes.
 new GLTFLoader().load(new URL('assets/models/scrittoio-custode.glb',import.meta.url).href,({scene:desk})=>{
  const walnut=finish(new T.MeshStandardMaterial({color:0x86725f,roughness:.88}),'legno_vecchio',.8,{bump:.002});
  desk.traverse(node=>{
   if(node.isMesh&&/Noce|Bordi/.test(node.material.name)){
    projectSurfaceUV(node.geometry,.8);node.material=walnut;
   }
  });
  const slide=desk.getObjectByName('CassettoScrittoio');
  if(!slide)return;
  const x=hx-1.80,z=hz-3.68;
  desk.position.set(x,.04,z);house.add(desk);
  house.updateWorldMatrix(true,true);
  house.attach(slide);batchBathAsset(desk);registerOcclusion(desk);
  moving.push({g:slide,x:slide.position.x,y:slide.position.y,z:slide.position.z,
   w:.92,h:.14,d:.31,label:'cassetto dello scrittoio',slide:true,travel:.26,open:false});
  movingTargets.push(slide);
  colliders.push({x,z,w:.55,d:.23,floor:0});
 });
 local(house,mats.wood,-1.7,1.45,3.7,.32,1.8,.12);for(let i=0;i<3;i++)local(house,mats.iron,-1.7,1.75+i*.25,3.61,.12,.06,.16);
 local(house,mats.wood,-.85,1.7,-3.74,.65,.82,.08);local(house,mats.cloth,-.85,1.7,-3.68,.54,.70,.025);
 // Bathroom: enamel tub, plumbing, towel rail and broken mirror.
 local(house,mats.wood,4.84,1.85,-3.72,.72,.95,.10);const mirrorSilver=agedFixture('specchio-argentato',.48);
 local(house,mirrorSilver,4.84,1.85,-3.65,.60,.82,.025);
 // Bedroom desks, bedside lamps (off), headboards and wardrobes.
 for(const x of [-5.25,5.25]){cabinet(upper,x+(x<0?-.75:.75),level,-1.7,.45,.84,.45);part(upper,cyl,mats.iron,hx+x+(x<0?-.75:.75),level+.98,hz-1.7,.04,.26,.04);part(upper,cyl,mats.cloth,hx+x+(x<0?-.75:.75),level+1.17,hz-1.7,.18,.22,.18);for(const dx of [-.675,.675])local(upper,mats.wood,x+dx,level+1.14,-3.46,.05,2.28,.65);for(const y of [.05,1.15,2.25])local(upper,mats.wood,x,level+y,-3.46,1.4,.05,.65);local(upper,mats.wood,x,level+1.14,-3.76,1.4,2.28,.05);colliders.push({x:hx+x,z:hz-3.46,w:.7,d:.325,floor:level});local(upper,mats.cloth,x,level+.026,.15,1.3,.028,1.75);}
 // Wall damp patches and scattered litter, batched and non-colliding.
 for(let i=0;i<16;i++){
  const x=-4.5+rand()*8.8,z=-3.4+rand()*6.8,width=.10+rand()*.16,angle=rand()*6.28;
  if(x>-1.45&&x<2.8&&z<1.6)continue;
  part(house,box,mats.rag,hx+x,.106,hz+z,width,.015,.15,0,angle);
 }
 for(const x of [-5.25,5.25]){
 // Open iron frame, mattress, sheet and separate blanket. Preserve original collision footprint.
 colliders.push({x:hx+x,z:hz-.65,w:.725,d:1.05,floor:level});
 cabinet(upper,x+(x<0?-.55:.55),level,1.8,1.05,1.24,.48);
 }
 // Local architectural detail pass: shared geometries and instanced materials.
 const enamel=new T.MeshStandardMaterial({color:0xb7b2a1,roughness:.48,metalness:.08});
 const darkMetal=new T.MeshStandardMaterial({color:0x34312d,roughness:.65,metalness:.65});

 const soft=new T.SphereGeometry(1,16,10),baluster=new T.LatheGeometry([[0,0],[.09,0],[.09,.08],[.045,.14],[.065,.30],[.09,.42],[.045,.58],[.07,.75],[.07,.86],[0,.86]].map(([a,b])=>new T.Vector2(a,b)),12);
 const L=(q,g,m,x,y,z,a,b,c,rx=0,ry=0,rz=0)=>part(q,g,m,hx+x,y,hz+z,a,b,c,rx,ry,rz);
 // Stone plinth and framed exterior corners, clear of the doorway.
 for(const x of [-7.06,7.06]){local(house,mats.stone,x,.27,0,.16,.54,8.1);for(const z of [-3.88,3.88])local(house,mats.wood,x,3,z,.18,6,.22);}
 local(house,mats.stone,0,.27,-4.08,14.2,.54,.16);
 for(const x of [-4,4])local(house,mats.stone,x,.27,4.08,6,.54,.16);
 // Continue the exterior masonry into both gables; the loft retains its wood infill.
 const gablePeak=7.44+3.7*Math.tan(.37)-.10;
 const gableEave=gablePeak-7*Math.tan(.37);
 for(const side of [-1,1]){
  const gable=new T.BufferGeometry();
  const corners=[[-7,6],[7,6],[7,gableEave],[0,gablePeak],[-7,gableEave]];
  gable.setAttribute('position',new T.Float32BufferAttribute(corners.flatMap(([x,y])=>[x,y,0]),3));
  gable.setAttribute('uv',new T.Float32BufferAttribute(corners.flatMap(([x,y])=>
   [side*x/facadeTile+(side>0?64:0),y/facadeTile]),2));
  gable.setIndex(side>0?[0,1,2,0,2,3,0,3,4]:[0,2,1,0,3,2,0,4,3]);
  gable.computeVertexNormals();
  metricGeometries.add(gable);
  part(house,gable,facadeMaterial,hx,0,hz+side*4.111,1,1,1);
 }
 // Roof courses and gable infill; no new light sources.
 for(const side of [-1,1]){for(let i=0;i<12;i++){const x=side*(i+.5)*7/12;const top=7.44+(3.7-Math.abs(x))*Math.tan(.37)-.10;for(const z of [-4,4])local(house,mats.wood,x,(6+top)/2,z,7/12+.006,top-6,.16);}}
 for(const y of [1.65,4.65])for(const x of (y>3?[-4.9,0,4.9]:[-4.9,4.9])){const q=y>3?upper:house;for(const side of [-1,1]){local(q,mats.wood,x+side*.88,y,4.16,.22,1.45,.09);for(let j=0;j<7;j++)local(q,mats.wood,x+side*.88,y-.58+j*.19,4.22,.24,.055,.05);}local(q,mats.stone,x,y-.75,4.10,1.8,.11,.32);}
 // Turned stair spindles and tread nosings.
 for(let i=0;i<16;i++){const z=stairStart-(i+.5)*stepDepth,y=(i+1)*level/16;local(house,mats.wood,stairX,y+.019,z+stepDepth*.43,1.784,.034,.055);for(const d of [-1,1])L(house,baluster,mats.wood,stairX+d*.84,y,z,.65,1,.65);}
 // Kitchen: raised cabinet panels, handles, crockery and cookware.
 for(let i=0;i<3;i++){const x=-6.14+i*.69;}
 // V192: recognizable period cookware, scored bread and textured crockery.
 function kitchenSurface(kind){
  const cv=document.createElement('canvas');cv.width=cv.height=256;const ctx=cv.getContext('2d');let n=193;const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  ctx.fillStyle=kind==='wood'?'#806044':kind==='bread'?'#ad7438':kind==='iron'?'#77736c':'#b8a78a';ctx.fillRect(0,0,256,256);
  if(kind==='wood'){for(let i=0;i<380;i++){const y=r()*256;ctx.strokeStyle=i%3?'rgba(42,23,12,.23)':'rgba(220,173,110,.25)';ctx.lineWidth=.4+r()*2;ctx.beginPath();ctx.moveTo(-2,y);ctx.bezierCurveTo(70,y+8*r(),175,y-9*r(),258,y+4*r());ctx.stroke();}}
  else {for(let i=0;i<11000;i++){const x=r()*256,y=r()*256;ctx.fillStyle=i%3?'rgba(45,28,15,.14)':'rgba(255,230,180,.21)';const a=.5+r()*(kind==='bread'?3:1.6);ctx.fillRect(x,y,a,a);}}
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=anisotropy;return t;
 }
 const tableGrain=kitchenSurface('wood'),breadGrain=kitchenSurface('bread'),ironGrain=kitchenSurface('iron'),clayGrain=kitchenSurface('clay');
 const tableFinish=new T.MeshStandardMaterial({map:tableGrain,bumpMap:tableGrain,bumpScale:.0018,roughness:.89});
 const crockery=new T.MeshStandardMaterial({map:clayGrain,roughness:.71,metalness:0});
 const rimClay=new T.MeshStandardMaterial({color:0x655343,roughness:.78});
 const pewter=new T.MeshStandardMaterial({map:ironGrain,color:0xb8b3a5,metalness:.22,roughness:.65,bumpMap:ironGrain,bumpScale:.0005});
 const potIron=new T.MeshStandardMaterial({map:ironGrain,color:0x9b9891,metalness:.23,roughness:.78,bumpMap:ironGrain,bumpScale:.001});
 const crust=new T.MeshStandardMaterial({map:breadGrain,bumpMap:breadGrain,bumpScale:.003,roughness:1});
 const flour=new T.MeshStandardMaterial({color:0xc9a16d,roughness:1});
 const kitchenLathe=(p)=>new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(r,y)),32);
 const plateProfile=kitchenLathe([[0,.008],[.075,.008],[.112,.018],[.136,.032],[.139,.043],[.133,.049],[.119,.038],[.102,.024],[.072,.018],[0,.018]]);
 const mugProfile=kitchenLathe([[0,0],[.052,0],[.065,.009],[.065,.105],[.061,.12],[.054,.122],[.051,.114],[.052,.017],[0,.017]]);
 kitchenTable.traverse(o=>{if(o.isMesh)o.material=tableFinish;});
 const topY=.905;
 L(house,plateProfile,crockery,-5.89,topY+.004,-.12,1,1,1);
 L(house,new T.TorusGeometry(.129,.0025,6,32),rimClay,-5.89,topY+.045,-.12,1,1,1,Math.PI/2);
 L(house,mugProfile,pewter,-5.28,topY+.004,-.49,1,1,1);
 L(house,new T.TorusGeometry(.044,.007,8,24),pewter,-5.207,topY+.067,-.49,.77,1,1);
 // Chestnut cutting board and irregular, flattened loaf.
 L(house,new T.BoxGeometry(.30,.024,.20),tableFinish,-5.43,topY+.014,-.10,1,1,1);
 const loaf=new T.SphereGeometry(1,32,20),lpv=loaf.attributes.position;
 for(let j=0;j<lpv.count;j++){let x=lpv.getX(j),y=lpv.getY(j),z=lpv.getZ(j);const k=1+.025*Math.sin(x*13+z*9)*Math.cos(y*11);lpv.setXYZ(j,x*.125*k,Math.max(-.030,y*.059*k),z*.079*k);}
 loaf.computeVertexNormals();
 const breadY=topY+.059;L(house,loaf,crust,-5.43,breadY,-.10,1,1,1);
 for(const dx of [-.060,0,.060]){const pts=[];for(let j=0;j<=12;j++){const t=j/12,z=(t-.5)*.090,x=dx+z*.35;const y=.059*Math.sqrt(Math.max(0,1-(x/.125)**2-(z/.079)**2))+.002;pts.push(new T.Vector3(x,y,z));}L(house,new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,.0034,6,false),flour,-5.43,breadY,-.10,1,1,1);}
 // Rounded cast-iron stockpot with a distinct lid, knob, two open handles and raised rim.
 const px=-5.87,pz=-.51,py=topY+.004;
 const potBody=kitchenLathe([[0,0],[.098,0],[.126,.018],[.143,.047],[.147,.116],[.14,.167],[.153,.177],[.153,.187],[.141,.189],[.133,.171],[.132,.047],[.10,.015],[0,.015]]);
 const potLid=kitchenLathe([[0,.028],[.035,.030],[.080,.025],[.125,.012],[.153,.003],[.155,0],[.149,-.005],[0,-.005]]);
 L(house,potBody,potIron,px,py,pz,1,1,1);
 L(house,potLid,potIron,px,py+.194,pz,1,1,1);
 L(house,new T.TorusGeometry(.149,.004,6,32),pewter,px,py+.183,pz,1,1,1,Math.PI/2);
 L(house,new T.CylinderGeometry(.010,.014,.025,16),potIron,px,py+.235,pz,1,1,1);
 L(house,new T.SphereGeometry(.025,16,10),potIron,px,py+.251,pz,1,.48,1);
 const handleGeo=new T.TorusGeometry(.037,.008,8,24);
 for(const side of [-1,1]){L(house,handleGeo,potIron,px+side*.165,py+.145,pz,1,.83,1,Math.PI/2);for(const dz of [-.029,.029])L(house,new T.SphereGeometry(.012,10,8),pewter,px+side*.137,py+.145,pz+dz,1,1,1);}
 // DevLAN: merge static imported fixtures by shared material, preserving UVs, normals and transforms.
 function batchBathAsset(root){
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert(),bins=new Map(),sources=[];
  root.traverse(o=>{
   if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||!o.visible||o.morphTargetInfluences?.length||Array.isArray(o.material)||o.material.transparent||o.material.transmission>0)return;
   const g=o.geometry;if(!g.attributes.position||!g.attributes.normal)return;
   const key=o.material.uuid+'|'+Object.keys(g.attributes).sort().join(',')+'|'+o.castShadow+'|'+o.receiveShadow;
   if(!bins.has(key))bins.set(key,[]);bins.get(key).push(o);
  });
  let before=0,after=0;
  for(const list of bins.values()){
   if(list.length<2)continue;
   const copies=list.map(o=>{const g=o.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));return g;});
   let mergedGeo;try{mergedGeo=mergeGeometries(copies,false);}catch(e){console.warn('DevLAN bagno: batch skipped',e);}
   copies.forEach(g=>g.dispose());if(!mergedGeo)continue;
   mergedGeo.computeBoundingBox();mergedGeo.computeBoundingSphere();
   const m=new T.Mesh(mergedGeo,list[0].material);m.name='DevLAN-bagno-'+list[0].material.name;m.castShadow=list[0].castShadow;m.receiveShadow=list[0].receiveShadow;m.matrixAutoUpdate=false;m.updateMatrix();root.add(m);
   for(const o of list){o.removeFromParent();}before+=list.length;after++;
  }
  console.info('DevLAN bagno: mesh statiche raggruppate',before,'→',after,root.name);
 }
 // Bathroom: rounded enamel rim, claw feet and exposed pipework.
 // Revolved enamel profiles give the fixtures a continuous lip and a hollow interior.
 function bathProfile(profile,material,x,y,z,width,depth){
  const geometry=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),32);
  return mesh(house,geometry,material,hx+x,y,hz+z,width,1,depth);
 }
  const glaze=ceramic.clone();glaze.color.set(0xffffff);glaze.roughness=.49;
  loadCaretakerTexture(T,'assets/devlan-materials/smalto_anticato.png',map=>{
   if(map){glaze.map=map;glaze.needsUpdate=true;}
  },anisotropy);
 const patinatedIron=finish(new T.MeshStandardMaterial({color:0x938375,metalness:.48,roughness:.72}),'metallo_arrugginito',.65,{bump:.001});
 const fallbackTub=bathProfile([[.02,.16],[.58,.16],[.78,.27],[.95,.66],[1,.77],[1.035,.79],[1.03,.82],[.96,.83],[.92,.78],[.82,.51],[.55,.29],[.001,.28]],enamel,4.84,0,-3.10,.57,.91);
 fallbackTub.material=glaze;fallbackTub.rotation.y=Math.PI/2;
 const bathWater=new T.CircleGeometry(1,32);
 bathWater.rotateX(-Math.PI/2);
 mesh(house,bathWater,waterMat,hx+4.84,.56,hz-3.10,.47,1,.75).rotation.y=Math.PI/2;
 new GLTFLoader().load(new URL('assets/models/vasca-vittoriana.glb',import.meta.url).href,({scene:tub})=>{
  tub.position.set(hx+4.84,0,hz-3.10);
  tub.rotation.y=Math.PI/2;
  tub.traverse(piece=>{
   if(!piece.isMesh)return;
   if(/Smalto/i.test(piece.material.name)){
    projectSurfaceUV(piece.geometry,.45);piece.material=glaze;
   }else if(/Ottone/i.test(piece.material.name)){
    applyFixtureBrass(piece);
   }else if(/Ghisa/i.test(piece.material.name)){
    projectSurfaceUV(piece.geometry,.65);piece.material=patinatedIron;
   }
  });
  house.add(tub);
  batchBathAsset(tub);registerOcclusion(tub);
  fallbackTub.visible=false;
 },undefined,()=>console.warn('Vasca Blender indisponibile'));
 // Panelling and moulding stop at the edge of the rear and side walls.
 for(const h of [.20,.60,.99])local(house,wornTrim,4.84,h,-3.85,4.07,h===.60?.75:.08,h===.99?.12:.07);
 for(const h of [.20,.60,.99])local(house,wornTrim,6.85,h,-1.85,h===.99?.12:.07,h===.60?.75:.08,4.05);
 for(let i=0;i<12;i++){
  local(house,wornTrim,2.95+i*.33,.60,-3.80,.025,.70,.025);
  local(house,wornTrim,6.80,.60,-3.74+i*.33,.025,.70,.025);
 }
 for(const s of [-1,1]){
  local(house,brass,4.84+s*.36,1.85,-3.59,.045,.97,.06);
  local(house,brass,4.84,1.85+s*.47,-3.59,.76,.045,.06);
 }
 const wax=new T.MeshStandardMaterial({color:0xe9ce99,roughness:.8});
 const bathClock={value:0},bathFlameMat=makeFlameMaterial(T,bathClock,.08),bathCoreMat=makeFlameMaterial(T,bathClock,.045,true),bathCandles=[];
 const smokeCanvas=document.createElement('canvas');smokeCanvas.width=smokeCanvas.height=64;const smokeCtx=smokeCanvas.getContext('2d');const smokeGradient=smokeCtx.createRadialGradient(32,32,1,32,32,30);smokeGradient.addColorStop(0,'rgba(180,180,180,.55)');smokeGradient.addColorStop(.45,'rgba(160,160,160,.23)');smokeGradient.addColorStop(1,'rgba(140,140,140,0)');smokeCtx.fillStyle=smokeGradient;smokeCtx.fillRect(0,0,64,64);const bathSmokeMap=new T.CanvasTexture(smokeCanvas);
 function bathFlameGeo(radius,height){return new T.LatheGeometry([[0,0],[radius,.012],[radius*.8,height*.45],[radius*.3,height*.82],[0,height]].map(p=>new T.Vector2(...p)),12);}
 for(const x of [4.11,5.57]){
  L(house,soft,brass,x,1.67,-3.76,.10,.14,.05);
  local(house,brass,x,1.65,-3.65,.045,.045,.24);
  L(house,cyl,brass,x,1.69,-3.55,.085,.035,.085);
  L(house,cyl,wax,x,1.79,-3.55,.034,.18,.034);
  const g=new T.Group();g.position.set(hx+x,1.88,hz-3.55);house.add(g);
 const f=new T.Mesh(bathFlameGeo(.016,.08),bathFlameMat),core=new T.Mesh(bathFlameGeo(.009,.045),bathCoreMat);g.add(f,core);
 const smoke=Array.from({length:5},()=>{const p=new T.Sprite(new T.SpriteMaterial({map:bathSmokeMap,transparent:true,opacity:0,depthWrite:false}));g.add(p);return p;});g.visible=false;bathCandles.push({g,f,core,smoke});
 }
 // Antique wrought iron chandelier: five real wax candles, only one lit.
 const bathChandelier=new T.Group();bathChandelier.name='Lampadario antico bagno';bathChandelier.position.set(hx+4.82,2.80,hz-.65);house.add(bathChandelier);
 const antiqueBronze=new T.MeshStandardMaterial({color:0x493729,metalness:.65,roughness:.76});
 const darkWick=new T.MeshStandardMaterial({color:0x211710,roughness:1});
 const oldWax=new T.MeshStandardMaterial({color:0xe6d6b1,roughness:.88});
 let pendantDrop=0;
 finish(antiqueBronze,'metallo_arrugginito',.4,{bump:.001});antiqueBronze.color.set(0xb49b77);
 const chandelierPart=(geo,mat,x,y,z)=>mesh(bathChandelier,geo,mat,x,y-pendantDrop,z);
 chandelierPart(new T.CylinderGeometry(.13,.16,.045,24),antiqueBronze,0,0,0);
 for(let i=0;i<11;i++){const link=chandelierPart(new T.TorusGeometry(.026,.006,6,12),antiqueBronze,0,-.045-i*.035,0);link.rotation.y=i%2?Math.PI/2:0;}
 pendantDrop=.21;
 chandelierPart(new T.LatheGeometry([[0,-.22],[.055,-.22],[.095,-.17],[.065,-.10],[.035,.04],[.075,.09],[0,.09]].map(p=>new T.Vector2(...p)),16),antiqueBronze,0,-.30,0);
 let litCandleTop=0;
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5,c=Math.cos(a),d=Math.sin(a),x=c*.36,z=d*.36;
 const curve=new T.CatmullRomCurve3([new T.Vector3(c*.05,-.42,d*.05),new T.Vector3(c*.17,-.50,d*.17),new T.Vector3(c*.31,-.48,d*.31),new T.Vector3(x,-.31,z)]);
 chandelierPart(new T.TubeGeometry(curve,16,.014,8,false),antiqueBronze,0,0,0);
 chandelierPart(new T.CylinderGeometry(.069,.035,.025,20),antiqueBronze,x,-.30,z);
 const h=[.13,.18,.15,.20,.16][i],base=-.285,top=base+h;
 chandelierPart(new T.LatheGeometry([[0,0],[.029,0],[.030,h*.65],[.027,h-.008],[.022,h],[.012,h-.005],[0,h-.006]].map(p=>new T.Vector2(...p)),16),oldWax,x,base,z);
 for(let j=0;j<3;j++){const b=a+j*2.1,dx=Math.cos(b)*.026,dz=Math.sin(b)*.026;const len=.025+.012*((i+j)%3);const drip=chandelierPart(new T.SphereGeometry(1,8,6),oldWax,x+dx,top-len*.55,z+dz);drip.scale.set(.006,len,.006);}
 chandelierPart(new T.CylinderGeometry(.0025,.003,.014,6),darkWick,x,top+.004,z);
 if(i===0)litCandleTop=top;
 }
 batchBathAsset(bathChandelier);
 const chandelierFlame=new T.Group();chandelierFlame.position.set(.36,litCandleTop+.01-pendantDrop,0);bathChandelier.add(chandelierFlame);
 const chandelierOuter=new T.Mesh(bathFlameGeo(.016,.075),bathFlameMat),chandelierCore=new T.Mesh(bathFlameGeo(.008,.04),bathCoreMat);chandelierFlame.add(chandelierOuter,chandelierCore);
 const bathLight=new T.PointLight(0xffad59,0,4.5,2);
 bathLight.position.set(hx+4.82+.36,2.80+litCandleTop+.04-pendantDrop,hz-.65);house.add(bathLight);
 const bathFill=new T.PointLight(0xffbd78,0,5,2);bathFill.position.set(hx+4.8,1.75,hz-2.9);house.add(bathFill);
 mesh(house,new T.BoxGeometry(1.42,.015,2.35),rugMat,hx+4.84,.115,hz-.75);
 colliders.push({x:hx+6.30,z:hz+.35,w:.44,d:.308,floor:0});
 new GLTFLoader().load(new URL('assets/models/sanitari-vittoriani.glb',import.meta.url).href,({scene:fittings})=>{
  // GLB vertices are baked in house-local coordinates. Move each fixture about its own pivot.
  const groups={};
  function fixtureGroup(id,oldX,oldZ,newX,newZ,angle){
   const root=new T.Group();root.name=id;root.position.set(newX,0,newZ);root.rotation.y=angle;
   fittings.add(root);groups[id]={root,oldX,oldZ};
  }
  fixtureGroup('Lavabo',4.45,0,6.50,-1.60,-Math.PI/2);
  fixtureGroup('WC',6.30,-.59,6.30,.35,-Math.PI/2);
  // The tub tap stays against the rear wall, centered on the transverse tub.
  fixtureGroup('RubinetteriaVasca',4.50,-2.80,4.84,-3.10,0);
  const names={
   Lavabo:['Collodicigno','Colonnamodanata','Lavaboincavato','Manopolaacroce','Manopolaacroce001','Manopolaacroce002','Manopolaacroce003','Piletta','Valvola','Valvola001'],
   WC:['Cassettaecoperchio','Levadiscarico','Scaricocassetta','Sedileinnoce','WCporcellana'],
   RubinetteriaVasca:['Collodicigno001','Mandatavasca','Manopolaacroce004','Manopolaacroce005','Manopolaacroce006','Manopolaacroce007','Valvola002','Valvola003']
  };
  for(const node of [...fittings.children]){
   if(!node.isMesh)continue;
   applyFixtureBrass(node);
   if(/Porcellana/i.test(node.material.name)){projectSurfaceUV(node.geometry,.32);node.material=/Lavabo|Colonna/i.test(node.name)?sinkGlaze:glaze;}
   const key=node.name.replace(/[^a-zA-Z0-9]/g,'');
   const id=Object.keys(names).find(id=>names[id].includes(key));
   if(id){const {root,oldX,oldZ}=groups[id];root.add(node);node.position.x-=oldX;node.position.z-=oldZ;}
   else if(/^(Cornicesagomata|Volutadellacimasa|Braccioricurvodelcandeliere|Piattellotornito)/.test(key))node.position.x+=.34;
  }
  fittings.position.set(hx,0,hz);
  house.add(fittings);batchBathAsset(fittings);registerOcclusion(fittings);
 });
 
 // Bedrooms: rounded pillows, bedposts, wardrobe moulding and hardware.
 for(const x of [-5.25,5.25]){for(const dx of [-.34,.34]){lp(upper,mats.wood,x+dx,level+1.15,-3.095,.65,2.12,.055,"armadio");}}
 new GLTFLoader().load(new URL('assets/models/camera-custode.glb',import.meta.url).href,({scene:kit})=>{
  const bed=kit.getObjectByName('LettoCustode'),door=kit.getObjectByName('AntaArmadio');
  if(!bed||!door)return;
  const rightBed=bed.clone(true);
  rightBed.traverse(part=>{
   if(part.isMesh&&part.material.name==="Lana verde muschio"){
    part.material=part.material.clone();
    part.material.color.setRGB(.19,.084,.067);
   }
  });
  // Share the villa's existing maps across beds and cupboard fronts in both rooms.
  const surfaces=new Set(),mappedGeometry=new Set();
  for(const root of [bed,rightBed,door])root.traverse(part=>{
   if(!part.isMesh)return;
   const mat=part.material,name=mat.name;
   const wood=name.startsWith('Noce'),wool=name==='Lana verde muschio';
   const linen=name==='Lino antico'||name==='Orlo in lino';
   if(!wood&&!wool&&!linen)return;
   const geo=part.geometry;
   if(!mappedGeometry.has(geo)){
    mappedGeometry.add(geo);
    const pos=geo.attributes.position,n=geo.attributes.normal;
    // Keep spherical pillow UVs; project metric UVs on cloth and cabinet panels.
    if(!part.name.startsWith('Guanciale')){
     const uv=new T.Float32BufferAttribute(new Float32Array(pos.count*2),2);
     const tile=wood?1.12:.64;
     for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      if(wool||name==='Orlo in lino'){
       uv.setXY(i,x/tile,(z+.5*(.77-y))/tile);
      }else{
       const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
       uv.setXY(i,(nx>ny&&nx>nz?z:x)/tile,(ny>nx&&ny>nz?z:y)/tile);
      }
     }
     geo.setAttribute('uv',uv);geo.deleteAttribute('tangent');
    }
   }
   if(surfaces.has(mat))return;
   surfaces.add(mat);
   const textureName=wood?'legno_porta_verticale':wool?'tessuto_polveroso':'lino_trama_v8';
   const read=(suffix,data)=>new Promise(resolve=>loadCaretakerTexture(T,
    'assets/devlan-materials/'+textureName+suffix+'.webp',resolve,anisotropy,{data}));
   Promise.all([read('',false),read('-normal',true),read('-rough',true)]).then(([color,normal,rough])=>{
    if(!color)return;
    const rightWool=wool&&root===rightBed;
    mat.color.setHex(wood?(name.startsWith('Noce cerato')?0xcfaa82:0xb89675):
     wool?(rightWool?0x996965:0x859472):name==='Orlo in lino'?0xb8a98c:0xe7dabe);
    mat.map=color;mat.normalMap=normal;mat.roughnessMap=rough;
    mat.normalScale.setScalar(wood?.50:.31);
    mat.roughness=rough?1:mat.roughness;mat.needsUpdate=true;
   });
  });
  bed.position.set(hx-5.25,level,hz-.65);
  rightBed.position.set(hx+5.25,level,hz-.65);
  upper.add(bed,rightBed);batchBathAsset(bed);batchBathAsset(rightBed);registerOcclusion(bed);registerOcclusion(rightBed);
  for(const a of moving){
   if(a.g.parent!==upper||a.label!=='armadio')continue;
   const face=door.clone(true);face.position.set(0,0,0);
   a.g.clear();a.g.add(face);batchBathAsset(face);a.openRotation=-Math.PI*.46;
  }
 });
 // Interior finish: shallow wall-mounted details and folded curtains, away from doors.
 for(const x of [-4.9,4.9])for(const y of [0,level]){const q=y?upper:house;const fabricMat=curtainMat;for(const d of [-1,1]){
  const fabric=new T.PlaneGeometry(.49,1.46,36,12),points=fabric.attributes.position;
  for(let i=0;i<points.count;i++){
   const u=points.getX(i)/.49+.5,v=.5-points.getY(i)/1.46;
   const wave=u*Math.PI*8+.4*Math.sin(v*2.7+d);
   points.setXYZ(i,points.getX(i)*(.95-.46*Math.exp(-((v-.52)**2)/.022)+.25*v)+d*.095*Math.sin(Math.PI*v),
    points.getY(i)+.035*v*v*Math.cos(wave)+.038*v*v*(u-.5),(.060+.022*v)*Math.sin(wave)-.025*Math.sin(Math.PI*v));
  }
  fabric.computeVertexNormals();mesh(q,fabric,fabricMat,hx+x+d*.70,y+1.71,hz+3.73);
 }local(q,bedIron,x,y+2.45,3.76,1.85,.035,.035);}
 // V103: drawer front and handle are attached to the sliding drawer, not the fixed cabinet.
 // Enclosed Victorian carriage with side doorway, step and interior bench.
 const cx=34,cz=25.7;
 const carriage=new T.Group();carriage.name="DevLAN-carriage";carriage.scale.z=-1;carriage.position.z=2*cz;outside.add(carriage);
 const trim=mats.iron;
 const coachFabric=finish(new T.MeshStandardMaterial({color:0xffffff,roughness:.96}),'velluto_damasco_v9',1.0,{bump:.0015,relief:false});
 B(carriage,mats.carriage,cx,.98,cz,3.2,.28,1.8);
 B(carriage,mats.carriage,cx,1.45,cz-.84,3.2,.66,.14);
 B(carriage,mats.carriage,cx-1.53,1.83,cz,.14,1.72,1.8);
 B(carriage,mats.carriage,cx+1.53,1.83,cz,.14,1.72,1.8);
 B(carriage,mats.carriage,cx-1.18,1.45,cz+.84,.82,.66,.14);
 B(carriage,mats.carriage,cx+1.18,1.45,cz+.84,.82,.66,.14);
 B(carriage,mats.carriage,cx,2.78,cz,3.35,.20,1.98);
 for(const d of [-1,1]){B(carriage,mats.wood,cx+d*1.49,2.05,cz-.84,.12,1.65,.16);B(carriage,mats.wood,cx+d*1.49,2.05,cz+.84,.12,1.65,.16);B(carriage,mats.wood,cx+d*.78,2.05,cz+.84,.10,1.65,.16);}
 B(carriage,mats.glass,cx,2.13,cz-.84,2.9,.80,.035);
 for(const d of [-1,1])B(carriage,mats.glass,cx+d*1.15,2.13,cz+.84,.62,.80,.035);
 B(carriage,seatMat,cx,1.20,cz-.43,2.6,.14,.65);B(carriage,seatMat,cx,1.38,cz-.72,2.6,.24,.22);
 B(carriage,coachFabric,cx,1.48,cz-.755,2.85,.54,.035);
 for(let i=0;i<7;i++)mesh(carriage,new T.BoxGeometry(.32,.20,.07),coachFabric,cx-1.1+i*.36,1.38,cz-.58);
 B(carriage,mats.iron,cx,.42,cz+1.17,1.35,.12,.43);
 B(carriage,mats.wood,cx,.73,cz+1.04,1.35,.12,.35);
 for(const d of [-1,1]){B(carriage,trim,cx+d*.55,.60,cz+1.07,.05,.48,.06);}
 for(const dx of [-1,1])for(const dz of [-1.03,1.03]){part(carriage,wheel,trim,cx+dx*1.15,.66,cz+dz,.66,.66,.66);part(carriage,cyl,trim,cx+dx*1.15,.66,cz+dz,.12,.23,.12,Math.PI/2);for(let i=0;i<10;i++)part(carriage,box,mats.wood,cx+dx*1.15,.66,cz+dz,.055,1.22,.055,0,0,i*Math.PI/5);}
 // A real hinged carriage door, with glass and handle.
 const coachDoor=new T.Group();coachDoor.position.set(cx-.75,1.13,cz-.92);coachDoor.scale.z=-1;outside.add(coachDoor);
 function doorPart(mat,x,y,z,w,h,d){return tileSizes.has(mat)?mesh(coachDoor,metricBox(w,h,d,tileSizes.get(mat),x,y,z),mat,x,y,z):mesh(coachDoor,box,mat,x,y,z,w,h,d);}
 doorPart(mats.carriage,.75,.35,0,1.48,.70,.11);doorPart(mats.glass,.75,1.07,0,1.26,.66,.035);
 for(const x of [.06,1.44])doorPart(mats.wood,x,.94,0,.12,1.52,.12);doorPart(mats.wood,.75,1.43,0,1.5,.12,.12);doorPart(trim,1.24,.65,.085,.16,.06,.10);
 // Collision, boarding steps and interaction continue to use the original hinge and footprint.
 new GLTFLoader().load(new URL('assets/models/carrozza-custode.glb',import.meta.url).href,({scene:coach})=>{
  const shell=coach.getObjectByName('Cassa'),leaf=coach.getObjectByName('Sportello');
  if(!shell||!leaf)return;
  coach.traverse(piece=>{
   if(!piece.isMesh)return;
   for(const material of Array.isArray(piece.material)?piece.material:[piece.material]){
    if(material.map)material.map.anisotropy=anisotropy;
   }
  });
  shell.position.set(cx,0,cz);outside.add(shell);
  carriage.visible=false;
  coachDoor.clear();coachDoor.scale.z=1;leaf.position.set(0,0,0);coachDoor.add(leaf);
 },undefined,()=>console.warn('Carrozza Blender non caricata'));
 // Interactive 3D props (not billboards).
 function item(id,x,y,z,build){const g=new T.Group();g.position.set(x,y,z);root.add(g);build(g);items[id]={g,x,y,z};}
 function p(g,geo,mat,x,y,z,sx,sy,sz,rx=0,rz=0){const m=mesh(g,geo,mat,x,y,z,sx,sy,sz);m.rotation.set(rx,0,rz);return m;}
 // Lantern is a fully three-dimensional candle lantern with open cage and clear glass.
 const lanternGlass=new T.MeshPhysicalMaterial({color:0xb8c1be,transparent:true,opacity:.14,roughness:.16,metalness:0,depthWrite:false,side:T.DoubleSide,emissive:0xffae55,emissiveIntensity:0});
 const candleWax=new T.MeshStandardMaterial({color:0xe4cfa1,roughness:.83});
 const flameClock={value:0};const flameMat=makeFlameMaterial(T,flameClock,.118);
 const flameCore=makeFlameMaterial(T,flameClock,.060,true);
 const flames=[];
 const lathe=(pts)=>new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),24);
 const lanternBase=lathe([[0,0],[.15,0],[.18,.025],[.18,.06],[.15,.09],[.12,.12],[0,.12]]);
 const lanternCap=lathe([[0,0],[.145,0],[.16,.025],[.12,.06],[.075,.10],[.07,.14],[0,.14]]);
 function buildLantern(g){p(g,lanternBase,mats.iron,0,-.25,0,1,1,1);p(g,lanternCap,mats.iron,0,.19,0,1,1,1);
 p(g,new T.CylinderGeometry(.115,.12,.34,24,1,true),lanternGlass,0,.025,0,1,1,1);
 for(let i=0;i<6;i++){const a=i*Math.PI/3;p(g,cyl,mats.iron,Math.cos(a)*.133,.025,Math.sin(a)*.133,.009,.40,.009);}
 for(const d of [-1,1]){p(g,box,mats.iron,0,.025,d*.128,.012,.39,.012,0,.58);p(g,box,mats.iron,0,.025,d*.128,.012,.39,.012,0,-.58);}
 p(g,new T.TorusGeometry(.105,.012,8,24,Math.PI),mats.iron,0,.33,0,1,1,1);
 p(g,cyl,candleWax,0,-.045,0,.044,.18,.044);p(g,cyl,mats.iron,0,.052,0,.005,.024,.005);
 const flame=p(g,new T.SphereGeometry(1,12,10).scale(.022,.059,.022).translate(0,.059,0),flameMat,0,.041,0,1,1,1);const core=p(g,new T.SphereGeometry(1,10,8).scale(.010,.030,.010).translate(0,.030,0),flameCore,0,.054,0,1,1,1);flame.visible=core.visible=false;flames.push({g,flame,core});}
 item('lanterna',cx,1.29,cz-.05,buildLantern);
 const carriedLantern=new T.Group();rig.add(carriedLantern);buildLantern(carriedLantern);carriedLantern.scale.setScalar(.68);carriedLantern.position.set(.37,1.08,-.78);carriedLantern.visible=false;
 item('tenaglie',hx-5.25,level+1.175,hz-3.46,g=>{const fallback=new T.Group();g.add(fallback);for(const d of [-1,1]){p(fallback,box,mats.iron,0,.03,d*.055,.35,.035,.045,0,0);}boltCutters(T).then(model=>{model.scale.multiplyScalar(.48);model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model);model.position.y-=b.min.y;g.add(model);fallback.visible=false;}).catch(console.warn);});
 item('straccio',hx+5.64,level+.86,hz-.15,g=>{g.name='spugna';p(g,box,mats.sponge,0,0,0,.22,.07,.15,0,.13);});
 item('innaffiatoio',hx+4.84,.49,hz-3.10,g=>{
  const shell=agedFixture('latta-zincata',.5);shell.side=T.DoubleSide;
  mesh(g,lathe([[0,0],[.112,0],[.128,.016],[.147,.17],[.125,.23],[.086,.246],[.083,.235]]),shell,0,0,0);
  for(const [radius,y] of [[.123,.013],[.143,.165],[.086,.245]]){
   mesh(g,new T.TorusGeometry(radius,.004,6,32),shell,0,y,0).rotation.x=Math.PI/2;
  }
  const handle=new T.CatmullRomCurve3([[-.09,.206,0],[-.095,.318,0],[.01,.36,0],[.115,.31,0],[.12,.195,0]].map(v=>new T.Vector3(...v)));
  mesh(g,new T.TubeGeometry(handle,20,.009,8,false),shell,0,0,0);
  const start=new T.Vector3(.096,.048,0),tip=new T.Vector3(.30,.249,0);
  const axis=tip.clone().sub(start).normalize(),mid=start.clone().lerp(tip,.5);
  const spout=mesh(g,new T.CylinderGeometry(.016,.039,start.distanceTo(tip),16),shell,mid.x,mid.y,0);
  spout.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis);
  const rose=mesh(g,new T.CylinderGeometry(.044,.014,.036,20),shell,tip.x,tip.y,0);
  rose.quaternion.copy(spout.quaternion);
  const holes=new T.InstancedMesh(new T.CircleGeometry(.0025,6),mats.iron,13);
  const stamp=new T.Object3D();stamp.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis);
  for(let i=0;i<13;i++){
   const angle=i*Math.PI/6,r=i?.030:0;
   stamp.position.set(r*Math.cos(angle),r*Math.sin(angle),.0186).applyQuaternion(stamp.quaternion).add(tip);
   stamp.updateMatrix();holes.setMatrixAt(i,stamp.matrix);
  }
  g.add(holes);batchBathAsset(g);
 });
 // V5: independent entrance, rug and trapdoor.
 finish(darkMetal,'metallo_arrugginito',.8,{bump:.006,strength:.012}); // brass and enamel retain their own physical materials
 const leafWidth=entranceWidth/2-.004;
 const front=lp(house,entranceMat,-entranceWidth/2+leafWidth/2,entranceHeight/2,4.02,leafWidth,entranceHeight,.12,'porta di ingresso');
 front.g.clear();
 const rightLeaf=new T.Group();rightLeaf.position.copy(front.g.position);rightLeaf.position.x+=entranceWidth;
 house.add(rightLeaf);movingTargets.push(rightLeaf);
 function syncEntrance(){rightLeaf.rotation.y=Math.PI-front.g.rotation.y;}
 syncEntrance();
 for(const z of [3.86,4.16]){
  for(const x of [-1.025,1.025])local(house,mats.wood,x,1.185,z,.105,2.15,.075);
  local(house,mats.wood,0,entranceHeight+.064,z,2.16,.124,.075);
 }
 // V190: rails terminate between the vertical stiles; no shared visible faces.
 const entranceRail=metricBox(leafWidth-.22,.16,.045,.75).clone();
 const railUvs=entranceRail.attributes.uv,railNormals=entranceRail.attributes.normal;
 for(let i=0;i<railUvs.count;i++){
  if(Math.abs(railNormals.getX(i))<.5)railUvs.setXY(i,-railUvs.getY(i),railUvs.getX(i));
 }
 for(const leaf of [front.g,rightLeaf]){
  mesh(leaf,metricBox(leafWidth,entranceHeight,.12,.95),entranceMat,leafWidth/2,0,0);
  for(const zz of [-.074,.074]){
   for(const xx of [.055,leafWidth-.055])mesh(leaf,metricBox(.11,2.18,.038,.75),entranceMat,xx,0,zz);
   for(const yy of [-1,0,1])mesh(leaf,entranceRail,entranceMat,leafWidth/2,yy,zz);
   for(const yy of [-.51,.51])mesh(leaf,metricBox(leafWidth-.27,.78,.024,.75),entranceMat,leafWidth/2,yy,zz);
   mesh(leaf,new T.SphereGeometry(.044,12,8),brass,leafWidth-.13,-.08,Math.sign(zz)*.118);
  }
  batchBathAsset(leaf);
 }

 // Dressed stone, shuttered upper windows and ivy on the external face.
 for(const side of [-1,1]){
  local(house,mats.stone,side*4,.25,4.13,5.92,.50,.16);
  for(let i=0;i<12;i++)local(house,mats.stone,side*6.82,.25+i*.50,4.12,i%2?.40:.58,.485,.18);
  local(house,mats.stone,side*1.10,entranceHeight/2,4.16,.22,entranceHeight,.24);
 }
 const arch=new T.Shape();arch.absarc(0,0,1.21,0,Math.PI,false);arch.absarc(0,0,.98,Math.PI,0,true);arch.closePath();
 mesh(house,new T.ExtrudeGeometry(arch,{depth:.16,bevelEnabled:false}),mats.stone,hx,entranceHeight,hz+4.13);
 const fan=new T.Shape();fan.absarc(0,0,.98,0,Math.PI,false);fan.closePath();
 mesh(house,new T.ShapeGeometry(fan),entranceMat,hx,entranceHeight,hz+4.13);
 for(const y of [1.65,4.65])for(const x of (y>3?[-4.9,0,4.9]:[-4.9,4.9])){
  for(const d of [-1,1]){
   local(house,mats.stone,x+d*.83,y,4.14,.13,1.58,.13);
   local(house,mats.stone,x,y+d*.77,4.16,1.8,.14,.18);
   if(y>3&&x)for(let k=0;k<3;k++)local(house,entranceMat,x+d*(.98+k*.115),y,4.21,.11,1.5,.075);
  }
  for(let k=-2;k<=2;k++)local(house,bedIron,x+k*.24,y,4.17,.022,1.20,.025);
 }
 const ivy=new T.MeshStandardMaterial({map:createCaretakerIvyTexture(T,anisotropy),color:0xffffff,vertexColors:true,roughness:.76,side:T.DoubleSide});
 const blade=new T.Shape();blade.moveTo(0,0);blade.lineTo(-.08,.055);blade.lineTo(-.10,.14);blade.lineTo(-.04,.12);blade.lineTo(0,.19);blade.lineTo(.05,.12);blade.lineTo(.10,.14);blade.lineTo(.08,.055);blade.closePath();
 const ivyLeaf=new T.BufferGeometry();
 const outline=blade.getPoints();
 const leafPositions=[0,.088,.035],leafColors=[.84,.85,.77],leafUvs=[.5,.088/.19],leafIndices=[];
 for(let i=0;i<outline.length-1;i++){
  const p=outline[i];
  leafPositions.push(p.x,p.y,-.014*Math.abs(p.x)/.10);
  const tone=.74+.20*Math.sin(i*2.4);
  leafColors.push(tone,tone,tone*.93);
  leafUvs.push(.5+p.x/.20,p.y/.19);
  leafIndices.push(0,i+1,(i+1)%(outline.length-1)+1);
 }
 ivyLeaf.setAttribute('position',new T.Float32BufferAttribute(leafPositions,3));
 ivyLeaf.setAttribute('uv',new T.Float32BufferAttribute(leafUvs,2));
 ivyLeaf.setAttribute('color',new T.Float32BufferAttribute(leafColors,3));
 ivyLeaf.setIndex(leafIndices);
 ivyLeaf.computeVertexNormals();
 for(let stem=0;stem<9;stem++){
  let lastX=-6.5+stem*.48,lastY=.12,lastZ=hz+4.18;
  for(let j=1;j<=18+stem%4*3;j++){
   const y=.12+j*.14,x=-6.5+stem*.48+Math.sin(j*.24+stem)*.27;
   if(Math.abs(x+4.9)<.86&&Math.abs(y-1.65)<.81)break;
   const z=hz+4.17+.115*(.5+.5*Math.sin(j*.46+stem));
   const dx=x-lastX,dy=y-lastY,dz=z-lastZ;
   const branchLength=Math.hypot(dx,dy,dz);
   const branchRotation=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(
     new T.Vector3(0,1,0),new T.Vector3(dx,dy,dz).divideScalar(branchLength)));
   part(house,cyl,mats.wood,hx+(lastX+x)/2,(lastY+y)/2,(lastZ+z)/2,.012,branchLength+.01,.012,
     branchRotation.x,branchRotation.y,branchRotation.z);
   for(const side of [-1,1]){
    const wave=Math.sin(stem*2.31+j*1.79+side),scale=.69+.26*(wave+1);
    part(house,ivyLeaf,ivy,hx+x+side*.041,y,z+.03+.035*(wave+1),scale,scale,scale,
      .26+wave*.38,side*(.35+wave*.36),side*(.57+.32*Math.sin(j)));
   }
   const sx=(x+7)/14*ivyCanvas.width,sy=(1-(y+.05)/6)*ivyCanvas.height;
   const radius=7+5*Math.sin(j*.54+stem)**2;
   const shadow=ivyShadow.createRadialGradient(sx,sy,0,sx,sy,radius);
   shadow.addColorStop(0,'#ffffff8c');shadow.addColorStop(1,'#ffffff00');
   ivyShadow.fillStyle=shadow;
   ivyShadow.fillRect(sx-radius,sy-radius,radius*2,radius*2);
   lastX=x;lastY=y;lastZ=z;
  }
 }
 ivyContact.needsUpdate=true;
 const rugWidth=2.06,rugLength=3.54,rugBack=hz-1.25-rugLength/2;
 const rug=mesh(house,new T.BoxGeometry(rugWidth,.004,rugLength),rugMat,hx-.2,.093,hz-1.25);
 rug.name='DevLAN-tappeto';
 const rugRollEnd=new T.MeshStandardMaterial({color:0x594032,roughness:1});
 const rugRoll=mesh(house,new T.CylinderGeometry(.13,.13,rugWidth,18),[rugMat,rugRollEnd,rugRollEnd],hx-.2,.19,rugBack);
 rugRoll.name='DevLAN-tappeto-arrotolato';
 rugRoll.rotation.z=Math.PI/2;
 let rugProgress=0;
 function setRugProgress(progress){
  rugProgress=progress;

  const roll=T.MathUtils.clamp(progress/.75,0,1);
  const move=T.MathUtils.smoothstep(progress,.75,1);
  const remaining=1-roll;
  rug.visible=remaining>.015;
  rug.scale.z=Math.max(.015,remaining);
  rug.position.z=rugBack+rugLength*(roll+remaining/2);
  const radius=T.MathUtils.lerp(.025,.13,roll);
  rugRoll.visible=progress>.015;
  rugRoll.scale.set(radius/.13,1,radius/.13);
  rugRoll.position.set(hx-.2,.091+radius,rugBack+rugLength*roll+.24*move);
  rugRoll.rotation.x=roll*Math.PI*4;
 }

 const hatchWood=finish(new T.MeshStandardMaterial({color:0xbba790,roughness:.88}),'legno_porta_verticale',1.45,{bump:.007,strength:.012,variation:.08});
 const cellarWall=finish(new T.MeshStandardMaterial({color:0xb8b4a8,roughness:.96}),'pietra_muschio',1.15,{relief:false,bump:0,variation:.10});
 const cellarFloor=mats.cellarPaving||finish(new T.MeshStandardMaterial({color:0xb0a99a,roughness:.96}),'pietra_muschio',1.8,{bump:.012,strength:.019,variation:.10});tileSizes.set(cellarFloor,1.5);
 const barrelWood=finish(new T.MeshStandardMaterial({color:0xffffff,roughness:.93}),'legno_porta_verticale',.85,{bump:.006,strength:.011,variation:.08});
 const grateMat=mats.gateIron||mats.iron;tileSizes.set(grateMat,.70);
 // Long-side hinge: the open lid stays inside the ground-floor volume.
 const hatch=new T.Group();hatch.rotation.order='YXZ';hatch.rotation.y=Math.PI/2;
 hatch.position.set(hx-1.191,.03,hz-1.225);house.add(hatch);
 mesh(hatch,metricBox(3.415,.12,1.982,1.2),hatchWood,0,0,.991);
 const hatchRing=mesh(hatch,new T.TorusGeometry(.09,.014,8,24),brass,0,.073,1.79);
 hatchRing.rotation.x=-Math.PI/2;

 setRugProgress(0);
 let rugOpen=false,hatchOpen=false,below=false;
 const hatchOpenAngle=-1.48;
 function hatchClear(){return hatchOpen&&hatch.rotation.x<=-1.42;}
 const ramp={left:hx-1.2,right:hx+.8,foot:hz-3,lip:hz+.5};
 const withinRamp=(x,z)=>x>=ramp.left&&x<=ramp.right&&z>=ramp.foot&&z<=ramp.lip;
 const nearRamp=x=>x>=ramp.left+playerRadius&&x<=ramp.right-playerRadius;
 const cellar=new T.Group();cellar.name='DevLAN-cellar';cellar.visible=false;root.add(cellar);const fy=-3.6;
 // A continuous L-shaped underground route to the observation chamber behind the portrait.
 // The tunnel goes around the crypt, never through its occupied volume.
 const zones=[[ramp.left,ramp.right,ramp.foot,ramp.lip],[ramp.left,ramp.right,-38,ramp.foot],[.1,38.8,-38,-35.6],[.1,2.5,-35.6,-34.11],[40.8,45,-8,-3],[34.5,38.8,-17,-12],[40.8,45,2,7]];
 const inZone=(x,z)=>zones.some(([a,b,c,d])=>x>=a-1e-5&&x<=b+1e-5&&z>=c-1e-5&&z<=d+1e-5);
 const eyeY=-1.15+(.5-108/600)*.9875, viewingFloor=eyeY-1.65;
 const observationFloor=(x,z)=>z<=-35.6?fy+(viewingFloor-fy)*T.MathUtils.clamp((10-x)/7,0,1):(z<-34.11&&z>=-35.6&&x>=.1&&x<=2.5?viewingFloor:fy);
 function slabs(mat,a,b,c,d,y,h){const nx=Math.ceil((b-a)/7),nz=Math.ceil((d-c)/7),dx=(b-a)/nx,dz=(d-c)/nz;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)B(cellar,mat,a+(i+.5)*dx,y,c+(j+.5)*dz,dx,h,dz);}
 const cellarRoofY=-.52;
 function room(a,b,c,d){
  if(c===ramp.foot){
   // Bring the stone a little into the opening so it covers the terrain cut.
   const linerInset=.015;
   for(const x of [a-.09+linerInset,b+.09-linerInset])B(cellar,cellarWall,x,(-.032+fy-.24)/2,(c+d)/2,.18,-.032-fy+.24,d-c);
   // Close the shaft down to the tunnel ceiling at the foot and down to
   // the foundation at the lip. The passage underneath the lintel stays open.
   const wallTop=-.032, tunnelCeiling=cellarRoofY-.09;
   for(const [z,bottom] of [[c-.09+linerInset,tunnelCeiling],[d+.09-linerInset,fy-.24]]){
    B(cellar,cellarWall,(a+b)/2,(wallTop+bottom)/2,z,b-a-2*linerInset,wallTop-bottom,.18);
   }
   return;
  }
  // Raise the last stretch by a physical stairway and keep its ceiling below grade.
  if(c===-38&&a<3){const sections=[[.1,3],[3,10],[10,b]];for(const [lo,hi] of sections){if(hi<=lo)continue;if(lo===3){for(let i=0;i<12;i++){const dx=(hi-lo)/12,x=lo+(i+.5)*dx,y=observationFloor(x,(c+d)/2);B(cellar,cellarFloor,x,y-.12,(c+d)/2,dx,.24,d-c);}}else slabs(cellarFloor,lo,hi,c,d,observationFloor((lo+hi)/2,(c+d)/2)-.12,.24);}}
  else slabs(cellarFloor,a,b,c,d,observationFloor((a+b)/2,(c+d)/2)-.12,.24);
  const roofY=cellarRoofY;
  const shaftLintel=c===-38&&d===ramp.foot;
  slabs(cellarWall,a,b,c,shaftLintel?d-.165:d,roofY,.18);
  for(const [x,z,w,l] of [[a,(c+d)/2,.18,d-c],[b,(c+d)/2,.18,d-c],[(a+b)/2,c,b-a,.18],[(a+b)/2,d,b-a,.18]]){
   const along=w>l,n=Math.ceil((along?w:l)/.4);
   for(let i=0;i<n;i++){const xx=x+(along?((i+.5)/n-.5)*w:0),zz=z+(!along?((i+.5)/n-.5)*l:0);if(inZone(xx+(along?0:.22),zz+(along?.22:0))&&inZone(xx-(along?0:.22),zz-(along?.22:0)))continue;
    if(c===-35.6&&along&&Math.abs(z-d)<.01)continue; // existing crypt wall is the terminal wall, with eye apertures only.
    const bottom=observationFloor(xx,zz)-.15,top=roofY-.09;B(cellar,cellarWall,xx,(top+bottom)/2,zz,along?w/n:.18,top-bottom,along?.18:l/n);
   }
  }
 }
 zones.forEach(z=>room(...z));
 const cellarStepRise=3.70/16,cellarStepDepth=(ramp.lip-ramp.foot)/16;
 // Exposed treads and risers form one surface with no overlapping box faces.
 const stepVertices=[],stepUvs=[],stepIndices=[];
 function cellarTreadHeight(z){
  const step=Math.min(15,Math.max(0,Math.floor((ramp.lip-z)/cellarStepDepth)));
  return .10-(step+1)*cellarStepRise;
 }
 function stepFace(z1,y1,z2,y2){
  const first=stepVertices.length/3;
  for(const [x,y,z] of [[ramp.left,y1,z1],[ramp.right,y1,z1],[ramp.left,y2,z2],[ramp.right,y2,z2]]){
   stepVertices.push(x,y,z);stepUvs.push((x-ramp.left)/.90,((z-ramp.lip)+(y-.10))/.90);
  }
  stepIndices.push(first,first+1,first+2,first+1,first+3,first+2);
 }
 for(let i=0;i<16;i++){
  const frontZ=ramp.lip-i*cellarStepDepth, backZ=frontZ-cellarStepDepth;
  const top=cellarTreadHeight((frontZ+backZ)/2);
  stepFace(frontZ,top,backZ,top);
  // Each riser faces downhill.
  if(i<15)stepFace(backZ,top,backZ,top-cellarStepRise);
 }
 const stairSurface=new T.BufferGeometry();
 stairSurface.setAttribute('position',new T.Float32BufferAttribute(stepVertices,3));
 stairSurface.setAttribute('uv',new T.Float32BufferAttribute(stepUvs,2));
 stairSurface.setIndex(stepIndices);stairSurface.computeVertexNormals();
 cellar.add(new T.Mesh(stairSurface,cellarFloor));
 // Grates span the cell frontage, with a hinged 1.25 m opening and masonry jambs.
 function cellGate(x,z){const width=5,opening=1.25,half=opening/2,bar=.045;
  const solid=(zz,len)=>{cellarSolids.push({x,z:zz,w:.065,d:len/2});};
  for(const side of [-1,1]){const lo=side<0?-width/2:half,hi=side<0?-half:width/2;for(let i=0;i<=Math.ceil((hi-lo)/.16);i++){const zz=z+lo+(hi-lo)*i/Math.ceil((hi-lo)/.16);B(cellar,grateMat,x,fy+1.35,zz,bar,2.7,bar);}for(const y of [.12,1.25,2.55])B(cellar,grateMat,x,fy+y,z+(lo+hi)/2,.065,.065,hi-lo);solid(z+(lo+hi)/2,hi-lo);}
  const g=new T.Group();g.position.set(x,fy+1.35,z+half);g.rotation.y=Math.PI/2;cellar.add(g);
  for(let i=0;i<=8;i++)mesh(g,metricBox(.045,2.68,.045,.7),grateMat,i*opening/8,-.01,0);
  for(const y of [-1.27,0,1.25])mesh(g,metricBox(opening,.06,.06,.7),grateMat,half,y,0);
  const a={g,x,y:fy+1.35,z:z+half,w:opening,h:2.7,d:.07,label:'grata della cella',open:false,baseRotation:Math.PI/2,openRotation:x>39.8?0:Math.PI,cellar:true};moving.push(a);movingTargets.push(g);
 }
 cellGate(41.2,-5.5);cellGate(38.4,-14.5);
 for(const [x,z] of [[43,-4.15],[36.5,-15.8]]){B(cellar,hatchWood,x,fy+.35,z,1.5,.65,.65);cellarSolids.push({x,z,w:.75,d:.325});}
 // Curved timber staves and iron hoops, with vertical wood UVs and shared DevLAN material.
 const hoopSmall=new T.TorusGeometry(.332,.025,5,20),hoopLarge=new T.TorusGeometry(.368,.025,5,20);
 const barrelGeo=new T.LatheGeometry([[0,0],[.29,0],[.32,.04],[.37,.32],[.37,.60],[.32,.88],[.29,.92],[0,.92]].map(([x,y])=>new T.Vector2(x,y)),24);
 const barrelUv=barrelGeo.attributes.uv;for(let i=0;i<barrelUv.count;i++)barrelUv.setX(i,barrelUv.getX(i)*2.5);
 for(let i=0;i<5;i++){const x=43.9,z=2.55+i*.92;part(cellar,barrelGeo,barrelWood,x,fy,z,1,1,1);for(const y of [.10,.43,.80])part(cellar,y===.43?hoopLarge:hoopSmall,grateMat,x,fy+y,z,1,1,1,Math.PI/2);cellarSolids.push({x,z,w:.38,d:.38});}
 const cellarAnchors=[[39.8,16],[39.8,12],[39.8,0],[39.8,-12],[39.8,-24],[39.8,-36.8],[30,-36.8],[18,-36.8],[6,-36.8],[1.3,-35]].map(([x,z])=>new T.Vector3(x,(z===16?-1.49:observationFloor(x,z))+2.05,z));const cellarLights=Array.from({length:2},()=>{const l=new T.PointLight(0xffc48a,0,8,2);scene.add(l);return l;});let lastCellarLight=-Infinity;const lanternWorld=new T.Vector3();function updateCellarLights(time){if(time-lastCellarLight<90)return;lastCellarLight=time;const nearest=cellarAnchors.map(p=>({p,d:p.distanceTo(rig.position)})).sort((a,b)=>a.d-b.d);cellarLights.forEach((l,i)=>{const a=nearest[i];l.position.copy(a.p);l.intensity=(below||hatchOpen)?13*(1-T.MathUtils.smoothstep(a.d,6,9)):0;});}
 const wellPos=new T.Vector3(40,0,9),wellRadius=2.24;
 const wellModel=new T.Group();
 wellModel.name='DevLAN-pozzo-gotico';
 wellModel.position.copy(wellPos);
 outside.add(wellModel);
 const wellWater=new T.MeshStandardMaterial({color:0x435f60,roughness:.23,metalness:.08});
 const wellRope=finish(new T.MeshStandardMaterial({color:0x92816a,roughness:.95}),'tessuto_polveroso',.5,{relief:false});
 let wellBucket,wellMixer,wellAction,wellPlaying=false,fillNoticeUntil=0,fillSplash=0;
 const dropMat=new T.MeshBasicMaterial({color:0x9ac4d2,transparent:true,opacity:.8});const splash=new T.InstancedMesh(new T.SphereGeometry(.025,5,4),dropMat,12),splashDummy=new T.Object3D();splash.instanceMatrix.setUsage(T.DynamicDrawUsage);splash.frustumCulled=false;scene.add(splash);splash.visible=false;
 new GLTFLoader().load('assets/models/pozzo-custode.glb?v=198.10',gltf=>{
  gltf.scene.traverse(object=>{
   if(!object.isMesh)return;
   if(/^Secchio.*Doghe.*cerchiature/i.test(object.name)||(!wellBucket&&/secchio|bucket/i.test(object.name)))wellBucket=object;
   const name=object.material.name;
   if(/acqua/i.test(name))object.material=wellWater;
   else if(/canapa/i.test(name))object.material=wellRope;
   else if(/secchio/i.test(name))object.material=mats.wood;
   else if(/ferro/i.test(name))object.material=mats.iron;
   else object.material=mats.stone;
  });
  wellModel.add(gltf.scene);
  const clip=gltf.animations[0];
  if(!clip)return;
  wellMixer=new T.AnimationMixer(gltf.scene);
  wellAction=wellMixer.clipAction(clip).setLoop(T.LoopOnce,1);
  wellAction.clampWhenFinished=true;
  wellMixer.addEventListener('finished',()=>{wellPlaying=false;if(state.innaffiatoio&&state.waterAmount<100){state.water=true;state.waterAmount=100;fillNoticeUntil=performance.now()+3500;fillSplash=.8;dirty();}});
 },undefined,error=>console.warn('Pozzo non caricato',error));
 function playWell(){
  if(!wellAction||wellPlaying||!state.innaffiatoio||state.waterAmount>=100)return;
  wellPlaying=true;
  wellAction.reset().play();
 }
 function panelBlocked(a,x,z){
  if(a===front&&leafBlocked(a,2*hx-x,z))return true;
  return leafBlocked(a,x,z);
 }
 function leafBlocked(a,x,z){const angle=a.g.rotation.y,dx=x-a.g.position.x,dz=z-a.g.position.z,lx=Math.cos(angle)*dx-Math.sin(angle)*dz,lz=Math.sin(angle)*dx+Math.cos(angle)*dz;const gapX=lx-T.MathUtils.clamp(lx,a.slide?-a.w/2:0,a.slide?a.w/2:a.w),gapZ=Math.max(0,Math.abs(lz)-a.d/2);return gapX*gapX+gapZ*gapZ<playerRadius*playerRadius&&rig.position.y<a.y+a.h/2&&rig.position.y+1.6>a.y-a.h/2;}
 function undergroundBlocked(x,z){if(nearRamp(x)&&z>=ramp.lip-playerRadius&&z<=ramp.lip+playerRadius)return false;const r=playerRadius;return ![[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.707,r*.707],[-r*.707,r*.707],[r*.707,-r*.707],[-r*.707,-r*.707]].every(([a,b])=>inZone(x+a,z+b))||cellarSolids.some(c=>Math.abs(x-c.x)<c.w+r&&Math.abs(z-c.z)<c.d+r)||moving.some(a=>a.cellar&&panelBlocked(a,x,z));}
 
 // DevLAN conservative room occlusion: an entire static object's AABB must lie
 // behind the same opaque wall segment. Never hide partial door/window views.
 function registerOcclusion(object){
  object.updateWorldMatrix(true,true);
  const bounds=new T.Box3().setFromObject(object);
  if(bounds.isEmpty())return;
  const min=bounds.min,max=bounds.max,corners=[];
  for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z])corners.push([x,y,z]);
  occlusionStatic.push({object,corners,bounds});
 }
 const occluders=[];
 function wallOccluder(axis,plane,u0,u1,v0,v1){
  const u=(axis+1)%3,v=(axis+2)%3;occluders.push({axis,plane,u,v,u0:u0+.08,u1:u1-.08,v0:v0+.08,v1:v1-.08});
 }
 // X planes: u=Y, v=Z. Ground partitions and upstairs bedroom walls.
 wallOccluder(0,hx-2.65,0,3,hz-4,hz+.59);
 wallOccluder(0,hx-2.65,0,3,hz+2.30,hz+4);
 wallOccluder(0,hx-2.65,2.32,3,hz+.59,hz+2.30);
 wallOccluder(0,hx+2.65,0,3,hz-4,hz+2.70);
 for(const x of [hx-2.65,hx+2.65])wallOccluder(0,x,3,6,hz-2.05,hz+3.85);
 // Exterior side walls and back wall have no openings in their main spans.
 for(const x of [hx-7,hx+7])wallOccluder(0,x,0,6,hz-3.85,hz+3.85);
 // Z plane: u=X, v=Y. Rear wall and solid front piers between openings.
 wallOccluder(2,hz-4,hx-6.85,hx+6.85,0,6);
 for(const [lo,hi] of [[-6.85,-5.75],[-4.05,-1.15],[1.15,4.05],[5.75,6.85]])wallOccluder(2,hz+4,hx+lo,hx+hi,0,6);
 // Y plane: u=Z, v=X. The upper floor has a real stair opening.
 for(const [lo,hi] of [[-7,.38],[2.58,7]])wallOccluder(1,level-.09,hz-3.95,hz+3.95,hx+lo,hx+hi);
 wallOccluder(1,level-.09,hz-4,hz-1.85,hx+.38,hx+2.58);
 wallOccluder(1,level-.09,hz+2.65,hz+4,hx+.38,hx+2.58);
 const occlusionEye=new T.Vector3(),occlusionLast=new T.Vector3(Infinity,Infinity,Infinity);
 let occlusionAt=-Infinity,occlusionHidden=0;
 function updateRoomOcclusion(time){
  const view=getViewCamera();if(!view)return;view.getWorldPosition(occlusionEye);
  if(time-occlusionAt<100&&occlusionEye.distanceToSquared(occlusionLast)<.0225)return;
  occlusionAt=time;occlusionLast.copy(occlusionEye);
  const eye=[occlusionEye.x,occlusionEye.y,occlusionEye.z];
  const near=eye[0]>hx-12&&eye[0]<hx+12&&eye[2]>hz-10&&eye[2]<hz+10;
  occlusionHidden=0;
  for(const e of occlusionStatic){
   let hidden=false;
   if(near)for(const w of occluders){
    const from=eye[w.axis]-w.plane;if(Math.abs(from)<.18)continue;
    const edge=from>0?e.bounds.max.getComponent(w.axis):e.bounds.min.getComponent(w.axis);
    if((edge-w.plane)*Math.sign(from)>-.18)continue;
    let covered=true;
    for(const c of e.corners){const t=from/(eye[w.axis]-c[w.axis]);if(t<=0||t>=1){covered=false;break;}const u=eye[w.u]+(c[w.u]-eye[w.u])*t,v=eye[w.v]+(c[w.v]-eye[w.v])*t;if(u<w.u0||u>w.u1||v<w.v0||v>w.v1){covered=false;break;}}
    if(covered){hidden=true;break;}
   }
   e.object.visible=!hidden;if(hidden)occlusionHidden++;
  }
 }

 // DevLAN static batching: retain normals and UVs, index vertices, bound each exterior/cellar sector separately.
 const merged=new Map();const v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3();
 for(const [key,b] of batches){if(!metricGeometries.has(b.geo))continue;const k=b.parent.uuid+b.mat.uuid+b.cell;let out=merged.get(k);if(!out){out={parent:b.parent,mat:b.mat,cell:b.cell,pos:[],norm:[],uv:[],index:[]};merged.set(k,out);}const g=b.geo;for(const matrix of b.matrices){const base=out.pos.length/3;nm.getNormalMatrix(matrix);for(let i=0;i<g.attributes.position.count;i++){v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(matrix);n.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(nm).normalize();out.pos.push(v.x,v.y,v.z);out.norm.push(n.x,n.y,n.z);out.uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i));}for(let i=0;i<g.index.count;i++)out.index.push(base+g.index.getX(i));}batches.delete(key);}
 for(const b of merged.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.index);g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,b.mat);m.receiveShadow=b.mat===facadeMaterial&&mode==='pc';m.matrixAutoUpdate=false;m.updateMatrix();m.name='DevLAN '+(b.parent===upper?'upper':b.parent===house?'house':'static')+' '+(b.cell||'shell')+' '+(b.mat.name||b.mat.id);b.parent.add(m);if(b.parent===house||b.parent===upper||b.parent===outside)registerOcclusion(m);}
 for(const b of batches.values()){const m=new T.InstancedMesh(b.geo,b.mat,b.matrices.length);b.matrices.forEach((v,i)=>m.setMatrixAt(i,v));m.instanceMatrix.needsUpdate=true;if(b.mat===ivy&&mode==='pc'){m.castShadow=true;m.receiveShadow=true;}m.computeBoundingBox();m.computeBoundingSphere();m.matrixAutoUpdate=false;m.updateMatrix();m.name='DevLAN '+(b.parent===upper?'upper':b.parent===house?'house':'static')+' '+(b.cell||'shell')+' '+(b.mat.name||b.mat.id);b.parent.add(m);if(b.parent===house||b.parent===upper||b.parent===outside)registerOcclusion(m);if(b.geo.userData.lowGeometry){m.name='DevLAN caretaker tree batch';treeLods.push({m,high:b.geo,low:b.geo.userData.lowGeometry,center:m.boundingSphere.center.clone()});}}
 merged.clear();batches.clear();
 // DevLan portable light: reuse a single shadow-free point light across PC, mobile and VR.
 const lanternLightProfile={intensity:mode==='vr'?55:30,range:mode==='vr'?13:11,flicker:1.0};
 const light=new T.PointLight(0xffbd73,0,lanternLightProfile.range,2);light.castShadow=false;light.userData.lightBudgetPriority=true;scene.add(light);
 const drawer=new T.Group();drawer.position.set(hx-5.45,.68,hz-2.68);house.add(drawer);
 function dp(mat,x,y,z,w,h,d){return mesh(drawer,metricBox(w,h,d,1.2),mat,x,y,z);}
 dp(mats.wood,0,0,0,.62,.045,.36);dp(mats.wood,0,.10,.19,.68,.22,.07);for(const d of [-1,1])dp(mats.wood,d*.29,.09,0,.04,.18,.36);dp(mats.wood,0,.09,-.17,.60,.18,.04);dp(mats.iron,0,.11,.25,.19,.045,.065);
 const matchTop=finish(new T.MeshStandardMaterial({color:0xffffff,roughness:.91}),'fiammiferi_etichetta',1,{bump:0,relief:false});
 const matchStrike=finish(new T.MeshStandardMaterial({color:0xffffff,roughness:.96}),'fiammiferi_zigrino',1,{bump:.001,relief:false});
 const matchPaper=new T.MeshStandardMaterial({color:0x9b7750,roughness:1});
 item('fiammiferi',hx-5.45,.75,hz-2.68,g=>g.add(matchbox(T)));
 drawer.add(items.fiammiferi.g);items.fiammiferi.g.position.set(0,.052,.045);
 // Reuse the game's existing hinges, slides, ray targets and pickup drawers.
 new GLTFLoader().load(new URL('assets/models/cucina-vittoriana.glb',import.meta.url).href,({scene:kit})=>{
  const table=kit.getObjectByName('TavoloCastagno');
  const door=kit.getObjectByName('AntaBugnata');
  const drawerFace=kit.getObjectByName('FronteCassetto');
  if(!table||!door||!drawerFace)return;
  // The Blender top runs along X; its turned legs run along Y.
  table.position.set(0,0,0);
  const oldOak=new T.MeshStandardMaterial({color:0xc2a68a,roughness:.82});
  for(const [suffix,slot,dataMap] of [['','map',false],['-normal','normalMap',true],['-rough','roughnessMap',true]]){
   loadCaretakerTexture(T,'assets/devlan-materials/legno_vecchio'+suffix+'.webp',texture=>{
    if(texture){oldOak[slot]=texture;oldOak.normalScale.set(.5,.5);oldOak.needsUpdate=true;}
   },anisotropy,{data:dataMap});
  }
  table.traverse(piece=>{
   if(!piece.isMesh)return;
   const g=piece.geometry,pos=g.attributes.position,n=g.attributes.normal;
   const uv=new T.Float32BufferAttribute(new Float32Array(pos.count*2),2);
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const top=y>.832,leg=y<.68||(!top&&Math.abs(x)>.42&&Math.abs(z)>.28);
    const crossRail=!leg&&!top&&Math.abs(x)>.42&&Math.abs(z)<.30;
    const u=leg?(Math.abs(n.getX(i))>Math.abs(n.getZ(i))?z:x):
     crossRail?(Math.abs(n.getY(i))>.65?x:y):(Math.abs(n.getY(i))>.65?z:y);
    uv.setXY(i,u/.77+(top?Math.floor((z+.43)/.17)*.23:0),(leg?y:crossRail?z:x)/1.20);
   }
   g.setAttribute('uv',uv);g.deleteAttribute('tangent');piece.material=oldOak;
  });
  kitchenTable.clear();kitchenTable.add(table);batchBathAsset(kitchenTable);registerOcclusion(kitchenTable);
  for(const front of [door,drawerFace])front.traverse(piece=>{
   if(!piece.isMesh||/ottone/i.test(piece.material.name))return;
   const geo=piece.geometry,n=geo.attributes.normal,p=geo.attributes.position;
   const uv=new T.Float32BufferAttribute(new Float32Array(p.count*2),2);
   for(let i=0;i<p.count;i++)uv.setXY(i,(Math.abs(n.getY(i))>.6?p.getZ(i):p.getY(i))/.48,
    (Math.abs(n.getX(i))>.6?p.getZ(i):p.getX(i))/.9);
   geo.setAttribute('uv',uv);geo.deleteAttribute('tangent');
   if(front===door){projectSurfaceUV(geo,.78);piece.material=cabinetPaint;}else piece.material=oldOak;
  });
  function applyFront(parent,prototype,x,y,z,w,h,depth=1){
   const face=prototype.clone(true);
   face.position.set(x,y,z);face.scale.set(w/.62,h/(prototype===door?.82:.26),depth);
   parent.add(face);batchBathAsset(face);
  }
  for(const a of moving){
   if(['anta cucina','anta inferiore','pensile'].includes(a.label)){
    a.g.clear();applyFront(a.g,door,0,0,0,a.w,a.h);
    a.openRotation=-Math.PI*.46;
   }else if(a.slide&&a.label==='cassetto del mobile'&&a.g.parent===house&&Math.abs(a.x-(hx-5.3))<.01){
    // Retain the drawer box and replace just its front and pull.
    for(const child of [...a.g.children])if(child.position.z>a.d/2)a.g.remove(child);
    applyFront(a.g,drawerFace,-(a.w-.035)/2,0,a.d/2+.02,a.w-.035,a.h-.022);
   }
  }
  for(const child of [...drawer.children])if(child.position.z>=.19)drawer.remove(child);
  applyFront(drawer,drawerFace,-.34,.10,.19,.68,.22);
 },undefined,()=>console.warn('Falegnameria cucina indisponibile'));
 const lensCabinet=moving.find(a=>a.slide&&a.g.parent===upper&&Math.abs(a.x-(hx+5.80))<.02&&Math.abs(a.z-(hz+1.8))<.02);if(!lensCabinet)throw new Error('Mobile lente non trovato');const lensDrawer=lensCabinet.g;
 const brassLens=new T.MeshStandardMaterial({color:0x9b713a,metalness:.7,roughness:.43});
 function lensPart(g,geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;}
 item('lente',hx+5.80,level+1.09,hz+1.8,g=>{lensPart(g,new T.TorusGeometry(.065,.009,8,24),brassLens,0,0,0);lensPart(g,new T.CircleGeometry(.058,24),new T.MeshStandardMaterial({color:0xb8dbe0,transparent:true,opacity:.35,side:T.DoubleSide}),0,0,0);lensPart(g,new T.BoxGeometry(.022,.11,.022),brassLens,0,-.12,0);});
 lensDrawer.add(items.lente.g);items.lente.g.position.set(0,-lensCabinet.h/2+.065,.035);items.lente.g.rotation.x=-Math.PI/2;
 const questDrawers=[{g:drawer,slide:true,w:.68,d:.46,h:.23,y:.78}];
 function sign(label,x,y,z,ry=0){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle='#392b20';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#ac9469';ctx.lineWidth=7;ctx.strokeRect(7,7,498,114);ctx.fillStyle='#f0dfb6';ctx.font='bold 54px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,64);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const p=mesh(house,new T.PlaneGeometry(1.05,.26),new T.MeshBasicMaterial({map:tex}),x,y,z);p.rotation.y=ry;}
 // No directional signs in the residential interior.
 const porchLight=new T.PointLight(0xd0d8ec,0,9,2);porchLight.position.set(hx,2.8,hz+5);scene.add(porchLight);
 const kitchenLight=new T.PointLight(0xffb66c,0,5.5,2);kitchenLight.position.set(hx-5.3+.36,2.80+litCandleTop+.04-pendantDrop,hz-.3);scene.add(kitchenLight);
 const landingLight=new T.PointLight(0xffc997,0,7,2);landingLight.position.set(hx+stairX,4.65,hz-2.15);scene.add(landingLight);
 const entryLight=new T.PointLight(0xb7c9dc,0,8,2);entryLight.position.set(hx,2.1,hz+3);scene.add(entryLight);
 const kitchenChandelier=bathChandelier.clone(true);kitchenChandelier.name='Lampadario antico cucina';kitchenChandelier.position.set(hx-5.3,2.80,hz-.3);house.add(kitchenChandelier);
 const kitchenFlame=kitchenChandelier.children[kitchenChandelier.children.length-1];
 // V194: isolated kitchen hearth, against rear wall, clear of cabinet and doorway.
 const hearth=new T.Group();hearth.name='Camino antico cucina';hearth.position.set(hx-3.48,.095,hz-3.43);
 const stone=(x,y,z,w,h,d)=>mesh(hearth,metricBox(w,h,d,.65),mats.stone,x,y,z);
 const soot=new T.MeshStandardMaterial({color:0x211815,roughness:1});
 stone(0,.07,.08,1.30,.14,.95);
 stone(-.47,.66,0,.24,1.08,.72);stone(.47,.66,0,.24,1.08,.72);
 mesh(hearth,new T.BoxGeometry(.70,1.08,.10),soot,0,.66,-.31);
 stone(0,1.23,0,1.18,.18,.72);stone(0,1.36,.025,1.30,.12,.83);
 const firebrick=finish(new T.MeshStandardMaterial({color:0x695447,roughness:.96}),'muro_scrostato',.65,{bump:.005});
 mesh(hearth,metricBox(.70,1.06,.04,.65),firebrick,0,.68,-.24);
 stone(0,1.49,-.07,1.03,.15,.62);stone(0,1.62,-.09,.89,.12,.56);
 stone(0,2.14,-.11,.76,.93,.50);stone(0,2.64,-.11,.85,.08,.56);
 for(const side of [-1,1])for(let n=0;n<3;n++)mesh(hearth,new T.BoxGeometry(.245,.025,.015),soot,side*.47,.35+n*.27,.367);
 batchBathAsset(hearth);
 // V196: DevLAN hearth, batched coals and soft procedural flame cards.
 const coalMat=new T.MeshStandardMaterial({color:0x493027,roughness:1,emissive:0x6e1403,emissiveIntensity:.42});
 const coal=new T.InstancedMesh(new T.IcosahedronGeometry(.035,1),coalMat,42);
 const coalDummy=new T.Object3D();let hearthSeed=196;const rnd=()=>{hearthSeed=(Math.imul(hearthSeed,1664525)+1013904223)>>>0;return hearthSeed/4294967296;};
 for(let i=0;i<42;i++){coalDummy.position.set((rnd()-.5)*.57,.155+rnd()*.035,(rnd()-.5)*.40+.04);coalDummy.rotation.set(rnd()*3,rnd()*3,rnd()*3);coalDummy.scale.set(.55+rnd()*.9,.35+rnd()*.45,.55+rnd()*.9);coalDummy.updateMatrix();coal.setMatrixAt(i,coalDummy.matrix);coal.setColorAt(i,new T.Color().setRGB(.28+rnd()*.45,.18+rnd()*.20,.13+rnd()*.12));}hearth.add(coal);
 const charMat=mats.wood.clone();charMat.color.set(0x554039);charMat.roughness=1;
 const endMat=new T.MeshStandardMaterial({color:0x35231b,roughness:1});
 const logGeo=new T.CylinderGeometry(.065,.083,.46,14,2);
 for(let n=0;n<4;n++){const log=mesh(hearth,logGeo,[charMat,endMat,endMat],(n%2-.5)*.20,.225+Math.floor(n/2)*.10,.04+(n%2)*.09);log.rotation.z=1.48;log.rotation.y=n%2?.65:-.55;}
 const hearthFire=new T.Group();hearth.add(hearthFire);
 const hearthClock={value:0};
 const fireMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock:hearthClock},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float clock;varying vec2 vUv;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){float y=vUv.y;float x=vUv.x-.5;float t=clock*1.7;float n=noise(vec2(x*7.,y*5.-t));float m=noise(vec2(x*14.+2.,y*11.-t*1.8));float bend=(n-.5)*.25*y;float width=.43*pow(max(0.,1.-y),.8);float edge=width-abs(x-bend)+(m-.5)*.15*y;float a=smoothstep(-.045,.075,edge)*smoothstep(0.,.07,y)*(1.-smoothstep(.72,1.,y));float heat=clamp(1.-y*.85-abs(x-bend)*.9+(n-.5)*.25,0.,1.);vec3 col=mix(vec3(.65,.035,.002),vec3(1.,.32,.025),smoothstep(.12,.55,heat));col=mix(col,vec3(1.,.87,.43),smoothstep(.56,.96,heat));gl_FragColor=vec4(col,a*.79);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const fireGeo=new T.PlaneGeometry(.42,.58);for(let n=0;n<3;n++){const f=new T.Mesh(fireGeo,fireMat);f.position.set(0,.46,.045);f.rotation.y=n*Math.PI/3;hearthFire.add(f);}
 const sparkGeo=new T.BufferGeometry(),sparkPos=new Float32Array(24*3);sparkGeo.setAttribute('position',new T.BufferAttribute(sparkPos,3));const sparks=new T.Points(sparkGeo,new T.PointsMaterial({color:0xff9a32,size:.009,transparent:true,opacity:.65,depthWrite:false}));sparks.frustumCulled=false;hearthFire.add(sparks);
 const hearthLight=new T.PointLight(0xff7730,0,2.2,2);hearthLight.position.set(0,.55,.44);hearth.add(hearthLight);
 house.add(hearth);registerOcclusion(hearth);
 colliders.push({x:hx-3.48,z:hz-3.35,w:.65,d:.475,floor:0});
 function updateHearth(time){const p=rig.position;const active=p.y<1.6&&p.x>hx-7&&p.x<hx-2.65&&Math.abs(p.z-hz)<4;hearthFire.visible=active;hearthLight.intensity=active?1.5+.13*Math.sin(time*.013)+.08*Math.sin(time*.021):0;if(!active)return;hearthClock.value=time/1000;coalMat.emissiveIntensity=.42+.10*Math.sin(time*.004);for(let i=0;i<24;i++){const t=(time*.00055+i*.173)%1;sparkPos[i*3]=Math.sin(i*12.7+t*4)*(.12+t*.09);sparkPos[i*3+1]=.22+t*.65;sparkPos[i*3+2]=.04+Math.cos(i*8.3+t*3)*.10;}sparkGeo.attributes.position.needsUpdate=true;}

 function inside(x,z){return Math.abs(x-hx)<6.88&&Math.abs(z-hz)<3.88;}
 function stair(x,z){return Math.abs(x-hx-stairX)<.76&&z<=hz+2.65&&z>=hz-1.85;}
 function blocked(x,z,previousZ){if(below)return undergroundBlocked(x,z);if(hatchOpen&&rig.position.y<level-.5&&withinRamp(x,z)&&(!hatchClear()||!nearRamp(x)||previousZ<ramp.lip||rig.position.y>.5))return true;if(wellModel.children.length&&rig.position.y<1.6&&Math.hypot(x-wellPos.x,z-wellPos.z)<wellRadius+playerRadius)return true;/* V126: the low matchbox drawer is interactive, not a player obstacle. The fixed cabinet footprint remains solid. */if(moving.some(a=>!a.cellar&&!a.slide&&panelBlocked(a,x,z)))return true;if(Math.abs(x-29)<.45&&z>=-32.5&&z<=30.5)return true;if(Math.abs(z+32)<.45&&Math.abs(x)<29)return true;if(Math.abs(z-30)<.45&&Math.abs(x)<29&&!(state.gate&&Math.abs(x)<2.12))return true;if(stair(x,z)&&rig.position.y<.35&&rig.position.x<hx+stairX-.76&&z>hz-.725&&z<hz+2.4)return true;if(stair(x,z)&&!state.lit&&z<hz+2.0)return true;
 if(rig.position.y>.38&&rig.position.y<2.8&&Math.abs(z-hz-.4)<2.25&&Math.abs(x-hx-stairX)>.76&&Math.abs(x-hx-stairX)<1.22)return true;
 if(rig.position.y>2.65&&Math.abs(z-hz-2.70)<.18&&Math.abs(x-hx-stairX)<1.12)return true;
 if(rig.position.y>2.65&&Math.abs(z-hz-.4)<2.25&&Math.abs(x-hx-stairX)>.88&&Math.abs(x-hx-stairX)<1.24)return true;
 if(Math.abs(x-cx)<1.82&&Math.abs(z-cz)<1.18){if(!state.coachOpen||Math.abs(x-cx)>.58||z>cz-.04)return true;}if(panelBlocked({g:coachDoor,w:1.48,h:1.52,d:.12,y:1.95},x,z))return true;
 for(const t of trees)if(Math.hypot(x-t.x,z-t.z)<t.r+playerRadius)return true;for(const c of colliders)if(Math.abs(rig.position.y-c.floor)<1.55&&Math.abs(x-c.x)<c.w+playerRadius&&Math.abs(z-c.z)<c.d+playerRadius)return true;return false;}
 function floor(x,z,base){
  const onRamp=withinRamp(x,z),rampY=cellarTreadHeight(z);
  if(below){
   if(z>ramp.lip&&nearRamp(x)){below=false;return .10;}
   return onRamp?rampY:observationFloor(x,z);
  }
  if(hatchClear()&&onRamp&&nearRamp(x)&&rig.position.y<.5){below=true;return rampY;}if(!inside(x,z)){if(state.coachOpen&&Math.abs(x-cx)<.72&&Math.abs(z-cz)<1.12)return 1.10;if(state.coachOpen&&Math.abs(x-cx)<.72&&z<cz-1.12&&z>cz-1.42)return .48;return base;}if(stair(x,z)){const ramp=(hz+2.65-z)/4.5*level;if(rig.position.y<.35&&ramp>2.25)return .10;return Math.max(.10,Math.min(state.lit?level:.35,ramp));}return rig.position.y>2.6?level:.10;}
 const glowMats=new Map();let glowObject=null;
 function glow(object){if(object===glowObject)return;for(const [mesh,entry] of glowMats){for(const mat of entry.clones)mat.dispose();mesh.material=entry.original;}glowMats.clear();glowObject=object;if(object)object.traverse(m=>{if(!m.isMesh||!m.material)return;const original=m.material,clones=[];const highlight=mat=>{if(!mat?.emissive)return mat;const copy=mat.clone();copy.color.lerp(new T.Color(0xe4c58a),.035);clones.push(copy);return copy;};const next=Array.isArray(original)?original.map(highlight):highlight(original);if(clones.length){glowMats.set(m,{original,clones});m.material=next;}});}
 function rawTarget(controller){const {x,y,z}=rig.position;const aim=(objects,range)=>aimed(objects,range,controller);const near=(a,b,c,r=1.65)=>Math.hypot(x-a,z-b)<r&&Math.abs(y-c)<1.6;
 if(!below&&y<1.6&&!state.bathCandlesLit&&state.fiammiferi&&bathCandles.some(c=>Math.hypot(x-c.g.position.x,z-c.g.position.z)<=.5)){state.bathCandlesLit=true;dirty();}
 if(!below&&y>2.6&&near(hx+5.80,hz+1.8,level,1.45)&&aim([lensDrawer],2.7)){
 if(state.lensDrawer&&!state.lente&&lensDrawer.position.z>lensCabinet.z+.12)return {object:items.lente.g,label:'Raccogli la lente — E / tocca / grilletto VR',action:()=>{state.lente=true;items.lente.g.visible=false;dirty();}};
 return {object:lensDrawer,label:(state.lensDrawer?'Chiudi':'Apri')+' il cassetto — E / tocca / grilletto VR',action:()=>{state.lensDrawer=!state.lensDrawer;lensCabinet.open=state.lensDrawer;dirty();}};
 }
 // Broken bathroom plumbing: proximity feedback independent of interaction targets.
 if(!below){const eligible=Object.entries(items).filter(([id,it])=>it.g.visible&&!state[id]&&(id!=='lente'||state.lensDrawer&&y>2.6)&&(id!=='lanterna'||state.coachOpen)&&(id!=='straccio'||state.lit&&y>2.6)&&(id!=='fiammiferi'||state.drawer)&&(id!=='tenaglie'||state.lit&&y>2.6&&moving.some(a=>a.label==='armadio'&&a.x<hx&&a.open&&Math.abs(a.g.rotation.y)>.7)));const hit=aim(eligible.map(([id,it])=>it.g),2.6);if(hit){const pair=eligible.find(([id,it])=>{for(let o=hit.object;o;o=o.parent)if(o===it.g)return true;return false;});if(pair){const [id,it]=pair;return {object:it.g,label:'Raccogli '+(id==='straccio'?'la spugna':id)+' — E / grilletto VR / tocca',action:()=>{state[id]=true;it.g.visible=false;glow(null);dirty();}};}}}
 // Collect by gaze OR proximity once the drawer is physically open; don't require hitting a 17 cm box.
 if(!below&&state.drawer&&!state.fiammiferi&&near(hx-5.45,drawer.position.z,0,1.75)&&drawer.position.z>hz-2.45)return {object:items.fiammiferi.g,label:'Raccogli i fiammiferi — E / grilletto VR / tocca',action:()=>{state.fiammiferi=true;items.fiammiferi.g.visible=false;dirty();}};
 if(!below&&state.drawer&&!state.fiammiferi&&near(hx-5.45,drawer.position.z,0,1.75))return {label:'Apertura del cassetto…'};
 if(state.lanterna&&state.fiammiferi&&!state.lit)return {label:'Accendi la lanterna — E / grilletto VR / tocca',action:igniteLantern};
 if(!below&&near(hx-.2,hz-1.25,0,2.8)){if(!rugOpen&&aim([rug],3.5))return {label:"Sposta il tappeto — E",action:()=>{rugOpen=true;}};if(rugOpen&&rugProgress===1&&!hatchOpen&&aim([hatch],3.5)){
   if(withinRamp(x,z))return {label:'Spostati sul bordo per aprire la botola'};
   return {label:'Apri la botola — E / grilletto VR / tocca',action:()=>{hatchOpen=true;}};
  }}
 if(below){if(withinRamp(x,z)&&z>ramp.foot+.4)return {label:'Scala del sotterraneo · risali verso la casa'};if(z>-35.4&&z<-34.11&&x>.1&&x<2.5)return {label:"Osserva la stanza attraverso gli occhi del ritratto"};const hit=aim(moving.filter(a=>a.cellar).map(a=>a.g),2.6);const a=hit&&moving.find(a=>a.cellar&&hit.object.parent===a.g);if(a)return {label:(a.open?'Chiudi ':'Apri ')+a.label+' — E',action:()=>{a.open=!a.open;}};return null;}
 if(performance.now()<fillNoticeUntil)return {label:'Hai riempito l’innaffiatoio'};
 if(!below&&wellBucket&&wellAction&&!wellPlaying&&wellModel.visible&&Math.hypot(x-wellPos.x,z-wellPos.z)<4){
   const hit=aim([wellBucket],4);const bounds=new T.Box3().setFromObject(wellBucket).expandByScalar(.18);const point=ray.ray.intersectBox(bounds,new T.Vector3());
   if(hit||(point&&point.distanceTo(ray.ray.origin)<4))return {object:wellBucket,range:4,hitPadding:.18,yellow:true,showRay:true,label:!state.innaffiatoio?'Manca l’innaffiatoio':state.waterAmount>=100?'Innaffiatoio già pieno':'Cala il secchio — E / grilletto VR / tocca',action:state.innaffiatoio&&state.waterAmount<100?playWell:null};
 }
 if(near(hx-5.45,drawer.position.z,0,2.0)&&aim([drawer],2.7))return {object:drawer,label:(state.drawer?'Chiudi':'Apri')+' il cassetto — E / clic',action:()=>{state.drawer=!state.drawer;dirty();}};
 if(!below&&!state.tenaglie&&state.lit&&y>2.6&&near(hx-5.25,hz-3.46,level,1.9)&&moving.some(a=>a.label==='armadio'&&a.x<hx&&a.open&&Math.abs(a.g.rotation.y)>.7)){return {object:items.tenaglie.g,label:'Raccogli le tenaglie — E / grilletto VR / tocca',action:()=>{state.tenaglie=true;items.tenaglie.g.visible=false;dirty();}};}
 if(!below){const hit=aim(movingTargets,2.6);const a=hit&&moving.find(a=>{let o=hit.object;while(o){if(o===a.g||(a===front&&o===rightLeaf))return true;o=o.parent;}return false;});if(a&&!a.cellar)return {object:a.g,label:(a.open?"Chiudi ":"Apri ")+a.label+" — E",action:()=>{a.open=!a.open;}};}
 if(near(cx,cz-1.4,0,1.6)&&!state.coachOpen)return {object:coachDoor,label:'Apri lo sportello della carrozza — E',action:()=>{state.coachOpen=true;dirty();}};
 for(const [id,it] of Object.entries(items))if(id!=='lente'&&id!=='fiammiferi'&&id!=='tenaglie'&&!state[id]&&(id!=='lanterna'||state.coachOpen)&&(id!=='tenaglie'&&id!=='straccio'||state.lit&&y>2.6)&&near(it.x,it.z,id==='tenaglie'||id==='straccio'?level:0)){return {object:it.g,label:'Raccogli '+(id==='straccio'?'la spugna':id)+' — E / grilletto VR / tocca',action:()=>{state[id]=true;it.g.visible=false;dirty();}};}
 if((stair(x,z)||Math.abs(x-hx-stairX)<1.1&&Math.abs(z-(hz+3.55))<1.1)&&!state.lit)return {label:state.lanterna?(mode!=='vr'&&!controller&&!state.fiammiferi?'Non hai i fiammiferi — cercali':'È troppo buio. Accendi la lanterna.'):'È troppo buio. Trova la lanterna.'};
 if(!below&&(near(hx+4.86,hz-3.53,0,1.2)||near(hx+6.68,hz-1.60,0,1.0)||near(hx-5.45,hz-2.9,0,1.0)))return {label:'Rubinetto rotto'};
 if(near(hx-5.45,hz-2.68,0,1.35))return {object:drawer,label:(state.drawer?'Chiudi':'Apri')+' il cassetto — E / grilletto VR / tocca',action:()=>{state.drawer=!state.drawer;dirty();}};
 
 if(mode!=='vr'&&!controller&&state.lanterna&&!state.lit&&!state.fiammiferi)return {label:'Non hai i fiammiferi — cercali'};
 return null;}
 function target(controller){const t=rawTarget(controller);glow(t?.object===lensDrawer?null:t?.object||null);return t;}
 function setAim(x,y){aimCenter.set(x,y);}
 // V135: physical 3D ignition sequence in world space, no camera motion.
 let ignitionElapsed=-1,matchVRHand=null;
 const ignitionRig=new T.Group();scene.add(ignitionRig);ignitionRig.visible=false;const ignitionLayer=7;if(mode==='cel')ignitionRig.traverse(o=>o.layers.set(ignitionLayer));
 const ignitionBox=matchbox(T);ignitionRig.add(ignitionBox);
 const ignitionMatch=new T.Group();ignitionRig.add(ignitionMatch);
 const matchWood=new T.MeshStandardMaterial({color:0xd9b57d,roughness:.85});
 const matchHead=new T.MeshStandardMaterial({color:0x9e3020,roughness:.8});
 const stick=new T.Mesh(new T.CylinderGeometry(.0025,.0025,.075,8),matchWood);stick.rotation.z=Math.PI/2;stick.position.x=-.0375;ignitionMatch.add(stick);
 const tip=new T.Mesh(new T.SphereGeometry(.0048,10,8),matchHead);ignitionMatch.add(tip);
 const matchFlame=new T.Mesh(new T.SphereGeometry(1,12,10).scale(.009,.025,.009).translate(0,.021,0),flameMat);ignitionMatch.add(matchFlame);
 const matchCore=new T.Mesh(new T.SphereGeometry(1,8,6).scale(.004,.012,.004).translate(0,.011,0),flameCore);ignitionMatch.add(matchCore);
 const sparkGroup=new T.Group();ignitionMatch.add(sparkGroup);const sparkMat=new T.MeshBasicMaterial({color:0xffbc53,toneMapped:false});
 for(let i=0;i<8;i++){const m=new T.Mesh(new T.SphereGeometry(.0018,5,4),sparkMat);sparkGroup.add(m);}
 const matchWick=new T.Vector3(),matchStart=new T.Vector3(),ignitionStrikePos=new T.Vector3(),matchSide=new T.Vector3(),matchViewQ=new T.Quaternion(),matchHeadPos=new T.Vector3();
 function igniteLantern(){if(!state.lanterna||!state.fiammiferi||state.lit||ignitionElapsed>=0)return false;setLanternStowed(false);ignitionElapsed=0;ignitionRig.visible=true;if(mode==='cel'){ignitionRig.traverse(o=>o.layers.set(ignitionLayer));carriedLantern.traverse(o=>o.layers.set(ignitionLayer));}dirty();return true;}
 function animateIgnition(dt,time){
  if(ignitionElapsed<0)return;
  ignitionElapsed+=dt;const t=ignitionElapsed;
  const view=getViewCamera();if(!view)return;
  view.getWorldQuaternion(matchViewQ);view.getWorldPosition(matchHeadPos);
  carriedLantern.updateWorldMatrix(true,true);
  carriedLantern.localToWorld(matchWick.set(0,.061,.012));
  matchSide.set(mode==='cel'?.16:.19,-.045,.09).applyQuaternion(matchViewQ);
  matchStart.copy(matchWick).add(matchSide);
  if(matchVRHand){matchVRHand.getWorldPosition(matchHeadPos);matchStart.lerp(matchHeadPos,.28);}
  ignitionStrikePos.copy(matchStart).add(new T.Vector3(-.03,.01,0).applyQuaternion(matchViewQ));
  ignitionBox.position.copy(ignitionStrikePos).add(new T.Vector3(0,-.045,.025).applyQuaternion(matchViewQ));ignitionBox.quaternion.copy(matchViewQ);ignitionBox.visible=t<1.10;
  ignitionMatch.quaternion.copy(matchViewQ);
  if(t<.55){ignitionMatch.position.copy(matchStart).add(new T.Vector3(.035-.10*T.MathUtils.smoothstep(t,.12,.55),.006,0).applyQuaternion(matchViewQ));}
  else if(t<1.65){ignitionMatch.position.copy(ignitionStrikePos).lerp(matchWick,T.MathUtils.smoothstep(t,.72,1.65));}
  else{ignitionMatch.position.copy(matchWick).lerp(matchStart,T.MathUtils.smoothstep(t,1.9,2.55));}
  const burning=t>=.48&&t<2.35;matchFlame.visible=matchCore.visible=burning;matchFlame.scale.y=1+.13*Math.sin(time*.021);
  sparkGroup.visible=t>=.40&&t<.62;
  if(sparkGroup.visible){const u=(t-.40)/.22;for(let i=0;i<8;i++){const a=i*2.399;sparkGroup.children[i].position.set(Math.cos(a)*u*.065,u*.045,Math.sin(a)*u*.065);}}
  if(t>=1.65&&!state.lit){state.lit=true;dirty();}
  if(!state.lit&&burning){light.position.copy(ignitionMatch.position);light.intensity=2.2+.22*Math.sin(time*.027);}
  if(state.lit){light.intensity*=T.MathUtils.smoothstep(t,1.65,2.18);}
  if(t>=2.65)ignitionRig.visible=false;
  if(t>=3.55){ignitionElapsed=-1;if(mode==='cel')carriedLantern.traverse(o=>o.layers.set(0));dirty();}
 }let lanternVRHand=null;let lanternStowed=false;function setLanternStowed(value){lanternStowed=!!value;dirty();}const lanternHead=new T.Vector3(),lanternDesired=new T.Vector3(),lanternSafe=new T.Vector3(),lanternProbe=new T.Vector3(),lanternQ=new T.Quaternion(),rigQ=new T.Quaternion();
 const lampDoors=[...movingTargets,drawer,lensDrawer,coachDoor,hatch];
 const lanternRay=new T.Raycaster();
 function placeCarriedLantern(){const view=getViewCamera();if(!view)return;
 if(lanternVRHand){lanternVRHand.getWorldPosition(lanternHead);lanternVRHand.getWorldQuaternion(lanternQ);lanternDesired.set(-.04,-.13,-.23).applyQuaternion(lanternQ).add(lanternHead);carriedLantern.scale.setScalar(.68);carriedLantern.position.copy(rig.worldToLocal(lanternDesired));rig.getWorldQuaternion(rigQ);const heading=new T.Vector3(0,0,-1).applyQuaternion(lanternQ);lanternQ.setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(-heading.x,-heading.z));carriedLantern.quaternion.copy(rigQ.invert().multiply(lanternQ));return;}view.getWorldPosition(lanternHead);view.getWorldQuaternion(lanternQ);
 // Mobile ignition close-up: lift the actual 3D lantern into the centre of the view.
 if(mode==='cel'&&ignitionElapsed>=0&&!lanternVRHand){const distance=Math.max(.65,.38/Math.tan(T.MathUtils.degToRad(view.fov*.5))/Math.min(1,view.aspect));const u=T.MathUtils.smoothstep(ignitionElapsed,0,.32);lanternDesired.set(-.065,-.06,-distance).applyQuaternion(lanternQ).add(lanternHead);carriedLantern.position.copy(rig.worldToLocal(lanternDesired));carriedLantern.scale.setScalar(.68);rig.getWorldQuaternion(rigQ);carriedLantern.quaternion.copy(rigQ.invert().multiply(lanternQ));return;}
 if(mode!=='vr'&&ignitionElapsed>=0&&!lanternVRHand){
  const u=T.MathUtils.smoothstep(ignitionElapsed,0,.40)*(1-T.MathUtils.smoothstep(ignitionElapsed,2.95,3.55));
  lanternDesired.set(T.MathUtils.lerp(.27,-.07,u),T.MathUtils.lerp(-.32,-.035,u),T.MathUtils.lerp(-.43,-.55,u)).applyQuaternion(lanternQ).add(lanternHead);
  carriedLantern.position.copy(rig.worldToLocal(lanternDesired));
  carriedLantern.scale.setScalar(.68);rig.getWorldQuaternion(rigQ);
  carriedLantern.quaternion.copy(rigQ.invert().multiply(lanternQ));return;
 }
 lanternDesired.set(.27,-.32,-.43).applyQuaternion(lanternQ).add(lanternHead);lanternDesired.y=T.MathUtils.clamp(lanternDesired.y,rig.position.y+.45,Math.max(rig.position.y+.65,lanternHead.y-.15));lanternSafe.copy(lanternHead);
 const distance=lanternDesired.distanceTo(lanternHead);
 lanternRay.set(lanternHead,lanternProbe.subVectors(lanternDesired,lanternHead).normalize());lanternRay.far=distance+.17;
 let reach=distance;
 for(const group of lampDoors){
  if(!group.parent.visible||group.position.distanceToSquared(lanternHead)>16)continue;
  group.updateWorldMatrix(true,true);
  const hits=lanternRay.intersectObject(group,true);
  if(hits.length)reach=Math.min(reach,Math.max(0,hits[0].distance-.18));
 }
 for(let i=1;i<=12;i++){
  lanternProbe.copy(lanternHead).lerp(lanternDesired,i/12);
  const cell=lampCells.get(Math.floor(lanternProbe.x/cellSize)+","+Math.floor(lanternProbe.z/cellSize));
  if(cell?.some(box=>box.containsPoint(lanternProbe))||distance*i/12>reach||worldBlocked(lanternProbe.x,lanternProbe.z,rig.position.z))break;
  lanternSafe.copy(lanternProbe);
 }
 const clearance=lanternSafe.distanceTo(lanternHead);carriedLantern.scale.setScalar(.68*T.MathUtils.smoothstep(clearance,.16,.43));carriedLantern.position.copy(rig.worldToLocal(lanternSafe));rig.getWorldQuaternion(rigQ);const heading=new T.Vector3(0,0,-1).applyQuaternion(lanternQ);lanternQ.setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(-heading.x,-heading.z));carriedLantern.quaternion.copy(rigQ.invert().multiply(lanternQ));}
 let previousTime; function update(time){updateRoomOcclusion(time);if(time-lastTreeLod>400){lastTreeLod=time;for(const e of treeLods){lodCenter.copy(e.center);e.m.localToWorld(lodCenter);const d=lodCenter.distanceTo(rig.position);const geo=d>24?e.low:d<19?e.high:e.m.geometry;if(geo!==e.m.geometry){e.m.geometry=geo;e.m.computeBoundingSphere();}}}const elapsed=previousTime===undefined?1/60:Math.max(0,Math.min(.1,(time-previousTime)/1000));previousTime=time;if(wellPlaying)wellMixer.update(elapsed);if(fillSplash>0&&wellBucket){fillSplash=Math.max(0,fillSplash-elapsed);wellBucket.getWorldPosition(splash.position);splash.visible=fillSplash>0;for(let i=0;i<splash.count;i++){const a=i*2.399,t=1-fillSplash/.8;splashDummy.position.set(Math.cos(a)*(.12+t*.3),.15+.35*Math.sin(t*Math.PI)-t*.3,Math.sin(a)*(.12+t*.3));splashDummy.updateMatrix();splash.setMatrixAt(i,splashDummy.matrix);}splash.instanceMatrix.needsUpdate=true;}else splash.visible=false;wellModel.visible=Math.hypot(rig.position.x-wellPos.x,rig.position.z-wellPos.z)<26;for(const a of moving){const goal=a.slide?a.z+(a.open?a.travel:0):(a.open?(a.openRotation??-1.5):(a.baseRotation??0));if(Math.abs((a.slide?a.g.position.z:a.g.rotation.y)-goal)<.0005)continue;const oldAngle=a.g.rotation.y,oldZ=a.g.position.z,wasTouching=panelBlocked(a,rig.position.x,rig.position.z);const blend=1-Math.exp(-(a.slide?4.8:3.2)*elapsed);if(a.slide){a.g.position.z=T.MathUtils.lerp(a.g.position.z,a.z+(a.open?a.travel:0),blend);}else a.g.rotation.y=T.MathUtils.lerp(a.g.rotation.y,a.open?(a.openRotation??-1.5):(a.baseRotation??0),blend);if(!a.slide&&!wasTouching&&panelBlocked(a,rig.position.x,rig.position.z)){a.g.rotation.y=oldAngle;a.g.position.z=oldZ;}}syncEntrance();if(rugOpen&&rugProgress<1)setRugProgress(Math.min(1,rugProgress+elapsed*2.4));hatch.rotation.x=T.MathUtils.lerp(hatch.rotation.x,hatchOpen?hatchOpenAngle:0,1-Math.exp(-2.6*elapsed));cellar.visible=below||hatchOpen;updateCellarLights(time);flameClock.value=time/1000;bathClock.value=time/1000;updateHearth(time);const bathDistance=Math.hypot(rig.position.x-(hx+4.78),rig.position.z-(hz-2.95));const bathActive=!below&&rig.position.y<1.6&&rig.position.x>hx+2.6&&rig.position.x<hx+7&&Math.abs(rig.position.z-hz)<4.0;bathLight.userData.lightBudgetPriority=bathActive;bathFill.userData.lightBudgetPriority=bathActive;chandelierFlame.scale.y=1+.12*Math.sin(time*.011)+.07*Math.sin(time*.023);bathLight.intensity=bathActive?2.8+.28*Math.sin(time*.011)+.14*Math.sin(time*.023):0;bathFill.intensity=bathActive&&state.bathCandlesLit?3.5+.25*Math.sin(time*.009):0;for(const c of bathCandles){c.g.visible=state.bathCandlesLit;if(!c.g.visible)continue;c.f.scale.y=1+.09*Math.sin(time*.013+c.g.position.x);for(let i=0;i<c.smoke.length;i++){const p=c.smoke[i],t=(time*.00045+i/c.smoke.length)%1;p.position.set(Math.sin(t*5+i)*.035*t,.08+t*.32,Math.cos(t*4+i)*.025*t);p.scale.setScalar(.025+.085*t);p.material.opacity=.24*Math.sin(Math.PI*t);}}const {x,y,z}=rig.position;const showSurface=!below||(x>=ramp.left-.5&&x<=ramp.right+.5&&z>=ramp.foot-4&&z<=ramp.lip+.5);approach.visible=showSurface;outside.visible=showSurface&&x>12;house.visible=showSurface&&x>22;upper.visible=showSurface&&x>22;const nearHouse=Math.hypot(x-hx,z-hz)<12; const fade=1-Math.exp(-5*elapsed),lower=1-T.MathUtils.smoothstep(y,.65,2.85),boost=mode==='pc'?1:mode==='vr'?.6:0;kitchenLight.intensity=T.MathUtils.lerp(kitchenLight.intensity,nearHouse&&!below? (6+boost)*lower:0,fade);kitchenFlame.scale.y=1+.09*Math.sin(time*.011);landingLight.userData.lightBudgetPriority=!below&&inside(x,z)&&y>.55;landingLight.intensity=T.MathUtils.lerp(landingLight.intensity,nearHouse&&!below?14*T.MathUtils.smoothstep(y,.25,1.45):0,fade);entryLight.intensity=T.MathUtils.lerp(entryLight.intensity,nearHouse&&!below?(22+3*boost)*(1-.55*T.MathUtils.smoothstep(y,.65,2.85)):0,fade);porchLight.intensity=T.MathUtils.lerp(porchLight.intensity,nearHouse?12+2*boost:0,fade);drawer.position.z=T.MathUtils.lerp(drawer.position.z,hz-2.68+(state.drawer?.54:0),1-Math.exp(-4.8*elapsed));state.lensDrawer=lensCabinet.open;coachDoor.rotation.y=T.MathUtils.lerp(coachDoor.rotation.y,state.coachOpen?1.5:0,1-Math.exp(-3.2*elapsed));carriedLantern.visible=state.lanterna&&!lanternStowed;if(carriedLantern.visible)placeCarriedLantern();lanternWorld.set(0,.085,0);carriedLantern.localToWorld(lanternWorld);light.position.copy(lanternWorld).lerp(lanternHead,.12);for(const f of flames){f.flame.visible=f.core.visible=state.lit&&f.g===carriedLantern;f.flame.scale.y=1*(1+.12*Math.sin(time*.015));}light.intensity=state.lit&&!lanternStowed?lanternLightProfile.intensity+Math.sin(time*.008)*lanternLightProfile.flicker:0;lanternGlass.emissiveIntensity=state.lit&&!lanternStowed?1.15+.09*Math.sin(time*.008):0;animateIgnition(elapsed,time);for(const [id,it] of Object.entries(items))it.g.visible=!state[id]&&x>20&&(id!=='lente'||state.lensDrawer)&&(id!=='fiammiferi'||state.drawer||drawer.position.z>hz-2.73);}
 metricCache.clear();
 function snapshot(){
  return {...state,lanternStowed,rugOpen,hatchOpen,below,doors:moving.map(door=>door.open)};
 }
 function restore(saved){ignitionElapsed=-1;ignitionRig.visible=false;
  for(const key of Object.keys(state))state[key]=!!saved?.[key];
  state.waterAmount=state.innaffiatoio?(Number.isFinite(saved?.waterAmount)?Math.max(0,Math.min(100,saved.waterAmount)):(saved?.water?100:0)):0;state.water=state.waterAmount>0;
  fillNoticeUntil=0;fillSplash=0;splash.visible=false;if(wellAction)wellAction.stop();wellPlaying=false;
  if(inside(rig.position.x,rig.position.z)&&rig.position.y>2.6){state.lanterna=true;state.fiammiferi=true;state.lit=true;}
  lanternStowed=!!saved?.lanternStowed;carriedLantern.visible=state.lanterna&&!lanternStowed;
  const {x,y,z}=rig.position;
  const legacyUnderground=y<-.3&&inZone(x,z);
  below=typeof saved?.below==='boolean'?saved.below&&inZone(x,z):legacyUnderground;
  hatchOpen=below||!!saved?.hatchOpen;
  rugOpen=hatchOpen||!!saved?.rugOpen;
  setRugProgress(rugOpen?1:0);
  hatch.rotation.x=hatchOpen?hatchOpenAngle:0;
  cellar.visible=hatchOpen;
  moving.forEach((door,i)=>{
   door.open=!!saved?.doors?.[i];
   if(door.slide)door.g.position.z=door.z+(door.open?door.travel:0);
   else door.g.rotation.y=door.open?(door.openRotation??-1.5):(door.baseRotation??0);
  });
  syncEntrance();dirty();
 }
 return {state,blocked,floor,target,setAim,update,inside,snapshot,restore,bakeLights:()=>{const f=(light,radius,power,color,zones)=>{const p=light.getWorldPosition(new T.Vector3());return {x:p.x,y:p.y,z:p.z,radius,power,color,zones};};return [f(kitchenLight,5.5,.46,[1,.50,.23],[4]),f(entryLight,6,.35,[.69,.83,1],[4]),f(landingLight,5,.16,[1,.55,.27],[5]),f(bathLight,4,.22,[1,.50,.23],[4]),f(hearthLight,2.4,.28,[1,.28,.08],[4]),f(porchLight,5,.19,[.67,.81,1],[0]),...cellarAnchors.map(p=>({x:p.x,y:p.y,z:p.z,radius:5.5,power:.20,color:[1,.54,.27],zones:[6]}))];},bakeBoxes:()=>[...new Set([...lampCells.values()].flat())].map(b=>{const c=b.getCenter(new T.Vector3()),d=b.getSize(new T.Vector3()).multiplyScalar(.5);return [c.x,c.y,c.z,d.x,d.y,d.z];}).filter(b=>b[4]>.23&&Math.max(b[3],b[5])<15),occlusionStats:()=>({hidden:occlusionHidden,total:occlusionStatic.length}),setLanternStowed,igniteLantern,isIgniting:()=>ignitionElapsed>=0,isWellPlaying:()=>wellPlaying,setMatchVRHand:hand=>{matchVRHand=hand;},setLanternVRHand:hand=>{lanternVRHand=hand;},isLanternStowed:()=>lanternStowed,underground:()=>below};
}
