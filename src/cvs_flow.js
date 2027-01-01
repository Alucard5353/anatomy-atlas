/**
 * src/cvs_flow.js — Full-Body 3D Sequential "Max Trace Course" CVS Flow Animation.
 *
 * Clones each vessel mesh's material while active so Z-Anatomy meshes that share a single
 * Three.js material NEVER light up or flash together across the whole body.
 *
 * 4 sequential phases driven by continuous floating-point BFS wave position from src/parent_trees.js:
 *   1. Systemic Arterial Outflow (rich crimson-coral + radial systolic swell via ARTERIAL_TOPO_DEPTH)
 *   2. Capillary Bed Hand-off (soft violet tint ONLY on distal/terminal leaf ends — zero trunk flash)
 *   3. Systemic Venous Return (smooth cyan-blue reverse BFS via VENOUS_TOPO_DEPTH)
 *   4. Pulmonary Loop (RV -> Pulmonary trunk -> Pulmonary arteries -> Pulmonary veins -> LA + heartbeat pulse)
 */
import * as THREE from 'three';
import { VESSEL_PARENT_MAP, ARTERIAL_TOPO_DEPTH, VENOUS_TOPO_DEPTH } from './parent_trees.js';
import { ensureCoursePulseShader } from './course_trace.js';

let _cvsActive = false;
let _cvsPlaying = true;
let _cvsSpeed = 1.0;
let _cvsPhaseTime = 0;
let _cvsShaderTime = 0;
let _cvsPrevPhaseIdx = -1;
let _cvsLoopCount = 0;
let _cvsLastSec = -1;
const _cvsHeartPos = new THREE.Vector3(0, 1.32, 0.04);
const _cvsArtOrigin = new THREE.Vector3(0, 1.32, 0.04);
let _cvsMaxVeinDist = 1.05;
let _cvsMaxArtDist = 1.05;
let _cvsHudEl = null;
let _cvsPhaseLabelEl = null;
let _cvsProgressFillEl = null;
let _cvsTrackEl = null;
let _cvsSegEls = [];
let _cvsSegLabelEls = [];
let _cvsSavedMeshes = [];   // { mesh, origMaterial, clonedMats[], origScale, isHeartChamber }
let _cvsVesselRecs = [];    // per-cloned-material state for vessels
let _cvsFadeMats = [];      // non-vascular materials faded softly while active
let _cvsPhases = [];
let _cvsScrubbing = false;

const SPEED_OPTIONS = [0.5, 1, 2];
const SEC_PER_DEPTH_STEP = 0.85;
const INACTIVE_DIM_FACTOR = 0.65; // ~35% darker resting tone — zero white/cyan washout

const COLOR_ART = new THREE.Vector3(0.92, 0.12, 0.12);  // Rich oxygenated crimson-coral
const COLOR_CAP = new THREE.Vector3(0.76, 0.30, 0.96);  // Soft organic violet-magenta
const COLOR_VEIN = new THREE.Vector3(0.16, 0.62, 0.96); // Calm shimmering cyan-blue (no white blowout)
const COLOR_PULM = new THREE.Vector3(0.78, 0.38, 0.98); // Gentle pulmonary violet-magenta
const _tmpColor = new THREE.Color();
const _tmpColor2 = new THREE.Color();
const _tmpVec = new THREE.Vector3();

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const MAJOR_TRUNK_RX = /\b(aorta|aortic|carotid|subclavian|iliac|vena cava|brachiocephalic|jugular|ventricle|atrium|pulmonary trunk|femoral|popliteal|brachial|axillary|portal|azygos|celiac)\b/i;
const HEART_CHAMBER_RX = /\b(right ventricle|left ventricle|left atrium|right atrium)\b/i;
const HEAD_NECK_VEIN_RX = /\b(jugular|facial|temporal|occipital|auricular|maxillary|ophthalmic|orbital|retromandibular|cerebral|dural|sagittal|transverse|sigmoid|cavernous|petrosal|straight sinus|cranial|scalp|supraorbital|supratrochlear|nasal|lingual|pharyngeal|thyroid)\b/i;
const UPPER_LIMB_VEIN_RX = /\b(cephalic|basilic|brachial|radial|ulnar|axillary|subclavian|palmar|metacarpal|digital|cubital|median antebrachial|interosseous)\b/i;
const LOWER_BODY_VEIN_RX = /\b(inferior vena cava|ivc|iliac|femoral|popliteal|saphenous|tibial|fibular|peroneal|plantar|metatarsal|dorsal venous arch|pedal|renal|hepatic|portal|splenic|mesenteric|gonadal|lumbar|sacral|gluteal|pudendal|obturator|epigastric|azygos|hemiazygos)\b/i;
const HEAD_NECK_ARTERY_RX = /\b(carotid|vertebral|cerebral|basilar|facial|temporal|maxillary|ophthalmic|occipital|lingual|thyroid|auricular|meningeal|circle of willis|communicating|cerebellar|choroidal|pontine|labyrinthine|supratrochlear|supraorbital|nasal|palatine|infraorbital|pharyngeal|cranial|brain|scalp)\b/i;
const UPPER_LIMB_ARTERY_RX = /\b(subclavian|axillary|brachial|radial|ulnar|palmar|metacarpal|digital|interosseous|profunda brachii|circumflex humeral|thoracoacromial|suprascapular)\b/i;
const LOWER_BODY_ARTERY_RX = /\b(abdominal aorta|descending aorta|thoracic aorta|iliac|femoral|popliteal|tibial|fibular|peroneal|plantar|metatarsal|dorsalis pedis|pedal|renal|celiac|hepatic|splenic|gastric|mesenteric|gonadal|lumbar|sacral|gluteal|pudendal|obturator|epigastric|profunda femoris)\b/i;

export function isFullBodyCvsFlowActive() {
  return _cvsActive;
}

