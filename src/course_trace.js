/**
 * src/course_trace.js — Pure anatomical lineage, innervation token canonicalization,
 * course-chain formatting, and Trace Course 3D/2D overlay builder & layout sync.
 * Zero circular imports; loaded natively as ESM.
 */
import * as THREE from 'three';
import { COURSE_TRACE_LABEL_OVERRIDES } from './i18n.js';
import { computeCourseDotRadius, applyPillTransform } from './labels.js';
import {
  computeSafeViewportEdges,
  computeCourseSideBudget,
  getBottomSheetSafeMaxY,
  getLiveDockSafeMaxY,
  normalizeOverlayLabel,
  getInfoSheetLocalRect,
  getRowSafeLeftEdge,
  relaxVerticalColumn,
  DEFAULT_INFO_GAP_X
} from './overlay_bounds.js';
import { getCameraMatrixSignature } from './ui.js';
import {
  VESSEL_PARENT_MAP,
  VESSEL_NODE_BY_ID,
  VESSEL_CHILDREN_BY_ID,
  ARTERIAL_TOPO_DEPTH,
  NERVE_PARENT_MAP,
  NERVE_NODE_BY_ID,
  NERVE_CHILDREN_BY_ID,
  getVesselParentIds,
  getNerveParentIds
} from './parent_trees.js';

export const COURSE_QUALIFIERS = ['internal', 'external', 'common', 'superficial', 'deep'];

export const COURSE_STOPWORDS = new Set([
  'left', 'right', 'anterior', 'posterior', 'superior', 'inferior', 'medial', 'lateral',
  'internal', 'external', 'superficial', 'deep', 'proximal', 'distal', 'ascending',
  'descending', 'transverse', 'middle', 'common', 'proper', 'main', 'branch', 'branches',
  'segment', 'segmental', 'part', 'division', 'trunk', 'artery', 'arteries', 'vein',
  'veins', 'nerve', 'nerves', 'root', 'roots', 'plexus', 'sinus', 'arch', 'node',
  'nodes', 'for', 'the', 'and', 'with', 'from', 'into', 'thoracic', 'abdominal', 'cervical'
]);

/**
 * Canonicalizes an innervation label into a sorted unique token array for
 * deduplicating reordered choices (e.g. "Zygomatic & temporal" vs "Temporal & zygomatic").
 */
export function canonicalizeInnervationTokens(text) {
  const cleaned = String(text || '')
    .toLowerCase()
    .replace(/\(\s*cn\s*[ivx]+\s*\)/g, ' ')
    .replace(/\b(and|of|the|branch|branches|division|divisions)\b/g, ' ')
    .replace(/[&/(),.;:+\-–—]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(new Set(cleaned.split(' ').filter((w) => w.length > 0))).sort();
}

/**
 * Jaccard similarity (0..1) between two canonical token arrays.
 */
export function innervationJaccard(tokensA, tokensB) {
  if (!tokensA.length || !tokensB.length) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let inter = 0;
  setA.forEach((t) => { if (setB.has(t)) inter++; });
  const union = setA.size + setB.size - inter;
  return union > 0 ? inter / union : 0;
}

/**
 * Formats an ordered lineage step array into a localized "A → B → C" chain string.
 */
export function formatCourseStepChain(steps, labelResolver) {
  if (!Array.isArray(steps) || !steps.length) return '';
  return steps
    .map((s) => (typeof labelResolver === 'function' ? labelResolver(s) : (s.label || s.key || '')))
    .filter(Boolean)
    .join(' → ');
}

/**
 * Deduplicates and collects course-lineage mesh keys excluding already-primary keys.
 */
export function collectUniqueLineageKeys(steps, primaryKeys, hasMeshFn) {
  const primarySet = new Set(primaryKeys || []);
  const out = [];
  if (!Array.isArray(steps)) return out;
  for (let i = 0; i < steps.length; i++) {
    const k = steps[i]?.key;
    if (!k || primarySet.has(k) || out.includes(k)) continue;
    if (typeof hasMeshFn === 'function' && !hasMeshFn(k)) continue;
    out.push(k);
  }
  return out;
}

// Module-level scratch geometry & layout buffers (zero per-item / per-frame Vector3 & Box3 churn)
const _courseTmpBox = new THREE.Box3();
const _courseTmpVec = new THREE.Vector3();
const _courseScanVec = new THREE.Vector3();
const _courseBestVec = new THREE.Vector3();
const _courseAvgVec = new THREE.Vector3();
const _courseHighestScratch = new THREE.Vector3();
const _courseProjected = [];
const _courseLeftArr = [];
const _courseRightArr = [];
const _courseVisibleIdx = new Set();

// Module-scoped Trace Course overlay DOM & 3D anchor state
let _courseOverlayEl = null;
let _courseOverlaySvgEl = null;
let _courseOverlayItems = [];
let _courseOverlayDomPool = [];
let _courseOverlaySyncRaf = 0;
let _courseOverlayObserversAttached = false;
let _courseAnchorDotsGroup = null;
let _courseAnchorDotGeo = null;
let _coursePlaybackEl = null;
let _courseStepIdx = -1;
let _courseWaves = [];
let _courseActiveVesselKind = 'artery';
let _courseActiveIsNerve = false;
let _courseActiveSideHint = 'left';
let _coursePlayTimer = 0;
let _courseIsPlaying = false;
let _courseWaveStartSec = -1;
let _courseWaveTargetCycles = 2;
let _courseAdvancingWave = false;
let _courseStepCallback = null;
const _courseActivePulseSaved = []; // { mesh, mat, origEmissiveIntensity }

export function isCourseTraceStepActive() {
  return _courseStepIdx >= 0 && _courseStepIdx < _courseWaves.length;
}

export function getCourseTraceFlowState() {
  return {
    active: Boolean(_courseOverlayItems.length && _courseWaves.length),
    kind: _courseActiveIsNerve ? 'nerve' : _courseActiveVesselKind,
    side: _courseActiveSideHint,
    stepIdx: _courseStepIdx,
    waves: _courseWaves.map((w) => w.map((idx) => {
      const it = _courseOverlayItems[idx];
      return {
        idx,
        key: it?.key || '',
        label: it?.label || '',
        color: it?.color || (_courseActiveIsNerve ? '#facc15' : (_courseActiveVesselKind === 'vein' ? '#38bdf8' : '#ef4444')),
        nodeId: it?.nodeId || null,
        isSelected: Boolean(it?.isSelected),
        isOrigin: Boolean(it?.isOrigin)
      };
    }))
  };
}

export function jumpToCourseTraceWave(waveIdx) {
  const total = _courseWaves.length;
  if (!total) return;
  stopCourseTracePlayback();
  _courseStepIdx = Math.max(0, Math.min(total - 1, waveIdx));
  applyCourseTraceStepHighlight();
}

export function ensureCoursePulseShader(mat) {
  if (!mat || !mat.isMaterial) return null;
  if (mat.userData && mat.userData.__coursePulseUniforms) {
    return mat.userData.__coursePulseUniforms;
  }
  const uniforms = {
    uCoursePulseAmp: { value: 0.0 },
    uWaveActive: { value: 0.0 },
    uWavePhase: { value: 0.0 },
    uWaveFreq: { value: 8.0 },
    uWaveOrigin: { value: new THREE.Vector3() },
    uFlowDir: { value: new THREE.Vector3(0, 1, 0) },
    uWaveRadius: { value: 0.25 },
    uMaskFloor: { value: 0.35 },
    uWaveColor: { value: new THREE.Vector3(1.0, 0.28, 0.16) },
    uVeinBandMode: { value: 0.0 },
    uBandReverse: { value: 0.0 },
    uBandCenter: { value: 0.0 },
    uBandHalfWidth: { value: 0.09 },
    uHeartPos: { value: new THREE.Vector3(0, 1.32, 0.04) },
    uMaxHeartDist: { value: 1.0 }
  };
  if (!mat.userData) mat.userData = {};
  mat.userData.__coursePulseUniforms = uniforms;
  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    if (typeof prevCompile === 'function') prevCompile(shader, renderer);
    shader.uniforms.uCoursePulseAmp = uniforms.uCoursePulseAmp;
    shader.uniforms.uWaveActive = uniforms.uWaveActive;
    shader.uniforms.uWavePhase = uniforms.uWavePhase;
    shader.uniforms.uWaveFreq = uniforms.uWaveFreq;
    shader.uniforms.uWaveOrigin = uniforms.uWaveOrigin;
    shader.uniforms.uFlowDir = uniforms.uFlowDir;
    shader.uniforms.uWaveRadius = uniforms.uWaveRadius;
    shader.uniforms.uMaskFloor = uniforms.uMaskFloor;
    shader.uniforms.uWaveColor = uniforms.uWaveColor;
    shader.uniforms.uVeinBandMode = uniforms.uVeinBandMode;
    shader.uniforms.uBandReverse = uniforms.uBandReverse;
    shader.uniforms.uBandCenter = uniforms.uBandCenter;
    shader.uniforms.uBandHalfWidth = uniforms.uBandHalfWidth;
    shader.uniforms.uHeartPos = uniforms.uHeartPos;
    shader.uniforms.uMaxHeartDist = uniforms.uMaxHeartDist;
    if (!shader.vertexShader.includes('uCoursePulseAmp')) {
      shader.vertexShader = [
        'uniform float uCoursePulseAmp;',
        'uniform float uWavePhase;',
        'uniform float uWaveFreq;',
        'uniform vec3 uWaveOrigin;',
        'uniform vec3 uFlowDir;',
        'uniform float uWaveRadius;',
        'uniform float uMaskFloor;',
        'uniform float uVeinBandMode;',
        'uniform float uBandReverse;',
        'uniform float uBandCenter;',
        'uniform float uBandHalfWidth;',
        'uniform vec3 uHeartPos;',
        'uniform float uMaxHeartDist;',
        'varying vec3 vCourseWorldPos;',
        'varying float vCourseWaveCrest;',
        'varying float vCourseWaveMask;'
      ].join('\n') + '\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          [
            '#include <begin_vertex>',
            'vec4 _cwWorldPos = modelMatrix * vec4(transformed, 1.0);',
            'vCourseWorldPos = _cwWorldPos.xyz;',
            'vec3 _cwRel = _cwWorldPos.xyz - uWaveOrigin;',
            'float _cwDist = length(_cwRel);',
            'float _cwSoft = smoothstep(uWaveRadius, uWaveRadius * 0.15, _cwDist);',
            'float _cwMask = mix(uMaskFloor, 1.0, _cwSoft);',
            'float _cwCoord = dot(_cwRel, uFlowDir);',
            'float _cwW = 0.5 + 0.5 * sin(_cwCoord * uWaveFreq - uWavePhase);',
            'float _cwBulge = _cwW * _cwW;',
            'vCourseWaveCrest = _cwBulge;',
            'vCourseWaveMask = _cwMask;',
            'vec3 _cwN = length(objectNormal) > 1e-5 ? normalize(objectNormal) : vec3(0.0);',
            'float _cwDisp = 0.0;',
            'if (uVeinBandMode > 0.5) {',
            '  if (uBandReverse > 0.5) {',
            '    float _cbDist = length(_cwWorldPos.xyz - uHeartPos);',
            '    float _cbU = clamp(_cbDist / max(0.05, uMaxHeartDist), 0.0, 1.0);',
            '    float _cbEdge = 1.0 - smoothstep(0.0, max(0.02, uBandHalfWidth), abs(_cbU - uBandCenter));',
            '    float _cbBand = 0.5 - 0.5 * cos(3.14159265 * _cbEdge);',
            '    _cwDisp = _cbBand * uCoursePulseAmp;',
            '  }',
            '} else {',
            '  _cwDisp = (_cwBulge * mix(0.45, 1.0, _cwSoft)) * uCoursePulseAmp;',
            '}',
            'transformed += _cwN * _cwDisp;'
          ].join('\n')
        );
    }
    if (!shader.fragmentShader.includes('vCourseWorldPos')) {
      shader.fragmentShader = [
        'uniform float uWaveActive;',
        'uniform vec3 uWaveColor;',
        'uniform float uWavePhase;',
        'uniform float uWaveFreq;',
        'uniform vec3 uWaveOrigin;',
        'uniform vec3 uFlowDir;',
        'uniform float uWaveRadius;',
        'uniform float uMaskFloor;',
        'uniform float uVeinBandMode;',
        'uniform float uBandReverse;',
        'uniform float uBandCenter;',
        'uniform float uBandHalfWidth;',
        'uniform vec3 uHeartPos;',
        'uniform float uMaxHeartDist;',
        'varying vec3 vCourseWorldPos;',
        'varying float vCourseWaveCrest;',
        'varying float vCourseWaveMask;'
      ].join('\n') + '\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          [
            '#include <emissivemap_fragment>',
            'if (uVeinBandMode > 0.5) {',
            '  float _cvDist = length(vCourseWorldPos - uHeartPos);',
            '  float _cvNorm = clamp(_cvDist / max(0.05, uMaxHeartDist), 0.0, 1.0);',
            '  float _cvCoord = (uBandReverse > 0.5) ? _cvNorm : (1.0 - _cvNorm);',
            '  float _cvDelta = abs(_cvCoord - uBandCenter);',
            '  float _cvBandEdge = 1.0 - smoothstep(0.0, max(0.02, uBandHalfWidth), _cvDelta);',
            '  float _cvBand = 0.5 - 0.5 * cos(3.14159265 * _cvBandEdge);',
            '  totalEmissiveRadiance += uWaveColor * (_cvBand * uWaveActive);',
            '} else {',
            '  vec3 _cfRel = vCourseWorldPos - uWaveOrigin;',
            '  float _cfDist = length(_cfRel);',
            '  float _cfSoft = smoothstep(uWaveRadius, uWaveRadius * 0.12, _cfDist);',
            '  float _cfMask = mix(uMaskFloor, 1.0, _cfSoft);',
            '  float _cfCoord = dot(_cfRel, uFlowDir);',
            '  float _cfCos = 0.5 - 0.5 * cos(_cfCoord * uWaveFreq - uWavePhase);',
            '  float _cfCrest = smoothstep(0.08, 0.96, _cfCos);',
            '  totalEmissiveRadiance += uWaveColor * ((0.12 + _cfCrest * 0.88) * _cfMask * uWaveActive);',
            '}'
          ].join('\n')
        );
    }
  };
  mat.customProgramCacheKey = () => 'course-arterial-traveling-wave-v10';
  mat.needsUpdate = true;
  return uniforms;
}

