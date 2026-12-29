# 3D Human Anatomy Atlas & Quiz

Interactive multilingual 3D anatomy atlas and recall quiz built with Three.js and Draco-compressed meshes, localized in **English (`EN`)**, **Russian (`RU`)**, and **Arabic (`AR`)** with full RTL support.  
Powered by open-source anatomical data from **Z-Anatomy** and **BodyParts3D** (CC BY-SA).

**[Open the Live Demo →](https://alucard5353.github.io/anatomy-atlas/)**

---

## Key Features

### Explore & Quiz Modes
- **Interactive 3D Inspection:** Tap any structure to highlight, multi-select, or isolate it, inspect **3D anatomical landmark callouts**, and view localized names, Latin terminology, and clinical notes.
- **Expandable Floating Info Sheet (`#floating-info-sheet`):** Collapsible bottom/side sheet with responsive desktop, tablet, and phone layouts (plus RTL mirroring in Arabic).
- **Floating `Info` & `Show All` Pills:** When you dismiss the info sheet while a region is active, tap the floating **`Info`** (`Инфо` / `معلومات`) pill next to **`Show All`** to reopen the full card without losing your selection or 3D highlight.
- **Recall Quiz & Spaced Repetition:** Test yourself by region and system with structured exam decks, Leitner SRS tracking, and instant feedback.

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

### Customization, Localization & Offline Support
- **Persistent Appearance:** Decoupled **Light / Dark** mode and selectable accent colors (**Ocean**, **Amber**, **Indigo**).
- **Live Trilingual UI (`EN / RU / AR`):** Switches interface strings, structure names, landmarks, surgical notes, and tour text on the fly with RTL layout support for Arabic.
- **Offline-Ready PWA:** Service worker (`sw.js`) caches core assets and Draco 3D models (`whole_body_draco.glb`) for fast repeat loads and offline use.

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
| **Reset View / Exit** | Tap the floating **`Show All`** pill |
| **Reopen Notes** | Tap the floating **`Info`** pill when the sheet is dismissed |
| **Menu Drawer** | **Search**, **Theme & Accent**, **Mode (Explore / Quiz)**, **Replay Tour**, **Report a Bug**, and **Suggest a Feature** |

---

## Project Structure

```text
.
├── index.html                  # App markup, responsive layout, Light/Dark & accent CSS
├── app.js                      # Three.js scene, Explore/Quiz logic, surgical regions, 3D outlines, CT slice, 12-step tour, EN/RU/AR i18n
├── parts.json                  # Anatomical metadata, FMA keys, and trilingual names
├── sw.js                       # Service worker for offline caching (versioned CACHE_NAME)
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

Then open `http://localhost:8000` in your browser. When updating `app.js` or `index.html`, increment `CACHE_NAME` in `sw.js` so clients receive the latest assets immediately.

---

## Credits & License

- **3D Anatomical Models:** [Z-Anatomy](https://www.z-anatomy.com/) and [BodyParts3D](https://lifesciencedb.jp/bp3d/) (Database Center for Life Science), licensed under **Creative Commons Attribution-ShareAlike (CC BY-SA)**.
- **3D Rendering:** [Three.js](https://threejs.org/) with Draco mesh compression.