function getTotalDuration() {
  let sum = 0;
  for (let i = 0; i < _cvsPhases.length; i++) {
    const d = Number(_cvsPhases[i]?.duration);
    if (Number.isFinite(d) && d > 0) sum += d;
  }
  return sum > 0.1 ? sum : 1;
}

function scrubToClientX(clientX) {
  if (!_cvsTrackEl || !_cvsPhases.length) return;
  const rect = _cvsTrackEl.getBoundingClientRect();
  if (rect.width <= 0) return;
  const pct = Math.max(0, Math.min(0.9999, (clientX - rect.left) / rect.width));
  _cvsPhaseTime = pct * getTotalDuration();
  updateFullBodyCvsFlow(_cvsLastSec >= 0 ? _cvsLastSec : performance.now() / 1000);
}

function ensureCvsHud() {
  if (_cvsHudEl) return _cvsHudEl;
  const bar = document.createElement('div');
  bar.id = 'cvs-3d-flow-hud';
  bar.style.cssText = [
    'position:fixed',
    'left:50%',
    'bottom:88px',
    'transform:translateX(-50%)',
    'z-index:35',
    'display:none',
    'flex-direction:column',
    'align-items:stretch',
    'gap:7px',
    'padding:9px 14px 10px',
    'border-radius:16px',
    'background:rgba(15,23,42,0.92)',
    'border:1px solid rgba(168,85,247,0.45)',
    'backdrop-filter:blur(12px)',
    'box-shadow:0 12px 30px rgba(0,0,0,0.52)',
    'color:#f8fafc',
    'font-size:12px',
    'min-width:min(440px,calc(100vw - 24px))',
    'max-width:calc(100vw - 24px)',
    'pointer-events:auto',
    'user-select:none'
  ].join(';');

  // Top controls row
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:nowrap;';

  const phaseLbl = document.createElement('span');
  phaseLbl.style.cssText = 'font-weight:700;font-size:12px;color:#fecaca;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
  phaseLbl.textContent = 'Systemic Arterial Outflow';

  const btns = document.createElement('div');
  btns.style.cssText = 'display:flex;align-items:center;gap:6px;flex-shrink:0;';

  const mkBtn = (txt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = txt;
    b.style.cssText = 'padding:4px 10px;border-radius:999px;border:1px solid rgba(148,163,184,0.38);background:rgba(30,41,59,0.92);color:#f1f5f9;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;';
    return b;
  };

  const playBtn = mkBtn('Pause');
  playBtn.dataset.cvsRole = 'play';
  playBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    _cvsPlaying = !_cvsPlaying;
    playBtn.textContent = _cvsPlaying ? 'Pause' : 'Play';
    _cvsLastSec = -1;
  });

  const speedBtn = mkBtn('1×');
  speedBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const idx = SPEED_OPTIONS.indexOf(_cvsSpeed);
    _cvsSpeed = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    speedBtn.textContent = `${_cvsSpeed}×`;
  });

  const exitBtn = mkBtn('Exit CVS Flow');
  exitBtn.style.borderColor = 'rgba(248,113,113,0.55)';
  exitBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    stopFullBodyCvsFlow();
  });

  btns.appendChild(playBtn);
  btns.appendChild(speedBtn);
  btns.appendChild(exitBtn);
  row.appendChild(phaseLbl);
  row.appendChild(btns);

  // Scrubbable 4-segment phase track
  const track = document.createElement('div');
  track.style.cssText = 'position:relative;height:8px;border-radius:999px;background:rgba(51,65,85,0.75);overflow:hidden;cursor:pointer;touch-action:none;display:flex;gap:2px;';

  const segColors = ['#ef4444', '#a855f7', '#38bdf8', '#c084fc'];
  const segLabels = ['Arterial Outflow', 'Capillaries', 'Venous Return', 'Pulmonary Loop'];
  const segRow = document.createElement('div');
  segRow.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:4px;font-size:10px;color:rgba(203,213,225,0.82);text-align:center;font-weight:600;letter-spacing:0.01em;';

  _cvsSegEls = [];
  _cvsSegLabelEls = [];
  for (let i = 0; i < 4; i++) {
    const seg = document.createElement('div');
    seg.style.cssText = `flex:1;height:100%;background:${segColors[i]};opacity:0.22;border-radius:999px;transition:opacity 180ms ease;`;
    track.appendChild(seg);
    _cvsSegEls.push(seg);
    const lbl = document.createElement('span');
    lbl.textContent = segLabels[i];
    lbl.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;transition:color 180ms ease,font-weight 180ms ease;';
    lbl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!_cvsPhases[i]) return;
      let start = 0;
      for (let k = 0; k < i; k++) start += _cvsPhases[k].duration;
      _cvsPhaseTime = start + 0.05;
      updateFullBodyCvsFlow(_cvsLastSec >= 0 ? _cvsLastSec : performance.now() / 1000);
    });
    segRow.appendChild(lbl);
    _cvsSegLabelEls.push(lbl);
  }

  const fill = document.createElement('div');
  fill.style.cssText = 'position:absolute;left:0;top:0;bottom:0;width:0%;border-radius:999px;background:linear-gradient(90deg,#dc2626 0%,#ef4444 38%,#a855f7 52%,#38bdf8 74%,#c084fc 100%);pointer-events:none;box-shadow:0 0 10px rgba(248,113,113,0.45);';
  track.appendChild(fill);

  track.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    _cvsScrubbing = true;
    try { track.setPointerCapture(e.pointerId); } catch {}
    scrubToClientX(e.clientX);
  });
  track.addEventListener('pointermove', (e) => {
    if (!_cvsScrubbing) return;
    e.stopPropagation();
    scrubToClientX(e.clientX);
  });
  const endScrub = (e) => {
    if (!_cvsScrubbing) return;
    _cvsScrubbing = false;
    try { track.releasePointerCapture(e.pointerId); } catch {}
  };
  track.addEventListener('pointerup', endScrub);
  track.addEventListener('pointercancel', endScrub);

  bar.appendChild(row);
  bar.appendChild(track);
  bar.appendChild(segRow);
  document.body.appendChild(bar);
  _cvsHudEl = bar;
  _cvsPhaseLabelEl = phaseLbl;
  _cvsProgressFillEl = fill;
  _cvsTrackEl = track;
  return bar;
}

