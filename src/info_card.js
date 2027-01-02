/**
 * src/info_card.js — Explore structure info card wrapper, floating info sheet
 * show/hide/expand lifecycle, Open Window controls, and pin display mode toggle
 * extracted verbatim from app.js (zero behavior changes).
 */
import { renderExploreCard as _renderExploreCardImpl } from './explore_card.js';

export function initInfoCard(ctx) {
  const {
    PIN_MODE_STORAGE_KEY,
    getState,
    setState,
    getDom,
    tUI,
    isWindowActive,
    closeContextWindow,
    clearCourseTrace,
    applyBudgetedContextWindow,
    scheduleDissectionUI,
    requestRender,
    pulseHighlightMesh,
    glideCameraToMesh,
    rebuildPinsForSelectedBone,
    updatePinCalloutLayout,
    minimizeQuizPanel,
    restoreQuizPanel,
    getDisplayName,
    scheduleCourseTraceOverlaySync,
    updateFloatingShowAllPill,
    clearTempCourseOverlay,
    clearSearchFocus,
    refreshExploreHighlights,
    cancelEditPins,
    ensureTargetMeshForAction,
    loadRegionForKeyInBackground,
    getTempCourseOverlayGroup,
    getExploreCardDeps
  } = ctx;

  function syncOpenWindowButtonUI() {
    const btns = document.querySelectorAll('.open-window-btn');
    const isActive = isWindowActive();
    const { uiLang } = getState();
    const label = uiLang === 'ru'
      ? (isActive ? 'Закрыть окно' : 'Открыть окно')
      : uiLang === 'ar'
        ? (isActive ? 'إغلاق النافذة' : 'فتح نافذة')
        : uiLang === 'es'
          ? (isActive ? 'Cerrar ventana' : 'Abrir ventana')
          : (isActive ? 'Close Window' : 'Open Window');
    btns.forEach((btn) => {
      btn.classList.toggle('active', isActive);
      btn.textContent = label;
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  function ensureQuizWindowOpen(winKey) {
    const st = getState();
    if (!winKey || !st.meshMap.has(winKey)) return false;
    if (st.activeCourseTraceKey) {
      clearCourseTrace({ skipRefresh: true });
    }
    if (st.isolatedKeys.size > 0) st.isolatedKeys.clear();
    setState({ budgetedContextKeySig: '', budgetedContextLock: true });
    applyBudgetedContextWindow([winKey]);
    syncOpenWindowButtonUI();
    scheduleDissectionUI();
    requestRender();
    return true;
  }

  function openQuizContextWindowForKey(winKey) {
    return ensureQuizWindowOpen(winKey);
  }

  function toggleOpenWindowForKey(winKey, fallbackMesh = null) {
    const st = getState();
    const ovGroup = typeof getTempCourseOverlayGroup === 'function' ? getTempCourseOverlayGroup() : null;
    const hasLiveTemp = Boolean(ovGroup && ovGroup.parent && ovGroup.children.length > 0);
    const targetObj = fallbackMesh || (winKey ? st.meshMap.get(winKey) : null) || (hasLiveTemp ? ovGroup : null);
    if (!winKey || !targetObj) return;
    if (isWindowActive()) {
      closeContextWindow();
      syncOpenWindowButtonUI();
      return;
    }
    if (st.activeCourseTraceKey) {
      clearCourseTrace({ skipRefresh: true });
    }
    if (st.isolatedKeys.size > 0) st.isolatedKeys.clear();
    setState({
      fadeOthersKey: null,
      isolatedKey: null,
      budgetedContextKeySig: '',
      budgetedContextLock: true
    });
    applyBudgetedContextWindow([winKey], targetObj);
    pulseHighlightMesh(winKey, 3000, targetObj.isMesh ? targetObj : null);
    glideCameraToMesh(targetObj, 1.55);
    syncOpenWindowButtonUI();
    scheduleDissectionUI();
  }

  async function toggleOpenWindowSelected() {
    const st = getState();
    let key = st.selectedExploreKey;
    if (!key) return;
    let targetMesh = st.meshMap.get(key) || null;
    const needsRealRegion = !isWindowActive() && (!targetMesh || !targetMesh.parent || targetMesh.userData?.isTempOverlayMesh);
    if (needsRealRegion && typeof loadRegionForKeyInBackground === 'function') {
      await loadRegionForKeyInBackground(key);
      targetMesh = getState().meshMap.get(key) || null;
    }
    if (!isWindowActive() && (!targetMesh || !targetMesh.parent || targetMesh.userData?.isTempOverlayMesh) && typeof ensureTargetMeshForAction === 'function') {
      const res = await ensureTargetMeshForAction(key, { showGhost: false });
      if (res?.key) key = res.key;
      if (res?.mesh) targetMesh = res.mesh;
    }
    toggleOpenWindowForKey(key, targetMesh);
  }

  function setPinDisplayMode(mode) {
    if (!['hide', 'dots', 'labels'].includes(mode)) return;
    const st = getState();
    const patch = { pinDisplayMode: mode };
    localStorage.setItem(PIN_MODE_STORAGE_KEY, mode);
    if (mode === 'hide' && st.editPinsMode) {
      patch.editPinsMode = false;
    }
    setState(patch);
    rebuildPinsForSelectedBone();
    renderExploreCard(getState().selectedExploreKey);
    setState({ needsRender: true });
    updatePinCalloutLayout();
  }

  function syncInfoReopenPill() {
    const pill = document.getElementById('floating-info-reopen-pill');
    if (!pill) return;
    if (!pill._reopenWired) {
      pill._reopenWired = true;
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        const cur = getState();
        if (cur.quizSessionActive && typeof restoreQuizPanel === 'function') {
          restoreQuizPanel();
        } else if (cur.selectedExploreKey) {
          renderExploreCard(cur.selectedExploreKey);
          showFloatingInfoSheet();
        }
        syncInfoReopenPill();
      });
    }
    const dom = getDom();
    const st = getState();
    const sheet = dom.floatingInfoSheet;
    const isSheetHidden = !sheet || sheet.classList.contains('hidden') || sheet.style.display === 'none';
    const hasQuiz = Boolean(st.quizSessionActive);
    const hasSelection = Boolean(st.appMode === 'explore' && st.selectedExploreKey);
    if (!isSheetHidden || (!hasQuiz && !hasSelection)) {
      pill.classList.add('hidden');
      return;
    }
    const labelEl = pill.querySelector('.reopen-info-label');
    if (labelEl) {
      labelEl.textContent = hasQuiz ? 'Quiz' : 'Info';
    }
    if (hasQuiz) {
      pill.title = 'Reopen Quiz';
    } else if (hasSelection) {
      const raw = typeof getDisplayName === 'function' ? getDisplayName(st.selectedExploreKey) : st.selectedExploreKey;
      const clean = String(raw || 'Info').replace(/\.(l|r|g)$/i, '').trim();
      pill.title = clean ? `Reopen Info: ${clean}` : 'Reopen Info';
    }
    pill.classList.remove('hidden');
  }

  function renderExploreCard(key, options = {}) {
    const res = _renderExploreCardImpl(key, options, {
      ...getExploreCardDeps(),
      hideFloatingInfoSheet,
      showFloatingInfoSheet,
      setPinDisplayMode,
      toggleOpenWindowSelected,
      onReRender: (k, opts) => renderExploreCard(k, opts)
    });
    syncInfoReopenPill();
    return res;
  }

  const SHEET_MODES = ['minimal', 'info', 'controls'];

  function normalizeSheetMode(val) {
    if (val === 'minimal') return 'minimal';
    if (val === 'info' || val === 'expanded' || val === true) return 'info';
    if (val === 'controls' || val === 'compact' || val === false) return 'controls';
    return 'controls';
  }

  function getFloatingInfoMode() {
    const dom = getDom();
    const sheet = dom.floatingInfoSheet;
    if (!sheet) return 'controls';
    const raw = sheet.dataset.sheetMode;
    if (SHEET_MODES.includes(raw)) return raw;
    return sheet.classList.contains('expanded') ? 'info' : 'controls';
  }

  function tUIOr(key, fallback) {
    const val = tUI(key);
    return (!val || val === key) ? fallback : val;
  }

  function getFloatingInfoToggleHint(mode) {
    if (mode === 'minimal') return tUIOr('modeHintInfo', 'Tap for info');
    if (mode === 'info') return tUIOr('modeHintControls', 'Tap for controls');
    return tUIOr('modeHintMinimal', 'Tap to minimize');
  }

  function setFloatingInfoMode(modeOrExpanded) {
    const dom = getDom();
    const st = getState();
    const sheet = dom.floatingInfoSheet;
    if (!sheet) return;
    const mode = normalizeSheetMode(modeOrExpanded);
    if (mode !== 'info' && st.quizSessionActive && sheet.classList.contains('quiz-sheet-mode')) {
      minimizeQuizPanel();
      return;
    }
    sheet.dataset.sheetMode = mode;
    sheet.classList.toggle('minimal', mode === 'minimal');
    sheet.classList.toggle('controls', mode === 'controls');
    sheet.classList.toggle('expanded', mode === 'info');
    if (dom.floatingInfoToggle) {
      dom.floatingInfoToggle.setAttribute('aria-expanded', String(mode !== 'minimal'));
    }
    if (dom.floatingInfoToggleLabel) {
      dom.floatingInfoToggleLabel.textContent = getFloatingInfoToggleHint(mode);
    }
    scheduleCourseTraceOverlaySync();
    const isSheetOpen = !sheet.classList.contains('hidden') && sheet.style.display !== 'none';
    if (isSheetOpen && typeof updatePinCalloutLayout === 'function') {
      updatePinCalloutLayout();
    }
    if (sheet._modeSyncTimer) clearTimeout(sheet._modeSyncTimer);
    if (isSheetOpen) {
      sheet._modeSyncTimer = setTimeout(() => {
        sheet._modeSyncTimer = 0;
        scheduleCourseTraceOverlaySync();
        if (!sheet.classList.contains('hidden') && sheet.style.display !== 'none' && typeof updatePinCalloutLayout === 'function') {
          updatePinCalloutLayout();
        }
      }, 260);
    }
  }

  function setFloatingInfoExpanded(expanded) {
    setFloatingInfoMode(expanded ? 'info' : 'controls');
  }

  function showFloatingInfoSheet({ resetExpanded = false } = {}) {
    const dom = getDom();
    const st = getState();
    const sheet = dom.floatingInfoSheet;
    if (!sheet) return;
    if (st.quizSessionActive && sheet.classList.contains('quiz-sheet-mode')) {
      sheet.classList.remove('hidden');
      syncInfoReopenPill();
      return;
    }
    if (st.appMode !== 'explore') {
      sheet.classList.add('hidden');
      syncInfoReopenPill();
      return;
    }
    const targetMode = normalizeSheetMode(st.preferredInfoSheetMode ?? st.preferredInfoSheetExpanded);
    setFloatingInfoMode(targetMode);
    sheet.classList.remove('hidden');
    updateFloatingShowAllPill();
    scheduleCourseTraceOverlaySync();
    syncInfoReopenPill();
  }

  function hideFloatingInfoSheet({ force = false } = {}) {
    const dom = getDom();
    const st = getState();
    const sheet = dom.floatingInfoSheet;
    if (!sheet) return;
    if (!force && st.quizSessionActive && sheet.classList.contains('quiz-sheet-mode')) {
      return;
    }
    if (st.editPinsMode && typeof cancelEditPins === 'function') {
      cancelEditPins();
    }
    sheet.classList.add('hidden');
    setFloatingInfoMode('compact');
    if (st.activeCourseTraceKey) {
      clearCourseTrace({ skipRefresh: true });
    }
    // Option A: keep temp overlay mesh mounted while the structure remains selected so
    // Close (×) -> reopen via 'i' pill -> Fade Others -> Center never targets a detached mesh
    if (!st.selectedExploreKey) {
      clearTempCourseOverlay();
    }
    if (st.searchFocusState) {
      clearSearchFocus();
    } else {
      refreshExploreHighlights();
    }
    updateFloatingShowAllPill();
    syncInfoReopenPill();
  }

  return {
    syncOpenWindowButtonUI,
    ensureQuizWindowOpen,
    openQuizContextWindowForKey,
    toggleOpenWindowForKey,
    toggleOpenWindowSelected,
    setPinDisplayMode,
    renderExploreCard,
    getFloatingInfoMode,
    getFloatingInfoToggleHint,
    setFloatingInfoMode,
    setFloatingInfoExpanded,
    showFloatingInfoSheet,
    hideFloatingInfoSheet,
    syncInfoReopenPill
  };
}
