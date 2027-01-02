/**
 * src/labels.js — Pure radial donut-band solver, SVG leader-line updater,
 * slice leader-line projection, pin callout layout, and Trace Course dot scale helper.
 * Zero circular imports; loaded natively as ESM.
 */
import * as THREE from 'three';
import { getCameraMatrixSignature } from './ui.js';
import { stripLateralityGlobal } from './i18n.js';
import {
  SLICE_GROUP_INDEX,
  SLICE_GROUP_COLORS,
  getSliceGroupLabel
} from './slice_mode.js';
import {
  computeSafeViewportEdges,
  computeColumnMaxWidth,
  normalizeOverlayLabel,
  getInfoSheetLocalRect,
  getInfoSheetColumnBottoms,
  getBottomSheetSafeMaxY,
  getLiveDockSafeMaxY,
  getRowSafeLeftEdge,
  getRowSafeRightEdge,
  relaxVerticalColumn,
  DEFAULT_ROW_GAP,
  DEFAULT_INFO_GAP_X
} from './overlay_bounds.js';

const _sliceProjVec = new THREE.Vector3();
const _sliceAnchorVec = new THREE.Vector3();
const _sliceCenterVec = new THREE.Vector3();
const _sliceDirVec = new THREE.Vector3();
const _sliceToCamVec = new THREE.Vector3();
const _sliceActiveScratch = [];
const _sliceClipPlanesScratch = [];

const _calloutWorldVec = new THREE.Vector3();
const _calloutBoxCorner = new THREE.Vector3();
const _calloutWorldBox = new THREE.Box3();
const _calloutItems = [];
const _calloutSvgLines = [];

const CALLOUT_LEADER_COLORS = {
  origin: 'rgba(239, 68, 68, 0.58)',
  insertion: 'rgba(59, 130, 246, 0.58)',
  action: 'rgba(250, 204, 21, 0.62)',
  processes: 'rgba(52, 211, 153, 0.55)',
  foramina: 'rgba(251, 113, 133, 0.55)',
  other: 'rgba(251, 191, 36, 0.55)'
};

export function clampPillToDonut(r, specCx, specCy, rxMin, ryMin, rxMax, ryMax) {
  const anchorX = r.isRightHalf ? r.x : (r.x + r.w);
  const anchorY = r.y + r.h * 0.5;
  const relX = anchorX - specCx;
  const relY = anchorY - specCy;
  const dMin = Math.hypot(relX / rxMin, relY / ryMin);
  const dMax = Math.hypot(relX / rxMax, relY / ryMax);
  let nx = anchorX;
  let ny = anchorY;
  if (dMin < 1) {
    const safeD = Math.max(0.001, dMin);
    nx = specCx + relX / safeD;
    ny = specCy + relY / safeD;
  } else if (dMax > 1) {
    nx = specCx + relX / dMax;
    ny = specCy + relY / dMax;
  }
  r.isRightHalf = nx >= specCx;
  r.x = r.isRightHalf ? nx : (nx - r.w);
  r.y = ny - r.h * 0.5;
}

export function solveDonutLabelLayout(active, specCx, specCy, halfW, halfH, isMobile, vpW = 0, vpH = 0, keepOutRect = null) {
  const N = active.length;
  if (!N) return;

  // Dense Full Body mode (> 40 visible pills): pack into at most 2 non-overlapping columns per side
  // with consistent 6px vertical spacing, filling top-to-bottom and avoiding the open Views/dock popover.
  if (N > 40 && vpW > 240 && vpH > 240) {
    const EDGE_MARGIN = 16;
    const TOP_SAFE = 68;
    const BASE_BOT_SAFE = vpH - 88;
    const COL_GAP = 12;
    const ROW_GAP = 6;
    const MAX_COLS_PER_SIDE = 2;
    const KEEP_OUT_PAD = isMobile ? 16 : 30;
    const keepLeft = Math.max(EDGE_MARGIN + 60, specCx - halfW - KEEP_OUT_PAD);
    const keepRight = Math.min(vpW - EDGE_MARGIN - 60, specCx + halfW + KEEP_OUT_PAD);

    const getBotSafeForCol = (colLeft, colRight) => {
      if (keepOutRect && colLeft < keepOutRect.right + 10 && colRight > keepOutRect.left - 10) {
        return Math.max(TOP_SAFE + 80, Math.min(BASE_BOT_SAFE, keepOutRect.top - 12));
      }
      return BASE_BOT_SAFE;
    };

    const leftGrp = [];
    const rightGrp = [];
    for (let i = 0; i < N; i++) {
      const r = active[i];
      r.hidden = false;
      if (r.dotX < specCx) {
        r.isRightHalf = false;
        leftGrp.push(r);
      } else {
        r.isRightHalf = true;
        rightGrp.push(r);
      }
    }

    const packWing = (grp, isLeft) => {
      if (!grp.length) return null;
      // Fill inner Column 0 strictly top-to-bottom within viewport height;
      // place ALL overflow pills into the outer Column 1 (marked inScrollCol) so nothing is dropped.
      grp.sort((a, b) => (a.dotY - b.dotY) || (a.dotX - b.dotX));
      let curEdgeX = isLeft ? keepLeft : keepRight;
      let cursor = 0;

      // Column 0: fixed to viewport height
      const inner = [];
      let innerMaxW = 0;
      let estY = TOP_SAFE;
      while (cursor < grp.length) {
        const item = grp[cursor];
        const candW = Math.max(innerMaxW, item.w);
        const candLeft = isLeft ? (curEdgeX - candW) : curEdgeX;
        const candRight = candLeft + candW;
        const botLimit = getBotSafeForCol(candLeft, candRight);
        if (inner.length > 0 && estY + item.h > botLimit) break;
        innerMaxW = candW;
        inner.push(item);
        estY += item.h + ROW_GAP;
        cursor++;
      }

      const innerLeft = isLeft ? Math.max(EDGE_MARGIN, curEdgeX - innerMaxW) : Math.min(vpW - EDGE_MARGIN - innerMaxW, curEdgeX);
      let yCursor = TOP_SAFE;
      for (let i = 0; i < inner.length; i++) {
        const r = inner[i];
        r.inScrollCol = false;
        r.x = isLeft ? (innerLeft + innerMaxW - r.w) : innerLeft;
        r.y = yCursor;
        yCursor += r.h + ROW_GAP;
      }

      if (cursor >= grp.length) return null;

      // Column 1 (outer): scrollable container positioned strictly beside inner column with COL_GAP = 12px
      const outer = [];
      let outerMaxW = 0;
      for (let i = cursor; i < grp.length; i++) {
        const r = grp[i];
        r.inScrollCol = true;
        if (r.w > outerMaxW) outerMaxW = r.w;
        outer.push(r);
      }
      const outerEdgeX = isLeft ? (innerLeft - COL_GAP) : (innerLeft + innerMaxW + COL_GAP);
      const outerLeft = isLeft ? Math.max(EDGE_MARGIN, outerEdgeX - outerMaxW) : Math.min(vpW - EDGE_MARGIN - outerMaxW, outerEdgeX);
      const outerRight = outerLeft + outerMaxW;
      const outerBotLimit = getBotSafeForCol(outerLeft, outerRight);
      return {
        isLeft,
        left: outerLeft,
        top: TOP_SAFE,
        width: outerMaxW + 10,
        maxHeight: Math.max(80, outerBotLimit - TOP_SAFE),
        items: outer
      };
    };

    const leftScroll = packWing(leftGrp, true);
    const rightScroll = packWing(rightGrp, false);
    return { leftScroll, rightScroll };
  }

  for (let i = 0; i < N; i++) {
    active[i].hidden = false;
    active[i].inScrollCol = false;
  }

  // Standard snug donut mode (<= 40 visible pills: head & neck, regions, smaller cuts)
  const rxMin = Math.max(74, halfW + (isMobile ? 24 : 44));
  const ryMin = Math.max(80, halfH + (isMobile ? 20 : 34));
  const rxMax = rxMin + (isMobile ? 76 : 132);
  const ryMax = ryMin + (isMobile ? 52 : 88);
  const ringCount = N <= 24 ? 1 : (N <= 54 ? 2 : 3);

  for (let i = 0; i < N; i++) {
    const r = active[i];
    const slotAngle = -Math.PI + ((i + 0.5) / N) * (2 * Math.PI);
    const cosA = Math.cos(slotAngle);
    const sinA = Math.sin(slotAngle);
    const t = ringCount === 1 ? 0.35 : ((i % ringCount) / (ringCount - 1));
    const rx = rxMin + (rxMax - rxMin) * t;
    const ry = ryMin + (ryMax - ryMin) * t;
    const px = specCx + cosA * rx;
    const py = specCy + sinA * ry;
    r.isRightHalf = cosA >= 0;
    r.x = r.isRightHalf ? px : (px - r.w);
    r.y = py - r.h * 0.5;
  }

  const MIN_GAP = 4;
  for (let pass = 0; pass < 22; pass++) {
    let anyMoved = false;
    for (let i = 0; i < N; i++) {
      const a = active[i];
      for (let j = i + 1; j < N; j++) {
        const b = active[j];
        const dx = (b.x + b.w * 0.5) - (a.x + a.w * 0.5);
        const dy = (b.y + b.h * 0.5) - (a.y + a.h * 0.5);
        const ox = (a.w + b.w) * 0.5 + MIN_GAP - Math.abs(dx);
        const oy = (a.h + b.h) * 0.5 + MIN_GAP - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          anyMoved = true;
          if (oy <= ox) {
            const sy = dy === 0 ? (i < j ? 1 : -1) : Math.sign(dy);
            a.y -= sy * oy * 0.52;
            b.y += sy * oy * 0.52;
          } else {
            const sx = dx === 0 ? (i < j ? 1 : -1) : Math.sign(dx);
            a.x -= sx * ox * 0.52;
            b.x += sx * ox * 0.52;
          }
          if (pass >= 6) {
            const midX = (a.x + a.w * 0.5 + b.x + b.w * 0.5) * 0.5 - specCx;
            const midY = (a.y + a.h * 0.5 + b.y + b.h * 0.5) * 0.5 - specCy;
            const midLen = Math.hypot(midX, midY) || 1;
            const rNudge = Math.min(5, Math.min(ox, oy) * 0.16);
            b.x += (midX / midLen) * rNudge;
            b.y += (midY / midLen) * rNudge;
          }
        }
      }
    }
    for (let i = 0; i < N; i++) clampPillToDonut(active[i], specCx, specCy, rxMin, ryMin, rxMax, ryMax);
    if (!anyMoved) break;
  }
}

