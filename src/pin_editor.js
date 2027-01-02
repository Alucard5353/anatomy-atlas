/**
 * src/pin_editor.js — Landmark pin persistence/export and Edit Pins mode
 * lifecycle (start/cancel/toggle/snapshot) extracted verbatim from app.js
 * (zero behavior changes).
 */
export function initPinEditor(ctx) {
  const {
    PINS_STORAGE_KEY,
    ACTIONS_STORAGE_KEY,
    PIN_MODE_STORAGE_KEY,
    getState,
    setState,
    getEffectiveBonePins,
    getSystemIdForEntry,
    getBoneLandmarksFlat,
    inferDefaultPinCategory,
    rebuildPinsForSelectedBone,
    renderExploreCard
  } = ctx;

  let _editSessionSnapshot = null;
  const _baselineEffectivePinsByKey = new Map();

  function captureBoneBaselineSnapshot(key) {
    if (!key || _baselineEffectivePinsByKey.has(key)) return;
    _baselineEffectivePinsByKey.set(key, clonePinRecord(getEffectiveBonePins(key)));
  }

  function getBaselineBonePins(key) {
    if (!key) return {};
    if (_editSessionSnapshot?.effectiveEntries?.[key]) {
      return _editSessionSnapshot.effectiveEntries[key];
    }
    if (_baselineEffectivePinsByKey.has(key)) {
      return _baselineEffectivePinsByKey.get(key);
    }
    return getEffectiveBonePins(key);
  }

  function serializePinsForExport(key) {
    const st = getState();
    const pins = getEffectiveBonePins(key);
    const isMuscle = getSystemIdForEntry(st.partsData[key]) === 'muscle';
    const out = {};
    Object.entries(pins).forEach(([name, rec]) => {
      if (isMuscle || rec.type === 'origin' || rec.type === 'insertion') {
        out[name] = { pos: rec.pos, type: rec.type };
      } else {
        out[name] = rec.pos;
      }
    });
    return out;
  }

  function savePinCoordinate(key, landmarkName, coords, pinType = null) {
    captureBoneBaselineSnapshot(key);
    const st = getState();
    if (!st.savedPins[key]) st.savedPins[key] = {};
    const entry = st.partsData[key];
    const isMuscle = getSystemIdForEntry(entry) === 'muscle';
    if (pinType && (isMuscle || pinType === 'origin' || pinType === 'insertion')) {
      st.savedPins[key][landmarkName] = { pos: coords, type: pinType };
    } else {
      st.savedPins[key][landmarkName] = coords;
    }
    localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(st.savedPins));
  }

  function removePinCoordinate(key, landmarkName) {
    captureBoneBaselineSnapshot(key);
    const st = getState();
    if (!st.savedPins[key]) st.savedPins[key] = {};
    if (st.partsData[key]?.landmarkPins && landmarkName in st.partsData[key].landmarkPins) {
      st.savedPins[key][landmarkName] = null;
    } else {
      delete st.savedPins[key][landmarkName];
    }
    if (Object.keys(st.savedPins[key]).length === 0) {
      delete st.savedPins[key];
    }
    localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(st.savedPins));
  }

  function clearBoneCustomPins(key) {
    captureBoneBaselineSnapshot(key);
    const st = getState();
    delete st.savedPins[key];
    delete st.savedActions[key];
    localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(st.savedPins));
    localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(st.savedActions));
  }

  function clonePinRecord(val) {
    return val === undefined ? null : JSON.parse(JSON.stringify(val));
  }

  function captureEditSessionSnapshot(key) {
    if (!key) {
      _editSessionSnapshot = null;
      return;
    }
    captureBoneBaselineSnapshot(key);
    const st = getState();
    const pairKey = st.partsData[key]?.pair || null;
    const entries = {};
    const effectiveEntries = {};
    entries[key] = clonePinRecord(st.savedPins[key]);
    effectiveEntries[key] = clonePinRecord(_baselineEffectivePinsByKey.get(key));
    if (pairKey) {
      captureBoneBaselineSnapshot(pairKey);
      entries[pairKey] = clonePinRecord(st.savedPins[pairKey]);
      effectiveEntries[pairKey] = clonePinRecord(_baselineEffectivePinsByKey.get(pairKey));
    }
    _editSessionSnapshot = { key, pairKey, entries, effectiveEntries };
  }

  function cancelEditPins() {
    const st = getState();
    const snap = _editSessionSnapshot;
    const targetKey = snap?.key || st.selectedExploreKey;
    if (snap?.entries) {
      Object.entries(snap.entries).forEach(([k, orig]) => {
        if (orig === null) {
          delete st.savedPins[k];
        } else {
          st.savedPins[k] = clonePinRecord(orig);
        }
      });
      localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(st.savedPins));
    }
    _editSessionSnapshot = null;
    setState({ editPinsMode: false });
    rebuildPinsForSelectedBone();
    renderExploreCard(targetKey);
  }

  function toggleEditPins() {
    const st = getState();
    if (!st.selectedExploreKey) return;
    const nextEdit = !st.editPinsMode;
    const patch = { editPinsMode: nextEdit };
    if (nextEdit) {
      captureEditSessionSnapshot(st.selectedExploreKey);
      if (st.pinDisplayMode === 'hide') {
        patch.pinDisplayMode = 'labels';
        localStorage.setItem(PIN_MODE_STORAGE_KEY, 'labels');
      }
      const entry = st.partsData[st.selectedExploreKey];
      const isMuscle = getSystemIdForEntry(entry) === 'muscle';
      const flat = getBoneLandmarksFlat(st.selectedExploreKey);
      const pins = getEffectiveBonePins(st.selectedExploreKey);
      let nextLandmark = st.activeLandmarkName;
      if (!nextLandmark || (!flat.some((l) => l.name === nextLandmark) && !pins[nextLandmark])) {
        const firstUnpinned = flat.find((l) => !pins[l.name]);
        nextLandmark = (firstUnpinned || flat[0])?.name || (isMuscle ? 'Origin' : null);
      }
      patch.activeLandmarkName = nextLandmark;
      if (isMuscle && nextLandmark) {
        patch.selectedMusclePinType = pins[nextLandmark]?.type || inferDefaultPinCategory(entry, nextLandmark, 'origin');
      }
      patch.calibrationStatusMsg = nextLandmark
        ? `Click on the 3D surface to place "${nextLandmark}".`
        : 'Select a landmark, then click on the 3D surface.';
    } else {
      _editSessionSnapshot = null;
    }
    setState(patch);
    rebuildPinsForSelectedBone();
    renderExploreCard(st.selectedExploreKey);
  }

  function enterEditPins() {
    if (!getState().editPinsMode) {
      toggleEditPins();
    }
  }

  function isEditingPins() {
    return Boolean(getState().editPinsMode);
  }

  return {
    serializePinsForExport,
    savePinCoordinate,
    removePinCoordinate,
    clearBoneCustomPins,
    clonePinRecord,
    captureEditSessionSnapshot,
    captureBoneBaselineSnapshot,
    getBaselineBonePins,
    cancelEditPins,
    toggleEditPins,
    enterEditPins,
    isEditingPins
  };
}
