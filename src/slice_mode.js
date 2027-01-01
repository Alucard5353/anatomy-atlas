/**
 * src/slice_mode.js — Pure slice-bounds caching, plane-projection anchor sampling,
 * and slice label filtering/deduplication helpers extracted from app.js.
 * Camera, clip-plane lifecycle, and external DOM hooks remain in app.js.
 */
import * as THREE from 'three';
import { dedupeItemsByNormalizedLabel } from './overlay_bounds.js';

export const SLICE_MAX_PLANE_DIST = 0.015; // 15 mm max distance from active slice plane

const _sliceTmpBox = new THREE.Box3();
const _sliceTmpCenter = new THREE.Vector3();
const _sliceScanVec = new THREE.Vector3();

/**
 * Picks the actual mesh vertex closest to the active slice plane
 * (respecting .l/.r side when applicable) rather than a hollow bbox center.
 */
export function sampleClosestVertexToPlane(mesh, axis, planeVal, key, scratchVec = _sliceScanVec) {
  const pos = mesh?.geometry?.attributes?.position;
  if (!pos || pos.count === 0) return null;
  const v = scratchVec;
  const wantLeft = /\.l$/i.test(key || '');
  const wantRight = /\.r$/i.test(key || '');
  let bestDist = Infinity;
  let bx = 0, by = 0, bz = 0;
  let found = false;
  const step = pos.count > 2500 ? Math.ceil(pos.count / 2500) : 1;
  for (let i = 0; i < pos.count; i += step) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (axis !== 'x') {
      if (wantLeft && v.x < -0.002) continue;
      if (wantRight && v.x > 0.002) continue;
    }
    const coord = axis === 'x' ? v.x : axis === 'y' ? v.y : v.z;
    const d = Math.abs(coord - planeVal);
    if (d < bestDist) {
      bestDist = d;
      bx = v.x; by = v.y; bz = v.z;
      found = true;
    }
  }
  if (!found || bestDist > SLICE_MAX_PLANE_DIST) return null;
  return { x: bx, y: by, z: bz, dist: bestDist };
}

/**
 * Builds the cached AABB + center table for every currently visible mesh.
 */
export function buildSliceMeshBoundsCache(ctx) {
  const {
    skullRoot,
    meshMap,
    hiddenKeys,
    partsData,
    getSystemIdForEntry,
    formatSliceLabelName,
    getSliceCategoryColor,
    slicePriority,
    tmpBox = _sliceTmpBox,
    tmpCenter = _sliceTmpCenter
  } = ctx;
  const out = [];
  if (!skullRoot || !meshMap) return out;
  skullRoot.updateMatrixWorld(true);
  meshMap.forEach((mesh, key) => {
    if (!mesh || !mesh.visible || (hiddenKeys && hiddenKeys.has(key))) return;
    tmpBox.setFromObject(mesh);
    if (tmpBox.isEmpty()) return;
    tmpBox.getCenter(tmpCenter);
    const entry = partsData[key];
    const sys = mesh.userData?.system || getSystemIdForEntry(entry) || 'other';
    const label = formatSliceLabelName(key);
    out.push({
      key,
      mesh,
      name: label,
      sys,
      color: getSliceCategoryColor(sys, key, mesh),
      prio: (slicePriority && slicePriority[sys]) || 20,
      minX: tmpBox.min.x, maxX: tmpBox.max.x,
      minY: tmpBox.min.y, maxY: tmpBox.max.y,
      minZ: tmpBox.min.z, maxZ: tmpBox.max.z,
      cx: tmpCenter.x, cy: tmpCenter.y, cz: tmpCenter.z
    });
  });
  return out;
}

/**
 * Simplified slice mode: keep up to maxSimple major / high-yield structures per side.
 */
export function filterSimplifiedSliceCol(col, maxSimple = 8) {
  const skipRx = /\b(lymph node|node|twig|branch of|tributary|septum|trabecul|gingiv|frenulum|ligament of|sheath|bursa|tendon of|sulcus|gyrus|fissure|papill)\b/i;
  const major = col.filter((it) => !skipRx.test(it.enName || it.name) && it.sys !== 'lymphatic' && it.sys !== 'teeth');
  const pool = major.length >= 4 ? major : col;
  const ranked = pool.slice().sort((a, b) => {
    const scoreA = a.prio + Math.min(45, Math.log10(a.vol * 1e6 + 1) * 12);
    const scoreB = b.prio + Math.min(45, Math.log10(b.vol * 1e6 + 1) * 12);
    return scoreB - scoreA;
  });
  return ranked.slice(0, maxSimple);
}

/**
 * Deduplicates identical normalized slice labels, keeping the larger-volume mesh on each side.
 */
export function dedupeSliceCol(col) {
  return dedupeItemsByNormalizedLabel(
    col,
    (it) => it?.name || it?.key || '',
    (prev, next) => (next.vol || 0) > (prev.vol || 0)
  );
}