export function restoreCourseTraceFlowPulse() {
  for (let i = 0; i < _courseActivePulseSaved.length; i++) {
    const rec = _courseActivePulseSaved[i];
    if (rec.pulseUniforms) {
      rec.pulseUniforms.uCoursePulseAmp.value = 0.0;
      rec.pulseUniforms.uWaveActive.value = 0.0;
      if (rec.pulseUniforms.uVeinBandMode) rec.pulseUniforms.uVeinBandMode.value = 0.0;
      if (rec.pulseUniforms.uBandReverse) rec.pulseUniforms.uBandReverse.value = 0.0;
    }
    if (rec.mat) {
      if (typeof rec.mat.emissiveIntensity === 'number') {
        rec.mat.emissiveIntensity = rec.origEmissiveIntensity;
      }
      if (rec.mat.emissive && rec.origEmissiveHex !== null) {
        rec.mat.emissive.setHex(rec.origEmissiveHex);
      }
    }
  }
  _courseActivePulseSaved.length = 0;
}

export function captureCourseTracePulseMeshes(meshMap) {
  restoreCourseTraceFlowPulse();
  if (!isCourseTraceStepActive() || !meshMap) return;
  const wave = _courseWaves[_courseStepIdx];
  if (!Array.isArray(wave)) return;
  const isArterialTrace = !_courseActiveIsNerve && _courseActiveVesselKind === 'artery';
  const isVeinTrace = !_courseActiveIsNerve && _courseActiveVesselKind === 'vein';

  // Compute centroid of previous/next wave anchors for true 3D proximal -> distal flow direction
  const getWaveCentroid = (wIdx) => {
    if (wIdx < 0 || wIdx >= _courseWaves.length) return null;
    const w = _courseWaves[wIdx];
    if (!Array.isArray(w) || !w.length) return null;
    const c = new THREE.Vector3();
    let cnt = 0;
    for (let k = 0; k < w.length; k++) {
      const wp = _courseOverlayItems[w[k]]?.worldPos;
      if (wp) { c.add(wp); cnt++; }
    }
    return cnt > 0 ? c.divideScalar(cnt) : null;
  };
  const prevCenter = getWaveCentroid(_courseStepIdx - 1);
  const currCenter = getWaveCentroid(_courseStepIdx);
  const nextCenter = getWaveCentroid(_courseStepIdx + 1);
  const waveFlowDir = new THREE.Vector3(0, 1, 0);
  if (prevCenter && nextCenter && prevCenter.distanceToSquared(nextCenter) > 1e-6) {
    waveFlowDir.subVectors(nextCenter, prevCenter).normalize();
  } else if (prevCenter && currCenter && prevCenter.distanceToSquared(currCenter) > 1e-6) {
    waveFlowDir.subVectors(currCenter, prevCenter).normalize();
  } else if (currCenter && nextCenter && currCenter.distanceToSquared(nextCenter) > 1e-6) {
    waveFlowDir.subVectors(nextCenter, currCenter).normalize();
  }

  const seenMats = new Set();
  for (let i = 0; i < wave.length; i++) {
    const it = _courseOverlayItems[wave[i]];
    if (!it || (!it.key && !it.mesh)) continue;
    const mesh = it.mesh || (meshMap ? meshMap.get(it.key) : null);
    if (!mesh || !mesh.material) continue;
    // Scale radial bulge gently to local bbox minor-axis so trunks ripple subtly
    // and thin branches use smooth emissive wave-band ONLY (zero beading/pinching).
    _courseTmpBox.setFromObject(mesh);
    let amp = 0.0;
    let waveRadius = 0.22;
    const isSharedThoracicTrunk = it.nodeId === 'a_asc_aorta' || it.nodeId === 'a_arch_aorta' || it.nodeId === 'a_brachioceph';
    let maskFloor = isSharedThoracicTrunk ? 0.08 : 0.35;
    if (!_courseTmpBox.isEmpty()) {
      _courseTmpBox.getSize(_courseTmpVec);
      const minDim = Math.min(_courseTmpVec.x, _courseTmpVec.y, _courseTmpVec.z);
      const maxDim = Math.max(_courseTmpVec.x, _courseTmpVec.y, _courseTmpVec.z);
      if (minDim >= 0.015) {
        // Subtle, realistic systolic bulge (~40-45% of previous amplitude; no ballooning)
        amp = Math.min(0.0014, minDim * 0.038);
      } else if (minDim >= 0.005) {
        amp = Math.min(0.00055, minDim * 0.02);
      }
      // Extended spatial window so the wave travels smoothly along the entire active segment
      waveRadius = isSharedThoracicTrunk
        ? Math.max(0.18, Math.min(0.28, maxDim * 0.85))
        : Math.max(0.45, Math.min(1.25, maxDim * 2.2));
    }
    const waveOrigin = it.worldPos ? it.worldPos.clone() : (currCenter ? currCenter.clone() : new THREE.Vector3());
    // Softly lightened branch blue for veins (preserves 3D shading, never harsh solid white)
    const pulseHex = isVeinTrace
      ? new THREE.Color(it.color || '#38bdf8').lerp(new THREE.Color(0xffffff), 0.28).getHex()
      : (_courseActiveIsNerve ? 0xfde047 : 0xff4d4d);
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (let mi = 0; mi < mats.length; mi++) {
      const mat = mats[mi];
      if (!mat || seenMats.has(mat) || typeof mat.emissiveIntensity !== 'number') continue;
      seenMats.add(mat);
      const origEmissiveHex = mat.emissive && typeof mat.emissive.getHex === 'function'
        ? mat.emissive.getHex()
        : null;
      // Traveling systolic wave ONLY on arterial traces; veins/nerves keep uCoursePulseAmp = 0.0
      const pulseUniforms = isArterialTrace
        ? ensureCoursePulseShader(mat)
        : (mat.userData?.__coursePulseUniforms || null);
      if (pulseUniforms && !isArterialTrace) pulseUniforms.uCoursePulseAmp.value = 0.0;
      _courseActivePulseSaved.push({
        mesh,
        mat,
        origEmissiveIntensity: mat.emissiveIntensity,
        origEmissiveHex,
        pulseHex,
        pulseUniforms,
        amp,
        waveOrigin,
        waveFlowDir: waveFlowDir.clone(),
        waveRadius,
        maskFloor,
        isArterialTrace
      });
    }
  }
}

export function updateCourseTraceFlowPulse(timeSec, meshMap) {
  if (!isCourseTraceStepActive()) {
    if (_courseActivePulseSaved.length) restoreCourseTraceFlowPulse();
    return false;
  }
  const isArterialPlaying = _courseIsPlaying && !_courseActiveIsNerve && _courseActiveVesselKind === 'artery';
  if (isArterialPlaying && _courseWaveStartSec < 0) {
    _courseWaveStartSec = timeSec;
  }
  const wavePhase = _courseWaveStartSec >= 0 ? Math.max(0, (timeSec - _courseWaveStartSec) * 6.5) : (timeSec * 6.5);
  const softPulse = 0.5 + 0.5 * Math.sin(timeSec * 4.8);

  if (!_courseActivePulseSaved.length && meshMap) {
    captureCourseTracePulseMeshes(meshMap);
  }

  for (let i = 0; i < _courseActivePulseSaved.length; i++) {
    const rec = _courseActivePulseSaved[i];
    if (rec.isArterialTrace) {
      // Single smooth systolic crest traveling along true 3D uFlowDir inside this wave's spatial window
      if (rec.pulseUniforms) {
        rec.pulseUniforms.uWavePhase.value = wavePhase;
        rec.pulseUniforms.uWaveFreq.value = 8.0;
        rec.pulseUniforms.uWaveOrigin.value.copy(rec.waveOrigin);
        rec.pulseUniforms.uFlowDir.value.copy(rec.waveFlowDir);
        rec.pulseUniforms.uWaveRadius.value = rec.waveRadius;
        rec.pulseUniforms.uMaskFloor.value = rec.maskFloor ?? 0.35;
        rec.pulseUniforms.uWaveActive.value = 1.0;
        rec.pulseUniforms.uCoursePulseAmp.value = rec.amp;
      }
      if (rec.mat && typeof rec.mat.emissiveIntensity === 'number') {
        if (rec.mat.emissive && rec.origEmissiveHex === 0) {
          rec.mat.emissive.setHex(rec.pulseHex);
        }
        rec.mat.emissiveIntensity = rec.origEmissiveIntensity + 0.35;
      }
    } else {
      // Veins & nerves: zero physical wave/contraction (uCoursePulseAmp = 0.0);
      // subtle branch-tinted blue highlight preserves 3D shading (never blown-out white)
      if (rec.pulseUniforms) {
        rec.pulseUniforms.uCoursePulseAmp.value = 0.0;
        rec.pulseUniforms.uWaveActive.value = 0.0;
      }
      if (rec.mat && typeof rec.mat.emissiveIntensity === 'number') {
        if (rec.mat.emissive) {
          rec.mat.emissive.setHex(rec.pulseHex);
        }
        rec.mat.emissiveIntensity = rec.origEmissiveIntensity + (0.18 + softPulse * 0.16);
      }
    }
  }
  // Advance arterial playback strictly after target complete cycles (with re-entrancy lock &
  // running even when a wave has no animated shader material so playback never stalls).
  if (isArterialPlaying && !_courseAdvancingWave && _courseWaveStartSec >= 0) {
    const elapsedSec = Math.max(0, timeSec - _courseWaveStartSec);
    const cycles = wavePhase / (Math.PI * 2);
    const maxSecGuard = _courseWaveTargetCycles * 1.15;
    if (cycles >= _courseWaveTargetCycles || elapsedSec >= maxSecGuard) {
      _courseAdvancingWave = true;
      try {
        stepCourseTrace(1);
        _courseWaveStartSec = timeSec;
      } finally {
        _courseAdvancingWave = false;
      }
    }
  }
  return true;
}

function ensureFlowPulseStyles() {
  if (typeof document === 'undefined' || document.getElementById('course-trace-flow-pulse-style')) return;
  const st = document.createElement('style');
  st.id = 'course-trace-flow-pulse-style';
  st.textContent = [
    '@keyframes ctFlowLinePulse {',
    '  0% { stroke-dashoffset: 32; filter: drop-shadow(0 0 2px currentColor); stroke-opacity: 1; }',
    '  50% { filter: drop-shadow(0 0 7px currentColor); stroke-opacity: 0.85; }',
    '  100% { stroke-dashoffset: 0; filter: drop-shadow(0 0 2px currentColor); stroke-opacity: 1; }',
    '}',
    '@keyframes ctFlowChipPulse {',
    '  0%, 100% { box-shadow: 0 0 0 1.5px var(--chip-accent, #facc15), 0 4px 12px rgba(0,0,0,0.42); }',
    '  50% { box-shadow: 0 0 0 3px var(--chip-accent, #facc15), 0 0 18px rgba(250,204,21,0.62); }',
    '}',
    '.course-trace-chip.is-step-active { animation: ctFlowChipPulse 1.05s ease-in-out infinite; z-index: 18 !important; }',
    '.course-trace-line.is-step-active { stroke-width: 3.3 !important; stroke-dasharray: 10 6; animation: ctFlowLinePulse 0.9s linear infinite; }'
  ].join('\n');
  document.head.appendChild(st);
}

