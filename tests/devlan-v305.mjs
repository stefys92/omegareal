// Run from the project root using Node and Three r170. No browser or GPU needed.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {mineMaterials,mineUV,mountPlates,joinRigid} from '../miniera-nightlow.mjs';
import bake from '../devlan-mulino-bake249.mjs';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function glb(name){
  const buf=readFileSync(name+'.glb');
  return (await loader.parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')).scene;
}
const loaded=new Set(),load=T.TextureLoader.prototype.load;
T.TextureLoader.prototype.load=function(url){
  assert.ok(existsSync(url),url);
  assert(!loaded.has(url),url);
  loaded.add(url);return new T.Texture();
};
const mats=mineMaterials(),lift=new T.Group();
mountPlates(lift,mats);
T.TextureLoader.prototype.load=load;
assert.equal(mats.Oak.map,mats.Grip.map);
assert.equal(mats.Patina.normalMap,mats.Brass.normalMap);
assert.equal(mats.Leather.bumpMap,mats.Leather.roughnessMap);
assert.equal(mats.Cloth.map.colorSpace,T.SRGBColorSpace);
assert.equal(mats.Cloth.roughnessMap.colorSpace,T.NoColorSpace);
for(const [original,packed] of [['miniera276','miniera305'],['gallerie-275','gallerie305']]){
  const scene=await glb(packed),before=await glb(original);
  assert.deepEqual(scene.children.map(o=>o.name),before.children.map(o=>o.name));
  let count=0;
  for(const mesh of scene.children){
    const g=mesh.geometry,idx=g.index,{position:p,uv,normal}=g.attributes;
    // The old Lift_Iron and Bridge_Iron accessors contain stale bounds.
    // Compare actual vertices, then check the new metadata against them.
    const bounds=new T.Box3().setFromObject(before.getObjectByName(mesh.name),true);
    assert.ok(new T.Box3().setFromObject(mesh,true).equals(bounds),mesh.name);
    assert.ok(new T.Box3().setFromObject(mesh).equals(bounds),mesh.name);
    const [,id]=mesh.name.split('_');
    if(packed==='miniera305'&&mesh.name!=='Ravine_Rock')mineUV(g,id);
    for(const a of [p,uv,normal])assert(a.array.every(Number.isFinite),mesh.name);
    const a=new T.Vector3(),b=a.clone(),c=a.clone(),u=new T.Vector2(),v=u.clone(),w=u.clone();
    const seen=new Set();
    for(let i=0;i<idx.count;i+=3){
      const ids=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)];
      [a,b,c].forEach((q,j)=>q.fromBufferAttribute(p,ids[j]));
      const key=[a,b,c].map(q=>q.toArray().map(x=>Math.round(x*1e5)).join('/')).sort().join(';');
      assert(!seen.has(key),mesh.name);seen.add(key);
      assert(b.sub(a).cross(c.sub(a)).length()>1e-10,mesh.name);
      [u,v,w].forEach((q,j)=>q.fromBufferAttribute(uv,ids[j]));
      assert(Math.abs(v.sub(u).cross(w.sub(u)))>1e-12,mesh.name+' UV '+i);
      count++;
    }
  }
  console.log(packed,count,'triangles, bounds and UVs OK');
}
const batch=new T.Group(),moving=new T.Group();
batch.add(moving);
for(const x of [0,2])batch.add(new T.Mesh(new T.BoxGeometry().translate(x,0,0),mats.Iron));
const bounds=new T.Box3().setFromObject(batch);
joinRigid(batch);
assert.equal(batch.children.length,2);
assert.equal(moving.parent,batch);
assert(bounds.equals(new T.Box3().setFromObject(batch)));
const mill=JSON.parse(gunzipSync(Buffer.from(bake,'base64')));
for(const id of [16,17,18,19,21,22])assert(mill[id]?.length);
console.log('Shared maps, rigid batching and mill assemblies OK');
