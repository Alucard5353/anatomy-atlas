/**
 * src/explore_card.js — Explore-mode structure info card renderer and section helpers.
 * Zero circular imports; receives live state and callbacks via explicit context injection.
 */
import { stripLateralityGlobal } from './i18n.js';

export function renderExploreCardHeader(ctx, cardState) {
  const {
    key,
    primaryTitle,
    secondaryTitle,
    langMode,
    uiLang,
    selectedSubSurface,
    getCourseCranialNerveFamily,
    createBookmarkStarButton,
    resolveTtsLang,
    createSpeakButton,
    copyShareableViewLink,
    tUI,
    pinDisplayMode,
    setPinDisplayMode,
    showToast
  } = ctx;
  const header = document.createElement('div');
  header.className = 'explore-card-header';

  const titleRow = document.createElement('div');
  titleRow.className = 'explore-title-row';

  const enEl = document.createElement('div');
  enEl.className = 'explore-en';
  if (langMode === 'ar' || (langMode === 'both' && uiLang === 'ar')) enEl.dir = 'rtl';
  else if (langMode === 'ru' || langMode === 'en' || langMode === 'la') enEl.dir = 'ltr';

  const stripEnLaterality = (title) => String(title || '')
    .replace(/^(?:left|right)\s+/i, '')
    .replace(/\s*\(\s*(?:left|right|l|r)\s*\)\s*$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  const toTitleCaseEn = (text) => {
    const minor = new Set(['of', 'the', 'and', 'in', 'to', 'for', 'on', 'with', 'at', 'by', 'or']);
    return String(text || '').split(' ').map((word, idx) => {
      if (!word || /^[A-Z0-9]{2,}$/.test(word)) return word;
      const low = word.toLowerCase();
      if (idx > 0 && minor.has(low)) return low;
      return low.charAt(0).toUpperCase() + low.slice(1);
    }).join(' ');
  };
  const displayPrimary = (langMode === 'en' || (langMode === 'both' && uiLang === 'en'))
    ? (toTitleCaseEn(stripEnLaterality(primaryTitle)) || primaryTitle)
    : primaryTitle;

  const cnCardFam = getCourseCranialNerveFamily(key);
  enEl.textContent = (cnCardFam && !new RegExp(`\\b${cnCardFam.roman.replace(/\s+/g, '\\s*')}\\b`, 'i').test(displayPrimary))
    ? `${cnCardFam.roman} — ${displayPrimary}`
    : displayPrimary;

  const rightHeaderControls = document.createElement('div');
  rightHeaderControls.className = 'explore-header-controls';
  rightHeaderControls.style.display = 'flex';
  rightHeaderControls.style.alignItems = 'center';
  rightHeaderControls.style.gap = '6px';

  const starBtn = createBookmarkStarButton(key);
  const speakLang = resolveTtsLang(langMode === 'both' ? uiLang : langMode);
  const speakBtn = createSpeakButton(() => primaryTitle, speakLang);
  const fmaEl = document.createElement('span');
  fmaEl.className = 'explore-fma';
  fmaEl.textContent = String(key).replace(/\.(l|r)$/i, '');

  if (speakBtn) rightHeaderControls.appendChild(speakBtn);
  rightHeaderControls.appendChild(starBtn);

  const copyLinkBtn = document.createElement('button');
  copyLinkBtn.type = 'button';
  copyLinkBtn.className = 'star-btn copy-link-header-btn';
  copyLinkBtn.title = tUI('copyLinkBtn');
  copyLinkBtn.setAttribute('aria-label', tUI('copyLinkBtn'));
  copyLinkBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
  copyLinkBtn.style.display = 'inline-flex';
  copyLinkBtn.style.alignItems = 'center';
  copyLinkBtn.style.justifyContent = 'center';
  copyLinkBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    copyShareableViewLink();
  });
  rightHeaderControls.appendChild(copyLinkBtn);
  rightHeaderControls.appendChild(fmaEl);

  // Compact synced 'L' button shown in the smallest (minimal) info sheet mode
  const pinOrder = ['hide', 'dots', 'labels'];
  const modeLabel = (m) => (m === 'hide' ? tUI('pinModeHide') : m === 'dots' ? tUI('pinModeDots') : tUI('pinModeLabels'));
  const curPinMode = pinOrder.includes(pinDisplayMode) ? pinDisplayMode : 'hide';
  const pinCycleBtn = document.createElement('button');
  pinCycleBtn.type = 'button';
  pinCycleBtn.className = 'pin-mode-cycle-l-btn';
  pinCycleBtn.dataset.pinMode = curPinMode;
  pinCycleBtn.textContent = 'L';
  pinCycleBtn.title = `${tUI('landmarkPinsLabel')}: ${modeLabel(curPinMode)}`;
  pinCycleBtn.setAttribute('aria-label', `${tUI('landmarkPinsLabel')}: ${modeLabel(curPinMode)}`);
  pinCycleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const cur = pinOrder.includes(pinCycleBtn.dataset.pinMode) ? pinCycleBtn.dataset.pinMode : 'hide';
    const next = pinOrder[(pinOrder.indexOf(cur) + 1) % pinOrder.length];
    pinCycleBtn.dataset.pinMode = next;
    pinCycleBtn.title = `${tUI('landmarkPinsLabel')}: ${modeLabel(next)}`;
    pinCycleBtn.setAttribute('aria-label', `${tUI('landmarkPinsLabel')}: ${modeLabel(next)}`);
    if (typeof setPinDisplayMode === 'function') setPinDisplayMode(next);
    if (typeof showToast === 'function') showToast(`${tUI('landmarkPinsLabel')}: ${modeLabel(next)}`);
  });

  titleRow.appendChild(enEl);
  titleRow.appendChild(pinCycleBtn);
  titleRow.appendChild(rightHeaderControls);
  header.appendChild(titleRow);

  if (secondaryTitle && (langMode === 'both' || secondaryTitle.toLowerCase() !== primaryTitle.toLowerCase())) {
    const laEl = document.createElement('div');
    laEl.className = 'explore-la';
    laEl.textContent = secondaryTitle;
    header.appendChild(laEl);
  }
  if (cnCardFam && cnCardFam.foramen && cnCardFam.target) {
    const ftEl = document.createElement('div');
    ftEl.className = 'explore-subsurface';
    const ftLabel = uiLang === 'ru' ? 'Отверстие → Цель' : uiLang === 'ar' ? 'الثقبة ← الهدف' : 'Exit Foramen → Target';
    const ftForamen = cnCardFam.foramen[uiLang] || cnCardFam.foramen.en;
    const ftTarget = cnCardFam.target[uiLang] || cnCardFam.target.en;
    ftEl.textContent = `${ftLabel}: ${ftForamen} → ${ftTarget}`;
    header.appendChild(ftEl);
  }
  if (selectedSubSurface) {
    const subEl = document.createElement('div');
    subEl.className = 'explore-subsurface';
    subEl.textContent = `Surface: ${selectedSubSurface}`;
    header.appendChild(subEl);
  }

  return header;
}

