# lumen-motion

Lumen's animations and scene previews, made with [Remotion](https://www.remotion.dev).

| Composition | Size | Used in |
|---|---|---|
| `Welcome` | 1920x1080, 7 s | desktop first launch (`desktop/public/motion/welcome.mp4`) |
| `WelcomePortrait` | 1080x1920, 7 s | Android first launch (`mobile/assets/motion/welcome-portrait.mp4`) |
| `Loading` | 512x512, 2 s seamless loop | both apps while starting (`loading.mp4`) |
| `SteamExpress` | 1280x720, 15 s at 60 fps | standalone review of the passenger and train scene |

- `pnpm dev`: Remotion Studio to preview and tweak.
- `pnpm render:apps` renders the two welcome videos and the loading loop (H.264) and copies them into the sibling `desktop` and `mobile` repos.

## Review Steam Express

This composition stages nine shots in rainy evening light. The live theme still owns real weather, time and tap input. The preview uses local copies of the cabin and reader paintings in `public/express`. The local remocn adaptations of [Backdrop](https://remocn.dev/r/backdrop.json) and [ParallaxDepth](https://remocn.dev/r/parallax-depth.json) stay under `src/components/remocn`. The opening gives the two-second parallax movement 120 frames and holds its final position for 30 more.

Use Node 24 and PowerShell from this directory to regenerate only the stills. The frame list comes from the same shot boundaries as the composition. The last frame of each shot is included before the next one starts.

```powershell
$frames = node scripts/review-express.mjs --frames
if ($LASTEXITCODE -ne 0) { throw "Timeline check failed" }
pnpm.cmd exec remotion render SteamExpress out/express-frames "--frames=$frames" --image-format=png --concurrency=3
if ($LASTEXITCODE -ne 0) { throw "Still render failed" }
node scripts/review-express.mjs
```

Open `out/steam-express/index.html` to compare the 27 PNGs. Keep the images beside the HTML file. Select a still and use the arrow keys to move through the set. Esc closes the enlarged view.

Remotion is free for individuals and companies of up to 3 people; larger companies need a company license.
