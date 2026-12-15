import base64,gzip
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
for i in [0,3]:
 box(0,i+1.5,-4,14,3,.22)
 for x in [-7,7]:box(x,i+1.5,0,.22,3,8)
 for x in [-2.65,2.65]:
  a,b=(-3.7,-2.05) if i else ((.59,2.3) if x<0 else (2.7,4))
  box(x,i+1.5,(-4+a)/2,.16,3,4+a)
  if b<4:box(x,i+1.5,(4+b)/2,.16,3,4-b)
  box(x,i+2.67,(a+b)/2,.16,.66,b-a)
 for x in [-4.9,0,4.9]:
  if not i and not x:
   box(0,1.5,4,1.55,3,.22);continue
  box(x,i+.535,4,1.55,1.07,.22)
  box(x,i+2.615,4,1.55,.77,.22)
  box(x,i+1.65,4,.055,1.17,.23)
  box(x,i+1.65,4,1.55,.055,.23)
  for d in [-.72,.72]:box(x+d,i+1.65,4,.12,1.17,.22)
 for x,w in [(-6.3375,1.325),(-2.45,3.35),(2.45,3.35),(6.3375,1.325)]:box(x,i+1.5,4,w,3,.22)
box(0,6,0,14,.18,8)
for x,z,w,d in [(-3.31,0,7.38,8),(4.79,0,4.42,8),(1.48,-2.925,2.2,2.15),(1.48,3.325,2.2,1.35)]:box(x,2.89,z,w,.18,d)
for j in range(16):box(1.48,(j+.5)*3/16-.013,2.65-(j+.5)*4.5/16,1.8,3/16,4.5/16)
box(-5.45,.52,-2.9,2.1,1,.75)
def model(file,root,placements):
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.import_scene.gltf(filepath=os.path.abspath('assets/models/'+file+'.glb'))
 allobjs=list(bpy.context.selected_objects)
 obj=next((o for o in allobjs if o.name==root),None)
 if obj:
  parts=[obj]+list(obj.children_recursive)
  for o in allobjs:
   if o not in parts:bpy.data.objects.remove(o,do_unlink=True)
 else:parts=allobjs
 for j,(x,y,z) in enumerate(placements):
  for o in parts:
   if o.type!='MESH':continue
   if j:
    cp=o.copy();sc.collection.objects.link(cp);cp.parent=None
    cp.matrix_world=o.matrix_world.copy();cp.location+=Vector((x-placements[0][0],placements[0][2]-z,y-placements[0][1]))
   else:
    mat=o.matrix_world.copy();o.parent=None;o.matrix_world=mat;o.location+=Vector((x,-z,y))
    if file.startswith('vasca'):
     from mathutils import Matrix
     o.matrix_world=Matrix.Translation((x,-z,y))@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Translation((-x,z,-y))@o.matrix_world
 bpy.context.view_layer.update()
model('camera-custode','LettoCustode',[(-5.25,3,-.65),(5.25,3,-.65)])
model('cucina-vittoriana','TavoloCastagno',[(-5.65,0,-.35)])
model('vasca-vittoriana',None,[(4.84,0,-3.1)])
model('scrittoio-custode',None,[(-1.8,.04,-3.68)])
point(-4.94,2.13,-.30,48)
point(-3.48,.63,-2.98,15,(1,.22,.055))
point(1.48,4.65,-2.15,44)
point(0,2.1,3,20,(.48,.68,1))
bpy.ops.object.light_add(type='SUN')
sun=bpy.context.object;sun.data.energy=2.7;sun.data.color=(.38,.61,1);sun.data.angle=.045
sun.rotation_euler=Vector((.28,1,-.72)).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.select_all(action='DESELECT')
W,H=448,512
img=bpy.data.images.new('Irradiance',W,H,float_buffer=True)
img.colorspace_settings.name='Non-Color'
mat=bpy.data.materials.new('Diffuse');mat.use_nodes=True
p=mat.node_tree.nodes.new('ShaderNodeTexImage');p.image=img;mat.node_tree.nodes.active=p
m=bpy.data.meshes.new('Floors')
m.from_pydata([(x,y,z) for z in [.09,3.] for x,y in [(-7,-4),(7,-4),(7,4),(-7,4)]],[],[(0,1,2,3),(4,5,6,7)])
uv=m.uv_layers.new()
for j,l in enumerate(m.loops):
 x,y,z=m.vertices[l.vertex_index].co
 uv.data[j].uv=((x+7)/14,((4-y)/8+int(j>=4))*.5)
ob=bpy.data.objects.new('Floor bake',m);sc.collection.objects.link(ob)
ob.data.materials.append(mat);ob.select_set(True);bpy.context.view_layer.objects.active=ob
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=0)
a=np.array(img.pixels[:]).reshape(H,W,4)[:,:,:3]
print('BAKE',a.min(),a.max(),np.percentile(a,[10,50,95,99]),flush=True)
L=a

# small spatial filter to suppress low-sample noise
for ax in (0,1):L=.60*L+.20*np.roll(L,1,ax)+.20*np.roll(L,-1,ax)
rgb=np.rint(np.sqrt(np.clip(L/1.6,0,1))*255).astype('uint8')
import re
old=Path('devlan-field.mjs').read_text()
maps=np.frombuffer(gzip.decompress(base64.b64decode(re.search("floors='([^']+)'",old)[1])),np.uint8).reshape(1024,896,2)
rgb=np.concatenate([rgb,maps[1::2,1::2,1:]],axis=2)
Path('devlan-radiance.mjs').write_text("export default '"+base64.b64encode(gzip.compress(rgb.tobytes(),mtime=0)).decode()+"';\n")

