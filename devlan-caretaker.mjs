// DevLAN: external woodland and two-storey caretaker house.
export function createCaretaker({T,scene,rig,mode,treeGeos,treeBark,leafMap,leafGeo,treeClock,materials,dirty}){
 const root=new T.Group(),outside=new T.Group(),house=new T.Group(),upper=new T.Group();scene.add(root);root.add(outside,house,upper);
 const state={lanterna:false,fiammiferi:false,tenaglie:false,straccio:false,innaffiatoio:false,lit:false,water:false,gate:false,drawer:false,coachOpen:false};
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
 for(let i=0;i<count;i++){const x=31+rand()*23,z=-20+rand()*61;if(Math.abs(x-34)<3.6&&Math.abs(z-25.7)<3.2||Math.abs(x-hx)<6&&Math.abs(z-hz)<6||Math.abs(z-24)<2.1&&x<43||Math.abs(x-40)<2&&z>21||Math.abs(z-33)<2)continue;const k=.75+rand()*.65,green=i%3!==0;trees.push({x,z,r:.45*k});const close=z>5&&z<32&&x<49;part(outside,close?treeGeos[i%treeGeos.length]:trunk,treeBark,x,close?0:3*k,z,close?k:.28*k,close?k:6*k,close?k:.28*k,0,rand()*6.28);
 if(green){if(!close){part(outside,distant,foliage,x,5*k,z,1.9*k,4*k,1.9*k);continue;}for(let j=0;j<(mode==='pc'?95:58);j++){const a=j*2.399,r=(.5+rand()*1.8)*k;part(outside,leafGeo,foliage,x+Math.cos(a)*r,(4.1+rand()*2.9)*k,z+Math.sin(a)*r,.65*k,.65*k,.65*k,rand()*3,rand()*6.28,rand()*3);}}}
 // Ground and first floor: door openings, hall, kitchen and bathroom.
 local(house,mats.floor,0,.03,0,10,.12,8);
 for(const y of [0,level]){const p=y?upper:house;wall(p,-5,0,.22,8,y);wall(p,5,0,.22,8,y);wall(p,0,-4,10,.22,y);if(y){for(const x of [-3.1,3.1]){local(p,mats.wall,x,y+.55,4,1.55,1.10,.22,true,y);local(p,mats.wall,x,y+2.67,4,1.55,.66,.22,true,y);colliders.push({x:hx+x,z:hz+4,w:.775,d:.15,floor:y});}for(const [x,w] of [[-4.45,1.10],[0,4.65],[4.45,1.10]])wall(p,x,4,w,.22,y);}else{wall(p,-3,4,4,.22,y);wall(p,3,4,4,.22,y);}}
 // Lower partitions with doors at z=0.8.
 for(const x of [-1.6,1.6]){wall(house,x,-2.05,.16,3.9);wall(house,x,3.65,.16,.7);}
 // Central freestanding staircase: 16 risers, clear landing, continuous U-shaped hall.
 local(upper,mats.floor,-3.05,level-.09,0,3.9,.18,8);
 local(upper,mats.floor,3.05,level-.09,0,3.9,.18,8);
 local(upper,mats.floor,0,level-.09,-2.85,2.2,.18,2.3);
 local(upper,mats.floor,0,level-.09,3.7,2.2,.18,.6);
 // Bedroom doors open directly from the wide rear landing.
 for(const x of [-1.6,1.6]){wall(upper,x,.9,.18,5.9,level);wall(upper,x,-3.85,.18,.3,level);local(upper,mats.wall,x,level+2.65,-2.9,.18,.7,1.65);}
 const stairStart=3.25,stairEnd=-1.85,stepDepth=(stairStart-stairEnd)/16;
 for(let i=0;i<16;i++){const z=stairStart-(i+.5)*stepDepth,y=(i+1)*level/16;local(house,mats.wood,0,y/2,z,1.8,y,stepDepth+.008);for(const d of [-1,1])local(house,mats.wood,d*.84,y+.43,z,.065,.86,.065);}
 for(const d of [-1,1]){part(house,box,mats.wood,hx+d*.84,2.40,hz+.7,.11,.11,Math.hypot(5.1,3),-.532,0,0);for(let z=-1.65;z<3.35;z+=.45)local(upper,mats.wood,d*1.04,level+.45,z,.07,.9,.07);local(upper,mats.wood,d*1.04,level+.94,.85,.10,.10,5.15);}
 local(upper,mats.wood,0,level+3.05,0,10,.16,8);
 for(let z=-3.5;z<4;z+=1.1)local(upper,mats.wood,0,level+2.86,z,9.7,.20,.14);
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
 for(const y of [0,level]){const q=y?upper:house;for(const x of [-4.78,4.78])local(q,mats.wood,x,y+.17,0,.12,.28,7.6);local(q,mats.wood,0,y+.17,-3.78,9.5,.28,.12);for(const x of [-1.6,1.6]){for(const z of (y?[-3.65,-2.15]:[.63,2.25]))local(q,mats.wood,x,y+1.12,z,.24,2.24,.11);local(q,mats.wood,x,y+2.25,y?-2.9:1.44,.24,.14,y?1.65:1.7);}}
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
 for(const x of [-3.45,3.45]){local(upper,mats.wood,x,level+1.05,-1.75,1.55,1.2,.15);local(upper,mats.wood,x+(x<0?-.75:.75),level+.42,-1.7,.45,.84,.45,true,level);part(upper,cyl,mats.iron,hx+x+(x<0?-.75:.75),level+.98,hz-1.7,.04,.26,.04);part(upper,cyl,mats.cloth,hx+x+(x<0?-.75:.75),level+1.17,hz-1.7,.18,.22,.18);local(upper,mats.wood,x,level+1.14,3.46,1.4,2.28,.65,true,level);for(const dx of [-.32,.32])local(upper,mats.iron,x+dx,level+1.15,3.10,.055,.17,.055);local(upper,mats.cloth,x,level+.026,.15,1.3,.028,1.75);}
 // Wall damp patches and scattered litter, batched and non-colliding.
 for(let i=0;i<16;i++){const x=-4.5+rand()*8.8,z=-3.4+rand()*6.8;part(house,box,mats.rag,hx+x,.106,hz+z,.10+rand()*.16,.015,.15,0,rand()*6.28);}
 for(const x of [-3.45,3.45]){local(upper,mats.wood,x,level+.35,-.65,1.45,.7,2.1,true,level);local(upper,mats.cloth,x,level+.78,-.65,1.4,.23,1.95);local(upper,mats.cloth,x,level+.94,-1.32,1.15,.16,.50);local(upper,mats.wood,x,level+.62,1.8,1.35,1.24,.6,true,level);}
 // Enclosed Victorian carriage with side doorway, step and interior bench.
 const cx=34,cz=25.7;
 const carriage=new T.Group();outside.add(carriage);
 const leather=mats.velvet, trim=mats.iron;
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
 B(carriage,mats.velvet,cx,1.32,cz-.43,2.6,.24,.65);B(carriage,mats.velvet,cx,1.74,cz-.72,2.6,.75,.22);
 for(let i=0;i<7;i++)B(carriage,leather,cx-1.1+i*.36,1.74,cz-.58,.32,.66,.07);
 B(carriage,mats.iron,cx,.42,cz+1.17,1.35,.12,.43);
 B(carriage,mats.wood,cx,.73,cz+1.04,1.35,.12,.35);
 for(const d of [-1,1]){B(carriage,trim,cx+d*.55,.60,cz+1.07,.05,.48,.06);}
 for(const dx of [-1,1])for(const dz of [-1.03,1.03]){part(carriage,wheel,trim,cx+dx*1.15,.66,cz+dz,.66,.66,.66);part(carriage,cyl,trim,cx+dx*1.15,.66,cz+dz,.12,.23,.12,Math.PI/2);for(let i=0;i<10;i++)part(carriage,box,mats.wood,cx+dx*1.15,.66,cz+dz,.055,1.22,.055,0,0,i*Math.PI/5);}
 // A real hinged carriage door, with glass and handle.
 const coachDoor=new T.Group();coachDoor.position.set(cx-.75,1.13,cz+.92);outside.add(coachDoor);
 function doorPart(mat,x,y,z,w,h,d){return mesh(coachDoor,box,mat,x,y,z,w,h,d);}
 doorPart(mats.carriage,.75,.35,0,1.48,.70,.11);doorPart(mats.glass,.75,1.07,0,1.26,.66,.035);
 for(const x of [.06,1.44])doorPart(mats.wood,x,.94,0,.12,1.52,.12);doorPart(mats.wood,.75,1.43,0,1.5,.12,.12);doorPart(trim,1.24,.65,.085,.16,.06,.10);
 // Interactive 3D props (not billboards).
 function item(id,x,y,z,build){const g=new T.Group();g.position.set(x,y,z);root.add(g);build(g);items[id]={g,x,y,z};}
 function p(g,geo,mat,x,y,z,sx,sy,sz,rx=0,rz=0){const m=mesh(g,geo,mat,x,y,z,sx,sy,sz);m.rotation.set(rx,0,rz);return m;}
 // Lantern is a fully three-dimensional candle lantern with open cage and clear glass.
 const lanternGlass=new T.MeshPhysicalMaterial({color:0xb8c1be,transparent:true,opacity:.14,roughness:.16,metalness:0,depthWrite:false,side:T.DoubleSide});
 const candleWax=new T.MeshStandardMaterial({color:0xe4cfa1,roughness:.83});
 const flameMat=new T.MeshBasicMaterial({color:0xffae35,transparent:true,opacity:.94});
 const flameCore=new T.MeshBasicMaterial({color:0xfff2c0});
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
 const flame=p(g,new T.SphereGeometry(1,12,10),flameMat,0,.10,0,.022,.059,.022);const core=p(g,new T.SphereGeometry(1,10,8),flameCore,0,.084,0,.010,.030,.010);flame.visible=core.visible=false;flames.push({g,flame,core});}
 item('lanterna',cx,1.29,cz+.05,buildLantern);
 const carriedLantern=new T.Group();rig.add(carriedLantern);buildLantern(carriedLantern);carriedLantern.position.set(.42,1.18,-.70);carriedLantern.visible=false;
 // Physical pickup props: printed matchbox, forged pincers, draped fabric.
 const cardboard=new T.MeshStandardMaterial({color:0x9a7446,roughness:.92});
 const striker=new T.MeshStandardMaterial({color:0x482b20,roughness:1});
 const matchWood=new T.MeshStandardMaterial({color:0xb99158,roughness:.9});
 const matchRed=new T.MeshStandardMaterial({color:0x852526,roughness:.9});
 const labelCanvas=document.createElement('canvas');labelCanvas.width=512;labelCanvas.height=320;const lc=labelCanvas.getContext('2d');lc.fillStyle='#bd9a65';lc.fillRect(0,0,512,320);lc.strokeStyle='#78382a';lc.lineWidth=8;lc.strokeRect(12,12,488,296);lc.lineWidth=3;lc.strokeRect(25,25,462,270);lc.fillStyle='#712e22';lc.textAlign='center';lc.font='bold 54px Georgia';lc.fillText('FIAMMIFERI',256,180);lc.font='28px Georgia';lc.fillText('◆  DI SICUREZZA  ◆',256,232);for(let i=0;i<6500;i++){lc.fillStyle=i%2?'#53361a12':'#fff0bb20';lc.fillRect(rand()*512,rand()*320,1+rand()*3,1+rand()*3);}const labelMap=new T.CanvasTexture(labelCanvas);labelMap.colorSpace=T.SRGBColorSpace;const matchLabel=new T.MeshStandardMaterial({map:labelMap,roughness:.95});
 item('fiammiferi',hx-1.25,1.14,hz+4.65,g=>{g.rotation.y=.27;p(g,box,cardboard,0,0,0,.19,.055,.12);p(g,box,matchLabel,0,.029,0,.19,.003,.12);p(g,box,striker,0,0,.061,.18,.041,.002);p(g,box,cardboard,.099,-.003,0,.014,.045,.103);for(let i=0;i<2;i++){const z=.075+i*.022;p(g,box,matchWood,0,-.021,z,.14,.006,.006,0,.02);p(g,new T.SphereGeometry(1,10,8),matchRed,.069,-.021,z,.010,.008,.008);}});
 const handleGeo=new T.CapsuleGeometry(.024,.20,4,10);
 const jawGeo=new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.052,0,0),new T.Vector3(-.080,.055,0),new T.Vector3(-.060,.105,0),new T.Vector3(-.012,.12,0)]),12,.018,8,false);
 item('tenaglie',hx-3.45,level+1.27,hz+1.8,g=>{g.rotation.x=-Math.PI/2;g.rotation.z=.38;for(const d of [-1,1]){p(g,handleGeo,mats.wood,d*.088,-.22,0,1,1,1,0,d*.27);p(g,box,mats.iron,d*.053,-.08,0,.035,.23,.033,0,d*.30);const jaw=p(g,jawGeo,mats.iron,0,.025,0,d,1,1);if(d<0)jaw.material=mats.iron;}p(g,cyl,mats.iron,0,.02,0,.053,.036,.053,Math.PI/2);p(g,cyl,mats.iron,0,.02,.025,.023,.014,.023,Math.PI/2);});
 const clothMat=mats.rag.clone();clothMat.side=T.DoubleSide;clothMat.roughness=1;
 const ragGeo=new T.PlaneGeometry(.42,.34,40,32);const rp=ragGeo.attributes.position;for(let i=0;i<rp.count;i++){const x=rp.getX(i),z=rp.getY(i),u=x/.21,v=z/.17;const edge=Math.max(Math.abs(u),Math.abs(v));const fold=.032*Math.sin(x*37+Math.sin(z*16)*1.3)+.018*Math.cos(z*29-x*11);rp.setXYZ(i,x*(1+.07*Math.sin(z*75)*edge**5),.035+.035*Math.exp(-((x+.05)**2+z*z)*42)+fold,z*(1+.055*Math.cos(x*83)*edge**6));}ragGeo.computeVertexNormals();
 item('straccio',hx+3.45,level+1.255,hz+1.8,g=>{g.rotation.y=-.25;p(g,ragGeo,clothMat,0,0,0,1,1,1);const threadGeo=new T.CylinderGeometry(.0007,.001,1,4);for(let i=0;i<20;i++){const x=-.19+i*.019;const z=.17+rand()*.015;p(g,threadGeo,clothMat,x,.024,z,.9,.025+rand()*.018,.9,Math.PI/2,.12*Math.sin(i));}});
 item('innaffiatoio',hx+2.7,.96,hz-2.8,g=>{p(g,cyl,mats.iron,0,0,0,.18,.35,.18);p(g,wheel,mats.iron,.15,.13,0,.16,.20,.16);p(g,cyl,mats.iron,-.25,.12,0,.045,.44,.045,0,-.85);});
 for(const b of batches.values()){const m=new T.InstancedMesh(b.geo,b.mat,b.matrices.length);b.matrices.forEach((v,i)=>m.setMatrixAt(i,v));m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();b.parent.add(m);}
 const light=new T.PointLight(0xffbd73,0,7,2);scene.add(light);
 const drawer=new T.Group();drawer.position.set(hx-3.65,.68,hz-2.45);house.add(drawer);
 function dp(mat,x,y,z,w,h,d){return mesh(drawer,box,mat,x,y,z,w,h,d);}
 dp(mats.wood,0,0,0,.62,.045,.36);dp(mats.wood,0,.10,.19,.68,.22,.07);for(const d of [-1,1])dp(mats.wood,d*.29,.09,0,.04,.18,.36);dp(mats.wood,0,.09,-.17,.60,.18,.04);dp(mats.iron,0,.11,.25,.19,.045,.065);
 function sign(label,x,y,z,ry=0){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle='#392b20';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#ac9469';ctx.lineWidth=7;ctx.strokeRect(7,7,498,114);ctx.fillStyle='#f0dfb6';ctx.font='bold 54px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,64);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const p=mesh(house,new T.PlaneGeometry(1.05,.26),new T.MeshBasicMaterial({map:tex}),x,y,z);p.rotation.y=ry;}
 sign('CUCINA ←',hx-.6,1.95,hz+2.7);sign('BAGNO →',hx+.6,1.95,hz+2.7);sign('SCALE ↑',hx,2.15,hz+3.5);
 const porchLight=new T.PointLight(0xd0d8ec,0,9,2);porchLight.position.set(hx,2.8,hz+5);scene.add(porchLight);
 const kitchenLight=new T.PointLight(0xffd5a0,0,5.2,2);kitchenLight.position.set(hx-3.5,2.5,hz-.3);scene.add(kitchenLight);
 const entryLight=new T.PointLight(0xb7c9dc,0,4.5,2);entryLight.position.set(hx,2.1,hz+3);scene.add(entryLight);
 const lampShade=new T.MeshStandardMaterial({color:0x706045,roughness:.8,emissive:0xffba70,emissiveIntensity:.35});mesh(house,new T.CylinderGeometry(.13,.25,.2,12),lampShade,hx-3.5,2.58,hz-.3);
 function inside(x,z){return Math.abs(x-hx)<4.88&&Math.abs(z-hz)<3.88;}
 function stair(x,z){return Math.abs(x-hx)<.92&&z<=hz+3.25&&z>=hz-1.85;}
 function blocked(x,z){if(Math.abs(x-29)<.45&&z>=-32.5&&z<=30.5)return true;if(Math.abs(z+32)<.45&&Math.abs(x)<29)return true;if(Math.abs(z-30)<.45&&Math.abs(x)<29&&!(state.gate&&Math.abs(x)<2.12))return true;if(stair(x,z)&&!state.lit&&z<hz+2.5)return true;
 if(rig.position.y>.38&&rig.position.y<2.8&&Math.abs(z-hz-.7)<2.55&&Math.abs(x-hx)>.76&&Math.abs(x-hx)<1.22)return true;
 if(rig.position.y>2.65&&Math.abs(z-hz-.7)<2.55&&Math.abs(x-hx)>.88&&Math.abs(x-hx)<1.24)return true;
 if(Math.abs(x-cx)<1.68&&Math.abs(z-cz)<.98){if(!state.coachOpen||Math.abs(x-cx)>.65)return true;}
 for(const t of trees)if(Math.hypot(x-t.x,z-t.z)<t.r)return true;for(const c of colliders)if(Math.abs(rig.position.y-c.floor)<1.55&&Math.abs(x-c.x)<c.w+.16&&Math.abs(z-c.z)<c.d+.16)return true;return false;}
 function floor(x,z,base){if(!inside(x,z)){if(state.coachOpen&&Math.abs(x-cx)<.72&&Math.abs(z-cz)<1.12)return 1.10;if(state.coachOpen&&Math.abs(x-cx)<.72&&z>cz+1.12&&z<cz+1.42)return .48;return base;}if(stair(x,z))return Math.max(.10,Math.min(state.lit?level:.35,(hz+3.25-z)/5.1*level));return rig.position.y>2.6?level:.10;}
 function target(){const {x,y,z}=rig.position;const near=(a,b,c,r=1.65)=>Math.hypot(x-a,z-b)<r&&Math.abs(y-c)<1.6;
 if(near(cx,cz+1.4,0,1.6)&&!state.coachOpen)return {label:'Apri lo sportello della carrozza — E',action:()=>{state.coachOpen=true;dirty();}};
 for(const [id,it] of Object.entries(items))if(!state[id]&&(id!=='lanterna'||state.coachOpen)&&(id!=='tenaglie'&&id!=='straccio'||state.lit&&y>2.6)&&near(it.x,it.z,id==='tenaglie'||id==='straccio'?level:0)){return {label:'Raccogli '+id+' — E / grilletto VR / tocca',action:()=>{state[id]=true;it.g.visible=false;dirty();}};}
 if(state.lanterna&&state.fiammiferi&&!state.lit)return {label:'Accendi la lanterna — E / grilletto VR / tocca',action:()=>{state.lit=true;dirty();}};
 if((stair(x,z)||Math.abs(x-hx)<1.1&&Math.abs(z-(hz+3.55))<1.1)&&!state.lit)return {label:state.lanterna?'È troppo buio. Accendi la lanterna.':'È troppo buio. Trova la lanterna.'};
 if(near(hx-3.65,hz-2.45,0,1.35)&&(!state.innaffiatoio||state.water))return {label:(state.drawer?'Chiudi':'Apri')+' il cassetto — E / grilletto VR / tocca',action:()=>{state.drawer=!state.drawer;dirty();}};
 if(state.innaffiatoio&&!state.water&&near(hx-3.65,hz-2.9,0))return {label:'Riempi innaffiatoio al lavandino — E',action:()=>{state.water=true;dirty();}};
 if(Math.hypot(x,z-29.7)<2&&!state.gate&&state.tenaglie)return {label:'Taglia il lucchetto con le tenaglie — E',action:()=>{state.gate=true;dirty();}};
 return null;}
 function update(time){const {x,y,z}=rig.position;outside.visible=x>12;house.visible=x>22;upper.visible=x>22;const nearHouse=Math.hypot(x-hx,z-hz)<12; kitchenLight.intensity=nearHouse&&y<1.4?28:0;entryLight.intensity=nearHouse&&y<1.4?12:0;porchLight.intensity=nearHouse&&y<1.4?16:0;drawer.position.z=T.MathUtils.lerp(drawer.position.z,hz-2.45+(state.drawer?.42:0),.16);coachDoor.rotation.y=T.MathUtils.lerp(coachDoor.rotation.y,state.coachOpen?-1.5:0,.14);carriedLantern.visible=state.lanterna;const camera=rig.children.find(o=>o.isCamera);if(camera){carriedLantern.position.set(.42,-.45,-.72).applyQuaternion(camera.quaternion).add(camera.position);carriedLantern.quaternion.copy(camera.quaternion);}const lp=new T.Vector3();carriedLantern.getWorldPosition(lp);light.position.copy(lp);for(const f of flames){f.flame.visible=f.core.visible=state.lit&&f.g===carriedLantern;f.flame.scale.y=.059*(1+.12*Math.sin(time*.015));}light.intensity=state.lit?10+Math.sin(time*.008)*.45:0;for(const [id,it] of Object.entries(items))it.g.visible=!state[id]&&x>20;}
 function restore(v){for(const k of Object.keys(state))state[k]=!!v?.[k];dirty();}
 return {state,blocked,floor,target,update,inside,restore};
}