export function renderExploreCardActions(ctx, cardState) {
  const {
    uiLang,
    fadeOthersKey,
    editPinsMode,
    windowPulseTarget,
    activeCourseTraceKey,
    tUI,
    focusCameraOnBone,
    toggleFadeOthersSelected,
    toggleIsolateSelected,
    showAllAndResetExplore,
    toggleEditPins,
    stopHighlightPulse,
    isCourseTraceEligible,
    isWindowActive,
    toggleOpenWindowSelected,
    pulseHighlightMesh,
    ensureTargetMeshForAction,
    toggleCourseTrace,
    meshMap
  } = ctx;
  const { key, isIsolated } = cardState;

  const actions = document.createElement('div');
  actions.className = 'explore-actions';

  const centerBtn = document.createElement('button');
  centerBtn.type = 'button';
  centerBtn.className = 'action-btn action-btn-primary';
  centerBtn.textContent = tUI('centerBtn');
  centerBtn.addEventListener('click', async () => {
    let targetKey = key;
    if ((!meshMap || !meshMap.has(targetKey)) && typeof ensureTargetMeshForAction === 'function') {
      const res = await ensureTargetMeshForAction(targetKey, { showGhost: false });
      if (res?.key) targetKey = res.key;
    }
    focusCameraOnBone(targetKey);
  });

  const isFaded = fadeOthersKey === key;
  const fadeOthersBtn = document.createElement('button');
  fadeOthersBtn.type = 'button';
  fadeOthersBtn.className = `action-btn${isFaded ? ' active' : ''}`;
  fadeOthersBtn.textContent = tUI('fadeOthersBtn');
  fadeOthersBtn.addEventListener('click', toggleFadeOthersSelected);

  const isolateBtn = document.createElement('button');
  isolateBtn.type = 'button';
  isolateBtn.className = `action-btn${isIsolated ? ' active' : ''}`;
  isolateBtn.textContent = isIsolated ? tUI('isolatedBtn') : tUI('isolateBtn');
  isolateBtn.addEventListener('click', toggleIsolateSelected);

  const showAllBtn = document.createElement('button');
  showAllBtn.type = 'button';
  showAllBtn.className = 'action-btn';
  showAllBtn.textContent = tUI('showAllBtn');
  showAllBtn.title = 'Show all bones and reset camera';
  showAllBtn.addEventListener('click', showAllAndResetExplore);

  const editPinsBtn = document.createElement('button');
  editPinsBtn.type = 'button';
  editPinsBtn.className = `action-btn action-btn-utility${editPinsMode ? ' active-edit' : ''}`;
  editPinsBtn.textContent = editPinsMode ? tUI('editingBtn') : tUI('editPinsBtn');
  editPinsBtn.addEventListener('click', toggleEditPins);

  if (windowPulseTarget && windowPulseTarget.key !== key) {
    stopHighlightPulse();
  }
  const hasTrace = isCourseTraceEligible(key);
  const isWindowOpen = isWindowActive();
  const openWindowBtn = document.createElement('button');
  openWindowBtn.type = 'button';
  openWindowBtn.className = `action-btn action-btn-primary open-window-btn${isWindowOpen ? ' active' : ''}`;
  openWindowBtn.textContent = uiLang === 'ru'
    ? (isWindowOpen ? 'Закрыть окно' : 'Открыть окно')
    : uiLang === 'ar'
      ? (isWindowOpen ? 'إغلاق النافذة' : 'فتح نافذة')
      : uiLang === 'es'
        ? (isWindowOpen ? 'Cerrar ventana' : 'Abrir ventana')
        : (isWindowOpen ? 'Close Window' : 'Open Window');
  openWindowBtn.setAttribute('aria-pressed', String(isWindowOpen));
  openWindowBtn.addEventListener('click', toggleOpenWindowSelected);

  const isHighlighting = Boolean(windowPulseTarget && windowPulseTarget.key === key);
  const highlightBtn = document.createElement('button');
  highlightBtn.type = 'button';
  highlightBtn.dataset.key = key;
  highlightBtn.className = `action-btn action-btn-primary highlight-btn${isHighlighting ? ' active' : ''}`;
  highlightBtn.textContent = uiLang === 'ru'
    ? 'Подсветка'
    : uiLang === 'ar'
      ? 'تمييز'
      : uiLang === 'es'
        ? 'Resaltar'
        : 'Highlight';
  highlightBtn.setAttribute('aria-pressed', String(isHighlighting));
  highlightBtn.addEventListener('click', async () => {
    let targetKey = key;
    let targetMesh = meshMap?.get(targetKey) || null;
    if ((!targetMesh || !targetMesh.parent || targetMesh.userData?.isTempOverlayMesh) && typeof ensureTargetMeshForAction === 'function') {
      const res = await ensureTargetMeshForAction(targetKey, { showGhost: false });
      if (res?.key) targetKey = res.key;
      if (res?.mesh) targetMesh = res.mesh;
    }
    const res = pulseHighlightMesh(targetKey, 4000, targetMesh);
    if (res && res.ok === false && typeof ctx.showToast === 'function') {
      ctx.showToast('No matching 3D mesh found to highlight.');
    }
  });

  // Row 1 (3 cols): Center · Open Window · Highlight
  actions.appendChild(centerBtn);
  actions.appendChild(openWindowBtn);
  actions.appendChild(highlightBtn);
  // Row 2 (3 cols): Fade Others · Isolate · Show All
  actions.appendChild(fadeOthersBtn);
  actions.appendChild(isolateBtn);
  actions.appendChild(showAllBtn);
  // Row 3: Trace Course + Edit Pins (2 balanced cols when eligible) or Edit Pins (full-width)
  if (hasTrace) {
    const isTracing = activeCourseTraceKey === key;
    const traceBtn = document.createElement('button');
    traceBtn.type = 'button';
    traceBtn.className = `action-btn action-btn-primary trace-course-btn half-span${isTracing ? ' active' : ''}`;
    traceBtn.textContent = uiLang === 'ru'
      ? (isTracing ? 'Ход показан' : 'Проследить ход')
      : uiLang === 'ar'
        ? (isTracing ? 'المسار ظاهر' : 'تتبع المسار')
        : uiLang === 'es'
          ? (isTracing ? 'Recorrido activo' : 'Trazar recorrido')
          : (isTracing ? 'Tracing Course' : 'Trace Course');
    traceBtn.addEventListener('click', () => toggleCourseTrace(key));
    editPinsBtn.classList.add('half-span');
    actions.appendChild(traceBtn);
  } else {
    editPinsBtn.classList.add('full-span');
  }
  actions.appendChild(editPinsBtn);

  return actions;
}