export function updateSvgLeaderLine(lineEl, x1, y1, x2, y2, color, strokeOpacity) {
  if (!lineEl) return;
  const rx1 = x1.toFixed(1);
  const ry1 = y1.toFixed(1);
  const rx2 = x2.toFixed(1);
  const ry2 = y2.toFixed(1);
  const geomKey = `${rx1}|${ry1}|${rx2}|${ry2}|${color}|${strokeOpacity}`;
  if (lineEl._lastLeaderKey === geomKey && lineEl.style.display === 'inline') return;
  lineEl._lastLeaderKey = geomKey;
  lineEl.style.display = 'inline';
  lineEl.setAttribute('stroke', color);
  lineEl.style.strokeOpacity = strokeOpacity;
  lineEl.setAttribute('x1', rx1);
  lineEl.setAttribute('y1', ry1);
  lineEl.setAttribute('x2', rx2);
  lineEl.setAttribute('y2', ry2);
}

export function computeCourseDotRadius(cameraDistance, isSelected = false) {
  return Math.max(0.0018, Math.min(0.014, cameraDistance * (isSelected ? 0.0038 : 0.0026)));
}

export function applyPillTransform(el, x, y, suffix = '') {
  if (!el) return;
  const tf = suffix
    ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ${suffix}`
    : `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  if (el._lastTf !== tf) {
    el.style.transform = tf;
    el._lastTf = tf;
  }
}

