"""Run in a background instance on the saved blend. Never modify its camera on disk."""
import bpy
from pathlib import Path
import sys
s=next(scene for scene in bpy.data.scenes if scene.name.startswith("Steam Express | Passenger"))
assert all(i.packed_file for i in bpy.data.images if i.filepath and i.users)
# A library contains only our scene. Give it its own startup workspace.
bpy.context.window.scene=s
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_perspective='CAMERA'
        space.overlay.show_overlays=False
        space.shading.type='MATERIAL'
s.render.resolution_x,s.render.resolution_y=1280,720
for frame,x,y,width in [(1,8.36,4.705,16.71),(151,10.65,4.65,11.8),(295,10.65,4.65,11.8),
                        (365,11.9,5.05,9),(493,11.9,5.05,9),(572,13.68,4.1,5.8),
                        (751,13.68,4.1,5.8),(867,8.36,4.705,16.71),(900,8.36,4.705,16.71)]:
    s.camera.location.xy=(x,-y)
    s.camera.keyframe_insert("location",frame=frame)
    s.camera.data.ortho_scale=width
    s.camera.data.keyframe_insert("ortho_scale",frame=frame)
s.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(Path(bpy.data.filepath).parent/'Steam Express review.blend'),copy=True,compress=True)
folder=Path(bpy.data.filepath).parent/'proof'
folder.mkdir(exist_ok=True)
s.render.resolution_x,s.render.resolution_y=1280,720
if hasattr(s,'eevee') and hasattr(s.eevee,'taa_render_samples'):s.eevee.taa_render_samples=12
for frame in map(int,sys.argv[-1].split(',')):
    s.frame_set(frame+1)
    s.render.filepath=str(folder/f'element-{frame:03d}.png')
    bpy.ops.render.render(write_still=True,scene=s.name)
