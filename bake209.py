"""Offline light transport approximation for the procedural 208 layout. Python + numpy."""
from pathlib import Path
import numpy as np, gzip, base64
N,H=200,30
z,y,x=np.ogrid[:N,:H,:N]
x=x*.4-29.8
y=y*.4-3.8
z=z*.4-39.8
room=np.zeros((N,H,N),np.uint8)
def fill(i,a,b,c,d,e,f):
    room[(x>=a)&(x<b)&(z>=c)&(z<d)&(y>=e)&(y<f)]=i
for j in range(2):
    for i,(a,b) in enumerate([(33,37.35),(37.35,42.65),(42.65,47)]):
        fill(1+3*j+i,a,b,13,21,3*j,3*j+3)
for zone in [(38.8,40.8,-38,17.5),(.1,39,-38,-35.6),(.1,2.5,-35.6,-34.1),(40.8,45,-8,-3),(34.5,38.8,-17,-12),(40.8,45,2,7)]:
    fill(7,*zone,-4,-.4)
fill(8,-3.2,3.2,-34,-22,-4,4)
fill(9,22.3,27.9,7.6,14,0,3.5)
light=np.zeros((*room.shape,3),np.float32)
def source(i,X,Y,Z,power,radius,color=(1,.46,.17)):
    d=((x-X)**2+(y-Y)**2+(z-Z)**2)/radius**2
    mask=(room==i)&(d<6)
    light[mask]+=(power*np.exp(-d[mask]))[:,None]*color
for side in [-1,1]:
    for Z in [21,8,-8,-19]:
        source(0,side*2.4,.15,Z,.54,2.15)
        source(0,side*2.4,2.4,Z,.32,.88)
for X,Z in [(39.8,k) for k in [16,12,0,-12,-24,-36.8]]+[(k,-36.8) for k in [30,18,6]]+[(1.3,-35)]:
    source(7,X,-1.55,Z,.76,1.8)
source(1,35.06,2.25,16.7,.67,2)
source(1,36.52,.5,14,.9,1.2,(1,.24,.055))
source(5,41.48,4.65,14.85,.58,1.9)
source(9,25,2.31,10.8,.78,2.2)
source(0,21.82,1.36,10.8,.46,1.55)
source(8,0,2.1,-26.1,.94,2.3)
source(8,1.1,-.95,-31.2,1.25,2)
for i,X in enumerate([35.1,40,44.9]*2):
    h=3*(i//3)
    if i==1: continue
    source(i+1,X,h+1.65,20.8,.85,1.12,(.3,.55,1))
    # Moonlight projected through the crossbar window onto each floor
    u=x-X-.28*(21-z)
    v=(21-z)*.72-1.65
    def aperture(q): return np.clip((.78-abs(q))*5,0,1)*np.clip(abs(q)*7,0,1)
    beam=aperture(u)*aperture(v)*np.exp(-((y-h-.2)/.3)**2)*(room==i+1)
    light+=beam[...,None]*[.28,.56,1.08]
# Diffuse exchange across neighbouring cells, with partitions and door openings.
edges=[]
for axis in range(3):
    a=[slice(None)]*3
    b=a.copy()
    a[axis]=slice(1,None)
    b[axis]=slice(None,-1)
    a,b=tuple(a),tuple(b)
    open_face=room[a]==room[b]
    if axis==2:
        door=((room[b]==1)&(z>17.59)&(z<19.3)|(room[b]==2)&(z>19.7))&(y<2.3)
        door|=((room[b]==4)|(room[b]==5))&(z>13.3)&(z<14.95)&(y<5.3)
        open_face|=door&(room[a]==room[b]+1)
    edges.append((a,b,open_face[...,None]))
field=light.copy()
for _ in range(12):
    result=light*.25
    for a,b,w in edges:
        result[a]+=field[b]*w*.125
        result[b]+=field[a]*w*.125
    field=result
# Gamma encoding retains precision in dark areas. Axis order is z,y,x,RGBA.
data=np.empty((*room.shape,4),np.uint8)
data[...,:3]=np.rint(np.sqrt(np.clip(field,0,1))*255)
data[...,3]=np.where(room==8,255,0)
def pack(arr):
    return base64.b64encode(gzip.compress(arr.tobytes(),mtime=0)).decode()
Path(__file__).with_name('devlan-field.mjs').write_text(
    "export const full='"+pack(data)+"',small='"+pack(np.rint(data.reshape(100,2,15,2,100,2,4).mean(axis=(1,3,5))).astype('uint8'))+"';\n",encoding='ascii')
# Two planar lightmaps, 64 samples/metre. Red = window irradiance, green = contact visibility.
Z,X=np.mgrid[0:512,0:896]/64+.5/64
maps=[]
for j in range(2):
    depth=8-Z
    L=np.zeros_like(X)
    for center in ([2.1,11.9] if not j else [2.1,7,11.9]):
        for du in np.linspace(-.035,.035,7):
            for dv in np.linspace(-.035,.035,7):
                u=abs(X-center-depth*(.28+du))
                v=abs(depth*(.72+dv)-(1.65 if j else 1.56))
                L+=((u<.665)&(u>.0275)&(v<.59)&(v>.0275))/49
    dist=np.minimum.reduce([X,14-X,Z,8-Z])
    for offset in [4.35,9.65]:
        a,b=((.30,1.95) if j else ((4.59,6.30) if offset<7 else (6.70,8)))
        dist=np.minimum(dist,np.hypot(np.maximum(abs(X-offset)-.08,0),np.maximum(0,np.minimum(Z-a,b-Z))))
    maps.append(np.stack([L,1-.38*np.exp(-dist/.19)],axis=-1))
with Path(__file__).with_name('devlan-field.mjs').open('a',encoding='ascii') as out:
    out.write("export const floors='"+pack(np.rint(np.concatenate(maps)*255).astype('uint8'))+"';\n")
