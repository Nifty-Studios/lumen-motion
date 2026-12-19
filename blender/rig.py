"""Run from Blender's text editor with both Lumen repos checked out."""
import bpy
import math
import json
from pathlib import Path

root = Path('C:/Lumen')
out = root / 'motion/out/blender'
out.mkdir(exist_ok=True, parents=True)
scene = bpy.data.scenes.new('Steam Express | Passenger')
bpy.context.window.scene = scene
scene.render.fps = 60
scene.frame_start, scene.frame_end = 1, 900
scene.render.resolution_x, scene.render.resolution_y = 1672, 941
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'Standard'
scene.world = bpy.data.worlds.new('Storm light')
scene.world.color = (0.03, 0.02, 0.01)

def obj(name, data=None, parent=None):
    item = bpy.data.objects.new(name, data)
    scene.collection.objects.link(item)
    item.parent = parent
    return item

def mesh(name, vertices, faces, uv, parent=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    layer = data.uv_layers.new()
    for loop in data.loops:
        layer.data[loop.index].uv = uv[loop.vertex_index]
    return obj(name, data, parent)

camera = obj('Carriage camera', bpy.data.cameras.new('Illustration'))
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 16.72
camera.location = (8.36,-4.705,24)
scene.camera = camera
for f,name in [(1,'Through the glass'),(151,'Reading'),(301,'Turning the page'),(461,'Loose curls'),
               (511,'The smile'),(577,'A soft blink'),(613,'Tucking the curls'),(685,'Straightening the brim'),(751,'Back to the paper')]:
    scene.timeline_markers.new(name, frame=f)

# Times relative to the third tap. Author each channel separately so a tap
# can interrupt reading without restarting the world or the breathing cycle.
control = obj('Expression and gesture')
control.location = (17,-4,0)
tracks = dict(lap=(.18,1.05,4.45,5.55), reach=(.85,1.58,3.95,4.7),
              hat=(2.72,3.31,3.95,4.52), glance=(.22,.49,1.1,1.47),
              smile=(.39,.79,1.43,1.98), blink=(1.13,1.28,1.43,1.74),
              upperLip=(.43,.82,1.32,1.94), lowerLip=(.51,.94,1.22,1.72),
              cheek=(.46,.91,1.49,2.08), squint=(.55,1.03,1.44,1.84),
              dimple=(.56,.88,1.34,1.84),
              tilt=(0,.42,3.35,3.86), mess=(0,.24,1.6,2.95))
start = 511
for name,times in tracks.items():
    for t,value in zip(times,(0.,1.,1.,0.)):
        control[name] = value
        control.keyframe_insert(data_path='["'+name+'"]',frame=start+t*60)
    control.id_properties_ui(name).update(min=0,max=1)

paper = obj('Fold pivot')
paper.location=(13.5,-6.93,0)
# Bend around a slanted spine. Sweep the tangent along the width, keeping
# the length of every strip fixed even while the fingertips lead the top.
cols,rows=10,12
uv=[(i/cols,1-j/rows) for j in range(rows+1) for i in range(cols+1)]
faces=[]
for j in range(rows):
    for i in range(cols):
        a=j*(cols+1)+i
        faces.append((a,a+cols+1,a+cols+2,a+1))

def surface(p):
    verts=[]
    for j in range(rows+1):
        v=j/rows
        x,y,z=1222+99*v,534+173*v,0
        for i in range(cols+1):
            verts.append(((x-1350)/100,(693-y)/100,z/100))
            u=(i+.5)/cols
            a=math.pi*(p+math.sin(p*math.pi)*(.20*(v-.65)+.19*(.5-u)))
            side,roll=math.cos(a), math.sin(a)
            dx=53*side+5-17*roll
            dy=-20*side-(51-27*v)*roll+7*(1-2*u)
            x+=dx/cols
            y+=dy/cols
            z+=math.sqrt(84**2-dx**2-dy**2)/cols
    return verts

leaf=mesh('Turning sheet',surface(0),faces,uv,paper)
leaf.location.z=1.1
leaf.shape_key_add(name='Rest')
def turn_frame(k):
    # Invert Lumen's eased progress so contact with the hand is maintained.
    a,b=0.,1.
    for _ in range(32):
        u=(a+b)/2
        if u*u*(3-2*u)<k/16:a=u
        else:b=u
    return 301+159*u

for i in range(1,17):
    key=leaf.shape_key_add(name='Turn %02d'%i)
    for pt,co in zip(key.data,surface(i/16)):
        pt.co=co
    for k in range(i-1,min(16,i+1)+1):
        key.value=float(i==k)
        key.keyframe_insert('value',frame=turn_frame(k))

# Export the actual evaluated geometry, retaining five cross sections
# across the fold. The mobile renderer interpolates between sections.
bpy.context.view_layer.update()
def seek(frame):
    scene.frame_set(int(frame),subframe=frame-int(frame))
    return bpy.context.evaluated_depsgraph_get()

poses=[]
for i in range(17):
    evaluated=leaf.evaluated_get(seek(turn_frame(i)))
    coords=[]
    for j in [0,3,6,9,12]:
        for k in [0,2,4,6,8,10]:
            x,y,z=evaluated.data.vertices[j*(cols+1)+k].co
            coords.extend([round(x*100+128-99*j/rows,2),round(159-y*100-173*j/rows,2)])
    poses.append(coords)
assert poses[0][10]>57 and poses[-1][10]<-47
curves={}
for name,times in tracks.items():
    values=[]
    for a,b in [times[:2],times[2:]]:
        for i in range(17):
            dep=seek(start+60*(a+(b-a)*i/16))
            values.append(round(control.evaluated_get(dep)[name],5))
    curves[name]=[list(times),values]
    assert values[0]==values[-1]==0 and values[16]==values[17]==1
payload='// Generated by motion/blender/rig.py from the Blender dependency graph.\n'
payload+='export const gesture = '+json.dumps(curves,separators=(',',':'))+' as const;\n'
payload+='export const turn = '+json.dumps(poses,separators=(',',':'))+';\n'
(root/'shared/src/scenes/express/poses.ts').write_text(payload,encoding='utf8')
scene.frame_set(381)
print(scene.name,len(payload),poses[8][:12])
