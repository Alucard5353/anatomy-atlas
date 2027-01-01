/**
 * src/course_trace.js — Pure anatomical lineage, innervation token canonicalization,
 * course-chain formatting, and Trace Course 3D/2D overlay builder & layout sync.
 * Zero circular imports; loaded natively as ESM.
 */
import * as THREE from 'three';
import { COURSE_TRACE_LABEL_OVERRIDES } from './i18n.js';
import { computeCourseDotRadius, applyPillTransform } from './labels.js';
import { getCameraMatrixSignature } from './ui.js';
import {
  VESSEL_PARENT_MAP,
  VESSEL_CHILDREN_BY_ID,
  NERVE_PARENT_MAP,
  NERVE_CHILDREN_BY_ID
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

export function rebuildCourseAnchorDots(items, scene) {
  clearCourseAnchorDots();
  if (!items || !items.length || !scene) return;
  if (!_courseAnchorDotGeo) {
    _courseAnchorDotGeo = new THREE.SphereGeometry(1, 14, 14);
  }
  const group = new THREE.Group();
  group.name = '__course_anchor_dots__';
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it || !it.worldPos) continue;
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(it.color || '#ef4444'),
      depthTest: true,
      depthWrite: false,
      transparent: true,
      opacity: 0.95
    });
    const sphere = new THREE.Mesh(_courseAnchorDotGeo, mat);
    sphere.position.copy(it.worldPos);
    sphere.userData.__isCourseAnchorDot = true;
    sphere.userData.__isSelectedDot = Boolean(it.isSelected);
    sphere.userData.__anchorKind = it.anchorKind || (it.isVirtual ? 'fallback-highest-y' : 'snapped');
    group.add(sphere);
    it._dotMesh = sphere;
  }
  scene.add(group);
  _courseAnchorDotsGroup = group;
}

export function hideCourseTraceOverlay() {
  _courseOverlayItems = [];
  clearCourseAnchorDots();
  for (let i = 0; i < _courseOverlayDomPool.length; i++) {
    const dom = _courseOverlayDomPool[i];
    if (dom.line) dom.line.style.display = 'none';
    if (dom.dot) dom.dot.style.display = 'none';
    if (dom.chip) dom.chip.style.display = 'none';
  }
  if (_courseOverlayEl) _courseOverlayEl.style.display = 'none';
}

