/**
 * src/quiz.js — Pure quiz utilities, bilateral key normalization,
 * Weak Spots SRS storage helpers, and array shuffling.
 * Zero circular imports; loaded natively as ESM.
 */

export const WEAK_SPOTS_STORAGE_KEY = 'anatomy_quiz_weak_spots_v1';
export const TA_SLOT_BY_LANG = { en: 0, ar: 1, ru: 2, la: 3, es: 4 };

export function shuffleQuizArray(arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Strips bilateral side markers (.l/.r/.g, _l/_r, leading left/right)
 * so Find on Model accepts either side for paired structures.
 */
export function normalizeBilateralQuizKey(key) {
  return String(key || '')
    .toLowerCase()
    .replace(/\.(l|r|g)$/i, '')
    .replace(/[_\s]+(l|r)$/i, '')
    .replace(/^(left|right)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function loadWeakSpotsMap(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return {};
  try {
    const parsed = JSON.parse(storage.getItem(WEAK_SPOTS_STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveWeakSpotsMap(map, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return;
  try {
    storage.setItem(WEAK_SPOTS_STORAGE_KEY, JSON.stringify(map || {}));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Updates Weak Spots map in-place:
 * - On miss: increment misses and reset consecutive streak to 0.
 * - On hit: increment streak; delete when streak >= 2 (mastered).
 * Returns { cleared: boolean }.
 */
export function applyWeakSpotOutcome(map, key, isCorrect) {
  if (!map || !key) return { cleared: false };
  if (isCorrect) {
    if (map[key]) {
      map[key].streak = (map[key].streak || 0) + 1;
      if (map[key].streak >= 2) {
        delete map[key];
        return { cleared: true };
      }
    }
    return { cleared: false };
  }
  const prev = map[key] || { misses: 0, streak: 0 };
  map[key] = { misses: (prev.misses || 0) + 1, streak: 0 };
  return { cleared: false };
}

/**
 * Builds a Language Bridge question from a canonical ta_index.json object.
 */
export function buildLanguageBridgeFromIndex({ srcIndex, candidateKeys, fromLang, toLang, promptTemplate }) {
  const fromSlot = TA_SLOT_BY_LANG[fromLang] ?? 3;
  const toSlot = TA_SLOT_BY_LANG[toLang] ?? 0;
  const valid = (candidateKeys || []).filter((k) => {
    const tup = srcIndex?.[k];
    return Array.isArray(tup) && tup[fromSlot] && tup[toSlot] && tup[fromSlot].toLowerCase().trim() !== tup[toSlot].toLowerCase().trim();
  });
  if (valid.length < 4) return null;

  const targetKey = valid[Math.floor(Math.random() * valid.length)];
  const targetTup = srcIndex[targetKey];
  const promptTerm = targetTup[fromSlot];
  const correctLabel = targetTup[toSlot];

  const pool = shuffleQuizArray(valid.filter((k) => k !== targetKey && srcIndex[k][toSlot] !== correctLabel));
  const distractors = [];
  const used = new Set([correctLabel.toLowerCase()]);
  for (const dk of pool) {
    const lbl = srcIndex[dk][toSlot];
    if (!lbl || used.has(lbl.toLowerCase())) continue;
    used.add(lbl.toLowerCase());
    distractors.push(lbl);
    if (distractors.length === 3) break;
  }
  if (distractors.length < 3) return null;

  const tpl = String(promptTemplate || 'Translate from {from} to {to}:')
    .replace('{from}', fromLang.toUpperCase())
    .replace('{to}', toLang.toUpperCase());

  return {
    key: targetKey,
    prompt: `${tpl} ${promptTerm}`,
    correctLabel,
    options: shuffleQuizArray([correctLabel, ...distractors]),
    chainText: ''
  };
}

export function buildHierarchyQuestion(ctx) {
  const {
    meshMap,
    partsData,
    uiLang,
    getCourseLineageSteps,
    getLocalizedLabelForExtra,
    resolveLocalizedPartName,
    tUI
  } = ctx;

  const eligible = [];
  const parentLineRx = /^(?:Parent group \/ trunk|Parent group|Origin \/ Parent|Origen \/ Grupo padre|Grupo \/ tronco principal|المجموعة الأم \/ الجذع|المجموعة الأم|Родительская группа|Hierarchy|Jerarquía|التصنيف الهرمي|Иерархия)\s*:\s*(.+)$/i;

  meshMap.forEach((_, key) => {
    const entry = partsData[key];
    // 1. Primary source: Trace Course lineage steps
    const steps = getCourseLineageSteps(key);
    if (Array.isArray(steps) && steps.length > 1) {
      const selIdx = steps.findIndex((s) => s.isSelected);
      const parentIdx = selIdx > 0 ? selIdx - 1 : 0;
      const parentStep = steps[parentIdx];
      const parentLabel = parentStep?.key && parentStep.key !== key
        ? getLocalizedLabelForExtra(parentStep.key, uiLang)
        : (parentStep?.label ? (resolveLocalizedPartName(parentStep.label, null, uiLang) || parentStep.label) : '');
      if (parentLabel) {
        eligible.push({
          key,
          parentKey: (parentStep?.key && parentStep.key !== key) ? parentStep.key : null,
          parentLabel,
          chainText: steps
            .map((s) => (s.key ? getLocalizedLabelForExtra(s.key, uiLang) : (resolveLocalizedPartName(s.label, null, uiLang) || s.label)))
            .filter(Boolean)
            .join(' → ')
        });
        return;
      }
    }
    // 2. Fallback source: partsData[key].landmarks.other Parent group / Hierarchy lines
    const otherLines = Array.isArray(entry?.landmarks?.other) ? entry.landmarks.other : [];
    const foundParents = [];
    for (const line of otherLines) {
      const m = String(line || '').trim().match(parentLineRx);
      if (m && m[1]) {
        const raw = m[1].trim();
        if (raw && raw.toLowerCase() !== String(entry?.answers?.en?.[0] || key).toLowerCase()) {
          foundParents.push(raw);
        }
      }
    }
    if (foundParents.length > 0 && (entry?.system === 'vessel' || entry?.system === 'nerve' || eligible.length < 40)) {
      const rawParent = foundParents[0];
      const localizedParent = resolveLocalizedPartName(rawParent, null, uiLang) || rawParent;
      const targetLocalized = getLocalizedLabelForExtra(key, uiLang);
      eligible.push({
        key,
        parentKey: meshMap.has(rawParent) ? rawParent : null,
        parentLabel: localizedParent,
        chainText: `${localizedParent} → ${targetLocalized}`
      });
    }
  });
  if (eligible.length < 1) return null;

  const pick = eligible[Math.floor(Math.random() * eligible.length)];
  const targetName = getLocalizedLabelForExtra(pick.key, uiLang);
  const correctLabel = pick.parentLabel;

  const distractorPool = shuffleQuizArray(
    Array.from(new Set(eligible.map((e) => e.parentLabel)))
      .filter((lbl) => lbl && lbl.toLowerCase() !== correctLabel.toLowerCase())
  );
  if (distractorPool.length < 3) {
    for (const k of shuffleQuizArray(Array.from(meshMap.keys()))) {
      const lbl = getLocalizedLabelForExtra(k, uiLang);
      if (lbl && lbl.toLowerCase() !== correctLabel.toLowerCase() && !distractorPool.includes(lbl)) {
        distractorPool.push(lbl);
        if (distractorPool.length >= 3) break;
      }
    }
  }

  return {
    key: pick.key,
    prompt: tUI('hierarchyPromptTemplate').replace('{name}', targetName),
    correctLabel,
    options: shuffleQuizArray([correctLabel, ...distractorPool.slice(0, 3)]),
    chainText: pick.chainText,
    revealKeys: pick.parentKey ? [pick.key, pick.parentKey] : [pick.key]
  };
}

export function buildMuscleClinicalQuestion(ctx) {
  const {
    partsData,
    meshMap,
    uiLang,
    getLocalizedMuscleField,
    getLocalizedLabelForExtra,
    canonicalizeInnervationTokens,
    innervationJaccard,
    findInnervatingNerveKeys,
    getCourseLineageSteps,
    tUI
  } = ctx;

  const candidates = [];
  for (const key of Object.keys(partsData)) {
    const entry = partsData[key];
    if (!entry) continue;
    const action = getLocalizedMuscleField(entry, 'action');
    const innerv = getLocalizedMuscleField(entry, 'innervation');
    const clinical = uiLang === 'es'
      ? (entry.clinicalEs || entry.clinical)
      : uiLang === 'ru'
        ? (entry.clinicalRu || entry.clinical)
        : uiLang === 'ar'
          ? (entry.clinicalAr || entry.clinical)
          : entry.clinical;
    if (entry.system === 'muscle' && (action || innerv)) {
      candidates.push({ key, entry, action, innerv, clinical });
    } else if (clinical) {
      candidates.push({ key, entry, action: '', innerv: '', clinical });
    }
  }
  if (candidates.length < 4) return null;

  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  const targetName = getLocalizedLabelForExtra(pick.key, uiLang);

  if (pick.innerv) {
    const correctToks = canonicalizeInnervationTokens(pick.innerv);
    const correctSig = correctToks.join(' ');
    const chosenTokLists = [correctToks];
    const chosenSigs = new Set([correctSig]);
    const rawPool = shuffleQuizArray(
      Array.from(new Set(candidates.map((c) => c.innerv).filter((v) => v && v !== pick.innerv)))
    );
    const distractors = [];
    for (const cand of rawPool) {
      const toks = canonicalizeInnervationTokens(cand);
      const sig = toks.join(' ');
      if (!sig || chosenSigs.has(sig)) continue;
      if (chosenTokLists.some((prev) => innervationJaccard(prev, toks) >= 0.8)) continue;
      chosenSigs.add(sig);
      chosenTokLists.push(toks);
      distractors.push(cand);
      if (distractors.length === 3) break;
    }
    if (distractors.length >= 3) {
      const nerveKeys = findInnervatingNerveKeys(pick.innerv, pick.key);
      const nerveKey = nerveKeys[0] || null;
      const primaryReveal = nerveKeys.length ? [...nerveKeys, pick.key] : [pick.key];
      const lineageKeys = [];
      let chainText = '';
      if (nerveKey) {
        const steps = getCourseLineageSteps(nerveKey);
        if (Array.isArray(steps) && steps.length > 0) {
          steps.forEach((s) => {
            if (s.key && meshMap.has(s.key) && !primaryReveal.includes(s.key) && !lineageKeys.includes(s.key)) {
              lineageKeys.push(s.key);
            }
          });
          chainText = steps
            .map((s) => (s.key ? getLocalizedLabelForExtra(s.key, uiLang) : s.label))
            .filter(Boolean)
            .join(' → ');
        }
      }
      return {
        key: pick.key,
        subType: 'innervation',
        prompt: tUI('clinicalPromptInnervation').replace('{name}', targetName),
        correctLabel: pick.innerv,
        options: shuffleQuizArray([pick.innerv, ...distractors]),
        chainText,
        revealKeys: primaryReveal,
        lineageKeys
      };
    }
  }
  if (pick.action) {
    const pool = shuffleQuizArray(
      Array.from(new Set(candidates.map((c) => c.action).filter((v) => v && v !== pick.action)))
    );
    if (pool.length >= 3) {
      return {
        key: pick.key,
        subType: 'action',
        prompt: tUI('clinicalPromptAction').replace('{name}', targetName),
        correctLabel: pick.action,
        options: shuffleQuizArray([pick.action, ...pool.slice(0, 3)]),
        chainText: ''
      };
    }
  }

  const namePool = shuffleQuizArray(
    Array.from(new Set(candidates.map((c) => getLocalizedLabelForExtra(c.key, uiLang))))
      .filter((n) => n && n.toLowerCase() !== targetName.toLowerCase())
  );
  if (namePool.length < 3) return null;
  const noteText = String(pick.clinical || '').slice(0, 220);
  return {
    key: pick.key,
    subType: 'clinical_note',
    prompt: `${tUI('clinicalPromptInfo')}\n"${noteText}"`,
    correctLabel: targetName,
    options: shuffleQuizArray([targetName, ...namePool.slice(0, 3)]),
    chainText: ''
  };
}

export function renderExtraQuizQuestion(ctx) {
  const {
    activeExtraQuizMode,
    uiLang,
    weakSpotsMap,
    tUI,
    buildLanguageBridgeQuestion,
    buildHierarchyQuestion: buildHierFn,
    buildMuscleClinicalQuestion: buildClinFn,
    setCurrentExtraQuestion,
    onAnswerOutcome,
    highlightMeshForExtraReveal
  } = ctx;

  const stage = document.getElementById('extra-quiz-stage');
  const pairRow = document.getElementById('extra-quiz-pair-row');
  const promptEl = document.getElementById('extra-quiz-prompt');
  const optsEl = document.getElementById('extra-quiz-options');
  const fbEl = document.getElementById('extra-quiz-feedback');
  const chainEl = document.getElementById('extra-quiz-chain');
  if (!stage || !promptEl || !optsEl || !fbEl || !chainEl) return;

  if (!activeExtraQuizMode) {
    stage.classList.add('hidden');
    return;
  }

  stage.classList.remove('hidden');
  pairRow?.classList.toggle('hidden', activeExtraQuizMode !== 'lang_bridge');
  fbEl.textContent = '';
  chainEl.classList.add('hidden');
  chainEl.textContent = '';
  optsEl.innerHTML = '';

  const fromSel = document.getElementById('lb-from-lang');
  const toSel = document.getElementById('lb-to-lang');
  const fromLang = fromSel?.value || 'la';
  const toLang = toSel?.value || (uiLang === 'la' ? 'en' : uiLang);

  let q = null;
  if (activeExtraQuizMode === 'lang_bridge') {
    q = buildLanguageBridgeQuestion(fromLang, toLang);
  } else if (activeExtraQuizMode === 'hierarchy') {
    q = buildHierFn();
  } else if (activeExtraQuizMode === 'clinical') {
    q = buildClinFn();
  } else if (activeExtraQuizMode === 'weak_spots') {
    const weakKeys = Object.keys(weakSpotsMap || {});
    if (!weakKeys.length) {
      promptEl.textContent = tUI('weakSpotsEmpty');
      return;
    }
    q = buildLanguageBridgeQuestion('la', uiLang === 'la' ? 'en' : uiLang, weakKeys);
  }

  if (!q) {
    if (activeExtraQuizMode === 'hierarchy') {
      promptEl.textContent = uiLang === 'es'
        ? 'No hay estructuras con jerarquía de recorrido cargadas en esta región.'
        : uiLang === 'ru'
          ? 'В этой области нет загруженных структур с иерархией хода.'
          : uiLang === 'ar'
            ? 'لا توجد بنى ذات تسلسل مسار محملة في هذه المنطقة.'
            : 'No course hierarchy structures are currently loaded in this region.';
    } else if (activeExtraQuizMode === 'clinical') {
      promptEl.textContent = uiLang === 'es'
        ? 'No hay preguntas musculares o clínicas disponibles en esta región.'
        : uiLang === 'ru'
          ? 'В этой области нет доступных мышечных или клинических вопросов.'
          : uiLang === 'ar'
            ? 'لا توجد أسئلة عضلية أو سريرية متاحة في هذه المنطقة.'
            : 'No muscle or clinical questions are available in this region.';
    } else {
      promptEl.textContent = tUI('weakSpotsEmpty');
    }
    return;
  }
  setCurrentExtraQuestion(q);
  promptEl.textContent = q.prompt;

  q.options.forEach((optLabel) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'extra-quiz-opt-btn';
    btn.textContent = optLabel;
    btn.addEventListener('click', () => {
      const allBtns = Array.from(optsEl.querySelectorAll('.extra-quiz-opt-btn'));
      allBtns.forEach((b) => {
        b.disabled = true;
        if (b.textContent === q.correctLabel) b.classList.add('is-correct');
      });
      const isRight = optLabel === q.correctLabel;
      if (!isRight) btn.classList.add('is-wrong');
      fbEl.textContent = isRight
        ? tUI('extraQuizCorrect')
        : `${tUI('extraQuizWrongPrefix')} ${q.correctLabel}`;
      if (q.chainText) {
        chainEl.textContent = `${tUI('extraQuizCourseChainLabel')} ${q.chainText}`;
        chainEl.classList.remove('hidden');
      }
      onAnswerOutcome(q, isRight);

      const revealList = Array.isArray(q.revealKeys) && q.revealKeys.length ? q.revealKeys : [q.key];
      const useGhostIsolate = activeExtraQuizMode === 'clinical' && q.subType === 'innervation';
      highlightMeshForExtraReveal(revealList[0], revealList.slice(1), useGhostIsolate, q.lineageKeys || []);
    });
    optsEl.appendChild(btn);
  });
}
