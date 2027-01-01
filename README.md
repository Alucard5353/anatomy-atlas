# 3D Human Anatomy Atlas & Quiz

Interactive multilingual 3D anatomy atlas and recall quiz built with Three.js and Draco-compressed meshes, localized in **English (`EN`)**, **Latin (`LA`)**, **Russian (`RU`)**, **Arabic (`AR`, full RTL)**, and **Spanish (`ES`)**.  
Powered by open-source anatomical data from **Z-Anatomy** and **BodyParts3D** (CC BY-SA).

**[Open the Live Demo →](https://alucard5353.github.io/anatomy-atlas/)**

---

## Key Features

### Explore & Quiz Modes
- **Interactive 3D Inspection:** Tap any structure to highlight, multi-select, or isolate it, inspect **3D anatomical landmark callouts**, and view localized names, Latin terminology, and clinical notes.
- **Expandable Floating Info Sheet (`#floating-info-sheet`):** Collapsible bottom/side sheet with responsive desktop, tablet, and phone layouts (plus RTL mirroring in Arabic).
- **Floating `Info` & `Show All` Pills:** When you dismiss the info sheet while a region is active, tap the floating **`Info`** (`Инфо` / `معلومات`) pill next to **`Show All`** to reopen the full card without losing your selection or 3D highlight.
- **Multi-Select & Custom Selection Pool:** Toggle **Multi-Select** from the bottom dock to pick any mix of 3D structures with a live selection count and two compact action rows:
  - *Core actions:* **`Isolate`**, **`Hide`**, **`Ghost`** (persistent across hover), and **`Clear`**.
  - *Extended actions:* **`Undo`** (multi-step visibility stack), **`Show All (N)`** (header pill + standalone floating restore chip that stays visible even after closing Multi-Select), **`Fade Others`**, **`Bilateral`** (auto-adds matching `.l`/`.r` pairs), **`Invert`**, **`Quiz`** (launches a focused custom quiz pool), and **`Tag`** (persistent amber highlight tint).
  - Launching **`Quiz`** from a selection opens the standard centered setup panel with **`Selection Pool: N structures`** and a **`Use Full Pool`** reset button (hiding redundant Region/System pickers while the custom pool is active).
- **Quiz Mode Overhaul & Spaced Repetition:**
  - *Responsive placement & collapse toggle:* The **Quiz Setup** modal stays centered before starting; once started, the active Quiz card docks to the **right side** on desktop/tablet landscape (compact bottom bar on mobile portrait) with a working **`Tap to collapse` / `Tap to expand`** handle so the 3D model stays unobstructed.
  - *Dynamic capability checkboxes (`Array.prototype.some()`):* **Include Landmarks (processes, foramina, canals)** enables when at least one bone is in the pool; **Include Origin / Insertion** and **Include Innervation** enable whenever *any* qualifying structure is present (even in mixed selections) and auto-uncheck when disabled.
  - *Strict same-language, same-category Multiple Choice distractors:* **Origin / Insertion** questions draw strictly from other muscles’ O/I strings; **Innervation** questions draw strictly from nerve innervation fields; **Identify** questions match the same system with laterality (`Left` / `Right` / `(L)` / `(R)`) and `Origin:` / `Insertion:` / `Innervation:` prefixes stripped.
  - *Smart camera framing & highlights:* Automatically frames each highlighted target mesh via a tight `THREE.Box3` bounding box from its outward-facing side (smooth lerp, immediately canceled on manual orbit/pan). **Identify** questions keep a persistent highlight until advancing/exiting; **Origin / Insertion / Innervation** questions pulse for **3 seconds** while framing, then cleanly restore the muscle’s normal material.
  - *Structured learning:* Includes exam decks, Leitner SRS tracking (`Review Missed`, `★ Flagged Only`, `Due for Review`), Language Bridge, Course Hierarchy, Muscle & Clinical, and Weak Spots modes.

### Surgical Regions & Spaces (30 Regions + 9 Abdominal Regions)
Toggle **`Regions`** inside **Head & Neck**, **Torso**, **Upper Limb**, **Lower Limb**, or **Full Body** (which exposes all 30 regions grouped with compact dividers):

| Group | Included Regions & Spaces |
| --- | --- |
| **Head & Neck (8)** | Parotid Region, Buccal Region, Temporal Region, Infratemporal Space, Submandibular Space, Sublingual Space, Submental Space, Pterygomandibular Space |
| **Torso (2 + 9)** | Pleural / Lungs, Mediastinum / Heart, **9 Abdominal Regions** |
| **Upper Limb (8)** | Axilla, Cubital Fossa, Anterior Arm, Posterior Arm, Anterior Forearm, Posterior Forearm, Carpal Tunnel, Anatomical Snuffbox |
| **Lower Limb (12)** | Femoral Triangle, Adductor Canal (Hunter’s), Gluteal Region, Popliteal Fossa, Anterior Thigh, Medial Thigh, Posterior Thigh, Anterior Leg, Lateral Leg, Superficial Posterior Leg, Deep Posterior Leg, Tarsal Tunnel |

- **3D Depth-Contour Outlines:**
  - *Organic spaces & compartments* render a smooth **`THREE.CatmullRomCurve3`** superficial contour, a dashed deep-floor loop, 10 connecting depth ribs, and a soft translucent accent ribbon (clamped to anatomical bone/joint bands so contours hug only the true space).
  - *Classic triangles & fossae* (**Anatomical Snuffbox**, **Femoral Triangle**, **Cubital Fossa**, **Popliteal Fossa**) use explicit anchor-based geometric triangles/diamonds derived directly from wrist, inguinal, elbow, and knee landmarks.
- **Two-Tier Highlighting:** Keeps primary soft-tissue/muscular boundaries and contents at full opacity (`1.0`) in their original colors while rendering supporting bony boundary walls semi-transparent (`0.50`, `depthWrite: false`) and non-region anatomy as soft ghosts (`0.08`).
- **Side Filter (`R | L | Both`):** Isolate a single side for bilateral spaces (defaulting to one clean side on lateral head/neck regions) or compare both sides together.
- **Info-Sheet View Controls:** Active surgical regions include localized **`Isolate`** (with live **`☐ Nerves`** and **`☐ Vessels`** checkboxes for passing neurovascular structures) and **`Fade Others`** pills right beneath the title.
- **Automatic Cleanup:** Clearing, hiding primary layers, switching body regions, or clicking **`Show All`** disposes active 3D outlines, clears clipping planes, and resets view controls.

### 9 Abdominal Regions (Torso)
- **3D-Projected 3×3 Grid:** Anchored directly to the anterior abdominal wall (`rectus abdominis`, `xiphoid process`, and obliques), moving and scaling dynamically as you orbit, zoom, or pan and fading out smoothly from the posterior view.
- **Coronal CT-Style Clipping Plane (`Slice`):** Uses Three.js local clipping to peel away anterior ribs, sternum, and abdominal wall muscles so underlying viscera remain in full original color (`opacity: 1.0`).
- **Compact `Slice` Control:** Drag the `0–100` range slider or tap **`Wall` / `Peel` / `Deep`** (`EN / RU / AR`) presets; active quadrants use a subtle border/tint so organs stay unobstructed.
- **Clinical Notes (`EN / RU / AR`):** Every square lists **Anatomical Planes**, **Key Organs**, and **Clinical Relevance** (e.g., Murphy’s sign, Kehr’s sign, McBurney’s point, diverticulitis, AAA).

### Interactive 12-Step Live Walkthrough
- Non-blocking guided tour where each step drives the real app state automatically (language switcher, theme/accent, body regions, layers, sample structure selection, info sheet handle, **`Parotid Region`** demo, **`R | L | Both`** toggle, 3D depth outline framing, **9 Abdominal Regions** 3×3 grid, and floating **`Info`** / **`Show All`** pills).
- Orbiting, zooming, panning, and clicking stay unlocked throughout the tour.
- Accessible anytime via the **`🧭 Replay Tour`** (`Пройти тур` / `إعادة الجولة`) pill inside the Menu drawer.

### Customization, 5-Language Localization & Offline Support
- **Persistent Appearance:** Decoupled **Light / Dark** mode and selectable accent colors (**Ocean**, **Amber**, **Indigo**).
- **5-Language Support (`EN / LA / RU / AR / ES`):** Switches interface strings, structure names (`answers.en` / `answers.la` / `nameRu` / `nameAr` / `nameEs`), landmarks, surgical notes, and tour text on the fly with RTL layout support for Arabic.
- **Normalized Multilingual Metadata (`parts.json`):** 1,066 total entries with full 5-language display names and `landmarks` coverage (`934`), plus normalized **`muscleInfoEn` / `muscleInfoRu` / `muscleInfoAr` / `muscleInfoEs`** objects (`{ origin, insertion, innervation, action }`) across all **223** muscles (strictly routed by active language so Russian/Arabic/Spanish never leak into English quizzes).
- **Offline-Ready PWA:** Service worker (`sw.js`) caches core assets and Draco 3D models (`whole_body_draco.glb`) for fast repeat loads and offline use. Current cache version: **`APP_CACHE = 'anatomy-atlas-v387'`** — hard-reload (`Ctrl+Shift+R` / `Cmd+Shift+R`) after updates if a service worker cache is active.

---

## Controls & Navigation

| Action | Control |
| --- | --- |
| **Orbit** | Left-drag (desktop) / 1-finger drag (touch) |
| **Zoom** | Mouse wheel / 2-finger pinch |
| **Pan** | Right-drag or Shift-drag / 2-finger drag |
| **Select / Inspect** | Click or tap any 3D structure |
| **Body Regions** | Switch **Head & Neck**, **Torso**, **Upper Limb**, **Lower Limb**, or **Full Body** |
| **Anatomy Layers** | Toggle **Bones**, **Muscles**, **Vessels**, **Nerves**, **Teeth**, and organ systems |
| **Surgical Regions** | Click **`Regions`** inside any body region (or **Full Body**) |
| **Multi-Select** | Tap **`Select`** in the bottom dock to batch `Isolate`, `Hide`, `Ghost`, `Fade Others`, `Bilateral`, `Invert`, `Tag`, or `Quiz` |
| **Reset View / Exit** | Tap the floating **`Show All`** pill (or **`Undo`** / **`Show All (N)`** restore chip) |
| **Reopen Notes** | Tap the floating **`Info`** pill when the sheet is dismissed |
| **Menu Drawer** | **Search**, **Theme & Accent**, **Mode (Explore / Quiz)**, **Replay Tour**, **Report a Bug**, and **Suggest a Feature** |

---

## Project Structure

```text
.
├── index.html                  # App markup, responsive layout, Light/Dark & accent CSS
├── app.js                      # Three.js scene, Explore/Quiz logic, Multi-Select, surgical regions, CT slice, 12-step tour
├── src/
│   ├── cvs_flow.js             # Full-body 4-phase directional CVS Flow 3D animation & HUD
│   ├── course_trace.js         # Anatomical lineage, traveling-wave shader & 3D/2D course trace overlay
│   ├── flow_chart.js           # Interactive pan/zoom Parent Trees & CVS Flowchart viewer
│   ├── parent_trees.js         # Canonical arterial, venous & nerve (CN I–XII, plexuses) hierarchies
│   ├── zanatomy_loader.js      # Z-Anatomy GLB node loader, classification, mirroring & pin generation
│   ├── i18n.js                 # Multilingual helpers & label overrides
│   ├── labels.js               # 3D label/pill sizing & projection helpers
│   ├── overlay_bounds.js       # Safe viewport bounds & vertical collision relaxation
│   ├── region_outlines.js      # 3D depth-contour outlines for surgical spaces
│   ├── slice_mode.js           # Coronal CT-style clipping plane controls
│   ├── slice_quiz.js           # Slice quiz helpers
│   ├── explore_card.js         # Explore info card rendering
│   ├── quiz.js                 # Quiz utilities
│   └── ui.js                   # Camera signature & shared UI helpers
├── parts.json                  # 1,066 anatomical entries, 5-language names, landmarks & normalized muscleInfoEn/Ru/Ar/Es (223 muscles)
├── sw.js                       # Service worker for offline caching (APP_CACHE = 'anatomy-atlas-v387')
├── manifest.json               # Web app manifest for PWA installation
├── models/
│   └── whole_body_draco.glb    # Draco-compressed full-body 3D anatomy mesh
└── icons/
    ├── icon-192.png
    └── icon-512.png
```

---

## Running Locally

Because ES modules, `.glb` fetching, and the Service Worker require HTTP(S) rather than `file://`, serve the directory with any local static server:

```bash
# Python 3
python -m http.server 8000

# or Node.js (npx)
npx serve .
```

Then open `http://localhost:8000` in your browser. When updating `app.js`, `index.html`, or any module in `src/`, bump **`APP_CACHE`** in `sw.js` (currently `anatomy-atlas-v387`) and hard-reload if an older service worker cache is active so clients receive the latest assets immediately.

---

## Credits & License

- **3D Anatomical Models:** [Z-Anatomy](https://www.z-anatomy.com/) and [BodyParts3D](https://lifesciencedb.jp/bp3d/) (Database Center for Life Science), licensed under **Creative Commons Attribution-ShareAlike (CC BY-SA)**.
- **3D Rendering:** [Three.js](https://threejs.org/) with Draco mesh compression.
