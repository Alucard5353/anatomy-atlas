/**
 * src/ui.js — Pure UI interaction helpers (sheet state, axial slider wheel scrubbing, camera signature).
 * Zero circular imports.
 */

export function computeNextSliceWheelValue(currentValue, deltaY, min = 0, max = 100, step = 0.5) {
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) ? max : 100;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 0.5;
  const dir = Math.sign(deltaY);
  if (dir === 0) return Number(currentValue);
  const delta = dir > 0 ? -safeStep : safeStep;
  const rounded = Math.round((Number(currentValue) + delta) * 4) / 4;
  return Math.max(safeMin, Math.min(safeMax, rounded));
}

export function getCameraMatrixSignature(camera, extra = '') {
  if (!camera || !camera.matrixWorld || !camera.matrixWorld.elements) return extra;
  const e = camera.matrixWorld.elements;
  return `${e[0].toFixed(3)},${e[4].toFixed(3)},${e[5].toFixed(3)},${e[8].toFixed(3)},${e[9].toFixed(3)},${e[10].toFixed(3)},${e[12].toFixed(3)},${e[13].toFixed(3)},${e[14].toFixed(3)},${camera.zoom || 1}|${extra}`;
}

export function wireSliceSliderWheel(sliderEl, rowEl, isActiveFn, onScrubDone) {
  if (!sliderEl) return;
  const onWheel = (e) => {
    if (typeof isActiveFn === 'function' && !isActiveFn()) return;
    e.preventDefault();
    e.stopPropagation();
    const minVal = Number.isFinite(Number(sliderEl.min)) ? Number(sliderEl.min) : 0;
    const maxVal = Number.isFinite(Number(sliderEl.max)) ? Number(sliderEl.max) : 100;
    const stepVal = e.shiftKey ? 0.25 : 0.5;
    const cur = Number(sliderEl.value);
    const next = computeNextSliceWheelValue(cur, e.deltaY, minVal, maxVal, stepVal);
    if (next !== cur) {
      sliderEl.value = String(next);
      sliderEl.dispatchEvent(new Event('input', { bubbles: true }));
      if (typeof onScrubDone === 'function') onScrubDone();
    }
  };
  sliderEl.addEventListener('wheel', onWheel, { passive: false });
  if (rowEl) rowEl.addEventListener('wheel', onWheel, { passive: false });
}

export function setSheetExpandedState(sheetEl, expanded) {
  if (!sheetEl) return;
  sheetEl.classList.toggle('expanded', Boolean(expanded));
}

export function debounce(fn, delayMs = 120) {
  let timerId = 0;
  return (...args) => {
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(() => {
      timerId = 0;
      fn(...args);
    }, delayMs);
  };
}
