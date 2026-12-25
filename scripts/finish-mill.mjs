// Run once on the Blender export, before publishing devlan-mulino-bake249.mjs.
// Source coordinates are in millimetres. Preserve the light bake on the stone and wood.
import {gunzipSync,gzipSync} from 'node:zlib';
import {readFileSync,writeFileSync} from 'node:fs';
const file='devlan-mulino-bake249.mjs';
const source=readFileSync(file,'utf8');
if(source.includes('Mill 305'))throw Error('Use the unprocessed Blender export');
const b=JSON.parse(source.match(/export default ("[^"]+")/)[1]);
const data=JSON.parse(gunzipSync(Buffer.from(b,'base64')));
let removed=0;
for(const [id,arr] of Object.entries(data)){
  const output=[],corners=[];
  const pitch={16:760,17:526,18:526,19:350}[id];
  for(let i=0;i<arr.length;){
    if(arr[i]!==null){
      const p=arr.slice(i,i+8);i+=8;
      if(pitch){
        // Worn tips, polished bevel and rivets. Bake into the existing vertex
        // lighting so these highlights turn with the part without a decal.
        const r=Math.hypot(p[0],p[1]),z=Math.abs(p[2]);
        const bevel=z===43,hub=r<141;
        const wear=bevel?1:r>pitch?.62:hub&&z>=65?.65:r>pitch-60?.27:.08;
        const steel=id!=='18';
        const tint=steel?[1.02+.45*wear,.99+.69*wear,.95+.98*wear]:[1+.46*wear,1+.32*wear,1+.23*wear];
        for(let j=0;j<3;j++)p[5+j]=Math.round(p[5+j]*tint[j]);
      }
      corners.push(p);continue;
    }
    const valid=[];
    for(let k=2;k<corners.length;k++){
      const a=corners[0],b=corners[k-1],c=corners[k];
      const area=(u,v)=>(b[u]-a[u])*(c[v]-a[v])-(b[v]-a[v])*(c[u]-a[u]);
      if(area(0,1)||area(1,2)||area(2,0))valid.push([a,b,c]);
      else removed++;
    }
    if(valid.length===corners.length-2)output.push(...corners.flat(),null);
    else for(const face of valid)output.push(...face.flat(),null);
    corners.length=0;i++;
  }
  if(corners.length)throw Error('Incomplete bake');
  data[id]=output;
}
const packed=gzipSync(JSON.stringify(data),{level:9}).toString('base64');
writeFileSync(file,'export default "'+packed+'"; // Mill 305\n');
console.log('Removed collapsed triangles',removed);
