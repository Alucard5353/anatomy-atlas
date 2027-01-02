/**
 * src/overlay_bounds.js — Pure shared viewport margin, column width, Y-band
 * #floating-info-sheet avoidance, label normalization/deduplication, and
 * collision-free vertical row-pitch relaxation helpers.
 * Zero circular imports; loaded natively as ESM.
 */

export const DEFAULT_EDGE_MARGIN = 12;
export const DEFAULT_TOP_SAFE = 68;
export const DEFAULT_BOT_SAFE_OFFSET = 88;
export const DEFAULT_ROW_GAP = 6;
export const DEFAULT_INFO_GAP_X = 14;
export const DEFAULT_INFO_GAP_Y = 12;

/**
 * Returns safe horizontal/vertical viewport edges clamped inside [margin, vpW - margin].
 */
export function computeSafeViewportEdges(vpW, vpH, opts = {}) {
  const edgeMargin = opts.edgeMargin ?? DEFAULT_EDGE_MARGIN;
  const topSafe = opts.topSafe ?? DEFAULT_TOP_SAFE;
  const isPhoneLayout = (typeof document !== 'undefined' && document.body?.dataset?.layout === 'phone') || (vpW > 0 && vpW <= 600);
  const defaultBotOffset = isPhoneLayout ? 104 : DEFAULT_BOT_SAFE_OFFSET;
  const botOffset = opts.botOffset ?? defaultBotOffset;
  const leftEdge = edgeMargin;
  const rightEdge = Math.max(leftEdge + (opts.minSpan ?? 160), vpW - edgeMargin);
  const botSafe = Math.max(topSafe + 80, vpH - botOffset);
  return { leftEdge, rightEdge, topSafe, botSafe };
}

/**
 * Computes a clamped column max-width honoring available horizontal space and ellipsis rules.
 */
export function computeColumnMaxWidth(availWidth, vpW, opts = {}) {
  const minW = opts.minW ?? 80;
  const absMaxW = opts.maxW ?? 220;
  const vpFrac = opts.vpFrac ?? 0.28;
  const cap = Math.max(minW, Math.min(absMaxW, Math.floor(vpW * vpFrac)));
  return Math.max(minW, Math.min(cap, Math.floor(availWidth)));
}

/**
 * Computes strict horizontal column bounds for a Trace Course callout side
 * so left-side pills never cross right of center and right-side pills never cross left of center.
 * On narrow viewports (<= 600px), caps maxW to at most floor(vpW * 0.5 - 22).
 */
export function computeCourseSideBudget(leftEdge, rightEdge, isLeft, opts = {}) {
  const minW = opts.minW ?? 40;
  const centerHalfGap = opts.centerHalfGap ?? 8;
  const centerX = (leftEdge + rightEdge) * 0.5;
  const vpW = opts.vpW ?? 0;
  const isNarrow = opts.isNarrow ?? (vpW > 0 && vpW <= 600);
  const rawMinX = isLeft ? leftEdge : Math.ceil(centerX + centerHalfGap);
  const rawMaxX = isLeft ? Math.floor(centerX - centerHalfGap) : rightEdge;
  const spanW = Math.max(minW, Math.floor(rawMaxX - rawMinX));
  const narrowCap = (isNarrow && vpW > 0) ? Math.max(minW, Math.floor(vpW * 0.5 - 22)) : spanW;
  const maxW = Math.max(minW, Math.min(spanW, narrowCap));
  return {
    minX: rawMinX,
    maxX: rawMaxX,
    maxW,
    centerX
  };
}

/**
 * Recomputes the bottom safe Y bound (`maxY`) from a live `#floating-info-sheet` rect
 * when the sheet acts as a bottom drawer (or on narrow viewports <= 600px).
 */
export function getBottomSheetSafeMaxY(infoRect, topSafe, botSafe, vpW, vpH, opts = {}) {
  if (!infoRect) return botSafe;
  const gapY = opts.gapY ?? 10;
  const minUsableH = opts.minUsableH ?? 40;
  const sheetW = infoRect.right - infoRect.left;
  const isNarrow = vpW > 0 && vpW <= 600;
  const isBottomDrawer = isNarrow || (vpW > 0 && sheetW >= vpW * 0.55 && infoRect.bottom >= vpH - 120);
  if (!isBottomDrawer) return botSafe;
  return Math.max(topSafe + minUsableH, Math.min(botSafe, Math.floor(infoRect.top - gapY)));
}

/**
 * Computes the safe bottom Y bound (`maxY`) above the live floating bottom dock (`#mobile-controls-pills`).
 */
export function getLiveDockSafeMaxY(overlayRect, topSafe, botSafe, opts = {}) {
  if (typeof document === 'undefined') return botSafe;
  const dockEl = document.getElementById('mobile-controls-pills');
  if (!dockEl || dockEl.classList.contains('hidden')) return botSafe;
  const r = dockEl.getBoundingClientRect();
  if (r.width <= 20 || r.height <= 12) return botSafe;
  const gapY = opts.gapY ?? 10;
  const minUsableH = opts.minUsableH ?? 40;
  const oy = overlayRect ? overlayRect.top : 0;
  return Math.max(topSafe + minUsableH, Math.min(botSafe, Math.floor(r.top - oy - gapY)));
}

