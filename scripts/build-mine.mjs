// Run from the project root with meshoptimizer 1.1.1 and Three 0.170 installed.
// Keep the original exports as sources and as fallback on systems without WASM.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {MeshoptEncoder} from 'meshoptimizer';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const ext='EXT_meshopt_compression', align=n=>(n+3)&~3;
const tiles={Shale:3.1,Rock:3.1,Leather:.42,Cloth:.57,Rust:.72,Bone:.3,Black:.42};
// Join the lighting across UV splits without welding the UVs or rounding hard ridges.
function rockNormals(position,normal){
  const cells=new Map(),fixed=normal.slice();
  for(let i=0;i<position.length;i+=3){
    const key=position.slice(i,i+3).map(v=>Math.round(v*1e4)).join('/');
    const cell=cells.get(key)??[];cell.push(i);cells.set(key,cell);
  }
  for(const cell of cells.values())for(const i of cell){
    let x=0,y=0,z=0;
    for(const j of cell){
      const dot=normal[i]*normal[j]+normal[i+1]*normal[j+1]+normal[i+2]*normal[j+2];
      if(dot<.57)continue;
      x+=normal[j]*dot;y+=normal[j+1]*dot;z+=normal[j+2]*dot;
    }
    const d=Math.hypot(x,y,z);
    if(d>.001){fixed[i]=x/d;fixed[i+1]=y/d;fixed[i+2]=z/d;}
  }
  return fixed;
}
export function build(source,out){
  const file=fs.readFileSync(source),size=file.readUInt32LE(12);
  const doc=JSON.parse(file.toString('utf8',20,20+size));
  const parts=[],processed=new Map();
  let bytes=0,expanded=0,duplicates=0,empty=0,seams=0;
  function read(k){
    const a=doc.accessors[k],view=doc.bufferViews[a.bufferView];
    assert(!view.byteStride&&!a.byteOffset&&!a.sparse);
    const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
    const Type=a.componentType===5123?Uint16Array:Float32Array;
    const array=new Type(file.buffer,file.byteOffset+28+size+(view.byteOffset||0),a.count*width);
    assert.equal(array.byteLength,view.byteLength);
    return {a,view,width,array};
  }
  function store({a,view,width,array},values){
    const packed=new array.constructor(values);
    a.count=packed.length/width;
    // Keep even the first vertex of each triangle: the door cuts use it.
    const mode=width===1?'INDICES':'ATTRIBUTES',stride=width*packed.BYTES_PER_ELEMENT;
    const data=new Uint8Array(packed.buffer);
    const encoded=MeshoptEncoder.encodeGltfBuffer(data,a.count,stride,mode,0);
    const check=new Uint8Array(data.length);
    MeshoptDecoder.decodeGltfBuffer(check,a.count,stride,encoded,mode);
    assert.deepEqual(check,data);
    Object.assign(view,{buffer:1,byteOffset:expanded,byteLength:data.length,
      extensions:{[ext]:{buffer:0,byteOffset:bytes,byteLength:encoded.length,byteStride:stride,count:a.count,mode}}});
    parts.push({bytes,encoded});
    bytes+=align(encoded.length); expanded+=align(data.length);
  }
  for(const node of doc.nodes){
    const mesh=doc.meshes[node.mesh];
    assert.equal(mesh.primitives.length,1);
    const prim=mesh.primitives[0];
    const shared=processed.get(prim.indices);
    const index=shared?.index??read(prim.indices),attrs=Object.entries(prim.attributes).map(([name,k])=>({name,...read(k),out:[]}));
    const p=attrs.find(a=>a.name==='POSITION').array,uv=attrs.find(a=>a.name==='TEXCOORD_0').array;
    const seen=new Set(),vertices=new Map(),indices=[],tile=tiles[node.name.split('_')[1]]||1;
    for(let i=0;i<index.array.length;i+=3){
      const ids=index.array.subarray(i,i+3),[a,b,c]=ids;
      const delta=(j,k)=>p[3*j+k]-p[3*a+k];
      const cross=[0,1,2].map(k=>{
        const s=(k+1)%3,t=(k+2)%3;
        return delta(b,s)*delta(c,t)-delta(b,t)*delta(c,s);
      });
      if(Math.hypot(...cross)<1e-10){empty++;continue;}
      // These batches render double-sided. Never merge across nodes/materials.
      const key=Array.from(ids,j=>Array.from(p.subarray(j*3,j*3+3),x=>Math.round(x*1e5)).join('/')).sort().join(';');
      if(seen.has(key)){duplicates++;continue;}
      seen.add(key);
      const area=(uv[2*b]-uv[2*a])*(uv[2*c+1]-uv[2*a+1])-(uv[2*c]-uv[2*a])*(uv[2*b+1]-uv[2*a+1]);
      // Split only collapsed charts at the dominant face axis. Preserve all painted UVs.
      const axis=Math.abs(area)<1e-10?cross.map(Math.abs).indexOf(Math.max(...cross.map(Math.abs))):-1;
      if(axis>=0)seams++;
      for(const j of ids){
        const id=j*4+axis+1;
        if(!vertices.has(id)){
          vertices.set(id,vertices.size);
          for(const attr of attrs){
            if(attr.name==='TEXCOORD_0'&&axis>=0)
              attr.out.push(p[3*j+(axis===0?2:0)]/tile,p[3*j+(axis===1?2:1)]/tile);
            else for(let k=0;k<attr.width;k++)attr.out.push(attr.array[j*attr.width+k]);
          }
        }
        indices.push(vertices.get(id));
      }
    }
    assert(vertices.size<65536);
    if(['Ravine_Rock','Scavo_Rock','Scavo_Shale'].includes(node.name)){
      const normals=attrs.find(a=>a.name==='NORMAL');
      normals.out=rockNormals(attrs.find(a=>a.name==='POSITION').out,normals.out);
    }
    for(const attr of attrs){
      if(attr.a.min||attr.a.max){
        const min=Array(attr.width).fill(Infinity),max=min.map(()=>-Infinity);
        attr.out.forEach((v,i)=>{const j=i%attr.width;min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v)});
        attr.a.min=min;attr.a.max=max;
      }
      store(attr,attr.out);
    }
    if(shared)assert.deepEqual(indices,shared.indices);
    else {store(index,indices);processed.set(prim.indices,{index,indices});}
  }
  assert(doc.bufferViews.every(v=>v.extensions?.[ext]));
  doc.extensionsUsed=[...(doc.extensionsUsed||[]),ext];doc.extensionsRequired=[ext];
  doc.buffers=[{byteLength:bytes},{byteLength:expanded,extensions:{[ext]:{fallback:true}}}];
  const json=Buffer.from(JSON.stringify(doc)),n=align(json.length),result=Buffer.alloc(28+n+bytes);
  result.write('glTF');result.writeUInt32LE(2,4);result.writeUInt32LE(result.length,8);
  result.writeUInt32LE(n,12);result.write('JSON',16);result.fill(32,20,20+n);json.copy(result,20);
  result.writeUInt32LE(bytes,20+n);result.write('BIN',24+n);
  for(const part of parts)result.set(part.encoded,28+n+part.bytes);
  fs.writeFileSync(out,result);
  console.log(out,{duplicates,empty,seams,before:file.length,after:result.length});
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  build('miniera276.glb','miniera305.glb');
  build('gallerie-275.glb','gallerie305.glb');
}
