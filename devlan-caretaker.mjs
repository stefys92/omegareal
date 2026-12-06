// DevLAN: external woodland and two-storey caretaker house.
export function createCaretaker({T,scene,rig,mode,treeGeos,treeBark,leafMap,leafGeo,treeClock,materials,dirty}){
 const root=new T.Group(),outside=new T.Group(),house=new T.Group(),upper=new T.Group();scene.add(root);root.add(outside,house,upper);
 const state={lanterna:false,fiammiferi:false,tenaglie:false,straccio:false,innaffiatoio:false,lit:false,water:false,gate:false,drawer:false};
 const hx=40,hz=17,level=3.0;let seed=8871;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,10),wheel=new T.TorusGeometry(1,.085,6,24),dummy=new T.Object3D();
 const mats=materials, colliders=[],trees=[],batches=new Map(),items={};
 function part(parent,geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){const key=parent.uuid+geo.uuid+mat.uuid;let b=batches.get(key);if(!b){b={parent,geo,mat,matrices:[]};batches.set(key,b);}dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();b.matrices.push(dummy.matrix.clone());}
 function B(parent,mat,x,y,z,w,h,d,solid=false,floor=0){part(parent,box,mat,x,y,z,w,h,d);if(solid)colliders.push({x,z,w:w/2,d:d/2,floor});}
 function local(parent,mat,x,y,z,w,h,d,solid=false,floor=0){B(parent,mat,hx+x,y,hz+z,w,h,d,solid,floor);}
 function wall(parent,x,z,w,d,y=0){local(parent,mats.wall,x,y+1.5,z,w,3,d,true,y);}
 function mesh(parent,geo,mat,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
 // A continuous path around the enclosure and an external woodland floor.
 B(outside,mats.ground,54,-.18,13,8,.32,64);B(outside,mats.path,19,.012,33,40,.035,2.1);B(outside,mats.path,39,.012,29,2.1,.035,10);
 B(outside,mats.path,35,.005,24,12,.035,2.2);B(outside,mats.path,40,.009,21,2.1,.035,8);
 const foliage=new T.MeshStandardMaterial({map:leafMap,color:0x526d3b,side:T.DoubleSide,roughness:.94});
 foliage.onBeforeCompile=s=>{s.uniforms.treeClock=treeClock;s.vertexShader='uniform float treeClock;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=.10*sin(treeClock*2.0+position.y*4.0);');};
 const distant=new T.ConeGeometry(1,1,7),trunk=new T.CylinderGeometry(.65,1,1,7);
 const count=mode==='pc'?95:58;
 for(let i=0;i<count;i++){const x=31+rand()*23,z=-20+rand()*61;if(Math.abs(x-hx)<6&&Math.abs(z-hz)<6||Math.abs(z-24)<2.1&&x<43||Math.abs(x-40)<2&&z>21||Math.abs(z-33)<2)continue;const k=.75+rand()*.65,green=i%3!==0;trees.push({x,z,r:.45*k});const close=z>5&&z<32&&x<49;part(outside,close?treeGeos[i%treeGeos.length]:trunk,treeBark,x,close?0:3*k,z,close?k:.28*k,close?k:6*k,close?k:.28*k,0,rand()*6.28);
 if(green){if(!close){part(outside,distant,foliage,x,5*k,z,1.9*k,4*k,1.9*k);continue;}for(let j=0;j<(mode==='pc'?95:58);j++){const a=j*2.399,r=(.5+rand()*1.8)*k;part(outside,leafGeo,foliage,x+Math.cos(a)*r,(4.1+rand()*2.9)*k,z+Math.sin(a)*r,.65*k,.65*k,.65*k,rand()*3,rand()*6.28,rand()*3);}}}
 // Ground and first floor: door openings, hall, kitchen and bathroom.
 local(house,mats.floor,0,.03,0,10,.12,8);
 for(const y of [0,level]){const p=y?upper:house;wall(p,-5,0,.22,8,y);wall(p,5,0,.22,8,y);wall(p,0,-4,10,.22,y);if(y){for(const x of [-3.1,3.1]){local(p,mats.wall,x,y+.55,4,1.55,1.10,.22,true,y);local(p,mats.wall,x,y+2.67,4,1.55,.66,.22,true,y);colliders.push({x:hx+x,z:hz+4,w:.775,d:.15,floor:y});}for(const [x,w] of [[-4.45,1.10],[0,4.65],[4.45,1.10]])wall(p,x,4,w,.22,y);}else{wall(p,-3,4,4,.22,y);wall(p,3,4,4,.22,y);}}
 // Lower partitions with doors at z=0.8.
 for(const x of [-1.6,1.6]){wall(house,x,-2.05,.16,3.9);wall(house,x,3.65,.16,.7);}
 // Upstairs floor cutout over staircase on the east side.
 local(upper,mats.floor,-.9,level-.08,0,8.2,.18,8);local(upper,mats.floor,4.1,level-.08,-3.6,1.8,.18,.8);
 wall(upper,-1.6,-2.05,.18,3.9,level);wall(upper,-1.6,3.35,.18,1.3,level);
 wall(upper,1.6,-2.1,.18,3.8,level);wall(upper,1.6,3.35,.18,1.3,level);
 // Landing connects stairwell to central hall; wooden galleries inside each bedroom.
 local(upper,mats.floor,2.55,level-.08,-3.15,1.8,.18,1.7);
 for(const x of [-3.25,2.65]){local(upper,mats.wood,x,level+2.02,-2.85,2.5,.20,1.7);for(let i=0;i<6;i++)local(upper,mats.wood,x-1.15+i*.46,level+2.43,-2.02,.06,.72,.06);local(upper,mats.wood,x,level+2.81,-2.02,2.5,.09,.10);for(const dx of [-.95,.95])local(upper,mats.wood,x+dx,level+1.02,-3.45,.16,2.04,.16);for(let i=0;i<7;i++)local(upper,mats.wood,x-1.0,level+.25+i*.28,-1.95,.50,.07,.11);}
 for(let z=-2.6;z<3.8;z+=.55)local(upper,mats.wood,3.05,level+.45,z,.07,.9,.07);local(upper,mats.wood,3.05,level+.94,.55,.10,.10,6.6);
 // Straight staircase rises northwards, with a landing at the top.
 for(let i=0;i<15;i++){const z=3.25-i*.43,y=(i+1)*level/15;local(house,mats.wood,4.05,y-.10,z,1.55,.20,.46);}
 // Open stairwell, no obstructing solid partition.
 // Open lower approach and upper landing. Balusters share one geometry/material batch.
 for(let i=0;i<15;i++){const z=3.25-i*.43,y=(i+1)*level/15;local(house,mats.wood,3.29,y+.43,z,.065,.86,.065);local(house,mats.wood,3.29,y+.84,z,.105,.10,.46);}
 local(upper,mats.floor,4.05,level-.08,-3.15,1.65,.18,1.7);
 // Pitched roof, eaves, chimney and shutter frames.
 for(const side of [-1,1])part(house,box,mats.roof,hx+side*2.7,7.05,hz,5.9,.18,8.8,0,0,-side*.37);
 local(house,mats.stone,2,7.25,-2,.75,2,.75);
 for(const y of [1.65,4.65])for(const x of [-3.1,3.1]){const q=y>3?upper:house;for(const dx of [-.72,.72])local(q,mats.wood,x+dx,y,4.03,.12,1.40,.20);for(const dy of [-.64,.64])local(q,mats.wood,x,y+dy,4.03,1.55,.12,.20);local(q,mats.wood,x,y,4.03,.055,1.22,.10);local(q,mats.wood,x,y,4.03,1.32,.055,.10);local(q,mats.glass,x,y,4.03,1.34,1.18,.025);local(q,mats.wood,x,y-.71,4.08,1.7,.12,.36);}
 local(house,mats.wood,0,2.75,4.75,3.5,.15,1.65);for(const x of [-1.55,1.55])local(house,mats.wood,x,1.3,5.35,.17,2.6,.17,true);
 local(house,mats.wood,-1.25,.55,4.65,.65,1.1,.65,true);
 // Furniture: kitchen left, downstairs bathroom right, bedrooms upstairs.
 local(house,mats.wood,-3.65,.46,-2.9,2.1,.92,.75,true);
 local(house,mats.stone,-3.65,.97,-2.9,2.15,.12,.8);local(house,mats.iron,-3.65,1.035,-2.9,.70,.025,.46);for(const d of [-1,1]){local(house,mats.iron,-3.65+d*.37,1.08,-2.9,.065,.13,.55);local(house,mats.iron,-3.65,1.08,-2.9+d*.26,.78,.13,.05);}local(house,mats.iron,-3.65,1.38,-3.07,.06,.06,.28);
 part(house,cyl,mats.iron,hx-3.65,1.22,hz-3.18,.035,.35,.035);
 local(house,mats.wood,-3.5,.40,1.9,1.25,.8,.8,true);
 local(house,mats.stone,2.7,.35,-2.8,1.15,.7,1.7,true);local(house,mats.iron,2.7,.69,-2.8,.85,.025,1.38);for(const d of [-1,1]){local(house,mats.stone,2.7+d*.5,.79,-2.8,.14,.23,1.7);local(house,mats.stone,2.7,.79,-2.8+d*.78,1.1,.23,.14);}
 local(house,mats.stone,2.65,.45,.0,.55,.9,.55,true);
 // Abandoned interior: framed doors, skirting, beams, worn furniture and clutter.
 for(const y of [0,level]){const q=y?upper:house;for(const x of [-4.78,4.78])local(q,mats.wood,x,y+.17,0,.12,.28,7.6);local(q,mats.wood,0,y+.17,-3.78,9.5,.28,.12);for(const x of [-1.6,1.6]){for(const z of [.63,2.25])local(q,mats.wood,x,y+1.12,z,.24,2.24,.11);local(q,mats.wood,x,y+2.25,1.44,.24,.14,1.7);}}
 for(let z=-3;z<=3;z+=1.5)local(house,mats.wood,-2.5,2.82,z,4.8,.18,.17);
 // Kitchen table and chairs, cupboards, shelves, old dishes, pots and jars.
 local(house,mats.wood,-3.85,.84,-.35,1.15,.13,.85,true);
 for(const dx of [-.54,.54])for(const dz of [-.35,.35])local(house,mats.wood,-3.85+dx*.85,.41,-.35+dz,.10,.82,.10);
 for(const z of [-1.0,1.0]){local(house,mats.wood,-3.65,.46,z,.48,.12,.47);local(house,mats.wood,-3.65,.83,z+(z<0?-.2:.2),.48,.68,.09);for(const dx of [-.17,.17])for(const dz of [-.17,.17])local(house,mats.wood,-3.65+dx,.22,z+dz,.055,.44,.055);}
 for(const y of [1.65,2.15]){local(house,mats.wood,-4.65,y,-2.25,.48,.10,2.2);for(let i=0;i<5;i++)part(house,cyl,i%2?mats.iron:mats.stone,hx-4.65,y+.17,hz-3.1+i*.36,.11,.25,.11);}
 for(let i=0;i<3;i++)part(house,cyl,mats.stone,hx-3.65+i*.23,.94,hz+.05,.16,.035,.16);
 local(house,mats.wood,-3.65,1.43,-3.52,2.15,.85,.35);for(let i=0;i<3;i++){local(house,mats.wood,-4.34+i*.69,1.43,-3.32,.62,.76,.045);local(house,mats.iron,-4.1+i*.69,1.43,-3.28,.045,.13,.045);}
 // Entry coat rack and crooked pictures, dusty rug and boxes.
 local(house,mats.cloth,0,.108,2.4,1.45,.025,1.6);local(house,mats.wood,.95,1.45,3.7,.32,1.8,.12);for(let i=0;i<3;i++)local(house,mats.iron,.95,1.75+i*.25,3.61,.12,.06,.16);
 local(house,mats.wood,-.85,1.7,-3.74,.65,.82,.08);local(house,mats.cloth,-.85,1.7,-3.68,.54,.70,.025);
 // Bathroom: enamel tub, plumbing, towel rail and broken mirror.
 local(house,mats.iron,2.72,.80,-3.4,.055,.60,.055);local(house,mats.iron,2.72,1.06,-3.23,.055,.055,.33);local(house,mats.wood,2.7,1.85,-3.72,.72,.95,.10);local(house,mats.glass,2.7,1.85,-3.65,.60,.82,.025);local(house,mats.cloth,2.05,1.2,-1.1,.20,.63,.40);
 // Bedroom desks, bedside lamps (off), headboards and wardrobes.
 for(const x of [-3.25,2.7]){local(upper,mats.wood,x,level+1.05,-3.5,1.55,1.2,.15);local(upper,mats.wood,x-.9,level+.42,-1.7,.45,.84,.45,true,level);part(upper,cyl,mats.iron,hx+x-.9,level+.98,hz-1.7,.04,.26,.04);part(upper,cyl,mats.cloth,hx+x-.9,level+1.17,hz-1.7,.18,.22,.18);local(upper,mats.wood,x,level+1.14,3.46,1.4,2.28,.65,true,level);for(const dx of [-.32,.32])local(upper,mats.iron,x+dx,level+1.15,3.10,.055,.17,.055);local(upper,mats.cloth,x,level+.026,.15,1.3,.028,1.75);}
 // Wall damp patches and scattered litter, batched and non-colliding.
 for(let i=0;i<18;i++){const z=-3.3+rand()*6.6;local(house,mats.damp,-4.855,.3+rand()*1.25,z,.012,.2+rand()*.65,.2+rand()*.7);local(upper,mats.damp,-4.855,level+.3+rand()*1.25,z,.012,.2+rand()*.65,.2+rand()*.7);}
 for(let i=0;i<16;i++){const x=-4.5+rand()*8.8,z=-3.4+rand()*6.8;part(house,box,mats.rag,hx+x,.106,hz+z,.10+rand()*.16,.015,.15,0,rand()*6.28);}
 for(const x of [-3.25,2.7]){local(upper,mats.wood,x,level+.35,-2.45,1.45,.7,2.1,true,level);local(upper,mats.cloth,x,level+.78,-2.45,1.4,.23,1.95);local(upper,mats.cloth,x,level+.94,-3.12,1.15,.16,.50);local(upper,mats.wood,x,level+.62,1.8,1.35,1.24,.6,true,level);}
 // Derelict carriage with upholstered bench and four wheels.
 const cx=34,cz=25.7;B(outside,mats.carriage,cx,.8,cz,2.6,.6,1.5,true);B(outside,mats.velvet,cx,1.25,cz+.38,1.95,.35,.65);B(outside,mats.velvet,cx,1.68,cz+.68,1.95,.8,.22);for(const dx of [-1,1])for(const dz of [-.85,.85]){part(outside,wheel,mats.iron,cx+dx*1.03,.65,cz+dz,.65,.65,.65);for(let i=0;i<8;i++)part(outside,box,mats.wood,cx+dx*1.03,.65,cz+dz,.055,1.20,.055,0,0,i*Math.PI/4);}
 // Interactive 3D props (not billboards).
 function item(id,x,y,z,build){const g=new T.Group();g.position.set(x,y,z);root.add(g);build(g);items[id]={g,x,y,z};}
 function p(g,geo,mat,x,y,z,sx,sy,sz,rx=0,rz=0){const m=mesh(g,geo,mat,x,y,z,sx,sy,sz);m.rotation.set(rx,0,rz);return m;}
 item('lanterna',cx,1.55,cz, g=>{p(g,cyl,mats.iron,0,-.17,0,.18,.1,.18);p(g,cyl,mats.glass,0,.04,0,.12,.33,.12);p(g,cyl,mats.iron,0,.24,0,.16,.10,.16);p(g,wheel,mats.iron,0,.30,0,.12,.17,.12);});
 item('fiammiferi',hx-1.25,1.18,hz+4.65,g=>p(g,box,mats.matches,0,0,0,.18,.055,.12));
 item('tenaglie',hx-3.25,level+1.27,hz+1.8,g=>{for(const d of [-1,1]){p(g,box,mats.iron,d*.055,0,0,.055,.35,.045,0,d*.27);p(g,box,mats.wood,d*.11,-.16,0,.07,.22,.07,0,d*.27);}p(g,cyl,mats.iron,0,.12,0,.06,.045,.06,Math.PI/2);});
 item('straccio',hx+2.7,level+1.27,hz+1.8,g=>{p(g,box,mats.rag,0,0,0,.37,.09,.28,0,.13);});
 item('innaffiatoio',hx+2.7,.96,hz-2.8,g=>{p(g,cyl,mats.iron,0,0,0,.18,.35,.18);p(g,wheel,mats.iron,.15,.13,0,.16,.20,.16);p(g,cyl,mats.iron,-.25,.12,0,.045,.44,.045,0,-.85);});
 for(const b of batches.values()){const m=new T.InstancedMesh(b.geo,b.mat,b.matrices.length);b.matrices.forEach((v,i)=>m.setMatrixAt(i,v));m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();b.parent.add(m);}
 const light=new T.PointLight(0xffbd73,0,7,2);scene.add(light);
 const drawer=new T.Group();drawer.position.set(hx-3.65,.68,hz-2.45);house.add(drawer);
 function dp(mat,x,y,z,w,h,d){return mesh(drawer,box,mat,x,y,z,w,h,d);}
 dp(mats.wood,0,0,0,.62,.045,.36);dp(mats.wood,0,.10,.19,.68,.22,.07);for(const d of [-1,1])dp(mats.wood,d*.29,.09,0,.04,.18,.36);dp(mats.wood,0,.09,-.17,.60,.18,.04);dp(mats.iron,0,.11,.25,.19,.045,.065);
 function sign(label,x,y,z,ry=0){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle='#392b20';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#ac9469';ctx.lineWidth=7;ctx.strokeRect(7,7,498,114);ctx.fillStyle='#f0dfb6';ctx.font='bold 54px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,64);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const p=mesh(house,new T.PlaneGeometry(1.05,.26),new T.MeshBasicMaterial({map:tex}),x,y,z);p.rotation.y=ry;}
 sign('CUCINA ←',hx-.6,1.95,hz+2.7);sign('BAGNO →',hx+.6,1.95,hz+2.7);sign('SCALE →',hx+2.0,2.15,hz+3.5);
 const porchLight=new T.PointLight(0xd0d8ec,0,9,2);porchLight.position.set(hx,2.8,hz+5);scene.add(porchLight);
 const kitchenLight=new T.PointLight(0xffd5a0,0,5.2,2);kitchenLight.position.set(hx-3.5,2.5,hz-.3);scene.add(kitchenLight);
 const entryLight=new T.PointLight(0xb7c9dc,0,4.5,2);entryLight.position.set(hx,2.1,hz+3);scene.add(entryLight);
 const lampShade=new T.MeshStandardMaterial({color:0x706045,roughness:.8,emissive:0xffba70,emissiveIntensity:.35});mesh(house,new T.CylinderGeometry(.13,.25,.2,12),lampShade,hx-3.5,2.58,hz-.3);
 function inside(x,z){return Math.abs(x-hx)<4.88&&Math.abs(z-hz)<3.88;}
 function stair(x,z){return x>hx+3.26&&x<hx+4.84&&z<hz+3.5&&z>hz-3.45;}
 function blocked(x,z){if(Math.abs(x-29)<.45&&z>=-32.5&&z<=30.5)return true;if(Math.abs(z+32)<.45&&Math.abs(x)<29)return true;if(Math.abs(z-30)<.45&&Math.abs(x)<29&&!(state.gate&&Math.abs(x)<2.12))return true;if(stair(x,z)&&!state.lit&&z<hz+2.65)return true;if(rig.position.y>1.65&&x>hx+3.12&&z>hz-2.7&&z<hz+3.5&&!stair(x,z))return true;for(const t of trees)if(Math.hypot(x-t.x,z-t.z)<t.r)return true;for(const c of colliders)if(Math.abs(rig.position.y-c.floor)<1.55&&Math.abs(x-c.x)<c.w+.16&&Math.abs(z-c.z)<c.d+.16)return true;return false;}
 function floor(x,z,base){if(!inside(x,z))return base;if(stair(x,z))return Math.max(.10,Math.min(state.lit?level:.35,(hz+3.5-z)/6.7*level));return rig.position.y>1.65?level:.10;}
 function target(){const {x,y,z}=rig.position;const near=(a,b,c,r=1.65)=>Math.hypot(x-a,z-b)<r&&Math.abs(y-c)<1.6;
 for(const [id,it] of Object.entries(items))if(!state[id]&&near(it.x,it.z,id==='tenaglie'||id==='straccio'?level:0)){return {label:'Raccogli '+id+' — E / grilletto VR / tocca',action:()=>{state[id]=true;it.g.visible=false;dirty();}};}
 if(state.lanterna&&state.fiammiferi&&!state.lit)return {label:'Accendi la lanterna — E / grilletto VR / tocca',action:()=>{state.lit=true;dirty();}};
 if((stair(x,z)||Math.abs(x-(hx+4.05))<1.1&&Math.abs(z-(hz+3.55))<1.1)&&!state.lit)return {label:state.lanterna?'È troppo buio. Accendi la lanterna.':'È troppo buio. Trova la lanterna.'};
 if(near(hx-3.65,hz-2.45,0,1.35)&&(!state.innaffiatoio||state.water))return {label:(state.drawer?'Chiudi':'Apri')+' il cassetto — E / grilletto VR / tocca',action:()=>{state.drawer=!state.drawer;dirty();}};
 if(state.innaffiatoio&&!state.water&&near(hx-3.65,hz-2.9,0))return {label:'Riempi innaffiatoio al lavandino — E',action:()=>{state.water=true;dirty();}};
 if(Math.hypot(x,z-29.7)<2&&!state.gate&&state.tenaglie)return {label:'Taglia il lucchetto con le tenaglie — E',action:()=>{state.gate=true;dirty();}};
 return null;}
 function update(time){const {x,y,z}=rig.position;outside.visible=x>12;house.visible=x>22;upper.visible=x>22;const nearHouse=Math.hypot(x-hx,z-hz)<12; kitchenLight.intensity=nearHouse&&y<1.4?28:0;entryLight.intensity=nearHouse&&y<1.4?12:0;porchLight.intensity=nearHouse&&y<1.4?16:0;drawer.position.z=T.MathUtils.lerp(drawer.position.z,hz-2.45+(state.drawer?.42:0),.16);light.position.set(x+.25,y+1.45,z+.15);light.intensity=state.lit?15+Math.sin(time*.008)*.7:0;for(const [id,it] of Object.entries(items))it.g.visible=!state[id]&&x>20;}
 function restore(v){for(const k of Object.keys(state))state[k]=!!v?.[k];dirty();}
 return {state,blocked,floor,target,update,inside,restore};
}
