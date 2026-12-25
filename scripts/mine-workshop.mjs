// OmegaReal V307. Offline asset build: node scripts/mine-workshop.mjs
// Requires three@0.170 and meshoptimizer@1.1.1, same as build-mine.mjs.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {build} from './build-mine.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const pi=Math.PI,half=pi/2, V=T.Vector3;
const bins=new Map(), tint=new T.Color();
let id;
const asset=name=>{id=name};
const oak='Oak',fe='Iron',rust='Oxide',au='Brass',hide='Leather',linen='Cloth',paint='Enamel',mark='Labels';
const tile={Oak:.78,Iron:.47,Oxide:.42,Brass:.36,Leather:.42,Cloth:.53,Enamel:.38,Flame:1};
const horizontal=[0,0,-half], front=[half,0,0];
const warm=[1,.83,.65],steel=[1.36,1.38,1.4];
function add(m,g,x,y,z,c=1,r=null,uv='auto'){
  if(g.index)g=g.toNonIndexed();
  const {position:p,normal:n,uv:t}=g.attributes;
  const color=new Float32Array(p.count*3),size=tile[m]||1;
  if(Array.isArray(c))tint.setRGB(...c);else tint.setScalar(c);
  for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getY(i),d=p.getZ(i);
    if(uv==='auto'||uv==='across'){
      const j=i-i%3;
      const X=Math.abs(n.getX(j)),Y=Math.abs(n.getY(j)),Z=Math.abs(n.getZ(j));
      const u=X>Y&&X>Z?d:a,v=Y>=X&&Y>=Z?d:b;
      t.setXY(i,(uv==='across'?v:u)/size+(x*.37+z*.51),(uv==='across'?u:v)/size+y*.2);
    }
    const shade=m===mark||m==='Flame'?1:.86+.14*n.getY(i)+.065*Math.abs(n.getX(i));
    tint.toArray(color,i*3);
    for(let k=0;k<3;k++)color[i*3+k]=Math.min(1,color[i*3+k]*shade*.5);
  }
  g.setAttribute('color',new T.BufferAttribute(color,3));
  if(r)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...r)));
  g.translate(x,y,z);
  const key=id+'_'+m;
  if(!bins.has(key))bins.set(key,[]);
  bins.get(key).push(g);
}
function box(m,x,y,z,w,h,d,c=1,b=0,r=null){
  add(m,b?new RoundedBoxGeometry(w,h,d,1,b):new T.BoxGeometry(w,h,d),x,y,z,c,r,m===oak&&w>h?'across':'auto');
}
// Cross sections are radius/height pairs, with a seam on the back of the piece.
function turned(m,x,y,z,profile,c=1,r=null,steps=16,oval=1){
  const g=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),steps,pi);
  const {uv}=g.attributes,scale=tile[m]||.6;
  let length=0,rad=Math.max(...profile.map(a=>a[0]));
  for(let j=0;j<profile.length;j++){
    if(j)length+=Math.hypot(profile[j][0]-profile[j-1][0],profile[j][1]-profile[j-1][1]);
    for(let i=0;i<=steps;i++){
      const k=i*profile.length+j;
      uv.setXY(k,x*1.3+i/steps*2*pi*rad/scale,.21+length/scale);
    }
  }
  g.scale(1,1,oval);add(m,g,x,y,z,c,r,'wrap');
}
function pin(m,x,y,z,rad,len,c=1,r=front,s=8){
  const g=new T.CylinderGeometry(rad,rad,len,s),uv=g.attributes.uv;
  for(let j=0;j<uv.count;j++){
    const side=j<2*(s+1);
    uv.setXY(j,x+.4+uv.getX(j)*(side?2*pi:2)*rad/tile[m],.5+y+uv.getY(j)*(side?len:2*rad)/tile[m]);
  }
  add(m,g,x,y,z,c,r,'wrap');
}
function ring(m,x,y,z,rad,width,c=1,r=null,steps=18){
  const g=new T.TorusGeometry(rad,width,5,steps),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*rad*2*pi/tile[m],uv.getY(i)*width*2*pi/tile[m]+.2);
  add(m,g,x,y,z,c,r,'wrap');
}
function cord(m,pts,rad,c=1,segments=12){
  const path=new T.CatmullRomCurve3(pts.map(p=>new V(...p))),g=new T.TubeGeometry(path,segments,rad,6,false),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*path.getLength()/tile[m],uv.getY(i)*rad*2*pi/tile[m]);
  add(m,g,0,0,0,c,null,'wrap');
}
// 4 x 4 cells in a single canvas. Top row starts at v=1.
function label(x,y,z,w,h,cell,c=1,r=null,circle=false){
  const g=circle?new T.CircleGeometry(w*.5,24):new T.PlaneGeometry(w,h),t=g.attributes.uv;
  for(let i=0;i<t.count;i++){
    const u=.014+t.getX(i)*.972,v=.986-t.getY(i)*.972;
    if(cell>=25){
      const slot=cell-25,index=[6,7,11][Math.floor(slot/2)];
      t.setXY(i,(index%4+u)/4,1-(Math.floor(index/4)+(slot%2+v)/2)/4);
    }else if(cell>=16)t.setXY(i,(2+((cell-16)%3+u)/3)/4,1-(3+(Math.floor((cell-16)/3)+v)/3)/4);
    else t.setXY(i,(cell%4+u)/4,1-(Math.floor(cell/4)+v)/4);
  }
  add(mark,g,x,y,z,c,r,'label');
}
function sweep(m,sections,c=1){
  // Eight sided forgings. Each station is x, centre height, half-height, half-depth.
  const path=[[1,.52],[.66,1],[-.66,1],[-1,.52],[-1,-.52],[-.66,-1],[.66,-1],[1,-.52]];
  const faces=[],uv=[];
  const point=(i,j)=>{const [x,y,a,b]=sections[i],[v,w]=path[j%8];return [x,y+a*v,b*w]};
  function vertex(i,j){faces.push(...point(i,j));uv.push(sections[i][0]/.5,j*.072)}
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<8;j++){
    vertex(i,j);vertex(i,j+1);vertex(i+1,j+1);vertex(i,j);vertex(i+1,j+1);vertex(i+1,j);
  }
  for(const i of [0,sections.length-1])for(let j=1;j<7;j++){
    for(const k of i?[0,j,j+1]:[0,j+1,j]){
      const v=point(i,k);faces.push(...v);uv.push(v[1],v[2]);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(faces,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  add(m,g,0,0,0,c,null,'wrap');
}

asset('Shaft');
turned(oak,0,0,0,[[0,-.68],[.036,-.68],[.047,-.667],[.049,-.632],[.039,-.52],[.033,-.18],[.035,.29],[.041,.51],[.04,.649],[0,.65]],1.37,null,14,.78);
for(const y of [-.61,-.389])pin(au,0,y,0,.045,.009,1.3,null,14);
pin(hide,0,-.5,0,.044,.21,.9,null,14);
for(let k=0;k<7;k++)ring(hide,0,-.587+k*.029,0,.043,.0025,.54,front,14);
asset('Pick');
// Contact point on the negative X tip matches the existing strike animation.
sweep(fe,[[-.591,.447,.003,.003],[-.49,.49,.019,.016],[-.31,.555,.032,.029],[-.13,.584,.045,.043],[-.081,.579,.066,.059],[0,.575,.073,.064],[.077,.579,.066,.059],[.13,.58,.04,.038],[.31,.539,.028,.052],[.46,.473,.016,.083],[.515,.44,.004,.094]],steel);
for(const d of [-1,1])pin(rust,0,.577,d*.061,.024,.009,1.52,front,8);
turned(rust,0,0,0,[[.045,.39],[.053,.397],[.047,.486],[.058,.506],[.045,.526]],1.4,null,14);
for(const y of [.403,.49])pin(au,0,y,0,.054,.011,1.23,null,14);
asset('Crate');
for(const s of [-1,1]){
  for(const z of [-.365,.365]){
    box(oak,s*.369,.515,z,.106,1.032,.121,.81,.005);
    for(const h of [.134,.913])pin(au,s*.379,h,z+s*.003,.017,.155,1.1,horizontal,6);
  }
  for(const h of [.133,.913]){
    box(fe,s*.415,h,0,.033,.091,.864,.74);
    box(fe,0,h,s*.421,.832,.091,.027,.79);
  }
  box(oak,s*.419,.52,0,.036,.101,.923,1.17,.003,[.891*s,0,0]);
  box(oak,0,.52,s*.422,.923,.101,.036,1.17,.003,[0,0,.891*s]);
}
box(au,.443,.512,0,.018,.221,.365,.83,.008);
label(.456,.512,0,.335,.188,13,.83,[0,half,0]);
for(let i=-2;i<=2;i++)box(oak,i*.164,1.048,0,.161,.021,.829,1.13+.14*Math.sin(i),.004);
asset('Charge');
turned(paint,0,0,0,[[0,-.205],[.048,-.205],[.061,-.19],[.061,.188],[.054,.202],[.03,.206],[0,.206]],[1.04,.063,.029],null,18);
for(const s of [-1,1]){
  pin(hide,0,s*.138,0,.063,.041,.5,null,18);
  for(const h of [-.016,.016])pin(au,0,s*.138+h,0,.064,.005,1,null,18);
}
pin(au,0,.21,0,.021,.022,1.35,null,12);
cord(linen,[[0,.21,0],[.012,.26,.004],[.065,.296,0],[.091,.337,-.023]],.008,.41);
const paper=new T.CylinderGeometry(.062,.062,.157,16,1,true,-1.34,2.68);
for(let i=0;i<paper.attributes.uv.count;i++){
  const t=paper.attributes.uv;t.setXY(i,(3.02+t.getX(i)*.96)/4,(.02+.96*t.getY(i))/4);
}
add(mark,paper,0,0,0,1,null,'label');

asset('Brake');
// Local to the original brake pin, near the front right corner of the cart.
pin(fe,0,0,.065,.09,.052,1.3,front,18);
pin(au,0,0,.101,.063,.029,1.23,front,16);
pin(fe,0,0,.125,.041,.03,1.5,front,6);
ring(au,0,0,.092,.081,.006);
box(fe,-.035,.199,.081,.047,.399,.037,1.41,.006,[0,0,.17]);
box(au,-.035,.205,.101,.013,.32,.005,1.1,0,[0,0,.17]);
turned(hide,-.077,.493,.081,[[0,-.116],[.043,-.114],[.049,-.098],[.038,-.078],[.036,.051],[.046,.078],[.045,.098],[.029,.11],[0,.113]],1.57,[0,0,.11]);
for(const y of [.374,.405,.566,.591])pin(au,-.077-(y-.493)*.11,y,.081,.047,.012,1.22,[0,0,.11],16);
for(let j=0;j<6;j++)ring(hide,-.074-j*.002,.425+j*.022,.081,.037,.003,.45,[half,0,.11],12);
asset('Repair');
// One loose brake arm, two drilled splice plates and an open spanner.
for(const s of [-1,1]){
  const x=s*.133;
  box(fe,x,.021,-.08,.087,.042,.38,steel,.009);
  for(const z of [-.21,-.08,.05]){
    pin(au,x,.044,z,.023,.009,1.28,null,6);pin(fe,x,.05,z,.013,.004,.24,null);
  }
}
box(fe,.1,.036,.342,.065,.048,.3,1.48,.01,[0,-.16,0]);
pin(au,.118,.043,.202,.064,.043,1.4,null,12);
pin(fe,.118,.068,.202,.036,.01,1.2,null,6);
pin(hide,.064,.04,.529,.042,.207,1.4,[half,-.15,0],14);
for(const s of [-1,1])pin(au,.064-s*.013,.04,.529+s*.085,.044,.014,1.32,[half,-.15,0],14);
box(fe,-.115,.023,.354,.047,.024,.314,1.7,.008);
for(const s of [-1,1]){
  box(fe,-.115+s*.039,.023,.518,.032,.024,.097,1.73,.005,[0,s*.31,0]);
}
ring(fe,-.115,.024,.184,.044,.014,steel,front);
asset('Tub');
// Interchangeable mine tubs. Higher rim, weathered joins and a rolled top edge.
box(fe,0,.429,0,1.08,.12,1.5,.87);
for(const s of [-1,1]){
  const A=s*.47;
  pin(fe,0,.25,A,.064,1.32,.81,horizontal,10);
  box(rust,0,.79,s*.704,1.1,.69,.048,[1.36,1.03,.82],.014);
  box(fe,0,1.143,s*.72,1.19,.062,.08,steel,.012);
  box(fe,0,.4,s*.805,.084,.085,.18);
  ring(rust,0,.38,s*.926,.079,.018,1.45,front,14);
  const x=s*.545;
  box(rust,x,.79,0,.046,.68,1.44,[1.52,1.12,.87],.012);
  box(fe,x,1.145,0,.082,.064,1.53,steel,.016);
  box(fe,x,.518,0,.084,.095,1.53,.81,.009);
  pin(fe,x+s*.035,1.155,0,.012,1.507,1.88,front,8);
  for(const v of [-.665,0,.665]){
    box(fe,x+s*.034,.821,v,.038,.615,.066,1.15);
    for(const y of [.6,.83,1.056])pin(au,x+s*.059,y,v,.018,.02,1.07,horizontal,6);
  }
  for(const v of [-.47,.47]){
    const W=s*.619;
    turned(fe,W,.25,v,[[0,-.064],[.244,-.064],[.253,-.055],[.253,-.031],[.239,-.026],[.235,.041],[.224,.052],[.192,.052],[.184,.015],[.071,.015],[.071,.083],[0,.083]],steel,[0,0,-s*half],22);
    for(let k=0;k<8;k++){
      const a=k*pi/4;
      box(rust,W+s*.027,.25-.127*Math.sin(a),v+.127*Math.cos(a),.039,.026,.148,1.55,0,[a,0,0]);
    }
    pin(rust,W+s*.073,.25,v,.091,.083,1.6,horizontal,14);
    pin(fe,W+s*.119,.25,v,.058,.043,1.8,horizontal,12);
    pin(au,W+s*.15,.25,v,.036,.027,1.06,horizontal,6);
  }
}
// Helmet origins are at the hooks. Keep the fourth hook bare.
asset('Helmet');
turned(paint,0,0,0,[[.137,-.009],[.16,-.013],[.176,-.008],[.177,.001],[.141,.017],[.133,.03],[.13,.077],[.121,.113],[.104,.142],[.077,.165],[.039,.18],[.002,.184],[0,.185]],1,null,24,1.08);
turned(hide,0,0,0,[[.141,.019],[.143,.024],[.137,.061],[.132,.065]],.51,null,20,1.085);
ring(au,0,.019,0,.143,.0035,.84,front,24);
cord(paint,[[0,.054,-.138],[0,.145,-.097],[0,.191,0],[0,.148,.094],[0,.057,.137]],.012,.98);
for(const s of [-1,1]){
  pin(au,s*.14,.046,0,.014,.017,1.09,horizontal,8);
  for(const z of [-.036,0,.036])pin(fe,s*.122,.098,z,.007,.012,.22,horizontal,8);
}
cord(hide,[[-.128,.01,.025],[-.103,-.113,.057],[-.054,-.157,.061],[.055,-.15,.068],[.108,-.113,.042],[.132,.009,.021]],.011,.86);
box(au,.069,-.143,.068,.032,.024,.025,1.39);
box(fe,0,.081,.137,.073,.118,.047,1.28,.007);
turned(au,0,.088,.18,[[.045,-.045],[.051,-.04],[.053,-.01],[.057,.001],[.064,.004],[.065,.024],[.061,.03],[.049,.03],[.043,.014]],1.21,front,18);
pin(fe,0,.088,.195,.049,.008,.28,front,18);
turned('Lens',0,.088,.199,[[.043,0],[.037,.006],[.024,.012],[0,.016]],1,front,16);
ring(au,0,.088,.204,.044,.003,1.36,null,20);
asset('Rack');
for(const s of [-1,1]){
  box(oak,.953*s,.918,-.028,.111,1.836,.131,.95,.009);
  for(const h of [.082,1.188,1.794])box(fe,.953*s,h,-.028,.13,.109,.15,1.3,.01);
}
for(let j=0;j<4;j++)box(oak,0,1.163+.188*j,.031,2.035,.182,.065,1.26-.09*j,.008);
for(let i=0;i<5;i++){
  const x=(i-2)*.386;
  box(fe,x,1.464,.071,.091,.261,.033,.91,.007);
  cord(au,[[x,1.393,.084],[x,1.39,.163],[x,1.398,.239],[x,1.441,.248]],.013,1.29,7);
  for(const y of [1.357,1.567])pin(au,x,y,.095,.012,.012,1.2);
  box(au,x,1.116,.069,.156,.071,.016,1.15,.006);
  label(x,1.116,.078,.116,.064,25+i,1.07);
}
cord(linen,[[.383,1.434,.248],[.39,1.389,.268],[.365,1.321,.28],[.395,1.232,.292]],.006,1.74,9);
asset('Drawer');
box(oak,0,0,0,.722,.239,.062,1.15,.011);
box(oak,0,0,.034,.633,.175,.023,1.29,.009);
box(au,0,.025,.052,.203,.09,.014,.96);
for(const s of [-1,1]){
  pin(au,s*.116,-.024,.059,.022,.03,1.23);
  pin(fe,s*.116,-.024,.079,.009,.01,.55);
}
cord(au,[[-.116,-.024,.077],[-.09,-.063,.114],[0,-.076,.12],[.09,-.063,.114],[.116,-.024,.077]],.011,1.32,10);
asset('Archive');
for(let i=0;i<9;i++)label((i%3-1)*.752,.215+Math.floor(i/3)*.27,.35+(i===5?.077:0),.173,.071,16+i,1.1);
box(oak,0,.46,-.061,2.31,.87,.61,.66);
for(const s of [-1,1])box(oak,0,.46+s*.439,0,2.38,.074,.79,1.19,.014);
for(let i=0;i<=3;i++)box(oak,(i-1.5)*.752,.46,.319,.025,.814,.064,.76);
for(let i=0;i<5;i++){
 const x=-.66+i*.192,h=.357+.042*Math.sin(4*i);
 box(hide,x,.938+h/2,.016,.161,h,.397,[[1.42,.84,.53],[.43,.68,.39],[.57,.28,.22]][i%3],.019);
 for(let j=0;j<3;j++)box(au,x,.975+j*(h-.078)/2,.216,.146,.008,.007,1.31);
 label(x,.852+h,.22,.102,.056,8+i%3,1.02);
}

asset('Desk');
for(let i=0;i<4;i++)box(oak,0,-.061,-.3+.2*i,2.1,.122,.197,1.08+i*.064,.006);
box(oak,0,-.188,0,1.96,.14,.739,.81,.012);
for(const s of [-1,1]){
  for(const d of [-1,1]){
    const x=s*.913,z=d*.299;
    turned(oak,x,0,z,[[.076,-.982],[.077,-.912],[.051,-.898],[.048,-.401],[.068,-.342],[.075,-.33],[.082,-.25]],1.18,null,10);
    pin(fe,x,-.928,z,.081,.05,steel,null,10);
  }
  box(au,s*.916,-.173,.372,.099,.098,.01,1.39);
}
box(hide,0,.012,.008,1.83,.023,.721,.62,.007);
box(oak,0,.053,.262,1.696,.061,.163,.98,.009);
box(au,0,.055,.344,1.646,.008,.003,1.16);
box(hide,0,.145,.243,1.657,.177,.04,.89,.011,[-.29,0,0]);
for(let i=0;i<7;i++){
  const x=(i-3)*.233;
  pin(fe,x,.193,.263,.009,.038,steel,front);
  if(i===6)continue;
  pin(au,x,.152,.277,.079,.014,1.22,[half-.29,0,0],24);
  ring(au,x,.152,.284,.073,.004,1.65,[-.29,0,0],24);
  label(x,.152,.286,.136,.136,i,.92,[-.29,0,0],true);
}
box(hide,0,.042,-.112,.851,.037,.427,[1.34,.73,.45],.012);
for(const s of [-1,1]){
  box(linen,s*.197,.076,-.112,.385,.039,.391,[1.82,1.58,1.19],.008);
  for(let i=0;i<3;i++)box(hide,s*.197,.067+i*.009,.084,.368,.0016,.0017,.81);
  for(const z of [-.297,.071])box(au,s*.393,.05,z,.058,.021,.05,1.21,.004);
}
pin(hide,0,.069,-.111,.025,.423,.96,front,12);
pin(au,-.647,.035,-.106,.084,.024,1.24,null,12);
turned(fe,-.647,0,-.106,[[.055,.046],[.066,.062],[.059,.121],[.037,.14],[.032,.167],[.024,.171],[.022,.141]],steel,null,12);
pin(au,-.647,.157,-.106,.038,.019,1.46,null,16);
cord(au,[[-.64,.15,-.106],[-.691,.27,-.11],[-.772,.383,-.144]],.006,1.37);
box(hide,.56,.052,-.057,.211,.046,.273,1.42,.012,[0,-.18,0]);
box(au,.56,.077,-.054,.031,.009,.263,1.31,0,[0,-.18,0]);
asset('Ward');
box(fe,0,.478,0,2.21,.127,.724,1.19,.017);
for(const s of [-1,1]){
  for(const k of [-1,1]){
    const x=s*1.035,z=k*.325;
    pin(fe,x,.38,z,.046,.76,1.51,null,12);
    pin(au,x,.718,z,.051,.035,1.23,null,12);
    pin(rust,x,.039,z,.072,.077,1.34,null,12);
  }
  cord(fe,[[s*1.035,.731,-.325],[s*1.035,.862,-.304],[s*1.035,.886,0],[s*1.035,.862,.304],[s*1.035,.731,.325]],.025,1.61);
}
const pad=new RoundedBoxGeometry(1.994,.201,.692,2,.056),pos=pad.attributes.position;
for(let j=0;j<pos.count;j++){
 const x=pos.getX(j),z=pos.getZ(j);
 pos.setY(j,pos.getY(j)+.011*Math.sin(x*25+z*13)*Math.abs(z)**.58+.007*Math.cos(x*13+z*5));
}
pad.computeVertexNormals();
add(linen,pad,0,.647,0,[.72,.59,.43]);
for(const h of [.598,.698])cord(linen,[[-.992,h,.301],[-.966,h,.347],[0,h,.349],[.966,h,.347],[.992,h,.301]],.006,.52,18);
for(let j=-1;j<2;j++){
  const x=j*.77;
  box(hide,x,.641,.352,.078,.195,.017,.84,.005);
  box(au,x,.695,.368,.093,.051,.009,1.22);
  turned(oak,x,0,.21,[[.181,.744],[.19,.75],[.19,.761],[.165,.777],[.16,.79],[0,.79]],1.05,null,24);
  ring(au,x,.787,.21,.162,.007,1.43,front,24);
  pin(fe,x,.791,.21,.136,.007,1.08,null,24);
}
asset('Hammer');
turned(oak,0,0,0,[[0,0],[.051,0],[.054,.022],[.036,.051],[.028,.208],[.022,.361],[0,.385]],1.48,null,14);
pin(hide,0,.108,0,.037,.119,1.13,null,14);
for(const y of [.047,.166])pin(au,0,y,0,.038,.012,1.26,null,14);
turned(fe,0,.348,0,[[0,-.157],[.053,-.157],[.065,-.145],[.062,-.083],[.048,-.061],[.049,.054],[.063,.078],[.067,.14],[.061,.158],[0,.158]],steel,horizontal);
for(const s of [-1,1])pin(au,.114*s,.348,0,.068,.017,1.24,horizontal,16);
asset('Bell');
turned(au,0,0,0,[[.142,.003],[.155,0],[.16,.018],[.155,.029],[.137,.038],[.115,.065],[.094,.13],[.088,.18],[.081,.21],[.066,.227],[.034,.234],[.024,.259],[0,.26]],1.49,null,28);
for(const [r,y] of [[.135,.045],[.125,.056],[.089,.179]])ring(au,0,y,0,r,.005,.72,front,24);
ring(au,0,.291,0,.046,.013,1.18);
pin(au,0,.116,.093,.03,.008,1.18,front,16);
label(0,.116,.099,.051,.051,12,1.27,null,true);
asset('Fork');
turned(au,0,0,0,[[0,0],[.061,0],[.059,.019],[.036,.037],[.024,.164],[.031,.179],[0,.18]],1.15,null,14);
pin(hide,0,.093,0,.032,.109,.91,null,12);
cord(fe,[[-.066,.46,0],[-.066,.25,0],[-.054,.199,0],[0,.175,0],[.054,.199,0],[.066,.25,0],[.066,.46,0]],.02,1.94,24);
for(const i of [-1,1])pin(au,i*.066,.445,0,.025,.043,1.15,null,12);

// Mid-distance silhouettes. Keep clue spacing, even when the small fittings disappear.
asset('HelmetFar');
turned(paint,0,0,0,[[.13,-.008],[.173,0],[.131,.031],[.119,.114],[.067,.165],[0,.186]],1,null,10);
pin(au,0,.088,.164,.057,.091,1.27,front,8);
asset('LampFar');
pin('Flame',0,.19,0,.072,.237,1.2,null,7);
pin(au,0,.058,0,.117,.06,1.11,null,8);
pin(au,0,.317,0,.125,.061,1.11,null,8);
pin(au,0,.64,0,.013,.59,.78,null,5);
asset('DrawerFar');
box(oak,0,0,0,.722,.239,.074,1.07);
box(au,0,.025,.048,.203,.09,.021,1.14);
asset('TubFar');
box(rust,0,.78,0,1.11,.694,1.42,1.18);
for(const s of [-1,1]){
  box(fe,s*.55,1.14,0,.092,.075,1.5,steel);
  box(fe,0,1.14,s*.72,1.18,.075,.09,steel);
  for(const z of [-.47,.47])pin(fe,s*.618,.25,z,.245,.118,1.21,horizontal,10);
}
// Preserve the gallery lamp and baked placement, without streaming the obsolete rack and desk.
const buf=fs.readFileSync('turni282.glb');
const old=(await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')).scene;
const lamp=old.getObjectByName('Lampada');lamp.updateMatrixWorld(true);
asset('Lamp');
lamp.traverse(o=>{
  if(!o.isMesh)return;
  const m={Ottone:au,Rame:au,Ferro:fe,Vetro:'Glass',Fiamma:'Flame'}[o.material.name];
  assert(m);
  const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
  const {position,normal,uv}=g.attributes;
  g.attributes={position,normal,uv};
  add(m,g,0,0,0,o.material.name==='Rame'?warm:1.28);
});

// GLBs contain just the meshes. Reuse Nightlow's textures, with one palette per scene.
function save(name,select){
 const doc={asset:{version:'2.0',generator:'OmegaReal / Atelier XVII'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[]};
 const chunks=[];let bytes=0,count=0;
 function store(a,type,bounds){
   const b=Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);
   const v={buffer:0,byteOffset:bytes,byteLength:b.length};
   doc.bufferViews.push(v);chunks.push(b);
   const pad=(4-b.length%4)%4;chunks.push(Buffer.alloc(pad));bytes+=b.length+pad;
   const attr={bufferView:doc.bufferViews.length-1,count:a.count,componentType:type==='SCALAR'?5123:5126,type};
   if(bounds){attr.min=bounds.min.toArray();attr.max=bounds.max.toArray()}
   return doc.accessors.push(attr)-1;
 }
 for(const [key,parts] of bins){
   if(!select(key.split('_')[0]))continue;
   const geo=mergeVertices(mergeGeometries(parts),.000001);
   const ids=geo.index.array,valid=[],a0=new V(),a1=new V(),a2=new V();
   for(let i=0;i<ids.length;i+=3){
     const [j,k,l]=ids.subarray(i,i+3);
     a0.fromBufferAttribute(geo.attributes.position,j);
     a1.fromBufferAttribute(geo.attributes.position,k).sub(a0);
     a2.fromBufferAttribute(geo.attributes.position,l).sub(a0);
     if(a1.cross(a2).lengthSq()>1e-20)valid.push(j,k,l);
   }
   geo.setIndex(valid);
   geo.computeBoundingBox();
   const a=geo.attributes;
   assert(a.position.count<65536);
   for(const attr of Object.values(a))assert(attr.array.every(Number.isFinite),key);
   const attributes={POSITION:store(a.position,'VEC3',geo.boundingBox),NORMAL:store(a.normal,'VEC3'),TEXCOORD_0:store(a.uv,'VEC2'),COLOR_0:store(a.color,'VEC3')};
   const indices=store(geo.index,'SCALAR');count+=geo.index.count/3;
   doc.scenes[0].nodes.push(doc.nodes.length);doc.nodes.push({name:key,mesh:doc.meshes.length});
   doc.meshes.push({name:key,primitives:[{attributes,indices}]});
 }
 doc.buffers.push({byteLength:bytes});
 const body=Buffer.concat(chunks),json=Buffer.from(JSON.stringify(doc)),n=(json.length+3)&~3;
 const file=Buffer.alloc(28+n+body.length,32);
 file.write('glTF');file.writeUInt32LE(2,4);file.writeUInt32LE(file.length,8);
 file.writeUInt32LE(n,12);file.write('JSON',16);json.copy(file,20);
 file.writeUInt32LE(body.length,20+n);file.set([66,73,78,0],24+n);body.copy(file,28+n);
 const source=name+'-plain.glb';
 fs.writeFileSync(source,file);
 console.log(name,doc.nodes.length,count);
 build(source,name+'.glb');
}
const shaft=new Set(['Shaft','Pick','Charge','Crate','Repair','Brake','Tub','TubFar']);
save('attrezzi307',name=>shaft.has(name));
save('turni307',name=>!shaft.has(name));
