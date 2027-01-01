/**
 * src/layout_assert.js — Lightweight dev/console layout & health assertion harness.
 * Exposed as window.__anatomyAssertLayout().
 */
import {
  computeSafeViewportEdges,
  getInfoSheetLocalRect,
  DEFAULT_INFO_GAP_X,
  DEFAULT_INFO_GAP_Y
} from './overlay_bounds.js';

function isActuallyVisible(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.classList.contains('hidden')) return false;
  const st = window.getComputedStyle(el);
  if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
  const r = el.getBoundingClientRect();
  return r.width > 1 && r.height > 1;
}

function rectsOverlap(a, b, tol = 1.5) {
  return (
    a.left < b.right - tol &&
    a.right > b.left + tol &&
    a.top < b.bottom - tol &&
    a.bottom > b.top + tol
  );
}

function collectVisible(selector, vpRect) {
  const els = Array.from(document.querySelectorAll(selector));
  const out = [];
  for (let i = 0; i < els.length; i++) {
    const el = els[i];
    if (!isActuallyVisible(el)) continue;
    const r = el.getBoundingClientRect();
    out.push({
      el,
      text: (el.textContent || '').trim().slice(0, 48),
      left: r.left - vpRect.left,
      right: r.right - vpRect.left,
      top: r.top - vpRect.top,
      bottom: r.bottom - vpRect.top,
      width: r.width,
      height: r.height
    });
  }
  return out;
}

export function runLayoutAssertions(opts = {}) {
  const vpEl = document.getElementById('viewport') || document.body;
  const vpRect = vpEl.getBoundingClientRect();
  const vpW = vpRect.width || window.innerWidth;
  const vpH = vpRect.height || window.innerHeight;
  const { leftEdge, rightEdge } = computeSafeViewportEdges(vpW, vpH, { edgeMargin: opts.edgeMargin ?? 12 });
  const infoRect = getInfoSheetLocalRect(vpRect);

  const sliceChips = collectVisible('.slice-hit-chip:not(.slice-more-pill)', vpRect);
  const morePills = collectVisible('.slice-more-pill', vpRect);
  const courseChips = collectVisible('.course-trace-chip', vpRect);
  const pinLabels = collectVisible('.pin-label', vpRect);

  const groups = [
    { name: 'slice', items: sliceChips },
    { name: 'course', items: courseChips },
    { name: 'pin', items: pinLabels }
  ];

  const overlaps = [];
  const clipped = [];
  const infoSheetCollisions = [];
  const morePillCollisions = [];

  for (const g of groups) {
    for (let i = 0; i < g.items.length; i++) {
      const a = g.items[i];
      if (a.left < leftEdge - 2 || a.right > rightEdge + 2) {
        clipped.push({ group: g.name, text: a.text, left: Number(a.left.toFixed(1)), right: Number(a.right.toFixed(1)), bounds: [leftEdge, rightEdge] });
      }
      if (infoRect) {
        const yOverlap = a.bottom > infoRect.top - 2 && a.top < infoRect.bottom + 2;
        const xOverlap = a.right > infoRect.left + 2 && a.left < infoRect.right - 2;
        if (yOverlap && xOverlap) {
          infoSheetCollisions.push({ group: g.name, text: a.text, rect: [a.left, a.top, a.right, a.bottom].map((n) => Number(n.toFixed(1))) });
        }
      }
      for (let j = i + 1; j < g.items.length; j++) {
        const b = g.items[j];
        if (rectsOverlap(a, b, 1.5)) {
          overlaps.push({ group: g.name, a: a.text, b: b.text });
        }
      }
    }
  }

  for (let i = 0; i < morePills.length; i++) {
    const m = morePills[i];
    for (let j = 0; j < sliceChips.length; j++) {
      if (rectsOverlap(m, sliceChips[j], 1.5)) {
        morePillCollisions.push({ type: 'slice-chip', more: m.text, chip: sliceChips[j].text });
      }
    }
    if (infoRect && rectsOverlap(m, infoRect, 1.5)) {
      morePillCollisions.push({ type: 'info-sheet', more: m.text });
    }
  }

  // GLB / SW resource health check
  const glbEntries = (typeof performance !== 'undefined' && performance.getEntriesByType)
    ? performance.getEntriesByType('resource').filter((e) => /whole_body_draco\.glb/i.test(e.name))
    : [];
  const glbStatus = {
    entries: glbEntries.length,
    abortedOrEmpty: glbEntries.filter((e) => (e.transferSize === 0 && e.decodedBodySize === 0 && e.duration > 0)).length,
    lastDurationMs: glbEntries.length ? Math.round(glbEntries[glbEntries.length - 1].duration) : null
  };
  const swStatus = {
    supported: typeof navigator !== 'undefined' && 'serviceWorker' in navigator,
    controlled: Boolean(typeof navigator !== 'undefined' && navigator.serviceWorker?.controller)
  };

  const ok = (
    overlaps.length === 0 &&
    clipped.length === 0 &&
    infoSheetCollisions.length === 0 &&
    morePillCollisions.length === 0 &&
    glbStatus.abortedOrEmpty === 0
  );

  return {
    ok,
    viewport: { width: Math.round(vpW), height: Math.round(vpH), safeX: [leftEdge, rightEdge] },
    counts: {
      sliceChips: sliceChips.length,
      morePills: morePills.length,
      courseChips: courseChips.length,
      pinLabels: pinLabels.length
    },
    infoSheetOpen: Boolean(infoRect),
    infoGap: { x: DEFAULT_INFO_GAP_X, y: DEFAULT_INFO_GAP_Y },
    overlaps,
    clipped,
    infoSheetCollisions,
    morePillCollisions,
    glbStatus,
    swStatus
  };
}