export function renderExploreCardPinControls(ctx, cardState) {
  const { pinDisplayMode, tUI, setPinDisplayMode, exportAnkiCsv } = ctx;
  const { key, pinCount } = cardState;

  const pinModeWrap = document.createElement('div');
  pinModeWrap.className = 'pin-mode-wrap';

  const pinModeLabel = document.createElement('div');
  pinModeLabel.className = 'pin-mode-label';
  const leftLabel = document.createElement('span');
  leftLabel.textContent = tUI('landmarkPinsLabel');
  const rightMeta = document.createElement('span');
  rightMeta.className = 'pin-mode-meta';
  const countSpan = document.createElement('span');
  countSpan.textContent = `${pinCount} ${tUI('placedSuffix')}`;
  rightMeta.appendChild(countSpan);

  if (typeof exportAnkiCsv === 'function') {
    const ankiBtn = document.createElement('button');
    ankiBtn.type = 'button';
    ankiBtn.className = 'pin-inline-action-btn';
    ankiBtn.textContent = (typeof tUI === 'function' && tUI('exportAnkiCsvBtn')) || 'Export Anki CSV';
    ankiBtn.title = 'Download Anki-importable CSV for this structure and its pins';
    ankiBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      exportAnkiCsv({ source: 'structure', partKey: key });
    });
    rightMeta.appendChild(ankiBtn);
  }

  pinModeLabel.appendChild(leftLabel);
  pinModeLabel.appendChild(rightMeta);
  pinModeWrap.appendChild(pinModeLabel);

  const pinModeToggle = document.createElement('div');
  pinModeToggle.className = 'pin-mode-toggle';
  pinModeToggle.setAttribute('role', 'group');
  pinModeToggle.setAttribute('aria-label', 'Landmark pin display mode');

  [
    { id: 'hide', label: tUI('pinModeHide') },
    { id: 'dots', label: tUI('pinModeDots') },
    { id: 'labels', label: tUI('pinModeLabels') }
  ].forEach(({ id, label }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pin-mode-btn${pinDisplayMode === id ? ' active' : ''}`;
    btn.textContent = label;
    btn.addEventListener('click', () => setPinDisplayMode(id));
    pinModeToggle.appendChild(btn);
  });

  pinModeWrap.appendChild(pinModeToggle);
  return pinModeWrap;
}

export function renderExploreCardCourseLineage(ctx, cardState) {
  const {
    uiLang,
    partsData,
    meshMap,
    getCourseLineageSteps,
    resolveLocalizedPartName,
    refreshExploreHighlights,
    focusCameraOnBone,
    setSelectedExploreKey,
    onReRender
  } = ctx;
  const { key } = cardState;

  const courseSteps = getCourseLineageSteps(key);
  if (!Array.isArray(courseSteps) || courseSteps.length <= 1) return null;

  const courseWrap = document.createElement('div');
  courseWrap.className = 'course-lineage-box';

  const courseLbl = document.createElement('div');
  courseLbl.className = 'course-lineage-label';
  courseLbl.style.color = courseSteps[0].color || '#38bdf8';
  courseLbl.textContent = uiLang === 'ru'
    ? 'ХОД / ЦЕПОЧКА'
    : uiLang === 'ar'
      ? 'المسار'
      : uiLang === 'es'
        ? 'RECORRIDO'
        : 'COURSE';
  courseWrap.appendChild(courseLbl);

  const flowEl = document.createElement('div');
  flowEl.className = 'course-lineage-track';
  courseSteps.forEach((step, idx) => {
    if (idx > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'course-lineage-arrow';
      arrow.textContent = '→';
      flowEl.appendChild(arrow);
    }
    const canJump = Boolean(!step.isSelected && step.key && meshMap.has(step.key));
    const nodeEl = document.createElement(canJump ? 'button' : 'span');
    nodeEl.className = `course-lineage-chip${canJump ? ' is-clickable' : ''}${step.isSelected ? ' is-selected' : ''}${step.isOrigin ? ' is-origin' : ''}`;
    nodeEl.style.setProperty('--chip-accent', step.color || '#38bdf8');
    if (canJump) {
      nodeEl.type = 'button';
      nodeEl.addEventListener('click', () => {
        setSelectedExploreKey(step.key);
        onReRender(step.key);
        refreshExploreHighlights();
        focusCameraOnBone(step.key);
      });
    }
    const locStep = (step.key && (uiLang === 'es' || uiLang === 'ar' || uiLang === 'ru'))
      ? resolveLocalizedPartName(step.key, partsData[step.key], uiLang)
      : '';
    nodeEl.textContent = locStep || step.label;
    flowEl.appendChild(nodeEl);
  });
  courseWrap.appendChild(flowEl);
  return courseWrap;
}

export function renderExploreCardCalibrationBox(ctx, cardState) {
  const {
    partsData,
    savedActions,
    LANDMARK_CATEGORIES,
    PINS_STORAGE_KEY,
    SUGGEST_EDIT_URL_BASE,
    tUI,
    formatCapitalized,
    serializePinsForExport,
    copyTextToClipboard,
    savePinCoordinate,
    getEffectiveBonePins,
    rebuildPinsForSelectedBone,
    inferDefaultPinCategory,
    selectLandmark,
    getEffectiveMuscleAction,
    saveMuscleAction,
    hasBilateralLandmarks,
    removePinCoordinate,
    getOppositeSideLandmarkName,
    clearBoneCustomPins,
    showToast,
    cancelEditPins,
    getSelectedMusclePinType,
    setSelectedMusclePinType,
    getActiveLandmarkName,
    setActiveLandmarkName,
    getCalibrationStatusMsg,
    setCalibrationStatusMsg,
    getMirrorToPair,
    setMirrorToPair,
    getActiveActionLabelEl,
    onReRender
  } = ctx;
  const { key, entry, isMuscle, landmarks, pins } = cardState;

  if (typeof ctx.captureBoneBaselineSnapshot === 'function') {
    ctx.captureBoneBaselineSnapshot(key);
  }

  const calBox = document.createElement('div');
  calBox.className = 'calibration-box';

  const calHeader = document.createElement('div');
  calHeader.className = 'calibration-header';

  const calTitle = document.createElement('span');
  calTitle.className = 'calibration-title';
  calTitle.textContent = 'Pin Calibration';

  const copyGroup = document.createElement('div');
  copyGroup.className = 'calibration-copy-group';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'mini-btn accent';
  const pairKey = entry.pair && partsData[entry.pair] ? entry.pair : null;
  copyBtn.textContent = pairKey ? 'Copy Pair JSON' : 'Copy JSON';
  copyBtn.addEventListener('click', async () => {
    const currentPins = serializePinsForExport(key);
    const customAction = savedActions[key];
    let snippet;
    if (pairKey) {
      const pairPins = serializePinsForExport(pairKey);
      const payload = {
        [key]: { landmarkPins: currentPins, ...(customAction ? { actionLabel: customAction } : {}) },
        [pairKey]: { landmarkPins: pairPins, ...(savedActions[pairKey] ? { actionLabel: savedActions[pairKey] } : {}) }
      };
      snippet = JSON.stringify(payload, null, 2);
    } else {
      snippet = `"landmarkPins": ${JSON.stringify(currentPins, null, 2)}`;
      if (customAction) {
        snippet += `,\n"actionLabel": ${JSON.stringify(customAction)}`;
      }
    }
    const ok = await copyTextToClipboard(snippet);
    const prevLabel = pairKey ? 'Copy Pair JSON' : 'Copy JSON';
    copyBtn.textContent = ok ? 'Copied!' : 'Copy failed';
    setTimeout(() => { copyBtn.textContent = prevLabel; }, 1400);
  });
  copyGroup.appendChild(copyBtn);

  const copyAllBtn = document.createElement('button');
  copyAllBtn.type = 'button';
  copyAllBtn.className = 'mini-btn';
  copyAllBtn.textContent = 'Copy All';
  copyAllBtn.title = 'Copy pins for all calibrated structures';
  copyAllBtn.addEventListener('click', async () => {
    const allPins = {};
    Object.keys(partsData).forEach((k) => {
      const bp = serializePinsForExport(k);
      if (Object.keys(bp).length > 0) allPins[k] = bp;
    });
    const ok = await copyTextToClipboard(JSON.stringify(allPins, null, 2));
    copyAllBtn.textContent = ok ? 'Copied!' : 'Failed';
    setTimeout(() => { copyAllBtn.textContent = 'Copy All'; }, 1400);
  });
  copyGroup.appendChild(copyAllBtn);

  calHeader.appendChild(calTitle);
  calHeader.appendChild(copyGroup);
  calBox.appendChild(calHeader);

  // Muscle-specific Pin Type selector (Origin / Insertion / Other)
  if (isMuscle) {
    const typeToggle = document.createElement('div');
    typeToggle.className = 'pin-type-toggle';
    typeToggle.setAttribute('role', 'group');
    typeToggle.setAttribute('aria-label', 'Muscle pin type');

    [
      { id: 'origin', label: 'Origin', dotClass: 'origin' },
      { id: 'insertion', label: 'Insertion', dotClass: 'insertion' },
      { id: 'other', label: 'Other', dotClass: '' }
    ].forEach(({ id, label, dotClass }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pin-type-btn${getSelectedMusclePinType() === id ? ` active-${id}` : ''}`;
      if (dotClass) {
        const d = document.createElement('span');
        d.className = `legend-dot ${dotClass}`;
        btn.appendChild(d);
      }
      btn.appendChild(document.createTextNode(label));
      btn.addEventListener('click', () => {
        setSelectedMusclePinType(id);
        const curLandmark = getActiveLandmarkName();
        if (curLandmark && pins[curLandmark]) {
          savePinCoordinate(key, curLandmark, pins[curLandmark].pos, id);
          if (pairKey && getMirrorToPair()) {
            const pairPins = getEffectiveBonePins(pairKey);
            if (pairPins[curLandmark]) {
              savePinCoordinate(pairKey, curLandmark, pairPins[curLandmark].pos, id);
            }
          }
          rebuildPinsForSelectedBone();
        }
        onReRender(key);
      });
      typeToggle.appendChild(btn);
    });
    calBox.appendChild(typeToggle);
  }

  const selectEl = document.createElement('select');
  selectEl.id = 'pin-landmark-select';
  selectEl.className = 'calibration-select';

  const curActiveLandmark = getActiveLandmarkName();
  const listedNames = new Set();
  LANDMARK_CATEGORIES.forEach(({ key: catKey, title }) => {
    const items = landmarks[catKey] || [];
    if (!items.length) return;
    const groupEl = document.createElement('optgroup');
    groupEl.label = title;
    items.forEach((item) => {
      const name = typeof item === 'string' ? item : item.name;
      listedNames.add(name);
      const opt = document.createElement('option');
      opt.value = name;
      const pinRec = pins[name];
      const tag = pinRec ? (pinRec.type === 'origin' ? '[O] ' : pinRec.type === 'insertion' ? '[I] ' : '✓ ') : '○ ';
      opt.textContent = `${tag}${name}`;
      if (name === curActiveLandmark) opt.selected = true;
      groupEl.appendChild(opt);
    });
    selectEl.appendChild(groupEl);
  });

  // Include custom multi-origin / multi-insertion slots for muscles
  if (isMuscle) {
    const customNames = Object.keys(pins).filter((n) => !listedNames.has(n));
    const muscleGroup = document.createElement('optgroup');
    muscleGroup.label = 'Custom Muscle Pins';
    const defaultCustom = ['Origin 1', 'Origin 2', 'Insertion 1', 'Insertion 2'];
    const mergedCustom = Array.from(new Set([...customNames, ...defaultCustom]));
    mergedCustom.forEach((name) => {
      const opt = document.createElement('option');
      opt.value = name;
      const pinRec = pins[name];
      const tag = pinRec ? (pinRec.type === 'origin' ? '[O] ' : pinRec.type === 'insertion' ? '[I] ' : '✓ ') : '+ ';
      opt.textContent = `${tag}${name}`;
      if (name === curActiveLandmark) opt.selected = true;
      muscleGroup.appendChild(opt);
    });
    selectEl.appendChild(muscleGroup);
  }

  selectEl.addEventListener('change', () => {
    const chosen = selectEl.value;
    setActiveLandmarkName(chosen);
    if (isMuscle) {
      setSelectedMusclePinType(pins[chosen]?.type || inferDefaultPinCategory(entry, chosen, getSelectedMusclePinType()));
    }
    setCalibrationStatusMsg(`Click on the 3D surface to place "${chosen}".`);
    selectLandmark(chosen);
    onReRender(key);
  });
  calBox.appendChild(selectEl);

  // Optional Action Direction Note input for muscles
  if (isMuscle) {
    const actionInput = document.createElement('input');
    actionInput.type = 'text';
    actionInput.id = 'muscle-action-input';
    actionInput.className = 'calibration-input';
    actionInput.placeholder = 'Action arrow label (e.g., Elevates mandible)';
    actionInput.value = getEffectiveMuscleAction(key);
    actionInput.addEventListener('input', () => {
      saveMuscleAction(key, actionInput.value);
      if (pairKey && getMirrorToPair()) {
        saveMuscleAction(pairKey, actionInput.value);
      }
      const actionLabelEl = getActiveActionLabelEl();
      if (actionLabelEl) {
        actionLabelEl.textContent = getEffectiveMuscleAction(key);
      }
    });
    calBox.appendChild(actionInput);
  }

  const canSelfMirror = !pairKey && hasBilateralLandmarks(key);
  if (pairKey || canSelfMirror) {
    const mirrorLabel = document.createElement('label');
    mirrorLabel.className = 'mirror-toggle';

    const mirrorCheckbox = document.createElement('input');
    mirrorCheckbox.type = 'checkbox';
    mirrorCheckbox.id = 'mirror-pair-checkbox';
    mirrorCheckbox.checked = getMirrorToPair();
    mirrorCheckbox.addEventListener('change', () => {
      setMirrorToPair(mirrorCheckbox.checked);
    });

    const mirrorText = document.createElement('span');
    if (pairKey) {
      const pairEn = formatCapitalized(partsData[pairKey].answers?.en?.[0] || pairKey);
      mirrorText.textContent = `Mirror to Pair (${pairEn})`;
    } else {
      mirrorText.textContent = 'Auto-mirror Left ↔ Right across midline';
    }

    mirrorLabel.appendChild(mirrorCheckbox);
    mirrorLabel.appendChild(mirrorText);
    calBox.appendChild(mirrorLabel);
  }

  const statusEl = document.createElement('div');
  statusEl.id = 'calibration-status';
  statusEl.className = 'calibration-status';
  statusEl.textContent = getCalibrationStatusMsg();
  calBox.appendChild(statusEl);

  const calFooter = document.createElement('div');
  calFooter.className = 'calibration-footer';

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'mini-btn danger';
  removeBtn.textContent = 'Remove Pin';
  removeBtn.addEventListener('click', () => {
    const curLandmark = getActiveLandmarkName();
    if (!curLandmark) return;
    removePinCoordinate(key, curLandmark);
    const shouldMirror = getMirrorToPair();
    const oppositeLandmark = !pairKey && shouldMirror ? getOppositeSideLandmarkName(curLandmark) : null;
    if (pairKey && shouldMirror) {
      removePinCoordinate(pairKey, curLandmark);
      setCalibrationStatusMsg(`Removed "${curLandmark}" on both sides.`);
    } else if (oppositeLandmark) {
      removePinCoordinate(key, oppositeLandmark);
      setCalibrationStatusMsg(`Removed "${curLandmark}" and "${oppositeLandmark}".`);
    } else {
      setCalibrationStatusMsg(`Removed pin for "${curLandmark}".`);
    }
    rebuildPinsForSelectedBone();
    onReRender(key);
  });

  const clearBoneBtn = document.createElement('button');
  clearBoneBtn.type = 'button';
  clearBoneBtn.className = 'mini-btn danger';
  clearBoneBtn.textContent = 'Clear Bone';
  clearBoneBtn.addEventListener('click', () => {
    clearBoneCustomPins(key);
    setCalibrationStatusMsg('Cleared saved pins for this bone.');
    rebuildPinsForSelectedBone();
    onReRender(key);
  });

  const exportJsonBtn = document.createElement('button');
  exportJsonBtn.type = 'button';
  exportJsonBtn.className = 'mini-btn accent';
  exportJsonBtn.textContent = tUI('exportJsonBtn');
  exportJsonBtn.addEventListener('click', async () => {
    const payload = {};
    let stored = {};
    try {
      stored = JSON.parse(localStorage.getItem(PINS_STORAGE_KEY) || '{}') || {};
    } catch {
      stored = {};
    }
    Object.entries(stored).forEach(([k, pMap]) => {
      if (pMap && typeof pMap === 'object' && Object.keys(pMap).length > 0) {
        payload[k] = { landmarkPins: pMap };
      }
    });
    if (key) {
      const activePins = serializePinsForExport(key);
      if (Object.keys(activePins).length > 0) {
        payload[key] = {
          landmarkPins: activePins,
          ...(savedActions[key] ? { actionLabel: savedActions[key] } : {})
        };
      }
    }
    const jsonText = JSON.stringify(payload, null, 2);
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(jsonText);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (copied) {
      showToast(tUI('copiedJsonToast'));
      const prev = exportJsonBtn.textContent;
      exportJsonBtn.textContent = tUI('copiedJsonToast');
      setTimeout(() => { exportJsonBtn.textContent = prev; }, 1400);
    } else {
      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pin-overrides.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(tUI('exportJsonBtn'));
    }
  });

  const suggestEditBtn = document.createElement('button');
  suggestEditBtn.type = 'button';
  suggestEditBtn.className = 'mini-btn';
  suggestEditBtn.textContent = tUI('suggestEditBtn');
  suggestEditBtn.addEventListener('click', () => {
    const enName = entry?.answers?.en?.[0] || key;
    const laName = entry?.answers?.la?.[0] || '';
    const curLandmark = getActiveLandmarkName();
    const activePins = serializePinsForExport(key);
    const r5 = (n) => (Number.isFinite(n) ? Number(n.toFixed(5)) : n);
    const roundPos = (arr) => (Array.isArray(arr) ? arr.map(r5) : arr);

    // Round pin coordinates to 5 decimals to stay comfortably under GitHub URL limits
    const roundedPins = {};
    Object.entries(activePins || {}).forEach(([pName, rec]) => {
      if (rec && Array.isArray(rec.pos)) {
        roundedPins[pName] = { ...rec, pos: roundPos(rec.pos) };
      } else if (Array.isArray(rec)) {
        roundedPins[pName] = roundPos(rec);
      } else {
        roundedPins[pName] = rec;
      }
    });

    // Snapshot the pre-edit merged effective pin map once on calibration box open
    if (typeof ctx.captureBoneBaselineSnapshot === 'function') {
      ctx.captureBoneBaselineSnapshot(key);
    }
    const meta = typeof ctx.getSuggestEditContext === 'function' ? ctx.getSuggestEditContext(key) : null;

    // Diff against the pre-edit merged effective pin map (never raw entry.landmarkPins alone)
    const origPins = meta?.baselinePins || {};
    const changedLines = [];
    const changedPinsOnly = {};
    const seenKeys = new Set();
    Object.entries(roundedPins).forEach(([pName, rec]) => {
      seenKeys.add(pName);
      const nextPos = Array.isArray(rec) ? rec : rec?.pos;
      const origRaw = origPins[pName];
      const origPos = Array.isArray(origRaw) ? origRaw : origRaw?.pos;
      if (!Array.isArray(nextPos)) return;
      if (!Array.isArray(origPos)) {
        changedLines.push(`${pName}: [new] -> [${nextPos.join(', ')}]`);
        changedPinsOnly[pName] = rec;
      } else {
        const oR = roundPos(origPos);
        const rawNext = Array.isArray(activePins[pName]) ? activePins[pName] : activePins[pName]?.pos;
        const moved = Array.isArray(rawNext)
          ? (Math.abs(origPos[0] - rawNext[0]) > 1e-6 || Math.abs(origPos[1] - rawNext[1]) > 1e-6 || Math.abs(origPos[2] - rawNext[2]) > 1e-6)
          : (oR[0] !== nextPos[0] || oR[1] !== nextPos[1] || oR[2] !== nextPos[2]);
        if (moved) {
          changedLines.push(`${pName}: [${oR.join(', ')}] -> [${nextPos.join(', ')}]`);
          changedPinsOnly[pName] = rec;
        }
      }
    });
    Object.entries(origPins).forEach(([pName, origRaw]) => {
      if (seenKeys.has(pName)) return;
      const origPos = Array.isArray(origRaw) ? origRaw : origRaw?.pos;
      if (!Array.isArray(origPos)) return;
      changedLines.push(`${pName}: [${roundPos(origPos).join(', ')}] -> [removed]`);
      changedPinsOnly[pName] = null;
    });

    const regionLabel = meta?.region || 'unknown';
    const sliceLabel = meta?.sliceAxis || 'Off';
    const viewLink = meta?.viewLink || '';
    const camPosStr = meta?.cameraPose?.position ? `[${roundPos(meta.cameraPose.position).join(', ')}]` : 'n/a';
    const camTgtStr = meta?.cameraPose?.target ? `[${roundPos(meta.cameraPose.target).join(', ')}]` : 'n/a';

    const hasChanges = changedLines.length > 0;
    const selRec = curLandmark ? roundedPins[curLandmark] : null;
    const selPos = Array.isArray(selRec) ? selRec : selRec?.pos;
    const selCoordsStr = Array.isArray(selPos) ? `[${selPos.join(', ')}]` : 'unplaced';

    const title = `[Pin Edit] ${enName}${curLandmark ? ` — ${curLandmark}` : ''}`;
    const bodyLines = [];
    if (!hasChanges) {
      bodyLines.push('NO LANDMARK HAS BEEN CHANGED', '');
    }
    bodyLines.push(
      '**Context:**',
      `- **Region:** ${regionLabel}`,
      `- **Mesh Key:** \`${key}\``,
      `- **Slice Axis:** ${sliceLabel}`,
      viewLink
        ? `- **View Link:** ${viewLink}`
        : `- **Camera Pose:** pos ${camPosStr} / target ${camTgtStr}`,
      ...(hasChanges ? [`- **Changed Pin(s):** ${changedLines.join('; ')}`] : []),
      '',
      `**Structure (EN):** ${enName}`,
      ...(laName ? [`**Structure (Latin):** ${laName}`] : []),
      `**Selected Pin:** ${curLandmark || 'General / All pins'}`,
      `**Selected Pin Coords:** ${selCoordsStr}`
    );

    if (hasChanges) {
      const payloadObj = {
        [key]: {
          landmarkPins: changedPinsOnly,
          ...(savedActions[key] ? { actionLabel: savedActions[key] } : {})
        }
      };
      let pinJson = JSON.stringify(payloadObj);
      if (pinJson.length < 2200) {
        pinJson = JSON.stringify(payloadObj, null, 2);
      }
      bodyLines.push(
        '',
        '**Edited JSON Coordinates:**',
        '```json',
        pinJson,
        '```'
      );
    }

    bodyLines.push('', 'Reason for edit / note: ...');
    const body = bodyLines.join('\n');
    const url = `${SUGGEST_EDIT_URL_BASE}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  });

  const copyBlindBtn = document.createElement('button');
  copyBlindBtn.type = 'button';
  copyBlindBtn.className = 'mini-btn accent';
  copyBlindBtn.textContent = 'Copy Blind Link';
  copyBlindBtn.title = 'Copy a shareable Blind-Pin quiz link for the selected landmark';
  copyBlindBtn.addEventListener('click', () => {
    const curLandmark = getActiveLandmarkName();
    if (!curLandmark) {
      showToast('Select a landmark first to copy a Blind-Pin link.');
      return;
    }
    if (typeof ctx.copyBlindPinLink === 'function') {
      ctx.copyBlindPinLink(curLandmark, key);
    }
  });

  const cancelEditBtn = document.createElement('button');
  cancelEditBtn.type = 'button';
  cancelEditBtn.className = 'mini-btn';
  cancelEditBtn.textContent = tUI('cancelEditBtn');
  cancelEditBtn.addEventListener('click', cancelEditPins);

  calFooter.appendChild(exportJsonBtn);
  calFooter.appendChild(copyBlindBtn);
  calFooter.appendChild(suggestEditBtn);
  calFooter.appendChild(removeBtn);
  calFooter.appendChild(clearBoneBtn);
  calFooter.appendChild(cancelEditBtn);
  calBox.appendChild(calFooter);

  return calBox;
}

export function renderExploreCardLandmarks(ctx, cardState) {
  const {
    uiLang,
    editPinsMode,
    LANDMARK_CATEGORIES,
    tUI,
    getSystemIdForEntry,
    tLandmarkCategoryTitle,
    translateZAnatomyGroupAr,
    translateZAnatomyGroupRu,
    resolveLocalizedPartName,
    getCourseKeySide,
    inferDefaultPinCategory,
    getActiveLandmarkName,
    setSelectedMusclePinType,
    setCalibrationStatusMsg,
    selectLandmark,
    getBoneLandmarksFlat,
    isPlaceholderPinName,
    formatPlacedPinName,
    copyBlindPinLink,
    getBlindPinState,
    onReRender
  } = ctx;
  const { key, entry, isMuscle, landmarks, pins } = cardState;

  const groupsContainer = document.createElement('div');
  groupsContainer.className = 'landmark-groups';
  const curActiveLandmark = getActiveLandmarkName();
  const blindState = typeof getBlindPinState === 'function' ? getBlindPinState() : null;
  const isBlindUnrevealed = Boolean(blindState && !blindState.revealed && blindState.key === key);

  LANDMARK_CATEGORIES.forEach(({ key: catKey, title }) => {
    const items = landmarks[catKey];
    if (!items || !items.length) return;
    const locItems = uiLang === 'ar'
      ? (entry.landmarksAr?.[catKey] || [])
      : uiLang === 'ru'
        ? (entry.landmarksRu?.[catKey] || [])
        : uiLang === 'es'
          ? (entry.landmarksEs?.[catKey] || [])
          : [];
    const section = document.createElement('div');

    const titleEl = document.createElement('div');
    titleEl.className = 'landmark-group-title';
    const swatch = document.createElement('span');
    swatch.className = `cat-swatch cat-${catKey}`;
    titleEl.appendChild(swatch);
    titleEl.appendChild(document.createTextNode(tLandmarkCategoryTitle(catKey, title, getSystemIdForEntry(entry))));
    section.appendChild(titleEl);

    const ul = document.createElement('ul');
    ul.className = 'landmark-list';
    items.forEach((item, idx) => {
      const name = typeof item === 'string' ? item : item.name;
      let displayLm = ((uiLang === 'ar' || uiLang === 'ru' || uiLang === 'es') && locItems[idx]) ? locItems[idx] : name;
      if (uiLang === 'ar' || uiLang === 'ru' || uiLang === 'es') {
        const parentMatch = displayLm.match(/^(?:Parent group \/ trunk|Parent group|Origin \/ Parent|Origen \/ Grupo padre|Grupo \/ tronco principal|المجموعة الأم \/ الجذع|المجموعة الأم|Родительская группа)\s*:\s*(.+)$/i);
        const hierMatch = displayLm.match(/^(?:Hierarchy|Jerarquía|التصنيف الهرمي|Иерархия)\s*:\s*(.+)$/i);
        if (parentMatch) {
          const val = parentMatch[1].trim();
          let tr = uiLang === 'ar'
            ? translateZAnatomyGroupAr(val)
            : uiLang === 'ru'
              ? translateZAnatomyGroupRu(val)
              : resolveLocalizedPartName(val, null, 'es');
          // Match parent group laterality to the active structure's side (never show left parent for a right structure)
          const selSide = getCourseKeySide(key);
          if (tr && selSide === 'right') {
            if (uiLang === 'ru') tr = tr.replace(/(^|[\s,(—–-])левая(?=$|[\s,).;:])/gi, '$1правая').replace(/(^|[\s,(—–-])левый(?=$|[\s,).;:])/gi, '$1правый').replace(/(^|[\s,(—–-])левое(?=$|[\s,).;:])/gi, '$1правое').replace(/(^|[\s,(—–-])левые(?=$|[\s,).;:])/gi, '$1правые');
            if (uiLang === 'ar') tr = tr.replace(/اليسرى/g, 'اليمنى').replace(/الأيسر/g, 'الأيمن');
          } else if (tr && selSide === 'left') {
            if (uiLang === 'ru') tr = tr.replace(/(^|[\s,(—–-])правая(?=$|[\s,).;:])/gi, '$1левая').replace(/(^|[\s,(—–-])правый(?=$|[\s,).;:])/gi, '$1левый').replace(/(^|[\s,(—–-])правое(?=$|[\s,).;:])/gi, '$1левое').replace(/(^|[\s,(—–-])правые(?=$|[\s,).;:])/gi, '$1левые');
            if (uiLang === 'ar') tr = tr.replace(/اليمنى/g, 'اليسرى').replace(/الأيمن/g, 'الأيسر');
          }
          displayLm = `${tUI('parentGroupPrefix')} ${tr || val}`;
        } else if (hierMatch) {
          const val = hierMatch[1].trim();
          const tr = uiLang === 'ar'
            ? translateZAnatomyGroupAr(val)
            : uiLang === 'ru'
              ? translateZAnatomyGroupRu(val)
              : resolveLocalizedPartName(val, null, 'es');
          displayLm = `${tUI('hierarchyPrefix')} ${tr || val}`;
        }
      }
      const pinRec = pins[name];
      const hasPin = Boolean(pinRec);
      const displayCat = pinRec?.type || inferDefaultPinCategory(entry, name, catKey);

      const isThisBlindHidden = isBlindUnrevealed && name === blindState.pinName;
      const li = document.createElement('li');
      li.className = `landmark-item${name === curActiveLandmark ? ' active' : ''}${isThisBlindHidden ? ' is-blind-hidden' : ''}`;
      if (!isThisBlindHidden) li.dataset.landmark = name;

      const dot = document.createElement('span');
      dot.className = `lm-dot cat-${displayCat}${hasPin ? ' pinned' : ''}`;

      const textSpan = document.createElement('span');
      textSpan.className = 'lm-text';
      textSpan.textContent = isThisBlindHidden ? '??? (Blind pin)' : displayLm;

      li.appendChild(dot);
      li.appendChild(textSpan);

      if (hasPin) {
        const badge = document.createElement('span');
        badge.className = 'lm-badge';
        badge.textContent = displayCat === 'origin' ? tUI('originLabel') : displayCat === 'insertion' ? tUI('insertionLabel') : tUI('pinBadge3d');
        li.appendChild(badge);

        if (typeof copyBlindPinLink === 'function' && !isThisBlindHidden) {
          const blindLinkBtn = document.createElement('button');
          blindLinkBtn.type = 'button';
          blindLinkBtn.className = 'lm-blind-link-btn';
          blindLinkBtn.title = 'Copy Blind-Pin Link';
          blindLinkBtn.setAttribute('aria-label', `Copy Blind-Pin Link for ${name}`);
          blindLinkBtn.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
          blindLinkBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            copyBlindPinLink(name, key);
          });
          li.appendChild(blindLinkBtn);
        }
      }

      li.addEventListener('click', () => {
        if (isMuscle) {
          setSelectedMusclePinType(displayCat);
        }
        if (editPinsMode) {
          setCalibrationStatusMsg(`Click on the 3D surface to place "${name}".`);
          selectLandmark(name);
          onReRender(key);
        } else {
          selectLandmark(name);
        }
      });

      ul.appendChild(li);
    });
    section.appendChild(ul);
    groupsContainer.appendChild(section);
  });

  // Also display any custom placed muscle pins (e.g., Origin 1 / Insertion 1) in the sidebar list
  if (isMuscle) {
    const listedSet = new Set(getBoneLandmarksFlat(key).map((l) => l.name));
    const customPlaced = Object.entries(pins).filter(([name]) => !listedSet.has(name) && (editPinsMode || !isPlaceholderPinName(name)));
    if (customPlaced.length > 0) {
      const section = document.createElement('div');
      const titleEl = document.createElement('div');
      titleEl.className = 'landmark-group-title';
      titleEl.textContent = tUI('placedMusclePins');
      section.appendChild(titleEl);

      const ul = document.createElement('ul');
      ul.className = 'landmark-list';
      customPlaced.forEach(([name, rec]) => {
        const li = document.createElement('li');
        li.className = `landmark-item${name === curActiveLandmark ? ' active' : ''}`;
        li.dataset.landmark = name;

        const dot = document.createElement('span');
        dot.className = `lm-dot cat-${rec.type} pinned`;

        const textSpan = document.createElement('span');
        textSpan.className = 'lm-text';
        textSpan.textContent = formatPlacedPinName(name, rec, entry);

        const badge = document.createElement('span');
        badge.className = 'lm-badge';
        badge.textContent = rec.type === 'origin' ? tUI('originLabel') : rec.type === 'insertion' ? tUI('insertionLabel') : tUI('pinBadge3d');

        li.appendChild(dot);
        li.appendChild(textSpan);
        li.appendChild(badge);
        li.addEventListener('click', () => {
          setSelectedMusclePinType(rec.type);
          if (editPinsMode) {
            setCalibrationStatusMsg(`Click on the 3D surface to move "${name}".`);
            selectLandmark(name);
            onReRender(key);
          } else {
            selectLandmark(name);
          }
        });
        ul.appendChild(li);
      });
      section.appendChild(ul);
      groupsContainer.appendChild(section);
    }
  }

  if (landmarks.articulations && landmarks.articulations.length) {
    const section = document.createElement('div');
    const locArts = uiLang === 'ar'
      ? (entry.articulationsAr || entry.landmarksAr?.articulations || [])
      : uiLang === 'ru'
        ? (entry.articulationsRu || entry.landmarksRu?.articulations || [])
        : [];

    const titleEl = document.createElement('div');
    titleEl.className = 'landmark-group-title';
    titleEl.textContent = tUI('articulationsTitle');
    section.appendChild(titleEl);

    const tags = document.createElement('div');
    tags.className = 'articulation-tags';
    landmarks.articulations.forEach((bone, idx) => {
      const tag = document.createElement('span');
      tag.className = 'articulation-tag';
      tag.textContent = ((uiLang === 'ar' || uiLang === 'ru') && locArts[idx]) ? locArts[idx] : bone;
      tags.appendChild(tag);
    });
    section.appendChild(tags);
    groupsContainer.appendChild(section);
  }

  return groupsContainer;
}

export function renderExploreCard(key, { preserveCourseTrace = false } = {}, ctx) {
  const {
    exploreCard,
    exploreEmpty,
    partsData,
    activeCourseTraceKey,
    langMode,
    uiLang,
    isolatedKey,
    editPinsMode,
    layerVisibility,
    hideFloatingInfoSheet,
    showFloatingInfoSheet,
    onWalkthroughStructureSelected,
    clearCourseTrace,
    refreshExploreHighlights,
    getSystemIdForEntry,
    formatCapitalized,
    getDisplayName,
    getEffectiveBonePins,
    tUI,
    getShowNervesWhenIsolated,
    setShowNervesWhenIsolated,
    setLayerVisibility,
    renderLayersPanel,
    getLocalizedField,
    getLocalizedMuscleField,
    renderClinicalDetails,
    getBlindPinState,
    revealBlindPinAnswer,
    checkBlindPinGuess,
    clearBlindPinMode,
    copyBlindPinLink,
    getActivePlaylistState,
    advancePlaylistStep,
    restartActivePlaylist,
    exitBlindPinPlaylist,
    copyActivePlaylistLink
  } = ctx;

  if (!key || !partsData[key]) {
    exploreCard.classList.add('hidden');
    exploreCard.innerHTML = '';
    exploreEmpty.classList.remove('hidden');
    hideFloatingInfoSheet();
    return;
  }

  const isNewKey = exploreCard.dataset.currentKey !== key;
  const plStateGuard = typeof getActivePlaylistState === 'function' ? getActivePlaylistState() : null;
  if (isNewKey && !plStateGuard && typeof clearBlindPinMode === 'function') {
    const bState = typeof getBlindPinState === 'function' ? getBlindPinState() : null;
    if (bState && bState.key !== key) {
      clearBlindPinMode({ rebuild: false, rerender: false });
    }
  }
  if (!preserveCourseTrace && isNewKey && activeCourseTraceKey && activeCourseTraceKey !== key) {
    clearCourseTrace({ skipRefresh: true });
    refreshExploreHighlights();
  }
  exploreCard.dataset.currentKey = key;

  const entry = partsData[key];
  const isMuscle = getSystemIdForEntry(entry) === 'muscle';
  const enName = formatCapitalized(entry.answers?.en?.[0] || key);
  const laName = formatCapitalized(entry.answers?.la?.[0] || '');
  const locUiName = (langMode !== 'la' && (uiLang === 'ru' || uiLang === 'ar' || uiLang === 'es') && typeof ctx.resolveLocalizedPartName === 'function')
    ? ctx.resolveLocalizedPartName(key, entry, uiLang)
    : '';
  const rawPrimary = locUiName || getDisplayName(key);
  const primaryTitle = formatCapitalized(stripLateralityGlobal(rawPrimary) || rawPrimary);
  const secondaryTitle = (langMode === 'la')
    ? enName
    : laName;

  // Localized copy for Blind-Pin Challenge & Playlist Runner banner (EN / ES / RU / AR)
  const BP_I18N = {
    en: {
      challenge: 'Blind-Pin Challenge: Identify the highlighted landmark (?)',
      answer: 'Answer',
      placeholder: 'Type landmark name...',
      check: 'Check',
      reveal: 'Reveal Answer',
      skip: 'Skip',
      next: 'Next →',
      seeScore: 'See Score',
      copyPl: 'Copy Playlist Link',
      copyBp: 'Copy Blind-Pin Link',
      exitPl: 'Exit Playlist',
      exitBp: 'Exit Blind Mode',
      restart: 'Restart',
      share: 'Copy Share Link',
      complete: 'Complete! Score',
      enterHint: 'Enter a guess or click Reveal Answer.',
      wrongHint: 'Not quite — try again or click Reveal Answer.'
    },
    es: {
      challenge: 'Reto Blind-Pin: Identifica el punto señalado (?)',
      answer: 'Respuesta',
      placeholder: 'Escribe el nombre...',
      check: 'Comprobar',
      reveal: 'Mostrar respuesta',
      skip: 'Saltar',
      next: 'Siguiente →',
      seeScore: 'Ver puntuación',
      copyPl: 'Copiar enlace de lista',
      copyBp: 'Copiar enlace Blind-Pin',
      exitPl: 'Salir de la lista',
      exitBp: 'Salir del modo ciego',
      restart: 'Reiniciar',
      share: 'Copiar enlace',
      complete: '¡Completado! Puntuación',
      enterHint: 'Escribe una respuesta o pulsa Mostrar respuesta.',
      wrongHint: 'No del todo — inténtalo de nuevo o muestra la respuesta.'
    },
    ru: {
      challenge: 'Тест Blind-Pin: назовите отмеченный ориентир (?)',
      answer: 'Ответ',
      placeholder: 'Введите название ориентира...',
      check: 'Проверить',
      reveal: 'Показать ответ',
      skip: 'Пропустить',
      next: 'Далее →',
      seeScore: 'Показать результат',
      copyPl: 'Копировать плейлист',
      copyBp: 'Копировать Blind-Pin',
      exitPl: 'Выйти из плейлиста',
      exitBp: 'Выйти',
      restart: 'Начать заново',
      share: 'Копировать ссылку',
      complete: 'Готово! Счёт',
      enterHint: 'Введите ответ или нажмите «Показать ответ».',
      wrongHint: 'Неверно — попробуйте снова или покажите ответ.'
    },
    ar: {
      challenge: 'تحدي الدبوس المخفي: حدّد المعلم المشار إليه (؟)',
      answer: 'الإجابة',
      placeholder: 'اكتب اسم المعلم...',
      check: 'تحقق',
      reveal: 'إظهار الإجابة',
      skip: 'تخطي',
      next: 'التالي ←',
      seeScore: 'عرض النتيجة',
      copyPl: 'نسخ رابط القائمة',
      copyBp: 'نسخ رابط الدبوس',
      exitPl: 'إنهاء القائمة',
      exitBp: 'خروج',
      restart: 'إعادة البدء',
      share: 'نسخ رابط المشاركة',
      complete: 'اكتمل! النتيجة',
      enterHint: 'اكتب تخميناً أو اضغط إظهار الإجابة.',
      wrongHint: 'ليست دقيقة — حاول مجدداً أو أظهر الإجابة.'
    }
  };
  const bpT = BP_I18N[uiLang] || BP_I18N.en;
  const landmarks = entry.landmarks || {};
  const pins = getEffectiveBonePins(key);
  const pinCount = Object.keys(pins).length;
  const isIsolated = isolatedKey === key;

  exploreEmpty.classList.add('hidden');
  exploreCard.classList.remove('hidden');
  exploreCard.innerHTML = '';
  showFloatingInfoSheet({ resetExpanded: isNewKey });
  onWalkthroughStructureSelected();

  const cardState = { key, entry, isMuscle, landmarks, pins, pinCount, isIsolated };
  const headerCtx = { ...ctx, key, primaryTitle, secondaryTitle };

  // Header
  exploreCard.appendChild(renderExploreCardHeader(headerCtx, cardState));

  // Shareable Blind-Pin Challenge / Playlist Runner Banner
  const blindState = typeof getBlindPinState === 'function' ? getBlindPinState() : null;
  const playlistState = typeof getActivePlaylistState === 'function' ? getActivePlaylistState() : null;
  if (playlistState && playlistState.finished) {
    const bpCard = document.createElement('div');
    bpCard.className = 'blind-pin-banner is-revealed';

    const bpTitle = document.createElement('div');
    bpTitle.className = 'blind-pin-banner-title';
    bpTitle.textContent = `${playlistState.title} — ${bpT.complete}: ${playlistState.score} / ${playlistState.total}`;
    bpCard.appendChild(bpTitle);

    const bpActions = document.createElement('div');
    bpActions.className = 'blind-pin-form-row';

    if (typeof restartActivePlaylist === 'function') {
      const restartBtn = document.createElement('button');
      restartBtn.type = 'button';
      restartBtn.className = 'mini-btn accent';
      restartBtn.textContent = bpT.restart;
      restartBtn.addEventListener('click', restartActivePlaylist);
      bpActions.appendChild(restartBtn);
    }

    if (typeof copyActivePlaylistLink === 'function') {
      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'mini-btn';
      shareBtn.textContent = bpT.share;
      shareBtn.addEventListener('click', copyActivePlaylistLink);
      bpActions.appendChild(shareBtn);
    }

    if (typeof exitBlindPinPlaylist === 'function') {
      const exitBtn = document.createElement('button');
      exitBtn.type = 'button';
      exitBtn.className = 'mini-btn';
      exitBtn.textContent = bpT.exitPl;
      exitBtn.addEventListener('click', exitBlindPinPlaylist);
      bpActions.appendChild(exitBtn);
    }

    bpCard.appendChild(bpActions);
    exploreCard.appendChild(bpCard);
  } else if (blindState && blindState.key === key) {
    const bpCard = document.createElement('div');
    bpCard.className = `blind-pin-banner${blindState.revealed ? ' is-revealed' : ''}`;

    if (playlistState) {
      const plMeta = document.createElement('div');
      plMeta.className = 'blind-pin-playlist-meta';
      const plLabel = document.createElement('span');
      plLabel.textContent = `${playlistState.title} · ${playlistState.index + 1} / ${playlistState.total}`;
      plMeta.appendChild(plLabel);

      if (typeof copyActivePlaylistLink === 'function') {
        const plShareBtn = document.createElement('button');
        plShareBtn.type = 'button';
        plShareBtn.className = 'pin-inline-action-btn';
        plShareBtn.textContent = bpT.copyPl;
        plShareBtn.addEventListener('click', copyActivePlaylistLink);
        plMeta.appendChild(plShareBtn);
      }
      bpCard.appendChild(plMeta);
    }

    const revealedPinLabel = (blindState.revealed && typeof ctx.getLocalizedLandmarkDisplayName === 'function')
      ? (ctx.getLocalizedLandmarkDisplayName(entry, blindState.pinName) || blindState.pinName)
      : blindState.pinName;
    const bpTitle = document.createElement('div');
    bpTitle.className = 'blind-pin-banner-title';
    bpTitle.textContent = blindState.revealed
      ? `${bpT.answer}: ${revealedPinLabel}`
      : bpT.challenge;
    bpCard.appendChild(bpTitle);

    if (!blindState.revealed) {
      const bpRow = document.createElement('div');
      bpRow.className = 'blind-pin-form-row';

      const bpInput = document.createElement('input');
      bpInput.type = 'text';
      bpInput.className = 'blind-pin-input';
      bpInput.placeholder = bpT.placeholder;
      bpInput.autocomplete = 'off';

      const bpStatus = document.createElement('div');
      bpStatus.className = 'blind-pin-status';

      const submitGuess = () => {
        if (typeof checkBlindPinGuess !== 'function') return;
        const res = checkBlindPinGuess(bpInput.value);
        if (!res.ok) {
          bpStatus.textContent = bpT.enterHint;
        } else if (!res.correct) {
          bpStatus.textContent = bpT.wrongHint;
        }
      };

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'mini-btn accent';
      checkBtn.textContent = bpT.check;
      checkBtn.addEventListener('click', submitGuess);

      const revealBtn = document.createElement('button');
      revealBtn.type = 'button';
      revealBtn.className = 'mini-btn';
      revealBtn.textContent = bpT.reveal;
      revealBtn.addEventListener('click', () => {
        if (typeof revealBlindPinAnswer === 'function') revealBlindPinAnswer();
      });

      bpInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitGuess();
        }
      });

      bpRow.appendChild(bpInput);
      bpRow.appendChild(checkBtn);
      bpRow.appendChild(revealBtn);

      if (playlistState && typeof advancePlaylistStep === 'function') {
        const skipBtn = document.createElement('button');
        skipBtn.type = 'button';
        skipBtn.className = 'mini-btn';
        skipBtn.textContent = bpT.skip;
        skipBtn.addEventListener('click', () => advancePlaylistStep({ skip: true }));
        bpRow.appendChild(skipBtn);
      }

      bpCard.appendChild(bpRow);
      bpCard.appendChild(bpStatus);
    } else {
      const bpActions = document.createElement('div');
      bpActions.className = 'blind-pin-form-row';

      if (playlistState && typeof advancePlaylistStep === 'function') {
        const isLast = playlistState.index + 1 >= playlistState.total;
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'mini-btn accent';
        nextBtn.textContent = isLast ? bpT.seeScore : bpT.next;
        nextBtn.addEventListener('click', () => advancePlaylistStep());
        bpActions.appendChild(nextBtn);
      }

      if (typeof copyBlindPinLink === 'function') {
        const copyBpBtn = document.createElement('button');
        copyBpBtn.type = 'button';
        copyBpBtn.className = playlistState ? 'mini-btn' : 'mini-btn accent';
        copyBpBtn.textContent = bpT.copyBp;
        copyBpBtn.addEventListener('click', () => copyBlindPinLink(blindState.pinName, key));
        bpActions.appendChild(copyBpBtn);
      }

      if (playlistState && typeof exitBlindPinPlaylist === 'function') {
        const exitBtn = document.createElement('button');
        exitBtn.type = 'button';
        exitBtn.className = 'mini-btn';
        exitBtn.textContent = bpT.exitPl;
        exitBtn.addEventListener('click', exitBlindPinPlaylist);
        bpActions.appendChild(exitBtn);
      } else if (typeof clearBlindPinMode === 'function') {
        const exitBpBtn = document.createElement('button');
        exitBpBtn.type = 'button';
        exitBpBtn.className = 'mini-btn';
        exitBpBtn.textContent = bpT.exitBp;
        exitBpBtn.addEventListener('click', () => clearBlindPinMode({ rebuild: true, rerender: true }));
        bpActions.appendChild(exitBpBtn);
      }
      bpCard.appendChild(bpActions);
    }

    exploreCard.appendChild(bpCard);
  }

  // Action Toolbar
  exploreCard.appendChild(renderExploreCardActions(ctx, cardState));

  // Co-isolate Nerves toggle when a bone is isolated
  if (isIsolated && getSystemIdForEntry(entry) === 'bone') {
    const coRow = document.createElement('label');
    coRow.className = 'mirror-toggle';

    const coCheck = document.createElement('input');
    coCheck.type = 'checkbox';
    coCheck.checked = getShowNervesWhenIsolated() && Boolean(layerVisibility.nerve);
    coCheck.addEventListener('change', () => {
      setShowNervesWhenIsolated(coCheck.checked);
      if (coCheck.checked && !layerVisibility.nerve) {
        setLayerVisibility('nerve', true);
        renderLayersPanel();
      }
      refreshExploreHighlights();
    });

    const coText = document.createElement('span');
    coText.textContent = 'Keep Nerves visible while isolated (use Bones slider above to ghost)';
    coRow.appendChild(coCheck);
    coRow.appendChild(coText);
    exploreCard.appendChild(coRow);
  }

  // 3-State Landmark Pins Control
  exploreCard.appendChild(renderExploreCardPinControls(ctx, cardState));

  // Compact Course Lineage block
  const courseWrap = renderExploreCardCourseLineage(ctx, cardState);
  if (courseWrap) exploreCard.appendChild(courseWrap);

  // Muscle Color Key Legend
  if (isMuscle) {
    const legend = document.createElement('div');
    legend.className = 'muscle-legend';
    legend.innerHTML =
      `<span class="legend-item"><span class="legend-dot origin"></span>${tUI('originLabel')}</span>` +
      `<span class="legend-item"><span class="legend-dot insertion"></span>${tUI('insertionLabel')}</span>` +
      `<span class="legend-item"><span class="legend-arrow">➔</span>${tUI('pullDirection')}</span>`;
    exploreCard.appendChild(legend);
  }

  // Pin Calibration Box
  if (editPinsMode) {
    exploreCard.appendChild(renderExploreCardCalibrationBox(ctx, cardState));
  }

  // Overview / Function
  const localizedSummary = getLocalizedField(entry, 'summary');
  if (localizedSummary) {
    const summaryEl = document.createElement('p');
    summaryEl.className = 'explore-summary';
    summaryEl.textContent = localizedSummary;
    exploreCard.appendChild(summaryEl);
  }

  // Structured Muscle Info Card
  if (isMuscle && (entry.muscleInfo || entry.muscleInfoRu || entry.muscleInfoAr || entry.actionLabel)) {
    const infoCard = document.createElement('div');
    infoCard.className = 'muscle-info-card';
    const localizedActionFallback = uiLang === 'ar'
      ? (entry.actionLabelAr || entry.actionLabel)
      : uiLang === 'ru'
        ? (entry.actionLabelRu || entry.actionLabel)
        : entry.actionLabel;
    const fields = [
      { key: 'origin', label: tUI('originLabel'), val: getLocalizedMuscleField(entry, 'origin') },
      { key: 'insertion', label: tUI('insertionLabel'), val: getLocalizedMuscleField(entry, 'insertion') },
      { key: 'action', label: tUI('actionLabel'), val: getLocalizedMuscleField(entry, 'action') || localizedActionFallback },
      { key: 'innervation', label: tUI('innervationLabel'), val: getLocalizedMuscleField(entry, 'innervation') }
    ];
    fields.forEach(({ key: fKey, label, val }) => {
      if (!val) return;
      const row = document.createElement('div');
      row.className = 'muscle-info-row';
      const lbl = document.createElement('span');
      lbl.className = `muscle-info-label ${fKey}`;
      lbl.textContent = label;
      const valSpan = document.createElement('span');
      valSpan.className = 'muscle-info-val';
      valSpan.textContent = val;
      row.appendChild(lbl);
      row.appendChild(valSpan);
      infoCard.appendChild(row);
    });
    if (infoCard.children.length > 0) {
      exploreCard.appendChild(infoCard);
    }
  }

  // Collapsible Clinical / Surgical Notes
  const clinicalText = uiLang === 'ar'
    ? (entry.clinicalAr || entry.clinical)
    : uiLang === 'ru'
      ? (entry.clinicalRu || entry.clinical)
      : uiLang === 'es'
        ? (entry.clinicalEs || entry.clinical)
        : entry.clinical;
  const clinicalEl = renderClinicalDetails(clinicalText);
  if (clinicalEl) {
    exploreCard.appendChild(clinicalEl);
  }

  // Grouped Landmarks & Articulations
  exploreCard.appendChild(renderExploreCardLandmarks(ctx, cardState));
}
