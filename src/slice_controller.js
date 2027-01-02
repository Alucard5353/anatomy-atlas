/**
 * src/slice_controller.js — CT cross-section slice controller, overlay pool,
 * collapsible group persistence, bounds cache, leader-line sync, and camera orientation
 * extracted verbatim from app.js (zero behavior changes).
 */
import {
  sampleClosestVertexToPlane as _sampleClosestVertexToPlaneImpl,
  buildSliceMeshBoundsCache as _buildSliceMeshBoundsCacheImpl,
  filterSimplifiedSliceCol as _filterSimplifiedSliceColImpl,
  dedupeSliceCol as _dedupeSliceColImpl
} from './slice_mode.js';
import { syncSliceLeaderLines as _syncSliceLeaderLinesImpl } from './labels.js';
import {
  exitSliceBlindPinQuiz,
  isSliceBlindPinQuizActive,
  syncSliceBlindPinMask
} from './slice_quiz.js';

export function initSliceController(ctx) {
  const {
    THREE,
    camera,
    renderer,
    meshMap,
    SYSTEM_CONFIG,
    SLICE_LABEL_TEXT,
    SLICE_LABEL_I18N_KEY,
    loadJSONStorage,
    getState,
    setState,
    getDom,
    tUI,
    getDisplayName,
    resolveLocalizedPartName,
    getSystemIdForEntry,
    formatCapitalized,
    getActiveRegionsWorldBounds,
    selectExploreStructure,
    setAppMode,
    refreshExploreHighlights,
    rebuildPinsForSelectedBone,
    renderExploreCard,
    showFloatingInfoSheet,
    updateHoverTooltip,
    requestRender,
    setCameraLerpGoals
  } = ctx;

  let _prevSliceAxis = 'off';
  let _sliceMeshBounds = [];
  let _sliceOverlayEl = null;
  let _sliceLeftColEl = null;
  let _sliceRightColEl = null;
  let _sliceLastSetKey = '';
  let _sliceActiveItems = [];
  let _sliceLastPlaneVal = 0;

  const CT_COLLAPSE_STORAGE_KEY = 'anatomy_ct_group_collapse_v1';
  const _savedCtCollapseState = loadJSONStorage(CT_COLLAPSE_STORAGE_KEY, {});
  const _ctCollapsedGroups = new Set(Array.isArray(_savedCtCollapseState.collapsed) ? _savedCtCollapseState.collapsed : []);
  const _ctExpandedGroups = new Set(Array.isArray(_savedCtCollapseState.expanded) ? _savedCtCollapseState.expanded : []);

  function saveCtCollapseState() {
    try {
      localStorage.setItem(CT_COLLAPSE_STORAGE_KEY, JSON.stringify({
        collapsed: Array.from(_ctCollapsedGroups),
        expanded: Array.from(_ctExpandedGroups)
      }));
    } catch {}
  }

  const _slicePoolItems = [];
  let _sliceSvgEl = null;
  const _sliceTmpBox = new THREE.Box3();
  const _sliceTmpCenter = new THREE.Vector3();
  const _sliceOrientSizeVec = new THREE.Vector3();
  const _sliceOrientDirVec = new THREE.Vector3();
  const _sliceOrientTargetScratch = new THREE.Vector3();
  const _sliceOrientCamScratch = new THREE.Vector3();

  const SLICE_PRIORITY = {
    cardiovascular: 100, respiratory: 95, digestive: 90, urinary: 85,
    endocrine: 80, gland: 78, sense: 75, vessel: 72, nerve: 68,
    bone: 58, muscle: 48, teeth: 30
  };

  function syncSliceLabelsCycleBtn() {
    const dom = getDom();
    const btn = dom.sliceLabelsCycleBtn;
    if (!btn) return;
    const { sliceLabelsMode } = getState();
    btn.dataset.labelMode = sliceLabelsMode;
    const i18nKey = SLICE_LABEL_I18N_KEY[sliceLabelsMode] || 'sliceLabelsSimplified';
    const localized = tUI(i18nKey);
    const label = (localized && localized !== i18nKey) ? localized : (SLICE_LABEL_TEXT[sliceLabelsMode] || 'Labels: Simplified');
    const txtEl = btn.querySelector('.slice-mode-txt');
    if (txtEl) txtEl.textContent = label;
    else btn.textContent = label;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('aria-pressed', String(sliceLabelsMode !== 'off'));
  }

  function getSliceCategoryColor(sys, key, mesh) {
    const hex = mesh?.userData?.baseColor;
    if (typeof hex === 'number' && Number.isFinite(hex)) {
      return `#${hex.toString(16).padStart(6, '0')}`;
    }
    const cfg = SYSTEM_CONFIG ? SYSTEM_CONFIG[sys] : null;
    if (cfg?.swatch) return cfg.swatch;
    if (typeof cfg?.color === 'number') {
      return `#${cfg.color.toString(16).padStart(6, '0')}`;
    }
    return '#38bdf8';
  }

  function stripOverlayLatinSuffix(text) {
    const { langMode } = getState();
    if (langMode === 'la') return text;
    const s = String(text || '').trim();
    if (langMode !== 'both') return s;
    return s.replace(/\s*\((?!(?:CN\s*[IVX]+|[CTLMV]\d{1,2}|B[IVX+]+|[IVX]+|\d+)$)[^()]{4,}\)\s*$/i, '').trim();
  }

  function formatSliceLabelName(key) {
    const { partsData, uiLang, langMode } = getState();
    const entry = partsData[key];
    let raw = null;
    // Always pull CT pill names in the active UI language (unless Latin nomenclature mode is explicitly selected)
    if (langMode !== 'la' && (uiLang === 'ru' || uiLang === 'ar' || uiLang === 'es') && typeof resolveLocalizedPartName === 'function') {
      raw = resolveLocalizedPartName(key, entry, uiLang);
    }
    if (!raw) {
      raw = (typeof getDisplayName === 'function')
        ? getDisplayName(key)
        : (entry?.answers?.en?.[0] || key);
    }
    const cleaned = stripOverlayLatinSuffix(
      String(raw || '')
        .replace(/\.(l|r|g)$/i, '')
        .replace(/\*+$/g, '')
        .replace(/[_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    );
    const isLatinScript = /^[A-Za-z0-9\s\-(),.'/+]+$/.test(cleaned);
    return isLatinScript ? formatCapitalized(cleaned || key) : (cleaned || key);
  }

  function ensureSliceOverlayEl() {
    if (_sliceOverlayEl) return _sliceOverlayEl;
    const dom = getDom();
    const host = dom.viewport || document.body;
    const el = document.createElement('div');
    el.id = 'slice-callout-layer';
    el.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:22;overflow:hidden;display:none;';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;';
    el.appendChild(svg);

    const onColScroll = () => {
      if (getState().sliceAxis !== 'off' && _sliceActiveItems.length) {
        syncSliceLeaderLines(_sliceLastPlaneVal);
      }
    };
    const leftCol = document.createElement('div');
    leftCol.className = 'slice-side-col left';
    leftCol.addEventListener('scroll', onColScroll, { passive: true });
    el.appendChild(leftCol);

    const rightCol = document.createElement('div');
    rightCol.className = 'slice-side-col right';
    rightCol.addEventListener('scroll', onColScroll, { passive: true });
    el.appendChild(rightCol);

    host.appendChild(el);
    _sliceSvgEl = svg;
    _sliceLeftColEl = leftCol;
    _sliceRightColEl = rightCol;
    _sliceOverlayEl = el;
    return el;
  }

  function _sampleClosestVertexToPlane(mesh, axis, planeVal, key) {
    return _sampleClosestVertexToPlaneImpl(mesh, axis, planeVal, key, _sliceOrientDirVec);
  }

  function buildSliceMeshBoundsCache() {
    const st = getState();
    _sliceMeshBounds = _buildSliceMeshBoundsCacheImpl({
      skullRoot: st.skullRoot,
      meshMap,
      hiddenKeys: st.hiddenKeys,
      partsData: st.partsData,
      getSystemIdForEntry,
      formatSliceLabelName,
      getSliceCategoryColor,
      slicePriority: SLICE_PRIORITY,
      tmpBox: _sliceTmpBox,
      tmpCenter: _sliceTmpCenter
    });
  }

  function hideSliceOverlay() {
    if (_sliceOverlayEl) _sliceOverlayEl.style.display = 'none';
    _sliceLastSetKey = '';
  }

  function syncSliceLeaderLines(planeVal) {
    const st = getState();
    _syncSliceLeaderLinesImpl(planeVal, {
      sliceOverlayEl: _sliceOverlayEl,
      sliceSvgEl: _sliceSvgEl,
      sliceLeftColEl: _sliceLeftColEl,
      sliceRightColEl: _sliceRightColEl,
      sliceActiveItems: _sliceActiveItems,
      slicePoolItems: _slicePoolItems,
      sliceAxis: st.sliceAxis,
      slicePlane: st.sliceAxis !== 'off' ? st.slicePlane : null,
      surgicalClipPlanes: (st.activeSurgicalRegionId && st.surgicalViewMode !== 'normal' && Array.isArray(st.surgicalClipPlanes) && st.surgicalClipPlanes.length)
        ? st.surgicalClipPlanes
        : null,
      abdomenClipPlane: (st.abdomenGridActive && st.abdomenClipPlane) ? st.abdomenClipPlane : null,
      sliceLastSetKey: _sliceLastSetKey,
      getSliceLastPlaneVal: () => _sliceLastPlaneVal,
      getSliceAxis: () => getState().sliceAxis,
      onResync: syncSliceLeaderLines,
      camera,
      cachedVpW: st.cachedVpW,
      cachedVpH: st.cachedVpH,
      uiLang: st.uiLang || 'en',
      langMode: st.langMode || 'en',
      collapsedGroups: _ctCollapsedGroups,
      expandedGroups: _ctExpandedGroups,
      onCollapseStateChange: saveCtCollapseState
    });
  }

  function updateSliceCalloutOverlay(planeVal) {
    const st = getState();
    const regionActive = typeof st.activeSurgicalRegionId === 'string' && st.activeSurgicalRegionId.length > 0;
    const isolationActive = Boolean(st.isolatedKey || (st.isolatedKeys && st.isolatedKeys.size > 0));
    if (st.sliceAxis === 'off' || !_sliceMeshBounds.length || st.sliceLabelsMode === 'off' || regionActive || isolationActive) {
      if (_sliceOverlayEl) _sliceOverlayEl._lastLayoutSig = '';
      hideSliceOverlay();
      return;
    }
    const overlay = ensureSliceOverlayEl();
    overlay.style.display = 'block';
    _sliceLastPlaneVal = planeVal;
    const minKey = st.sliceAxis === 'x' ? 'minX' : st.sliceAxis === 'y' ? 'minY' : 'minZ';
    const maxKey = st.sliceAxis === 'x' ? 'maxX' : st.sliceAxis === 'y' ? 'maxY' : 'maxZ';

    const sMin = st.sceneWorldBounds.min;
    const sMax = st.sceneWorldBounds.max;
    const midX = (sMin.x + sMax.x) * 0.5;
    const midZ = (sMin.z + sMax.z) * 0.5;

    const leftCol = [];
    const rightCol = [];
    for (let i = 0; i < _sliceMeshBounds.length; i++) {
      const b = _sliceMeshBounds[i];
      if (b[minKey] > planeVal || b[maxKey] < planeVal) continue;
      const planeAnchor = _sampleClosestVertexToPlane(b.mesh, st.sliceAxis, planeVal, b.key);
      if (!planeAnchor) continue;
      const isLeft = st.sliceAxis === 'x' ? (planeAnchor.z >= midZ) : (planeAnchor.x <= midX);
      const dx = Math.max(0.001, b.maxX - b.minX);
      const dy = Math.max(0.001, b.maxY - b.minY);
      const dz = Math.max(0.001, b.maxZ - b.minZ);
      const vol = dx * dy * dz;
      const item = {
        key: b.key,
        name: formatSliceLabelName(b.key),
        enName: b.enName || b.name,
        sys: b.sys,
        group: b.group || 'other',
        groupOrder: b.groupOrder ?? 99,
        color: b.color,
        prio: b.prio || 20,
        vol,
        cx: planeAnchor.x,
        cy: planeAnchor.y,
        cz: planeAnchor.z,
        side: isLeft ? 'left' : 'right',
        sortVal: st.sliceAxis === 'y' ? -planeAnchor.z : -planeAnchor.y
      };
      if (isLeft) leftCol.push(item);
      else rightCol.push(item);
    }

    const dedupedLeft = _dedupeSliceColImpl(leftCol);
    const dedupedRight = _dedupeSliceColImpl(rightCol);
    const finalLeft = st.sliceLabelsMode === 'simplified' ? _filterSimplifiedSliceColImpl(dedupedLeft) : dedupedLeft;
    const finalRight = st.sliceLabelsMode === 'simplified' ? _filterSimplifiedSliceColImpl(dedupedRight) : dedupedRight;

    const cmp = (a, b) => (a.sortVal - b.sortVal) || a.name.localeCompare(b.name);
    finalLeft.sort(cmp);
    finalRight.sort(cmp);

    const allItems = finalLeft.concat(finalRight);
    const nextSetKey = `${st.sliceAxis}|${st.sliceLabelsMode}|${st.langMode || ''}|${st.uiLang || ''}|${allItems.map((it) => `${it.side[0]}:${it.key}`).join(',')}`;

    if (nextSetKey !== _sliceLastSetKey) {
      _sliceLastSetKey = nextSetKey;
      _sliceActiveItems = allItems;
      while (_slicePoolItems.length < allItems.length) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('class', 'slice-leader-line');
        line.setAttribute('stroke-linecap', 'round');
        if (_sliceSvgEl) _sliceSvgEl.appendChild(line);

        const dot = document.createElement('span');
        dot.className = 'slice-hit-dot';
        overlay.appendChild(dot);

        const pill = document.createElement('div');
        pill.className = 'slice-hit-chip';
        pill.setAttribute('dir', 'auto');
        const setPoolHover = (active) => {
          overlay.classList.remove('has-hover', 'has-hovered-label');
          for (let j = 0; j < _slicePoolItems.length; j++) {
            const p = _slicePoolItems[j];
            p.line.classList.remove('is-hover-active', 'is-hovered');
            p.dot.classList.remove('is-hover-active', 'is-hovered');
            p.pill.classList.remove('is-hover-active', 'is-hovered');
          }
          if (!active) return;
          line.classList.add('is-hover-active', 'is-hovered');
          dot.classList.add('is-hover-active', 'is-hovered');
          pill.classList.add('is-hover-active', 'is-hovered');
          overlay.classList.add('has-hover', 'has-hovered-label');
          if (_sliceSvgEl) _sliceSvgEl.appendChild(line);
        };
        pill.addEventListener('pointerenter', () => setPoolHover(true));
        pill.addEventListener('pointerleave', () => setPoolHover(false));
        dot.addEventListener('pointerenter', () => setPoolHover(true));
        dot.addEventListener('pointerleave', () => setPoolHover(false));
        let downX = 0;
        let downY = 0;
        let hasDown = false;
        pill.addEventListener('pointerdown', (e) => {
          downX = e.clientX;
          downY = e.clientY;
          hasDown = true;
        });
        pill.addEventListener('pointerup', (e) => {
          if (!hasDown) return;
          hasDown = false;
          if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
          e.stopPropagation();
          const key = pill._sliceKey;
          if (!key || !meshMap.has(key)) return;
          const cur = getState();
          if (cur.appMode !== 'explore') setAppMode('explore');
          if (typeof selectExploreStructure === 'function') {
            selectExploreStructure(key);
          } else {
            cur.selectedExploreKeys.clear();
            cur.selectedExploreKeys.add(key);
            setState({ selectedExploreKey: key });
            refreshExploreHighlights();
            rebuildPinsForSelectedBone();
            renderExploreCard(key);
            if (typeof showFloatingInfoSheet === 'function') showFloatingInfoSheet({ resetExpanded: true });
          }
        });

        _slicePoolItems.push({ line, dot, pill });
      }

      const stripCtLaterality = (name) => String(name || '')
        .replace(/\s*\(\s*(?:l|r|left|right|izq|der|л|п)\s*\)\s*/gi, ' ')
        .replace(/^(?:left|right|izquierdo|izquierda|derecho|derecha|левый|левая|левое|левые|правый|правая|правое|правые)\s+/i, '')
        .replace(/\s+(?:left|right|izquierdo|izquierda|derecho|derecha|левый|левая|левое|левые|правый|правая|правое|правые)$/i, '')
        .replace(/(?:^|\s)(?:الأيمن|الأيسر|اليمنى|اليسرى|أيمن|أيسر|يمنى|يسرى)(?=\s|$)/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .trim();

      if (_sliceLeftColEl) _sliceLeftColEl.textContent = '';
      if (_sliceRightColEl) _sliceRightColEl.textContent = '';
      overlay.classList.remove('has-hover', 'has-hovered-label');
      for (let i = 0; i < _slicePoolItems.length; i++) {
        const pool = _slicePoolItems[i];
        pool.line.classList.remove('is-hover-active', 'is-hovered');
        pool.dot.classList.remove('is-hover-active', 'is-hovered');
        pool.pill.classList.remove('is-hover-active', 'is-hovered');
        if (i < allItems.length) {
          const it = allItems[i];
          const cleanLabel = stripCtLaterality(it.name) || it.name;
          pool.pill._sliceKey = it.key;
          pool.pill.dataset.key = it.key;
          pool.dot.dataset.key = it.key;
          pool.line.setAttribute('data-key', it.key);
          pool.pill.setAttribute('dir', 'auto');
          pool.pill.style.display = 'none'; // Keep hidden until syncSliceLeaderLines positions it (prevents (0,0) top-left flash)
          pool.pill.style.borderColor = it.color;
          if (pool.pill.textContent !== cleanLabel) pool.pill.textContent = cleanLabel;
          if (pool.pill.parentElement !== overlay) overlay.appendChild(pool.pill);
        } else {
          pool.pill.style.display = 'none';
          pool.dot.style.display = 'none';
          pool.line.style.display = 'none';
        }
      }
    }

    // Throttle expensive DOM/SVG pill updates during rapid touch scrubbing so the 3D plane stays silky
    const nowMs = performance.now();
    const isCompactTouch = (window.innerWidth <= 768) || ('ontouchstart' in window);
    const minIntervalMs = isCompactTouch ? 110 : 40;
    if (overlay._sliceLastDomMs && (nowMs - overlay._sliceLastDomMs < minIntervalMs)) {
      if (!overlay._sliceTrailingTimer) {
        overlay._sliceTrailingTimer = setTimeout(() => {
          overlay._sliceTrailingTimer = 0;
          overlay._sliceLastDomMs = performance.now();
          syncSliceLeaderLines(overlay._sliceRafPlaneVal ?? planeVal);
          if (isSliceBlindPinQuizActive()) syncSliceBlindPinMask();
        }, minIntervalMs + 10);
      }
      overlay._sliceRafPlaneVal = planeVal;
    } else if (!overlay._sliceRafPending) {
      overlay._sliceRafPending = true;
      overlay._sliceRafPlaneVal = planeVal;
      requestAnimationFrame(() => {
        overlay._sliceRafPending = false;
        overlay._sliceLastDomMs = performance.now();
        syncSliceLeaderLines(overlay._sliceRafPlaneVal);
        if (isSliceBlindPinQuizActive()) {
          syncSliceBlindPinMask();
        }
      });
    } else {
      overlay._sliceRafPlaneVal = planeVal;
    }
  }

  function orientCameraForSliceAxis(axis) {
    if (!axis || axis === 'off') {
      camera.up.set(0, 1, 0);
      return;
    }
    const st = getState();
    const box = meshMap.size > 0 ? getActiveRegionsWorldBounds() : st.sceneWorldBounds;
    if (!box || box.isEmpty()) return;
    box.getCenter(_sliceOrientTargetScratch);
    box.getSize(_sliceOrientSizeVec);
    const minV = st.sceneWorldBounds.min[axis];
    const maxV = st.sceneWorldBounds.max[axis];
    const cutPos = minV + (maxV - minV) * (st.slicePercent / 100);
    const flip = st.sliceFlip;

    const vFov = THREE.MathUtils.degToRad(camera.fov || 45) * 0.5;
    const hFov = Math.atan(Math.tan(vFov) * (camera.aspect || 1));

    let spanH = _sliceOrientSizeVec.x;
    let spanV = _sliceOrientSizeVec.y;
    _sliceOrientDirVec.set(0, 0, 1);

    if (axis === 'y') {
      spanH = _sliceOrientSizeVec.x;
      spanV = _sliceOrientSizeVec.z;
      _sliceOrientTargetScratch.y = cutPos;
      _sliceOrientDirVec.set(0, flip, 0);
      camera.up.set(0, 0, 1);
    } else if (axis === 'z') {
      spanH = _sliceOrientSizeVec.x;
      spanV = _sliceOrientSizeVec.y;
      _sliceOrientTargetScratch.z = cutPos;
      _sliceOrientDirVec.set(0, 0, flip);
      camera.up.set(0, 1, 0);
    } else if (axis === 'x') {
      spanH = _sliceOrientSizeVec.z;
      spanV = _sliceOrientSizeVec.y;
      _sliceOrientTargetScratch.x = cutPos;
      _sliceOrientDirVec.set(flip, 0, 0);
      camera.up.set(0, 1, 0);
    }

    const distV = (Math.max(spanV, 0.15) * 0.5) / Math.tan(vFov);
    const distH = (Math.max(spanH, 0.15) * 0.5) / Math.tan(hFov);
    const dist = Math.max(distV, distH, 0.25) * 1.25;

    setCameraLerpGoals(
      _sliceOrientTargetScratch,
      _sliceOrientCamScratch.copy(_sliceOrientTargetScratch).addScaledVector(_sliceOrientDirVec, dist)
    );
    requestRender();
  }

  function updateSlicePlane({ fromSlider = false } = {}) {
    updateHoverTooltip(0, 0, null);
    const st = getState();
    const dom = getDom();
    const axisChanged = st.sliceAxis !== _prevSliceAxis;
    const turningOn = st.sliceAxis !== 'off' && _prevSliceAxis === 'off';
    const turningOff = st.sliceAxis === 'off' && _prevSliceAxis !== 'off';
    _prevSliceAxis = st.sliceAxis;

    if (st.sliceAxis === 'off') {
      if (isSliceBlindPinQuizActive()) {
        exitSliceBlindPinQuiz({ onExit: () => { setState({ sliceLabelsMode: 'all' }); syncSliceLabelsCycleBtn(); } });
      }
      renderer.clippingPlanes = [];
      if (dom.sliceSliderRow) dom.sliceSliderRow.classList.add('hidden');
      hideSliceOverlay();
      if (turningOff) {
        camera.up.set(0, 1, 0);
      }
    } else {
      renderer.localClippingEnabled = true;
      if (dom.sliceSliderRow) dom.sliceSliderRow.classList.remove('hidden');
      const t = st.slicePercent / 100;
      const minV = st.sceneWorldBounds.min[st.sliceAxis];
      const maxV = st.sceneWorldBounds.max[st.sliceAxis];
      const pos = minV + (maxV - minV) * t;
      const nx = st.sliceAxis === 'x' ? -st.sliceFlip : 0;
      const ny = st.sliceAxis === 'y' ? -st.sliceFlip : 0;
      const nz = st.sliceAxis === 'z' ? -st.sliceFlip : 0;
      st.slicePlane.normal.set(nx, ny, nz);
      st.slicePlane.constant = st.sliceFlip * pos;
      if (!renderer.clippingPlanes || renderer.clippingPlanes.length !== 1 || renderer.clippingPlanes[0] !== st.slicePlane) {
        renderer.clippingPlanes = [st.slicePlane];
      }

      if (!fromSlider && (turningOn || axisChanged || !_sliceMeshBounds.length)) {
        buildSliceMeshBoundsCache();
      }
      if (!fromSlider && (turningOn || axisChanged)) {
        if (_sliceOverlayEl) _sliceOverlayEl._lastLayoutSig = '';
        orientCameraForSliceAxis(st.sliceAxis);
        camera.updateMatrixWorld?.(true);
        updateSliceCalloutOverlay(pos);
      } else {
        camera.updateMatrixWorld?.(true);
        if (_sliceOverlayEl) _sliceOverlayEl._lastLayoutSig = '';
        updateSliceCalloutOverlay(pos);
      }
    }

    dom.sliceAxisButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.axis === st.sliceAxis);
    });
    if (dom.sliceValEl) dom.sliceValEl.textContent = `${st.slicePercent}%`;
    if (dom.sliceFlipBtn) dom.sliceFlipBtn.classList.toggle('active', st.sliceFlip === -1);
    syncSliceLabelsCycleBtn();
    requestRender();
  }

  return {
    syncSliceLabelsCycleBtn,
    saveCtCollapseState,
    getSliceCategoryColor,
    stripOverlayLatinSuffix,
    formatSliceLabelName,
    ensureSliceOverlayEl,
    _sampleClosestVertexToPlane,
    buildSliceMeshBoundsCache,
    hideSliceOverlay,
    syncSliceLeaderLines,
    updateSliceCalloutOverlay,
    orientCameraForSliceAxis,
    updateSlicePlane,
    invalidateLayoutSig: () => { if (_sliceOverlayEl) _sliceOverlayEl._lastLayoutSig = ''; },
    resetLastSetKey: () => { _sliceLastSetKey = ''; },
    getSliceActiveItems: () => _sliceActiveItems,
    getSliceLastPlaneVal: () => _sliceLastPlaneVal,
    hasSliceMeshBounds: () => _sliceMeshBounds.length > 0
  };
}
