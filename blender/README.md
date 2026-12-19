# Steam Express passenger review

The 15-second study uses 60 frames per second. Blender frame 1 corresponds to still 000. The review camera follows the passenger in fixed daylight. Live.html runs the interactive shared renderer with weather and hair taps.

The Blender control curves in rig.py export to shared/src/scenes/express/poses.ts. The passenger uses layered artwork, a facial atlas and a newspaper mesh with shape keys. After changing the timing, regenerate the plates and the packed scene. If reader.ts changes, check the capture boundaries in plates.mjs. Keep the Remotion expression drawing in sync with shared.

Run from C:\Lumen\motion with the adjacent shared and desktop checkouts, dependencies installed with pnpm, Node 24, Chrome and Blender 5.3. Stop on the first error.

```powershell
$blender = "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"
& $blender --background --factory-startup --python-exit-code 1 --python blender/rig.py
node blender/plates.mjs
& $blender --background --factory-startup --python-exit-code 1 --python blender/rig.py --python blender/assemble.py
$frames = node scripts/review-express.mjs --frames
& $blender --background 'out/blender/passenger-library.blend' --python-exit-code 1 --python blender/stills.py -- "$frames"
node blender/expressions.mjs
node blender/preview.mjs
node scripts/review-express.mjs out/blender/proof
```

Open out/blender/Steam Express review.blend for the packed project or out/blender/gallery/index.html for the nine start, middle and end comparisons. The intermediate passenger library has no startup workspace.
