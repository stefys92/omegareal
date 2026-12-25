// Run from the project root using Node and Three r170. Checks both loader paths.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector2,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

async function read(name,packed){
  const bytes=readFileSync(name+(packed?'':'-plain')+'.glb');
  const loader=new GLTFLoader();
  if(packed)loader.setMeshoptDecoder(MeshoptDecoder);
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  return scene.children;
}

const counts=new Map();
for(const name of ['attrezzi307','turni307']){
  const meshes=await read(name,true),fallback=await read(name,false);
  assert.deepEqual(meshes.map(m=>m.name),fallback.map(m=>m.name));
  for(const [j,{name:id,geometry:g}] of meshes.entries()){
    const raw=fallback[j].geometry;
    assert.equal(g.index.count,raw.index.count,id);
    const {position,uv,normal,color}=g.attributes;
    for(const a of [position,normal,uv,color]){
      assert.equal(a.count,position.count,id);
      assert(a.array.every(Number.isFinite),id);
    }
    const group=id.split('_')[0];
    counts.set(group,(counts.get(group)||0)+g.index.count/3);
    const p=new Vector3(),q=p.clone(),r=p.clone(),a=new Vector2(),b=a.clone(),c=a.clone();
    const seen=new Set();
    for(let i=0;i<g.index.count;i+=3){
      const ids=[0,1,2].map(n=>g.index.getX(i+n));
      for(const [n,k] of ids.entries()){
        const original=raw.index.getX(i+n);
        for(const [attr,v] of Object.entries(g.attributes)){
          for(let t=0;t<v.itemSize;t++)assert.equal(v.getComponent(k,t),raw.attributes[attr].getComponent(original,t),id);
        }
        [p,q,r][n].fromBufferAttribute(position,k);
        [a,b,c][n].fromBufferAttribute(uv,k);
      }
      const key=[p,q,r].map(v=>v.toArray().join(',')).sort().join('/');
      assert(!seen.has(key),id);seen.add(key);
      assert(q.sub(p).cross(r.sub(p)).lengthSq()>1e-20,id);
      assert(Math.abs(b.sub(a).cross(c.sub(a)))>1e-12,id+' UV');
    }
    if(id==='Pick_Iron')assert(Math.abs(g.boundingBox.min.x+.591)<1e-5,'strike contact');
  }
  console.log(name,meshes.length,'batches, compressed and plain triangles match');
}
for(const id of ['Helmet','Lamp','Drawer','Tub'])assert(counts.get(id+'Far')<counts.get(id),id);
for(const id of ['Shaft','Pick','Crate','Charge','Brake','Repair','Desk','Ward','Hammer','Bell','Fork','Archive','Rack'])assert(counts.get(id)>0,id);
console.log('UVs, geometry, strike contact and LODs OK');