function compressRanks(items) {
  if (!items.length) return 0;
  const unique = Array.from(new Set(items.map((it) => it.rawRank))).sort((a, b) => a - b);
  const rankMap = new Map(unique.map((val, idx) => [val, idx]));
  for (let i = 0; i < items.length; i++) {
    items[i].rank = rankMap.get(items[i].rawRank) || 0;
  }
  return Math.max(0, unique.length - 1);
}

function computeVesselFlowDir(sz, center, isVein, probe = '', origin = null) {
  const dir = new THREE.Vector3(0, 1, 0);
  const isHeadNeckArt = !isVein && HEAD_NECK_ARTERY_RX.test(probe);
  const ox = origin ? origin.x : 0;
  const oy = origin ? origin.y : 1.25;
  const oz = origin ? origin.z : 0;

  if (isHeadNeckArt) {
    // Head & neck arteries ALWAYS pulse upward (bottom -> top) away from the aortic arch / heart origin
    const dx = center.x - ox;
    const dy = Math.max(0.05, Math.abs(center.y - oy));
    const dz = center.z - oz;
    if (sz.y >= sz.x * 0.65 && sz.y >= sz.z * 0.65) {
      dir.set(0, 1, 0);
    } else {
      // Gently angled head/neck branches keep a strong upward (+Y) component
      dir.set(dx * 0.25, Math.max(dy, 0.35), dz * 0.25).normalize();
      if (dir.y < 0.72) {
        dir.y = 0.72;
        dir.normalize();
      }
    }
    return dir;
  }

  // Upper limbs, thorax/abdomen, lower limbs: orient along dominant axis pointing away from heart origin
  const awayX = center.x - ox;
  const awayY = center.y - oy;
  const awayZ = center.z - oz;
  if (sz.x >= sz.y && sz.x >= sz.z) {
    dir.set(awayX >= 0 ? 1 : -1, 0, 0);
  } else if (sz.z >= sz.x && sz.z >= sz.y) {
    dir.set(0, 0, awayZ >= 0 ? 1 : -1);
  } else {
    dir.set(0, awayY >= 0 ? 1 : -1, 0);
  }
  if (isVein) dir.negate();
  return dir.normalize();
}

export function stopFullBodyCvsFlow(onAfterExit = null) {
  _cvsActive = false;
  _cvsPlaying = true;
  _cvsPhaseTime = 0;
  _cvsShaderTime = 0;
  _cvsPrevPhaseIdx = -1;
  _cvsLoopCount = 0;
  _cvsLastSec = -1;
  _cvsScrubbing = false;

  for (let i = 0; i < _cvsSavedMeshes.length; i++) {
    const entry = _cvsSavedMeshes[i];
    if (entry.mesh) {
      entry.mesh.material = entry.origMaterial;
      if (entry.origScale) entry.mesh.scale.copy(entry.origScale);
    }
    for (let j = 0; j < entry.clonedMats.length; j++) {
      const m = entry.clonedMats[j];
      if (m && typeof m.dispose === 'function') m.dispose();
    }
  }
  _cvsSavedMeshes = [];
  _cvsVesselRecs = [];

  for (let i = 0; i < _cvsFadeMats.length; i++) {
    const r = _cvsFadeMats[i];
    if (!r.mat) continue;
    if (typeof r.mat.opacity === 'number') r.mat.opacity = r.origOpacity;
    if (typeof r.mat.transparent === 'boolean') r.mat.transparent = r.origTransparent;
  }
  _cvsFadeMats = [];
  _cvsPhases = [];

  if (_cvsHudEl) _cvsHudEl.style.display = 'none';
  const floatBtn = typeof document !== 'undefined' ? document.getElementById('floating-cvs-flow-btn') : null;
  if (floatBtn) {
    floatBtn.textContent = '▶ CVS Flow';
    floatBtn.style.display = 'inline-flex';
  }
  if (typeof onAfterExit === 'function') onAfterExit();
}

