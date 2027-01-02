/**
 * src/quiz_engine.js — Quiz mode rules, attempt recording, submode UI,
 * hints, MCQ option builder, score/correctness handlers, minimize/restore,
 * and extra-mode question adapters extracted verbatim from app.js
 * (zero behavior changes).
 */
import {
  buildHierarchyQuestion as _buildHierarchyQuestionImpl,
  buildMuscleClinicalQuestion as _buildMuscleClinicalQuestionImpl,
  buildNeurovascularQuestion as _buildNeurovascularQuestionImpl,
  buildArticulationQuestion as _buildArticulationQuestionImpl,
  renderExtraQuizQuestion as _renderExtraQuizQuestionImpl,
  shuffleQuizArray
} from './quiz.js';

export const QUIZ_MODE_RULES = Object.freeze({
  lang_bridge: {
    ghostMode: 'ghostboy',
    defaultViewMode: 'onBody',
    showIsoBodyToggle: false,
    autoFocusOnLoad: true,
    hintBehavior: 'text',
    hideTooltipWhileUnanswered: true,
    highlightBehavior: 'persistent',
    autoOpenWindow: false,
    allowHideTools: false,
    preserveWindowOnNext: false
  },
  hierarchy: {
    ghostMode: 'ghostboy',
    defaultViewMode: 'onBody',
    showIsoBodyToggle: false,
    autoFocusOnLoad: true,
    hintBehavior: 'text',
    hideTooltipWhileUnanswered: true,
    highlightBehavior: 'persistent',
    autoOpenWindow: false,
    allowHideTools: false,
    preserveWindowOnNext: false
  },
  clinical: {
    ghostMode: 'ghostboy',
    defaultViewMode: 'onBody',
    showIsoBodyToggle: false,
    autoFocusOnLoad: true,
    hintBehavior: 'text',
    hideTooltipWhileUnanswered: true,
    highlightBehavior: 'persistent',
    autoOpenWindow: false,
    allowHideTools: false,
    preserveWindowOnNext: false
  },
  weak_spots: {
    ghostMode: 'ghostboy',
    defaultViewMode: 'onBody',
    showIsoBodyToggle: false,
    autoFocusOnLoad: true,
    hintBehavior: 'text',
    hideTooltipWhileUnanswered: true,
    highlightBehavior: 'persistent',
    autoOpenWindow: false,
    allowHideTools: false,
    preserveWindowOnNext: false
  },
  bone_landmarks: {
    ghostMode: 'ghostboy',
    defaultViewMode: 'onBody',
    showIsoBodyToggle: true,
    autoFocusOnLoad: true,
    hintBehavior: 'text',
    hideTooltipWhileUnanswered: true,
    highlightBehavior: 'persistent',
    autoOpenWindow: true,
    allowHideTools: true,
    preserveWindowOnNext: false
  },
  neurovascular: {
    ghostMode: 'ghostboy',
    defaultViewMode: 'onBody',
    showIsoBodyToggle: false,
    autoFocusOnLoad: true,
    hintBehavior: 'text',
    hideTooltipWhileUnanswered: true,
    highlightBehavior: 'persistent',
    autoOpenWindow: true,
    allowHideTools: false,
    preserveWindowOnNext: true
  },
  articulations: {
    ghostMode: 'ghostboy',
    defaultViewMode: 'onBody',
    showIsoBodyToggle: false,
    autoFocusOnLoad: true,
    hintBehavior: 'text',
    hideTooltipWhileUnanswered: true,
    highlightBehavior: 'persistent',
    autoOpenWindow: true,
    allowHideTools: false,
    preserveWindowOnNext: true
  },
  muscle_attachments: {
    ghostMode: 'none',
    defaultViewMode: 'onBody',
    showIsoBodyToggle: false,
    autoFocusOnLoad: false,
    hintBehavior: 'text',
    hideTooltipWhileUnanswered: true,
    highlightBehavior: 'none',
    autoOpenWindow: true,
    allowHideTools: false,
    preserveWindowOnNext: true,
    showHighlightBtn: true,
    showOpenWindowBtn: true
  },
  findOnModel: {
    ghostMode: 'none',
    autoFocusOnLoad: false,
    highlightBehavior: 'none',
    hintBehavior: 'wideRegionOnly',
    hideTooltipWhileUnanswered: true,
    allowHideTools: true,
    autoOpenWindow: false,
    showHighlightBtn: false,
    showOpenWindowBtn: false
  },
  landmark: {
    ghostMode: 'ghostboy',
    defaultViewMode: 'onBody',
    showIsoBodyToggle: true,
    autoFocusOnLoad: true,
    hideTooltipWhileUnanswered: true,
    autoOpenWindow: true
  },
  attachment: {
    ghostMode: 'ghostboy',
    autoFocusOnLoad: true,
    highlightBehavior: 'pulse3s',
    hideTooltipWhileUnanswered: true
  },
  identification: {
    ghostMode: 'ghostboy',
    autoFocusOnLoad: true,
    highlightBehavior: 'persistent',
    hideTooltipWhileUnanswered: true,
    autoOpenWindow: true,
    preserveWindowOnNext: true
  }
});