/**
 * Computes strict longest-path topological depth waves along the canonical parent tree.
 * - Arteries & nerves flow proximal -> distal (parent ALWAYS fires strictly before child).
 * - Veins flow distal -> proximal (tributaries/divisions ALWAYS finish strictly before the vein they drain into).
 * - Only true siblings at the same topological level with no parent-child edge share a wave.
 */
function computeCourseFlowWaves(items, isNerveTrace, vesselKind, sideHint = 'left') {
  if (!Array.isArray(items) || !items.length) return [];
  const depthMemo = new Map();
  const visiting = new Set();

  const getParents = (id) => {
    if (!id) return [];
    const node = isNerveTrace ? NERVE_NODE_BY_ID.get(id) : VESSEL_NODE_BY_ID.get(id);
    if (!node) return [];
    if (typeof node.parents === 'function') {
      return Array.from(new Set(node.parents(sideHint === 'right' ? 'right' : 'left') || []));
    }
    return isNerveTrace
      ? (getNerveParentIds ? getNerveParentIds(id) : (node.parents || []))
      : (getVesselParentIds ? getVesselParentIds(id, sideHint === 'right' ? 'right' : 'left') : (node.parents || []));
  };

  // Longest-path depth from root nodes (memoized max(parentDepth) + 1)
  const getDepth = (id) => {
    if (!id) return null;
    if (depthMemo.has(id)) return depthMemo.get(id);
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const parents = getParents(id);
    let d = 0;
    if (parents.length) {
      let maxParentD = -1;
      for (let i = 0; i < parents.length; i++) {
        const pd = getDepth(parents[i]);
        if (pd !== null && pd > maxParentD) maxParentD = pd;
      }
      d = maxParentD >= 0 ? maxParentD + 1 : 0;
    }
    visiting.delete(id);
    depthMemo.set(id, d);
    return d;
  };

  // Assign base longest-path depth for each item
  const n = items.length;
  const isArterial = !isNerveTrace && vesselKind === 'artery';
  const isVenous = !isNerveTrace && vesselKind === 'vein';

  // Safety guard: enforce strict separation for explicit "division/branch/tributary of <parent>" labels
  // even when parent & child share a generic vessel stem.
  const isChildOfByLabel = (childIdx, parentIdx) => {
    if (childIdx === parentIdx) return false;
    const cl = String(items[childIdx]?.label || '').toLowerCase();
    const pl = String(items[parentIdx]?.label || '').toLowerCase();
    if (!cl || !pl) return false;
    const divMatch = /\b(anterior|posterior|superior|inferior|medial|lateral)\s+(division|branch|tributary)\s+of\s+(?:the\s+)?(.+)$/i.exec(cl);
    if (divMatch) {
      const stem = divMatch[3].replace(/\s*\(.*?\)\s*/g, '').replace(/\b(vein|veins|artery|arteries)\b/g, '').trim();
      if (stem.length >= 4 && pl.includes(stem) && !/\bdivision\b/i.test(pl)) {
        return true;
      }
    }
    return false;
  };

  // Dedicated Kahn's algorithm on the induced venous DAG (tributary -> collector).
  // Guarantees: wave(collector) = max(wave(tributary)) + 1 so no collector fires
  // until ALL of its tributaries across converging pathways have completed.
  if (isVenous) {
    const inDeg = new Array(n).fill(0);
    const collectorsOf = Array.from({ length: n }, () => []);
    const waveOf = new Array(n).fill(0);
    for (let trib = 0; trib < n; trib++) {
      const tid = items[trib]?.nodeId;
      const tParents = tid ? getParents(tid) : [];
      for (let col = 0; col < n; col++) {
        if (trib === col) continue;
        const cid = items[col]?.nodeId;
        const isEdge = (tid && cid && tid !== cid && tParents.includes(cid)) || isChildOfByLabel(trib, col);
        if (isEdge) {
          collectorsOf[trib].push(col);
          inDeg[col]++;
        }
      }
    }
    const queue = [];
    for (let i = 0; i < n; i++) {
      if (inDeg[i] === 0) queue.push(i);
    }
    let head = 0;
    const visited = new Set();
    while (head < queue.length) {
      const u = queue[head++];
      visited.add(u);
      const wu = waveOf[u];
      const cols = collectorsOf[u];
      for (let j = 0; j < cols.length; j++) {
        const v = cols[j];
        if (wu + 1 > waveOf[v]) waveOf[v] = wu + 1;
        inDeg[v]--;
        if (inDeg[v] === 0) queue.push(v);
      }
    }
    // Safety fallback for any rare cyclic nodes
    if (visited.size < n) {
      for (let pass = 0; pass < n; pass++) {
        let changed = false;
        for (let u = 0; u < n; u++) {
          const cols = collectorsOf[u];
          for (let j = 0; j < cols.length; j++) {
            const v = cols[j];
            if (waveOf[v] <= waveOf[u]) {
              waveOf[v] = waveOf[u] + 1;
              changed = true;
            }
          }
        }
        if (!changed) break;
      }
    }
    const vBuckets = new Map();
    for (let i = 0; i < n; i++) {
      const w = waveOf[i];
      if (!vBuckets.has(w)) vBuckets.set(w, []);
      vBuckets.get(w).push(i);
    }
    const vWaves = Array.from(vBuckets.keys())
      .sort((a, b) => a - b)
      .map((w) => vBuckets.get(w));
    if (typeof console !== 'undefined' && console.debug) {
      console.debug('[CourseTraceWaves]', {
        kind: 'vein',
        side: sideHint,
        waves: vWaves.map((w, idx) => ({
          step: `${idx + 1}/${vWaves.length}`,
          labels: w.map((ii) => items[ii]?.label || items[ii]?.key)
        }))
      });
    }
    return vWaves;
  }

  const itemDepth = new Array(n).fill(0);
  let maxKnown = 0;
  for (let i = 0; i < n; i++) {
    const it = items[i];
    if (it.isOrigin && !it.nodeId) {
      itemDepth[i] = -1;
      continue;
    }
    const d = (isArterial && it.nodeId && ARTERIAL_TOPO_DEPTH.has(it.nodeId))
      ? ARTERIAL_TOPO_DEPTH.get(it.nodeId)
      : getDepth(it.nodeId);
    if (d !== null) {
      itemDepth[i] = d;
      if (d > maxKnown) maxKnown = d;
    } else {
      itemDepth[i] = maxKnown + 1;
    }
  }

  // Iterative longest-path relaxation enforcing parentDepth < childDepth for every active edge
  const parentEdge = (pIdx, cIdx) => {
    if (pIdx === cIdx) return false;
    const pid = items[pIdx]?.nodeId;
    const cid = items[cIdx]?.nodeId;
    if (pid && cid && pid !== cid && getParents(cid).includes(pid)) return true;
    return isChildOfByLabel(cIdx, pIdx);
  };
  for (let pass = 0; pass < n; pass++) {
    let changed = false;
    for (let c = 0; c < n; c++) {
      for (let p = 0; p < n; p++) {
        if (parentEdge(p, c) && itemDepth[c] <= itemDepth[p]) {
          itemDepth[c] = itemDepth[p] + 1;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  const waveBuckets = new Map();
  for (let i = 0; i < n; i++) {
    const d = itemDepth[i];
    if (!waveBuckets.has(d)) waveBuckets.set(d, []);
    waveBuckets.get(d).push(i);
  }

  const depths = Array.from(waveBuckets.keys()).sort((a, b) =>
    vesselKind === 'vein' ? (b - a) : (a - b)
  );
  const waves = depths.map((d) => waveBuckets.get(d));
  if (typeof console !== 'undefined' && console.debug) {
    console.debug('[CourseTraceWaves]', {
      kind: isNerveTrace ? 'nerve' : vesselKind,
      side: sideHint,
      waves: waves.map((w, idx) => ({
        step: `${idx + 1}/${waves.length}`,
        labels: w.map((ii) => items[ii]?.label || items[ii]?.key)
      }))
    });
  }
  return waves;
}

export function setCourseTraceStepCallback(fn) {
  _courseStepCallback = typeof fn === 'function' ? fn : null;
}

export function stopCourseTracePlayback() {
  _courseIsPlaying = false;
  _courseWaveStartSec = -1;
  if (_coursePlayTimer) {
    clearInterval(_coursePlayTimer);
    _coursePlayTimer = 0;
  }
  if (_coursePlaybackEl) {
    const playBtn = _coursePlaybackEl.querySelector('[data-action="play"]');
    if (playBtn) playBtn.textContent = 'Play';
  }
}

export function applyCourseTraceStepHighlight() {
  restoreCourseTraceFlowPulse();
  _courseWaveStartSec = -1;
  const totalWaves = _courseWaves.length;
  const hasActive = _courseStepIdx >= 0 && _courseStepIdx < totalWaves;
  if (hasActive && !_courseActiveIsNerve && _courseActiveVesselKind === 'artery') {
    _courseWaveTargetCycles = 2;
  }
  const activeSet = hasActive ? new Set(_courseWaves[_courseStepIdx]) : null;
  for (let i = 0; i < _courseOverlayDomPool.length; i++) {
    const dom = _courseOverlayDomPool[i];
    const it = _courseOverlayItems[i];
    if (!dom) continue;
    const isActive = Boolean(activeSet && activeSet.has(i));
    if (dom.chip) {
      dom.chip.classList.toggle('is-step-active', isActive);
      dom.chip.style.opacity = !hasActive ? '' : (isActive ? '1' : '0.36');
      dom.chip.style.boxShadow = !hasActive ? '' : (isActive ? '' : 'none');
    }
    if (dom.halo) {
      dom.halo.style.opacity = !hasActive ? '' : (isActive ? '1' : '0.16');
      if (isActive) {
        dom.halo.style.display = 'block';
        if (_courseOverlaySvgEl) _courseOverlaySvgEl.appendChild(dom.halo);
      } else {
        dom.halo.style.display = dom.halo._defaultDisplay || 'block';
      }
    }
    if (dom.line) {
      dom.line.classList.toggle('is-step-active', isActive);
      dom.line.style.opacity = !hasActive ? '' : (isActive ? '1' : '0.16');
      if (isActive) {
        dom.line.style.display = 'block';
        if (_courseOverlaySvgEl) _courseOverlaySvgEl.appendChild(dom.line);
      } else {
        dom.line.style.display = dom.line._defaultDisplay || 'block';
      }
    }
    if (it && it._dotMesh && it._dotMesh.material) {
      it._dotMesh.material.opacity = !hasActive ? (it.isSelected ? 1 : 0.96) : (isActive ? 1 : 0.34);
    }
  }
  if (_coursePlaybackEl) {
    const counter = _coursePlaybackEl.querySelector('[data-role="counter"]');
    if (counter) {
      counter.textContent = hasActive ? `${_courseStepIdx + 1}/${totalWaves}` : `${totalWaves} waves`;
    }
  }
  if (hasActive && _courseStepCallback && _courseWaves[_courseStepIdx]?.length) {
    const firstIdx = _courseWaves[_courseStepIdx][0];
    _courseStepCallback(_courseOverlayItems[firstIdx], _courseStepIdx, _courseWaves[_courseStepIdx].map((idx) => _courseOverlayItems[idx]));
  }
}

export function stepCourseTrace(delta = 1) {
  const totalWaves = _courseWaves.length;
  if (!totalWaves) return;
  if (_courseStepIdx < 0) {
    _courseStepIdx = delta >= 0 ? 0 : totalWaves - 1;
  } else {
    _courseStepIdx = (_courseStepIdx + delta + totalWaves) % totalWaves;
  }
  applyCourseTraceStepHighlight();
}

export function toggleCourseTracePlayback() {
  if (_courseIsPlaying || _coursePlayTimer) {
    stopCourseTracePlayback();
    return false;
  }
  if (!_courseWaves.length) return false;
  _courseIsPlaying = true;
  if (_courseStepIdx < 0) _courseStepIdx = 0;
  applyCourseTraceStepHighlight();
  // Arteries advance strictly via phase cycle counter in updateCourseTraceFlowPulse();
  // veins and nerves keep smooth timer pacing.
  if (_courseActiveIsNerve || _courseActiveVesselKind !== 'artery') {
    _coursePlayTimer = setInterval(() => stepCourseTrace(1), 1350);
  }
  if (_coursePlaybackEl) {
    const playBtn = _coursePlaybackEl.querySelector('[data-action="play"]');
    if (playBtn) playBtn.textContent = 'Pause';
  }
  return true;
}

function ensureCoursePlaybackBar(overlayEl) {
  ensureFlowPulseStyles();
  if (_coursePlaybackEl) return _coursePlaybackEl;
  const bar = document.createElement('div');
  bar.id = 'course-trace-playback-bar';
  bar.style.cssText = [
    'position:absolute',
    'left:50%',
    'bottom:86px',
    'transform:translateX(-50%)',
    'display:none',
    'align-items:center',
    'gap:6px',
    'padding:5px 10px',
    'border-radius:999px',
    'background:rgba(15,23,42,0.88)',
    'border:1px solid rgba(148,163,184,0.38)',
    'backdrop-filter:blur(8px)',
    'pointer-events:auto',
    'z-index:20',
    'font-size:12px',
    'color:#f1f5f9'
  ].join(';');
  const mkBtn = (label, action) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.action = action;
    b.textContent = label;
    b.style.cssText = 'padding:3px 9px;border-radius:999px;border:1px solid rgba(148,163,184,0.35);background:rgba(30,41,59,0.9);color:#f8fafc;font-size:11px;font-weight:600;cursor:pointer;';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (action === 'prev') { stopCourseTracePlayback(); stepCourseTrace(-1); }
      else if (action === 'next') { stopCourseTracePlayback(); stepCourseTrace(1); }
      else if (action === 'play') toggleCourseTracePlayback();
    });
    return b;
  };
  const counter = document.createElement('span');
  counter.dataset.role = 'counter';
  counter.style.cssText = 'min-width:44px;text-align:center;color:#cbd5e1;font-variant-numeric:tabular-nums;';
  bar.appendChild(mkBtn('Prev', 'prev'));
  bar.appendChild(mkBtn('Play', 'play'));
  bar.appendChild(mkBtn('Next', 'next'));
  bar.appendChild(counter);
  overlayEl.appendChild(bar);
  _coursePlaybackEl = bar;
  return bar;
}

export function getCourseOverlayEl() {
  return _courseOverlayEl;
}

export function ensureCourseOverlayEl(viewport) {
  if (_courseOverlayEl) return _courseOverlayEl;
  const host = viewport || document.body;
  const el = document.createElement('div');
  el.id = 'course-trace-overlay';
  el.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:14;overflow:hidden;display:none;';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;';
  el.appendChild(svg);
  host.appendChild(el);
  _courseOverlayEl = el;
  _courseOverlaySvgEl = svg;
  return el;
}

export function clearCourseAnchorDots() {
  if (!_courseAnchorDotsGroup) return;
  while (_courseAnchorDotsGroup.children.length > 0) {
    const child = _courseAnchorDotsGroup.children.pop();
    if (child && child.material && typeof child.material.dispose === 'function') {
      child.material.dispose();
    }
  }
  if (_courseAnchorDotsGroup.parent) {
    _courseAnchorDotsGroup.parent.remove(_courseAnchorDotsGroup);
  }
  _courseAnchorDotsGroup = null;
}

function ensureReadableCourseColor(hex, minLum = 0.34) {
  const c = new THREE.Color(hex || '#38bdf8');
  const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  if (lum >= minLum) return `#${c.getHexString()}`;
  const target = new THREE.Color('#e0f2fe');
  const tLum = 0.2126 * target.r + 0.7152 * target.g + 0.0722 * target.b;
  const alpha = Math.max(0, Math.min(0.72, (minLum - lum) / Math.max(0.05, tLum - lum)));
  c.lerp(target, alpha);
  return `#${c.getHexString()}`;
}

export function rebuildCourseAnchorDots(items, scene) {
  clearCourseAnchorDots();
  if (!items || !items.length || !scene) return;
  if (!_courseAnchorDotGeo) {
    _courseAnchorDotGeo = new THREE.SphereGeometry(1, 14, 14);
  }
  const group = new THREE.Group();
  group.name = '__course_anchor_dots__';
  group.renderOrder = 20;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it || !it.worldPos) continue;
    const readableHex = ensureReadableCourseColor(it.color || '#ef4444');
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(readableHex),
      depthTest: true,
      depthWrite: false,
      transparent: true,
      opacity: 0.98
    });
    const sphere = new THREE.Mesh(_courseAnchorDotGeo, mat);
    sphere.position.copy(it.worldPos);
    sphere.renderOrder = 20;
    sphere.userData.__isCourseAnchorDot = true;
    sphere.userData.__isSelectedDot = Boolean(it.isSelected);
    sphere.userData.__anchorKind = it.anchorKind || (it.isVirtual ? 'fallback-highest-y' : 'snapped');
    group.add(sphere);
    it._dotMesh = sphere;
  }
  scene.add(group);
  _courseAnchorDotsGroup = group;
}