export function startFullBodyCvsFlow(meshMap, partsData) {
  if (!meshMap || !meshMap.size) return false;
  stopFullBodyCvsFlow();

  const artMap = VESSEL_PARENT_MAP.filter((n) => n.kind === 'artery');
  const veinMap = VESSEL_PARENT_MAP.filter((n) => n.kind === 'vein');

  const vesselOrigMatSet = new Set();
  const vesselEntries = [];
  const nonVesselEntries = [];

  meshMap.forEach((mesh, key) => {
    if (!mesh || !mesh.visible || !mesh.material) return;
    const probe = `${partsData?.[key]?.answers?.en?.[0] || ''} ${key}`.toLowerCase();
    const isPulm = /\b(pulmonary|pulmonalis|right ventricle|left atrium)\b/i.test(probe);
    const isArtery = /\b(artery|arteries|arteria|aorta|left ventricle|brachiocephalic trunk|celiac trunk)\b/i.test(probe) && !/\bvein|vena\b/i.test(probe);
    const isVein = /\b(vein|veins|vena|sinus|jugular|cava|right atrium)\b/i.test(probe) && !isPulm;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

    if (isPulm || isArtery || isVein) {
      mats.forEach((m) => { if (m) vesselOrigMatSet.add(m); });
      vesselEntries.push({ mesh, probe, isPulm, isArtery, isVein, origMaterial: mesh.material, mats });
    } else {
      nonVesselEntries.push({ mats });
    }
  });

  const pulmItems = [];
  const artItems = [];
  const veinItems = [];

  // Compute actual aortic arch / heart origin BEFORE building vessel flow directions
  const archBox = new THREE.Box3();
  const heartOriginBox = new THREE.Box3();
  const raOriginBox = new THREE.Box3();
  for (let i = 0; i < vesselEntries.length; i++) {
    const ve = vesselEntries[i];
    if (/\b(aortic arch|arch of aorta|ascending aorta)\b/i.test(ve.probe)) {
      archBox.expandByObject(ve.mesh);
    }
    if (/\bright atrium\b/i.test(ve.probe)) {
      raOriginBox.expandByObject(ve.mesh);
    } else if (HEART_CHAMBER_RX.test(ve.probe)) {
      heartOriginBox.expandByObject(ve.mesh);
    }
  }
  const arterialOrigin = _cvsArtOrigin;
  arterialOrigin.set(0, 1.32, 0.04);
  if (!archBox.isEmpty()) {
    archBox.getCenter(arterialOrigin);
  } else if (!heartOriginBox.isEmpty()) {
    heartOriginBox.getCenter(arterialOrigin);
  } else if (!raOriginBox.isEmpty()) {
    raOriginBox.getCenter(arterialOrigin);
  }
  if (!raOriginBox.isEmpty()) {
    raOriginBox.getCenter(_cvsHeartPos);
  } else if (!heartOriginBox.isEmpty()) {
    heartOriginBox.getCenter(_cvsHeartPos);
  } else {
    _cvsHeartPos.copy(arterialOrigin);
  }

  for (let i = 0; i < vesselEntries.length; i++) {
    const { mesh, probe, isPulm, isArtery, isVein, origMaterial, mats } = vesselEntries[i];
    const box = new THREE.Box3().setFromObject(mesh);
    const center = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3());
    const sz = box.isEmpty() ? new THREE.Vector3(0.04, 0.08, 0.04) : box.getSize(new THREE.Vector3());
    if (isArtery && mesh.geometry && !mesh.geometry.attributes?.normal && typeof mesh.geometry.computeVertexNormals === 'function') {
      mesh.geometry.computeVertexNormals();
    }
    const minDim = Math.min(sz.x, sz.y, sz.z);
    const maxDim = Math.max(sz.x, sz.y, sz.z);
    const amp = isArtery
      ? (minDim >= 0.015
          ? Math.min(0.0022, minDim * 0.055)
          : (minDim >= 0.005 ? Math.min(0.0012, minDim * 0.038) : 0.00035))
      : 0.0;
    const flowDir = computeVesselFlowDir(sz, center, isVein, probe, arterialOrigin);
    const waveRadius = Math.max(0.26, Math.min(0.95, maxDim * 1.45));
    const isMajorTrunk = MAJOR_TRUNK_RX.test(probe);
    const isHeartChamber = HEART_CHAMBER_RX.test(probe);

    const clonedMats = mats.map((origMat) => (origMat && typeof origMat.clone === 'function' ? origMat.clone() : origMat));
    mesh.material = Array.isArray(origMaterial) ? clonedMats : clonedMats[0];
    _cvsSavedMeshes.push({ mesh, origMaterial, clonedMats, origScale: mesh.scale.clone(), isHeartChamber });

    for (let j = 0; j < clonedMats.length; j++) {
      const mat = clonedMats[j];
      if (!mat) continue;
      const rec = {
        mat,
        origIntensity: typeof mat.emissiveIntensity === 'number' ? mat.emissiveIntensity : 0,
        origHex: mat.emissive && typeof mat.emissive.getHex === 'function' ? mat.emissive.getHex() : null,
        origColorHex: mat.color && typeof mat.color.getHex === 'function' ? mat.color.getHex() : null,
        pulseUniforms: ensureCoursePulseShader(mat),
        lastWeight: -1
      };
      _cvsVesselRecs.push(rec);

      if (mat.color && rec.origColorHex !== null) {
        mat.color.setHex(rec.origColorHex).multiplyScalar(INACTIVE_DIM_FACTOR);
      }

      if (isPulm) {
        let rawRank = 2;
        if (/\bright ventricle\b/i.test(probe)) rawRank = 0;
        else if (/\bpulmonary trunk\b/i.test(probe)) rawRank = 1;
        else if (/\bpulmonary.*(artery|arteria)/i.test(probe)) rawRank = 2;
        else if (/\bpulmonary.*(vein|vena)/i.test(probe)) rawRank = 4;
        else if (/\bleft atrium\b/i.test(probe)) rawRank = 5;
        pulmItems.push({ rec, center, flowDir, waveRadius, amp: 0.0, rawRank, rank: rawRank, isMajorTrunk });
      } else if (isArtery) {
        const matched = artMap.find((n) => n.rx.test(probe));
        let rawRank = 4;
        if (/\bleft ventricle\b/i.test(probe)) rawRank = 0;
        else if (matched && ARTERIAL_TOPO_DEPTH.has(matched.id)) {
          rawRank = ARTERIAL_TOPO_DEPTH.get(matched.id) + 1;
        }
        let artRegion = 'lower';
        if (HEAD_NECK_ARTERY_RX.test(probe)) artRegion = 'head';
        else if (UPPER_LIMB_ARTERY_RX.test(probe)) artRegion = 'arm';
        else if (LOWER_BODY_ARTERY_RX.test(probe)) artRegion = 'lower';
        else if (center.y > _cvsArtOrigin.y + 0.10 && Math.abs(center.x - _cvsArtOrigin.x) < 0.14) artRegion = 'head';
        else if (Math.abs(center.x - _cvsArtOrigin.x) > 0.14 && center.y > _cvsArtOrigin.y - 0.35) artRegion = 'arm';
        else artRegion = 'lower';
        artItems.push({ rec, mesh, probe, center, flowDir, waveRadius, amp, rawRank, rank: rawRank, isMajorTrunk, vesselRegion: artRegion, regionMaxDist: 1.0 });
      } else if (isVein) {
        const matched = veinMap.find((n) => n.rx.test(probe));
        let rawRank = 1;
        if (/\bright atrium\b/i.test(probe)) rawRank = 999;
        else if (matched && VENOUS_TOPO_DEPTH.has(matched.id)) {
          rawRank = VENOUS_TOPO_DEPTH.get(matched.id);
        } else if (/\bvena cava\b/i.test(probe)) {
          rawRank = 998;
        }
        let veinRegion = 'lower';
        if (HEAD_NECK_VEIN_RX.test(probe)) veinRegion = 'head';
        else if (UPPER_LIMB_VEIN_RX.test(probe)) veinRegion = 'arm';
        else if (LOWER_BODY_VEIN_RX.test(probe)) veinRegion = 'lower';
        else if (center.y > _cvsHeartPos.y + 0.10 && Math.abs(center.x - _cvsHeartPos.x) < 0.14) veinRegion = 'head';
        else if (Math.abs(center.x - _cvsHeartPos.x) > 0.14 && center.y > _cvsHeartPos.y - 0.35) veinRegion = 'arm';
        else veinRegion = 'lower';
        veinItems.push({ rec, mesh, probe, center, flowDir, waveRadius, amp: 0.0, rawRank, rank: rawRank, isMajorTrunk, veinRegion, regionMaxDist: 1.0 });
      }
    }
  }

  const seenFade = new Set();
  for (let i = 0; i < nonVesselEntries.length; i++) {
    const mats = nonVesselEntries[i].mats;
    for (let j = 0; j < mats.length; j++) {
      const mat = mats[j];
      if (!mat || seenFade.has(mat) || vesselOrigMatSet.has(mat)) continue;
      seenFade.add(mat);
      _cvsFadeMats.push({
        mat,
        origOpacity: typeof mat.opacity === 'number' ? mat.opacity : 1,
        origTransparent: Boolean(mat.transparent)
      });
      mat.transparent = true;
      mat.opacity = Math.min(typeof mat.opacity === 'number' ? mat.opacity : 1, 0.14);
    }
  }

  const maxPulmRank = compressRanks(pulmItems);
  const maxArtRank = compressRanks(artItems);
  const maxVeinRank = compressRanks(veinItems);

  // Compute actual farthest world-space vertex distance per region for BOTH veins and arteries.
  // Normalizing each region onto u in [0, 1] keeps fingertips, toes, and head moving in sync:
  //   - Venous Return:   u = 0 (distal tips) -> u = 1 (heart / SVC-IVC)
  //   - Arterial Outflow: u = 0 (heart / aortic arch) -> u = 1 (distal tips)
  const computeRegionalMaxDists = (items, origin, regionKey) => {
    let maxHead = 0.05;
    let maxArm = 0.05;
    let maxLower = 0.05;
    const scanV = new THREE.Vector3();
    const seen = new Set();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.mesh || seen.has(it.mesh)) continue;
      seen.add(it.mesh);
      const pos = it.mesh.geometry?.attributes?.position;
      if (!pos || pos.count === 0) continue;
      it.mesh.updateMatrixWorld?.(true);
      const step = pos.count > 1200 ? Math.ceil(pos.count / 1200) : 1;
      let meshMax = 0;
      for (let vi = 0; vi < pos.count; vi += step) {
        scanV.fromBufferAttribute(pos, vi).applyMatrix4(it.mesh.matrixWorld);
        const d = scanV.distanceTo(origin);
        if (d > meshMax) meshMax = d;
      }
      const reg = it[regionKey];
      if (reg === 'head') { if (meshMax > maxHead) maxHead = meshMax; }
      else if (reg === 'arm') { if (meshMax > maxArm) maxArm = meshMax; }
      else { if (meshMax > maxLower) maxLower = meshMax; }
    }
    maxHead = Math.max(0.18, maxHead);
    maxArm = Math.max(0.28, maxArm);
    maxLower = Math.max(0.40, maxLower);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const reg = it[regionKey];
      if (reg === 'head') it.regionMaxDist = maxHead;
      else if (reg === 'arm') it.regionMaxDist = maxArm;
      else it.regionMaxDist = maxLower;
    }
    return Math.max(maxHead, maxArm, maxLower);
  };
  _cvsMaxVeinDist = computeRegionalMaxDists(veinItems, _cvsHeartPos, 'veinRegion');
  _cvsMaxArtDist = computeRegionalMaxDists(artItems, _cvsArtOrigin, 'vesselRegion');

  const capItems = [];
  for (let i = 0; i < artItems.length; i++) {
    if (!artItems[i].isMajorTrunk && artItems[i].rank >= Math.max(1, maxArtRank - 2)) {
      capItems.push({ ...artItems[i], rank: 0, amp: 0.0 });
    }
  }
  for (let i = 0; i < veinItems.length; i++) {
    if (!veinItems[i].isMajorTrunk && veinItems[i].rank <= 1) {
      capItems.push({ ...veinItems[i], rank: 0, amp: 0.0 });
    }
  }

  // Order matches the 4-segment scrub bar: Arterial -> Capillaries -> Venous -> Pulmonary
  _cvsPhases = [
    {
      name: 'Systemic Arterial Outflow',
      color: '#f87171',
      vecColor: COLOR_ART,
      hex: 0xc81e1e,
      duration: Math.max(8.0, (maxArtRank + 1) * (SEC_PER_DEPTH_STEP + 0.06)),
      items: artItems,
      maxRank: maxArtRank,
      isArtery: true,
      isCapillary: false,
      isPulmonary: false,
      halfWidth: 1.15
    },
    {
      name: 'Capillary Bed Hand-off',
      color: '#d946ef',
      vecColor: COLOR_CAP,
      hex: 0x9333ea,
      duration: 2.4,
      items: capItems,
      maxRank: 0,
      isArtery: false,
      isCapillary: true,
      isPulmonary: false,
      halfWidth: 1.0
    },
    {
      name: 'Systemic Venous Return',
      color: '#38bdf8',
      vecColor: COLOR_VEIN,
      hex: 0x0284c7,
      duration: Math.max(7.2, (maxVeinRank + 1) * (SEC_PER_DEPTH_STEP + 0.05)),
      items: veinItems,
      maxRank: maxVeinRank,
      isArtery: false,
      isCapillary: false,
      isPulmonary: false,
      isVein: true,
      halfWidth: 1.25
    },
    {
      name: 'Pulmonary Loop (RV → Lungs → LA)',
      color: '#e879f9',
      vecColor: COLOR_PULM,
      hex: 0x9333ea,
      duration: Math.max(4.8, (maxPulmRank + 1) * SEC_PER_DEPTH_STEP),
      items: pulmItems,
      maxRank: maxPulmRank,
      isArtery: false,
      isCapillary: false,
      isPulmonary: true,
      halfWidth: 1.25
    }
  ];

  _cvsActive = true;
  _cvsPlaying = true;
  _cvsPhaseTime = 0;
  _cvsShaderTime = 0;
  _cvsPrevPhaseIdx = -1;
  _cvsLoopCount = 0;
  _cvsLastSec = -1;
  const hud = ensureCvsHud();
  hud.style.display = 'flex';
  const playBtn = hud.querySelector('[data-cvs-role="play"]');
  if (playBtn) playBtn.textContent = 'Pause';
  const floatBtn = typeof document !== 'undefined' ? document.getElementById('floating-cvs-flow-btn') : null;
  if (floatBtn) floatBtn.style.display = 'none';
  return true;
}

