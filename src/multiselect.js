/**
 * src/multiselect.js — Single-mesh Hide Mode, Multi-Select group actions,
 * undo stack, isolation/ghost/fade/bilateral/invert/tag, and quiz banner
 * extracted verbatim from app.js (zero behavior changes).
 */
export function initMultiSelect(ctx) {
  const {
    renderer,
    meshMap,
    hiddenKeys,
    hiddenByUserSet,
    hiddenMeshStack,
    getCollections,
    getState,
    setState,
    getDom,
    tUI,
    clearHover,
    applyHoverVisualStateChecked,
    invalidateShadowMap,
    applyMeshVisualState,
    requestRender,
    pickNextTarget,
    scheduleDissectionUI,
    updateDissectionUI,
    resetCameraToOverview,
    focusCameraOnKeys,
    focusCameraOnBone,
    clearActivePins,
    renderExploreCard,
    refreshExploreHighlights,
    rebuildPinsForSelectedBone,
    getEligibleQuizKeys,
    isWindowActive,
    closeContextWindow,
    setMeshState,
    releaseClonedMaterial,
    getActiveMetaCapabilities,
    updateDedicatedQuizModeButtonsAvailability,
    clearBudgetedContextWindow,
    clearCourseTrace,
    clearQuizGhost,
    ensureTempGhostBody,
    getTempGhostBodyGroup,
    clearTempCourseOverlay,
    hasTempCourseOverlay,
    loadRegionForKeyInBackground,
    resolveCanonicalPartsKey,
    showTempOutsideCourseOverlay,
    ensureTargetMeshForAction
  } = ctx;

  function toggleHideMode(forceState) {
    const st = getState();
    const dom = getDom();
    const nextHide = typeof forceState === 'boolean' ? forceState : !st.hideMode;
    setState({ hideMode: nextHide });
    if (nextHide && st.multiSelectMode) {
      setMultiSelectMode(false);
    }
    renderer.domElement.style.cursor = nextHide ? 'crosshair' : '';
    if (dom.hideModeBtn) {
      dom.hideModeBtn.classList.toggle('active-hide', nextHide);
      dom.hideModeBtn.textContent = nextHide ? tUI('hideModeOn') : tUI('hideMode');
    }
    const dockHideBtn = document.querySelector('.dock-btn[data-slide-target="#dissection-box"]');
    if (dockHideBtn) dockHideBtn.classList.toggle('active-hide', nextHide);
    const sheetHideBtn = document.getElementById('quiz-sheet-hide-btn');
    if (sheetHideBtn) {
      sheetHideBtn.classList.toggle('active-hide', nextHide);
      sheetHideBtn.textContent = nextHide ? tUI('hideModeOn') : tUI('hideMode');
      sheetHideBtn.setAttribute('aria-pressed', String(nextHide));
    }
    const sheetHideHint = document.getElementById('quiz-sheet-hide-hint');
    if (sheetHideHint) {
      sheetHideHint.style.display = (st.quizSessionActive && nextHide) ? 'block' : 'none';
    }
    const sheetRestoreRow = document.getElementById('quiz-sheet-restore-row');
    if (sheetRestoreRow) {
      const isFindQuiz = st.quizSessionActive && st.quizInteractionMode === 'find';
      sheetRestoreRow.style.display = (isFindQuiz || hiddenByUserSet.size > 0 || nextHide) ? 'flex' : 'none';
    }
    if (!nextHide && st.appMode === 'quiz') {
      clearHover();
    } else if (st.hoveredMesh) {
      applyHoverVisualStateChecked(st.hoveredMesh, 'toggleHideMode');
      requestRender();
    }
  }

  function hideMeshByKey(key) {
    if (!key || !meshMap.has(key) || hiddenKeys.has(key)) return;
    const st = getState();
    const mesh = meshMap.get(key);
    hiddenKeys.add(key);
    hiddenByUserSet.add(mesh);
    hiddenMeshStack.push(key);
    invalidateShadowMap();
    if (st.hoveredKey === key || st.hoveredMesh === mesh) {
      setState({ hoveredKey: null, hoveredMesh: null });
    }
    applyMeshVisualState(mesh);
    requestRender();

    if (st.appMode === 'quiz' && st.quizSessionActive) {
      if (st.targetKey === key) {
        pickNextTarget();
      }
      scheduleDissectionUI();
      return;
    }
    getCollections().selectedExploreKeys.delete(key);
    getCollections().isolatedKeys.delete(key);
    if (st.isolatedKey === key) {
      setState({ isolatedKey: null });
      resetCameraToOverview();
    }
    if (st.selectedExploreKey === key) {
      const remaining = Array.from(getCollections().selectedExploreKeys);
      const nextSel = remaining.length > 0 ? remaining[remaining.length - 1] : null;
      setState({ selectedExploreKey: nextSel, activeLandmarkName: null, editPinsMode: false });
      clearActivePins();
      renderExploreCard(nextSel);
    }
    if (st.appMode === 'explore') {
      refreshExploreHighlights();
      updateMultiSelectUI();
    } else if (st.targetKey === key) {
      pickNextTarget();
    }
    scheduleDissectionUI();
  }

  function undoLastHide() {
    while (hiddenMeshStack.length > 0) {
      const key = hiddenMeshStack.pop();
      if (!hiddenKeys.has(key)) continue;
      hiddenKeys.delete(key);
      const mesh = meshMap.get(key);
      if (mesh) {
        hiddenByUserSet.delete(mesh);
        applyMeshVisualState(mesh);
      }
      break;
    }
    requestRender();
    const st = getState();
    if (st.appMode === 'explore') {
      rebuildPinsForSelectedBone();
    } else if (!st.targetKey && getEligibleQuizKeys().length > 0) {
      pickNextTarget();
    }
    updateDissectionUI();
  }

  function unhideAllMeshes({ keepContextWindow = false } = {}) {
    const hasWindowHidden = !keepContextWindow && isWindowActive();
    if (hiddenByUserSet.size === 0 && hiddenKeys.size === 0 && !hasWindowHidden) return;
    const meshesToRestore = new Set(hiddenByUserSet);
    hiddenKeys.forEach((k) => {
      const m = meshMap.get(k);
      if (m) meshesToRestore.add(m);
    });
    hiddenByUserSet.clear();
    hiddenKeys.clear();
    hiddenMeshStack.length = 0;
    if (!keepContextWindow && isWindowActive() && typeof closeContextWindow === 'function') {
      closeContextWindow({ skipRender: true });
    }
    meshesToRestore.forEach((mesh) => applyMeshVisualState(mesh));
    requestRender();
    const st = getState();
    if (st.appMode === 'explore') {
      rebuildPinsForSelectedBone();
    } else if (!st.targetKey && getEligibleQuizKeys().length > 0) {
      pickNextTarget();
    }
    updateDissectionUI();
  }

  function _pushMultiSelectUndo(actionType) {
    const st = getState();
    const cols = getCollections();
    cols.multiSelectUndoStack.push({
      type: actionType,
      hiddenKeys: Array.from(hiddenKeys),
      ghostedKeys: Array.from(cols.multiSelectGhostedKeys),
      taggedKeys: Array.from(cols.multiSelectTaggedKeys.keys()),
      isolatedKeys: Array.from(cols.isolatedKeys),
      isolatedKey: st.isolatedKey,
      fadedActive: st.multiSelectFadedActive,
      selectedKeys: Array.from(cols.selectedExploreKeys),
      selectedExploreKey: st.selectedExploreKey || null
    });
    if (cols.multiSelectUndoStack.length > 25) cols.multiSelectUndoStack.shift();
  }

  function _getHiddenOrModifiedCount() {
    const st = getState();
    const s = new Set();
    hiddenKeys.forEach((k) => s.add(k));
    hiddenByUserSet.forEach((m) => { if (m?.name) s.add(m.name); });
    getCollections().multiSelectGhostedKeys.forEach((k) => s.add(k));
    getCollections().multiSelectTaggedKeys.forEach((_, k) => s.add(k));
    return s.size + ((getCollections().isolatedKeys.size > 0 || st.isolatedKey) ? 1 : 0);
  }

  function _syncFloatingMultiSelectExpanded() {
    const dom = getDom();
    const st = getState();
    if (!dom.floatingMultiSelectTab || !dom.fmsActionsBody || !dom.fmsToggleBtn) return;
    const expanded = typeof st.fmsExpanded === 'boolean'
      ? st.fmsExpanded
      : (typeof st.preferredInfoSheetExpanded === 'boolean' ? st.preferredInfoSheetExpanded : true);
    dom.floatingMultiSelectTab.classList.toggle('expanded', expanded);
    dom.fmsActionsBody.style.display = expanded ? 'flex' : 'none';
    dom.fmsToggleBtn.setAttribute('aria-expanded', String(expanded));
  }

  function updateMultiSelectUI() {
    const st = getState();
    const dom = getDom();
    const selCount = getCollections().selectedExploreKeys.size;
    const modCount = _getHiddenOrModifiedCount();
    const hasUndo = getCollections().multiSelectUndoStack.length > 0;
    const showAllBase = tUI('fmsShowAll') || 'Show All';
    const showAllLabel = modCount > 0 ? `${showAllBase} (${modCount})` : showAllBase;
    const selSuffix = tUI('fmsSelectedSuffix') || 'selected';
    const hidSuffix = tUI('fmsHiddenSuffix') || 'hidden';

    if (dom.multiSelectBtn) {
      dom.multiSelectBtn.classList.toggle('active', st.multiSelectMode);
      dom.multiSelectBtn.setAttribute('aria-pressed', String(st.multiSelectMode));
      dom.multiSelectBtn.textContent = st.multiSelectMode
        ? (tUI('fmsMultiSelectOn') || 'Multi-Select: ON')
        : (tUI('fmsMultiSelectOff') || 'Multi-Select');
    }
    if (dom.dockMultiSelectBtn) {
      dom.dockMultiSelectBtn.classList.toggle('active', st.multiSelectMode);
      dom.dockMultiSelectBtn.setAttribute('aria-pressed', String(st.multiSelectMode));
    }
    if (dom.multiSelectCountEl) {
      dom.multiSelectCountEl.textContent = `${selCount} ${selSuffix}`;
      dom.multiSelectCountEl.classList.toggle('has-selection', selCount > 0);
    }
    const isIsoActive = getCollections().isolatedKeys.size > 0 || Boolean(st.isolatedKey);
    if (dom.isolateSelectedBtn) {
      dom.isolateSelectedBtn.disabled = selCount === 0 && !isIsoActive;
      dom.isolateSelectedBtn.classList.toggle('active', isIsoActive);
      dom.isolateSelectedBtn.setAttribute('aria-pressed', String(isIsoActive));
    }
    if (dom.clearIsolateBtn) {
      dom.clearIsolateBtn.disabled = getCollections().isolatedKeys.size === 0 && !st.isolatedKey;
    }
    if (dom.clearSelectionBtn) {
      dom.clearSelectionBtn.disabled = selCount === 0;
    }

    const showTab = st.appMode === 'explore' && (st.multiSelectMode || selCount > 1);
    if (dom.floatingMultiSelectTab) {
      dom.floatingMultiSelectTab.classList.toggle('hidden', !showTab);
      if (showTab) {
        if (dom.fmsCountLabel) {
          dom.fmsCountLabel.textContent = selCount === 0
            ? (modCount > 0 ? `0 ${selSuffix} · ${modCount} ${hidSuffix}` : (tUI('fmsPrompt') || 'Tap structures to select'))
            : `${selCount} ${selSuffix}`;
        }
        if (dom.fmsHdrShowAllBtn) {
          dom.fmsHdrShowAllBtn.classList.toggle('hidden', modCount === 0);
          dom.fmsHdrShowAllBtn.textContent = showAllLabel;
        }
        if (dom.fmsIsolateBtn) {
          dom.fmsIsolateBtn.disabled = selCount === 0 && !isIsoActive;
          dom.fmsIsolateBtn.classList.toggle('active', isIsoActive);
          dom.fmsIsolateBtn.setAttribute('aria-pressed', String(isIsoActive));
        }
        if (dom.fmsHideBtn) {
          dom.fmsHideBtn.disabled = selCount === 0;
          const allHidden = selCount > 0 && Array.from(getCollections().selectedExploreKeys).every((k) => hiddenKeys.has(k));
          dom.fmsHideBtn.classList.toggle('active', allHidden);
          dom.fmsHideBtn.setAttribute('aria-pressed', String(allHidden));
          dom.fmsHideBtn.textContent = allHidden ? (tUI('fmsUnhide') || 'Unhide') : (tUI('fmsHide') || 'Hide');
        }
        if (dom.fmsGhostBtn) {
          dom.fmsGhostBtn.disabled = selCount === 0;
          const anyGhosted = Array.from(getCollections().selectedExploreKeys).some((k) => getCollections().multiSelectGhostedKeys.has(k));
          dom.fmsGhostBtn.classList.toggle('active', anyGhosted);
        }
        if (dom.fmsClearBtn) dom.fmsClearBtn.disabled = !st.multiSelectMode && selCount === 0;
        if (dom.fmsUndoBtn) dom.fmsUndoBtn.disabled = !hasUndo;
        if (dom.fmsShowAllBtn) {
          dom.fmsShowAllBtn.disabled = modCount === 0;
          dom.fmsShowAllBtn.textContent = showAllLabel;
          dom.fmsShowAllBtn.classList.toggle('active', modCount > 0);
        }
        if (dom.fmsFadeOthersBtn) {
          dom.fmsFadeOthersBtn.disabled = selCount === 0 && !st.multiSelectFadedActive;
          dom.fmsFadeOthersBtn.classList.toggle('active', st.multiSelectFadedActive);
        }
        if (dom.fmsBilateralBtn) dom.fmsBilateralBtn.disabled = selCount === 0;
        if (dom.fmsInvertBtn) dom.fmsInvertBtn.disabled = meshMap.size === 0;
        if (dom.fmsQuizBtn) dom.fmsQuizBtn.disabled = selCount === 0;
        if (dom.fmsTagBtn) {
          dom.fmsTagBtn.disabled = selCount === 0;
          const anyTagged = Array.from(getCollections().selectedExploreKeys).some((k) => getCollections().multiSelectTaggedKeys.has(k));
          dom.fmsTagBtn.classList.toggle('active', anyTagged);
        }
        _syncFloatingMultiSelectExpanded();
      }
    }

    if (dom.floatingRestoreChip) {
      const showRestore = st.appMode === 'explore' && !showTab && (modCount > 0 || hasUndo);
      dom.floatingRestoreChip.classList.toggle('hidden', !showRestore);
      if (dom.frcUndoBtn) dom.frcUndoBtn.disabled = !hasUndo;
      if (dom.frcShowAllBtn) {
        dom.frcShowAllBtn.textContent = showAllLabel;
        dom.frcShowAllBtn.disabled = modCount === 0;
      }
    }
  }

  function setMultiSelectMode(forceState) {
    const st = getState();
    const cols = getCollections();
    const nextMode = typeof forceState === 'boolean' ? forceState : !st.multiSelectMode;
    setState({ multiSelectMode: nextMode });
    if (nextMode && st.hideMode) {
      toggleHideMode(false);
    }
    if (nextMode) {
      setState({ fmsExpanded: true });
    } else {
      // Force-exit Multi-Select unconditionally: clear selection & multi-select highlights so tab always closes
      cols.selectedExploreKeys.clear();
      setState({ selectedExploreKey: null });
      if (_getHiddenOrModifiedCount() === 0) {
        cols.multiSelectUndoStack.length = 0;
      }
      refreshExploreHighlights();
      renderExploreCard(null);
    }
    updateMultiSelectUI();
  }

  function _applySnapshotState(snap) {
    const cols = getCollections();
    hiddenKeys.clear();
    hiddenByUserSet.clear();
    hiddenMeshStack.length = 0;
    snap.hiddenKeys.forEach((k) => {
      hiddenKeys.add(k);
      hiddenMeshStack.push(k);
      const m = meshMap.get(k);
      if (m) hiddenByUserSet.add(m);
    });
    cols.multiSelectGhostedKeys.clear();
    snap.ghostedKeys.forEach((k) => cols.multiSelectGhostedKeys.add(k));
    if (Array.isArray(snap.taggedKeys)) {
      cols.multiSelectTaggedKeys.clear();
      snap.taggedKeys.forEach((k) => cols.multiSelectTaggedKeys.set(k, true));
    }
    cols.isolatedKeys.clear();
    snap.isolatedKeys.forEach((k) => cols.isolatedKeys.add(k));
    const nextIsoKey = snap.isolatedKey || null;
    const nextFaded = Boolean(snap.fadedActive);
    const statePatch = { isolatedKey: nextIsoKey, multiSelectFadedActive: nextFaded };
    if (Array.isArray(snap.selectedKeys)) {
      cols.selectedExploreKeys.clear();
      snap.selectedKeys.forEach((k) => cols.selectedExploreKeys.add(k));
      statePatch.selectedExploreKey = snap.selectedExploreKey || (snap.selectedKeys[0] ?? null);
    }
    setState(statePatch);
    if (!nextFaded) {
      if (typeof clearQuizGhost === 'function') clearQuizGhost();
      const gg = typeof getTempGhostBodyGroup === 'function' ? getTempGhostBodyGroup() : null;
      if (gg) gg.visible = false;
    }

    meshMap.forEach((mesh, key) => {
      if (getCollections().isolatedKeys.size > 0) {
        mesh.visible = getCollections().isolatedKeys.has(key) && !hiddenKeys.has(key);
      } else if (nextIsoKey) {
        mesh.visible = key === nextIsoKey && !hiddenKeys.has(key);
      } else {
        mesh.visible = !hiddenKeys.has(key);
      }
      if (!mesh.visible) {
        releaseClonedMaterial(mesh);
        return;
      }
      if (getCollections().multiSelectGhostedKeys.has(key)) {
        setMeshState(mesh, 'ghost');
      } else {
        applyMeshVisualState(mesh);
      }
    });
    invalidateShadowMap();
    updateDissectionUI();
    refreshExploreHighlights();
    rebuildPinsForSelectedBone();
    updateMultiSelectUI();
    requestRender();
  }

  function undoMultiSelectAction() {
    if (!getCollections().multiSelectUndoStack.length) return;
    const snap = getCollections().multiSelectUndoStack.pop();
    _applySnapshotState(snap);
  }

  function restoreAllMultiSelectHidden() {
    const st = getState();
    const cols = getCollections();
    if (_getHiddenOrModifiedCount() === 0 && !st.isolatedKey && hiddenByUserSet.size === 0 && cols.multiSelectUndoStack.length === 0) return;
    hiddenKeys.clear();
    hiddenByUserSet.clear();
    hiddenMeshStack.length = 0;
    cols.multiSelectGhostedKeys.clear();
    cols.multiSelectTaggedKeys.clear();
    cols.isolatedKeys.clear();
    cols.multiSelectUndoStack.length = 0;
    setState({ isolatedKey: null, multiSelectFadedActive: false });
    if (typeof clearQuizGhost === 'function') clearQuizGhost();
    const ggRestore = typeof getTempGhostBodyGroup === 'function' ? getTempGhostBodyGroup() : null;
    if (ggRestore) ggRestore.visible = false;
    meshMap.forEach((mesh) => {
      if (!mesh || mesh.userData?.isGhostShellMesh) return;
      mesh.visible = true;
      releaseClonedMaterial(mesh);
      applyMeshVisualState(mesh);
    });
    invalidateShadowMap();
    updateDissectionUI();
    refreshExploreHighlights();
    rebuildPinsForSelectedBone();
    updateMultiSelectUI();
    requestRender();
  }

  function hideSelectedGroup() {
    if (getCollections().selectedExploreKeys.size === 0) return;
    const cols = getCollections();
    const keys = Array.from(cols.selectedExploreKeys).filter((k) => meshMap.has(k));
    if (!keys.length) return;
    const allHidden = keys.every((k) => hiddenKeys.has(k));
    if (allHidden) {
      _pushMultiSelectUndo('unhide');
      keys.forEach((k) => {
        hiddenKeys.delete(k);
        const mesh = meshMap.get(k);
        if (mesh) {
          hiddenByUserSet.delete(mesh);
          applyMeshVisualState(mesh);
        }
      });
      for (let i = hiddenMeshStack.length - 1; i >= 0; i--) {
        if (keys.includes(hiddenMeshStack[i])) hiddenMeshStack.splice(i, 1);
      }
      invalidateShadowMap();
      updateDissectionUI();
      refreshExploreHighlights();
      rebuildPinsForSelectedBone();
      updateMultiSelectUI();
      requestRender();
      return;
    }
    _pushMultiSelectUndo('hide');
    const savedSelected = Array.from(cols.selectedExploreKeys);
    const savedPrimary = getState().selectedExploreKey;
    keys.forEach((k) => {
      cols.multiSelectGhostedKeys.delete(k);
      if (meshMap.has(k) && !hiddenKeys.has(k)) {
        hideMeshByKey(k);
      }
    });
    // Preserve selection so pressing Hide again toggles straight back to Unhide
    cols.selectedExploreKeys.clear();
    savedSelected.forEach((k) => cols.selectedExploreKeys.add(k));
    if (savedPrimary) setState({ selectedExploreKey: savedPrimary });
    updateMultiSelectUI();
    requestRender();
  }

  function ghostSelectedGroup() {
    if (getCollections().selectedExploreKeys.size === 0) return;
    const keys = Array.from(getCollections().selectedExploreKeys).filter((k) => meshMap.has(k) && !hiddenKeys.has(k));
    if (!keys.length) return;
    _pushMultiSelectUndo('ghost');
    const allGhosted = keys.every((k) => getCollections().multiSelectGhostedKeys.has(k));
    keys.forEach((k) => {
      const mesh = meshMap.get(k);
      if (!mesh || !mesh.visible || mesh.userData?.isGhostShellMesh) return;
      if (allGhosted) {
        getCollections().multiSelectGhostedKeys.delete(k);
        applyMeshVisualState(mesh);
      } else {
        getCollections().multiSelectGhostedKeys.add(k);
        setMeshState(mesh, 'ghost');
      }
    });
    updateMultiSelectUI();
    requestRender();
  }

  function _applyHdFadeOthersFallback(selKeys) {
    const cols = getCollections();
    meshMap.forEach((mesh, key) => {
      if (!mesh.visible || hiddenKeys.has(key) || mesh.userData?.isGhostShellMesh) return;
      if (selKeys.has(key)) {
        cols.multiSelectGhostedKeys.delete(key);
        applyMeshVisualState(mesh);
      } else {
        cols.multiSelectGhostedKeys.add(key);
        setMeshState(mesh, 'ghost');
      }
    });
    updateMultiSelectUI();
    requestRender();
  }

  function fadeOthersSelectedGroup() {
    const st = getState();
    const cols = getCollections();
    if (st.multiSelectFadedActive) {
      _pushMultiSelectUndo('unfade_others');
      setState({ multiSelectFadedActive: false });
      cols.multiSelectGhostedKeys.clear();
      if (typeof clearQuizGhost === 'function') clearQuizGhost();
      const gg = typeof getTempGhostBodyGroup === 'function' ? getTempGhostBodyGroup() : null;
      if (gg) gg.visible = false;
      meshMap.forEach((mesh, key) => {
        if (!mesh || mesh.userData?.isGhostShellMesh) return;
        mesh.visible = !hiddenKeys.has(key);
        if (mesh.visible) applyMeshVisualState(mesh);
      });
      refreshExploreHighlights();
      updateMultiSelectUI();
      requestRender();
      return;
    }
    if (cols.selectedExploreKeys.size === 0) return;
    _pushMultiSelectUndo('fade_others');
    setState({ multiSelectFadedActive: true });
    const selSnapshot = new Set(cols.selectedExploreKeys);

    // Lightweight ghostboy shell FIRST; fall back to HD per-mesh ghosting only if unavailable/failed
    if (typeof ensureTempGhostBody === 'function') {
      try {
        const ghostPromise = ensureTempGhostBody();
        if (ghostPromise && typeof ghostPromise.then === 'function') {
          ghostPromise
            .then((gg) => {
              if (!getState().multiSelectFadedActive) return;
              if (!gg) {
                console.warn('[FadeOthers] ghostboy failed; falling back to HD ghost', new Error('Empty ghost group'));
                _applyHdFadeOthersFallback(selSnapshot);
                return;
              }
              gg.visible = true;
              gg.traverse((c) => {
                if (c.isMesh) c.visible = true;
              });
              cols.multiSelectGhostedKeys.clear();
              meshMap.forEach((mesh, key) => {
                if (!mesh || hiddenKeys.has(key) || mesh.userData?.isGhostShellMesh) return;
                if (selSnapshot.has(key)) {
                  mesh.visible = true;
                  applyMeshVisualState(mesh);
                } else {
                  mesh.visible = false;
                  releaseClonedMaterial(mesh);
                }
              });
              updateMultiSelectUI();
              requestRender();
            })
            .catch((err) => {
              console.warn('[FadeOthers] ghostboy failed; falling back to HD ghost', err);
              if (!getState().multiSelectFadedActive) return;
              _applyHdFadeOthersFallback(selSnapshot);
            });
          updateMultiSelectUI();
          return;
        }
      } catch (err) {
        console.warn('[FadeOthers] ghostboy failed; falling back to HD ghost', err);
      }
    } else {
      console.warn('[FadeOthers] ghostboy failed; falling back to HD ghost', new Error('ensureTempGhostBody unavailable'));
    }

    _applyHdFadeOthersFallback(selSnapshot);
  }

  function selectBilateralPair() {
    if (getCollections().selectedExploreKeys.size === 0) return;
    const toAdd = [];
    getCollections().selectedExploreKeys.forEach((k) => {
      if (/\.l$/i.test(k)) {
        const opp = k.replace(/\.l$/i, (m) => (m === '.L' ? '.R' : '.r'));
        if (meshMap.has(opp)) toAdd.push(opp);
      } else if (/\.r$/i.test(k)) {
        const opp = k.replace(/\.r$/i, (m) => (m === '.R' ? '.L' : '.l'));
        if (meshMap.has(opp)) toAdd.push(opp);
      } else if (/\bleft\b/i.test(k)) {
        const opp = k.replace(/\bleft\b/i, (m) => (m[0] === 'L' ? 'Right' : 'right'));
        if (meshMap.has(opp)) toAdd.push(opp);
      } else if (/\bright\b/i.test(k)) {
        const opp = k.replace(/\bright\b/i, (m) => (m[0] === 'R' ? 'Left' : 'left'));
        if (meshMap.has(opp)) toAdd.push(opp);
      }
    });
    toAdd.forEach((k) => {
      if (!hiddenKeys.has(k)) getCollections().selectedExploreKeys.add(k);
    });
    refreshExploreHighlights();
    updateMultiSelectUI();
    requestRender();
  }

  function invertExploreSelection() {
    const next = new Set();
    meshMap.forEach((mesh, key) => {
      if (mesh.visible && !hiddenKeys.has(key) && !getCollections().selectedExploreKeys.has(key)) {
        next.add(key);
      }
    });
    getCollections().selectedExploreKeys.clear();
    next.forEach((k) => getCollections().selectedExploreKeys.add(k));
    const nextSel = next.size ? Array.from(next)[0] : null;
    setState({ selectedExploreKey: nextSel });
    refreshExploreHighlights();
    updateMultiSelectUI();
    renderExploreCard(nextSel);
    requestRender();
  }

  function toggleColorTagSelectedGroup() {
    if (getCollections().selectedExploreKeys.size === 0) return;
    const keys = Array.from(getCollections().selectedExploreKeys).filter((k) => meshMap.has(k));
    if (!keys.length) return;
    const allTagged = keys.every((k) => getCollections().multiSelectTaggedKeys.has(k));
    keys.forEach((k) => {
      const mesh = meshMap.get(k);
      if (!mesh || mesh.userData?.isGhostShellMesh) return;
      if (allTagged) {
        getCollections().multiSelectTaggedKeys.delete(k);
        releaseClonedMaterial(mesh);
        applyMeshVisualState(mesh);
      } else {
        getCollections().multiSelectTaggedKeys.set(k, true);
        applyMeshVisualState(mesh);
      }
    });
    updateMultiSelectUI();
    requestRender();
  }

  function updateMultiSelectQuizBanner() {
    const st = getState();
    const banner = document.getElementById('ms-selection-pool-banner');
    const label = document.getElementById('ms-selection-pool-label');
    const decksBox = document.getElementById('exam-decks-box');
    const genreHeader = document.getElementById('quiz-genre-header');
    const genreGrid = document.getElementById('genre-grid');
    const regionRow = document.querySelector('.quiz-region-row');
    const lmChk = document.getElementById('include-landmarks-checkbox');
    const lmWrap = lmChk ? lmChk.closest('label') : null;
    const oiWrap = document.getElementById('include-oi-wrap');
    const oiChk = document.getElementById('include-oi-checkbox');
    const innWrap = document.getElementById('include-innervation-wrap');
    const innChk = document.getElementById('include-innervation-checkbox');

    const count = (st.multiSelectQuizKeys && st.multiSelectQuizKeys.size > 0) ? st.multiSelectQuizKeys.size : 0;
    const hasCustomPool = count > 0;

    if (banner) banner.classList.toggle('hidden', !hasCustomPool);
    if (label && hasCustomPool) {
      label.textContent = `Selection Pool: ${count} structure${count === 1 ? '' : 's'}`;
    }
    if (decksBox) decksBox.classList.toggle('hidden', hasCustomPool);
    if (genreHeader) genreHeader.classList.toggle('hidden', hasCustomPool);
    if (genreGrid) genreGrid.classList.toggle('hidden', hasCustomPool);
    if (regionRow) regionRow.classList.toggle('hidden', hasCustomPool);

    const caps = getActiveMetaCapabilities(hasCustomPool ? st.multiSelectQuizKeys : null);
    const loaded = meshMap.size > 0;
    if (lmWrap && lmChk) {
      const disableLm = loaded && !caps.hasBoneLandmarks;
      lmWrap.style.opacity = disableLm ? '0.48' : '';
      lmChk.disabled = disableLm;
      if (disableLm) lmChk.checked = false;
    }
    if (oiWrap) {
      oiWrap.classList.remove('hidden');
      const disableOi = loaded && !caps.hasMuscleOi;
      oiWrap.style.opacity = disableOi ? '0.48' : '';
      if (oiChk) {
        oiChk.disabled = disableOi;
        if (disableOi) {
          oiChk.checked = false;
          setState({ includeOiInQuiz: false });
        } else {
          oiChk.checked = st.includeOiInQuiz;
        }
      }
    }
    if (innWrap) {
      innWrap.classList.remove('hidden');
      const disableInn = loaded && !caps.hasInnervation;
      innWrap.style.opacity = disableInn ? '0.48' : '';
      if (innChk) {
        innChk.disabled = disableInn;
        if (disableInn) {
          innChk.checked = false;
          setState({ includeInnervationInQuiz: false });
        } else {
          innChk.checked = st.includeInnervationInQuiz;
        }
      }
    }
    updateDedicatedQuizModeButtonsAvailability();
  }

  function isolateSelectedGroup() {
    const st = getState();
    const cols = getCollections();
    const validKeys = Array.from(cols.selectedExploreKeys).filter((k) => meshMap.has(k) && !hiddenKeys.has(k));
    if (validKeys.length === 0) {
      if (cols.isolatedKeys.size > 0 || st.isolatedKey) clearGroupIsolation();
      return;
    }
    const alreadySameGroup = cols.isolatedKeys.size > 0
      && cols.isolatedKeys.size === validKeys.length
      && validKeys.every((k) => cols.isolatedKeys.has(k));
    const alreadySameSingle = Boolean(st.isolatedKey) && validKeys.length === 1 && st.isolatedKey === validKeys[0];
    if (alreadySameGroup || alreadySameSingle) {
      clearGroupIsolation();
      return;
    }
    _pushMultiSelectUndo('isolate');
    setState({ isolatedKey: null });
    cols.isolatedKeys.clear();
    validKeys.forEach((k) => cols.isolatedKeys.add(k));
    meshMap.forEach((mesh, key) => {
      mesh.visible = cols.isolatedKeys.has(key);
    });
    focusCameraOnKeys(cols.isolatedKeys);
    refreshExploreHighlights();
    rebuildPinsForSelectedBone();
    updateMultiSelectUI();
    renderExploreCard(getState().selectedExploreKey);
  }

  function clearGroupIsolation() {
    _pushMultiSelectUndo('clear_isolate');
    setState({ isolatedKey: null });
    getCollections().isolatedKeys.clear();
    meshMap.forEach((mesh, key) => {
      mesh.visible = !hiddenKeys.has(key);
    });
    resetCameraToOverview();
    refreshExploreHighlights();
    rebuildPinsForSelectedBone();
    updateMultiSelectUI();
    renderExploreCard(getState().selectedExploreKey);
  }

  let _isTransitioningFade = false;
  const _fadeRegionLoadAttemptedKeys = new Set();

  function _resolveRealMountedKey(rawKey) {
    if (!rawKey) return { key: rawKey, mesh: null };
    const direct = meshMap.get(rawKey);
    if (direct && direct.parent && !direct.userData?.isGhostShellMesh && !direct.userData?.isTempOverlayMesh) {
      return { key: rawKey, mesh: direct };
    }
    if (typeof resolveCanonicalPartsKey === 'function') {
      const ck = resolveCanonicalPartsKey(rawKey);
      if (ck) {
        const cm = meshMap.get(ck);
        if (cm && cm.parent && !cm.userData?.isGhostShellMesh && !cm.userData?.isTempOverlayMesh) {
          return { key: ck, mesh: cm };
        }
      }
    }
    const norm = (s) => String(s || '')
      .replace(/[^a-z0-9]+/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
    const targetNorm = norm(rawKey);
    if (targetNorm) {
      for (const [k, m] of meshMap.entries()) {
        if (!m || !m.parent || m.userData?.isGhostShellMesh || m.userData?.isTempOverlayMesh) continue;
        if (norm(k) === targetNorm || norm(m.name) === targetNorm) {
          return { key: k, mesh: m };
        }
      }
      // Also match ignoring standalone trailing/inner parenthetical segment numerals if exact missed
      const loose = targetNorm.replace(/\b[ivx]+\b/g, '').replace(/\s+/g, ' ').trim();
      if (loose.length >= 8) {
        for (const [k, m] of meshMap.entries()) {
          if (!m || !m.parent || m.userData?.isGhostShellMesh || m.userData?.isTempOverlayMesh) continue;
          if (norm(k).replace(/\b[ivx]+\b/g, '').replace(/\s+/g, ' ').trim() === loose) {
            return { key: k, mesh: m };
          }
        }
      }
    }
    return { key: rawKey, mesh: direct || null };
  }

  async function toggleFadeOthersSelected() {
    if (_isTransitioningFade) return;
    const st = getState();
    let key = st.selectedExploreKey;
    if (!key) return;
    const origKey = key;
    const resolved = _resolveRealMountedKey(key);
    const activeMesh = resolved.mesh;
    if (resolved.key !== origKey && activeMesh && activeMesh.parent && !activeMesh.userData?.isTempOverlayMesh) {
      const stale = meshMap.get(origKey);
      if (stale?.userData?.isTempOverlayMesh) meshMap.delete(origKey);
      key = resolved.key;
      const cols = getCollections();
      cols.selectedExploreKeys.delete(origKey);
      cols.selectedExploreKeys.add(key);
      setState({ selectedExploreKey: key });
    }
    const isDetachedOrUnloaded = !activeMesh || !activeMesh.parent || Boolean(activeMesh.userData?.isGhostShellMesh || activeMesh.userData?.isTempOverlayMesh);
    const isTempOverlayActive = typeof hasTempCourseOverlay === 'function' && hasTempCourseOverlay();
    const gg = typeof getTempGhostBodyGroup === 'function' ? getTempGhostBodyGroup() : null;
    const isGhostActive = Boolean(gg && gg.visible);

    const ensureNotBlank = () => {
      let anyVisible = Boolean(gg && gg.visible);
      if (!anyVisible) {
        meshMap.forEach((m) => { if (m && m.visible) anyVisible = true; });
      }
      if (!anyVisible) {
        meshMap.forEach((m, k) => {
          if (m && !m.userData?.isGhostShellMesh) m.visible = !hiddenKeys.has(k);
        });
      }
    };

    if (isTempOverlayActive || (isDetachedOrUnloaded && !_fadeRegionLoadAttemptedKeys.has(key))) {
      // Branch A: remove dead temp clone from meshMap FIRST, await real region load, then restore view
      _isTransitioningFade = true;
      _fadeRegionLoadAttemptedKeys.add(origKey);
      _fadeRegionLoadAttemptedKeys.add(key);
      try {
        console.debug('[FadeOthers]', {
          branch: 'unghost',
          region: key,
          tempActive: isTempOverlayActive,
          ghostActive: isGhostActive,
          hasKey: meshMap.has(key),
          canonicalKey: typeof resolveCanonicalPartsKey === 'function' ? resolveCanonicalPartsKey(key) : null,
          activeMeshParent: Boolean(activeMesh?.parent),
          isTempOverlayMesh: Boolean(activeMesh?.userData?.isTempOverlayMesh)
        });
        clearBudgetedContextWindow();
        if (typeof clearTempCourseOverlay === 'function') clearTempCourseOverlay();
        if (typeof clearQuizGhost === 'function') clearQuizGhost();
        // Restore previously mounted activeRegions cleanly without forcing Full Body loads
        setState({ budgetedContextLock: false, fadeOthersKey: null, isolatedKey: null });
        meshMap.forEach((m, k) => {
          if (m && !m.userData?.isGhostShellMesh) m.visible = !hiddenKeys.has(k);
        });
        refreshExploreHighlights();
        ensureNotBlank();
        rebuildPinsForSelectedBone();
        updateMultiSelectUI();
        renderExploreCard(key);
        requestRender();
      } finally {
        _isTransitioningFade = false;
      }
      return;
    }

    // Branch B: already in normal view — standard Fade Others toggle
    console.debug('[FadeOthers]', { branch: 'fade', region: key, tempActive: false, ghostActive: Boolean(st.fadeOthersKey) });
    setState({ budgetedContextLock: false });
    clearBudgetedContextWindow();
    if (st.activeCourseTraceKey) {
      clearCourseTrace({ skipRefresh: true });
    }
    if (st.fadeOthersKey === key) {
      setState({ fadeOthersKey: null });
      if (typeof clearQuizGhost === 'function') clearQuizGhost();
      if (typeof clearTempCourseOverlay === 'function') clearTempCourseOverlay();
      meshMap.forEach((m, k) => {
        if (m && !m.userData?.isGhostShellMesh) m.visible = !hiddenKeys.has(k);
      });
    } else if (!activeMesh || !activeMesh.parent || activeMesh.userData?.isGhostShellMesh || activeMesh.userData?.isTempOverlayMesh) {
      // Missing from live meshMap or temp overlay mesh: render TRUE ghost mode
      // (ghost boy shell + faded surrounding meshes + target kept at full opacity 1.0)
      setState({ isolatedKey: null, fadeOthersKey: key });
      if (getCollections().isolatedKeys.size > 0) getCollections().isolatedKeys.clear();
      if (!activeMesh || !activeMesh.parent || activeMesh.userData?.isGhostShellMesh) {
        if (typeof showTempOutsideCourseOverlay === 'function') {
          await showTempOutsideCourseOverlay(key);
        }
      } else {
        // Keep existing temp overlay mesh at full opacity with highlight intact
        activeMesh.visible = true;
        if (activeMesh.material) {
          activeMesh.material.transparent = false;
          activeMesh.material.opacity = 1;
          activeMesh.material.depthWrite = true;
        }
      }
      const ggShow = typeof getTempGhostBodyGroup === 'function' ? getTempGhostBodyGroup() : null;
      const hasGhostShell = Boolean(ggShow && ggShow.children?.some((c) => c.userData?.isGhostShellMesh));
      meshMap.forEach((m) => {
        if (!m || m.userData?.isGhostShellMesh || m.userData?.isTempOverlayMesh) return;
        if (hasGhostShell) {
          m.visible = false;
        } else {
          m.visible = true;
          if (m.material) {
            m.material.transparent = true;
            m.material.opacity = 0.1;
            m.material.depthWrite = false;
          }
        }
      });
      if (ggShow && hasGhostShell) {
        ggShow.visible = true;
        ggShow.traverse((c) => { if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = true; });
      }
      updateMultiSelectUI();
      renderExploreCard(key);
      requestRender();
      return;
    } else {
      setState({ isolatedKey: null, fadeOthersKey: key });
      if (getCollections().isolatedKeys.size > 0) getCollections().isolatedKeys.clear();
    }
    refreshExploreHighlights();
    ensureNotBlank();
    rebuildPinsForSelectedBone();
    updateMultiSelectUI();
    renderExploreCard(key);
  }

  async function toggleIsolateSelected() {
    const st = getState();
    let key = st.selectedExploreKey;
    if (!key) return;
    setState({ budgetedContextLock: false });
    clearBudgetedContextWindow();
    if (st.activeCourseTraceKey) {
      clearCourseTrace({ skipRefresh: true });
    }
    setState({ fadeOthersKey: null });
    if (getCollections().isolatedKeys.size > 0) {
      clearGroupIsolation();
      return;
    }
    if (st.isolatedKey === key) {
      setState({ isolatedKey: null });
      if (typeof clearTempCourseOverlay === 'function') clearTempCourseOverlay();
      meshMap.forEach((m, k) => {
        if (m && !m.userData?.isGhostShellMesh) m.visible = !hiddenKeys.has(k);
      });
      resetCameraToOverview();
    } else {
      const resolved = _resolveRealMountedKey(key);
      if ((!resolved.mesh || !resolved.mesh.parent || resolved.mesh.userData?.isGhostShellMesh) && typeof ensureTargetMeshForAction === 'function') {
        const res = await ensureTargetMeshForAction(key, { showGhost: false });
        if (res?.key) key = res.key;
        setState({ isolatedKey: key });
        const gg = typeof getTempGhostBodyGroup === 'function' ? getTempGhostBodyGroup() : null;
        if (gg) gg.visible = false;
        meshMap.forEach((m, k) => {
          if (m && !m.userData?.isGhostShellMesh) {
            m.visible = (k === key || Boolean(m.userData?.isTempOverlayMesh));
          }
        });
        if (res?.mesh) focusCameraOnBone(key);
        updateMultiSelectUI();
        renderExploreCard(key);
        requestRender();
        return;
      }
      setState({ isolatedKey: resolved.key });
      focusCameraOnBone(resolved.key);
    }
    refreshExploreHighlights();
    rebuildPinsForSelectedBone();
    updateMultiSelectUI();
    renderExploreCard(getState().selectedExploreKey);
  }

  return {
    toggleHideMode,
    hideMeshByKey,
    undoLastHide,
    unhideAllMeshes,
    _pushMultiSelectUndo,
    _getHiddenOrModifiedCount,
    _syncFloatingMultiSelectExpanded,
    updateMultiSelectUI,
    setMultiSelectMode,
    _applySnapshotState,
    undoMultiSelectAction,
    restoreAllMultiSelectHidden,
    hideSelectedGroup,
    ghostSelectedGroup,
    fadeOthersSelectedGroup,
    selectBilateralPair,
    invertExploreSelection,
    toggleColorTagSelectedGroup,
    updateMultiSelectQuizBanner,
    isolateSelectedGroup,
    clearGroupIsolation,
    toggleFadeOthersSelected,
    toggleIsolateSelected
  };
}