/**
 * Strips repeated/nested parenthetical suffixes and collapses whitespace.
 * Optional maxChars applies trailing ellipsis truncation when exceeded.
 */
export function normalizeOverlayLabel(raw, opts = {}) {
  let s = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  const maxInnerLen = opts.maxInnerLen ?? 26;
  const maxChars = opts.maxChars ?? 0;
  const stripStars = (v) => String(v || '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  for (let pass = 0; pass < 2; pass++) {
    s = s.replace(/\s*\(([^()]*)\)\s*\(([^()]*\([^()]*\)[^()]*)\)\s*$/g, (full, p1, p2) => (
      stripStars(p2).includes(stripStars(p1)) ? ` (${p1.trim()})` : full
    ));
  }
  const seen = new Set();
  const base = stripStars(s.replace(/\s*\([^)]*\)/g, ''));
  s = s.replace(/\s*\(([^)]*)\)/g, (full, inner) => {
    const ni = stripStars(inner);
    if (!ni || ni === base || base.includes(ni) || seen.has(ni)) return '';
    if (ni.length > maxInnerLen && base.length >= 6) return '';
    seen.add(ni);
    return ` (${inner.replace(/\*+/g, '').trim()})`;
  }).replace(/\s+/g, ' ').trim();
  if (maxChars > 0 && s.length > maxChars) {
    s = `${s.slice(0, maxChars - 1).trimEnd()}…`;
  }
  return s;
}

/**
 * Deduplicates an array of overlay items by normalized label text.
 * Uses pickBetter(prev, next) to decide which duplicate to retain (defaults to keeping first).
 */
export function dedupeItemsByNormalizedLabel(items, labelGetter, pickBetter) {
  if (!Array.isArray(items) || !items.length) return [];
  const byNorm = new Map();
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const raw = typeof labelGetter === 'function' ? labelGetter(it) : (it?.name || it?.label || it?.key || '');
    const norm = normalizeOverlayLabel(raw).toLowerCase();
    if (!norm) continue;
    const prev = byNorm.get(norm);
    if (!prev) {
      byNorm.set(norm, it);
    } else if (typeof pickBetter === 'function' && pickBetter(prev, it)) {
      byNorm.set(norm, it);
    }
  }
  return Array.from(byNorm.values());
}

/**
 * Reads the active #floating-info-sheet (or provided rect) in overlay-local coordinates.
 * Returns null if hidden or degenerate.
 */
export function getInfoSheetLocalRect(overlayRect, infoEl = null) {
  const el = infoEl || (typeof document !== 'undefined' ? document.getElementById('floating-info-sheet') : null);
  if (!el || el.classList.contains('hidden')) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 20 || r.height <= 20) return null;
  const ox = overlayRect ? overlayRect.left : 0;
  const oy = overlayRect ? overlayRect.top : 0;
  return {
    left: r.left - ox,
    right: r.right - ox,
    top: r.top - oy,
    bottom: r.bottom - oy
  };
}

/**
 * Computes effective Y-band exclusion for left/right columns given an open info sheet rect.
 * Only restricts the side(s) whose horizontal range overlaps the sheet, leaving rows ABOVE
 * the sheet's top edge (minus gapY) fully usable.
 */
export function getInfoSheetColumnBottoms(infoRect, leftAnchorX, leftEdge, rightAnchorX, rightEdge, topSafe, botSafe, opts = {}) {
  const gapY = opts.gapY ?? DEFAULT_INFO_GAP_Y;
  const minUsableH = opts.minUsableH ?? 40;
  let leftBot = botSafe;
  let rightBot = botSafe;
  if (!infoRect) return { leftBot, rightBot };
  const safeAbove = Math.max(topSafe + minUsableH, Math.min(botSafe, infoRect.top - gapY));
  if (infoRect.left < leftAnchorX && infoRect.right > leftEdge) {
    leftBot = safeAbove;
  }
  if (infoRect.right > rightAnchorX && infoRect.left < rightEdge) {
    rightBot = safeAbove;
  }
  return { leftBot, rightBot };
}

/**
 * Resolves the safe horizontal left boundary for a single row [yTop, yBot] on the left column
 * when #floating-info-sheet is open. Rows completely above or below the sheet keep baseLeftEdge;
 * rows vertically overlapping the sheet shift past infoRect.right + gapX.
 */
export function getRowSafeLeftEdge(baseLeftEdge, rightEdge, yTop, yBot, infoRect, opts = {}) {
  if (!infoRect) return baseLeftEdge;
  const gapX = opts.gapX ?? DEFAULT_INFO_GAP_X;
  const gapY = opts.gapY ?? DEFAULT_INFO_GAP_Y;
  const minRemainingW = opts.minRemainingW ?? 140;
  const overlapsY = yBot > (infoRect.top - gapY) && yTop < (infoRect.bottom + gapY);
  if (!overlapsY) return baseLeftEdge;
  if (infoRect.left < (baseLeftEdge + rightEdge) * 0.5 && infoRect.right > baseLeftEdge && infoRect.right < rightEdge - minRemainingW) {
    return Math.max(baseLeftEdge, Math.ceil(infoRect.right + gapX));
  }
  return baseLeftEdge;
}