export function updateFullBodyCvsFlow(timeSec) {
  if (!_cvsActive || !_cvsPhases.length) return false;
  if (!Number.isFinite(timeSec)) return true;
  if (_cvsLastSec < 0 || !Number.isFinite(_cvsLastSec)) _cvsLastSec = timeSec;
  let dt = timeSec - _cvsLastSec;
  if (!Number.isFinite(dt) || dt < 0) dt = 0;
  dt = Math.min(dt, 0.05);
  _cvsLastSec = timeSec;

  const totalDur = getTotalDuration();
  if (_cvsPlaying && !_cvsScrubbing) {
    const prevTime = Number.isFinite(_cvsPhaseTime) ? _cvsPhaseTime : 0;
    const nextTime = prevTime + dt * _cvsSpeed;
    const nextShaderTime = (Number.isFinite(_cvsShaderTime) ? _cvsShaderTime : 0) + dt * _cvsSpeed;
    const wrapped = ((nextTime % totalDur) + totalDur) % totalDur;
    const PHASE_WRAP = Math.PI * 2 * 1000;
    _cvsShaderTime = nextShaderTime % PHASE_WRAP;
    // Detect wrap from Pulmonary Loop back into Systemic Arterial Outflow and reset transient state
    if (nextTime >= totalDur || (wrapped < prevTime && prevTime >= totalDur * 0.5)) {
      _cvsLoopCount++;
      _cvsPrevPhaseIdx = -1;
      for (let i = 0; i < _cvsVesselRecs.length; i++) {
        const r = _cvsVesselRecs[i];
        r.lastWeight = -1;
        if (r.pulseUniforms) {
          r.pulseUniforms.uWaveActive.value = 0.0;
          r.pulseUniforms.uCoursePulseAmp.value = 0.0;
          if (r.pulseUniforms.uVeinBandMode) r.pulseUniforms.uVeinBandMode.value = 0.0;
          if (r.pulseUniforms.uBandReverse) r.pulseUniforms.uBandReverse.value = 0.0;
        }
        if (r.mat) {
          if (r.mat.color && r.origColorHex !== null) {
            r.mat.color.setHex(r.origColorHex).multiplyScalar(INACTIVE_DIM_FACTOR);
          }
          if (typeof r.mat.emissiveIntensity === 'number') {
            r.mat.emissiveIntensity = r.origIntensity;
          }
          if (r.mat.emissive && r.origHex !== null) {
            r.mat.emissive.setHex(r.origHex);
          }
        }
      }
    }
    _cvsPhaseTime = wrapped;
  } else if (!Number.isFinite(_cvsPhaseTime)) {
    _cvsPhaseTime = 0;
  }

  const tLoop = Math.max(0, Math.min(totalDur - 1e-6, ((_cvsPhaseTime % totalDur) + totalDur) % totalDur));
  let acc = 0;
  let activePhaseIdx = _cvsPhases.length - 1;
  let localT = 0;
  for (let i = 0; i < _cvsPhases.length; i++) {
    const dur = Math.max(0.01, Number(_cvsPhases[i]?.duration) || 1);
    if (tLoop < acc + dur) {
      activePhaseIdx = i;
      localT = Math.max(0, Math.min(1, (tLoop - acc) / dur));
      break;
    }
    acc += dur;
  }
  if (activePhaseIdx !== _cvsPrevPhaseIdx) {
    _cvsPrevPhaseIdx = activePhaseIdx;
    for (let i = 0; i < _cvsVesselRecs.length; i++) {
      _cvsVesselRecs[i].lastWeight = -1;
    }
  }

  const activePhase = _cvsPhases[activePhaseIdx];
  const activeWavePos = activePhase.isCapillary
    ? 0
    : localT * (activePhase.maxRank + 1.4) - 0.7;
  const totalSteps = activePhase.maxRank + 1;
  const displayStep = Math.max(1, Math.min(totalSteps, Math.round(activeWavePos) + 1));

  if (_cvsPhaseLabelEl) {
    _cvsPhaseLabelEl.textContent = activePhase.name;
    _cvsPhaseLabelEl.title = activePhase.isCapillary ? activePhase.name : `Wave ${displayStep}/${totalSteps}`;
    _cvsPhaseLabelEl.style.color = activePhase.color;
  }
  if (_cvsProgressFillEl) {
    _cvsProgressFillEl.style.width = `${(tLoop / totalDur) * 100}%`;
  }
  for (let i = 0; i < _cvsSegEls.length; i++) {
    const isAct = i === activePhaseIdx;
    _cvsSegEls[i].style.opacity = isAct ? '0.68' : '0.20';
    if (_cvsSegLabelEls[i]) {
      _cvsSegLabelEls[i].style.color = isAct ? '#f8fafc' : 'rgba(203,213,225,0.68)';
      _cvsSegLabelEls[i].style.fontWeight = isAct ? '800' : '600';
    }
  }

  // Smooth systolic/diastolic lub-dub heartbeat on heart chambers during Pulmonary Loop
  let beatScale = 1.0;
  if (activePhase.isPulmonary) {
    const lub = Math.pow(Math.max(0, Math.sin(_cvsShaderTime * 4.8)), 6);
    const dub = 0.55 * Math.pow(Math.max(0, Math.sin(_cvsShaderTime * 4.8 - 0.85)), 8);
    const handoffBoost = 0.35 * smoothstep(0.70, 0.96, localT) * (1.0 - smoothstep(0.96, 1.0, localT));
    beatScale = 1.0 + 0.062 * Math.min(1.0, lub + dub + handoffBoost);
  }
  for (let i = 0; i < _cvsSavedMeshes.length; i++) {
    const entry = _cvsSavedMeshes[i];
    if (!entry.isHeartChamber || !entry.origScale) continue;
    entry.mesh.scale.copy(entry.origScale).multiplyScalar(beatScale);
  }

  // Dim inactive vessels smoothly (~32% darker resting tone)
  for (let i = 0; i < _cvsVesselRecs.length; i++) {
    const r = _cvsVesselRecs[i];
    if (r.lastWeight === 0) continue;
    r.lastWeight = 0;
    if (r.pulseUniforms) {
      r.pulseUniforms.uWaveActive.value = 0.0;
      r.pulseUniforms.uCoursePulseAmp.value = 0.0;
      if (r.pulseUniforms.uVeinBandMode) r.pulseUniforms.uVeinBandMode.value = 0.0;
    }
    if (r.mat) {
      if (r.mat.color && r.origColorHex !== null) {
        r.mat.color.setHex(r.origColorHex).multiplyScalar(INACTIVE_DIM_FACTOR);
      }
      if (typeof r.mat.emissiveIntensity === 'number') {
        r.mat.emissiveIntensity = r.origIntensity;
      }
      if (r.mat.emissive && r.origHex !== null) r.mat.emissive.setHex(r.origHex);
    }
  }

  // Crossfade phase color smoothly with calm raised-cosine breathing curve (0.5 - 0.5 * cos)
  const ph = activePhase;
  const capEnv = 0.5 - 0.5 * Math.cos(Math.PI * 2.0 * Math.max(0, Math.min(1, localT)));
  _tmpVec.copy(ph.vecColor);
  _tmpColor2.setHex(ph.hex);
  if (activePhaseIdx === 0 && localT > 0.78) {
    const b = smoothstep(0.78, 1.0, localT) * 0.65;
    _tmpVec.lerp(COLOR_CAP, b);
    _tmpColor2.lerp(_tmpColor.setHex(0x9333ea), b);
  } else if (activePhaseIdx === 1 && localT > 0.62) {
    const b = smoothstep(0.62, 1.0, localT) * 0.78;
    _tmpVec.lerp(COLOR_VEIN, b);
    _tmpColor2.lerp(_tmpColor.setHex(0x0284c7), b);
  } else if (activePhaseIdx === 2 && localT > 0.76) {
    const b = smoothstep(0.76, 1.0, localT) * 0.65;
    _tmpVec.lerp(COLOR_PULM, b);
    _tmpColor2.lerp(_tmpColor.setHex(0x9333ea), b);
  } else if (activePhaseIdx === 3 && localT > 0.76) {
    const b = smoothstep(0.76, 1.0, localT) * 0.72;
    _tmpVec.lerp(COLOR_ART, b);
    _tmpColor2.lerp(_tmpColor.setHex(0xc81e1e), b);
  }

  if (ph.isVein || ph.isArtery) {
    // Synchronized regional normalized band shader:
    //   - Systemic Arterial Outflow (ph.isArtery): u = 0 (heart/aortic arch) -> u = 1 (distal tips) + subtle 3D radial pulse
    //   - Systemic Venous Return   (ph.isVein):   u = 0 (distal tips) -> u = 1 (heart/SVC-IVC), strictly unexpanded
    // Every pixel outside the narrow moving band stays at the ~35% darker resting tone.
    const isArt = Boolean(ph.isArtery);
    const bandHalfWidth = isArt ? 0.075 : 0.065;
    const bandCenter = localT * 1.04;
    const bandEnv = 1.0 - smoothstep(0.92, 1.0, localT);
    const originVec = isArt ? _cvsArtOrigin : _cvsHeartPos;
    const fallbackDist = isArt ? _cvsMaxArtDist : _cvsMaxVeinDist;
    const waveGain = isArt ? 0.72 : 0.62;
    for (let i = 0; i < ph.items.length; i++) {
      const it = ph.items[i];
      const r = it.rec;
      r.lastWeight = Math.max(0.001, bandEnv);
      const u = r.pulseUniforms;
      if (u) {
        if (u.uWaveColor) u.uWaveColor.value.copy(_tmpVec);
        if (u.uVeinBandMode) u.uVeinBandMode.value = 1.0;
        if (u.uBandReverse) u.uBandReverse.value = isArt ? 1.0 : 0.0;
        if (u.uHeartPos) u.uHeartPos.value.copy(originVec);
        if (u.uMaxHeartDist) u.uMaxHeartDist.value = it.regionMaxDist || fallbackDist;
        if (u.uBandCenter) u.uBandCenter.value = bandCenter;
        if (u.uBandHalfWidth) u.uBandHalfWidth.value = bandHalfWidth;
        u.uWaveActive.value = waveGain * bandEnv;
        u.uCoursePulseAmp.value = isArt ? (it.amp * bandEnv) : 0.0;
      }
    }
  } else {
    for (let i = 0; i < ph.items.length; i++) {
      const it = ph.items[i];
      let weight = 0;
      if (ph.isCapillary) {
        weight = capEnv;
      } else {
        const dist = Math.abs(it.rank - activeWavePos);
        if (dist >= ph.halfWidth) continue;
        weight = 0.5 + 0.5 * Math.cos(Math.PI * (dist / ph.halfWidth));
      }
      if (weight < 0.025) continue;

      const r = it.rec;
      r.lastWeight = weight;
      const brightness = INACTIVE_DIM_FACTOR + (1.0 - INACTIVE_DIM_FACTOR) * weight;
      if (r.mat) {
        if (r.mat.color && r.origColorHex !== null) {
          _tmpColor.setHex(r.origColorHex).multiplyScalar(brightness);
          r.mat.color.copy(_tmpColor);
        }
        if (typeof r.mat.emissiveIntensity === 'number') {
          if (r.mat.emissive) r.mat.emissive.copy(_tmpColor2);
          r.mat.emissiveIntensity = r.origIntensity + weight * (
            ph.isCapillary ? 0.28 : (ph.isPulmonary ? 0.24 : 0.14)
          );
        }
      }
      const u = r.pulseUniforms;
      if (u) {
        if (u.uVeinBandMode) u.uVeinBandMode.value = 0.0;
        if (u.uWaveColor) u.uWaveColor.value.copy(_tmpVec);
        u.uWavePhase.value = _cvsShaderTime * 4.6;
        u.uWaveFreq.value = ph.isArtery ? 7.5 : 6.5;
        u.uWaveOrigin.value.copy(it.center);
        u.uFlowDir.value.copy(it.flowDir);
        u.uWaveRadius.value = it.waveRadius;
        u.uMaskFloor.value = 0.0;
        u.uWaveActive.value = ph.isCapillary
          ? (weight * 0.62)
          : (ph.isPulmonary ? (weight * 0.56) : (weight * 0.66));
        u.uCoursePulseAmp.value = ph.isArtery ? (it.amp * weight) : 0.0;
      }
    }
  }

  // Smooth crossfade overlaps between consecutive phases (never hard-cut between loops)
  const applyCrossfadeItems = (items, filterFn, blendAmt, colorVec, hex, waveGain, allowPulse, useVeinBand = false, bandReverse = false) => {
    if (!items || !items.length || blendAmt < 0.02) return;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!filterFn(it)) continue;
      const w = blendAmt;
      const r = it.rec;
      r.lastWeight = w;
      if (!useVeinBand) {
        const brightness = INACTIVE_DIM_FACTOR + (1.0 - INACTIVE_DIM_FACTOR) * w;
        if (r.mat) {
          if (r.mat.color && r.origColorHex !== null) {
            _tmpColor.setHex(r.origColorHex).multiplyScalar(brightness);
            r.mat.color.copy(_tmpColor);
          }
          if (typeof r.mat.emissiveIntensity === 'number') {
            if (r.mat.emissive) r.mat.emissive.setHex(hex);
            r.mat.emissiveIntensity = r.origIntensity + w * 0.18;
          }
        }
      }
      const u = r.pulseUniforms;
      if (u) {
        if (u.uWaveColor) u.uWaveColor.value.copy(colorVec);
        if (u.uVeinBandMode) u.uVeinBandMode.value = useVeinBand ? 1.0 : 0.0;
        if (u.uBandReverse) u.uBandReverse.value = (useVeinBand && bandReverse) ? 1.0 : 0.0;
        if (useVeinBand) {
          if (u.uHeartPos) u.uHeartPos.value.copy(bandReverse ? _cvsArtOrigin : _cvsHeartPos);
          if (u.uMaxHeartDist) u.uMaxHeartDist.value = it.regionMaxDist || (bandReverse ? _cvsMaxArtDist : _cvsMaxVeinDist);
          if (u.uBandCenter) u.uBandCenter.value = 0.0;
          if (u.uBandHalfWidth) u.uBandHalfWidth.value = bandReverse ? 0.075 : 0.065;
        }
        u.uWavePhase.value = _cvsShaderTime * 4.6;
        u.uWaveOrigin.value.copy(it.center);
        u.uFlowDir.value.copy(it.flowDir);
        u.uWaveRadius.value = it.waveRadius;
        u.uMaskFloor.value = 0.0;
        u.uWaveActive.value = w * waveGain;
        u.uCoursePulseAmp.value = allowPulse ? (it.amp * w) : 0.0;
      }
    }
  };

  if (activePhaseIdx === 0 && localT > 0.80) {
    applyCrossfadeItems(_cvsPhases[1].items, () => true, smoothstep(0.80, 1.0, localT) * 0.45, COLOR_CAP, 0x9333ea, 0.42, false, false, false);
  } else if (activePhaseIdx === 1 && localT > 0.68) {
    applyCrossfadeItems(_cvsPhases[2].items, (it) => it.rank === 0, smoothstep(0.68, 1.0, localT) * 0.50, COLOR_VEIN, 0x0284c7, 0.52, false, true, false);
  } else if (activePhaseIdx === 2 && localT > 0.76) {
    applyCrossfadeItems(_cvsPhases[3].items, (it) => it.rank <= 1, smoothstep(0.76, 1.0, localT) * 0.65, COLOR_PULM, 0x9333ea, 0.46, false, false, false);
  } else if (activePhaseIdx === 3 && localT > 0.76) {
    applyCrossfadeItems(_cvsPhases[0].items, (it) => it.rank <= 1, smoothstep(0.76, 1.0, localT) * 0.68, COLOR_ART, 0xc81e1e, 0.62, true, true, true);
  }
  return true;
}

export function ensureCvsFlowMenuButton() {
  const old = typeof document !== 'undefined' ? document.getElementById('launch-cvs-flow-btn') : null;
  if (old && old.parentNode) old.parentNode.removeChild(old);
}
