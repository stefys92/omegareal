// DevLAN: external woodland and two-storey caretaker house.
export function createCaretaker({T,scene,rig,mode,treeGeos,treeBark,leafMap,leafGeo,treeClock,materials,dirty}){
 const root=new T.Group(),outside=new T.Group(),house=new T.Group(),upper=new T.Group();scene.add(root);root.add(outside,house,upper);
 const state={lanterna:false,fiammiferi:false,tenaglie:false,straccio:false,innaffiatoio:false,lit:false,water:false,gate:false};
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
 for(const y of [0,level]){const p=y?upper:house;wall(p,-5,0,.22,8,y);wall(p,5,0,.22,8,y);wall(p,0,-4,10,.22,y);if(y){wall(p,0,4,10,.22,y);}else{wall(p,-3,4,4,.22,y);wall(p,3,4,4,.22,y);}}
 // Lower partitions with doors at z=0.8.
 for(const x of [-1.6,1.6]){wall(house,x,-1.7,.16,4.6);wall(house,x,2.8,.16,2.4);}
 // Upstairs floor cutout over staircase on the east side.
 local(upper,mats.floor,-.9,level-.08,0,8.2,.18,8);local(upper,mats.floor,4.1,level-.08,-2.8,1.8,.18,2.4);
 wall(upper,-1.6,-1.65,.18,4.7,level);wall(upper,-1.6,2.85,.18,2.3,level);
 wall(upper,1.6,-1.65,.18,4.7,level);wall(upper,1.6,2.85,.18,2.3,level);
 // Straight staircase rises northwards, with a landing at the top.
 for(let i=0;i<15;i++){const z=3.25-i*.43,y=(i+1)*level/15;local(house,mats.wood,4.05,y-.10,z,1.55,.20,.46);}
 local(house,mats.wood,3.15,1.5,0,.12,2.8,6.6);
 // Pitched roof, eaves, chimney and shutter frames.
 for(const side of [-1,1])part(house,box,mats.roof,hx+side*2.7,7.05,hz,5.9,.18,8.8,0,0,-side*.37);
 local(house,mats.stone,2,7.25,-2,.75,2,.75);
 for(const y of [1.65,4.65])for(const x of [-3.1,3.1]){local(house,mats.wood,x,y,4.13,1.4,1.4,.15);local(house,mats.glass,x,y,4.22,1.05,1.10,.06);local(house,mats.wood,x,y,4.27,.065,1.12,.08);local(house,mats.wood,x,y,4.27,1.12,.065,.08);}
 local(house,mats.wood,0,2.75,4.75,3.5,.15,1.65);for(const x of [-1.55,1.55])local(house,mats.wood,x,1.3,5.35,.17,2.6,.17,true);
 local(house,mats.wood,-1.25,.55,4.65,.65,1.1,.65,true);
 // Furniture: kitchen left, downstairs bathroom right, bedrooms upstairs.
 local(house,mats.wood,-3.65,.46,-2.9,2.1,.92,.75,true);
 local(house,mats.stone,-3.65,.97,-2.9,2.15,.12,.8);local(house,mats.iron,-3.65,1.035,-2.9,.8,.08,.56);
 part(house,cyl,mats.iron,hx-3.65,1.22,hz-3.18,.035,.35,.035);
 local(house,mats.wood,-3.5,.40,1.9,1.25,.8,.8,true);
 local(house,mats.stone,2.7,.35,-2.8,1.15,.7,1.7,true);local(house,mats.stone,2.7,.78,-2.8,1.1,.12,1.6);
 local(house,mats.stone,2.65,.45,.0,.55,.9,.55,true);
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
 function inside(x,z){return Math.abs(x-hx)<4.88&&Math.abs(z-hz)<3.88;}
 function stair(x,z){return x>hx+3.26&&x<hx+4.84&&z<hz+3.5&&z>hz-3.45;}
 function blocked(x,z){if(Math.abs(x-29)<.45&&z>=-32.5&&z<=30.5)return true;if(Math.abs(z+32)<.45&&Math.abs(x)<29)return true;if(Math.abs(z-30)<.45&&Math.abs(x)<29&&!(state.gate&&Math.abs(x)<2.12))return true;if(stair(x,z)&&!state.lit&&rig.position.y<.3&&z<hz+3.0)return true;for(const t of trees)if(Math.hypot(x-t.x,z-t.z)<t.r)return true;for(const c of colliders)if(Math.abs(rig.position.y-c.floor)<1.55&&Math.abs(x-c.x)<c.w+.16&&Math.abs(z-c.z)<c.d+.16)return true;return false;}
 function floor(x,z,base){if(!inside(x,z))return base;if(stair(x,z))return state.lit?Math.max(0,Math.min(level,(hz+3.5-z)/6.7*level)):0;return rig.position.y>1.65?level:.10;}
 function target(){const {x,y,z}=rig.position;const near=(a,b,c,r=1.65)=>Math.hypot(x-a,z-b)<r&&Math.abs(y-c)<1.6;
 for(const [id,it] of Object.entries(items))if(!state[id]&&near(it.x,it.z,id==='tenaglie'||id==='straccio'?level:0)){return {label:'Raccogli '+id+' — E / grilletto VR / tocca',action:()=>{state[id]=true;it.g.visible=false;dirty();}};}
 if(state.lanterna&&state.fiammiferi&&!state.lit&&near(hx,hz+4,0,3))return {label:'Accendi la lanterna — E / grilletto VR / tocca',action:()=>{state.lit=true;dirty();}};
 if((stair(x,z)||Math.abs(x-(hx+4.05))<1.1&&Math.abs(z-(hz+3.55))<1.1)&&!state.lit)return {label:'Il piano superiore è buio. Accendi la lanterna.'};
 if(state.innaffiatoio&&!state.water&&near(hx-3.65,hz-2.9,0))return {label:'Riempi innaffiatoio al lavandino — E',action:()=>{state.water=true;dirty();}};
 if(Math.hypot(x,z-29.7)<2&&!state.gate&&state.tenaglie)return {label:'Taglia il lucchetto con le tenaglie — E',action:()=>{state.gate=true;dirty();}};
 return null;}
 function update(time){const {x,y,z}=rig.position;outside.visible=x>12;house.visible=x>22;upper.visible=x>22;light.position.set(x+.25,y+1.45,z+.15);light.intensity=state.lit?15+Math.sin(time*.008)*.7:0;for(const [id,it] of Object.entries(items))it.g.visible=!state[id]&&x>20;}
 function restore(v){for(const k of Object.keys(state))state[k]=!!v?.[k];dirty();}
 return {state,blocked,floor,target,update,inside,restore};
}
