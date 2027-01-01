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

export function stripLateralityDisplay(str, lang = 'en') {
  let out = String(str || '');
  if (lang !== 'la') {
    // Strip parenthetical Latin binomial/anatomical glosses (e.g. "(vena superior labial dextra)")
    out = out.replace(/\s*\([^)]*\b(?:vena|arteria|nervus|ramus|truncus|musculus|os|dextra|sinistra|dexter|sinister)\b[^)]*\)/gi, '');
  }
  return out
    .replace(/^(left|right|l\.|r\.)\s+/i, '')
    .replace(/\s*\(\s*(l|r|left|right|\d+)\s*\)\s*$/i, '')
    .replace(/(^|\s)(?:dextra|sinistra|dexter|sinister|dextri|sinistri)(?=\s|$)/gi, ' ')
    .replace(/(^|\s)(?:правая|левая|правое|левое|правой|левой|правый|левый)(?=\s|$)/gi, ' ')
    .replace(/\s+(?:справа|слева)(?=\s|$)/gi, '')
    .replace(/(^|\s)(?:الأيمن|الأيسر|اليمنى|اليسرى|أيمن|أيسر|يمنى|يسرى)(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCompareName(str) {
  return stripLateralityDisplay(
    String(str || '').replace(/\([^)]*\)/g, ' '),
    'en'
  )
    .toLowerCase()
    .replace(/\.(l|r|g)$/i, '')
    .replace(/[_\s]+(l|r)$/i, '')
    .replace(/[^a-z0-9\u0400-\u04FF\u0600-\u06FF]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isTextCleanForQuizLang(val, lang) {
  const s = String(val || '').trim();
  if (!s) return false;
  if (lang !== 'ru' && /[\u0400-\u04FF]/.test(s)) return false;
  if (lang !== 'ar' && /[\u0600-\u06FF]/.test(s)) return false;
  return true;
}

export function classifyNeurovascularType(key, entry) {
  const sys = entry?.system;
  if (sys === 'nerve') {
    const sub = String(entry?.subtype || '').toLowerCase();
    if (sub === 'brainstem' || sub === 'brain' || sub === 'cns') return null;
    const rawName = String(entry?.answers?.en?.[0] || key || '').toLowerCase();
    if (/\b(pons|medulla|midbrain|brainstem|cerebellum|cerebrum|thalamus|hypothalamus|spinal cord)\b/.test(rawName)) {
      return null;
    }
    if (!/\b(nerve|nervus|cn\s*[ivx]+|plexus|ganglion|branch|branches|root|trunk|cord|division|ansa)\b/.test(rawName)) {
      return null;
    }
    return 'nerve';
  }
  if (sys === 'vessel') {
    const sub = String(entry?.subtype || '').toLowerCase();
    if (sub === 'vein') return 'vein';
    if (sub === 'artery') return 'artery';
    const rawName = String(entry?.answers?.en?.[0] || key || '').toLowerCase();
    if (/\b(vein|vena|sinus|venous|jugular|cava)\b/.test(rawName)) return 'vein';
    return 'artery';
  }
  return null;
}

/**
 * Builds a Neurovascular Pathways question strictly separating nerves, arteries, and veins.
 * Supports parent-branch, downstream-branch, and branch-identification questions.
 * Never allows a structure to be its own parent or child (by key or normalized name).
 */
export function buildNeurovascularQuestion(ctx) {
  const {
    meshMap,
    partsData,
    uiLang,
    restrictKeys,
    getCourseLineageSteps,
    getLocalizedLabelForExtra,
    resolveLocalizedPartName,
    tUI
  } = ctx;

  const allowedSet = (restrictKeys && restrictKeys.size > 0) ? restrictKeys : null;
  const byType = { nerve: [], artery: [], vein: [] };
  const labelByType = { nerve: new Set(), artery: new Set(), vein: new Set() };
  const downstreamByParent = new Map(); // parentKey -> Set(childKey)
  const parentEntries = [];

  const isSameEntity = (keyA, labelA, keyB, labelB) => {
    if (keyA && keyB) {
      if (keyA === keyB) return true;
      const nA = normalizeBilateralQuizKey(keyA);
      const nB = normalizeBilateralQuizKey(keyB);
      if (nA && nB && nA === nB) return true;
    }
    const cA = normalizeCompareName(labelA);
    const cB = normalizeCompareName(labelB);
    return Boolean(cA && cB && cA === cB);
  };

  meshMap.forEach((_, key) => {
    const entry = partsData[key];
    const nvType = classifyNeurovascularType(key, entry);
    if (!nvType) return;
    const rawTargetLabel = getLocalizedLabelForExtra(key, uiLang);
    const targetClean = stripLateralityDisplay(rawTargetLabel, uiLang);
    if (targetClean && isTextCleanForQuizLang(targetClean, uiLang)) {
      labelByType[nvType].add(targetClean);
    }
    if (allowedSet && !allowedSet.has(key)) return;
    byType[nvType].push(key);

    const steps = typeof getCourseLineageSteps === 'function' ? getCourseLineageSteps(key) : null;
    if (Array.isArray(steps) && steps.length > 1) {
      const selIdxRaw = steps.findIndex((s) => s.isSelected);
      const selIdx = selIdxRaw >= 0 ? selIdxRaw : steps.length - 1;
      // Walk backward from the selected node to find a truly distinct parent trunk/branch
      let foundParent = null;
      for (let idx = selIdx - 1; idx >= 0; idx--) {
        const candStep = steps[idx];
        const candKey = (candStep?.key && candStep.key !== key) ? candStep.key : null;
        const candRaw = candKey
          ? getLocalizedLabelForExtra(candKey, uiLang)
          : (candStep?.label ? (resolveLocalizedPartName(candStep.label, null, uiLang) || candStep.label) : '');
        const candLabel = stripLateralityDisplay(candRaw, uiLang);
        if (!candLabel || !isTextCleanForQuizLang(candLabel, uiLang)) continue;
        if (isSameEntity(key, targetClean, candKey, candLabel)) continue;
        foundParent = { pKey: candKey, pLabel: candLabel };
        break;
      }

      if (foundParent) {
        const { pKey, pLabel } = foundParent;
        const chainText = steps
          .map((s) => stripLateralityDisplay(s.key ? getLocalizedLabelForExtra(s.key, uiLang) : (resolveLocalizedPartName(s.label, null, uiLang) || s.label), uiLang))
          .filter((t) => t && isTextCleanForQuizLang(t, uiLang))
          .join(' → ');
        parentEntries.push({
          key,
          nvType,
          targetLabel: targetClean,
          parentKey: pKey,
          parentLabel: pLabel,
          chainText,
          lineageKeys: steps.map((s) => s.key).filter((sk) => sk && meshMap.has(sk))
        });
        if (pKey && meshMap.has(pKey) && !isSameEntity(pKey, pLabel, key, targetClean)) {
          if (!downstreamByParent.has(pKey)) downstreamByParent.set(pKey, new Set());
          downstreamByParent.get(pKey).add(key);
        }
      }
    }
  });

  const allAllowedKeys = [...byType.nerve, ...byType.artery, ...byType.vein];
  if (!allAllowedKeys.length) return null;

  const localizedTypeLabel = (nvType) => {
    if (uiLang === 'ru') return nvType === 'nerve' ? 'нерва' : (nvType === 'vein' ? 'вены' : 'артерии');
    if (uiLang === 'ar') return nvType === 'nerve' ? 'عصب' : (nvType === 'vein' ? 'وريد' : 'شريان');
    if (uiLang === 'es') return nvType === 'nerve' ? 'nervio' : (nvType === 'vein' ? 'vena' : 'arteria');
    return nvType;
  };

  const isValidNerveLabel = (lbl) => {
    const s = String(lbl || '').toLowerCase();
    if (/\b(pons|мост|جسر|puente|medulla|продолговат|brainstem|ствол мозга|cerebellum|мозжеч)\b/i.test(s)) return false;
    return /(nerve|nervus|нерв|عصب|nervio|cn\s*[ivx]+|plexus|сплетени|ضفيرة|plexo|ganglion|гангл|узел|عقدة|ganglio|ansa|branch|ветв|فرع|rama|root|кореш|جذر|raíz|division|ствол|trunk)/i.test(s);
  };

  const getSameTypeDistractors = (nvType, correctLabel, excludeLabel = '') => {
    const corrNorm = normalizeCompareName(correctLabel);
    const exclNorm = normalizeCompareName(excludeLabel);
    const samePool = shuffleQuizArray(Array.from(labelByType[nvType] || []));
    const out = [];
    const used = new Set([corrNorm, exclNorm].filter(Boolean));
    for (const lbl of samePool) {
      if (nvType === 'nerve' && !isValidNerveLabel(lbl)) continue;
      const n = normalizeCompareName(lbl);
      if (!n || used.has(n)) continue;
      used.add(n);
      out.push(lbl);
      if (out.length === 3) break;
    }
    return out;
  };

  // Build candidate question kinds available
  const modes = [];
  if (parentEntries.length > 0) modes.push('parent');
  const downstreamParents = Array.from(downstreamByParent.keys()).filter((pk) => !allowedSet || allowedSet.has(pk) || Array.from(downstreamByParent.get(pk)).some((ck) => allowedSet.has(ck)));
  if (downstreamParents.length > 0) modes.push('downstream');
  modes.push('identify');
  const chosenMode = modes[Math.floor(Math.random() * modes.length)];

  if (chosenMode === 'parent') {
    const pick = parentEntries[Math.floor(Math.random() * parentEntries.length)];
    const targetName = pick.targetLabel || stripLateralityDisplay(getLocalizedLabelForExtra(pick.key, uiLang), uiLang);
    const distractors = getSameTypeDistractors(pick.nvType, pick.parentLabel, targetName);
    if (distractors.length >= 3 && !isSameEntity(pick.key, targetName, pick.parentKey, pick.parentLabel)) {
      const tpl = tUI('neuroParentPrompt') || 'What is the parent branch/trunk of {name}?';
      return {
        key: pick.key,
        nvType: pick.nvType,
        subType: 'parent',
        prompt: tpl.replace('{name}', targetName),
        correctLabel: pick.parentLabel,
        options: shuffleQuizArray([pick.parentLabel, ...distractors]),
        chainText: pick.chainText,
        revealKeys: pick.parentKey ? [pick.key, pick.parentKey] : [pick.key],
        lineageKeys: pick.lineageKeys,
        isolateOnPrompt: true
      };
    }
  }

  if (chosenMode === 'downstream' && downstreamParents.length > 0) {
    const pKey = downstreamParents[Math.floor(Math.random() * downstreamParents.length)];
    const pEntry = partsData[pKey];
    const nvType = classifyNeurovascularType(pKey, pEntry) || 'artery';
    const childKeys = Array.from(downstreamByParent.get(pKey) || []);
    const pName = stripLateralityDisplay(getLocalizedLabelForExtra(pKey, uiLang), uiLang);
    const validChildren = childKeys.filter((ck) => {
      const cName = stripLateralityDisplay(getLocalizedLabelForExtra(ck, uiLang), uiLang);
      return cName && isTextCleanForQuizLang(cName, uiLang) && !isSameEntity(pKey, pName, ck, cName);
    });
    if (validChildren.length > 0) {
      const cKey = validChildren[Math.floor(Math.random() * validChildren.length)];
      const cName = stripLateralityDisplay(getLocalizedLabelForExtra(cKey, uiLang), uiLang);
      const distractors = getSameTypeDistractors(nvType, cName, pName);
      if (distractors.length >= 3) {
        const tpl = tUI('neuroDownstreamPrompt') || 'Which branch arises downstream from {name}?';
        return {
          key: pKey,
          nvType,
          subType: 'downstream',
          prompt: tpl.replace('{name}', pName),
          correctLabel: cName,
          options: shuffleQuizArray([cName, ...distractors]),
          chainText: `${pName} → ${cName}`,
          revealKeys: [pKey, cKey],
          lineageKeys: [pKey, cKey],
          isolateOnPrompt: true
        };
      }
    }
  }

  // Branch identification fallback (always strict same-type distractors)
  const targetKey = allAllowedKeys[Math.floor(Math.random() * allAllowedKeys.length)];
  const nvType = classifyNeurovascularType(targetKey, partsData[targetKey]) || 'artery';
  const correctLabel = stripLateralityDisplay(getLocalizedLabelForExtra(targetKey, uiLang), uiLang);
  const distractors = getSameTypeDistractors(nvType, correctLabel);
  if (!correctLabel || distractors.length < 3) return null;
  const tpl = tUI('neuroIdentifyPrompt') || 'Identify this highlighted {type} branch:';
  return {
    key: targetKey,
    nvType,
    subType: 'identify',
    prompt: tpl.replace('{type}', localizedTypeLabel(nvType)),
    correctLabel,
    options: shuffleQuizArray([correctLabel, ...distractors]),
    chainText: '',
    revealKeys: [targetKey],
    lineageKeys: [],
    isolateOnPrompt: true
  };
}

/**
 * Builds an Articulations & Joints question: isolates a bone and asks which bone
 * articulates with it, using articulationsRu / articulationsAr for RU/AR and
 * English landmarks.articulations for EN / both / LA (never cross-language leaks).
 * Distractors are strictly other bone names with laterality stripped.
 */
export function buildArticulationQuestion(ctx) {
  const {
    meshMap,
    partsData,
    uiLang,
    restrictKeys,
    getLocalizedLabelForExtra,
    tUI
  } = ctx;

  const allowedSet = (restrictKeys && restrictKeys.size > 0) ? restrictKeys : null;
  const allBoneNames = new Set();
  const candidates = [];

  const getArticulationsForLang = (entry) => {
    if (!entry || entry.system !== 'bone') return [];
    let raw = [];
    if (uiLang === 'ru') {
      raw = Array.isArray(entry.articulationsRu) ? entry.articulationsRu : [];
    } else if (uiLang === 'ar') {
      raw = Array.isArray(entry.articulationsAr) ? entry.articulationsAr : [];
    } else {
      raw = Array.isArray(entry.landmarks?.articulations) ? entry.landmarks.articulations : [];
    }
    return raw
      .map((s) => stripLateralityDisplay(String(s || '').replace(/\(\s*\d+\s*\)/g, '').trim()))
      .filter((s) => s && isTextCleanForQuizLang(s, uiLang));
  };

  meshMap.forEach((_, key) => {
    const entry = partsData[key];
    if (!entry || entry.system !== 'bone') return;
    const boneLabel = stripLateralityDisplay(getLocalizedLabelForExtra(key, uiLang));
    if (boneLabel && isTextCleanForQuizLang(boneLabel, uiLang)) {
      allBoneNames.add(boneLabel);
    }
    const arts = getArticulationsForLang(entry);
    arts.forEach((a) => allBoneNames.add(a));
    if (allowedSet && !allowedSet.has(key)) return;
    if (arts.length > 0 && boneLabel && isTextCleanForQuizLang(boneLabel, uiLang)) {
      candidates.push({ key, boneLabel, arts });
    }
  });

  if (!candidates.length) return null;
  const normBoneKey = (name) => String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/^(left|right|l\.|r\.)\s+/i, '')
    .replace(/^os\s+/i, '')
    .replace(/\s+(bones?|ость|кость|عظم)\s*$/i, '')
    .replace(/[^a-zа-яё\u0600-\u06ff0-9]+/gi, ' ')
    .trim();

  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  const correctLabel = pick.arts[Math.floor(Math.random() * pick.arts.length)];
  const excludedNorms = new Set(pick.arts.map(normBoneKey));
  excludedNorms.add(normBoneKey(pick.boneLabel));
  excludedNorms.add(normBoneKey(correctLabel));

  const seenDistractorNorms = new Set(excludedNorms);
  const distractors = [];
  const shuffledPool = shuffleQuizArray(Array.from(allBoneNames));
  for (let i = 0; i < shuffledPool.length && distractors.length < 3; i++) {
    const name = shuffledPool[i];
    const nk = normBoneKey(name);
    if (!name || !nk || seenDistractorNorms.has(nk)) continue;
    seenDistractorNorms.add(nk);
    distractors.push(name);
  }
  if (distractors.length < 3) return null;

  const tpl = tUI('articulationsPrompt') || 'Which bone articulates with {name}?';
  return {
    key: pick.key,
    subType: 'articulation',
    prompt: tpl.replace('{name}', pick.boneLabel),
    correctLabel,
    options: shuffleQuizArray([correctLabel, ...distractors]),
    chainText: pick.arts.join(' · '),
    revealKeys: [pick.key],
    lineageKeys: [],
    isolateOnPrompt: true
  };
}

function normalizeExtraAnswerText(s) {
  return String(s || '')
    .replace(/\([^)]*\)/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,;:/\\_\-*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function extraLevenshtein(a, b) {
  if (a === b) return 0;
  const al = a.length;
  const bl = b.length;
  if (!al) return bl;
  if (!bl) return al;
  const row = new Array(bl + 1);
  for (let j = 0; j <= bl; j++) row[j] = j;
  for (let i = 1; i <= al; i++) {
    let prev = i - 1;
    row[0] = i;
    for (let j = 1; j <= bl; j++) {
      const temp = row[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return row[bl];
}

export function isExtraTypedAnswerMatch(rawInput, expectedLabel) {
  const got = normalizeExtraAnswerText(rawInput);
  const exp = normalizeExtraAnswerText(expectedLabel);
  if (!got || !exp) return false;
  if (got === exp) return true;
  const fullGot = String(rawInput || '').trim().toLowerCase();
  const fullExp = String(expectedLabel || '').trim().toLowerCase();
  if (fullGot === fullExp) return true;
  // Tolerant typo distance proportional to answer length
  const maxDist = exp.length >= 12 ? 3 : exp.length >= 7 ? 2 : exp.length >= 4 ? 1 : 0;
  if (maxDist > 0 && Math.abs(got.length - exp.length) <= maxDist && extraLevenshtein(got, exp) <= maxDist) {
    return true;
  }
  // Allow matching a multi-word answer by its key content tokens when user omits filler words
  const stop = new Set(['of', 'the', 'and', 'to', 'in', 'a', 'an', 'de', 'del', 'la', 'el', 'los', 'las']);
  const expTokens = exp.split(' ').filter((t) => t.length >= 3 && !stop.has(t));
  const gotTokens = got.split(' ').filter((t) => t.length >= 3 && !stop.has(t));
  if (expTokens.length >= 2 && gotTokens.length >= 2) {
    const hits = expTokens.filter((et) => gotTokens.some((gt) => gt === et || (et.length >= 5 && extraLevenshtein(gt, et) <= 1)));
    if (hits.length / expTokens.length >= 0.75) return true;
  }
  return false;
}

export function renderExtraQuizQuestion(ctx) {
  const {
    activeExtraQuizMode,
    quizInteractionMode = 'mc',
    uiLang,
    weakSpotsMap,
    tUI,
    buildLanguageBridgeQuestion,
    buildHierarchyQuestion: buildHierFn,
    buildMuscleClinicalQuestion: buildClinFn,
    buildNeurovascularQuestion: buildNvFn,
    buildArticulationQuestion: buildArtFn,
    setCurrentExtraQuestion,
    onAnswerOutcome,
    highlightMeshForExtraReveal,
    ensureQuizWindowOpen,
    hasMeshForKey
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
  const mode = quizInteractionMode === 'type' ? 'type' : (quizInteractionMode === 'find' ? 'find' : 'mc');

  const buildCandidate = () => {
    if (activeExtraQuizMode === 'lang_bridge') {
      return buildLanguageBridgeQuestion(fromLang, toLang);
    }
    if (activeExtraQuizMode === 'hierarchy') {
      return buildHierFn();
    }
    if (activeExtraQuizMode === 'clinical') {
      return buildClinFn();
    }
    if (activeExtraQuizMode === 'neurovascular' && typeof buildNvFn === 'function') {
      return buildNvFn();
    }
    if (activeExtraQuizMode === 'articulations' && typeof buildArtFn === 'function') {
      return buildArtFn();
    }
    if (activeExtraQuizMode === 'weak_spots') {
      const weakKeys = Object.keys(weakSpotsMap || {});
      if (!weakKeys.length) return null;
      return buildLanguageBridgeQuestion('la', uiLang === 'la' ? 'en' : uiLang, weakKeys);
    }
    return null;
  };

  let q = null;
  if (mode === 'find') {
    // In Find on Model, retry up to 8 times to skip meta-only prompts without a 3D mesh target
    for (let attempt = 0; attempt < 8; attempt++) {
      const cand = buildCandidate();
      if (!cand) break;
      const canFind = Boolean(cand.key) && (typeof hasMeshForKey !== 'function' || hasMeshForKey(cand.key)) && cand.kind !== 'meta';
      if (canFind) {
        q = cand;
        break;
      }
    }
  } else {
    q = buildCandidate();
  }

  if (!q) {
    setCurrentExtraQuestion(null);
    if (mode === 'find' && activeExtraQuizMode !== 'weak_spots') {
      promptEl.textContent = uiLang === 'es'
        ? 'No hay estructuras 3D compatibles con Buscar en el modelo para este modo.'
        : uiLang === 'ru'
          ? 'В этом режиме нет 3D-структур для поиска на модели.'
          : uiLang === 'ar'
            ? 'لا توجد بنى ثلاثية الأبعاد متاحة لوضع ابحث على النموذج في هذا النمط.'
            : 'No 3D mesh targets are available for Find on Model in this mode.';
    } else if (activeExtraQuizMode === 'hierarchy') {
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
    } else if (activeExtraQuizMode === 'neurovascular' || activeExtraQuizMode === 'articulations') {
      promptEl.textContent = tUI('modeEmptyPool') || 'No matching structures for this mode in the current selection.';
    } else {
      promptEl.textContent = tUI('weakSpotsEmpty');
    }
    return;
  }

  q._answered = false;
  q._interactionMode = mode;
  setCurrentExtraQuestion(q);

  const revealAnswer = (isRight) => {
    q._answered = true;
    fbEl.textContent = isRight
      ? tUI('extraQuizCorrect')
      : `${tUI('extraQuizWrongPrefix')} ${q.correctLabel}`;
    if (q.chainText) {
      chainEl.textContent = `${tUI('extraQuizCourseChainLabel')} ${q.chainText}`;
      chainEl.classList.remove('hidden');
    }
    onAnswerOutcome(q, isRight);

    const revealList = Array.isArray(q.revealKeys) && q.revealKeys.length ? q.revealKeys : [q.key];
    const useGhostIsolate = (activeExtraQuizMode === 'clinical' && q.subType === 'innervation')
      || activeExtraQuizMode === 'neurovascular'
      || activeExtraQuizMode === 'articulations';
    highlightMeshForExtraReveal(revealList[0], revealList.slice(1), useGhostIsolate, q.lineageKeys || [], true);
  };
  q._resolveFindAnswer = (isRight) => {
    if (q._answered) return;
    revealAnswer(isRight);
  };

  if (mode === 'find') {
    const findPrefix = uiLang === 'es'
      ? 'Haz clic en: '
      : uiLang === 'ru'
        ? 'Нажмите на: '
        : uiLang === 'ar'
          ? 'انقر على: '
          : 'Click on: ';
    promptEl.textContent = `${findPrefix}${q.correctLabel}`;
    const hintNote = document.createElement('div');
    hintNote.style.cssText = 'font-size:0.72rem;opacity:0.78;padding:2px 0;';
    hintNote.textContent = uiLang === 'es'
      ? 'Gira o usa Ocultar (H) para localizar y tocar la estructura en el modelo 3D.'
      : uiLang === 'ru'
        ? 'Поверните модель или используйте Скрыть (H), чтобы найти и нажать на структуру.'
        : uiLang === 'ar'
          ? 'أدر النموذج أو استخدم الإخفاء (H) للعثور على البنية والنقر عليها.'
          : 'Orbit or use Hide Mode (H) to locate and click the structure on the 3D model.';
    optsEl.appendChild(hintNote);
    return;
  }

  promptEl.textContent = q.prompt;

  // Frame and isolate the relevant structure immediately when the question asks about a highlighted/isolated structure
  // Suppress 3D floating name labels until the user answers so identification questions don't give away the answer
  if (q.isolateOnPrompt && q.key) {
    const revealList = Array.isArray(q.revealKeys) && q.revealKeys.length ? q.revealKeys : [q.key];
    highlightMeshForExtraReveal(revealList[0], [], true, q.lineageKeys || [], false);
  }
  if ((activeExtraQuizMode === 'neurovascular' || activeExtraQuizMode === 'articulations') && q.key && typeof ensureQuizWindowOpen === 'function') {
    ensureQuizWindowOpen(q.key);
  }

  if (mode === 'type') {
    const form = document.createElement('form');
    form.style.cssText = 'display:flex;gap:6px;width:100%;align-items:center;';
    const inputEl = document.createElement('input');
    inputEl.type = 'text';
    inputEl.autocomplete = 'off';
    inputEl.spellcheck = false;
    inputEl.className = 'extra-quiz-type-input';
    inputEl.style.cssText = 'flex:1 1 auto;min-width:0;padding:7px 10px;border-radius:6px;border:1px solid rgba(148,163,184,0.35);background:rgba(15,23,42,0.55);color:inherit;font-size:0.84rem;';
    inputEl.placeholder = uiLang === 'es'
      ? 'Escribe la respuesta…'
      : uiLang === 'ru'
        ? 'Введите ответ…'
        : uiLang === 'ar'
          ? 'اكتب الإجابة…'
          : 'Type your answer…';

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'extra-quiz-opt-btn';
    submitBtn.style.cssText = 'flex:0 0 auto;width:auto;padding:7px 12px;font-weight:600;';
    submitBtn.textContent = uiLang === 'es'
      ? 'Comprobar'
      : uiLang === 'ru'
        ? 'Проверить'
        : uiLang === 'ar'
          ? 'تحقق'
          : 'Check';

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (q._answered) return;
      const val = inputEl.value.trim();
      if (!val) return;
      const isRight = isExtraTypedAnswerMatch(val, q.correctLabel);
      inputEl.disabled = true;
      submitBtn.disabled = true;
      inputEl.style.borderColor = isRight ? '#22c55e' : '#ef4444';
      revealAnswer(isRight);
    });

    form.appendChild(inputEl);
    form.appendChild(submitBtn);
    optsEl.appendChild(form);
    setTimeout(() => { try { inputEl.focus({ preventScroll: true }); } catch {} }, 30);
    return;
  }

  q.options.forEach((optLabel) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'extra-quiz-opt-btn';
    btn.textContent = optLabel;
    btn.addEventListener('click', () => {
      if (q._answered) return;
      const allBtns = Array.from(optsEl.querySelectorAll('.extra-quiz-opt-btn'));
      allBtns.forEach((b) => {
        b.disabled = true;
        if (b.textContent === q.correctLabel) b.classList.add('is-correct');
      });
      const isRight = optLabel === q.correctLabel;
      if (!isRight) btn.classList.add('is-wrong');
      revealAnswer(isRight);
    });
    optsEl.appendChild(btn);
  });
}