function clearCourseOverlayDomNodes() {
  if (_courseOverlaySyncRaf) {
    cancelAnimationFrame(_courseOverlaySyncRaf);
    _courseOverlaySyncRaf = 0;
  }
  if (_courseOverlaySvgEl) {
    _courseOverlaySvgEl.innerHTML = '';
  }
  for (let i = 0; i < _courseOverlayDomPool.length; i++) {
    const dom = _courseOverlayDomPool[i];
    if (dom.dot && dom.dot.parentNode) dom.dot.parentNode.removeChild(dom.dot);
    if (dom.chip && dom.chip.parentNode) dom.chip.parentNode.removeChild(dom.chip);
    if (dom.halo && dom.halo.parentNode) dom.halo.parentNode.removeChild(dom.halo);
    if (dom.line && dom.line.parentNode) dom.line.parentNode.removeChild(dom.line);
  }
  _courseOverlayDomPool.length = 0;
  if (_courseOverlayEl) _courseOverlayEl._lastLayoutSig = '';
}

export function hideCourseTraceOverlay() {
  stopCourseTracePlayback();
  restoreCourseTraceFlowPulse();
  clearCourseOverlayDomNodes();
  _courseStepIdx = -1;
  _courseWaves = [];
  _courseOverlayItems = [];
  clearCourseAnchorDots();
  if (_coursePlaybackEl) _coursePlaybackEl.style.display = 'none';
  if (_courseOverlayEl) _courseOverlayEl.style.display = 'none';
}

function normalizeCourseTraceLabel(text) {
  return normalizeOverlayLabel(text, { maxInnerLen: 24, maxChars: 54 });
}

function getClosestWorldVertexToPoint(mesh, targetPt, outVec = null) {
  const geom = mesh?.geometry;
  const pos = geom?.attributes?.position;
  if (!pos || pos.count === 0 || !targetPt) return null;
  mesh.updateMatrixWorld?.(true);
  let bestDistSq = Infinity;
  const step = pos.count > 2500 ? Math.ceil(pos.count / 2500) : 1;
  for (let i = 0; i < pos.count; i += step) {
    _courseScanVec.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    const dSq = _courseScanVec.distanceToSquared(targetPt);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      _courseBestVec.copy(_courseScanVec);
    }
  }
  if (bestDistSq === Infinity) return null;
  return outVec ? outVec.copy(_courseBestVec) : _courseBestVec.clone();
}

// For curved cranial vault bones (e.g. Parietal bone.l), the bbox center lies inside the cerebral cortex.
// Pick a vertex on the outer calvarial surface (maximizing outward distance from the brain/skull midline).
function getOuterBoneSurfaceAnchor(mesh, center) {
  const geom = mesh?.geometry;
  const pos = geom?.attributes?.position;
  if (!pos || pos.count === 0) return center.clone();
  mesh.updateMatrixWorld?.(true);
  let bestScore = -Infinity;
  let found = false;
  const step = pos.count > 3000 ? Math.ceil(pos.count / 3000) : 1;
  for (let i = 0; i < pos.count; i += step) {
    _courseScanVec.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    const radialFromBrain = Math.hypot(_courseScanVec.x, _courseScanVec.y - center.y, _courseScanVec.z - center.z);
    const apPenalty = Math.abs(_courseScanVec.z - center.z) * 0.9;
    const score = radialFromBrain - apPenalty;
    if (score > bestScore) {
      bestScore = score;
      _courseBestVec.copy(_courseScanVec);
      found = true;
    }
  }
  return found ? _courseBestVec.clone() : center.clone();
}

function getHighestWorldVertex(mesh, outVec = null) {
  const geom = mesh?.geometry;
  const pos = geom?.attributes?.position;
  if (!pos || pos.count === 0) return null;
  mesh.updateMatrixWorld?.(true);
  let bestY = -Infinity;
  const step = pos.count > 2000 ? Math.ceil(pos.count / 2000) : 1;
  for (let i = 0; i < pos.count; i += step) {
    _courseScanVec.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (_courseScanVec.y > bestY) {
      bestY = _courseScanVec.y;
      _courseBestVec.copy(_courseScanVec);
    }
  }
  if (bestY === -Infinity) return null;
  return outVec ? outVec.copy(_courseBestVec) : _courseBestVec.clone();
}

function getFurcationAnchorPoint(parentMesh, parentCenter, childMeshes) {
  if (!parentMesh || !childMeshes || !childMeshes.length) return null;
  const junctionPts = [];
  for (let i = 0; i < childMeshes.length; i++) {
    const cm = childMeshes[i];
    if (!cm) continue;
    // Child's proximal endpoint closest to the parent vessel center
    const childProx = getClosestWorldVertexToPoint(cm, parentCenter, _courseTmpVec);
    if (!childProx) continue;
    // Parent's corresponding junction/distal vertex closest to that child origin
    const parentJunc = getClosestWorldVertexToPoint(parentMesh, childProx) || childProx.clone();
    junctionPts.push(parentJunc);
  }
  if (!junctionPts.length) return null;
  if (junctionPts.length === 1) return junctionPts[0];
  // Multiple children (e.g. LCCA -> ECA & ICA): average junction vertices and snap to parent mesh
  _courseAvgVec.set(0, 0, 0);
  for (let i = 0; i < junctionPts.length; i++) _courseAvgVec.add(junctionPts[i]);
  _courseAvgVec.divideScalar(junctionPts.length);
  return getClosestWorldVertexToPoint(parentMesh, _courseAvgVec) || _courseAvgVec.clone();
}