export function syncSliceLeaderLines(planeVal, ctx) {
  const {
    sliceOverlayEl,
    sliceSvgEl,
    sliceLeftColEl,
    sliceRightColEl,
    sliceActiveItems,
    slicePoolItems,
    sliceAxis,
    slicePlane,
    surgicalClipPlanes,
    abdomenClipPlane,
    sliceLastSetKey,
    getSliceLastPlaneVal,
    getSliceAxis,
    onResync,
    camera,
    cachedVpW,
    cachedVpH,
    uiLang = 'en',
    langMode = 'en',
    collapsedGroups = null,
    expandedGroups = null,
    onCollapseStateChange = null
  } = ctx;

  if (!sliceOverlayEl || !sliceSvgEl) return;
  const count = sliceActiveItems.length;
  const fastW = cachedVpW || window.innerWidth;
  const fastH = cachedVpH || window.innerHeight;
  _sliceClipPlanesScratch.length = 0;
  let clipSig = '';
  if (slicePlane && sliceAxis !== 'off') {
    _sliceClipPlanesScratch.push(slicePlane);
    clipSig += `|sp:${slicePlane.constant.toFixed(4)}`;
  }
  if (abdomenClipPlane) {
    _sliceClipPlanesScratch.push(abdomenClipPlane);
    clipSig += `|ap:${abdomenClipPlane.constant.toFixed(4)}`;
  }
  if (Array.isArray(surgicalClipPlanes) && surgicalClipPlanes.length) {
    for (let i = 0; i < surgicalClipPlanes.length; i++) {
      const p = surgicalClipPlanes[i];
      if (p) _sliceClipPlanesScratch.push(p);
    }
    clipSig += `|sg:${surgicalClipPlanes.length}:${surgicalClipPlanes[0]?.constant?.toFixed(3) ?? 0}`;
  }
  // Dirty-flag guard runs BEFORE any getBoundingClientRect() to guarantee zero layout thrash on idle frames
  camera.updateMatrixWorld?.(true);
  const sliceCamSig = getCameraMatrixSignature(camera, `${sliceAxis}|${planeVal.toFixed(4)}|${sliceLastSetKey}|${count}|${fastW}x${fastH}${clipSig}`);
  if (sliceOverlayEl._lastLayoutSig === sliceCamSig) return;
  sliceOverlayEl._lastLayoutSig = sliceCamSig;

  const overlayRect = sliceOverlayEl.getBoundingClientRect();
  const vpW = overlayRect.width || fastW;
  const vpH = overlayRect.height || fastH;

  // Hide legacy rigid edge columns; pills ride on 3D-locked radial coordinates
  if (sliceLeftColEl) sliceLeftColEl.style.display = 'none';
  if (sliceRightColEl) sliceRightColEl.style.display = 'none';
  if (!count) {
    for (let i = 0; i < slicePoolItems.length; i++) {
      const p = slicePoolItems[i];
      p.dot.style.display = 'none';
      p.line.style.display = 'none';
      p.pill.style.display = 'none';
    }
    return;
  }

  // 1. Compute specimen's local 3D center and outer hull radius in the active slice plane
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < count; i++) {
    const it = sliceActiveItems[i];
    const px = sliceAxis === 'x' ? planeVal : it.cx;
    const py = sliceAxis === 'y' ? planeVal : it.cy;
    const pz = sliceAxis === 'z' ? planeVal : it.cz;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
    if (pz < minZ) minZ = pz;
    if (pz > maxZ) maxZ = pz;
  }
  const cX = (minX + maxX) * 0.5;
  const cY = (minY + maxY) * 0.5;
  const cZ = (minZ + maxZ) * 0.5;
  _sliceCenterVec.set(cX, cY, cZ);

  // Camera direction vector from specimen local center for subtle facing modulation
  _sliceToCamVec.subVectors(camera.position, _sliceCenterVec);
  const toCamLen = _sliceToCamVec.length();
  if (toCamLen > 1e-5) _sliceToCamVec.divideScalar(toCamLen);
  else _sliceToCamVec.set(0, 0, 1);

  // Live safe viewport bounds & UI obstacles (measured once per frame, never per pill)
  const obstacleRects = [];
  const recordObstacle = (id, pad, topCorner) => {
    const oEl = document.getElementById(id);
    if (!oEl || oEl.classList.contains('hidden')) return;
    const r = oEl.getBoundingClientRect();
    if (r.width < 12 || r.height < 12) return;
    if (!topCorner) {
      obstacleRects.push({
        left: r.left - overlayRect.left - pad,
        right: r.right - overlayRect.left + pad,
        top: r.top - overlayRect.top - pad,
        bottom: r.bottom - overlayRect.top + pad
      });
    }
  };
  recordObstacle('dock-popover', 10, false);
  recordObstacle('floating-info-sheet', 10, false);

  // 1b. Project all active anchor dots to compute 2D specimen center & outer half-extents,
  //     gating against active slice / surgical / abdomen clipping planes (0.002 m = 2 mm snap tolerance)
  camera.updateMatrixWorld?.();
  const CLIP_SNAP_TOL = 0.002;
  let bboxLeft = Infinity;
  let bboxRight = -Infinity;
  let bboxTop = Infinity;
  let bboxBottom = -Infinity;
  const projDots = new Array(count);
  for (let i = 0; i < count; i++) {
    const it = sliceActiveItems[i];
    _sliceAnchorVec.set(
      sliceAxis === 'x' ? planeVal : it.cx,
      sliceAxis === 'y' ? planeVal : it.cy,
      sliceAxis === 'z' ? planeVal : it.cz
    );
    let clippedOut = false;
    for (let pi = 0; pi < _sliceClipPlanesScratch.length; pi++) {
      const plane = _sliceClipPlanesScratch[pi];
      const dist = plane.distanceToPoint(_sliceAnchorVec);
      if (dist < -CLIP_SNAP_TOL) {
        clippedOut = true;
        break;
      }
      if (plane === slicePlane && Math.abs(dist) <= CLIP_SNAP_TOL) {
        plane.projectPoint(_sliceAnchorVec, _sliceAnchorVec);
      }
    }
    const ax = _sliceAnchorVec.x;
    const ay = _sliceAnchorVec.y;
    const az = _sliceAnchorVec.z;
    _sliceProjVec.set(ax, ay, az).project(camera);
    const inFront = !clippedOut && _sliceProjVec.z >= -1 && _sliceProjVec.z <= 1;
    const dotX = (_sliceProjVec.x * 0.5 + 0.5) * vpW;
    const dotY = (-_sliceProjVec.y * 0.5 + 0.5) * vpH;
    projDots[i] = { inFront, ax, ay, az, dotX, dotY };
    if (inFront) {
      if (dotX < bboxLeft) bboxLeft = dotX;
      if (dotX > bboxRight) bboxRight = dotX;
      if (dotY < bboxTop) bboxTop = dotY;
      if (dotY > bboxBottom) bboxBottom = dotY;
    }
  }
  const hasBbox = Number.isFinite(bboxLeft) && Number.isFinite(bboxRight) && Number.isFinite(bboxTop) && Number.isFinite(bboxBottom);
  const specCx = hasBbox ? (bboxLeft + bboxRight) * 0.5 : vpW * 0.5;
  const specCy = hasBbox ? (bboxTop + bboxBottom) * 0.5 : (vpH * 0.48);
  const halfW = hasBbox ? Math.max(48, (bboxRight - bboxLeft) * 0.5) : 120;
  const halfH = hasBbox ? Math.max(60, (bboxBottom - bboxTop) * 0.5) : 150;

  _sliceActiveScratch.length = 0;

  // 2. Collect visible labels and compute angle theta = atan2(ay - cy, ax - cx)
  for (let i = 0; i < slicePoolItems.length; i++) {
    const pool = slicePoolItems[i];
    if (i >= count) {
      pool.dot.style.display = 'none';
      pool.line.style.display = 'none';
      pool.pill.style.display = 'none';
      continue;
    }
    const it = sliceActiveItems[i];
    const pd = projDots[i];
    if (!pd.inFront) {
      pool.dot.style.display = 'none';
      pool.line.style.display = 'none';
      pool.pill.style.display = 'none';
      continue;
    }

    _sliceDirVec.set(pd.ax - cX, pd.ay - cY, pd.az - cZ);
    const dirLen = _sliceDirVec.length();
    if (dirLen > 1e-4) _sliceDirVec.divideScalar(dirLen);
    else _sliceDirVec.set(1, 0, 0);

    const facingDot = _sliceDirVec.dot(_sliceToCamVec);
    const fadeAlpha = Math.max(0.85, Math.min(1, 0.85 + (facingDot + 1) * 0.075));
    const lineAlpha = Math.max(0.35, Math.min(0.62, 0.35 + (facingDot + 1) * 0.135));

    pool.pill.style.display = 'block';
    pool.pill.style.position = 'absolute';
    pool.pill.style.left = '0';
    pool.pill.style.top = '0';
    pool.pill.style.width = 'max-content';
    pool.pill.style.maxWidth = 'none';

    if (!pool.pill._sliceW || !pool.pill._sliceH || pool.pill._sliceTxt !== it.name) {
      pool.pill._sliceW = Math.max(24, pool.pill.offsetWidth || 120);
      pool.pill._sliceH = Math.max(18, pool.pill.offsetHeight || 22);
      pool.pill._sliceTxt = it.name;
    }

    _sliceActiveScratch.push({
      pool,
      it,
      dotX: pd.dotX,
      dotY: pd.dotY,
      theta: Math.atan2(pd.dotY - specCy, pd.dotX - specCx),
      w: pool.pill._sliceW,
      h: pool.pill._sliceH,
      fadeAlpha,
      lineAlpha,
      isRightHalf: true,
      x: 0,
      y: 0
    });
  }

  _sliceActiveScratch.sort((a, b) => (a.theta - b.theta) || a.it.name.localeCompare(b.it.name));

  const keepOutDock = obstacleRects.find((o) => o && o.top > vpH * 0.5) || null;
  const scrollMeta = solveDonutLabelLayout(_sliceActiveScratch, specCx, specCy, halfW, halfH, vpW <= 768, vpW, vpH, keepOutDock);
  const N = _sliceActiveScratch.length;

  const ensureOuterScrollCol = (sideKey) => {
    const prop = sideKey === 'left' ? '_outerScrollLeftEl' : '_outerScrollRightEl';
    if (!sliceOverlayEl[prop]) {
      const colEl = document.createElement('div');
      colEl.className = `slice-outer-scroll-col ${sideKey}`;
      colEl.addEventListener('wheel', (e) => {
        e.stopPropagation();
      }, { passive: true });
      colEl.addEventListener('scroll', () => {
        sliceOverlayEl._lastLayoutSig = '';
        const lastVal = getSliceLastPlaneVal();
        if (typeof lastVal === 'number' && getSliceAxis() !== 'off') {
          onResync(lastVal);
        }
      }, { passive: true });
      sliceOverlayEl.appendChild(colEl);
      sliceOverlayEl[prop] = colEl;
    }
    return sliceOverlayEl[prop];
  };

  // Cleanly remove duplicate/nested parenthetical suffixes from slice pill display text
  const cleanSlicePillLabel = (raw) => normalizeOverlayLabel(raw, { maxInnerLen: 26 });

  const sortLocale = (() => {
    const candidate = (langMode === 'la') ? 'la' : (uiLang || 'en');
    try {
      ''.localeCompare('', candidate);
      return candidate;
    } catch {
      return 'en';
    }
  })();

  const groupAlphaCmp = (a, b) => {
    const ga = a.it.groupOrder ?? (SLICE_GROUP_INDEX[a.it.group] ?? 99);
    const gb = b.it.groupOrder ?? (SLICE_GROUP_INDEX[b.it.group] ?? 99);
    if (ga !== gb) return ga - gb;
    const na = cleanSlicePillLabel(a.it.name) || a.it.name || '';
    const nb = cleanSlicePillLabel(b.it.name) || b.it.name || '';
    return na.localeCompare(nb, sortLocale, { sensitivity: 'base' });
  };

  const activeCollapsedSet = collapsedGroups instanceof Set
    ? collapsedGroups
    : (sliceOverlayEl._ctCollapsedGroups instanceof Set
      ? sliceOverlayEl._ctCollapsedGroups
      : (sliceOverlayEl._ctCollapsedGroups = new Set()));
  const activeExpandedSet = expandedGroups instanceof Set
    ? expandedGroups
    : (sliceOverlayEl._ctExpandedGroups instanceof Set
      ? sliceOverlayEl._ctExpandedGroups
      : (sliceOverlayEl._ctExpandedGroups = new Set()));
  sliceOverlayEl._onCtCollapseChange = typeof onCollapseStateChange === 'function' ? onCollapseStateChange : null;

  // Header pool for compact clickable anatomical group dividers
  if (!Array.isArray(sliceOverlayEl._sliceGroupHeaderPool)) {
    sliceOverlayEl._sliceGroupHeaderPool = [];
  }
  const headerPool = sliceOverlayEl._sliceGroupHeaderPool;
  let usedHeaders = 0;
  for (let i = 0; i < headerPool.length; i++) {
    const h = headerPool[i];
    h.style.display = 'none';
    h._bundleItems = null;
    h.classList.remove('is-hovered', 'is-hover-active', 'is-collapsed');
  }
  const clearAllSliceHover = () => {
    sliceOverlayEl.classList.remove('has-hover', 'has-hovered-label');
    for (let i = 0; i < headerPool.length; i++) {
      headerPool[i].classList.remove('is-hovered', 'is-hover-active');
    }
    for (let i = 0; i < slicePoolItems.length; i++) {
      const p = slicePoolItems[i];
      p.line.classList.remove('is-hovered', 'is-hover-active');
      p.dot.classList.remove('is-hovered', 'is-hover-active');
      p.pill.classList.remove('is-hovered', 'is-hover-active');
    }
  };
  const setHeaderBundleHover = (el, active) => {
    const items = el._bundleItems;
    if (!items || !items.length) return;
    clearAllSliceHover();
    if (!active) return;
    el.classList.add('is-hovered', 'is-hover-active');
    sliceOverlayEl.classList.add('has-hover', 'has-hovered-label');
    for (let i = 0; i < items.length; i++) {
      const pool = items[i].pool;
      pool.line.classList.add('is-hovered', 'is-hover-active');
      pool.dot.classList.add('is-hovered', 'is-hover-active');
      if (sliceSvgEl) sliceSvgEl.appendChild(pool.line);
    }
  };
  const acquireGroupHeader = (groupId, isRight, maxW, totalCount, isCollapsed, bundleItems) => {
    let el = headerPool[usedHeaders];
    if (!el) {
      el = document.createElement('button');
      el.type = 'button';
      el.className = 'slice-group-header';
      const stopBubble = (e) => { e.stopPropagation(); };
      el.addEventListener('pointerdown', stopBubble);
      el.addEventListener('pointerup', stopBubble);
      el.addEventListener('mousedown', stopBubble);
      el.addEventListener('touchstart', stopBubble, { passive: true });
      el.addEventListener('pointerenter', () => {
        if (el.classList.contains('is-collapsed')) setHeaderBundleHover(el, true);
      });
      el.addEventListener('pointerleave', () => {
        if (el._bundleItems) setHeaderBundleHover(el, false);
        else clearAllSliceHover();
      });
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        const key = el._collapseKey;
        if (!key) return;
        clearAllSliceHover();
        if (activeCollapsedSet.has(key)) {
          activeCollapsedSet.delete(key);
          activeExpandedSet.add(key);
        } else {
          activeExpandedSet.delete(key);
          activeCollapsedSet.add(key);
        }
        if (typeof sliceOverlayEl._onCtCollapseChange === 'function') {
          sliceOverlayEl._onCtCollapseChange();
        }
        sliceOverlayEl._lastLayoutSig = '';
        const lastVal = getSliceLastPlaneVal();
        if (typeof lastVal === 'number' && getSliceAxis() !== 'off') onResync(lastVal);
      });
      sliceOverlayEl.appendChild(el);
      headerPool.push(el);
    }
    usedHeaders++;
    const sideKey = isRight ? 'right' : 'left';
    const gColor = SLICE_GROUP_COLORS[groupId] || '#94a3b8';
    const gText = getSliceGroupLabel(groupId, sortLocale);
    const chevron = isCollapsed ? '▸' : '▾';
    el._collapseKey = `${sideKey}:${groupId}`;
    el._bundleItems = isCollapsed ? bundleItems : null;
    el.dataset.group = groupId;
    el.dataset.side = sideKey;
    el.setAttribute('aria-expanded', String(!isCollapsed));
    el.title = isCollapsed
      ? `Click to expand ${gText} (${totalCount})`
      : `Click to collapse ${gText} (${totalCount})`;
    const anyExpandedGlobal = activeExpandedSet.size > 0;
    el.classList.toggle('is-collapsed', Boolean(isCollapsed));
    el.classList.toggle('is-collapsed-dim', Boolean(isCollapsed && anyExpandedGlobal));
    el.textContent = `${chevron} ${gText} (${totalCount})`;
    el.style.display = 'flex';
    el.style.maxWidth = `${maxW}px`;
    el.style.setProperty('--slice-group-color', gColor);
    el.style.justifyContent = isRight ? 'flex-start' : 'flex-end';
    el.style.textAlign = isRight ? 'left' : 'right';
    return el;
  };

  // Disable legacy outer flex scroll columns (they squashed overflow pills into 3px bars at the edges)
  if (sliceOverlayEl._outerScrollLeftEl) sliceOverlayEl._outerScrollLeftEl.style.display = 'none';
  if (sliceOverlayEl._outerScrollRightEl) sliceOverlayEl._outerScrollRightEl.style.display = 'none';

  // Ensure every pooled pill starts directly on sliceOverlayEl and hidden
  for (let i = 0; i < slicePoolItems.length; i++) {
    const p = slicePoolItems[i];
    if (p.pill.parentElement !== sliceOverlayEl) {
      p.pill.style.position = 'absolute';
      sliceOverlayEl.appendChild(p.pill);
    }
    p.pill.style.display = 'none';
    p.dot.style.display = 'none';
    p.line.style.display = 'none';
  }

  // Single clean left/right column layout hugging anatomy bounds, hard max-width, strict row pitch, and +N more pill
  const { leftEdge: LEFT_EDGE, rightEdge: RIGHT_EDGE, topSafe: TOP_SAFE, botSafe: _rawBotSafe } = computeSafeViewportEdges(vpW, vpH);
  // Keep CT category columns strictly above the live bottom dock
  const _dockEl = document.querySelector('.floating-dock');
  const _dockRect = (_dockEl && !_dockEl.classList.contains('hidden')) ? _dockEl.getBoundingClientRect() : null;
  const BOT_SAFE = (_dockRect && _dockRect.height > 8)
    ? Math.max(TOP_SAFE + 80, Math.min(_rawBotSafe, _dockRect.top - overlayRect.top - 12))
    : _rawBotSafe;
  const ROW_GAP = DEFAULT_ROW_GAP;
  const ANAT_GAP = Math.max(24, Math.min(56, Math.round(vpW * 0.04)));

  // Preferred inner column anchors hugging the anatomy's projected screen bounds, clamped to [LEFT_EDGE, RIGHT_EDGE]
  const leftAnchorRightX = Math.max(LEFT_EDGE + 96, Math.min(RIGHT_EDGE, specCx - halfW - ANAT_GAP));
  const rightAnchorLeftX = Math.min(RIGHT_EDGE - 96, Math.max(LEFT_EDGE, specCx + halfW + ANAT_GAP));
  const leftColMaxW = computeColumnMaxWidth(leftAnchorRightX - LEFT_EDGE, vpW);
  const rightColMaxW = computeColumnMaxWidth(RIGHT_EDGE - rightAnchorLeftX, vpW);

  const ensureMorePill = (sideKey) => {
    const prop = sideKey === 'left' ? '_sliceMoreLeftEl' : '_sliceMoreRightEl';
    if (!sliceOverlayEl[prop]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slice-hit-chip slice-more-pill';
      btn.style.cssText = 'position:absolute;display:none;pointer-events:auto;cursor:pointer;border-style:dashed;opacity:0.9;font-weight:600;';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pageProp = sideKey === 'left' ? '_slicePageLeft' : '_slicePageRight';
        const totalPages = Math.max(1, btn._totalPages || 1);
        sliceOverlayEl[pageProp] = ((sliceOverlayEl[pageProp] || 0) + 1) % totalPages;
        sliceOverlayEl._lastLayoutSig = '';
        const lastVal = getSliceLastPlaneVal();
        if (typeof lastVal === 'number' && getSliceAxis() !== 'off') onResync(lastVal);
      });
      sliceOverlayEl.appendChild(btn);
      sliceOverlayEl[prop] = btn;
    }
    return sliceOverlayEl[prop];
  };

  const leftAll = [];
  const rightAll = [];
  for (let i = 0; i < N; i++) {
    const r = _sliceActiveScratch[i];
    r.isRightHalf = r.dotX >= specCx;
    if (r.isRightHalf) rightAll.push(r);
    else leftAll.push(r);
  }
  // Balance left/right columns when natural screen-side split skews heavily (e.g. sagittal cuts)
  while (rightAll.length - leftAll.length > 2) {
    rightAll.sort((a, b) => Math.abs(a.dotX - specCx) - Math.abs(b.dotX - specCx));
    const moved = rightAll.shift();
    moved.isRightHalf = false;
    leftAll.push(moved);
  }
  while (leftAll.length - rightAll.length > 2) {
    leftAll.sort((a, b) => Math.abs(a.dotX - specCx) - Math.abs(b.dotX - specCx));
    const moved = leftAll.shift();
    moved.isRightHalf = true;
    rightAll.push(moved);
  }

  // Sort each full column by normalized system/type bucket, then locale-aware alphabetically
  leftAll.sort(groupAlphaCmp);
  rightAll.sort(groupAlphaCmp);

  const infoRect = getInfoSheetLocalRect(overlayRect);
  const { leftBot: leftInfoBot, rightBot: rightInfoBot } = getInfoSheetColumnBottoms(
    infoRect,
    leftAnchorRightX,
    LEFT_EDGE,
    rightAnchorLeftX,
    RIGHT_EDGE,
    TOP_SAFE,
    BOT_SAFE
  );

  const GROUP_HEADER_H = 19;
  const COLLAPSED_HEADER_H = 25;
  const GROUP_HEADER_GAP = 3;
  const GROUP_BREAK_GAP = 8;
  const EST_ROW_H = 24;

  const paginateColumnSlots = (slots, availH) => {
    const pages = [];
    let cur = [];
    let usedH = 0;
    let prevGroup = null;
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const grp = slot.group;
      const isCollapsed = slot.type === 'collapsed-group';
      const needsHeader = !isCollapsed && (cur.length === 0 || grp !== prevGroup);
      const itemH = isCollapsed ? COLLAPSED_HEADER_H : Math.max(20, slot.r.h || EST_ROW_H);
      const addH =
        (cur.length > 0 ? (isCollapsed || needsHeader ? GROUP_BREAK_GAP : ROW_GAP) : 0) +
        (needsHeader ? GROUP_HEADER_H + GROUP_HEADER_GAP : 0) +
        itemH;
      if (cur.length > 0 && usedH + addH > availH) {
        pages.push(cur);
        cur = [slot];
        usedH = (isCollapsed ? 0 : GROUP_HEADER_H + GROUP_HEADER_GAP) + itemH;
        prevGroup = grp;
      } else {
        cur.push(slot);
        usedH += addH;
        prevGroup = grp;
      }
    }
    if (cur.length) pages.push(cur);
    return pages;
  };

  const renderColumn = (col, isRight) => {
    const sideKey = isRight ? 'right' : 'left';
    const moreEl = ensureMorePill(sideKey);
    const pageProp = isRight ? '_slicePageRight' : '_slicePageLeft';
    const colMaxW = isRight ? rightColMaxW : leftColMaxW;
    const sideBotSafe = isRight ? rightInfoBot : leftInfoBot;
    const totalAvailH = Math.max(60, sideBotSafe - TOP_SAFE);

    // Build group counts & preserve sorted group order
    const groupBuckets = new Map();
    for (let i = 0; i < col.length; i++) {
      const r = col[i];
      const grp = r.it.group || 'other';
      let arr = groupBuckets.get(grp);
      if (!arr) {
        arr = [];
        groupBuckets.set(grp, arr);
      }
      arr.push(r);

      const pill = r.pool.pill;
      if (pill._sliceRawName !== r.it.name) {
        pill._sliceRawName = r.it.name;
        const baseClean = cleanSlicePillLabel(r.it.name);
        const cleanName = stripLateralityGlobal(baseClean) || baseClean;
        pill._sliceCleanName = cleanName;
        if (pill.textContent !== cleanName) {
          pill.textContent = cleanName;
          pill._sliceW = 0;
          pill._sliceH = 0;
          pill._sliceTxt = cleanName;
        }
        if (pill.title !== cleanName) pill.title = cleanName;
      }
      if (!pill._sliceStaticCssSet) {
        pill._sliceStaticCssSet = true;
        pill.style.position = 'absolute';
        pill.style.boxSizing = 'border-box';
        pill.style.width = 'auto';
        pill.style.overflow = 'hidden';
        pill.style.textOverflow = 'ellipsis';
        pill.style.whiteSpace = 'nowrap';
        pill.style.transformOrigin = 'left top';
        pill.style.transform = 'none';
      }
      if (pill._sliceLastMaxW !== colMaxW) {
        pill._sliceLastMaxW = colMaxW;
        pill.style.maxWidth = `${colMaxW}px`;
        pill._sliceW = 0;
        pill._sliceH = 0;
      }
      const nextAlign = isRight ? 'left' : 'right';
      if (pill._sliceLastAlign !== nextAlign) {
        pill._sliceLastAlign = nextAlign;
        pill.style.textAlign = nextAlign;
      }
    }

    // Build unified layout slots: unseen groups default to collapsed (minimized)
    const slots = [];
    groupBuckets.forEach((items, grp) => {
      const collapseKey = `${sideKey}:${grp}`;
      if (!activeExpandedSet.has(collapseKey) && !activeCollapsedSet.has(collapseKey)) {
        activeCollapsedSet.add(collapseKey);
      }
      const isCollapsed = activeCollapsedSet.has(collapseKey);
      if (isCollapsed) {
        slots.push({ type: 'collapsed-group', group: grp, items });
      } else {
        for (let i = 0; i < items.length; i++) {
          slots.push({ type: 'item', group: grp, r: items[i] });
        }
      }
    });

    // Check if full column fits without pagination; otherwise reserve space for "+N more"
    const singlePassPages = paginateColumnSlots(slots, totalAvailH);
    const hasOverflow = singlePassPages.length > 1;
    const moreH = hasOverflow ? Math.max(24, moreEl.offsetHeight || 24) : 0;
    const pages = hasOverflow
      ? paginateColumnSlots(slots, Math.max(48, totalAvailH - moreH - ROW_GAP))
      : singlePassPages;
    const totalPages = Math.max(1, pages.length);
    const pageIdx = hasOverflow ? ((sliceOverlayEl[pageProp] || 0) % totalPages) : 0;
    sliceOverlayEl[pageProp] = pageIdx;

    const pickedSlots = pages[pageIdx] || [];
    let visibleItemCount = 0;
    for (let i = 0; i < pickedSlots.length; i++) {
      const s = pickedSlots[i];
      visibleItemCount += (s.type === 'collapsed-group') ? s.items.length : 1;
    }
    const hiddenCount = Math.max(0, col.length - visibleItemCount);
    const dense = pickedSlots.length > 6;

    // 1. Show active page pills (write pass)
    const needMeasurePills = [];
    for (let i = 0; i < pickedSlots.length; i++) {
      const s = pickedSlots[i];
      if (s.type !== 'item') continue;
      const pill = s.r.pool.pill;
      if (pill.style.display !== 'block') pill.style.display = 'block';
      if (!pill._sliceW || !pill._sliceH) needMeasurePills.push(s.r);
    }
    // 2. Measure ONLY uncached pills (single batched read pass — zero layout thrash)
    for (let i = 0; i < needMeasurePills.length; i++) {
      const r = needMeasurePills[i];
      const pill = r.pool.pill;
      pill._sliceW = Math.max(40, Math.min(colMaxW, pill.offsetWidth || r.w || 140));
      pill._sliceH = Math.max(20, pill.offsetHeight || r.h || 24);
    }
    for (let i = 0; i < pickedSlots.length; i++) {
      const s = pickedSlots[i];
      if (s.type !== 'item') continue;
      const r = s.r;
      const pill = r.pool.pill;
      r.w = Math.max(40, Math.min(colMaxW, pill._sliceW || r.w || 140));
      r.h = Math.max(20, pill._sliceH || r.h || 24);
    }

    // Start category stacks cleanly at TOP_SAFE across all viewports (never push below/behind bottom dock on phones)
    let curY = TOP_SAFE;
    let prevGroup = null;
    let lastBottom = TOP_SAFE;
    const colAnchorX = isRight ? rightAnchorLeftX : leftAnchorRightX;

    for (let i = 0; i < pickedSlots.length; i++) {
      const s = pickedSlots[i];
      const grp = s.group;
      const groupItems = groupBuckets.get(grp) || [];

      if (s.type === 'collapsed-group') {
        if (i > 0) curY += GROUP_BREAK_GAP;
        const headerEl = acquireGroupHeader(grp, isRight, colMaxW, groupItems.length, true, s.items);
        const hSig = `${headerEl.textContent}|${colMaxW}|c`;
        if (headerEl._sliceSig !== hSig || !headerEl._sliceW || !headerEl._sliceH) {
          headerEl._sliceSig = hSig;
          headerEl._sliceW = Math.min(colMaxW, Math.max(84, headerEl.offsetWidth || 110));
          headerEl._sliceH = Math.max(COLLAPSED_HEADER_H, headerEl.offsetHeight || COLLAPSED_HEADER_H);
        }
        const hW = headerEl._sliceW;
        const hH = headerEl._sliceH;
        const hX = isRight
          ? Math.max(LEFT_EDGE, Math.min(RIGHT_EDGE - hW, colAnchorX))
          : Math.max(LEFT_EDGE, Math.min(RIGHT_EDGE - hW, colAnchorX - hW));
        headerEl.style.left = `${hX.toFixed(1)}px`;
        headerEl.style.top = `${curY.toFixed(1)}px`;
        const hInnerX = isRight ? hX : (hX + hW);
        const hInnerY = curY + hH * 0.5;
        curY += hH;
        if (curY > lastBottom) lastBottom = curY;
        prevGroup = grp;

        // Keep all 3D anchor dots visible; dim all other collapsed groups across BOTH columns when any group is expanded
        const anyExpanded = activeExpandedSet.size > 0;
        for (let j = 0; j < s.items.length; j++) {
          const r = s.items[j];
          const isQuizPin = Boolean(r.pool.line.classList.contains('is-quiz-target') || r.pool.dot.classList.contains('is-quiz-target'));
          r.pool.pill.style.display = 'none';
          r.pool.dot.style.display = 'block';
          r.pool.dot.style.background = r.it.color;
          r.pool.dot.style.transform = `translate3d(${(r.dotX - 1.75).toFixed(1)}px, ${(r.dotY - 1.75).toFixed(1)}px, 0)`;
          if (isQuizPin) {
            r.pool.dot.classList.remove('is-collapsed-dim');
            r.pool.dot.style.opacity = '1';
            r.pool.line.classList.remove('is-collapsed-dim');
            updateSvgLeaderLine(r.pool.line, r.dotX, r.dotY, hInnerX, hInnerY, r.it.color, '0.98');
            if (sliceSvgEl) sliceSvgEl.appendChild(r.pool.line);
          } else if (anyExpanded) {
            r.pool.dot.style.opacity = '0.24';
            r.pool.dot.classList.add('is-collapsed-dim');
            r.pool.dot.classList.remove('is-expanded-active');
            r.pool.line.classList.add('is-collapsed-dim');
            r.pool.line.classList.remove('is-expanded-active');
            updateSvgLeaderLine(r.pool.line, r.dotX, r.dotY, hInnerX, hInnerY, r.it.color, '0.16');
            if (sliceSvgEl && sliceSvgEl.firstChild && sliceSvgEl.firstChild !== r.pool.line) {
              sliceSvgEl.insertBefore(r.pool.line, sliceSvgEl.firstChild);
            }
          } else {
            // All groups collapsed: keep every leader line subtle so the underlying anatomy stays readable
            r.pool.dot.style.opacity = '0.35';
            r.pool.dot.classList.add('is-collapsed-dim');
            r.pool.dot.classList.remove('is-expanded-active');
            r.pool.line.classList.add('is-collapsed-dim');
            r.pool.line.classList.remove('is-expanded-active');
            updateSvgLeaderLine(r.pool.line, r.dotX, r.dotY, hInnerX, hInnerY, r.it.color, '0.16');
          }
          r.pool.line._defaultDisplay = 'inline';
          r.pool.line.style.display = 'inline';
        }
        continue;
      }

      const r = s.r;
      if (i === 0 || grp !== prevGroup) {
        if (i > 0) curY += GROUP_BREAK_GAP;
        const headerEl = acquireGroupHeader(grp, isRight, colMaxW, groupItems.length, false, null);
        const hSig = `${headerEl.textContent}|${colMaxW}|e`;
        if (headerEl._sliceSig !== hSig || !headerEl._sliceW || !headerEl._sliceH) {
          headerEl._sliceSig = hSig;
          headerEl._sliceW = Math.min(colMaxW, Math.max(72, headerEl.offsetWidth || 104));
          headerEl._sliceH = Math.max(GROUP_HEADER_H, headerEl.offsetHeight || GROUP_HEADER_H);
        }
        const hW = headerEl._sliceW;
        const hH = headerEl._sliceH;
        const hX = isRight
          ? Math.max(LEFT_EDGE, Math.min(RIGHT_EDGE - hW, colAnchorX))
          : Math.max(LEFT_EDGE, Math.min(RIGHT_EDGE - hW, colAnchorX - hW));
        headerEl.style.left = `${hX.toFixed(1)}px`;
        headerEl.style.top = `${curY.toFixed(1)}px`;
        curY += hH + GROUP_HEADER_GAP;
        prevGroup = grp;
      } else {
        curY += ROW_GAP;
      }

      r.y = curY;
      curY += r.h;

      const pill = r.pool.pill;
      const x = isRight
        ? Math.max(LEFT_EDGE, Math.min(RIGHT_EDGE - r.w, colAnchorX))
        : Math.max(LEFT_EDGE, Math.min(RIGHT_EDGE - r.w, colAnchorX - r.w));
      pill.style.left = `${x.toFixed(1)}px`;
      pill.style.top = `${r.y.toFixed(1)}px`;
      pill.style.opacity = r.fadeAlpha.toFixed(2);
      if (r.y + r.h > lastBottom) lastBottom = r.y + r.h;

      const isHov = pill.classList.contains('is-hovered') || pill.classList.contains('is-hover-active');
      const subtleAlpha = (dense && !isHov && i >= 6) ? (r.lineAlpha * 0.55) : r.lineAlpha;
      r.pool.dot.style.display = 'block';
      r.pool.dot.style.background = r.it.color;
      r.pool.dot.classList.remove('is-collapsed-dim');
      r.pool.dot.classList.add('is-expanded-active');
      r.pool.dot.style.opacity = isHov ? '1' : '0.98';
      r.pool.dot.style.transform = `translate3d(${(r.dotX - 1.75).toFixed(1)}px, ${(r.dotY - 1.75).toFixed(1)}px, 0)`;
      r.pool.line.classList.remove('is-collapsed-dim');
      r.pool.line.classList.add('is-expanded-active');
      const innerX = isRight ? x : (x + r.w);
      const innerY = r.y + r.h * 0.5;
      updateSvgLeaderLine(r.pool.line, r.dotX, r.dotY, innerX, innerY, r.it.color, isHov ? '1' : Math.max(0.92, subtleAlpha).toFixed(2));
      r.pool.line._defaultDisplay = 'inline';
      r.pool.line.style.display = 'inline';
      // Always paint expanded/active lines ON TOP of collapsed/dimmed lines
      if (sliceSvgEl) sliceSvgEl.appendChild(r.pool.line);
    }

    // 3. Show compact clickable "+N more" pill when items exceed one page
    if (hiddenCount > 0) {
      const moreWord = sortLocale === 'ru' ? 'ещё' : sortLocale === 'es' ? 'más' : sortLocale === 'ar' ? 'أخرى' : 'more';
      moreEl.textContent = `+${hiddenCount} ${moreWord} (${pageIdx + 1}/${totalPages})`;
      moreEl.title = `Click to cycle through ${col.length} structures on the ${sideKey} side`;
      moreEl._totalPages = totalPages;
      moreEl.style.display = 'block';
      moreEl.style.maxWidth = `${colMaxW}px`;
      const moreW = Math.min(colMaxW, Math.max(88, moreEl.offsetWidth || 104));
      const moreX = isRight
        ? Math.max(LEFT_EDGE, Math.min(RIGHT_EDGE - moreW, rightAnchorLeftX))
        : Math.max(LEFT_EDGE, Math.min(RIGHT_EDGE - moreW, leftAnchorRightX - moreW));
      const moreY = Math.max(lastBottom + ROW_GAP, sideBotSafe - moreH);
      moreEl.style.left = `${moreX.toFixed(1)}px`;
      moreEl.style.top = `${moreY.toFixed(1)}px`;
    } else {
      moreEl.style.display = 'none';
    }
  };

  renderColumn(leftAll, false);
  renderColumn(rightAll, true);
}

