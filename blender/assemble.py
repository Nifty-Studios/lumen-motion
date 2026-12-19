"""Run after rig.py and plates.mjs in the new passenger scene."""
import bpy, math, json
from pathlib import Path
s = bpy.context.scene
assert s.name.startswith('Steam Express | Passenger')
out = Path('C:/Lumen/motion/out/blender')
layers = json.loads((out/'keys.json').read_text())
paper = next(o for o in s.objects if o.name.startswith('Fold pivot'))
leaf = next(o for o in s.objects if o.name.startswith('Turning sheet'))
def paint(item, name, reverse=False, verso=False):
    mat=bpy.data.materials.new('Ink | '+name)
    if not mat.use_nodes: mat.use_nodes=True
    item.data.materials.append(mat)
    tree=mat.node_tree
    tree.nodes.clear()
    new,link=tree.nodes.new,tree.links.new
    def tex(label,flip):
        t=new('ShaderNodeTexImage')
        path=out/(label+'.png') if label!='cabin' else out.parent.parent/'public/express/cabin.png'
        t.image=bpy.data.images.load(str(path),check_existing=False)
        t.image.pack()
        t.extension='EXTEND'
        if flip or label=='Reaction':
            transform=new('ShaderNodeVectorMath')
            transform.operation='MULTIPLY_ADD'
            transform.inputs[1].default_value=(-1,1,1) if flip else (1/18,1/20,1)
            bias=transform.inputs[2]
            if flip: bias.default_value=(1,0,0)
            else:
                last=None
                for row in layers[label]['keys']:
                    k=row[6]
                    if k==last: continue
                    bias.default_value=(k%18/18,(19-k//18)/20,0)
                    bias.keyframe_insert('default_value',frame=row[0])
                    last=k
                for curve in tree.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
                    for key in curve.keyframe_points:key.interpolation='CONSTANT'
            link(new('ShaderNodeTexCoord').outputs['UV'],transform.inputs[0])
            link(transform.outputs[0],t.inputs[0])
        return t
    t=tex(name,reverse)
    color=t.outputs[0]
    if verso:
        mix=new('ShaderNodeMixRGB')
        link(new('ShaderNodeNewGeometry').outputs['Backfacing'],mix.inputs[0])
        link(color,mix.inputs[1])
        link(tex('Page2',True).outputs[0],mix.inputs[2])
        color=mix.outputs[0]
    em=new('ShaderNodeEmission')
    link(color,em.inputs[0])
    blend=new('ShaderNodeMixShader')
    link(t.outputs[1],blend.inputs[0])
    link(new('ShaderNodeBsdfTransparent').outputs[0],blend.inputs[1])
    link(em.outputs[0],blend.inputs[2])
    link(blend.outputs[0],new('ShaderNodeOutputMaterial').inputs['Surface'])

def plate(name,z,w,h):
    m=bpy.data.meshes.new(name)
    m.from_pydata([(x*w/200,y*h/200,0) for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]],[],[(0,1,2,3)])
    m.update()
    uv=m.uv_layers.new()
    for loop,pair in zip(uv.data,[(0,0),(1,0),(1,1),(0,1)]):loop.uv=pair
    ob=bpy.data.objects.new(name,m)
    s.collection.objects.link(ob)
    ob.location.z=z
    paint(ob,name)
    return ob

def key(ob,frame,x,y,rot,sx=1,sy=1):
    ob.location.xy=(x/100,-y/100)
    ob.rotation_euler.z=-rot
    ob.scale=(sx,sy,1)
    for prop in ('location','rotation_euler','scale'):ob.keyframe_insert(prop,frame=frame)

wall=plate('cabin',0,1672,941)
wall.location=(8.36,-4.705,0)
order=['Airship','Rail','Tug','Far glove','Skirt','Bodice','Shoulder','Head','Reaction','Hat','Collar','Belt','Far fingers','Sleeve','Cuff','Hand']
for i,name in enumerate(order):
    d=layers[name]
    ob=plate(name,.065*(i+1) if i<12 else 2.1+.07*(i-12),d['w'],d['h'])
    if name in ("Airship","Tug","Rail"):
        d["keys"]=[[f,*d["keys"][0][1:]] for f in range(1,901,3)]
    prev=None
    for frame,x,y,r,sx,sy,*extra in d['keys']:
        t=(frame-1)/60
        if name=='Airship':
            x+=8.4*t
            y+=7*math.sin(.095*t)+2*math.sin(.38*t)
            r=.012*math.sin(t*.35)
        if name=='Tug':
            growth=(1-.927*44/69)/(1-.927*(44+t)/69)
            x+=162*(growth-1)
            y+=67*(growth-1)+math.sin(2*t)*.7
            sx=sy=growth
        if name=='Rail':
            x+=12*t-12
            y-=(12*t-12)*.006
        if name=='Far fingers':
            # The hand stays at the left edge of the stack.
            key(paper,frame,1350,693,r)
        if prev is not None:r=prev+math.remainder(r-prev,math.tau)
        prev=r
        if name not in ('Belt','Skirt','Reaction'):
            key(ob,frame,x,y,r,sx,sy)
        else:
            ob.location.xy=(x/100,-y/100)
            break
paint(leaf,'Page1',verso=True)
for side in [0,1]:
    data=leaf.data
    ref=data.shape_keys.key_blocks[-1 if side else 0]
    m=bpy.data.meshes.new('Stack')
    m.from_pydata([tuple(p.co) for p in ref.data],[],[tuple(p.vertices) for p in data.polygons])
    m.update()
    uv=m.uv_layers.new()
    for a,b in zip(uv.data,data.uv_layers.active.data):a.uv=b.uv
    item=bpy.data.objects.new('Left stack' if side else 'Right stack',m)
    s.collection.objects.link(item)
    item.parent=paper
    item.location.z=.86
    paint(item,'Page0' if side else 'Page3',reverse=bool(side))
s.frame_set(381)
s.render.filepath=str(out/'still.png')
s.render.image_settings.file_format='PNG'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_perspective='CAMERA'
        space.overlay.show_overlays=False
        space.shading.type='MATERIAL'
bpy.data.libraries.write(str(out/'passenger-library.blend'),{s},fake_user=True,compress=True)
print(s.name,len(s.objects))
