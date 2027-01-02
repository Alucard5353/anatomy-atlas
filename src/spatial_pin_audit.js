/**
 * src/spatial_pin_audit.js — Standalone, dev-only spatial pin audit helper.
 * Never runs automatically; invoked on demand via window._runSpatialPinAudit().
 * Zero runtime impact during normal exploration or quiz sessions.
 */
import * as THREE from 'three';

const _tmpBox = new THREE.Box3();
const _tmpPt = new THREE.Vector3();
const _tmpVtx = new THREE.Vector3();
const _tmpCenter = new THREE.Vector3();

const MIDLINE_DURAL_RX = /\b(falx|tentorium|sinus|superior sagittal|inferior sagittal|straight sinus|occipital sinus|sphenoid|ethmoid|vomer|frontal|occipital|hyoid|mandible|c[1-7]|atlas|axis|vertebra|sternum|larynx|trachea|pharynx|thyroid|cricoid|epiglottis|pituitary|pineal|corpus callosum|brainstem|pons|medulla|midbrain)\b/i;

function _closestVertexDistMm(mesh, worldPt, maxSamples = 1800) {
  const pos = mesh?.geometry?.attributes?.position;
  if (!pos || pos.count === 0) return Infinity;
  const step = pos.count > maxSamples ? Math.ceil(pos.count / maxSamples) : 1;
  let bestSq = Infinity;
  for (let i = 0; i < pos.count; i += step) {
    _tmpVtx.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    const dSq = _tmpVtx.distanceToSquared(worldPt);
    if (dSq < bestSq) bestSq = dSq;
  }
  return Number.isFinite(bestSq) ? Math.sqrt(bestSq) * 1000 : Infinity;
}

function _pointToBoxDistMm(box, pt) {
  if (!box || box.isEmpty()) return Infinity;
  const cx = Math.max(box.min.x, Math.min(box.max.x, pt.x));
  const cy = Math.max(box.min.y, Math.min(box.max.y, pt.y));
  const cz = Math.max(box.min.z, Math.min(box.max.z, pt.z));
  return Math.hypot(pt.x - cx, pt.y - cy, pt.z - cz) * 1000;
}