export function updatePinCalloutLayout(ctx) {
  const {
    pinLeaderSvgEl,
    pinCalloutLayerEl,
    activePinGroup,
    activeCourseTraceKey,
    pinDisplayMode,
    cachedVpW,
    cachedVpH,
    activePinEntries,
    activeActionLabelEl,
    activeActionLabelParent,
    activePinParent,
    viewport,
    camera
  } = ctx;

  const svg = pinLeaderSvgEl;
  const layer = pinCalloutLayerEl;
  if (!svg || !layer) return;

  // Suppress regular pin callouts while Course Trace is active so they never render behind .course-trace-chip pills
  const shouldShow = Boolean(!activeCourseTraceKey && activePinGroup && activePinGroup.visible && pinDisplayMode === 'labels');
  if (!shouldShow) {
    if (svg._lastMarkup !== '') {
      svg.innerHTML = '';
      svg._lastMarkup = '';
    }
    if (layer._lastVis !== 'hidden') {
      layer.style.visibility = 'hidden';
      layer._lastVis = 'hidden';
    }
    return;
  }
  if (layer._lastVis !== 'visible') {
    layer.style.visibility = 'visible';
    layer._lastVis = 'visible';
  }

  const vpW = cachedVpW || window.innerWidth;
  const vpH = cachedVpH || window.innerHeight;
  const offMargin = 60;
  const sheetEl = typeof document !== 'undefined' ? document.getElementById('floating-info-sheet') : null;
  const sheetSig = sheetEl && !sheetEl.classList.contains('hidden')
    ? `${sheetEl.dataset.sheetMode || 'c'}:${Math.round(sheetEl.offsetWidth || 0)}x${Math.round(sheetEl.offsetHeight || 0)}`
    : 'h';
  const pinSig = getCameraMatrixSignature(
    camera,
    `${vpW}x${vpH}|${activePinEntries.length}|${Boolean(activeActionLabelEl)}|${pinDisplayMode}|${sheetSig}`
  );
  if (layer._lastPinLayoutSig === pinSig) return;
  layer._lastPinLayoutSig = pinSig;

  const measureLabel = (el, fallbackW, fallbackH) => {
    const txt = el.textContent;
    if (!el._cachedW || !el._cachedH || el._cachedTxt !== txt) {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && h > 0) {
        el._cachedW = w;
        el._cachedH = h;
        el._cachedTxt = txt;
      }
    }
    return { w: el._cachedW || fallbackW, h: el._cachedH || fallbackH };
  };

  _calloutItems.length = 0;
  let idxCounter = 0;
  for (let i = 0; i < activePinEntries.length; i++) {
    const entry = activePinEntries[i];
    const el = entry.labelEl;
    if (!el || el.classList.contains('dots-only-hidden')) continue;
    entry.mesh.getWorldPosition(_calloutWorldVec);
    _calloutWorldVec.project(camera);
    const dotX = (_calloutWorldVec.x * 0.5 + 0.5) * vpW;
    const dotY = (-_calloutWorldVec.y * 0.5 + 0.5) * vpH;
    const inView = _calloutWorldVec.z <= 1 && _calloutWorldVec.z >= -1 &&
      dotX >= -offMargin && dotX <= vpW + offMargin &&
      dotY >= -offMargin && dotY <= vpH + offMargin;
    if (!inView) {
      if (el._lastVis !== 'hidden') {
        el.style.visibility = 'hidden';
        el._lastVis = 'hidden';
      }
      continue;
    }
    const sz = measureLabel(el, 120, 24);
    _calloutItems.push({
      el,
      idx: idxCounter++,
      category: entry.category || 'other',
      dotX,
      dotY,
      w: sz.w,
      h: sz.h
    });
  }

  if (activeActionLabelEl && activeActionLabelParent && !activeActionLabelEl.classList.contains('dots-only-hidden')) {
    activeActionLabelParent.getWorldPosition(_calloutWorldVec);
    _calloutWorldVec.project(camera);
    const dotX = (_calloutWorldVec.x * 0.5 + 0.5) * vpW;
    const dotY = (-_calloutWorldVec.y * 0.5 + 0.5) * vpH;
    const inView = _calloutWorldVec.z <= 1 && _calloutWorldVec.z >= -1 &&
      dotX >= -offMargin && dotX <= vpW + offMargin &&
      dotY >= -offMargin && dotY <= vpH + offMargin;
    if (!inView) {
      if (activeActionLabelEl._lastVis !== 'hidden') {
        activeActionLabelEl.style.visibility = 'hidden';
        activeActionLabelEl._lastVis = 'hidden';
      }
    } else {
      const sz = measureLabel(activeActionLabelEl, 140, 28);
      _calloutItems.push({
        el: activeActionLabelEl,
        idx: idxCounter++,
        category: 'action',
        dotX,
        dotY,
        w: sz.w,
        h: sz.h
      });
    }
  }

  if (!_calloutItems.length) {
    if (svg._lastMarkup !== '') {
      svg.innerHTML = '';
      svg._lastMarkup = '';
    }
    return;
  }

  for (let i = 0; i < _calloutItems.length; i++) {
    const el = _calloutItems[i].el;
    if (el._lastVis !== 'visible') {
      el.style.visibility = 'visible';
      el._lastVis = 'visible';
    }
  }

  // Compute 2D screen-space bounding box of selected mesh (no per-frame array allocations)
  let minX = Infinity;
  let maxX = -Infinity;
  if (activePinParent) {
    _calloutWorldBox.setFromObject(activePinParent);
    if (!_calloutWorldBox.isEmpty()) {
      const bMin = _calloutWorldBox.min;
      const bMax = _calloutWorldBox.max;
      for (let ix = 0; ix < 2; ix++) {
        const cx = ix === 0 ? bMin.x : bMax.x;
        for (let iy = 0; iy < 2; iy++) {
          const cy = iy === 0 ? bMin.y : bMax.y;
          for (let iz = 0; iz < 2; iz++) {
            _calloutBoxCorner.set(cx, cy, iz === 0 ? bMin.z : bMax.z).project(camera);
            if (_calloutBoxCorner.z <= 1 && _calloutBoxCorner.z >= -1) {
              const sx = (_calloutBoxCorner.x * 0.5 + 0.5) * vpW;
              if (sx < minX) minX = sx;
              if (sx > maxX) maxX = sx;
            }
          }
        }
      }
    }
  }
  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) {
    for (let i = 0; i < _calloutItems.length; i++) {
      const dx = _calloutItems[i].dotX;
      if (dx < minX) minX = dx;
      if (dx > maxX) maxX = dx;
    }
  }
  const centerX = (minX + maxX) * 0.5;
  const isMobileCallout = vpW <= 768;
  const margin = isMobileCallout ? 10 : 14;
  const topSafeBase = 68;
  const bottomSafeBase = vpH - 88;

  if (typeof window !== 'undefined' && window.__hoverDiag && window.__hoverDiagState) {
    window.__hoverDiagState.bcrCalls++;
  }
  const vpRect = viewport ? viewport.getBoundingClientRect() : { left: 0, top: 0 };
  const leftSafeEdge = margin;
  const rightSafeEdge = vpW - margin;
  let leftTopSafe = topSafeBase;
  let rightTopSafe = topSafeBase;
  const addTopObstacle = (id) => {
    const oEl = document.getElementById(id);
    if (!oEl || oEl.classList.contains('hidden')) return;
    const r = oEl.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    const oLeft = r.left - vpRect.left;
    const oRight = r.right - vpRect.left;
    const oBottom = r.bottom - vpRect.top + 10;
    if (oLeft < vpW * 0.5) leftTopSafe = Math.max(leftTopSafe, oBottom);
    if (oRight > vpW * 0.5) rightTopSafe = Math.max(rightTopSafe, oBottom);
  };
  addTopObstacle('hud-region-wrap');
  addTopObstacle('hud-top-right');
  addTopObstacle('floating-show-all-pill');
  const pinInfoRect = getInfoSheetLocalRect(vpRect);

  let activeForLayout = _calloutItems;
  if (_calloutItems.length > 24) {
    const priorityScore = (it) => {
      if (it.category === 'action') return 4;
      if (it.category === 'origin' || it.category === 'insertion') return 3;
      if (it.category === 'foramina') return 2;
      return 1;
    };
    const ranked = _calloutItems.slice().sort((a, b) => {
      const pDiff = priorityScore(b) - priorityScore(a);
      if (pDiff !== 0) return pDiff;
      const dA = Math.abs(a.dotX - centerX) + Math.abs(a.dotY - vpH * 0.5);
      const dB = Math.abs(b.dotX - centerX) + Math.abs(b.dotY - vpH * 0.5);
      return dA - dB;
    });
    const keepSet = new Set(ranked.slice(0, 24));
    for (let i = 0; i < _calloutItems.length; i++) {
      const it = _calloutItems[i];
      if (!keepSet.has(it) && it.el._lastVis !== 'hidden') {
        it.el.style.visibility = 'hidden';
        it.el._lastVis = 'hidden';
      }
    }
    activeForLayout = ranked.slice(0, 24);
  }

  let centerY = 0;
  for (let i = 0; i < activeForLayout.length; i++) {
    centerY += activeForLayout[i].dotY;
  }
  centerY = activeForLayout.length ? (centerY / activeForLayout.length) : (vpH * 0.5);
  const outOffset = isMobileCallout ? 36 : 58;

  for (let i = 0; i < activeForLayout.length; i++) {
    const it = activeForLayout[i];
    let dx = it.dotX - centerX;
    let dy = it.dotY - centerY;
    const len = Math.hypot(dx, dy);
    if (len < 1) {
      dx = it.dotX < centerX ? -1 : 1;
      dy = 0;
    } else {
      dx /= len;
      dy /= len;
    }
    const isLeft = dx < 0;
    it.side = isLeft ? 'left' : 'right';
    it.el._calloutSide = it.side;
    const px = it.dotX + dx * outOffset;
    const py = it.dotY + dy * (outOffset * 0.72);
    it.targetX = isLeft ? (px - it.w) : px;
    it.targetY = py - it.h * 0.5;
  }

  const clampOrganic = (it) => {
    const minY = it.side === 'left' ? leftTopSafe : rightTopSafe;
    const dockMaxY = getLiveDockSafeMaxY(vpRect, minY, bottomSafeBase, { gapY: 10 });
    const maxY = getBottomSheetSafeMaxY(pinInfoRect, minY, dockMaxY, vpW, vpH, { gapY: 10 });
    it.targetY = Math.max(minY, Math.min(maxY - it.h, it.targetY));
    const yTop = it.targetY;
    const yBot = it.targetY + it.h;
    const rowLeftSafe = getRowSafeLeftEdge(leftSafeEdge, rightSafeEdge, yTop, yBot, pinInfoRect, { gapX: DEFAULT_INFO_GAP_X });
    const rowRightSafe = getRowSafeRightEdge(leftSafeEdge, rightSafeEdge, yTop, yBot, pinInfoRect, { gapX: DEFAULT_INFO_GAP_X });
    const maxAllowedX = Math.max(rowLeftSafe, rowRightSafe - it.w);
    it.targetX = Math.max(rowLeftSafe, Math.min(maxAllowedX, it.targetX));
  };
  for (let i = 0; i < activeForLayout.length; i++) clampOrganic(activeForLayout[i]);

  const pinMinGap = isMobileCallout ? 3 : 4;
  for (let pass = 0; pass < 8; pass++) {
    let anyMoved = false;
    for (let i = 0; i < activeForLayout.length; i++) {
      const a = activeForLayout[i];
      for (let j = i + 1; j < activeForLayout.length; j++) {
        const b = activeForLayout[j];
        const cxDiff = (b.targetX + b.w * 0.5) - (a.targetX + a.w * 0.5);
        const cyDiff = (b.targetY + b.h * 0.5) - (a.targetY + a.h * 0.5);
        const ox = (a.w + b.w) * 0.5 + pinMinGap - Math.abs(cxDiff);
        const oy = (a.h + b.h) * 0.5 + pinMinGap - Math.abs(cyDiff);
        if (ox > 0 && oy > 0) {
          anyMoved = true;
          if (oy <= ox * 1.2) {
            const sy = cyDiff === 0 ? ((a.dotY <= b.dotY) ? 1 : -1) : Math.sign(cyDiff);
            a.targetY -= sy * oy * 0.5;
            b.targetY += sy * oy * 0.5;
          } else {
            const sx = cxDiff === 0 ? ((a.dotX <= b.dotX) ? 1 : -1) : Math.sign(cxDiff);
            a.targetX -= sx * ox * 0.5;
            b.targetX += sx * ox * 0.5;
          }
        }
      }
    }
    for (let i = 0; i < activeForLayout.length; i++) clampOrganic(activeForLayout[i]);
    if (!anyMoved) break;
  }

  for (let i = 0; i < activeForLayout.length; i++) {
    const it = activeForLayout[i];
    if (it.el._curX === undefined || it.el._curY === undefined) {
      it.el._curX = it.targetX;
      it.el._curY = it.targetY;
    } else {
      it.el._curX += (it.targetX - it.el._curX) * 0.35;
      it.el._curY += (it.targetY - it.el._curY) * 0.35;
    }
    const tfStr = `translate3d(${it.el._curX.toFixed(1)}px, ${it.el._curY.toFixed(1)}px, 0)`;
    if (it.el._lastTf !== tfStr) {
      it.el.style.transform = tfStr;
      it.el._lastTf = tfStr;
    }
  }

  _calloutSvgLines.length = 0;
  for (let i = 0; i < activeForLayout.length; i++) {
    const it = activeForLayout[i];
    const edgeX = it.side === 'left' ? it.el._curX + it.w : it.el._curX;
    const edgeY = it.el._curY + it.h * 0.5;
    const color = CALLOUT_LEADER_COLORS[it.category] || CALLOUT_LEADER_COLORS.other;
    _calloutSvgLines.push(
      `<line x1="${edgeX.toFixed(1)}" y1="${edgeY.toFixed(1)}" x2="${it.dotX.toFixed(1)}" y2="${it.dotY.toFixed(1)}" stroke="${color}" stroke-width="1" stroke-linecap="round" />`
    );
  }
  const nextMarkup = _calloutSvgLines.join('');
  if (svg._lastMarkup !== nextMarkup) {
    svg.innerHTML = nextMarkup;
    svg._lastMarkup = nextMarkup;
    if (typeof window !== 'undefined' && window.__hoverDiag && window.__hoverDiagState) {
      window.__hoverDiagState.svgLeaderUpdates++;
    }
  }
}
