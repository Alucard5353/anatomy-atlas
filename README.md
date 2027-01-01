# 3D Human Anatomy Atlas & Quiz

Interactive multilingual 3D anatomy atlas and spaced-repetition recall quiz built with **Three.js** and Draco-compressed meshes (**EN**, **LA**, **RU**, **AR RTL**, **ES**). Powered by Z-Anatomy and BodyParts3D (CC BY-SA).

## Features
- **Incremental Region Loading:** Additive merging across Head & Neck, Torso, Upper Limb, Lower Limb, and Full Body without full-scene rebuilds.
- **Framing & Inspection:** `THREE.Box3` lerp framing (canceled on drag/pinch), Center, Fade Others, Isolate, Open Window, and Trace Course.
- **Mobile & Tablet Guards:** DPR cap, `touch-action: none`, safe-area insets, bottom-sheet framing offset, and low-memory prewarm guards.
- **Multi-Select & Quiz:** Batch Isolate/Hide/Ghost/Bilateral/Invert/Tag/Undo, custom quiz pools, same-language distractors, Leitner SRS, and 30 surgical regions + 9 abdominal regions (CT slice).
- **PWA:** Service worker caching (`APP_CACHE = 'anatomy-atlas-v484'`).

## Run
Serve over HTTP(S) (`python -m http.server 8000` or `npx serve .`). Bump `APP_CACHE` in `sw.js` after updates and hard-reload.
