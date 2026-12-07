import {boltCutters,matchbox} from './devlan-pickups.mjs?v=102';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {projectGroundMaterial} from './devlan-cemetery.mjs?v=108.2';
import {makeFlameMaterial} from './devlan-flame.mjs';
import {applyMaterialRelief} from './devlan-relief.mjs?v=108.1';
import {configureCaretakerMaterial} from './devlan-caretaker-quality.mjs?v=108.1';
// DevLAN: external woodland and two-storey caretaker house.
export function createCaretaker({T,scene,rig,mode,getViewCamera,maxAnisotropy=8,treeGeos,treeBark,leafMap,leafGeo,treeClock,materials,dirty}){
 const root=new T.Group(),outside=new T.Group(),house=new T.Group(),upper=new T.Group();scene.add(root);root.add(outside,house,upper);
 const state={lanterna:false,fiammiferi:false,tenaglie:false,straccio:false,innaffiatoio:false,lit:false,water:false,waterAmount:0,gate:false,drawer:false,lensDrawer:false,lente:false,coachOpen:false};
 const hx=40,hz=17,level=3.0, stairX=1.48;let seed=8871;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,10),wheel=new T.TorusGeometry(1,.085,6,24),dummy=new T.Object3D();
 const staticBark=treeBark.clone();staticBark.onBeforeCompile=()=>{};
 const mats=materials, colliders=[],trees=[],batches=new Map(),items={}, cellarSolids=[]; const playerRadius=.22;
 // Metric UVs: preserve texel scale on each face instead of stretching a unit cube.
 const metricCache=new Map(),metricGeometries=new WeakSet();
 const tileSizes=new Map([[mats.wall,1.55],[mats.damp,1.55],[mats.floor,1.65],[mats.wood,.95],[mats.stone,1.25],[mats.roof,1.5],[mats.iron,.65],[mats.cloth,.85],[mats.carriage,1.4],[mats.velvet,.85]]);
 function metricBox(w,h,d,tile,x=0,y=0,z=0){const key=[w,h,d,tile,x,y,z].join('/');if(metricCache.has(key))return metricCache.get(key);const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<uv.count;i++){const pos=g.attributes.position,px=pos.getX(i)+x,py=pos.getY(i)+y,pz=pos.getZ(i)+z;
 const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
 // Follow the BoxGeometry face axes while keeping neighbouring slabs in phase.
 const u=nx?-nx*pz:nz?nz*px:px;
 const v=ny?-ny*pz:py;
 uv.setXY(i,u/tile,v/tile);}metricCache.set(key,g);metricGeometries.add(g);return g;}
 const anisotropy=Math.min(8,maxAnisotropy);
 function fabric(color,roughness=.95){const m=new T.MeshStandardMaterial({color,roughness});return finish(m,'lino_trama_v8',.85,{bump:.002,relief:false});}
 const curtainMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.98,side:T.DoubleSide});
 const seatMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.72});
 const rugMat=new T.MeshStandardMaterial({color:0xffffff,roughness:1});
 const entranceMat=new T.MeshStandardMaterial({color:0xc2ad93,roughness:.84});
 finish(curtainMat,'velluto_damasco_v9',1.0,{bump:.0015,relief:false});finish(seatMat,'sedile_pelle',.60,{bump:.002,relief:false});finish(rugMat,'tappeto_damasco_v10',2.02,{bump:.0015,relief:false});finish(entranceMat,'legno_porta_verticale',1.0,{bump:.006,strength:.009});finish(mats.roof,'tegole_v8',2.1,{bump:.018,strength:.022,variation:.12});
 const linen=fabric(0xc9c0aa),pillow=fabric(0xe0d6bf),blankets=[fabric(0x68776c),fabric(0x79504b)];
 const bedIron=new T.MeshStandardMaterial({color:0x302d29,metalness:.65,roughness:.65});
 const ceramic=new T.MeshStandardMaterial({color:0xc2bdb0,roughness:.42});
 const cabinetPaint=new T.MeshStandardMaterial({color:0x626e61,roughness:.87});
 const wornTrim=new T.MeshStandardMaterial({color:0x473326,roughness:.92});

 function finish(m,file,tile,profile={}){tileSizes.set(m,tile);return configureCaretakerMaterial(T,m,'assets/devlan-materials/'+file+'.webp',anisotropy,profile);}
 finish(cabinetPaint,'legno_vecchio',1.2);finish(wornTrim,'legno_vecchio',1.2);finish(bedIron,'metallo_arrugginito',.8);
 const waterMat=new T.MeshStandardMaterial({color:0x526d69,roughness:.22,metalness:.05,transparent:true,opacity:.83,depthWrite:false});
 const moving=[],movingTargets=[]; const ray=new T.Raycaster(),aimCenter=new T.Vector2();
 function aimed(objects,max=3,controller){
  const camera=getViewCamera();
  if(controller){controller.updateWorldMatrix(true,false);ray.setFromXRController(controller);}
  else{if(!camera.isArrayCamera)camera.updateWorldMatrix(true,false);if(camera.isArrayCamera){ray.set(camera.getWorldPosition(new T.Vector3()),camera.getWorldDirection(new T.Vector3()));}else ray.setFromCamera(aimCenter,camera);}
  for(const object of objects)object.updateWorldMatrix(true,true);
  ray.far=max;
  return ray.intersectObjects(objects,true)[0]||null;
 }
 function panel(parent,mat,x,y,z,w,h,d,label,slide=false){const g=new T.Group();g.position.set(x-w/2,y,z);parent.add(g);const face=mesh(g,metricBox(w,h,d,tileSizes.get(mat)||1.2),mat,w/2,0,0);mesh(g,new T.BoxGeometry(.09,.045,.055),mats.iron,w-.13,0,d/2+.03);const a={g,x,y,z,w,h,d,label,slide,open:false};moving.push(a);movingTargets.push(g);return a;}
 function lp(parent,mat,x,y,z,w,h,d,label,slide=false){return panel(parent,mat,hx+x,y,hz+z,w,h,d,label,slide);}
 function cabinet(parent,x,y,z,w,h,d){const t=.045;for(const sign of [-1,1])local(parent,mats.wood,x+sign*(w-t)/2,y+h/2,z,t,h,d);for(const yy of [t/2,h-t/2])local(parent,mats.wood,x,y+yy,z,w-2*t,t,d);local(parent,mats.wood,x,y+h/2,z-d/2+t/2,w,h,t);colliders.push({x:hx+x,z:hz+z,w:w/2,d:d/2,floor:y});const dh=Math.min(.30,h*.38),dw=w-2*t-.014,dd=d-.09;local(parent,mats.wood,x,y+(h-dh)/2,z+d/2+.006,w-.035,h-dh-.045,.045);local(parent,mats.wood,x,y+h-dh-.025,z,w-2*t,.045,d-.045);const g=new T.Group();g.position.set(hx+x,y+h-dh/2-.025,hz+z);parent.add(g);const piece=(mat,px,py,pz,ww,hh,depth)=>mesh(g,metricBox(ww,hh,depth,tileSizes.get(mat)||1.2),mat,px,py,pz);piece(mats.wood,0,-dh/2+.025,0,dw,.045,dd);for(const side of [-1,1])piece(mats.wood,side*(dw-.035)/2,0,0,.035,dh-.055,dd);piece(mats.wood,0,0,-dd/2+.018,dw,dh-.055,.035);piece(mats.wood,0,0,d/2+.02,w-.035,dh-.022,.045);piece(mats.iron,0,0,d/2+.065,Math.min(.18,w*.36),.035,.06);const a={g,x:hx+x,y:y+h-dh/2-.025,z:hz+z,w,d,h:dh,label:'cassetto del mobile',slide:true,travel:Math.min(.32,d*.65),open:false};moving.push(a);movingTargets.push(g);}
 const canopyLeaf=leafGeo.clone().translate(0,.5,0);
 canopyLeaf.name='caretaker-canopy-leaf';
 function part(parent,geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){if(geo===box&&tileSizes.has(mat)){geo=metricBox(sx,sy,sz,tileSizes.get(mat));sx=sy=sz=1;}const forestDetail=geo===canopyLeaf||geo===leafGeo||treeGeos.includes(geo);const cell=parent===outside&&forestDetail?`${Math.floor(x/14)},${Math.floor(z/14)}`:parent.name==='DevLAN-cellar'?`${Math.floor(x/8)},${Math.floor(z/8)}`:'';const key=parent.uuid+geo.uuid+mat.uuid+cell;let b=batches.get(key);if(!b){b={parent,geo,mat,cell,matrices:[]};batches.set(key,b);}dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();b.matrices.push(dummy.matrix.clone());}
 function B(parent,mat,x,y,z,w,h,d,solid=false,floor=0){if(tileSizes.has(mat))part(parent,metricBox(w,h,d,tileSizes.get(mat),Math.round((x-hx)*100)/100,Math.round(y*100)/100,Math.round((z-hz)*100)/100),mat,x,y,z,1,1,1);else part(parent,box,mat,x,y,z,w,h,d);if(solid)colliders.push({x,z,w:w/2,d:d/2,floor});}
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
 const distant=new T.ConeGeometry(1,1,7),trunk=new T.CylinderGeometry(.65,1,1,7);
 trunk.name='caretaker-distant-trunk';
 const count=mode==='pc'?95:58;
 for(let i=0;i<count;i++){const x=31+rand()*23,z=-20+rand()*61;if(Math.hypot(x-40,z-9)<3||Math.abs(x-34)<3.6&&Math.abs(z-25.7)<3.2||Math.abs(x-hx)<8&&Math.abs(z-hz)<6||Math.abs(z-24)<2.1&&x<43||Math.abs(x-40)<2&&z>21||Math.abs(z-33)<2)continue;const k=.75+rand()*.65,green=i%3!==0;trees.push({x,z,r:.45*k});const close=z>5&&z<32&&x<49;const bark=treeGeos[i%treeGeos.length],angle=rand()*6.28,baseY=-.06;
 part(outside,close?bark:trunk,staticBark,x,(close?0:3*k)+baseY,z,close?k:.28*k,close?k:6*k,close?k:.28*k,0,angle);
 if(!green)continue;
 if(!close){part(outside,distant,foliage,x,5*k+baseY,z,1.9*k,4*k,1.9*k);continue;}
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
 for(const y of [0,level]){const p=y?upper:house;wall(p,-7,0,.22,8,y);wall(p,7,0,.22,8,y);wall(p,0,-4,14,.22,y);if(y){for(const x of [-4.9,4.9]){local(p,mats.wall,x,y+.55,4,1.55,1.10,.22,true,y);local(p,mats.wall,x,y+2.67,4,1.55,.66,.22,true,y);colliders.push({x:hx+x,z:hz+4,w:.775,d:.15,floor:y});}for(const [x,w] of [[-6.3375,1.325],[0,8.25],[6.3375,1.325]])wall(p,x,4,w,.22,y);}else{for(const x of [-4.9,4.9]){local(p,mats.wall,x,y+.50,4,1.55,1,.22,true,y);local(p,mats.wall,x,y+2.67,4,1.55,.66,.22,true,y);colliders.push({x:hx+x,z:hz+4,w:.775,d:.15,floor:y});}for(const [x,w] of [[-6.3375,1.325],[-2.5625,3.125],[2.5625,3.125],[6.3375,1.325]])wall(p,x,4,w,.22,y);}}
 // Close the masonry above the entrance leaf and the bathroom frame.
 const entranceLintelBase=entranceHeight+.01;
 local(house,mats.wall,0,(level+entranceLintelBase)/2,4,2,level-entranceLintelBase,.22);
 local(house,mats.damp,2.65,2.65,3.35,.16,.70,1.30);
 // Lower partitions with door openings.
 wall(house,-2.65,-2.05,.16,3.9);wall(house,-2.65,3.65,.16,.7);wall(house,2.65,-.65,.16,6.7);
 // Central freestanding staircase: 16 risers, clear landing, continuous U-shaped hall.
 local(upper,mats.floor,-3.31,level-.09,0,7.38,.18,8);
 local(upper,mats.floor,4.79,level-.09,0,4.42,.18,8);
 local(upper,mats.floor,stairX,level-.09,-2.925,2.2,.18,2.15);
 local(upper,mats.floor,stairX,level-.09,3.325,2.2,.18,1.35);
 // Bedroom doors open directly from the wide rear landing.
 for(const x of [-2.65,2.65]){wall(upper,x,.9,.18,5.9,level);wall(upper,x,-3.85,.18,.3,level);local(upper,mats.wall,x,level+2.65,-2.875,.18,.7,1.65);}
 const stairStart=2.65,stairEnd=-1.85,stepDepth=(stairStart-stairEnd)/16,stepRise=level/16;
 for(let i=0;i<16;i++){const z=stairStart-(i+.5)*stepDepth,y=(i+1)*stepRise;local(house,mats.wood,stairX,y-stepRise/2,z,1.8,stepRise,stepDepth);}
 for(const d of [-1,1]){part(house,box,mats.wood,hx+stairX+d*.84,2.44,hz+.4,.085,.085,Math.hypot(4.5,3),Math.atan2(3,4.5),0,0);for(let z=-1.65;z<2.66;z+=.45)local(upper,mats.wood,stairX+d*1.04,level+.45,z,.07,.9,.07);local(upper,mats.wood,stairX+d*1.04,level+.94,.40,.10,.10,4.5);}
 local(upper,mats.wood,stairX,level+.94,2.70,2.08,.10,.10);
 local(upper,mats.wood,0,level+3.05,0,14,.16,8);
 for(let z=-3.5;z<4;z+=1.1)local(upper,mats.wood,0,level+2.86,z,13.7,.20,.14);
 // Pitched roof, eaves, chimney and shutter frames.
 for(const side of [-1,1])part(house,box,mats.roof,hx+side*3.7,7.44,hz,8.0,.18,8.8,0,0,-side*.37);
 local(house,mats.stone,2,7.25,-2,.75,2,.75);
 for(const y of [1.65,4.65])for(const x of [-4.9,4.9]){const q=y>3?upper:house;for(const dx of [-.72,.72])local(q,mats.wood,x+dx,y,4.03,.12,1.40,.20);for(const dy of [-.64,.64])local(q,mats.wood,x,y+dy,4.03,1.55,.12,.20);local(q,mats.wood,x,y,4.03,.055,1.22,.30);local(q,mats.wood,x,y,4.03,1.32,.055,.10);local(q,mats.glass,x,y,4.03,1.34,1.18,.025);local(q,mats.wood,x,y-.71,4.08,1.7,.12,.36);}
 local(house,mats.wood,0,2.75,4.75,3.5,.15,1.65);for(const x of [-1.55,1.55])local(house,mats.wood,x,1.3,5.35,.17,2.6,.17,true);
 local(house,mats.wood,-1.25,.55,4.65,.65,1.1,.65,true);
 // Furniture: kitchen left, downstairs bathroom right, bedrooms upstairs.
 // Cabinet shell: actual empty drawer bay, solid collision footprint.
 colliders.push({x:hx-5.45,z:hz-2.9,w:1.05,d:.375,floor:0});
 for(const dx of [-1.025,1.025,-.36,.36])local(house,cabinetPaint,-5.45+dx,.46,-2.9,.05,.92,.75);
 local(house,cabinetPaint,-5.45,.05,-2.9,2.1,.10,.75);local(house,cabinetPaint,-5.45,.46,-3.25,2.1,.92,.05);
 local(house,cabinetPaint,-5.45,.57,-2.9,.72,.045,.70);for(const dx of [-.325,.325])local(house,mats.iron,-5.45+dx,.65,-2.9,.025,.035,.68);
 for(const dx of [-.70,.70])lp(house,cabinetPaint,-5.45+dx,.46,-2.49,.62,.82,.045,"anta cucina");
 lp(house,cabinetPaint,-5.45,.30,-2.515,.66,.48,.045,"anta inferiore");
 local(house,mats.stone,-5.45,.97,-2.9,2.15,.12,.8);local(house,mats.iron,-5.45,1.035,-2.9,.70,.025,.46);for(const d of [-1,1]){local(house,mats.iron,-5.45+d*.37,1.08,-2.9,.065,.13,.55);local(house,mats.iron,-5.45,1.08,-2.9+d*.26,.78,.13,.05);}local(house,mats.iron,-5.45,1.38,-3.07,.06,.06,.28);
 part(house,cyl,mats.iron,hx-5.45,1.22,hz-3.18,.035,.35,.035);
 cabinet(house,-5.3,0,1.9,1.25,.8,.8);
 local(house,ceramic,4.5,.27,-2.8,1.15,.54,1.7,true);local(house,waterMat,4.5,.705,-2.8,.85,.025,1.38);for(const d of [-1,1]){local(house,ceramic,4.5+d*.5,.79,-2.8,.14,.23,1.7);local(house,ceramic,4.5,.79,-2.8+d*.78,1.1,.23,.14);}
 local(house,ceramic,4.45,.45,.0,.55,.9,.55,true);
 // Abandoned interior: framed doors, skirting, beams, worn furniture and clutter.
 for(const y of [0,level]){const q=y?upper:house;for(const x of [-6.78,6.78])local(q,mats.wood,x,y+.17,0,.12,.28,7.6);local(q,mats.wood,0,y+.17,-3.78,13.5,.28,.12);for(const x of [-2.65,2.65]){if(!y&&x>0){for(const z of [2.72,3.92])local(q,mats.wood,x,1.12,z,.24,2.24,.11);local(q,mats.wood,x,2.25,3.32,.24,.14,1.3);continue;}for(const z of (y?[-3.65,-2.15]:[.63,2.25]))local(q,mats.wood,x,y+1.12,z,.24,2.24,.11);local(q,mats.wood,x,y+2.25,y?-2.9:1.44,.24,.14,y?1.65:1.7);}}
 for(let z=-3;z<=3;z+=1.5)local(house,mats.wood,-5.02,2.82,z,3.05,.18,.17);
 // Kitchen table and chairs, cupboards, shelves, old dishes, pots and jars.
 local(house,mats.wood,-5.65,.84,-.35,1.15,.13,.85,true);
 for(const dx of [-.54,.54])for(const dz of [-.35,.35])local(house,mats.wood,-5.65+dx*.85,.41,-.35+dz,.10,.82,.10);
 for(const z of [-1.0,1.0]){colliders.push({x:hx-5.45,z:hz+z,w:.24,d:.24,floor:0});local(house,mats.wood,-5.45,.46,z,.48,.12,.47);local(house,mats.wood,-5.45,.83,z+(z<0?-.2:.2),.48,.68,.09);for(const dx of [-.17,.17])for(const dz of [-.17,.17])local(house,mats.wood,-5.45+dx,.22,z+dz,.055,.44,.055);}
 for(const y of [1.65,2.15]){local(house,mats.wood,-6.45,y,-2.25,.48,.10,2.2);for(let i=0;i<5;i++)part(house,cyl,i%2?mats.iron:mats.stone,hx-6.45,y+.17,hz-3.1+i*.36,.11,.25,.11);}
 for(let i=0;i<3;i++)part(house,cyl,mats.stone,hx-5.45+i*.23,.94,hz+.05,.16,.035,.16);
 for(const y of [1.03,1.83])local(house,cabinetPaint,-5.45,y,-3.52,2.15,.05,.35);for(const x of [-6.5,-4.4])local(house,cabinetPaint,x,1.43,-3.52,.05,.85,.35);local(house,cabinetPaint,-5.45,1.43,-3.68,2.15,.85,.04);for(let i=0;i<3;i++){lp(house,cabinetPaint,-6.14+i*.69,1.43,-3.29,.62,.76,.045,"pensile");}
 // Entry coat rack and crooked pictures, dusty rug and boxes.
 local(house,mats.wood,-1.7,1.45,3.7,.32,1.8,.12);for(let i=0;i<3;i++)local(house,mats.iron,-1.7,1.75+i*.25,3.61,.12,.06,.16);
 local(house,mats.wood,-.85,1.7,-3.74,.65,.82,.08);local(house,mats.cloth,-.85,1.7,-3.68,.54,.70,.025);
 // Bathroom: enamel tub, plumbing, towel rail and broken mirror.
 local(house,mats.iron,4.52,.80,-3.4,.055,.60,.055);local(house,mats.iron,4.52,1.06,-3.23,.055,.055,.33);local(house,mats.wood,4.5,1.85,-3.72,.72,.95,.10);local(house,mats.glass,4.5,1.85,-3.65,.60,.82,.025);local(house,mats.cloth,3.85,1.2,-1.1,.20,.63,.40);
 // Bedroom desks, bedside lamps (off), headboards and wardrobes.
 for(const x of [-5.25,5.25]){for(let j=0;j<7;j++)local(upper,bedIron,x-.6+j*.2,level+.83,-1.65,.025,.66,.025);local(upper,bedIron,x,level+1.16,-1.65,1.38,.045,.045);cabinet(upper,x+(x<0?-.75:.75),level,-1.7,.45,.84,.45);part(upper,cyl,mats.iron,hx+x+(x<0?-.75:.75),level+.98,hz-1.7,.04,.26,.04);part(upper,cyl,mats.cloth,hx+x+(x<0?-.75:.75),level+1.17,hz-1.7,.18,.22,.18);for(const dx of [-.675,.675])local(upper,mats.wood,x+dx,level+1.14,-3.46,.05,2.28,.65);for(const y of [.05,1.15,2.25])local(upper,mats.wood,x,level+y,-3.46,1.4,.05,.65);local(upper,mats.wood,x,level+1.14,-3.76,1.4,2.28,.05);colliders.push({x:hx+x,z:hz-3.46,w:.7,d:.325,floor:level});local(upper,mats.cloth,x,level+.026,.15,1.3,.028,1.75);}
 // Wall damp patches and scattered litter, batched and non-colliding.
 for(let i=0;i<16;i++){
  const x=-4.5+rand()*8.8,z=-3.4+rand()*6.8,width=.10+rand()*.16,angle=rand()*6.28;
  if(x>-1.45&&x<2.8&&z<1.6)continue;
  part(house,box,mats.rag,hx+x,.106,hz+z,width,.015,.15,0,angle);
 }
 for(const x of [-5.25,5.25]){const blanket=blankets[x<0?0:1];
 // Open iron frame, mattress, sheet and separate blanket. Preserve original collision footprint.
 colliders.push({x:hx+x,z:hz-.65,w:.725,d:1.05,floor:level});
 for(const dx of [-.68,.68])local(upper,bedIron,x+dx,level+.48,-.65,.065,.12,2.1);
 for(const z of [-1.65,.35])local(upper,bedIron,x,level+.48,z,1.42,.12,.065);
 local(upper,linen,x,level+.64,-.65,1.38,.22,1.98);
 local(upper,blanket,x,level+.78,-.31,1.40,.065,1.28);
 for(const dx of [-.69,.69])local(upper,blanket,x+dx,level+.65,-.31,.045,.27,1.28);
 cabinet(upper,x+(x<0?-.55:.55),level,1.8,1.05,1.24,.48);
 }
 // Local architectural detail pass: shared geometries and instanced materials.
 const enamel=new T.MeshStandardMaterial({color:0xb7b2a1,roughness:.48,metalness:.08});
 const darkMetal=new T.MeshStandardMaterial({color:0x34312d,roughness:.65,metalness:.65});
 const brass=new T.MeshStandardMaterial({color:0x82683c,roughness:.55,metalness:.7});
 const soft=new T.SphereGeometry(1,16,10),baluster=new T.LatheGeometry([[0,0],[.09,0],[.09,.08],[.045,.14],[.065,.30],[.09,.42],[.045,.58],[.07,.75],[.07,.86],[0,.86]].map(([a,b])=>new T.Vector2(a,b)),12);
 const L=(q,g,m,x,y,z,a,b,c,rx=0,ry=0,rz=0)=>part(q,g,m,hx+x,y,hz+z,a,b,c,rx,ry,rz);
 // Stone plinth and framed exterior corners, clear of the doorway.
 for(const x of [-7.06,7.06]){local(house,mats.stone,x,.27,0,.16,.54,8.1);for(const z of [-3.88,3.88])local(house,mats.wood,x,3,z,.18,6,.22);}
 local(house,mats.stone,0,.27,-4.08,14.2,.54,.16);
 for(const x of [-4,4])local(house,mats.stone,x,.27,4.08,6,.54,.16);
 // Roof courses and gable infill; no new light sources.
 for(const side of [-1,1]){for(let i=0;i<12;i++){const x=side*(i+.5)*7/12;const top=7.44+(3.7-Math.abs(x))*Math.tan(.37)-.10;for(const z of [-4,4])local(house,mats.wood,x,(6+top)/2,z,7/12+.006,top-6,.16);}}
 for(const y of [1.65,4.65])for(const x of [-4.9,4.9]){const q=y>3?upper:house;for(const side of [-1,1]){local(q,mats.wood,x+side*.88,y,4.16,.22,1.45,.09);for(let j=0;j<7;j++)local(q,mats.wood,x+side*.88,y-.58+j*.19,4.22,.24,.055,.05);}local(q,mats.stone,x,y-.75,4.10,1.8,.11,.32);}
 // Turned stair spindles and tread nosings.
 for(let i=0;i<16;i++){const z=stairStart-(i+.5)*stepDepth,y=(i+1)*level/16;local(house,mats.wood,stairX,y+.018,z+stepDepth*.43,1.8,.035,.055);for(const d of [-1,1])L(house,baluster,mats.wood,stairX+d*.84,y,z,.65,1,.65);}
 // Kitchen: raised cabinet panels, handles, crockery and cookware.
 for(let i=0;i<3;i++){const x=-6.14+i*.69;}
 for(let i=0;i<3;i++){const x=-5.45+i*.23;L(house,wheel,enamel,x,.96,.05,.14,.14,.14,Math.PI/2);}
 L(house,cyl,darkMetal,-5.83,.99,-.48,.16,.20,.16);L(house,wheel,darkMetal,-5.83,1.08,-.48,.16,.16,.16,Math.PI/2);local(house,darkMetal,-5.57,1.06,-.48,.25,.035,.045);
 // Bathroom: rounded enamel rim, claw feet and exposed pipework.
 for(const d of [-1,1]){L(house,soft,enamel,4.5+d*.5,.90,-2.8,.085,.075,.79);L(house,soft,enamel,4.5,.90,-2.8+d*.78,.53,.075,.085);for(const z of [-3.4,-2.2])L(house,soft,darkMetal,4.5+d*.42,.10,z,.10,.10,.12);}
 L(house,cyl,brass,4.52,1.10,-3.23,.035,.12,.035);L(house,wheel,brass,4.52,1.13,-3.23,.08,.08,.08,Math.PI/2);
 // Bedrooms: rounded pillows, bedposts, wardrobe moulding and hardware.
 for(const x of [-5.25,5.25]){L(upper,soft,pillow,x,level+.83,-1.32,.56,.095,.25);for(const dx of [-.67,.67])for(const z of [-1.65,.35]){L(upper,cyl,darkMetal,x+dx,level+.52,z,.035,1.04,.035);L(upper,soft,brass,x+dx,level+1.06,z,.065,.065,.065);}for(const dx of [-.34,.34]){lp(upper,mats.wood,x+dx,level+1.15,-3.095,.65,2.12,.055,"armadio");}}
 // Interior finish: shallow wall-mounted details and folded curtains, away from doors.
 for(const x of [-4.9,4.9])for(const y of [0,level]){const q=y?upper:house;const fabricMat=curtainMat;for(const d of [-1,1])mesh(q,new T.BoxGeometry(.49,1.46,.035),fabricMat,hx+x+d*.70,y+1.67,hz+3.79);local(q,bedIron,x,y+2.45,3.76,1.85,.035,.035);}
 // V103: drawer front and handle are attached to the sliding drawer, not the fixed cabinet.

 local(house,ceramic,4.45,.92,0,.68,.13,.55);local(house,brass,4.45,1.05,-.18,.04,.18,.04);
 // Enclosed Victorian carriage with side doorway, step and interior bench.
 const cx=34,cz=25.7;
 const carriage=new T.Group();outside.add(carriage);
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
 const coachDoor=new T.Group();coachDoor.position.set(cx-.75,1.13,cz+.92);outside.add(coachDoor);
 function doorPart(mat,x,y,z,w,h,d){return tileSizes.has(mat)?mesh(coachDoor,metricBox(w,h,d,tileSizes.get(mat),x,y,z),mat,x,y,z):mesh(coachDoor,box,mat,x,y,z,w,h,d);}
 doorPart(mats.carriage,.75,.35,0,1.48,.70,.11);doorPart(mats.glass,.75,1.07,0,1.26,.66,.035);
 for(const x of [.06,1.44])doorPart(mats.wood,x,.94,0,.12,1.52,.12);doorPart(mats.wood,.75,1.43,0,1.5,.12,.12);doorPart(trim,1.24,.65,.085,.16,.06,.10);
 // Interactive 3D props (not billboards).
 function item(id,x,y,z,build){const g=new T.Group();g.position.set(x,y,z);root.add(g);build(g);items[id]={g,x,y,z};}
 function p(g,geo,mat,x,y,z,sx,sy,sz,rx=0,rz=0){const m=mesh(g,geo,mat,x,y,z,sx,sy,sz);m.rotation.set(rx,0,rz);return m;}
 // Lantern is a fully three-dimensional candle lantern with open cage and clear glass.
 const lanternGlass=new T.MeshPhysicalMaterial({color:0xb8c1be,transparent:true,opacity:.14,roughness:.16,metalness:0,depthWrite:false,side:T.DoubleSide});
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
 item('lanterna',cx,1.29,cz+.05,buildLantern);
 const carriedLantern=new T.Group();rig.add(carriedLantern);buildLantern(carriedLantern);carriedLantern.scale.setScalar(.68);carriedLantern.position.set(.37,1.08,-.78);carriedLantern.visible=false;
 item('tenaglie',hx-5.25,level+1.175,hz-3.46,g=>{const fallback=new T.Group();g.add(fallback);for(const d of [-1,1]){p(fallback,box,mats.iron,0,.03,d*.055,.35,.035,.045,0,0);}boltCutters(T).then(model=>{model.scale.multiplyScalar(.48);model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model);model.position.y-=b.min.y;g.add(model);fallback.visible=false;}).catch(console.warn);});
 item('straccio',hx+5.64,level+.86,hz-.15,g=>{g.name='spugnalapude';p(g,box,mats.rag,0,0,0,.22,.07,.15,0,.13);});
 item('innaffiatoio',hx+4.5,.96,hz-2.8,g=>{p(g,cyl,mats.iron,0,0,0,.18,.35,.18);p(g,wheel,mats.iron,.15,.13,0,.16,.20,.16);p(g,cyl,mats.iron,-.25,.12,0,.045,.44,.045,0,-.85);});
 // V5: independent entrance, rug and trapdoor.
 finish(darkMetal,'metallo_arrugginito',.8,{bump:.006,strength:.012}); // brass and enamel retain their own physical materials
 const front=lp(house,entranceMat,0,entranceHeight/2,4.02,entranceWidth,entranceHeight,.12,'porta di ingresso');
 for(const z of [3.86,4.16]){
  for(const x of [-1.025,1.025])local(house,mats.wood,x,1.17,z,.105,2.18,.075);
  local(house,mats.wood,0,entranceHeight+.062,z,2.16,.124,.075);
 }
 const entranceRail=metricBox(1.65,.16,.045,.75).clone();
 const railUvs=entranceRail.attributes.uv,railNormals=entranceRail.attributes.normal;
 for(let i=0;i<railUvs.count;i++){
  if(Math.abs(railNormals.getX(i))<.5)railUvs.setXY(i,-railUvs.getY(i),railUvs.getX(i));
 }
 for(const zz of [-.072,.072]){for(const xx of [.13,1.81])mesh(front.g,metricBox(.15,2.15,.045,.75),entranceMat,xx,0,zz);for(const yy of [-1.0,0,1.0])mesh(front.g,entranceRail,entranceMat,entranceWidth/2,yy,zz);for(const yy of [-.51,.51])for(const xx of [.53,1.41])mesh(front.g,metricBox(.65,.78,.035,.75),entranceMat,xx,yy,zz);mesh(front.g,new T.SphereGeometry(.055,12,8),brass,1.73,-.08,zz*1.9);}
 for(const d of [-1,1]){L(house,box,mats.roof,d*.89,2.94,4.75,1.94,.13,1.9,0,0,-d*.20);local(house,mats.wood,d*1.52,2.65,4.8,.14,.18,1.5);}
 const rugWidth=2.06,rugLength=3.54,rugBack=hz-1.25-rugLength/2;
 const rug=mesh(house,new T.BoxGeometry(rugWidth,.035,rugLength),rugMat,hx-.2,.19,hz-1.25);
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
  rugRoll.position.set(hx-.2+1.9*move,T.MathUtils.lerp(.17,.09,move)+radius,rugBack+rugLength*roll+.24*move);
  rugRoll.rotation.x=roll*Math.PI*4;
 }
 setRugProgress(0);
 const hatchWood=finish(new T.MeshStandardMaterial({color:0xbba790,roughness:.88}),'legno_porta_verticale',1.45,{bump:.007,strength:.012,variation:.08});
 const cellarWall=finish(new T.MeshStandardMaterial({color:0xb8b4a8,roughness:.96}),'pietra_muschio',1.15,{relief:false,bump:0,variation:.10});
 const cellarFloor=mats.cellarPaving||finish(new T.MeshStandardMaterial({color:0xb0a99a,roughness:.96}),'pietra_muschio',1.8,{bump:.012,strength:.019,variation:.10});tileSizes.set(cellarFloor,1.5);
 const barrelWood=finish(new T.MeshStandardMaterial({color:0xffffff,roughness:.93}),'legno_porta_verticale',.85,{bump:.006,strength:.011,variation:.08});
 const grateMat=mats.gateIron||mats.iron;tileSizes.set(grateMat,.70);
 const hatch=new T.Group();hatch.position.set(hx-.2,.095,hz-3);house.add(hatch);mesh(hatch,metricBox(2,.12,3.5,1.2),hatchWood,0,0,1.75);mesh(hatch,new T.TorusGeometry(.09,.018,8,20),brass,0,.09,3.1).rotation.x=-Math.PI/2;
 let rugOpen=false,hatchOpen=false,below=false;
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
 function room(a,b,c,d){
  if(c===ramp.foot){
   // Bring the stone a little into the opening so it covers the terrain cut.
   const linerInset=.015;
   for(const x of [a-.09+linerInset,b+.09-linerInset])B(cellar,cellarWall,x,-1.85,(c+d)/2,.18,3.9,d-c);
   // Close the shaft down to the tunnel ceiling at the foot and down to
   // the foundation at the lip. The passage underneath the lintel stays open.
   const wallTop=.09, tunnelCeiling=fy+2.85-.09;
   for(const [z,bottom] of [[c-.09+linerInset,tunnelCeiling],[d+.09-linerInset,fy-.24]]){
    B(cellar,cellarWall,(a+b)/2,(wallTop+bottom)/2,z,b-a,wallTop-bottom,.18);
   }
   return;
  }
  // Raise the last stretch by a physical stairway and keep its ceiling below grade.
  if(c===-38&&a<3){const sections=[[.1,3],[3,10],[10,b]];for(const [lo,hi] of sections){if(hi<=lo)continue;if(lo===3){for(let i=0;i<12;i++){const dx=(hi-lo)/12,x=lo+(i+.5)*dx,y=observationFloor(x,(c+d)/2);B(cellar,cellarFloor,x,y-.12,(c+d)/2,dx+.002,.24,d-c);}}else slabs(cellarFloor,lo,hi,c,d,observationFloor((lo+hi)/2,(c+d)/2)-.12,.24);}}
  else slabs(cellarFloor,a,b,c,d,observationFloor((a+b)/2,(c+d)/2)-.12,.24);
  const raised=c<=-35.6&&a<3||c===-35.6;const roofY=raised?-.23:fy+2.85;
  slabs(cellarWall,a,b,c,d,roofY,.18);
  for(const [x,z,w,l] of [[a,(c+d)/2,.18,d-c],[b,(c+d)/2,.18,d-c],[(a+b)/2,c,b-a,.18],[(a+b)/2,d,b-a,.18]]){
   const along=w>l,n=Math.ceil((along?w:l)/.4);
   for(let i=0;i<n;i++){const xx=x+(along?((i+.5)/n-.5)*w:0),zz=z+(!along?((i+.5)/n-.5)*l:0);if(inZone(xx+(along?0:.22),zz+(along?.22:0))&&inZone(xx-(along?0:.22),zz-(along?.22:0)))continue;
    if(c===-35.6&&along&&Math.abs(z-d)<.01)continue; // existing crypt wall is the terminal wall, with eye apertures only.
    const bottom=observationFloor(xx,zz)-.15,top=roofY+.09;B(cellar,cellarWall,xx,(top+bottom)/2,zz,along?w/n:.18,top-bottom,along?.18:l/n);
   }
  }
 }
 zones.forEach(z=>room(...z));
 const cellarStepRise=3.70/16,cellarStepDepth=(ramp.lip-ramp.foot)/16;
 for(let i=0;i<16;i++){
  const y=.10-(i+1)*cellarStepRise;
  const base=fy-.24;
  B(cellar,cellarFloor,(ramp.left+ramp.right)/2,(y+base)/2,ramp.lip-(i+.5)*cellarStepDepth,ramp.right-ramp.left,y-base,cellarStepDepth);
 }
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
 const splash=new T.Group();scene.add(splash);splash.visible=false;const dropMat=new T.MeshBasicMaterial({color:0x9ac4d2,transparent:true,opacity:.8});for(let i=0;i<12;i++)splash.add(new T.Mesh(new T.SphereGeometry(.025,5,4),dropMat));
 new GLTFLoader().load('assets/models/pozzo-custode.glb',gltf=>{
  gltf.scene.traverse(object=>{
   if(!object.isMesh)return;
   if(/^Secchio.*Doghe.*cerchiature/i.test(object.name))wellBucket=object;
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
  if(!wellAction||wellPlaying)return;
  wellPlaying=true;
  wellAction.reset().play();
 }
 function panelBlocked(a,x,z){const angle=a.g.rotation.y,dx=x-a.g.position.x,dz=z-a.g.position.z,lx=Math.cos(angle)*dx-Math.sin(angle)*dz,lz=Math.sin(angle)*dx+Math.cos(angle)*dz;return lx> -playerRadius&&lx<a.w+playerRadius&&Math.abs(lz)<a.d/2+playerRadius&&rig.position.y<a.y+a.h/2&&rig.position.y+1.6>a.y-a.h/2;}
 function undergroundBlocked(x,z){if(nearRamp(x)&&z>=ramp.lip-playerRadius&&z<=ramp.lip+playerRadius)return false;const r=playerRadius;return ![[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.707,r*.707],[-r*.707,r*.707],[r*.707,-r*.707],[-r*.707,-r*.707]].every(([a,b])=>inZone(x+a,z+b))||cellarSolids.some(c=>Math.abs(x-c.x)<c.w+r&&Math.abs(z-c.z)<c.d+r)||moving.some(a=>a.cellar&&panelBlocked(a,x,z));}
 // DevLAN static batching: retain normals and UVs, index vertices, bound each exterior/cellar sector separately.
 const merged=new Map();const v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3();
 for(const [key,b] of batches){if(!metricGeometries.has(b.geo))continue;const k=b.parent.uuid+b.mat.uuid+b.cell;let out=merged.get(k);if(!out){out={parent:b.parent,mat:b.mat,pos:[],norm:[],uv:[],index:[]};merged.set(k,out);}const g=b.geo;for(const matrix of b.matrices){const base=out.pos.length/3;nm.getNormalMatrix(matrix);for(let i=0;i<g.attributes.position.count;i++){v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(matrix);n.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(nm).normalize();out.pos.push(v.x,v.y,v.z);out.norm.push(n.x,n.y,n.z);out.uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i));}for(let i=0;i<g.index.count;i++)out.index.push(base+g.index.getX(i));}batches.delete(key);}
 for(const b of merged.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.index);g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,b.mat);m.matrixAutoUpdate=false;m.updateMatrix();b.parent.add(m);}
 for(const b of batches.values()){const m=new T.InstancedMesh(b.geo,b.mat,b.matrices.length);b.matrices.forEach((v,i)=>m.setMatrixAt(i,v));m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();m.matrixAutoUpdate=false;m.updateMatrix();b.parent.add(m);}
 merged.clear();batches.clear();
 const light=new T.PointLight(0xffbd73,0,7,2);scene.add(light);
 const drawer=new T.Group();drawer.position.set(hx-5.45,.68,hz-2.77);house.add(drawer);
 function dp(mat,x,y,z,w,h,d){return mesh(drawer,metricBox(w,h,d,1.2),mat,x,y,z);}
 dp(mats.wood,0,0,0,.62,.045,.36);dp(mats.wood,0,.10,.19,.68,.22,.07);for(const d of [-1,1])dp(mats.wood,d*.29,.09,0,.04,.18,.36);dp(mats.wood,0,.09,-.17,.60,.18,.04);dp(mats.iron,0,.11,.25,.19,.045,.065);
 const matchTop=finish(new T.MeshStandardMaterial({color:0xffffff,roughness:.91}),'fiammiferi_etichetta',1,{bump:0,relief:false});
 const matchStrike=finish(new T.MeshStandardMaterial({color:0xffffff,roughness:.96}),'fiammiferi_zigrino',1,{bump:.001,relief:false});
 const matchPaper=new T.MeshStandardMaterial({color:0x9b7750,roughness:1});
 item('fiammiferi',hx-5.45,.75,hz-2.77,g=>g.add(matchbox(T)));
 drawer.add(items.fiammiferi.g);items.fiammiferi.g.position.set(0,.052,.045);
 const lensDrawer=new T.Group();lensDrawer.position.set(hx+4.15,level+.48,hz-1.7);upper.add(lensDrawer);
 const brassLens=new T.MeshStandardMaterial({color:0x9b713a,metalness:.7,roughness:.43});
 function lensPart(g,geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;}
 for(const [x,y,z,w,h,d] of [[0,0,0,.32,.035,.32],[0,.08,.17,.36,.15,.035],[-.15,.06,0,.03,.12,.32],[.15,.06,0,.03,.12,.32],[0,.06,-.15,.32,.12,.03]])lensPart(lensDrawer,new T.BoxGeometry(w,h,d),mats.wood,x,y,z);
 lensPart(lensDrawer,new T.BoxGeometry(.11,.025,.045),brassLens,0,.08,.21);
 item('lente',hx+4.15,level+.53,hz-1.7,g=>{lensPart(g,new T.TorusGeometry(.065,.009,8,24),brassLens,0,0,0);lensPart(g,new T.CircleGeometry(.058,24),new T.MeshStandardMaterial({color:0xb8dbe0,transparent:true,opacity:.35,side:T.DoubleSide}),0,0,0);lensPart(g,new T.BoxGeometry(.022,.11,.022),brassLens,0,-.12,0);});
 lensDrawer.add(items.lente.g);items.lente.g.position.set(0,.045,.035);items.lente.g.rotation.x=-Math.PI/2;
 function sign(label,x,y,z,ry=0){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle='#392b20';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#ac9469';ctx.lineWidth=7;ctx.strokeRect(7,7,498,114);ctx.fillStyle='#f0dfb6';ctx.font='bold 54px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,64);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const p=mesh(house,new T.PlaneGeometry(1.05,.26),new T.MeshBasicMaterial({map:tex}),x,y,z);p.rotation.y=ry;}
 // No directional signs in the residential interior.
 const porchLight=new T.PointLight(0xd0d8ec,0,9,2);porchLight.position.set(hx,2.8,hz+5);scene.add(porchLight);
 const kitchenLight=new T.PointLight(0xffd5a0,0,5.2,2);kitchenLight.position.set(hx-5.3,2.5,hz-.3);scene.add(kitchenLight);
 const entryLight=new T.PointLight(0xb7c9dc,0,4.5,2);entryLight.position.set(hx,2.1,hz+3);scene.add(entryLight);
 const lampShade=new T.MeshStandardMaterial({color:0x706045,roughness:.8,emissive:0xffba70,emissiveIntensity:.35});mesh(house,new T.CylinderGeometry(.13,.25,.2,12),lampShade,hx-5.3,2.58,hz-.3);
 function inside(x,z){return Math.abs(x-hx)<6.88&&Math.abs(z-hz)<3.88;}
 function stair(x,z){return Math.abs(x-hx-stairX)<.76&&z<=hz+2.65&&z>=hz-1.85;}
 function blocked(x,z,previousZ){if(below)return undergroundBlocked(x,z);if(hatchOpen&&withinRamp(x,z)&&(!nearRamp(x)||previousZ<ramp.lip||rig.position.y>.5))return true;if(wellModel.children.length&&rig.position.y<1.6&&Math.hypot(x-wellPos.x,z-wellPos.z)<wellRadius+playerRadius)return true;if(moving.some(a=>!a.cellar&&!a.slide&&panelBlocked(a,x,z)))return true;if(!front.open&&Math.abs(x-hx)<.96&&Math.abs(z-hz-4.02)<.22)return true;if(Math.abs(x-29)<.45&&z>=-32.5&&z<=30.5)return true;if(Math.abs(z+32)<.45&&Math.abs(x)<29)return true;if(Math.abs(z-30)<.45&&Math.abs(x)<29&&!(state.gate&&Math.abs(x)<2.12))return true;if(stair(x,z)&&rig.position.y<.35&&rig.position.x<hx+stairX-.76&&z>hz-.725&&z<hz+2.4)return true;if(stair(x,z)&&!state.lit&&z<hz+2.0)return true;
 if(rig.position.y>.38&&rig.position.y<2.8&&Math.abs(z-hz-.4)<2.25&&Math.abs(x-hx-stairX)>.76&&Math.abs(x-hx-stairX)<1.22)return true;
 if(rig.position.y>2.65&&Math.abs(z-hz-2.70)<.18&&Math.abs(x-hx-stairX)<1.12)return true;
 if(rig.position.y>2.65&&Math.abs(z-hz-.4)<2.25&&Math.abs(x-hx-stairX)>.88&&Math.abs(x-hx-stairX)<1.24)return true;
 if(Math.abs(x-cx)<1.82&&Math.abs(z-cz)<1.18){if(!state.coachOpen||Math.abs(x-cx)>.58||z<cz+.04)return true;}if(panelBlocked({g:coachDoor,w:1.48,h:1.52,d:.12,y:1.95},x,z))return true;
 for(const t of trees)if(Math.hypot(x-t.x,z-t.z)<t.r+playerRadius)return true;for(const c of colliders)if(Math.abs(rig.position.y-c.floor)<1.55&&Math.abs(x-c.x)<c.w+playerRadius&&Math.abs(z-c.z)<c.d+playerRadius)return true;return false;}
 function floor(x,z,base){
  const onRamp=withinRamp(x,z),rampY=.10-3.70*T.MathUtils.clamp((ramp.lip-z)/(ramp.lip-ramp.foot),0,1);
  if(below){
   if(z>ramp.lip&&nearRamp(x)){below=false;return .10;}
   return onRamp?rampY:observationFloor(x,z);
  }
  if(hatchOpen&&onRamp&&nearRamp(x)&&rig.position.y<.5){below=true;return rampY;}if(!inside(x,z)){if(state.coachOpen&&Math.abs(x-cx)<.72&&Math.abs(z-cz)<1.12)return 1.10;if(state.coachOpen&&Math.abs(x-cx)<.72&&z>cz+1.12&&z<cz+1.42)return .48;return base;}if(stair(x,z)){const ramp=(hz+2.65-z)/4.5*level;if(rig.position.y<.35&&ramp>2.25)return .10;return Math.max(.10,Math.min(state.lit?level:.35,ramp));}return rig.position.y>2.6?level:.10;}
 const glowMats=new Map();let glowObject=null;
 function glow(object){if(object===glowObject)return;for(const [mesh,original] of glowMats){mesh.material.dispose();mesh.material=original;}glowMats.clear();glowObject=object;if(object)object.traverse(m=>{if(m.isMesh&&!Array.isArray(m.material)&&m.material.emissive){glowMats.set(m,m.material);m.material=m.material.clone();m.material.emissive.setHex(0xffc42c);m.material.emissiveIntensity=.65;}});}
 function rawTarget(controller){const {x,y,z}=rig.position;const aim=(objects,range)=>aimed(objects,range,controller);const near=(a,b,c,r=1.65)=>Math.hypot(x-a,z-b)<r&&Math.abs(y-c)<1.6;
 if(!below&&y>2.6&&near(hx+4.15,hz-1.7,level,1.65)){
 if(state.lensDrawer&&!state.lente)return {object:items.lente.g,label:'Raccogli la lente — E / tocca / grilletto VR',action:()=>{state.lente=true;items.lente.g.visible=false;dirty();}};
 return {object:lensDrawer,label:(state.lensDrawer?'Chiudi':'Apri')+' il cassetto — E / tocca / grilletto VR',action:()=>{state.lensDrawer=!state.lensDrawer;dirty();}};
 }
 // Broken bathroom plumbing: proximity feedback independent of interaction targets.
 if(!below){const eligible=Object.entries(items).filter(([id,it])=>it.g.visible&&!state[id]&&(id!=='lente'||state.lensDrawer&&y>2.6)&&(id!=='lanterna'||state.coachOpen)&&(id!=='straccio'||state.lit&&y>2.6)&&(id!=='fiammiferi'||state.drawer)&&(id!=='tenaglie'||state.lit&&y>2.6&&moving.some(a=>a.label==='armadio'&&a.x<hx&&a.open&&Math.abs(a.g.rotation.y)>.7)));const hit=aim(eligible.map(([id,it])=>it.g),2.6);if(hit){const pair=eligible.find(([id,it])=>{for(let o=hit.object;o;o=o.parent)if(o===it.g)return true;return false;});if(pair){const [id,it]=pair;return {object:it.g,label:'Raccogli '+(id==='straccio'?'la spugna':id)+' — E / grilletto VR / tocca',action:()=>{state[id]=true;it.g.visible=false;glow(null);dirty();}};}}}
 // Collect by gaze OR proximity once the drawer is physically open; don't require hitting a 17 cm box.
 if(!below&&state.drawer&&!state.fiammiferi&&near(hx-5.45,drawer.position.z,0,1.75)&&drawer.position.z>hz-2.45)return {label:'Raccogli i fiammiferi — E / grilletto VR / tocca',action:()=>{state.fiammiferi=true;items.fiammiferi.g.visible=false;dirty();}};
 if(!below&&state.drawer&&!state.fiammiferi&&near(hx-5.45,drawer.position.z,0,1.75))return {label:'Apertura del cassetto…'};
 if(state.lanterna&&state.fiammiferi&&!state.lit)return {label:'Accendi la lanterna — E / grilletto VR / tocca',action:()=>{state.lit=true;dirty();}};
 if(!below&&near(hx-.2,hz-1.25,0,2.8)){if(!rugOpen&&aim([rug],3.5))return {label:"Sposta il tappeto — E",action:()=>{rugOpen=true;}};if(rugOpen&&rugProgress===1&&!hatchOpen&&aim([hatch],3.5)){
   if(withinRamp(x,z))return {label:'Spostati sul bordo per aprire la botola'};
   return {label:'Apri la botola — E / grilletto VR / tocca',action:()=>{hatchOpen=true;}};
  }}
 if(below){if(withinRamp(x,z)&&z>ramp.foot+.4)return {label:'Scala del sotterraneo · risali verso la casa'};if(z>-35.4&&z<-34.11&&x>.1&&x<2.5)return {label:"Osserva la stanza attraverso gli occhi del ritratto"};const hit=aim(moving.filter(a=>a.cellar).map(a=>a.g),2.6);const a=hit&&moving.find(a=>a.cellar&&hit.object.parent===a.g);if(a)return {label:(a.open?'Chiudi ':'Apri ')+a.label+' — E',action:()=>{a.open=!a.open;}};return null;}
 if(performance.now()<fillNoticeUntil)return {label:'Hai riempito l’innaffiatoio'};
 if(!below&&wellBucket&&wellAction&&wellModel.visible&&Math.hypot(x-wellPos.x,z-wellPos.z)<4){
   const hit=aim([wellModel],4);
   for(let object=hit?.object;object;object=object.parent){
    if(object===wellBucket)return {label:'Cala il secchio — E / grilletto VR / tocca',action:playWell};
   }
  }
 
 if(near(hx-5.45,drawer.position.z,0,2.0)&&aim([drawer],2.7))return {label:(state.drawer?'Chiudi':'Apri')+' il cassetto — E / clic',action:()=>{state.drawer=!state.drawer;dirty();}};
 if(!below&&!state.tenaglie&&state.lit&&y>2.6&&near(hx-5.25,hz-3.46,level,1.9)&&moving.some(a=>a.label==='armadio'&&a.x<hx&&a.open&&Math.abs(a.g.rotation.y)>.7)){return {label:'Raccogli le tenaglie — E / grilletto VR / tocca',action:()=>{state.tenaglie=true;items.tenaglie.g.visible=false;dirty();}};}
 if(!below){const hit=aim(movingTargets,2.6);const a=hit&&moving.find(a=>{let o=hit.object;while(o){if(o===a.g)return true;o=o.parent;}return false;});if(a&&!a.cellar)return {label:(a.open?"Chiudi ":"Apri ")+a.label+" — E",action:()=>{a.open=!a.open;}};}
 if(near(cx,cz+1.4,0,1.6)&&!state.coachOpen)return {label:'Apri lo sportello della carrozza — E',action:()=>{state.coachOpen=true;dirty();}};
 for(const [id,it] of Object.entries(items))if(id!=='lente'&&id!=='fiammiferi'&&id!=='tenaglie'&&!state[id]&&(id!=='lanterna'||state.coachOpen)&&(id!=='tenaglie'&&id!=='straccio'||state.lit&&y>2.6)&&near(it.x,it.z,id==='tenaglie'||id==='straccio'?level:0)){return {label:'Raccogli '+(id==='straccio'?'la spugna':id)+' — E / grilletto VR / tocca',action:()=>{state[id]=true;it.g.visible=false;dirty();}};}
 if((stair(x,z)||Math.abs(x-hx-stairX)<1.1&&Math.abs(z-(hz+3.55))<1.1)&&!state.lit)return {label:state.lanterna?'È troppo buio. Accendi la lanterna.':'È troppo buio. Trova la lanterna.'};
 if(!below&&(near(hx+4.52,hz-3.23,0,1.2)||near(hx+4.45,hz-.18,0,1.0)||near(hx-5.45,hz-2.9,0,1.0)))return {label:'Rubinetto rotto'};
 if(near(hx-5.45,hz-2.77,0,1.35))return {label:(state.drawer?'Chiudi':'Apri')+' il cassetto — E / grilletto VR / tocca',action:()=>{state.drawer=!state.drawer;dirty();}};
 if(Math.hypot(x,z-29.7)<2&&!state.gate&&state.tenaglie)return {label:'Taglia il lucchetto con le tenaglie — E',action:()=>{state.gate=true;dirty();}};
 return null;}
 function target(controller){const t=rawTarget(controller);glow(t?.object||null);return t;}
 function setAim(x,y){aimCenter.set(x,y);}
 let lanternStowed=false;function setLanternStowed(value){lanternStowed=!!value;dirty();}const lanternHead=new T.Vector3(),lanternDesired=new T.Vector3(),lanternSafe=new T.Vector3(),lanternProbe=new T.Vector3(),lanternQ=new T.Quaternion(),rigQ=new T.Quaternion();
 function placeCarriedLantern(){const view=getViewCamera();if(!view)return;view.getWorldPosition(lanternHead);view.getWorldQuaternion(lanternQ);lanternDesired.set(.27,-.32,-.43).applyQuaternion(lanternQ).add(lanternHead);lanternDesired.y=T.MathUtils.clamp(lanternDesired.y,rig.position.y+.45,Math.max(rig.position.y+.65,lanternHead.y-.15));lanternSafe.copy(lanternHead);for(let i=1;i<=16;i++){lanternProbe.copy(lanternHead).lerp(lanternDesired,i/16);if(blocked(lanternProbe.x,lanternProbe.z,rig.position.z)||blocked(lanternProbe.x+.14,lanternProbe.z,rig.position.z)||blocked(lanternProbe.x-.14,lanternProbe.z,rig.position.z)||blocked(lanternProbe.x,lanternProbe.z+.14,rig.position.z)||blocked(lanternProbe.x,lanternProbe.z-.14,rig.position.z))break;lanternSafe.copy(lanternProbe);}if(lanternSafe.distanceTo(lanternHead)<.22)lanternSafe.copy(lanternHead).add(new T.Vector3(0,-.34,0));carriedLantern.position.copy(rig.worldToLocal(lanternSafe));rig.getWorldQuaternion(rigQ);carriedLantern.quaternion.copy(rigQ.invert().multiply(lanternQ));}
 let previousTime; function update(time){for(const m of glowMats.keys())m.material.emissiveIntensity=.55+.25*Math.sin(time*.006);const elapsed=previousTime===undefined?1/60:Math.max(0,Math.min(.1,(time-previousTime)/1000));previousTime=time;if(wellPlaying)wellMixer.update(elapsed);if(fillSplash>0&&wellBucket){fillSplash=Math.max(0,fillSplash-elapsed);wellBucket.getWorldPosition(splash.position);splash.visible=fillSplash>0;for(let i=0;i<splash.children.length;i++){const a=i*2.399,t=1-fillSplash/.8;splash.children[i].position.set(Math.cos(a)*(.12+t*.3),.15+.35*Math.sin(t*Math.PI)-t*.3,Math.sin(a)*(.12+t*.3));}}else splash.visible=false;wellModel.visible=Math.hypot(rig.position.x-wellPos.x,rig.position.z-wellPos.z)<26;for(const a of moving){const blend=1-Math.exp(-8*elapsed);if(a.slide){a.g.position.z=T.MathUtils.lerp(a.g.position.z,a.z+(a.open?a.travel:0),blend);}else a.g.rotation.y=T.MathUtils.lerp(a.g.rotation.y,a.open?(a.openRotation??-1.5):(a.baseRotation??0),blend);}if(rugOpen&&rugProgress<1)setRugProgress(Math.min(1,rugProgress+elapsed*2.4));hatch.rotation.x=T.MathUtils.lerp(hatch.rotation.x,hatchOpen?-1.48:0,1-Math.exp(-6*elapsed));cellar.visible=below||hatchOpen;updateCellarLights(time);flameClock.value=time/1000;const {x,y,z}=rig.position;const showSurface=!below||withinRamp(x,z);approach.visible=showSurface;outside.visible=showSurface&&x>12;house.visible=showSurface&&x>22;upper.visible=showSurface&&x>22;const nearHouse=Math.hypot(x-hx,z-hz)<12; const fade=1-Math.exp(-5*elapsed),lower=1-T.MathUtils.smoothstep(y,.65,2.85);kitchenLight.intensity=T.MathUtils.lerp(kitchenLight.intensity,nearHouse?18*lower:0,fade);entryLight.intensity=T.MathUtils.lerp(entryLight.intensity,nearHouse?8*lower:0,fade);porchLight.intensity=T.MathUtils.lerp(porchLight.intensity,nearHouse?12:0,fade);drawer.position.z=T.MathUtils.lerp(drawer.position.z,hz-2.77+(state.drawer?.54:0),1-Math.exp(-10.46*elapsed));lensDrawer.position.z=T.MathUtils.lerp(lensDrawer.position.z,hz-1.7+(state.lensDrawer?.28:0),1-Math.exp(-10*elapsed));coachDoor.rotation.y=T.MathUtils.lerp(coachDoor.rotation.y,state.coachOpen?-1.5:0,1-Math.exp(-9.05*elapsed));carriedLantern.visible=state.lanterna&&!lanternStowed;if(carriedLantern.visible)placeCarriedLantern();carriedLantern.getWorldPosition(lanternWorld);light.position.copy(lanternWorld);for(const f of flames){f.flame.visible=f.core.visible=state.lit&&f.g===carriedLantern;f.flame.scale.y=1*(1+.12*Math.sin(time*.015));}light.intensity=state.lit&&!lanternStowed?10+Math.sin(time*.008)*.45:0;for(const [id,it] of Object.entries(items))it.g.visible=!state[id]&&x>20&&(id!=='lente'||state.lensDrawer)&&(id!=='fiammiferi'||state.drawer||drawer.position.z>hz-2.73);}
 metricCache.clear();
 function snapshot(){
  return {...state,lanternStowed,rugOpen,hatchOpen,below,doors:moving.map(door=>door.open)};
 }
 function restore(saved){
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
  hatch.rotation.x=hatchOpen?-1.48:0;
  cellar.visible=hatchOpen;
  moving.forEach((door,i)=>{
   door.open=!!saved?.doors?.[i];
   if(door.slide)door.g.position.z=door.z+(door.open?door.travel:0);
   else door.g.rotation.y=door.open?(door.openRotation??-1.5):(door.baseRotation??0);
  });
  dirty();
 }
 return {state,blocked,floor,target,setAim,update,inside,snapshot,restore,setLanternStowed,isLanternStowed:()=>lanternStowed,underground:()=>below};
}