export function buildCourseTraceOverlayItems(selectedKey, matchedMeshes, isNerveTrace, vesselKind, ctx) {
  const {
    scene,
    partsData,
    langMode,
    uiLang,
    getCourseKeySide,
    getCourseCranialNerveFamily,
    getPeripheralRootOriginMeta,
    getDisplayName,
    stripOverlayLatinSuffix,
    formatCapitalized,
    normalizeAnatomyName
  } = ctx;

  const items = [];
  if (!matchedMeshes || !matchedMeshes.length) return items;
  const color = isNerveTrace ? '#facc15' : (vesselKind === 'vein' ? '#3b82f6' : '#ef4444');
  const selectedSide = getCourseKeySide(selectedKey);
  const seenKeys = new Set();
  const seenBaseSide = new Set();

  let hasHighestPt = false;
  let hasPlexusMesh = false;
  let hasForamenMesh = false;
  const cnFam = getCourseCranialNerveFamily(selectedKey);
  const rootMeta = (!cnFam && isNerveTrace) ? getPeripheralRootOriginMeta(selectedKey) : null;

  const mapArr = isNerveTrace
    ? (cnFam ? NERVE_PARENT_MAP.filter((n) => n.cn) : NERVE_PARENT_MAP.filter((n) => !n.cn))
    : VESSEL_PARENT_MAP.filter((n) => vesselKind === 'other' || n.kind === vesselKind);
  const childrenById = isNerveTrace ? NERVE_CHILDREN_BY_ID : VESSEL_CHILDREN_BY_ID;

  const formatNodeLabel = (k) => {
    const raw = getDisplayName(k) || partsData[k]?.answers?.en?.[0] || k;
    const cleaned = normalizeCourseTraceLabel(
      stripOverlayLatinSuffix(
        String(raw || '')
          .replace(/\.(l|r|g)$/i, '')
          .replace(/\*+$/g, '')
          .replace(/[_]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
      )
    );
    const isLatinScript = /^[A-Za-z0-9\s\-(),.'/+…]+$/.test(cleaned);
    return isLatinScript ? formatCapitalized(cleaned || k) : (cleaned || k);
  };

  // First pass: collect unique same-side meshes and map each to its hierarchy nodeId
  const candidates = [];
  const meshesByNodeId = new Map();
  for (let i = 0; i < matchedMeshes.length; i++) {
    const m = matchedMeshes[i];
    if (!m || !m.name) continue;
    const mk = m.name;
    // Strictly exclude contralateral meshes from furcation callouts
    const candSide = getCourseKeySide(mk);
    if (selectedSide !== 'both' && candSide !== 'both' && candSide !== selectedSide) continue;
    if (seenKeys.has(mk)) continue;
    const baseSideSig = `${candSide}|${normalizeAnatomyName(mk)}`;
    if (mk !== selectedKey && seenBaseSide.has(baseSideSig)) continue;
    seenKeys.add(mk);
    seenBaseSide.add(baseSideSig);

    _courseTmpBox.setFromObject(m);
    if (_courseTmpBox.isEmpty()) continue;
    const center = _courseTmpBox.getCenter(new THREE.Vector3());

    // Derive proximal endpoint directly from the traced same-side mesh's highest-Y vertex
    // so the virtual plexus/origin dot always sits on the correct side (never mirrored).
    const proxPt = getHighestWorldVertex(m, _courseTmpVec);
    const proxX = proxPt ? proxPt.x : center.x;
    const proxY = proxPt ? proxPt.y : _courseTmpBox.max.y;
    const proxZ = proxPt ? proxPt.z : center.z;
    if (!hasHighestPt || proxY > _courseHighestScratch.y) {
      _courseHighestScratch.set(proxX, proxY, proxZ);
      hasHighestPt = true;
    }

    const normName = normalizeAnatomyName(`${partsData[mk]?.answers?.en?.[0] || ''} ${mk}`);
    const labelStr = formatNodeLabel(mk);
    if (rootMeta && rootMeta.rx.test(normName)) hasPlexusMesh = true;
    if (cnFam && cnFam.foramenMeshRx && cnFam.foramenMeshRx.test(labelStr)) hasForamenMesh = true;

    const matchedNode = mapArr.find((n) => n.rx.test(normName));
    const nodeId = matchedNode ? matchedNode.id : null;
    if (nodeId) {
      if (!meshesByNodeId.has(nodeId)) meshesByNodeId.set(nodeId, []);
      meshesByNodeId.get(nodeId).push(m);
    }

    candidates.push({
      key: mk,
      mesh: m,
      center,
      label: labelStr,
      normName,
      nodeId,
      isSelected: mk === selectedKey
    });
  }

  const MAJOR_TRUNK_RX = /\b(aorta|aortic arch|brachiocephalic|common carotid|external carotid|internal carotid|subclavian|axillary|brachial|radial|ulnar|internal jugular|external jugular|anterior cerebral|middle cerebral|posterior cerebral|basilar|vertebral|ophthalmic|maxillary|facial|superficial temporal|lingual|superior thyroid|occipital|common iliac|internal iliac|external iliac|femoral|popliteal|anterior tibial|posterior tibial)\b/i;

  // Second pass: resolve furcation anchor points and priority tiers for every candidate
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    const directChildMeshes = [];
    let matchedChildNodeCount = 0;
    if (c.nodeId && childrenById && childrenById.has(c.nodeId)) {
      const childIds = childrenById.get(c.nodeId);
      for (let j = 0; j < childIds.length; j++) {
        const cms = meshesByNodeId.get(childIds[j]);
        if (cms && cms.length) {
          matchedChildNodeCount++;
          for (let k = 0; k < cms.length; k++) directChildMeshes.push(cms[k]);
        }
      }
    }

    // Snap dot directly onto the actual geometry (validating cached snaps against real vertex distance,
    // not just a hollow bounding box — critical for curved cranial vault bones like Parietal bone.l).
    const isBoneMesh = c.mesh.userData?.system === 'bone' || /\b(parietal|frontal|occipital|temporal)\s+bone\b/i.test(c.normName);
    const furcationPt = directChildMeshes.length
      ? getFurcationAnchorPoint(c.mesh, c.center, directChildMeshes)
      : null;
    let anchorPt = furcationPt;
    let anchorKind = furcationPt ? 'furcation' : (isBoneMesh ? 'bone-outer-surface' : 'snapped');
    if (!anchorPt) {
      let cachedOk = false;
      const cached = c.mesh.userData?.__courseSnappedAnchor;
      const cachedKind = c.mesh.userData?.__courseSnappedAnchorKind;
      if (cached instanceof THREE.Vector3 && (!isBoneMesh || cachedKind === 'bone-outer-surface')) {
        const nearest = getClosestWorldVertexToPoint(c.mesh, cached, _courseTmpVec);
        cachedOk = Boolean(nearest && nearest.distanceTo(cached) <= 0.012);
      }
      if (cachedOk) {
        anchorPt = cached.clone();
      } else {
        anchorPt = isBoneMesh
          ? getOuterBoneSurfaceAnchor(c.mesh, c.center)
          : (getClosestWorldVertexToPoint(c.mesh, c.center) || c.center.clone());
        if (c.mesh.userData) {
          c.mesh.userData.__courseSnappedAnchor = anchorPt.clone();
          c.mesh.userData.__courseSnappedAnchorKind = anchorKind;
        }
      }
      if (/parietal bone/i.test(c.normName)) {
        const surfCheck = getClosestWorldVertexToPoint(c.mesh, anchorPt, _courseTmpVec);
        const outerRef = getOuterBoneSurfaceAnchor(c.mesh, c.center);
        const debugInfo = {
          mesh: c.key,
          anchorKind,
          cachedOk,
          worldPos: [Number(anchorPt.x.toFixed(4)), Number(anchorPt.y.toFixed(4)), Number(anchorPt.z.toFixed(4))],
          outerVertex: [Number(outerRef.x.toFixed(4)), Number(outerRef.y.toFixed(4)), Number(outerRef.z.toFixed(4))],
          distToSurfaceMm: surfCheck ? Number((surfCheck.distanceTo(anchorPt) * 1000).toFixed(2)) : null,
          distFromOuterMm: Number((outerRef.distanceTo(anchorPt) * 1000).toFixed(2))
        };
        if (typeof window !== 'undefined') {
          if (!Array.isArray(window.__lastCtBoneAnchors)) window.__lastCtBoneAnchors = [];
          window.__lastCtBoneAnchors.push(debugInfo);
        }
        console.debug('[CT:BoneAnchor]', debugInfo);
      }
    }

    const isBifurcation = matchedChildNodeCount >= 1;
    const isMajorTrunk = MAJOR_TRUNK_RX.test(c.normName);
    // Priority: Selected (4) > Multi-way Bifurcation (3) > Single-branch Parent (2.5) > Major Trunk (2) > Terminal twig (0)
    const priority = c.isSelected
      ? 4
      : (matchedChildNodeCount >= 2 ? 3 : (isBifurcation ? 2.5 : (isMajorTrunk ? 2 : 0)));

    items.push({
      key: c.key,
      mesh: c.mesh,
      nodeId: c.nodeId || null,
      label: c.label,
      sub: c.isSelected ? 'Selected' : (matchedChildNodeCount >= 2 ? 'Bifurcation' : ''),
      color,
      worldPos: anchorPt,
      anchorKind,
      isVirtual: false,
      isOrigin: false,
      isSelected: c.isSelected,
      priority,
      childCount: matchedChildNodeCount
    });
  }

  // Cap real segment labels cleanly while ALWAYS preserving root & intermediate bifurcation nodes first
  const MAX_REAL_LABELS = 18;
  if (items.length > MAX_REAL_LABELS) {
    items.sort((a, b) =>
      (b.priority - a.priority) ||
      (b.childCount - a.childCount) ||
      (b.worldPos.y - a.worldPos.y) ||
      a.label.localeCompare(b.label)
    );
    items.length = MAX_REAL_LABELS;
  }

  // Add virtual anchor node at proximal endpoint if plexus / foramen mesh isn't in the GLB
  if (hasHighestPt && rootMeta && !hasPlexusMesh) {
    items.push({
      key: '',
      label: `${rootMeta.name} (${rootMeta.roots})`,
      sub: 'Origin',
      color,
      worldPos: _courseHighestScratch.clone(),
      anchorKind: 'fallback-highest-y',
      isVirtual: true,
      isOrigin: true,
      isSelected: false
    });
  } else if (hasHighestPt && cnFam && !hasForamenMesh && cnFam.foramen?.en) {
    const fKey = cnFam.foramen.en.toLowerCase().trim();
    const fOv = COURSE_TRACE_LABEL_OVERRIDES[fKey];
    const fLabel = (langMode === 'ar' || (langMode === 'both' && uiLang === 'ar'))
      ? (cnFam.foramen.ar || fOv?.ar || cnFam.foramen.en)
      : ((langMode === 'ru' || (langMode === 'both' && uiLang === 'ru'))
        ? (cnFam.foramen.ru || fOv?.ru || cnFam.foramen.en)
        : cnFam.foramen.en);
    items.push({
      key: '',
      label: fLabel,
      sub: `${cnFam.roman} foramen`,
      color,
      worldPos: _courseHighestScratch.clone(),
      anchorKind: 'fallback-highest-y',
      isVirtual: true,
      isOrigin: true,
      isSelected: false
    });
  }

  // Blue-spectrum color coding for distinct venous collector pathways (high-contrast on dark canvas)
  if (!isNerveTrace && vesselKind === 'vein' && items.length > 1) {
    const VENOUS_COLLECTOR_PALETTE = ['#38bdf8', '#60a5fa', '#22d3ee', '#818cf8', '#0ea5e9'];
    const collectorColorMap = new Map();
    let paletteIdx = 0;
    const sideArg = selectedSide === 'right' ? 'right' : 'left';
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const parents = it.nodeId ? (getVesselParentIds(it.nodeId, sideArg) || []) : [];
      const collectorKey = parents.length ? parents[0] : (it.nodeId || it.key || 'default');
      if (!collectorColorMap.has(collectorKey)) {
        collectorColorMap.set(collectorKey, ensureReadableCourseColor(VENOUS_COLLECTOR_PALETTE[paletteIdx % VENOUS_COLLECTOR_PALETTE.length]));
        paletteIdx++;
      }
      it.color = collectorColorMap.get(collectorKey);
    }
  }

  stopCourseTracePlayback();
  restoreCourseTraceFlowPulse();
  clearCourseOverlayDomNodes();
  _courseStepIdx = -1;
  _courseActiveVesselKind = vesselKind || 'artery';
  _courseActiveIsNerve = Boolean(isNerveTrace);
  _courseActiveSideHint = selectedSide || 'left';
  _courseOverlayItems = items;
  _courseWaves = computeCourseFlowWaves(items, _courseActiveIsNerve, _courseActiveVesselKind, _courseActiveSideHint);
  rebuildCourseAnchorDots(items, scene);
  return items;
}

export function wrapCourseLabelTwoLines(text, maxChars = 30) {
  const s = String(text || '').trim();
  if (!s || s.length <= maxChars) return [s];
  const words = s.split(/\s+/);
  if (words.length < 2) return [s];
  // Split cleanly at the word boundary closest to midpoint so both lines stay balanced
  const mid = s.length * 0.5;
  let bestIdx = 1;
  let bestDiff = Infinity;
  let acc = 0;
  for (let i = 0; i < words.length - 1; i++) {
    acc += (i > 0 ? 1 : 0) + words[i].length;
    const diff = Math.abs(acc - mid);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i + 1;
    }
  }
  const line1 = words.slice(0, bestIdx).join(' ');
  const line2 = words.slice(bestIdx).join(' ');
  return [line1, line2];
}

export function scheduleCourseTraceOverlaySync(getActiveCourseTraceKey, onSync) {
  if (!getActiveCourseTraceKey()) return;
  if (_courseOverlaySyncRaf) return;
  _courseOverlaySyncRaf = requestAnimationFrame(() => {
    _courseOverlaySyncRaf = 0;
    if (getActiveCourseTraceKey()) onSync();
  });
}

function ensureCourseOverlayObservers(sidebarEl, floatingInfoSheet, onScheduleSync) {
  if (_courseOverlayObserversAttached) return;
  _courseOverlayObserversAttached = true;
  const targets = [];
  if (sidebarEl) targets.push(sidebarEl);
  if (floatingInfoSheet) targets.push(floatingInfoSheet);
  if (!targets.length) return;
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => onScheduleSync());
    targets.forEach((t) => ro.observe(t));
  }
  targets.forEach((t) => {
    t.addEventListener('transitionend', () => onScheduleSync());
  });
}

function getInfoCardExclusionRect(overlayRect, floatingInfoSheet, exploreCard) {
  return getInfoSheetLocalRect(overlayRect, floatingInfoSheet) || getInfoSheetLocalRect(overlayRect, exploreCard);
}

function getShowAllPillExclusionRect(overlayRect, floatingShowAllPill) {
  const pill = floatingShowAllPill || document.getElementById('floating-show-all-pill');
  if (!pill || pill.classList.contains('hidden')) return null;
  const r = pill.getBoundingClientRect();
  if (r.width < 10 || r.height < 10) return null;
  return {
    left: r.left - overlayRect.left,
    right: r.right - overlayRect.left,
    top: r.top - overlayRect.top,
    bottom: r.bottom - overlayRect.top
  };
}