export function runSpatialPinAudit(ctx, opts = {}) {
  const {
    meshMap,
    partsData,
    getEffectiveBonePins,
    skullRoot
  } = ctx || {};
  if (!meshMap || !partsData || typeof getEffectiveBonePins !== 'function') {
    console.warn('[SpatialPinAudit] Missing required context.');
    return null;
  }
  if (skullRoot) skullRoot.updateMatrixWorld(true);

  const surfaceThreshMm = opts.surfaceThreshMm ?? 2.0;
  const midlineTolMm = opts.midlineTolMm ?? 8.0;
  const wrongMeshMarginMm = opts.wrongMeshMarginMm ?? 1.5;

  // Precompute world boxes for all loaded meshes & infer empirical L/R sign along X
  const meshEntries = [];
  let sumLeftX = 0; let nLeft = 0;
  let sumRightX = 0; let nRight = 0;
  let sumAllX = 0; let nAll = 0;

  meshMap.forEach((mesh, key) => {
    if (!mesh || !mesh.isMesh || !mesh.geometry) return;
    if (mesh.userData?.isGhostShellMesh || mesh.userData?.__isTempGhostGeo) return;
    _tmpBox.setFromObject(mesh);
    if (_tmpBox.isEmpty()) return;
    const box = _tmpBox.clone();
    box.getCenter(_tmpCenter);
    meshEntries.push({ key, mesh, box });
    sumAllX += _tmpCenter.x;
    nAll++;
    if (/\.l$/i.test(key)) { sumLeftX += _tmpCenter.x; nLeft++; }
    else if (/\.r$/i.test(key)) { sumRightX += _tmpCenter.x; nRight++; }
  });

  const midX = nAll > 0 ? sumAllX / nAll : 0;
  // Determine whether .l sits on +X (standard Z-Anatomy) or -X
  const leftSign = (nLeft > 0 && nRight > 0)
    ? ((sumLeftX / nLeft) >= (sumRightX / nRight) ? 1 : -1)
    : 1;

  const offenders = [];
  let totalPins = 0;
  let driftCount = 0;
  let fallbackPinCount = 0;
  let lateralityCount = 0;
  let wrongMeshCount = 0;
  let unplacedCount = 0;
  const legacyReport = typeof window !== 'undefined' ? window.__lastPinAuditReport : null;
  const isRoundedFallback = (p) => (
    Math.abs(p[0] * 100 - Math.round(p[0] * 100)) < 1e-6 &&
    Math.abs(p[1] * 100 - Math.round(p[1] * 100)) < 1e-6 &&
    Math.abs(p[2] * 100 - Math.round(p[2] * 100)) < 1e-6
  );

  for (let i = 0; i < meshEntries.length; i++) {
    const { key, mesh, box } = meshEntries[i];
    const entry = partsData[key];
    if (!entry) continue;
    const pins = getEffectiveBonePins(key) || {};
    const pinNames = Object.keys(pins);
    if (!pinNames.length) {
      unplacedCount++;
      continue;
    }
    const isMidlineExempt = MIDLINE_DURAL_RX.test(key) || !entry.pair;
    const pairKey = entry.pair || null;

    for (let p = 0; p < pinNames.length; p++) {
      const pinName = pinNames[p];
      const rec = pins[pinName];
      if (!rec || !Array.isArray(rec.pos) || rec.pos.length < 3) continue;
      totalPins++;
      _tmpPt.set(rec.pos[0], rec.pos[1], rec.pos[2]);
      const coords = [
        Number(_tmpPt.x.toFixed(4)),
        Number(_tmpPt.y.toFixed(4)),
        Number(_tmpPt.z.toFixed(4))
      ];

      // 1. Surface / containment drift
      const isFallback = isRoundedFallback(rec.pos);
      if (isFallback) fallbackPinCount++;
      const boxDistMm = _pointToBoxDistMm(box, _tmpPt);
      const surfDistMm = _closestVertexDistMm(mesh, _tmpPt);
      if (boxDistMm > 0.5 || surfDistMm > surfaceThreshMm) {
        driftCount++;
        const sev = Math.max(surfDistMm, boxDistMm * 2);
        offenders.push({
          pinId: `${key}::${pinName}`,
          meshKey: key,
          issueType: isFallback
            ? (boxDistMm > 0.5 ? 'fallback-outside-bbox+drift' : 'fallback-surface-drift')
            : (boxDistMm > 0.5 ? 'outside-bbox+drift' : 'surface-drift'),
          distanceMm: Number(surfDistMm.toFixed(2)),
          severity: Number(sev.toFixed(2)),
          coords
        });
      }

      // 2. Laterality check (.l vs .r relative to sagittal midline)
      const isLeftMesh = /\.l$/i.test(key) && !isMidlineExempt;
      const isRightMesh = /\.r$/i.test(key) && !isMidlineExempt;
      if (isLeftMesh || isRightMesh) {
        const expectedSign = isLeftMesh ? leftSign : -leftSign;
        const offsetFromMidMm = (_tmpPt.x - midX) * 1000 * expectedSign;
        if (offsetFromMidMm < -midlineTolMm) {
          lateralityCount++;
          const crossMm = Math.abs(offsetFromMidMm);
          offenders.push({
            pinId: `${key}::${pinName}`,
            meshKey: key,
            issueType: isLeftMesh ? 'wrong-side-expected-L' : 'wrong-side-expected-R',
            distanceMm: Number(crossMm.toFixed(2)),
            severity: Number((crossMm * 3).toFixed(2)),
            coords
          });
        }
      }

      // 3. Occlusion / wrong-mesh risk (ignore normal adjacent-layer contact when already <= 5mm from own mesh)
      if (surfDistMm > 5.0) {
        let bestForeignMm = Infinity;
        let bestForeignKey = '';
        for (let m = 0; m < meshEntries.length; m++) {
          const other = meshEntries[m];
          if (other.key === key || (pairKey && other.key === pairKey)) continue;
          const bDist = _pointToBoxDistMm(other.box, _tmpPt);
          if (bDist >= surfDistMm - wrongMeshMarginMm) continue;
          const vDist = _closestVertexDistMm(other.mesh, _tmpPt, 900);
          if (vDist < bestForeignMm) {
            bestForeignMm = vDist;
            bestForeignKey = other.key;
          }
        }
        if (bestForeignKey && bestForeignMm + wrongMeshMarginMm < surfDistMm) {
          wrongMeshCount++;
          const gapMm = surfDistMm - bestForeignMm;
          offenders.push({
            pinId: `${key}::${pinName}`,
            meshKey: key,
            issueType: `closer-to-foreign:${bestForeignKey}`,
            distanceMm: Number(gapMm.toFixed(2)),
            severity: Number((gapMm * 2.5).toFixed(2)),
            coords
          });
        }
      }
    }
  }

  offenders.sort((a, b) => b.severity - a.severity);
  const top25 = offenders.slice(0, 25);

  const summary = {
    totalMeshesScanned: meshEntries.length,
    totalPins,
    unplacedStructures: unplacedCount,
    driftCount,
    fallbackPinCount,
    lateralityCount,
    wrongMeshCount,
    totalIssues: offenders.length,
    midX: Number(midX.toFixed(4)),
    leftSign,
    legacyAudit: legacyReport ? {
      totalPins: legacyReport.totalPins,
      okCount: legacyReport.okCount,
      needsAttentionCount: legacyReport.needsAttentionCount,
      unplacedCount: legacyReport.unplacedCount
    } : null
  };

  const fullReport = { summary, top25, offenders };
  if (typeof window !== 'undefined') {
    window.__lastSpatialPinAudit = fullReport;
  }

  console.info('[SpatialPinAudit:Summary]', summary);
  if (top25.length && console.table) {
    console.table(top25.map(({ pinId, meshKey, issueType, distanceMm, coords }) => ({
      pinId, meshKey, issueType, distanceMm, coords: coords.join(', ')
    })));
  }
  return fullReport;
}

export async function copyPinAuditJson() {
  const report = typeof window !== 'undefined'
    ? (window.__lastSpatialPinAudit || window.__lastPinAuditReport || null)
    : null;
  if (!report) {
    console.warn('[SpatialPinAudit] No report yet. Run window._runSpatialPinAudit() first.');
    return false;
  }
  const text = JSON.stringify(report, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    console.info(`[SpatialPinAudit] Copied ${text.length} chars to clipboard.`);
    return true;
  } catch {
    console.info('[SpatialPinAudit] Clipboard blocked; use copy(JSON.stringify(window.__lastSpatialPinAudit, null, 2)) in DevTools.');
    return false;
  }
}
