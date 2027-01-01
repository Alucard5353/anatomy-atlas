/**
 * src/state_snapshot.js — Safe URL-hash state snapshot serializer, parser,
 * clipboard link copier, and initial-load restore helper.
 * Zero circular imports; loaded natively as ESM.
 */

function roundNum(v, digits = 3) {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  const p = 10 ** digits;
  return Math.round(n * p) / p;
}

function parseVec3Param(str) {
  if (!str || typeof str !== 'string') return null;
  const parts = str.split(',').map((s) => Number(s.trim()));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return parts;
}

/**
 * Serializes current viewer state into a readable URL hash string (without leading '#').
 */
export function serializeStateSnapshot(state = {}) {
  const params = new URLSearchParams();
  if (Array.isArray(state.camPos) && state.camPos.length === 3) {
    const p = state.camPos.map((n) => roundNum(n, 3));
    if (p.every((n) => n !== null)) params.set('cam', p.join(','));
  }
  if (Array.isArray(state.camTarget) && state.camTarget.length === 3) {
    const t = state.camTarget.map((n) => roundNum(n, 3));
    if (t.every((n) => n !== null)) params.set('tgt', t.join(','));
  }
  if (Number.isFinite(state.zoom) && state.zoom > 0) {
    params.set('zoom', String(roundNum(state.zoom, 3)));
  }
  if (state.sliceAxis && ['off', 'x', 'y', 'z'].includes(state.sliceAxis)) {
    params.set('slice', state.sliceAxis);
    if (state.sliceAxis !== 'off' && Number.isFinite(state.slicePercent)) {
      params.set('spos', String(Math.max(0, Math.min(100, Math.round(state.slicePercent)))));
    }
  }
  if (state.sliceLabelsMode && ['all', 'simplified', 'off'].includes(state.sliceLabelsMode)) {
    params.set('slabels', state.sliceLabelsMode);
  }
  if (state.clipGhostMode && ['normal', 'clip', 'ghost', 'ghost+clip'].includes(state.clipGhostMode)) {
    params.set('mode', state.clipGhostMode);
  }
  if (state.selectedKey && typeof state.selectedKey === 'string') {
    params.set('sel', state.selectedKey);
  }
  if (state.courseTraceKey && typeof state.courseTraceKey === 'string') {
    params.set('trace', state.courseTraceKey);
  }
  if (state.layers && typeof state.layers === 'object') {
    const offLayers = Object.keys(state.layers).filter((k) => state.layers[k] === false).sort();
    const onLayers = Object.keys(state.layers).filter((k) => state.layers[k] === true).sort();
    if (offLayers.length) params.set('loff', offLayers.join(','));
    if (onLayers.length && offLayers.length) params.set('lon', onLayers.join(','));
  }
  return params.toString();
}

/**
 * Safely parses a URL hash string (with or without leading '#') into a validated snapshot object.
 * Returns null if the hash contains no recognized snapshot parameters.
 */
export function parseStateSnapshot(rawHash = '') {
  const cleaned = String(rawHash || '').replace(/^#/, '').trim();
  if (!cleaned) return null;
  let params;
  try {
    params = new URLSearchParams(cleaned);
  } catch (_) {
    return null;
  }

  const snap = {};
  let hasAny = false;

  const cam = parseVec3Param(params.get('cam'));
  if (cam) { snap.camPos = cam; hasAny = true; }

  const tgt = parseVec3Param(params.get('tgt'));
  if (tgt) { snap.camTarget = tgt; hasAny = true; }

  const zoomRaw = params.get('zoom');
  if (zoomRaw !== null) {
    const z = Number(zoomRaw);
    if (Number.isFinite(z) && z > 0.05 && z < 50) {
      snap.zoom = z;
      hasAny = true;
    }
  }

  const sliceAxis = params.get('slice');
  if (sliceAxis && ['off', 'x', 'y', 'z'].includes(sliceAxis)) {
    snap.sliceAxis = sliceAxis;
    hasAny = true;
  }

  const sposRaw = params.get('spos');
  if (sposRaw !== null) {
    const sp = Number(sposRaw);
    if (Number.isFinite(sp)) {
      snap.slicePercent = Math.max(0, Math.min(100, Math.round(sp)));
      hasAny = true;
    }
  }

  const slabels = params.get('slabels');
  if (slabels && ['all', 'simplified', 'off'].includes(slabels)) {
    snap.sliceLabelsMode = slabels;
    hasAny = true;
  }

  const mode = params.get('mode');
  if (mode && ['normal', 'clip', 'ghost', 'ghost+clip'].includes(mode)) {
    snap.clipGhostMode = mode;
    hasAny = true;
  }

  const sel = params.get('sel');
  if (sel && sel.trim()) {
    snap.selectedKey = sel.trim();
    hasAny = true;
  }

  const trace = params.get('trace');
  if (trace && trace.trim()) {
    snap.courseTraceKey = trace.trim();
    hasAny = true;
  }

  const loff = params.get('loff');
  const lon = params.get('lon');
  if (loff || lon) {
    snap.layers = {};
    if (loff) {
      loff.split(',').map((s) => s.trim()).filter(Boolean).forEach((k) => { snap.layers[k] = false; });
    }
    if (lon) {
      lon.split(',').map((s) => s.trim()).filter(Boolean).forEach((k) => { snap.layers[k] = true; });
    }
    hasAny = true;
  }

  return hasAny ? snap : null;
}

/**
 * Updates window.location.hash and copies the shareable URL to the clipboard.
 */
export async function copyStateSnapshotLink(state) {
  const hash = serializeStateSnapshot(state);
  const nextUrl = `${window.location.origin}${window.location.pathname}${window.location.search}${hash ? `#${hash}` : ''}`;
  try {
    if (window.history && typeof window.history.replaceState === 'function') {
      window.history.replaceState(null, '', hash ? `#${hash}` : window.location.pathname);
    } else {
      window.location.hash = hash;
    }
  } catch (_) {
    // Ignore history restrictions in sandboxed origins
  }
  let copied = false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(nextUrl);
      copied = true;
    }
  } catch (_) {
    // Fallback below
  }
  if (!copied) {
    try {
      const ta = document.createElement('textarea');
      ta.value = nextUrl;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      copied = Boolean(document.execCommand && document.execCommand('copy'));
      ta.remove();
    } catch (_) {
      copied = false;
    }
  }
  return { ok: true, copied, url: nextUrl, hash };
}