export function initQuizEngine(ctx) {
  const {
    MISSED_ITEMS_STORAGE_KEY,
    getLandmarkCategories,
    TA_SLOT_BY_LANG,
    getState,
    setState,
    getDom,
    tUI,
    saveBoneStats,
    recordWeakSpotResult,
    recordSrsResult,
    renderLayersPanel,
    updateRegionButtonsUI,
    updateDissectionUI,
    renderStatsSummary,
    syncIntroOverlayUI,
    renderExamDecksPanel,
    updateDueReviewUI,
    stripSideFromQuizText,
    formatCapitalized,
    getDisplayName,
    getDisplayNameForItem,
    getLocalizedLandmarkName,
    getSystemIdForEntry,
    stripMetaPrefix,
    extractMetaField,
    getQuizItemsForGenre,
    applyMeshVisualState,
    requestRender,
    pickNextTarget,
    logSessionItemStatus,
    syncQuizFloatingSheetMeta,
    closeDockPopover,
    setFloatingInfoExpanded,
    clearInnervationRevealLabels,
    showInnervationRevealLabels,
    applyQuizGhost,
    requestLightGhostShell,
    refreshExploreHighlights,
    focusCameraOnKeysCombined,
    focusCameraOnMeshes,
    focusCameraOnBone,
    stopHighlightPulse,
    clearAllTransientHighlights,
    isWindowActive,
    closeContextWindow,
    glideToAnteriorRegionPreset,
    getCourseLineageSteps,
    getLocalizedLabelForExtra,
    resolveLocalizedPartName,
    getLocalizedMuscleField,
    canonicalizeInnervationTokens,
    innervationJaccard,
    findInnervatingNerveKeys,
    ensureQuizWindowOpen
  } = ctx;

  function getActiveQuizRules(item = getState().targetItem) {
    const st = getState();
    const modeKey = st.activeExtraQuizMode || st.dedicatedSessionMode || null;
    const base = modeKey && QUIZ_MODE_RULES[modeKey]
      ? { showHighlightBtn: true, showOpenWindowBtn: true, ...QUIZ_MODE_RULES[modeKey] }
      : { showHighlightBtn: true, showOpenWindowBtn: true, ...QUIZ_MODE_RULES.identification };
    const isDedicatedMode = Boolean(modeKey && QUIZ_MODE_RULES[modeKey]);
    if (!isDedicatedMode && (!item?.kind || item.kind === 'identification')) {
      Object.assign(base, QUIZ_MODE_RULES.identification);
    }
    if (item?.kind === 'pin') Object.assign(base, QUIZ_MODE_RULES.landmark);
    if (item?.kind === 'meta' && modeKey !== 'muscle_attachments') {
      Object.assign(base, QUIZ_MODE_RULES.attachment);
    }
    if (typeof st.quizInteractionMode === 'string' && st.quizInteractionMode === 'find') {
      Object.assign(base, QUIZ_MODE_RULES.findOnModel);
    }
    return base;
  }

  function syncQuizToolButtonsUI(rules = getActiveQuizRules(getState().targetItem)) {
    const hlBtn = document.getElementById('quiz-sheet-highlight-btn');
    const winBtn = document.getElementById('quiz-sheet-window-btn');
    if (hlBtn) {
      const showHl = rules.showHighlightBtn !== false;
      hlBtn.classList.toggle('hidden', !showHl);
      hlBtn.style.display = showHl ? '' : 'none';
    }
    if (winBtn) {
      const showWin = rules.showOpenWindowBtn !== false;
      winBtn.classList.toggle('hidden', !showWin);
      winBtn.style.display = showWin ? '' : 'none';
    }
  }

  function recordAttempt(key, isCorrect, itemId = null) {
    if (!key) return;
    const st = getState();
    const dom = getDom();
    if (!st.boneStats[key]) {
      st.boneStats[key] = { correct: 0, incorrect: 0 };
    }
    if (isCorrect) st.boneStats[key].correct++;
    else st.boneStats[key].incorrect++;
    saveBoneStats();

    const trackId = itemId || st.targetItem?.id || key;
    recordWeakSpotResult(key, isCorrect);
    if (trackId) {
      if (isCorrect) {
        if (trackId in st.missedItems) {
          delete st.missedItems[trackId];
          localStorage.setItem(MISSED_ITEMS_STORAGE_KEY, JSON.stringify(st.missedItems));
        }
      } else {
        st.missedItems[trackId] = (st.missedItems[trackId] || 0) + 1;
        localStorage.setItem(MISSED_ITEMS_STORAGE_KEY, JSON.stringify(st.missedItems));
      }
    }
    updateReviewMissedUI();
    recordSrsResult(itemId || st.targetItem?.id || key, isCorrect);
    renderLayersPanel();
    updateRegionButtonsUI();
    updateDissectionUI();
    if (dom.floatingInfoToggleLabel) {
      dom.floatingInfoToggleLabel.textContent = dom.floatingInfoSheet?.classList.contains('expanded')
        ? tUI('tapToCollapse')
        : tUI('tapToExpand');
    }
    renderStatsSummary();
    syncIntroOverlayUI();
    renderExamDecksPanel();
    updateDueReviewUI();
  }

  function updateReviewMissedUI() {
    const st = getState();
    const dom = getDom();
    const count = Object.keys(st.missedItems).length;
    if (dom.reviewMissedBtn) {
      dom.reviewMissedBtn.textContent = `${tUI('reviewMissedPrefix')} (${count})`;
      dom.reviewMissedBtn.classList.toggle('active', st.reviewMissedOnly);
    }
  }

  function applyQuizSubmodeUI() {
    const st = getState();
    const dom = getDom();
    dom.submodeButtons.forEach((btn) => {
      btn.disabled = false;
      btn.style.opacity = '';
      btn.title = '';
      btn.classList.toggle('active', btn.dataset.submode === st.quizInteractionMode);
    });
    const isType = !st.activeExtraQuizMode && st.quizInteractionMode === 'type';
    const isMc = !st.activeExtraQuizMode && st.quizInteractionMode === 'mc';
    if (dom.quizFormEl) dom.quizFormEl.classList.toggle('hidden', !isType);
    if (dom.submitBtnEl) dom.submitBtnEl.classList.toggle('hidden', !isType);
    if (dom.nextLetterBtn) dom.nextLetterBtn.classList.toggle('hidden', !isType);
    if (dom.mcOptionsEl) dom.mcOptionsEl.classList.toggle('hidden', !isMc);
    syncQuizToolButtonsUI(getActiveQuizRules(st.activeExtraQuizMode ? null : st.targetItem));
  }

  function getHintsForTarget() {
    const st = getState();
    const targetItem = st.targetItem;
    const partsData = st.partsData;
    if (!targetItem) return [];
    if (targetItem.kind === 'organ') {
      const rawHints = partsData[targetItem.key]?.hints || [];
      return rawHints.map((h) => stripSideFromQuizText(
        String(h).replace(/\s*\((?:left|right)\s+side\)/gi, ' (paired)')
      ));
    }
    if (targetItem.kind === 'meta') {
      const parentEn = formatCapitalized(stripSideFromQuizText(partsData[targetItem.key]?.answers?.en?.[0] || targetItem.key));
      const fieldLabel = targetItem.metaField === 'origin'
        ? 'Origin'
        : targetItem.metaField === 'insertion'
          ? 'Insertion'
          : 'Innervation';
      const ans = String(targetItem.answerText || '').trim();
      const wordCount = ans ? ans.split(/\s+/).length : 0;
      const out = [
        `${fieldLabel} of the ${parentEn}.`,
        ...(partsData[targetItem.key]?.hints || []).slice(0, 1).map((h) => stripSideFromQuizText(String(h)))
      ];
      if (ans) {
        out.push(`Starts with "${ans.charAt(0).toUpperCase()}" (${wordCount} ${wordCount === 1 ? 'word' : 'words'}).`);
      }
      return out;
    }
    const parentEn = formatCapitalized(stripSideFromQuizText(partsData[targetItem.key]?.answers?.en?.[0] || targetItem.key));
    const catLabel = getLandmarkCategories().find((c) => c.key === targetItem.category)?.title || 'Anatomical landmark';
    const cleanName = stripSideFromQuizText(String(targetItem.pinName || '').replace(/\s*\([^)]*\)/g, '').trim());
    if (!cleanName) return [`Anatomical landmark located on the ${parentEn}.`];
    const wordCount = cleanName.split(/\s+/).length;
    return [
      `Anatomical landmark located on the ${parentEn}.`,
      `Category: ${catLabel} on the ${parentEn}.`,
      `Starts with "${cleanName.charAt(0).toUpperCase()}" (${wordCount} ${wordCount === 1 ? 'word' : 'words'}).`
    ];
  }

  function resetHintsForTarget() {
    const hints = getHintsForTarget();
    const dom = getDom();
    setState({
      hintQueue: Array.from({ length: hints.length }, (_, i) => i),
      hintPos: 0,
      lastHintIdx: -1,
      revealedLetterCount: 0
    });
    if (dom.hintText) dom.hintText.textContent = '';
  }

  function renderMultipleChoiceOptions(item, pool) {
    const dom = getDom();
    const st = getState();
    const mcOptionsEl = dom.mcOptionsEl;
    if (!mcOptionsEl) return;
    mcOptionsEl.innerHTML = '';
    if (st.quizInteractionMode !== 'mc' || !item) return;
    const partsData = st.partsData;

    if (item.kind === 'meta' && item.metaField) {
      const correctText = stripMetaPrefix(item.answerText || extractMetaField(partsData[item.key], item.metaField));
      const used = new Set([correctText.toLowerCase()]);
      const distractors = [];
      const candidateKeys = Object.keys(partsData).filter((k) => {
        if (k === item.key) return false;
        const e = partsData[k];
        if (!e) return false;
        if (item.metaField === 'origin' || item.metaField === 'insertion') {
          return getSystemIdForEntry(e) === 'muscle';
        }
        return true;
      });
      candidateKeys.sort(() => Math.random() - 0.5);
      for (let i = 0; i < candidateKeys.length && distractors.length < 3; i++) {
        const val = stripMetaPrefix(extractMetaField(partsData[candidateKeys[i]], item.metaField));
        if (!val || used.has(val.toLowerCase())) continue;
        used.add(val.toLowerCase());
        distractors.push(val);
      }
      const opts = [{ text: correctText, isCorrect: true }, ...distractors.map((t) => ({ text: t, isCorrect: false }))]
        .sort(() => Math.random() - 0.5);
      opts.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mc-option-btn';
        btn.textContent = opt.text;
        btn.addEventListener('click', () => {
          const cur = getState();
          if (cur.isTransitioning || cur.isRevealed) return;
          if (opt.isCorrect) {
            btn.classList.add('mc-correct');
            handleCorrect(`${tUI('quizCorrectPrefix')} (${correctText})`, 'correct', 650);
          } else {
            btn.classList.add('mc-wrong');
            btn.disabled = true;
            recordWrongGuess(item);
            if (dom.feedback) {
              dom.feedback.textContent = tUI('quizTryAnother');
              dom.feedback.className = 'wrong';
            }
          }
        });
        mcOptionsEl.appendChild(btn);
      });
      return;
    }

    const cleanBoneParent = (s) => {
      let out = String(s || '')
        .replace(/^(left|right|l\.|r\.)\s+/i, '')
        .replace(/\s*\(\s*(l|r|left|right)\s*\)\s*$/i, '');
      if (st.uiLang !== 'la') {
        for (let pass = 0; pass < 3; pass++) {
          const next = out.replace(/\s*\([^)]*\)\s*$/, '').trim();
          if (next === out) break;
          out = next;
        }
      }
      return out.replace(/\s+/g, ' ').trim();
    };

    const getOptionParts = (it) => {
      const parentName = formatCapitalized(cleanBoneParent(stripSideFromQuizText(getDisplayName(it.key))));
      if (it.kind === 'pin') {
        const lmName = String(getLocalizedLandmarkName(it.key, it.pinName) || '').replace(/\s+/g, ' ').trim();
        return { primary: lmName, parent: parentName, plain: `${lmName} — ${parentName}` };
      }
      return { primary: parentName, parent: '', plain: parentName };
    };

    const correct = getOptionParts(item);
    const sameSystemPool = pool.filter((p) => p.id !== item.id && p.system === item.system && p.kind === item.kind);
    const allSameKind = sameSystemPool.length >= 3
      ? sameSystemPool
      : getQuizItemsForGenre(item.system, {
        includeLandmarks: item.kind === 'pin',
        ignoreLayerVisibility: true
      }).filter((p) => p.id !== item.id && p.kind === item.kind);
    const source = allSameKind.length >= 3
      ? allSameKind
      : (allSameKind.length > 0 ? allSameKind : pool.filter((p) => p.id !== item.id && p.kind === item.kind));

    const normOptKey = (s) => String(s || '')
      .toLowerCase()
      .replace(/\([^)]*\)/g, ' ')
      .replace(/^(left|right|l\.|r\.)\s+/i, '')
      .replace(/\s+(bones?|кость|عظم)\s*$/i, '')
      .replace(/[^a-zа-яё\u0600-\u06ff0-9]+/gi, ' ')
      .trim();
    const distractors = [];
    const usedPrimary = new Set([normOptKey(correct.primary)]);
    const usedPlain = new Set([normOptKey(correct.plain)]);
    const shuffled = [...source].sort(() => Math.random() - 0.5);
    // Prefer distinct landmark names first (no ambiguous duplicates like "Zygomatic process")
    for (let i = 0; i < shuffled.length && distractors.length < 3; i++) {
      const parts = getOptionParts(shuffled[i]);
      const np = normOptKey(parts.primary);
      const nk = normOptKey(parts.plain);
      if (np && !usedPrimary.has(np) && nk && !usedPlain.has(nk)) {
        usedPrimary.add(np);
        usedPlain.add(nk);
        distractors.push(parts);
      }
    }
    // Fallback only if fewer than 3 distinct landmark strings exist in the pool
    if (distractors.length < 3) {
      for (let i = 0; i < shuffled.length && distractors.length < 3; i++) {
        const parts = getOptionParts(shuffled[i]);
        const nk = normOptKey(parts.plain);
        if (nk && !usedPlain.has(nk)) {
          usedPlain.add(nk);
          distractors.push(parts);
        }
      }
    }

    const options = [{ parts: correct, isCorrect: true }, ...distractors.map((p) => ({ parts: p, isCorrect: false }))]
      .sort(() => Math.random() - 0.5);

    // Count duplicate primary labels so parent bone suffix is only shown on true collision
    const primaryCounts = new Map();
    options.forEach((opt) => {
      const np = normOptKey(opt.parts.primary);
      primaryCounts.set(np, (primaryCounts.get(np) || 0) + 1);
    });

    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mc-option-btn';
      const hasCollision = (primaryCounts.get(normOptKey(opt.parts.primary)) || 0) > 1;
      const showParent = Boolean(opt.parts.parent && (item.kind !== 'pin' || hasCollision));
      if (showParent) {
        const hasArabicPrimary = /[\u0600-\u06FF]/.test(opt.parts.primary);
        const primarySpan = document.createElement('span');
        if (st.uiLang === 'ar' && !hasArabicPrimary) primarySpan.setAttribute('dir', 'ltr');
        primarySpan.textContent = opt.parts.primary;
        btn.appendChild(primarySpan);
        btn.appendChild(document.createTextNode(` — ${opt.parts.parent}`));
      } else {
        const hasArabicPrimary = /[\u0600-\u06FF]/.test(opt.parts.primary);
        if (st.uiLang === 'ar' && !hasArabicPrimary) {
          const span = document.createElement('span');
          span.setAttribute('dir', 'ltr');
          span.textContent = opt.parts.primary;
          btn.appendChild(span);
        } else {
          btn.textContent = opt.parts.primary;
        }
      }
      btn.addEventListener('click', () => {
        const cur = getState();
        if (cur.isTransitioning || cur.isRevealed) return;
        if (opt.isCorrect) {
          btn.classList.add('mc-correct');
          handleCorrect(`${tUI('quizCorrectPrefix')} (${getDisplayNameForItem(item)})`, 'correct', 650);
        } else {
          btn.classList.add('mc-wrong');
          btn.disabled = true;
          recordWrongGuess(item);
          if (dom.feedback) {
            dom.feedback.textContent = tUI('quizTryAnother');
            dom.feedback.className = 'wrong';
          }
        }
      });
      mcOptionsEl.appendChild(btn);
    });
  }

  function minimizeQuizPanel() {
    const st = getState();
    const dom = getDom();
    if (!st.quizSessionActive || !dom.floatingInfoSheet) return;
    dom.floatingInfoSheet.classList.add('hidden');
    dom.floatingInfoSheet.style.display = 'none';
    const tab = document.getElementById('quiz-floating-restore-tab');
    if (tab) {
      tab.textContent = `Resume Quiz · ${st.score}`;
      tab.classList.remove('hidden');
      tab.style.display = 'flex';
    }
    const dockQuizBtn = document.getElementById('dock-quiz-btn');
    if (dockQuizBtn) {
      dockQuizBtn.classList.add('active');
      dockQuizBtn.setAttribute('aria-pressed', 'true');
    }
  }

  function restoreQuizPanel() {
    const st = getState();
    const dom = getDom();
    if (!st.quizSessionActive || !dom.floatingInfoSheet) return;
    const tab = document.getElementById('quiz-floating-restore-tab');
    if (tab) {
      tab.classList.add('hidden');
      tab.style.display = 'none';
    }
    closeDockPopover();
    dom.floatingInfoSheet.style.display = '';
    dom.floatingInfoSheet.classList.add('quiz-sheet-mode');
    dom.floatingInfoSheet.classList.remove('hidden');
    setFloatingInfoExpanded(true);
    if (dom.floatingInfoToggleLabel) {
      dom.floatingInfoToggleLabel.textContent = tUI('tapToCollapse') || 'Tap to collapse';
    }
    syncQuizFloatingSheetMeta();
  }

  function updateScoreDisplay() {
    const st = getState();
    const dom = getDom();
    const answered = st.sessionLog.length;
    if (answered === 0) {
      if (dom.scoreEl) dom.scoreEl.textContent = '0';
      syncQuizFloatingSheetMeta();
      return;
    }
    const pct = Math.round((st.score / answered) * 100);
    const missLabel = st.wrongAttempts === 1 ? '1 miss' : `${st.wrongAttempts} misses`;
    if (dom.scoreEl) dom.scoreEl.textContent = `${st.score} / ${answered} (${pct}%) · ${missLabel}`;
    syncQuizFloatingSheetMeta();
  }

  function recordWrongGuess(item = getState().targetItem) {
    const st = getState();
    const dom = getDom();
    const nextWrong = st.wrongAttempts + 1;
    setState({
      currentQuestionAttempts: st.currentQuestionAttempts + 1,
      missedCurrentQuestion: true,
      wrongAttempts: nextWrong,
      streak: 0
    });
    if (dom.streakEl) dom.streakEl.textContent = '0';
    recordAttempt(st.targetKey, false, item?.id);
    logSessionItemStatus(item, 'Missed', 'skipped');
    updateScoreDisplay();
  }

  function handleCorrect(message, cssClass, delayMs) {
    const st = getState();
    const dom = getDom();
    setState({ isTransitioning: true, currentQuestionAttempts: st.currentQuestionAttempts + 1 });
    if (!st.missedCurrentQuestion) {
      const nextScore = st.score + 1;
      const nextStreak = st.streak + 1;
      let nextBest = st.best;
      if (nextStreak > nextBest) {
        nextBest = nextStreak;
        localStorage.setItem('skull_best_streak', nextBest);
        if (dom.bestEl) dom.bestEl.textContent = nextBest;
      }
      setState({ score: nextScore, streak: nextStreak, best: nextBest });
      recordAttempt(st.targetKey, true);
      logSessionItemStatus(st.targetItem, 'Correct', 'first-try');
    } else {
      logSessionItemStatus(st.targetItem, 'Missed', 'corrected');
    }
    updateScoreDisplay();
    if (dom.streakEl) dom.streakEl.textContent = getState().streak;
    if (dom.feedback) {
      dom.feedback.textContent = message;
      dom.feedback.className = cssClass;
    }
    if (st.targetItem?.kind === 'organ') {
      const correctMesh = st.meshMap.get(st.targetKey);
      if (correctMesh) applyMeshVisualState(correctMesh);
      const pairKey = st.partsData[st.targetItem.key]?.pair;
      if (pairKey && st.meshMap.has(pairKey)) applyMeshVisualState(st.meshMap.get(pairKey));
      requestRender();
    }
    const tid = setTimeout(() => {
      setState({ transitionTimer: null });
      pickNextTarget();
    }, delayMs);
    setState({ transitionTimer: tid });
  }

  function highlightMeshForExtraReveal(key, extraKeys = [], useGhostIsolate = false, lineageKeys = [], showLabels = true) {
    const st = getState();
    const meshMap = st.meshMap;
    const partsData = st.partsData;
    const primaryList = Array.from(new Set([key, ...(Array.isArray(extraKeys) ? extraKeys : [])].filter((k) => k && meshMap && meshMap.has(k))));
    const validLineage = Array.from(new Set((Array.isArray(lineageKeys) ? lineageKeys : []).filter((k) => k && meshMap && meshMap.has(k) && !primaryList.includes(k))));
    if (!primaryList.length) return;
    try {
      st.extraLineageRevealKeys.clear();
      clearInnervationRevealLabels();
      if (useGhostIsolate) {
        st.selectedExploreKeys.clear();
        primaryList.forEach((k) => st.selectedExploreKeys.add(k));
        validLineage.forEach((k) => st.extraLineageRevealKeys.add(k));
        setState({
          extraQuizInnervationRevealActive: true,
          isolatedKey: null,
          fadeOthersKey: primaryList[0],
          selectedExploreKey: primaryList[0]
        });
        if (typeof applyQuizGhost === 'function') applyQuizGhost([...primaryList, ...validLineage]);
        else requestLightGhostShell();
        refreshExploreHighlights();
        focusCameraOnKeysCombined([...primaryList, ...validLineage]);

        if (showLabels) {
          const specs = [];
          const nerveKeyLabel = primaryList.find((k) => partsData[k]?.system === 'nerve') || primaryList[0];
          const muscleKeyLabel = primaryList.find((k) => partsData[k]?.system === 'muscle') || (primaryList[1] !== nerveKeyLabel ? primaryList[1] : null);
          if (nerveKeyLabel) specs.push({ key: nerveKeyLabel, color: '#eab308', label: getLocalizedLabelForExtra(nerveKeyLabel, st.uiLang) });
          if (muscleKeyLabel && muscleKeyLabel !== nerveKeyLabel) specs.push({ key: muscleKeyLabel, color: '#e11d48', label: getLocalizedLabelForExtra(muscleKeyLabel, st.uiLang) });
          if (validLineage[0]) specs.push({ key: validLineage[0], color: '#94a3b8', label: getLocalizedLabelForExtra(validLineage[0], st.uiLang) });
          showInnervationRevealLabels(specs);
        }
      } else {
        st.selectedExploreKeys.clear();
        primaryList.forEach((k) => st.selectedExploreKeys.add(k));
        setState({
          extraQuizInnervationRevealActive: false,
          isolatedKey: null,
          fadeOthersKey: null,
          selectedExploreKey: primaryList[0]
        });
        refreshExploreHighlights();
        if (meshMap.has(primaryList[0])) focusCameraOnMeshes([meshMap.get(primaryList[0])]);
        else focusCameraOnBone(primaryList[0]);
      }
    } catch {}
  }

  function buildLanguageBridgeQuestion(fromLang, toLang, restrictKeys = null) {
    const st = getState();
    const srcIndex = st.canonicalTaRawIndex || {};
    const fromSlot = TA_SLOT_BY_LANG[fromLang] ?? 3;
    const toSlot = TA_SLOT_BY_LANG[toLang] ?? 0;

    let candidates = [];
    if (Array.isArray(restrictKeys) && restrictKeys.length > 0) {
      candidates = restrictKeys.filter((k) => Array.isArray(srcIndex[k]) && srcIndex[k][fromSlot] && srcIndex[k][toSlot]);
    }
    if (!candidates.length) {
      const loadedKeys = Array.from(st.meshMap.keys()).filter((k) => {
        const tup = srcIndex[k];
        return Array.isArray(tup) && tup[fromSlot] && tup[toSlot] && tup[fromSlot].toLowerCase().trim() !== tup[toSlot].toLowerCase().trim();
      });
      candidates = loadedKeys.length >= 4
        ? loadedKeys
        : Object.keys(srcIndex).filter((k) => {
          const tup = srcIndex[k];
          return Array.isArray(tup) && tup[fromSlot] && tup[toSlot] && tup[fromSlot].toLowerCase().trim() !== tup[toSlot].toLowerCase().trim();
        });
    }
    if (candidates.length < 4) return null;

    const pickedKey = candidates[Math.floor(Math.random() * candidates.length)];
    const targetTup = srcIndex[pickedKey];
    const promptTerm = targetTup[fromSlot];
    const correctLabel = targetTup[toSlot];

    const pool = shuffleQuizArray(candidates.filter((k) => k !== pickedKey && srcIndex[k][toSlot] !== correctLabel));
    const distractors = [];
    const usedLabels = new Set([correctLabel.toLowerCase()]);
    for (const dk of pool) {
      const lbl = srcIndex[dk][toSlot];
      if (!lbl || usedLabels.has(lbl.toLowerCase())) continue;
      usedLabels.add(lbl.toLowerCase());
      distractors.push(lbl);
      if (distractors.length === 3) break;
    }
    if (distractors.length < 3) return null;

    const tpl = tUI('lbPromptTemplate')
      .replace('{from}', fromLang.toUpperCase())
      .replace('{to}', toLang.toUpperCase());

    return {
      key: pickedKey,
      prompt: `${tpl} ${promptTerm}`,
      correctLabel,
      options: shuffleQuizArray([correctLabel, ...distractors]),
      chainText: ''
    };
  }

  function resetQuizStageForNextQuestion({ glideAnterior = true, preserveContextWindow = false } = {}) {
    const st = getState();
    stopHighlightPulse();
    clearAllTransientHighlights();
    st.extraLineageRevealKeys.clear();
    clearInnervationRevealLabels();
    st.selectedExploreKeys.clear();
    setState({
      extraQuizInnervationRevealActive: false,
      fadeOthersKey: null,
      isolatedKey: null,
      selectedExploreKey: null
    });
    if (!preserveContextWindow && isWindowActive()) {
      closeContextWindow({ skipRender: true });
    }
    refreshExploreHighlights();
    if (glideAnterior) glideToAnteriorRegionPreset();
  }

  function buildHierarchyQuestion() {
    const st = getState();
    return _buildHierarchyQuestionImpl({
      meshMap: st.meshMap,
      partsData: st.partsData,
      uiLang: st.uiLang,
      getCourseLineageSteps,
      getLocalizedLabelForExtra,
      resolveLocalizedPartName,
      tUI
    });
  }

  function buildMuscleClinicalQuestion() {
    const st = getState();
    return _buildMuscleClinicalQuestionImpl({
      partsData: st.partsData,
      meshMap: st.meshMap,
      uiLang: st.uiLang,
      getLocalizedMuscleField,
      getLocalizedLabelForExtra,
      canonicalizeInnervationTokens,
      innervationJaccard,
      findInnervatingNerveKeys,
      getCourseLineageSteps,
      tUI
    });
  }

  function buildNeurovascularQuestion() {
    const st = getState();
    return _buildNeurovascularQuestionImpl({
      meshMap: st.meshMap,
      partsData: st.partsData,
      uiLang: st.uiLang,
      restrictKeys: (st.multiSelectQuizKeys && st.multiSelectQuizKeys.size > 0) ? st.multiSelectQuizKeys : null,
      getCourseLineageSteps,
      getLocalizedLabelForExtra,
      resolveLocalizedPartName,
      tUI
    });
  }

  function buildArticulationQuestion() {
    const st = getState();
    return _buildArticulationQuestionImpl({
      meshMap: st.meshMap,
      partsData: st.partsData,
      uiLang: st.uiLang,
      restrictKeys: (st.multiSelectQuizKeys && st.multiSelectQuizKeys.size > 0) ? st.multiSelectQuizKeys : null,
      getLocalizedLabelForExtra,
      tUI
    });
  }

  function renderExtraQuizQuestion() {
    const st = getState();
    const dom = getDom();
    syncQuizToolButtonsUI(getActiveQuizRules(st.activeExtraQuizMode ? null : st.targetItem));
    _renderExtraQuizQuestionImpl({
      activeExtraQuizMode: st.activeExtraQuizMode,
      quizInteractionMode: st.quizInteractionMode,
      hasMeshForKey: (k) => Boolean(k && st.meshMap.has(k)),
      uiLang: st.uiLang,
      weakSpotsMap: st.weakSpotsMap,
      tUI,
      buildLanguageBridgeQuestion,
      buildHierarchyQuestion,
      buildMuscleClinicalQuestion,
      buildNeurovascularQuestion,
      buildArticulationQuestion,
      setCurrentExtraQuestion: (q) => setState({ currentExtraQuestion: q }),
      ensureQuizWindowOpen,
      onAnswerOutcome: (q, isRight) => {
        const cur = getState();
        if (isRight) {
          const nextStreak = cur.streak + 1;
          let nextBest = cur.best;
          if (nextStreak > nextBest) {
            nextBest = nextStreak;
            localStorage.setItem('skull_best_streak', String(nextBest));
          }
          setState({ score: cur.score + 1, streak: nextStreak, best: nextBest });
        } else {
          setState({ wrongAttempts: cur.wrongAttempts + 1, streak: 0 });
        }
        const after = getState();
        if (dom.streakEl) dom.streakEl.textContent = String(after.streak);
        if (dom.bestEl) dom.bestEl.textContent = String(after.best);
        after.sessionLog.push({ id: q.key, name: q.correctLabel, status: isRight ? 'Correct' : 'Missed' });
        recordAttempt(q.key, isRight, q.key);
        updateScoreDisplay();
        renderStatsSummary();
      },
      highlightMeshForExtraReveal
    });
  }

  return {
    getActiveQuizRules,
    syncQuizToolButtonsUI,
    recordAttempt,
    updateReviewMissedUI,
    applyQuizSubmodeUI,
    getHintsForTarget,
    resetHintsForTarget,
    renderMultipleChoiceOptions,
    minimizeQuizPanel,
    restoreQuizPanel,
    updateScoreDisplay,
    recordWrongGuess,
    handleCorrect,
    highlightMeshForExtraReveal,
    buildLanguageBridgeQuestion,
    resetQuizStageForNextQuestion,
    buildHierarchyQuestion,
    buildMuscleClinicalQuestion,
    buildNeurovascularQuestion,
    buildArticulationQuestion,
    renderExtraQuizQuestion
  };
}