function getCourseOverlaySafeBounds(overlayRect, ctx) {
  const { viewport, sidebarEl, floatingInfoSheet, exploreCard, floatingShowAllPill } = ctx;
  const vpW = overlayRect.width || viewport.clientWidth || window.innerWidth;
  const vpH = overlayRect.height || viewport.clientHeight || window.innerHeight;
  const padTop = 64;
  const padBot = 88;
  let leftEdge = 14;
  let rightEdge = Math.min(vpW - 12, window.innerWidth - overlayRect.left - 12);

  // Account for the open Controls drawer (#sidebar) using its live rect (>= 12px gutter)
  const panelEl = sidebarEl || document.getElementById('sidebar');
  const isCollapsed = document.body.classList.contains('sidebar-collapsed');
  if (panelEl && !isCollapsed) {
    const panelRect = panelEl.getBoundingClientRect();
    if (panelRect.width > 10 && panelRect.height > 10) {
      const localLeft = panelRect.left - overlayRect.left;
      const localRight = panelRect.right - overlayRect.left;
      const midX = vpW * 0.5;
      if (localLeft > midX * 0.5 && localLeft < vpW) {
        rightEdge = Math.min(rightEdge, localLeft - 12);
      } else if (localRight > 0 && localRight < midX * 1.5) {
        leftEdge = Math.max(leftEdge, localRight + 12);
      }
    }
  }

  rightEdge = Math.max(leftEdge + 120, rightEdge);

  const infoRect = getInfoCardExclusionRect(overlayRect, floatingInfoSheet, exploreCard);
  const showAllRect = getShowAllPillExclusionRect(overlayRect, floatingShowAllPill);
  const obstacleRects = [];
  if (infoRect) obstacleRects.push(infoRect);
  if (showAllRect) obstacleRects.push(showAllRect);
  const dpEl = document.getElementById('dock-popover');
  if (dpEl && !dpEl.classList.contains('hidden')) {
    const dpr = dpEl.getBoundingClientRect();
    if (dpr.width > 20 && dpr.height > 20) {
      obstacleRects.push({
        left: dpr.left - overlayRect.left,
        right: dpr.right - overlayRect.left,
        top: dpr.top - overlayRect.top,
        bottom: dpr.bottom - overlayRect.top
      });
    }
  }

  const leftTopEdge = (() => {
    let top = padTop;
    if (showAllRect) {
      const belowPill = showAllRect.bottom + 10;
      const availSpan = Math.max(160, rightEdge - leftEdge);
      const estBoxW = Math.min(232, Math.max(120, Math.floor((availSpan - 28) * 0.48)));
      if (showAllRect.left - 10 < leftEdge + estBoxW) top = Math.max(top, belowPill);
    }
    return top;
  })();
  const rightTopEdge = (() => {
    let top = padTop;
    if (showAllRect) {
      const belowPill = showAllRect.bottom + 10;
      const availSpan = Math.max(160, rightEdge - leftEdge);
      const estBoxW = Math.min(232, Math.max(120, Math.floor((availSpan - 28) * 0.48)));
      if (showAllRect.right + 10 > rightEdge - estBoxW) top = Math.max(top, belowPill);
    }
    return top;
  })();
  const isNarrow = vpW <= 600;
  const baseLeftMaxY = getLiveDockSafeMaxY(overlayRect, leftTopEdge, vpH - padBot, { gapY: 10 });
  const baseRightMaxY = getLiveDockSafeMaxY(overlayRect, rightTopEdge, vpH - padBot, { gapY: 10 });
  const leftBottomEdge = getBottomSheetSafeMaxY(infoRect, leftTopEdge, baseLeftMaxY, vpW, vpH, { gapY: 10 });
  const rightBottomEdge = getBottomSheetSafeMaxY(infoRect, rightTopEdge, baseRightMaxY, vpW, vpH, { gapY: 10 });

  return {
    vpW,
    vpH,
    isNarrow,
    padTop,
    padBot,
    leftEdge,
    rightEdge,
    leftTopEdge,
    rightTopEdge,
    leftBottomEdge,
    rightBottomEdge,
    infoRect,
    showAllRect,
    obstacleRects
  };
}

