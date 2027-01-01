# Architecture Notes

This app uses native ES modules served directly without a bundler, with `sw.js` precaching code in `APP_CACHE` (`anatomy-atlas-v303`) and keeping large GLB/Draco assets separate in `MODEL_CACHE` (`anatomy-models-v1`).

## Module Split

All extracted modules have zero circular imports and receive runtime state/callbacks via explicit `ctx` / `deps` injection:

- `app.js` — Scene setup, WebGL render loop (`animate`), material pooling (`BASE_MATERIAL_POOL`), single-source visual state (`applyMeshVisualState`), surgical region clipping/ghosting, and input wiring.
- `src/zanatomy_loader.js` — Z-Anatomy node classification, metadata entry builder, geometry bakers, and procedural pin generator (`buildZAnatomyEntry`, `classifyZAnatomyNode`, `generateZAnatomyPinsForMesh`).
- `src/explore_card.js` — Explore structure info card renderer split into cohesive section builders (`renderExploreCardHeader`, `renderExploreCardActions`, `renderExploreCardPinControls`, `renderExploreCardCourseLineage`, `renderExploreCardCalibrationBox`, `renderExploreCardLandmarks`, `renderExploreCard`).
- `src/course_trace.js` — Anatomical lineage/innervation token helpers plus Trace Course 3D/2D overlay builder and layout sync (`buildCourseTraceOverlayItems`, `syncCourseTraceOverlay`) using module-level scratch `Vector3` / `Box3` / array buffers.
- `src/labels.js` — Donut-band solver, SVG leader-line updater, slice leader-line projection (`syncSliceLeaderLines`), and pin callout layout (`updatePinCalloutLayout`) using shared scratch vectors/boxes.
- `src/quiz.js` — Weak Spots SRS helpers, bilateral normalization, Language Bridge, and extra quiz builders (`buildHierarchyQuestion`, `buildMuscleClinicalQuestion`, `renderExtraQuizQuestion`).
- `src/region_outlines.js` — Explicit and auto-computed surgical region outline point builders.
- `src/parent_trees.js`, `src/i18n.js`, `src/ui.js` — Static hierarchy tables, localization helpers, and UI/camera signature utilities.

## Key Engineering Lessons

- **Hover raycasting (`intersectTriangle` spikes):** Three.js `intersectObjects(list, false)` tests triangles on every mesh whose bounding sphere overlaps the ray. Pre-filtering with `_isMeshRaycastEligible` (skipping hidden, ghost shell, fascia, and non-interactive meshes), testing local-space AABBs, sorting candidates front-to-back by `tNearSq`, shrinking `raycaster.far = bestDist`, and early-exiting cuts triangle intersection drastically. Coalescing `pointermove` and `controls` `end` through `queueHoverRaycast` prevents duplicate stacked RAF checks.
- **Surgical region ghost hover guards:** Always check `isSurgicalRegionGhostActive()` and `isKeyPermittedByActiveRegion(key)` (including empty-key guards) before mutating hover visual state or returning candidates from `getVisibleSystemMeshes()`.
- **Cross-realm `RegExp` serialization:** Keep `RegExp` definitions compiled natively inside their owning ES module (e.g., `src/zanatomy_loader.js`) and avoid serializing regex objects across boundaries or modifying `data/surgical_regions.json` unnecessarily.
- **Orbit-first rendering:** During active camera lerps or user orbit (`_isOrbiting || _isPointerButtonDown`), `animate()` fades and defers DOM/SVG/callout syncs and executes one clean sync pass once settled.
