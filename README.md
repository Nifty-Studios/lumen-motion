# lumen-motion

Lumen's welcome and loading animations, made with [Remotion](https://www.remotion.dev).

| Composition | Size | Used in |
|---|---|---|
| `Welcome` | 1920x1080, 7 s | desktop first launch (`desktop/public/motion/welcome.mp4`) |
| `WelcomePortrait` | 1080x1920, 7 s | Android first launch (`mobile/assets/motion/welcome-portrait.mp4`) |
| `Loading` | 512x512, 2 s seamless loop | both apps while starting (`loading.mp4`) |

- `pnpm dev`: Remotion Studio to preview and tweak.
- `pnpm render:apps`: renders all three (H.264) and copies them into the sibling `desktop` and `mobile` repos.

Remotion is free for individuals and companies of up to 3 people; larger companies need a company license.