export function syncCourseTraceOverlay(ctx) {
  const {
    activeCourseTraceKey,
    camera,
    viewport,
    sidebarEl,
    floatingInfoSheet,
    exploreCard,
    floatingShowAllPill,
    cachedVpW,
    cachedVpH,
    langMode,
    uiLang,
    meshMap,
    hiddenKeys,
    sliceAxis,
    slicePlane,
    onChipSelect,
    onScheduleSync
  } = ctx;

  if (!activeCourseTraceKey || !_courseOverlayItems.length || !camera) {
    hideCourseTraceOverlay();
    return;
  }
  ensureCourseOverlayObservers(sidebarEl, floatingInfoSheet, onScheduleSync);
  const el = ensureCourseOverlayEl(viewport);
  el.style.display = 'block';
  const playbackBar = ensureCoursePlaybackBar(el);
  if (playbackBar) {
    playbackBar.style.display = _courseWaves.length > 1 ? 'inline-flex' : 'none';
    const counter = playbackBar.querySelector('[data-role="counter"]');
    if (counter) counter.textContent = _courseStepIdx >= 0 ? `${_courseStepIdx + 1}/${_courseWaves.length}` : `${_courseWaves.length} waves`;
  }
  // Ensure fresh opens never carry stale dimmed opacity from a previous trace
  if (_courseStepIdx < 0) {
    for (let i = 0; i < _courseOverlayDomPool.length; i++) {
      const dom = _courseOverlayDomPool[i];
      if (dom?.chip) { dom.chip.style.opacity = ''; dom.chip.classList.remove('is-step-active'); }
      if (dom?.halo) { dom.halo.style.opacity = ''; dom.halo.classList.remove('is-step-active'); }
      if (dom?.line) { dom.line.style.opacity = ''; dom.line.classList.remove('is-step-active'); }
    }
  }
  const fastW = cachedVpW || window.innerWidth;
  const fastH = cachedVpH || window.innerHeight;
  const infoOpen = Boolean(floatingInfoSheet && !floatingInfoSheet.classList.contains('hidden'));
  const infoMode = infoOpen ? (floatingInfoSheet.dataset.sheetMode || (floatingInfoSheet.classList.contains('expanded') ? 'expanded' : 'compact')) : 'hidden';
  const infoW = infoOpen ? Math.round(floatingInfoSheet.offsetWidth || 0) : 0;
  const infoH = infoOpen ? Math.round(floatingInfoSheet.offsetHeight || 0) : 0;
  const uiVisSig = [
    document.body.classList.contains('sidebar-collapsed') ? 'sc' : 'so',
    infoOpen ? `io:${infoMode}:${infoW}x${infoH}` : 'ih',
    floatingShowAllPill && !floatingShowAllPill.classList.contains('hidden') ? 'po' : 'ph',
    sliceAxis && sliceAxis !== 'off' ? `${sliceAxis}:${slicePlane?.constant?.toFixed(2) || 0}` : 'noslice'
  ].join(',');
  // Dirty-flag guard: skip getBoundingClientRect() & AABB solver on idle frames while invalidating on UI/panel/slice changes
  const courseCamSig = getCameraMatrixSignature(camera, `${activeCourseTraceKey}|${_courseOverlayItems.length}|${fastW}x${fastH}|${langMode}|${uiLang}|${uiVisSig}`);
  if (el._lastLayoutSig === courseCamSig) return;
  el._lastLayoutSig = courseCamSig;

  const rect = el.getBoundingClientRect();
  const bounds = getCourseOverlaySafeBounds(rect, {
    viewport,
    sidebarEl,
    floatingInfoSheet,
    exploreCard,
    floatingShowAllPill
  });
  const {
    vpW,
    vpH,
    isNarrow,
    leftEdge: leftMarginX,
    rightEdge: rightMarginX,
    leftTopEdge,
    rightTopEdge,
    leftBottomEdge,
    rightBottomEdge,
    infoRect,
    showAllRect,
    obstacleRects
  } = bounds;
  const availSpan = Math.max(160, rightMarginX - leftMarginX);
  const boxMaxW = isNarrow
    ? Math.max(40, Math.floor(vpW * 0.5 - 22))
    : Math.min(248, Math.max(120, Math.floor((availSpan - 28) * 0.46)));
  const boxGap = 10;

  // Ensure DOM pool matches item count
  while (_courseOverlayDomPool.length < _courseOverlayItems.length) {
    const halo = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    halo.setAttribute('class', 'course-trace-line-halo');
    halo.setAttribute('fill', 'none');
    halo.setAttribute('stroke', 'rgba(15, 23, 42, 0.72)');
    halo.setAttribute('stroke-linecap', 'round');
    halo.setAttribute('stroke-linejoin', 'round');
    halo.setAttribute('stroke-width', '3.9');
    halo.setAttribute('stroke-opacity', '0.88');
    _courseOverlaySvgEl.appendChild(halo);

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    line.setAttribute('class', 'course-trace-line');
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-linejoin', 'round');
    line.setAttribute('stroke-width', '2.2');
    line.setAttribute('stroke-opacity', '0.96');
    _courseOverlaySvgEl.appendChild(line);

    const dot = document.createElement('span');
    dot.className = 'course-trace-dot';
    dot.style.cssText = 'position:absolute;width:9px;height:9px;border-radius:999px;border:1.5px solid rgba(224,242,254,0.85);transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 0 0 1px rgba(15,23,42,0.85),0 0 8px rgba(0,0,0,0.65);';
    el.appendChild(dot);

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'course-trace-chip';
    chip.setAttribute('dir', 'auto');
    const setCourseHover = (active) => {
      halo.classList.toggle('is-hovered', active);
      line.classList.toggle('is-hovered', active);
      dot.classList.toggle('is-hovered', active);
      chip.classList.toggle('is-hovered', active);
      el.classList.toggle('has-hovered-label', active);
      if (active) {
        halo.style.display = 'block';
        line.style.display = 'block';
        if (_courseOverlaySvgEl) {
          _courseOverlaySvgEl.appendChild(halo);
          _courseOverlaySvgEl.appendChild(line);
        }
      } else {
        halo.style.display = halo._defaultDisplay || 'block';
        line.style.display = line._defaultDisplay || 'block';
      }
    };
    chip.addEventListener('pointerenter', () => setCourseHover(true));
    chip.addEventListener('pointerleave', () => setCourseHover(false));
    chip.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const rawKey = chip.dataset.key;
      if (!rawKey) return;
      onChipSelect(rawKey);
    });
    el.appendChild(chip);

    _courseOverlayDomPool.push({ halo, line, dot, chip });
  }

  const overlapsRect = (xLeft, xRight, yCenter, boxH, ex, padX = 12, padY = 10) => {
    if (!ex) return false;
    const yTop = yCenter - boxH * 0.5;
    const yBot = yCenter + boxH * 0.5;
    return (
      xLeft < ex.right + padX &&
      xRight > ex.left - padX &&
      yTop < ex.bottom + padY &&
      yBot > ex.top - padY
    );
  };

  // Horizontal offset from anchor dot so labels float near the anatomy (tighter on mobile)
  const floatOffsetX = vpW >= 900 ? 92 : vpW >= 600 ? 72 : 48;
  const estChipW = Math.min(boxMaxW, 150);

  const getPreferredBoxRange = (isLeft, sx, w = estChipW) => {
    if (isLeft) {
      const rightX = Math.max(leftMarginX + w, Math.min(rightMarginX, sx - floatOffsetX));
      return { xL: rightX - w, xR: rightX };
    }
    const leftX = Math.max(leftMarginX, Math.min(rightMarginX - w, sx + floatOffsetX));
    return { xL: leftX, xR: leftX + w };
  };

  // Reuse module-level scratch arrays/set across frames
  _courseLeftArr.length = 0;
  _courseRightArr.length = 0;
  _courseVisibleIdx.clear();
  _courseProjected.length = 0;

  const stackHeight = (arr) => {
    let total = 0;
    for (let k = 0; k < arr.length; k++) {
      total += arr[k].boxH + (k > 0 ? boxGap : 0);
    }
    return total;
  };
  const leftAvailH = Math.max(0, leftBottomEdge - leftTopEdge);
  const rightAvailH = Math.max(0, rightBottomEdge - rightTopEdge);

  const isSideBlocked = (isLeft, sx, labelY, boxH, w = estChipW) => {
    const { xL, xR } = getPreferredBoxRange(isLeft, sx, w);
    for (let oi = 0; oi < obstacleRects.length; oi++) {
      if (overlapsRect(xL, xR, labelY, boxH, obstacleRects[oi], 10, 10)) return true;
    }
    return false;
  };

  const centerThresholdX = (leftMarginX + rightMarginX) * 0.5;
  const SIDE_HYSTERESIS_PX = 40;

  const chooseCourseLabelSide = (rec) => {
    const halfH = rec.boxH * 0.5;
    const leftY = Math.max(leftTopEdge + halfH, Math.min(leftBottomEdge - halfH, rec.sy));
    const rightY = Math.max(rightTopEdge + halfH, Math.min(rightBottomEdge - halfH, rec.sy));

    const leftFits = stackHeight(_courseLeftArr) + rec.boxH + (_courseLeftArr.length > 0 ? boxGap : 0) <= leftAvailH;
    const rightFits = stackHeight(_courseRightArr) + rec.boxH + (_courseRightArr.length > 0 ? boxGap : 0) <= rightAvailH;
    const leftBlocked = isSideBlocked(true, rec.sx, leftY, rec.boxH);
    const rightBlocked = isSideBlocked(false, rec.sx, rightY, rec.boxH);

    // 1. Honor previously locked side with ±40px hysteresis deadzone (prevents jitter/flipping)
    const prevSide = rec.it.chosenSide;
    if (prevSide === 'left' || prevSide === 'right') {
      const prevIsLeft = prevSide === 'left';
      const prevBlocked = prevIsLeft ? leftBlocked : rightBlocked;
      const prevFits = prevIsLeft ? leftFits : rightFits;
      const oppBlocked = prevIsLeft ? rightBlocked : leftBlocked;
      const oppFits = prevIsLeft ? rightFits : leftFits;
      const crossedDeadzone = prevIsLeft
        ? (rec.sx > centerThresholdX + SIDE_HYSTERESIS_PX)
        : (rec.sx < centerThresholdX - SIDE_HYSTERESIS_PX);

      const mustFlipForObstacle = (prevBlocked || !prevFits) && (!oppBlocked && oppFits);
      if (!mustFlipForObstacle && !crossedDeadzone) {
        return { side: prevSide, labelY: prevIsLeft ? leftY : rightY };
      }
      if (crossedDeadzone && !oppBlocked && oppFits) {
        return { side: prevIsLeft ? 'right' : 'left', labelY: prevIsLeft ? rightY : leftY };
      }
      if (mustFlipForObstacle) {
        return { side: prevIsLeft ? 'right' : 'left', labelY: prevIsLeft ? rightY : leftY };
      }
      return { side: prevSide, labelY: prevIsLeft ? leftY : rightY };
    }

    // 2. Initial side assignment: closest unobstructed side relative to anchor dot
    const leftRange = getPreferredBoxRange(true, rec.sx);
    const rightRange = getPreferredBoxRange(false, rec.sx);
    const leftDist = Math.abs(rec.sx - leftRange.xR);
    const rightDist = Math.abs(rightRange.xL - rec.sx);
    const preferLeft = (leftDist === rightDist) ? (_courseLeftArr.length <= _courseRightArr.length) : (leftDist < rightDist);

    if (preferLeft) {
      if (!leftBlocked && leftFits) return { side: 'left', labelY: leftY };
      if (!rightBlocked && rightFits) return { side: 'right', labelY: rightY };
      if (leftFits) return { side: 'left', labelY: leftY };
      return { side: 'right', labelY: rightY };
    } else {
      if (!rightBlocked && rightFits) return { side: 'right', labelY: rightY };
      if (!leftBlocked && leftFits) return { side: 'left', labelY: leftY };
      if (rightFits) return { side: 'right', labelY: rightY };
      return { side: 'left', labelY: leftY };
    }
  };

  // Project every item using scratch _courseTmpVec, gating against hidden/clipped backing meshes
  const clipActive = Boolean(sliceAxis && sliceAxis !== 'off' && slicePlane);
  for (let i = 0; i < _courseOverlayItems.length; i++) {
    const it = _courseOverlayItems[i];
    if (!it.isVirtual && it.key) {
      const m = meshMap.get(it.key);
      if ((hiddenKeys && hiddenKeys.has(it.key)) || (m && !m.visible)) {
        if (it._dotMesh) it._dotMesh.visible = false;
        continue;
      }
    }
    if (clipActive && slicePlane.distanceToPoint(it.worldPos) < 0) {
      if (it._dotMesh) it._dotMesh.visible = false;
      continue;
    }
    if (it._dotMesh) it._dotMesh.visible = true;
    _courseTmpVec.copy(it.worldPos).project(camera);
    if (_courseTmpVec.z < -1 || _courseTmpVec.z > 1) continue;
    const sx = (_courseTmpVec.x * 0.5 + 0.5) * vpW;
    const sy = (-_courseTmpVec.y * 0.5 + 0.5) * vpH;
    const lines = wrapCourseLabelTwoLines(it.label, 30);
    const boxH = lines.length > 1 ? 40 : 24;
    _courseProjected.push({ idx: i, it, sx, sy, lines, boxH, labelY: sy });
    _courseVisibleIdx.add(i);
  }
  _courseProjected.sort((a, b) => (a.sy - b.sy) || (a.sx - b.sx) || a.it.label.localeCompare(b.it.label));

  for (let i = 0; i < _courseProjected.length; i++) {
    const rec = _courseProjected[i];
    const choice = chooseCourseLabelSide(rec);
    rec.it.chosenSide = choice.side;
    rec.labelY = choice.labelY;
    if (choice.side === 'left') _courseLeftArr.push(rec);
    else _courseRightArr.push(rec);
  }

  // Final balance safety pass: if either column still overflows its safe vertical space, spill to the other side
  while (_courseLeftArr.length > 0 && stackHeight(_courseLeftArr) > leftAvailH && stackHeight(_courseRightArr) < rightAvailH) {
    _courseLeftArr.sort((a, b) => a.sy - b.sy);
    const spill = _courseLeftArr.pop();
    const halfH = spill.boxH * 0.5;
    spill.it.chosenSide = 'right';
    spill.labelY = Math.max(rightTopEdge + halfH, Math.min(rightBottomEdge - halfH, spill.sy));
    _courseRightArr.push(spill);
  }
  while (_courseRightArr.length > 0 && stackHeight(_courseRightArr) > rightAvailH && stackHeight(_courseLeftArr) < leftAvailH) {
    _courseRightArr.sort((a, b) => a.sy - b.sy);
    const spill = _courseRightArr.pop();
    const halfH = spill.boxH * 0.5;
    spill.it.chosenSide = 'left';
    spill.labelY = Math.max(leftTopEdge + halfH, Math.min(leftBottomEdge - halfH, spill.sy));
    _courseLeftArr.push(spill);
  }

  // Balance overloaded sides
  const MAX_SIDE_BEFORE_BALANCE = 5;
  const tryBalanceOverloaded = (heavyArr, lightArr, heavyIsLeft) => {
    const lightMinY = heavyIsLeft ? rightTopEdge : leftTopEdge;
    const lightMaxY = heavyIsLeft ? rightBottomEdge : leftBottomEdge;
    const lightAvail = heavyIsLeft ? rightAvailH : leftAvailH;
    const lightSideName = heavyIsLeft ? 'right' : 'left';
    while (heavyArr.length > MAX_SIDE_BEFORE_BALANCE && heavyArr.length - lightArr.length >= 2) {
      let bestIdx = -1;
      let bestDist = Infinity;
      let bestY = 0;
      for (let k = 0; k < heavyArr.length; k++) {
        const cand = heavyArr[k];
        const halfH = cand.boxH * 0.5;
        const candY = Math.max(lightMinY + halfH, Math.min(lightMaxY - halfH, cand.sy));
        const fits = stackHeight(lightArr) + cand.boxH + (lightArr.length > 0 ? boxGap : 0) <= lightAvail;
        if (!fits || isSideBlocked(!heavyIsLeft, cand.sx, candY, cand.boxH)) continue;
        const dist = Math.abs(cand.sx - centerThresholdX);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = k;
          bestY = candY;
        }
      }
      if (bestIdx === -1) break;
      const moved = heavyArr.splice(bestIdx, 1)[0];
      moved.it.chosenSide = lightSideName;
      moved.labelY = bestY;
      lightArr.push(moved);
    }
  };
  tryBalanceOverloaded(_courseLeftArr, _courseRightArr, true);
  tryBalanceOverloaded(_courseRightArr, _courseLeftArr, false);

  // Anchor-relative radial placement + cached-size AABB solver (minGap = 6px)
  const allCourse = _courseLeftArr.concat(_courseRightArr);
  if (allCourse.length > 0) {
    let sumX = 0;
    let sumY = 0;
    let minSx = Infinity;
    let maxSx = -Infinity;
    for (let i = 0; i < allCourse.length; i++) {
      const p = allCourse[i];
      sumX += p.sx;
      sumY += p.sy;
      if (p.sx < minSx) minSx = p.sx;
      if (p.sx > maxSx) maxSx = p.sx;
    }
    const midX = sumX / allCourse.length;
    const midY = sumY / allCourse.length;
    // Frame left/right columns closer to the projected vessel bounds with a comfortable margin
    const anatomyMargin = vpW >= 900 ? 54 : vpW >= 600 ? 40 : 26;
    const desiredLeftColInnerX = minSx - anatomyMargin;
    const desiredRightColInnerX = maxSx + anatomyMargin;

    // Safe-bounds maxWidth + ellipsis + ambient dot/line gating
    const highDensity = allCourse.length > 10;
    const indentPx = 8;

    // 1. Populate text/styles & read cached box sizes before computing framed column X
    let leftColMaxW = 0;
    let rightColMaxW = 0;
    for (let i = 0; i < allCourse.length; i++) {
      const rec = allCourse[i];
      const { idx, it, sx, sy, lines } = rec;
      const dom = _courseOverlayDomPool[idx];
      const isPrimary = Boolean(it.isSelected || it.isOrigin || (it.priority || 0) >= 2.5);
      const txt = lines.join('\n');
      dom.dot.style.display = 'none';
      if (it._dotMesh) {
        const dCam = camera.position.distanceTo(it.worldPos);
        const rDot = computeCourseDotRadius(dCam, it.isSelected) * ((highDensity && !isPrimary) ? 0.85 : 1.0);
        it._dotMesh.scale.setScalar(rDot);
        if (it._dotMesh.material) {
          it._dotMesh.material.opacity = (highDensity && !isPrimary) ? 0.78 : 0.98;
        }
      }

      rec.isLeft = rec.it.chosenSide === 'left';
      rec.isPrimary = isPrimary;
      rec._lodHidden = false;
      const safeMinX = Math.max(12, leftMarginX);
      const safeMaxX = Math.min(vpW - 12, rightMarginX);
      const sideBudget = computeCourseSideBudget(safeMinX, safeMaxX, rec.isLeft, {
        vpW,
        isNarrow,
        centerHalfGap: 8
      });
      const availColW = isNarrow
        ? Math.min(boxMaxW, sideBudget.maxW)
        : Math.max(40, Math.min(boxMaxW, safeMaxX - safeMinX));

      dom.chip.style.display = 'block';
      dom.chip.style.boxSizing = 'border-box';
      dom.chip.style.overflow = 'hidden';
      dom.chip.style.textOverflow = 'ellipsis';
      dom.chip.style.whiteSpace = isNarrow ? 'normal' : '';
      dom.chip.style.maxWidth = `${availColW}px`;
      dom.chip.style.setProperty('--chip-accent', it.color);
      dom.chip.dataset.key = it.key || '';
      dom.chip.dataset.anchorKind = it.anchorKind || (it.isVirtual ? 'fallback-highest-y' : 'snapped');
      dom.dot.dataset.anchorKind = dom.chip.dataset.anchorKind;
      dom.chip.disabled = Boolean(it.isVirtual || !it.key || (!it.mesh && !meshMap.has(it.key)));
      dom.chip.classList.toggle('is-virtual', Boolean(it.isVirtual));
      dom.chip.classList.toggle('is-selected', Boolean(it.isSelected));
      const nextTxt = normalizeCourseTraceLabel(isNarrow ? txt.replace(/\s*\n\s*/g, ' ') : txt);
      const cacheKey = `${availColW}|${isNarrow ? 'n' : 'w'}`;
      if (dom.chip.textContent !== nextTxt || dom.chip._cachedMaxW !== cacheKey) {
        dom.chip.textContent = nextTxt;
        dom.chip._cachedW = 0;
        dom.chip._cachedH = 0;
        dom.chip._cachedMaxW = cacheKey;
      }
      dom.chip.title = it.label;

      if (!dom.chip._cachedW || !dom.chip._cachedH) {
        dom.chip._cachedW = Math.max(40, Math.min(availColW, dom.chip.offsetWidth || 130));
        dom.chip._cachedH = Math.max(20, dom.chip.offsetHeight || rec.boxH || 24);
      }
      rec.chipW = Math.min(availColW, dom.chip._cachedW);
      rec.chipH = Math.max(dom.chip._cachedH, dom.chip.offsetHeight || 0, it.isSelected ? 28 : 24);
      rec.chipCenterY = sy + (sy - midY) * 0.04;
      if (rec.isLeft) {
        if (rec.chipW > leftColMaxW) leftColMaxW = rec.chipW;
      } else {
        if (rec.chipW > rightColMaxW) rightColMaxW = rec.chipW;
      }
    }

    // 2. Compute framed left/right column inner edges clamped inside [12, vpW - 12]
    const safeMinX = Math.max(12, leftMarginX);
    const safeMaxX = Math.min(vpW - 12, rightMarginX);
    const leftSideBudget = computeCourseSideBudget(safeMinX, safeMaxX, true, { vpW, isNarrow, centerHalfGap: 8 });
    const rightSideBudget = computeCourseSideBudget(safeMinX, safeMaxX, false, { vpW, isNarrow, centerHalfGap: 8 });
    const leftColInnerX = Math.max(
      safeMinX + Math.min(leftColMaxW, boxMaxW),
      Math.min(isNarrow ? leftSideBudget.maxX : safeMaxX, desiredLeftColInnerX)
    );
    const rightColInnerX = Math.min(
      safeMaxX - Math.min(rightColMaxW, boxMaxW),
      Math.max(isNarrow ? rightSideBudget.minX : safeMinX, desiredRightColInnerX)
    );

    // 3. Position each chip against its framed column edge (+ subtle indent for leaf branches)
    //    using Y-band collision against #floating-info-sheet (never banning rows above the sheet).
    const INFO_GAP = 12;
    for (let i = 0; i < allCourse.length; i++) {
      const rec = allCourse[i];
      const { idx, it } = rec;
      const dom = _courseOverlayDomPool[idx];
      const indent = (!rec.isPrimary && (it.childCount || 0) === 0) ? indentPx : 0;
      if (rec.isLeft) {
        const sideMaxX = isNarrow ? leftSideBudget.maxX : safeMaxX;
        const sideMaxW = isNarrow ? Math.min(boxMaxW, leftSideBudget.maxW) : Math.max(40, Math.floor(safeMaxX - safeMinX));
        const innerEdge = Math.max(safeMinX + rec.chipW, Math.min(sideMaxX, leftColInnerX - indent));
        let left = Math.max(safeMinX, innerEdge - rec.chipW);
        const rowTop = rec.chipCenterY - rec.chipH * 0.5;
        const rowBottom = rec.chipCenterY + rec.chipH * 0.5;
        if (!isNarrow && infoRect && rowBottom > infoRect.top - INFO_GAP && rowTop < infoRect.bottom + INFO_GAP && left < infoRect.right + INFO_GAP) {
          const shifted = Math.ceil(infoRect.right + INFO_GAP);
          if (shifted + Math.min(rec.chipW, 90) <= rightColInnerX - 12 && shifted + rec.chipW <= safeMaxX) {
            left = shifted;
          } else {
            rec.isLeft = false;
          }
        }
        if (rec.isLeft) {
          rec.chipLeft = Math.min(left, Math.max(safeMinX, sideMaxX - rec.chipW));
          dom.chip.style.maxWidth = `${Math.max(40, Math.min(sideMaxW, Math.floor(sideMaxX - rec.chipLeft)))}px`;
          dom.chip.style.textAlign = 'right';
          rec.chipH = Math.max(rec.chipH, dom.chip.offsetHeight || 0);
        }
      }
      if (!rec.isLeft) {
        const sideMinX = isNarrow ? rightSideBudget.minX : safeMinX;
        const sideMaxW = isNarrow ? Math.min(boxMaxW, rightSideBudget.maxW) : boxMaxW;
        const innerEdge = Math.min(safeMaxX - Math.min(rec.chipW, 120), Math.max(sideMinX, rightColInnerX + indent));
        const rightAvailW = Math.max(40, Math.floor(safeMaxX - innerEdge));
        const targetW = Math.min(sideMaxW, rightAvailW);
        rec.chipLeft = Math.max(sideMinX, Math.min(innerEdge, Math.max(sideMinX, safeMaxX - Math.min(rec.chipW, targetW))));
        dom.chip.style.maxWidth = `${Math.max(40, Math.min(sideMaxW, Math.floor(safeMaxX - rec.chipLeft)))}px`;
        dom.chip.style.textAlign = 'left';
        rec.chipH = Math.max(rec.chipH, dom.chip.offsetHeight || 0);
      }
    }

    // Strict deterministic vertical relaxation per side with minGap = 10px and right-edge clamping
    // (plus LOD hide for excess low-priority pills when a column cannot fit inside safe viewport height)
    const COURSE_MIN_GAP = 10;
    const leftRelax = [];
    const rightRelax = [];
    for (let i = 0; i < allCourse.length; i++) {
      const rec = allCourse[i];
      const sb = rec.isLeft ? leftSideBudget : rightSideBudget;
      const colMinX = isNarrow ? sb.minX : leftMarginX;
      const colMaxX = isNarrow ? sb.maxX : rightMarginX;
      if (rec.chipLeft < colMinX) rec.chipLeft = colMinX;
      if (rec.chipLeft + rec.chipW > colMaxX) rec.chipLeft = Math.max(colMinX, colMaxX - rec.chipW);
      if (rec.isLeft) leftRelax.push(rec);
      else rightRelax.push(rec);
    }

    const relaxColumn = (col, topSafe, botSafe) => {
      if (!col.length) return;
      const maxBudgetH = Math.max(24, botSafe - topSafe);
      let totalH = 0;
      for (let i = 0; i < col.length; i++) totalH += col[i].chipH + (i > 0 ? COURSE_MIN_GAP : 0);
      if (totalH > maxBudgetH) {
        const byPrio = col.slice().sort((a, b) =>
          ((b.it.isSelected ? 10 : 0) + (b.it.isOrigin ? 8 : 0) + (b.it.priority || 0)) -
          ((a.it.isSelected ? 10 : 0) + (a.it.isOrigin ? 8 : 0) + (a.it.priority || 0))
        );
        const kept = [];
        let used = 0;
        for (let i = 0; i < byPrio.length; i++) {
          const item = byPrio[i];
          const addH = item.chipH + (kept.length > 0 ? COURSE_MIN_GAP : 0);
          if (kept.length === 0 || used + addH <= maxBudgetH) {
            kept.push(item);
            used += addH;
          } else {
            item._lodHidden = true;
            _courseVisibleIdx.delete(item.idx);
          }
        }
        col.length = 0;
        for (let i = 0; i < kept.length; i++) col.push(kept[i]);
      }

      col.sort((a, b) => (a.chipCenterY - b.chipCenterY) || (a.sy - b.sy));
      relaxVerticalColumn(col, topSafe, botSafe, {
        rowGap: COURSE_MIN_GAP,
        mode: 'center',
        getGap: (prev, curr) => ((curr.it.isSelected || prev.it.isSelected) ? Math.max(COURSE_MIN_GAP, 12) : COURSE_MIN_GAP)
      });
    };

    const botLimit = Math.max(leftTopEdge + 40, vpH - 84);
    const liveInfoRect = getInfoCardExclusionRect(rect, floatingInfoSheet, exploreCard);
    const liveLeftDockMaxY = getLiveDockSafeMaxY(rect, leftTopEdge, Math.min(leftBottomEdge, botLimit), { gapY: 10 });
    const liveRightDockMaxY = getLiveDockSafeMaxY(rect, rightTopEdge, Math.min(rightBottomEdge, botLimit), { gapY: 10 });
    const leftMaxY = getBottomSheetSafeMaxY(liveInfoRect, leftTopEdge, liveLeftDockMaxY, vpW, vpH, { gapY: 10 });
    const rightMaxY = getBottomSheetSafeMaxY(liveInfoRect, rightTopEdge, liveRightDockMaxY, vpW, vpH, { gapY: 10 });
    relaxColumn(leftRelax, leftTopEdge, leftMaxY);
    relaxColumn(rightRelax, rightTopEdge, rightMaxY);

    const safeEdges = computeSafeViewportEdges(vpW, vpH);
    for (let i = 0; i < allCourse.length; i++) {
      const rec = allCourse[i];
      if (rec._lodHidden) continue;
      const { idx, it, sx, sy, chipLeft, chipW, chipH, chipCenterY } = rec;
      const dom = _courseOverlayDomPool[idx];
      const sb = rec.isLeft ? leftSideBudget : rightSideBudget;
      const baseClampLeft = isNarrow ? sb.minX : Math.max(safeEdges.leftEdge, leftMarginX);
      const clampRight = isNarrow ? sb.maxX : Math.min(safeEdges.rightEdge, rightMarginX);
      // Y-band #floating-info-sheet avoidance: only shift rows vertically overlapping the open sheet
      const clampLeft = (!isNarrow && rec.isLeft)
        ? getRowSafeLeftEdge(baseClampLeft, clampRight, chipCenterY - chipH * 0.5, chipCenterY + chipH * 0.5, liveInfoRect, { gapX: DEFAULT_INFO_GAP_X })
        : baseClampLeft;
      dom.chip.style.left = '0';
      dom.chip.style.right = 'auto';
      dom.chip.style.top = '0';
      let finalLeft = Math.max(clampLeft, chipLeft);
      const maxPillW = isNarrow
        ? Math.min(boxMaxW, sb.maxW, Math.floor(clampRight - finalLeft))
        : Math.floor(clampRight - finalLeft);
      dom.chip.style.maxWidth = `${Math.max(40, maxPillW)}px`;
      applyPillTransform(dom.chip, finalLeft, chipCenterY, 'translateY(-50%)');
      // Post-transform clamp against column/viewport bounds so no chip can ever clip or cross center
      let chipRect = dom.chip.getBoundingClientRect();
      let localRight = chipRect.right - rect.left;
      let localLeft = chipRect.left - rect.left;
      if (localRight > clampRight) {
        finalLeft = Math.max(clampLeft, finalLeft - (localRight - clampRight));
        dom.chip.style.maxWidth = `${Math.max(40, Math.floor(clampRight - finalLeft))}px`;
        applyPillTransform(dom.chip, finalLeft, chipCenterY, 'translateY(-50%)');
        chipRect = dom.chip.getBoundingClientRect();
        localRight = chipRect.right - rect.left;
        localLeft = chipRect.left - rect.left;
      }
      if (localLeft < clampLeft) {
        finalLeft = clampLeft;
        dom.chip.style.maxWidth = `${Math.max(40, Math.floor(clampRight - finalLeft))}px`;
        applyPillTransform(dom.chip, finalLeft, chipCenterY, 'translateY(-50%)');
        chipRect = dom.chip.getBoundingClientRect();
      }
      const actualW = Math.min(chipW, Math.ceil(chipRect.width || chipW));
      const innerX = rec.isLeft ? (finalLeft + actualW) : finalLeft;
      const stubX = rec.isLeft ? Math.min(sx, innerX + 10) : Math.max(sx, innerX - 10);
      const readableColor = ensureReadableCourseColor(it.color);
      const pts = `${innerX.toFixed(1)},${chipCenterY.toFixed(1)} ${stubX.toFixed(1)},${chipCenterY.toFixed(1)} ${sx.toFixed(1)},${sy.toFixed(1)}`;
      if (dom.halo) {
        dom.halo.setAttribute('points', pts);
      }
      dom.line.setAttribute('stroke', readableColor);
      dom.line.setAttribute('points', pts);
      // Always draw leader lines for every visible pill; soften secondary lines on high-density traces instead of hiding them
      const isStrongLine = !highDensity || rec.isPrimary || dom.chip.classList.contains('is-hovered');
      const showLine = true;
      const defDisp = 'block';
      const lineAlpha = isStrongLine ? '' : '0.48';
      if (dom.halo) {
        dom.halo._defaultDisplay = defDisp;
        dom.halo.style.display = showLine ? 'block' : 'none';
        if (_courseStepIdx < 0) dom.halo.style.opacity = lineAlpha;
      }
      dom.line._defaultDisplay = defDisp;
      dom.line.style.display = showLine ? 'block' : 'none';
      if (_courseStepIdx < 0) dom.line.style.opacity = lineAlpha;
    }
  }

  for (let i = 0; i < _courseOverlayDomPool.length; i++) {
    if (!_courseVisibleIdx.has(i)) {
      if (_courseOverlayDomPool[i].halo) _courseOverlayDomPool[i].halo.style.display = 'none';
      _courseOverlayDomPool[i].line.style.display = 'none';
      _courseOverlayDomPool[i].dot.style.display = 'none';
      _courseOverlayDomPool[i].chip.style.display = 'none';
    }
  }
}
