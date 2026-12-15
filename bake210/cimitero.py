import bpy, math, os,numpy as np
from mathutils import Vector
if not bpy.app.background:raise RuntimeError('Usare Blender in background con --factory-startup')
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=20
sc.cycles.max_bounces=3
sc.cycles.diffuse_bounces=2
sc.cycles.use_denoising=False
sc.world=bpy.data.worlds.new('Moon')
sc.world.color=(.04,.075,.14)
def box(x,y,z,w,h,d):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
 bpy.context.object.scale=(w,d,h)
def point(x,y,z,W,color=(1,.46,.16)):
 bpy.ops.object.light_add(type='POINT',location=(x,-z,y))
 l=bpy.context.object.data;l.energy=W;l.color=color;l.shadow_soft_size=.19

seed=42
def rand():
 global seed
 seed=(1664525*seed+1013904223)%4294967296
 return seed/4294967296
for _ in range(600):
 x=(rand()-.5)*58;z=(rand()-.5)*64
 if (abs(x-11)<2.7 and abs(z+25)<2.9) or abs(x)<2.2 or abs(z+5)<1.4 or (abs(x)<3.8 and -34.3<z<-19.9):continue
 rand();rand();rand()
graves=0
for side in [-1,1]:
 for row in range(10):
  for col in range(5):
   x=side*(4+col*4.1)+(rand()-.5)*.4;z=18-row*4.8
   if abs(z+5)<2 or (side==1 and col==2 and row==8) or (abs(x-11)<3.5 and abs(z+25)<4.2):continue
   rand();h=.75+rand()*.65;rand()
   if rand()<.48:
    for _ in range(18):rand()
   rand()
   box(x,.157,z,1.65,.366,2.8)
   box(x,.465,z-1,1.23,.25,.65)
   box(x,.59+h/2,z-1,.91,h,.28)
   if (row+col)%2==0:point(x+.205,.59+h*.74,z-.53,9)
   graves+=1
 for z in [21,8,-8,-19]:
  x=side*2.4
  box(x,1.12,z,.086,2.25,.086)
  point(x,2.55,z,95,(1,.56,.25))
print("Graves",graves)
sc.world.color=(0,0,0)
sc.cycles.samples=32
bpy.ops.object.select_all(action='DESELECT')
W,H=384,448
img=bpy.data.images.new('Irradiance',W,H,float_buffer=True)
img.colorspace_settings.name='Non-Color'
mat=bpy.data.materials.new('Diffuse');mat.use_nodes=True
p=mat.node_tree.nodes.new('ShaderNodeTexImage');p.image=img;mat.node_tree.nodes.active=p
m=bpy.data.meshes.new('Floors')

m.from_pydata([(-24,-24,-.02),(24,-24,-.02),(24,32,-.02),(-24,32,-.02)],[],[(0,1,2,3)])
uv=m.uv_layers.new()
for j,l in enumerate(m.loops):
 x,y,z=m.vertices[l.vertex_index].co
 uv.data[j].uv=((x+24)/48,(32-y)/56)
ob=bpy.data.objects.new('Floor bake',m);sc.collection.objects.link(ob)
ob.data.materials.append(mat);ob.select_set(True);bpy.context.view_layer.objects.active=ob
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=0)
a=np.array(img.pixels[:]).reshape(H,W,4)[:,:,:3]
print('BAKE',a.min(),a.max(),np.percentile(a,[10,50,95,99]),flush=True)

import gzip,base64
for axis in [0,1]:
 b=np.pad(a,[(1,1) if i==axis else (0,0) for i in range(3)],mode='edge')
 a=.5*a+.25*np.take(b,range(a.shape[axis]),axis=axis)+.25*np.take(b,range(2,a.shape[axis]+2),axis=axis)
# Fixed chromatic response for amber exterior lamps.
data=np.rint(np.sqrt(np.clip(a[:,:,0],0,1))*255).astype('uint8')
with open('devlan-votive.mjs','w') as f:f.write("export default '"+base64.b64encode(gzip.compress(data.tobytes(),mtime=0)).decode()+"';")