function normalizeCourseTraceLabel(text) {
  let s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  // Collapse nested/repeated trailing parentheticals like "foo (bar*) (foo (bar*))"
  const stripStars = (v) => String(v || '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  for (let pass = 0; pass < 2; pass++) {
    s = s.replace(/\s*\(([^()]*)\)\s*\(([^()]*\([^()]*\)[^()]*)\)\s*$/g, (full, p1, p2) => {
      return stripStars(p2).includes(stripStars(p1)) ? ` (${p1.trim()})` : full;
    });
  }
  const seenParens = new Set();
  const baseNoParen = stripStars(s.replace(/\s*\([^)]*\)/g, ''));
  s = s.replace(/\s*\(([^)]*)\)/g, (full, inner) => {
    const normInner = stripStars(inner);
    if (!normInner || normInner === baseNoParen || baseNoParen.includes(normInner) || seenParens.has(normInner)) return '';
    if (normInner.length > 24 && baseNoParen.length >= 6) return '';
    seenParens.add(normInner);
    return ` (${inner.replace(/\*+/g, '').trim()})`;
  }).replace(/\s+/g, ' ').trim();
  if (s.length > 42) {
    s = `${s.slice(0, 41).trimEnd()}…`;
  }
  return s;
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

  _courseOverlayItems = items;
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
  const candidates = [];
  if (floatingInfoSheet && !floatingInfoSheet.classList.contains('hidden')) {
    candidates.push(floatingInfoSheet);
  }
  if (exploreCard && !exploreCard.classList.contains('hidden')) {
    candidates.push(exploreCard);
  }
  for (let i = 0; i < candidates.length; i++) {
    const r = candidates[i].getBoundingClientRect();
    if (r.width > 20 && r.height > 20) {
      return {
        left: r.left - overlayRect.left,
        right: r.right - overlayRect.left,
        top: r.top - overlayRect.top,
        bottom: r.bottom - overlayRect.top
      };
    }
  }
  return null;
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
  const leftBottomEdge = vpH - padBot;
  const rightBottomEdge = vpH - padBot;

  return {
    vpW,
    vpH,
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
  const fastW = cachedVpW || window.innerWidth;
  const fastH = cachedVpH || window.innerHeight;
  const infoOpen = Boolean(floatingInfoSheet && !floatingInfoSheet.classList.contains('hidden'));
  const infoExp = Boolean(infoOpen && floatingInfoSheet.classList.contains('expanded'));
  const infoW = infoOpen ? Math.round(floatingInfoSheet.offsetWidth || 0) : 0;
  const uiVisSig = [
    document.body.classList.contains('sidebar-collapsed') ? 'sc' : 'so',
    infoOpen ? (infoExp ? `ioe${infoW}` : `ioc${infoW}`) : 'ih',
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
  const boxMaxW = Math.min(200, Math.max(110, Math.floor((availSpan - 32) * 0.44)));
  const boxGap = 8;

  // Ensure DOM pool matches item count
  while (_courseOverlayDomPool.length < _courseOverlayItems.length) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    line.setAttribute('class', 'course-trace-line');
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-linejoin', 'round');
    line.setAttribute('stroke-width', '1.95');
    line.setAttribute('stroke-opacity', '0.92');
    line.style.filter = 'drop-shadow(0 0 1.2px rgba(0, 0, 0, 0.45))';
    _courseOverlaySvgEl.appendChild(line);

    const dot = document.createElement('span');
    dot.className = 'course-trace-dot';
    dot.style.cssText = 'position:absolute;width:9px;height:9px;border-radius:999px;border:1.5px solid #0f172a;transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 0 8px rgba(0,0,0,0.65);';
    el.appendChild(dot);

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'course-trace-chip';
    chip.setAttribute('dir', 'auto');
    const setCourseHover = (active) => {
      line.classList.toggle('is-hovered', active);
      dot.classList.toggle('is-hovered', active);
      chip.classList.toggle('is-hovered', active);
      el.classList.toggle('has-hovered-label', active);
      if (active) {
        line.style.display = 'block';
        if (_courseOverlaySvgEl) _courseOverlaySvgEl.appendChild(line);
      } else {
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

    _courseOverlayDomPool.push({ line, dot, chip });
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
        const rDot = computeCourseDotRadius(dCam, it.isSelected) * ((highDensity && !isPrimary) ? 0.8 : 1.0);
        it._dotMesh.scale.setScalar(rDot);
        if (it._dotMesh.material) {
          it._dotMesh.material.opacity = (highDensity && !isPrimary) ? 0.35 : 0.95;
        }
      }

      rec.isLeft = rec.it.chosenSide === 'left';
      rec.isPrimary = isPrimary;
      rec._lodHidden = false;
      const safeMinX = Math.max(12, leftMarginX);
      const safeMaxX = Math.min(vpW - 12, rightMarginX);
      const availColW = Math.max(40, Math.min(boxMaxW, safeMaxX - safeMinX));

      dom.chip.style.display = 'block';
      dom.chip.style.boxSizing = 'border-box';
      dom.chip.style.overflow = 'hidden';
      dom.chip.style.textOverflow = 'ellipsis';
      dom.chip.style.maxWidth = `${availColW}px`;
      dom.chip.style.setProperty('--chip-accent', it.color);
      dom.chip.dataset.key = it.key || '';
      dom.chip.dataset.anchorKind = it.anchorKind || (it.isVirtual ? 'fallback-highest-y' : 'snapped');
      dom.dot.dataset.anchorKind = dom.chip.dataset.anchorKind;
      dom.chip.disabled = Boolean(it.isVirtual || !it.key || !meshMap.has(it.key));
      dom.chip.classList.toggle('is-virtual', Boolean(it.isVirtual));
      dom.chip.classList.toggle('is-selected', Boolean(it.isSelected));
      const nextTxt = normalizeCourseTraceLabel(txt);
      if (dom.chip.textContent !== nextTxt || dom.chip._cachedMaxW !== availColW) {
        dom.chip.textContent = nextTxt;
        dom.chip._cachedW = 0;
        dom.chip._cachedH = 0;
        dom.chip._cachedMaxW = availColW;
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
    const leftColInnerX = Math.max(
      safeMinX + Math.min(leftColMaxW, boxMaxW),
      Math.min(safeMaxX, desiredLeftColInnerX)
    );
    const rightColInnerX = Math.min(
      safeMaxX - Math.min(rightColMaxW, boxMaxW),
      Math.max(safeMinX, desiredRightColInnerX)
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
        const innerEdge = Math.max(safeMinX + rec.chipW, leftColInnerX - indent);
        let left = Math.max(safeMinX, innerEdge - rec.chipW);
        const rowTop = rec.chipCenterY - rec.chipH * 0.5;
        const rowBottom = rec.chipCenterY + rec.chipH * 0.5;
        if (infoRect && rowBottom > infoRect.top - INFO_GAP && rowTop < infoRect.bottom + INFO_GAP && left < infoRect.right + INFO_GAP) {
          const shifted = Math.ceil(infoRect.right + INFO_GAP);
          if (shifted + Math.min(rec.chipW, 90) <= rightColInnerX - 12 && shifted + rec.chipW <= safeMaxX) {
            left = shifted;
          } else {
            rec.isLeft = false;
          }
        }
        if (rec.isLeft) {
          rec.chipLeft = Math.min(left, Math.max(safeMinX, safeMaxX - rec.chipW));
          dom.chip.style.maxWidth = `${Math.max(40, Math.floor(safeMaxX - rec.chipLeft))}px`;
          dom.chip.style.textAlign = 'right';
        }
      }
      if (!rec.isLeft) {
        const innerEdge = Math.min(safeMaxX - Math.min(rec.chipW, 100), Math.max(safeMinX, rightColInnerX + indent));
        rec.chipLeft = Math.max(safeMinX, Math.min(innerEdge, Math.max(safeMinX, safeMaxX - Math.min(rec.chipW, 100))));
        dom.chip.style.maxWidth = `${Math.max(40, Math.floor(safeMaxX - rec.chipLeft))}px`;
        dom.chip.style.textAlign = 'left';
      }
    }

    // Strict deterministic vertical relaxation per side with minGap = 6px and right-edge clamping
    // (plus LOD hide for excess low-priority pills when a column cannot fit inside safe viewport height)
    const COURSE_MIN_GAP = 6;
    const leftRelax = [];
    const rightRelax = [];
    for (let i = 0; i < allCourse.length; i++) {
      const rec = allCourse[i];
      if (rec.chipLeft < leftMarginX) rec.chipLeft = leftMarginX;
      if (rec.chipLeft + rec.chipW > rightMarginX) rec.chipLeft = Math.max(leftMarginX, rightMarginX - rec.chipW);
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
      for (let i = 0; i < col.length; i++) {
        const r = col[i];
        const halfH = r.chipH * 0.5;
        const minC = topSafe + halfH;
        if (r.chipCenterY < minC) r.chipCenterY = minC;
        if (i > 0) {
          const prev = col[i - 1];
          const reqC = prev.chipCenterY + prev.chipH * 0.5 + COURSE_MIN_GAP + halfH;
          if (r.chipCenterY < reqC) r.chipCenterY = reqC;
        }
      }
      for (let i = col.length - 1; i >= 0; i--) {
        const r = col[i];
        const halfH = r.chipH * 0.5;
        const maxC = botSafe - halfH;
        if (r.chipCenterY > maxC) r.chipCenterY = maxC;
        if (i < col.length - 1) {
          const next = col[i + 1];
          const limC = next.chipCenterY - next.chipH * 0.5 - COURSE_MIN_GAP - halfH;
          if (r.chipCenterY > limC) r.chipCenterY = limC;
        }
      }
      // Guarantee strict vertical clearance after clamping (extra breathing room around active/selected chip)
      for (let i = 0; i < col.length; i++) {
        const r = col[i];
        const halfH = r.chipH * 0.5;
        if (r.chipCenterY < topSafe + halfH) r.chipCenterY = topSafe + halfH;
        if (i > 0) {
          const prev = col[i - 1];
          const gap = (r.it.isSelected || prev.it.isSelected) ? Math.max(COURSE_MIN_GAP, 8) : COURSE_MIN_GAP;
          const minAllowed = prev.chipCenterY + prev.chipH * 0.5 + gap + halfH;
          if (r.chipCenterY < minAllowed) r.chipCenterY = minAllowed;
        }
      }
    };

    const botLimit = Math.max(leftTopEdge + 40, vpH - 84);
    relaxColumn(leftRelax, leftTopEdge, Math.min(leftBottomEdge, botLimit));
    relaxColumn(rightRelax, rightTopEdge, Math.min(rightBottomEdge, botLimit));

    for (let i = 0; i < allCourse.length; i++) {
      const rec = allCourse[i];
      if (rec._lodHidden) continue;
      const { idx, it, sx, sy, chipLeft, chipW, chipCenterY } = rec;
      const dom = _courseOverlayDomPool[idx];
      const clampLeft = Math.max(12, leftMarginX);
      const clampRight = Math.min(vpW - 12, rightMarginX);
      dom.chip.style.left = '0';
      dom.chip.style.right = 'auto';
      dom.chip.style.top = '0';
      let finalLeft = Math.max(clampLeft, chipLeft);
      dom.chip.style.maxWidth = `${Math.max(40, Math.floor(clampRight - finalLeft))}px`;
      applyPillTransform(dom.chip, finalLeft, chipCenterY, 'translateY(-50%)');
      // Post-transform clamp against [12, vpW - 12] so no chip can ever clip past either edge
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
      dom.line.setAttribute('stroke', it.color);
      dom.line.setAttribute('points', `${innerX.toFixed(1)},${chipCenterY.toFixed(1)} ${stubX.toFixed(1)},${chipCenterY.toFixed(1)} ${sx.toFixed(1)},${sy.toFixed(1)}`);
      // On high-density traces (>10), draw leader lines only for primary/selected/origin or hovered chips
      const showLine = !highDensity || rec.isPrimary || dom.chip.classList.contains('is-hovered');
      dom.line._defaultDisplay = (!highDensity || rec.isPrimary) ? 'block' : 'none';
      dom.line.style.display = showLine ? 'block' : 'none';
    }
  }

  for (let i = 0; i < _courseOverlayDomPool.length; i++) {
    if (!_courseVisibleIdx.has(i)) {
      _courseOverlayDomPool[i].line.style.display = 'none';
      _courseOverlayDomPool[i].dot.style.display = 'none';
      _courseOverlayDomPool[i].chip.style.display = 'none';
    }
  }
}