/**
 * Symmetric companion to getRowSafeLeftEdge: resolves the safe horizontal right boundary
 * for a single row [yTop, yBot] when #floating-info-sheet sits on the right side of the viewport.
 */
export function getRowSafeRightEdge(leftEdge, baseRightEdge, yTop, yBot, infoRect, opts = {}) {
  if (!infoRect) return baseRightEdge;
  const gapX = opts.gapX ?? DEFAULT_INFO_GAP_X;
  const gapY = opts.gapY ?? DEFAULT_INFO_GAP_Y;
  const minRemainingW = opts.minRemainingW ?? 140;
  const overlapsY = yBot > (infoRect.top - gapY) && yTop < (infoRect.bottom + gapY);
  if (!overlapsY) return baseRightEdge;
  if (infoRect.right > (leftEdge + baseRightEdge) * 0.5 && infoRect.left < baseRightEdge && infoRect.left > leftEdge + minRemainingW) {
    return Math.min(baseRightEdge, Math.floor(infoRect.left - gapX));
  }
  return baseRightEdge;
}

/**
 * Collision-free forward + backward vertical row-pitch relaxation.
 * Operates in-place on items with { y, h } (or { chipCenterY, chipH } when mode === 'center').
 * Reserves `overflowReserveH` (+ rowGap) at the bottom for a "+N more" slot when specified.
 */
export function relaxVerticalColumn(items, topSafe, botSafe, opts = {}) {
  if (!Array.isArray(items) || !items.length) return botSafe;
  const rowGap = opts.rowGap ?? DEFAULT_ROW_GAP;
  const overflowReserveH = opts.overflowReserveH ?? 0;
  const mode = opts.mode || 'top'; // 'top' uses { y, h }; 'center' uses { chipCenterY, chipH }
  const getGap = typeof opts.getGap === 'function' ? opts.getGap : () => rowGap;

  const effectiveBot = overflowReserveH > 0
    ? Math.max(topSafe + 30, botSafe - overflowReserveH - rowGap)
    : botSafe;

  if (mode === 'center') {
    for (let i = 0; i < items.length; i++) {
      const r = items[i];
      const halfH = r.chipH * 0.5;
      const minC = topSafe + halfH;
      if (r.chipCenterY < minC) r.chipCenterY = minC;
      if (i > 0) {
        const prev = items[i - 1];
        const reqC = prev.chipCenterY + prev.chipH * 0.5 + rowGap + halfH;
        if (r.chipCenterY < reqC) r.chipCenterY = reqC;
      }
    }
    for (let i = items.length - 1; i >= 0; i--) {
      const r = items[i];
      const halfH = r.chipH * 0.5;
      const maxC = effectiveBot - halfH;
      if (r.chipCenterY > maxC) r.chipCenterY = maxC;
      if (i < items.length - 1) {
        const next = items[i + 1];
        const limC = next.chipCenterY - next.chipH * 0.5 - rowGap - halfH;
        if (r.chipCenterY > limC) r.chipCenterY = limC;
      }
    }
    for (let i = 0; i < items.length; i++) {
      const r = items[i];
      const halfH = r.chipH * 0.5;
      if (r.chipCenterY < topSafe + halfH) r.chipCenterY = topSafe + halfH;
      if (i > 0) {
        const prev = items[i - 1];
        const gap = getGap(prev, r);
        const minAllowed = prev.chipCenterY + prev.chipH * 0.5 + gap + halfH;
        if (r.chipCenterY < minAllowed) r.chipCenterY = minAllowed;
      }
    }
    return effectiveBot;
  }

  // 'top' mode: items use { y, h }
  for (let i = 0; i < items.length; i++) {
    const r = items[i];
    if (r.y < topSafe) r.y = topSafe;
    if (i > 0) {
      const prev = items[i - 1];
      const minY = prev.y + prev.h + rowGap;
      if (r.y < minY) r.y = minY;
    }
  }
  for (let i = items.length - 1; i >= 0; i--) {
    const r = items[i];
    const maxY = effectiveBot - r.h;
    if (r.y > maxY) r.y = maxY;
    if (i < items.length - 1) {
      const next = items[i + 1];
      const limY = next.y - rowGap - r.h;
      if (r.y > limY) r.y = limY;
    }
  }
  for (let i = 0; i < items.length; i++) {
    const r = items[i];
    if (r.y < topSafe) r.y = topSafe;
    if (i > 0) {
      const prev = items[i - 1];
      const gap = getGap(prev, r);
      const minY = prev.y + prev.h + gap;
      if (r.y < minY) r.y = minY;
    }
  }
  return effectiveBot;
}
