// Z-Anatomy node classifier, metadata entry builder, geometry bakers, and procedural pin generator.
// Pure ESM module with zero circular imports; callers inject runtime context via the deps object.

export function buildZAnatomyEntry(rawName, classification, ancestors, allKeptKeySet, geoBox = null, deps = {}) {
  const {
    parseZAnatomyName,
    normalizeLookupKey,
    legacyReferenceIndex,
    inferLatinName,
    EXPLICIT_Z_PAIRS,
    cleanGroupLabel,
    SYSTEM_CONFIG,
    REGION_LABELS,
    stripLegacyCoordinatesFromLandmarks,
    getSystemsForNode,
    applyRussianSidePrefix,
    inferRussianNameFromEn,
    UI_STRINGS,
    translateZAnatomyGroupRu,
    applyArabicSidePrefix,
    inferArabicNameFromEn,
    applySpanishSidePrefix,
    inferSpanishNameFromEn,
    translateZAnatomyGroupAr
  } = deps;
  const { system, subtype } = classification;
  const { baseName, side } = parseZAnatomyName(rawName.replace(/\s+\(mirrored\)$/i, ''), ancestors, geoBox);

  // Format clean primary English title
  let displayBase = baseName.replace(/\bBucinator\b/g, 'Buccinator');
  let primaryEn;
  if (system === 'teeth' && side) {
    // e.g. "Upper medial incisor" + right -> "Upper right central incisor"
    primaryEn = displayBase
      .replace(/^Upper\s+/i, `Upper ${side} `)
      .replace(/^Lower\s+/i, `Lower ${side} `)
      .replace(/\bmedial incisor\b/i, 'central incisor')
      .replace(/\stooth$/i, '');
  } else if (side) {
    primaryEn = `${side === 'left' ? 'Left' : 'Right'} ${displayBase.charAt(0).toLowerCase() + displayBase.slice(1)}`;
  } else {
    primaryEn = displayBase;
  }

  // Try matching legacy parts.json entry for rich curated landmarks, Latin names, muscle info, and summaries
  const baseNoParen = displayBase.replace(/\s*\([^)]*\)/g, '').trim();
  const candidateLookups = [
    normalizeLookupKey(primaryEn),
    side ? normalizeLookupKey(`${side} ${displayBase}`) : '',
    side && baseNoParen && baseNoParen !== displayBase ? normalizeLookupKey(`${side} ${baseNoParen}`) : '',
    normalizeLookupKey(displayBase),
    normalizeLookupKey(baseNoParen),
    normalizeLookupKey(displayBase.replace(/\s+(bone|muscle|tooth)$/i, ''))
  ];

  if (system === 'teeth') {
    const jawMatch = primaryEn.match(/^(Upper|Lower)\s+(left|right)\s+(.+)$/i);
    if (jawMatch) {
      const jaw = /^upper$/i.test(jawMatch[1]) ? 'maxillary' : 'mandibular';
      candidateLookups.unshift(normalizeLookupKey(`${jawMatch[2]} ${jaw} ${jawMatch[3]}`));
    }
  }

  if (system === 'muscle') {
    const partMatch = displayBase.match(/^(.*?)\s+(part|head|belly)\s+of\s+(.+)$/i);
    if (partMatch) {
      const prefix = partMatch[1].trim();
      const noun = partMatch[2].trim();
      const target = partMatch[3].replace(/\s+muscle$/i, '').trim();
      if (side) {
        candidateLookups.push(normalizeLookupKey(`${prefix} ${noun} of ${side} ${target}`));
        candidateLookups.push(normalizeLookupKey(`${prefix.replace(/superior/i, 'upper').replace(/inferior/i, 'lower')} ${noun} of ${side} ${target}`));
        candidateLookups.push(normalizeLookupKey(`${side} ${target}`));
      }
      candidateLookups.push(normalizeLookupKey(`${prefix} ${noun} of ${target}`));
      candidateLookups.push(normalizeLookupKey(`${prefix.replace(/superior/i, 'upper').replace(/inferior/i, 'lower')} ${noun} of ${target}`));
      candidateLookups.push(normalizeLookupKey(target));
    }
    if (/levator nasolabialis/i.test(displayBase)) {
      if (side) candidateLookups.push(normalizeLookupKey(`${side} levator labii superioris alaeque nasi`));
      candidateLookups.push('levator labii superioris alaeque nasi');
    }
  }

  // Ensure Z-Anatomy vertebra names (e.g. "Vertebra C4", "Atlas (C1)", "Vertebra T1", "Vertebra L1")
  // always resolve to their curated parts.json entry regardless of casing or ordinal naming
  const vertBase = String(displayBase || '').replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
  const vertOrdMap = { 3: 'third cervical vertebra', 4: 'fourth cervical vertebra', 5: 'fifth cervical vertebra', 6: 'sixth cervical vertebra', 7: 'seventh cervical vertebra' };
  const vertMatch = vertBase.match(/^vertebra\s+([ctl])(\d{1,2})$/);
  if (vertMatch) {
    const [, lvl, numStr] = vertMatch;
    const num = Number(numStr);
    candidateLookups.push(`vertebra ${lvl}${num}`);
    if (lvl === 'c' && num === 1) candidateLookups.push('atlas');
    else if (lvl === 'c' && num === 2) candidateLookups.push('axis');
    else if (lvl === 'c' && vertOrdMap[num]) candidateLookups.push(vertOrdMap[num]);
  } else if (/^atlas$/i.test(vertBase)) {
    candidateLookups.push('atlas', 'vertebra c1');
  } else if (/^axis$/i.test(vertBase)) {
    candidateLookups.push('axis', 'vertebra c2');
  }

  let matchedLegacy = null;
  for (const lk of candidateLookups) {
    if (!lk) continue;
    const hit = legacyReferenceIndex.get(lk);
    if (hit && (hit.system === system || (hit.system === 'bone' && system === 'bone'))) {
      if (side) {
        const hitEn0 = String(hit.answers?.en?.[0] || '').toLowerCase();
        const hitLa0 = String(hit.answers?.la?.[0] || '').toLowerCase();
        const hitText = `${hitEn0} ${hitLa0}`;
        if (side === 'left' && (/\bright\b/.test(hitText) || /\bdext(er|ra|rum|ri|rae)\b/.test(hitText))) continue;
        if (side === 'right' && (/\bleft\b/.test(hitText) || /\bsinist(er|ra|rum|ri|rae)\b/.test(hitText))) continue;
      }
      matchedLegacy = hit;
      break;
    }
  }

  // Build comprehensive English accepted answer aliases
  const enSet = new Set();
  const addEn = (val) => {
    const v = (val || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (v && v.length >= 2) enSet.add(v);
  };

  addEn(primaryEn);
  addEn(displayBase);
  if (baseName.toLowerCase() !== displayBase.toLowerCase()) {
    addEn(baseName);
    if (side) addEn(`${side} ${baseName}`);
  }
  // Hyphen-free variants (e.g. "infraorbital artery", "thyroarytenoid muscle")
  if (displayBase.includes('-')) {
    addEn(displayBase.replace(/-/g, ''));
    addEn(displayBase.replace(/-/g, ' '));
    if (side) {
      addEn(`${side} ${displayBase.replace(/-/g, '')}`);
      addEn(`${side} ${displayBase.replace(/-/g, ' ')}`);
    }
  }
  // Strip parenthetical Roman numerals / segments for natural typing (e.g. "facial nerve", "atlas", "middle cerebral artery")
  const noParen = displayBase.replace(/\s*\([^)]*\)/g, '').trim();
  if (noParen && noParen !== displayBase) {
    addEn(noParen);
    if (side) addEn(`${side} ${noParen}`);
  }
  // Cranial nerve Roman numeral shortcuts (e.g. "CN VII", "cranial nerve vii")
  const cnMatch = displayBase.match(/\(([IVX]+)\)/);
  if (system === 'nerve' && cnMatch) {
    const roman = cnMatch[1].toLowerCase();
    addEn(`cn ${roman}`);
    addEn(`cranial nerve ${roman}`);
    if (side) addEn(`${side} cn ${roman}`);
  }
  // Cervical vertebrae shortcuts ("C1" .. "C7")
  const cvMatch = displayBase.match(/\b(C[1-7])\b/i);
  if (system === 'bone' && cvMatch) {
    addEn(cvMatch[1]);
    if (/^vertebra c([3-7])$/i.test(displayBase)) {
      addEn(`cervical vertebra ${cvMatch[1]}`);
    }
  }
  // Strip trailing generic noun where natural ("frontal", "sphenoid", "temporalis", "masseter")
  if (system === 'bone' && /\s+bone$/i.test(noParen) && !/^(inferior nasal concha|hyoid)$/i.test(noParen.replace(/\s+bone$/i, ''))) {
    const shortBone = noParen.replace(/\s+bone$/i, '').trim();
    addEn(shortBone);
    if (side) addEn(`${side} ${shortBone}`);
  }
  if (system === 'muscle' && /\s+muscle$/i.test(noParen)) {
    const shortMuscle = noParen.replace(/\s+muscle$/i, '').trim();
    addEn(shortMuscle);
    if (side) addEn(`${side} ${shortMuscle}`);
  }
  if (system === 'teeth') {
    addEn(primaryEn.replace(/\bcentral incisor\b/i, 'medial incisor'));
    addEn(displayBase.replace(/\stooth$/i, ''));
    addEn(displayBase.replace(/\bmedial incisor\b/i, 'central incisor').replace(/\stooth$/i, ''));
  }

  if (matchedLegacy?.answers?.en) {
    matchedLegacy.answers.en.forEach((ans) => {
      // Only inherit side-compatible aliases from legacy entry
      const lowerAns = ans.toLowerCase();
      if (side === 'left' && /\bright\b/.test(lowerAns)) return;
      if (side === 'right' && /\bleft\b/.test(lowerAns)) return;
      addEn(ans);
    });
  }

  // Latin accepted answers
  let laList = inferLatinName(displayBase, side, system, subtype);
  if (matchedLegacy?.answers?.la?.length) {
    const filteredLa = matchedLegacy.answers.la.filter((la) => {
      const l = la.toLowerCase();
      if (side === 'left' && /\bdext(er|ra|rum)\b/.test(l)) return false;
      if (side === 'right' && /\bsinist(er|ra|rum)\b/.test(l)) return false;
      return true;
    });
    if (filteredLa.length) {
      laList = Array.from(new Set([...filteredLa, ...laList]));
    }
  }

  // Resolve bilateral pair key in Z-Anatomy scene
  let pairKey = null;
  if (EXPLICIT_Z_PAIRS[rawName] && allKeptKeySet.has(EXPLICIT_Z_PAIRS[rawName])) {
    pairKey = EXPLICIT_Z_PAIRS[rawName];
  } else {
    const dotPairMatch = rawName.match(/^(.*?\.+)([lr])$/);
    if (dotPairMatch) {
      const candidate = `${dotPairMatch[1]}${dotPairMatch[2] === 'l' ? 'r' : 'l'}`;
      if (allKeptKeySet.has(candidate)) pairKey = candidate;
    } else if (/^Left\s+/i.test(rawName)) {
      const candidate = rawName.replace(/^Left\s+/i, 'Right ');
      if (allKeptKeySet.has(candidate)) pairKey = candidate;
    } else if (/^Right\s+/i.test(rawName)) {
      const candidate = rawName.replace(/^Right\s+/i, 'Left ');
      if (allKeptKeySet.has(candidate)) pairKey = candidate;
    }
  }

  // Clean anatomical lineage from Z-Anatomy hierarchy for summaries & progressive hints
  const meaningfulAncestors = ancestors
    .map(cleanGroupLabel)
    .filter((a) => a && !/^(Skeletal system|Muscular system|Arterial system|Venous system|Nervous system & Sense organs|Visceral systems|Systemic arteries|Systemic veins|Peripheral nervous system)$/i.test(a));
  const sysLabel = SYSTEM_CONFIG[system]?.label || 'Structure';
  const immediateParent = meaningfulAncestors[0] || sysLabel;
  const broaderGroup = meaningfulAncestors[1] || meaningfulAncestors[0] || sysLabel;

  let summary = matchedLegacy?.summary || '';
  if (summary && side) {
    // Ensure inherited side wording matches this mesh's side
    if (side === 'left') summary = summary.replace(/\bRight\b/g, 'Left').replace(/\bright\b/g, 'left');
    if (side === 'right') summary = summary.replace(/\bLeft\b/g, 'Right').replace(/\bleft\b/g, 'right');
  }
  if (!summary) {
    const sideWord = side ? `${side === 'left' ? 'Left' : 'Right'} paired` : 'Midline / unpaired';
    const typeLabel = system === 'vessel'
      ? (subtype === 'vein' ? 'venous vessel / sinus' : 'arterial branch')
      : system === 'bone' && subtype === 'cartilage'
        ? 'hyaline / elastic cartilage'
        : `${sysLabel.toLowerCase().replace(/s$/, '')} structure`;
    const regionKey = classification.region || 'torso';
    const regionText = (REGION_LABELS[regionKey] || 'anatomical').toLowerCase();
    summary = `${sideWord} ${typeLabel} (${regionText}) grouped under ${immediateParent}${broaderGroup !== immediateParent ? ` (${broaderGroup})` : ''}.`;
  }

  let hints = matchedLegacy?.hints ? [...matchedLegacy.hints] : null;
  if (hints && side) {
    hints = hints.map((h) => (side === 'left'
      ? h.replace(/\bRight\b/g, 'Left').replace(/\bright\b/g, 'left')
      : h.replace(/\bLeft\b/g, 'Right').replace(/\bleft\b/g, 'right')));
  }
  if (!hints || hints.length < 3) {
    const regionPrefix = REGION_LABELS[classification.region || 'head_neck'] || 'Anatomical';
    const sysNoun = system === 'vessel'
      ? (subtype === 'vein' ? `${regionPrefix} vein / venous sinus` : `${regionPrefix} artery`)
      : system === 'bone' && subtype === 'cartilage'
        ? 'Cartilage structure (Bones & Cartilage layer)'
        : `${regionPrefix} ${SYSTEM_CONFIG[system].label.toLowerCase().replace(/s$/, '')}`;
    const firstLetter = noParen.charAt(0).toUpperCase();
    hints = [
      `${sysNoun} (${side ? `${side} side` : 'unpaired / midline'}) within ${broaderGroup}.`,
      `Anatomically belongs to or branches directly from: ${immediateParent}.`,
      `Its core anatomical name starts with "${firstLetter}" (${laList[0]}).`
    ];
  }

  // Strip old BodyParts3D millimeter pin coordinates while preserving landmark checklists
  const landmarks = stripLegacyCoordinatesFromLandmarks(matchedLegacy?.landmarks) || {
    processes: [],
    foramina: [],
    other: meaningfulAncestors.slice(0, 3).map((a, idx) => (idx === 0 ? `Parent group / trunk: ${a}` : `Hierarchy: ${a}`))
  };

  let muscleInfo = null;
  if (system === 'muscle' && matchedLegacy?.landmarks?.other?.length) {
    const parsed = {};
    const remainingOther = [];
    matchedLegacy.landmarks.other.forEach((line) => {
      if (typeof line !== 'string') return;
      const m = line.match(/^(Origin|Insertion|Innervation|Action)\s*:\s*(.+)$/i);
      if (m) {
        parsed[m[1].toLowerCase()] = m[2].trim();
      } else {
        remainingOther.push(line);
      }
    });
    if (Object.keys(parsed).length > 0) {
      muscleInfo = parsed;
      landmarks.other = remainingOther;
    }
  }

  const entryRegions = (Array.isArray(matchedLegacy?.regions) && matchedLegacy.regions.length > 0)
    ? matchedLegacy.regions
    : (Array.isArray(classification.regions) && classification.regions.length > 0)
      ? classification.regions
      : [classification.region || 'head_neck'];

  const entry = {
    system,
    systems: Array.isArray(classification.systems) && classification.systems.length > 0
      ? classification.systems
      : getSystemsForNode(rawName, system, ancestors),
    region: entryRegions[0],
    regions: entryRegions,
    ...(subtype ? { subtype } : {}),
    ...(pairKey ? { pair: pairKey } : {}),
    answers: {
      en: [primaryEn.toLowerCase(), ...Array.from(enSet).filter((e) => e !== primaryEn.toLowerCase())],
      la: laList
    },
    hints: hints.slice(0, 3),
    summary,
    landmarks
  };

  if (system === 'muscle') {
    entry.muscleMatched = Boolean(matchedLegacy);
    if (muscleInfo) {
      entry.muscleInfo = muscleInfo;
      entry.muscleInfoEn = matchedLegacy?.muscleInfoEn || muscleInfo;
    } else if (matchedLegacy?.muscleInfoEn) {
      entry.muscleInfo = matchedLegacy.muscleInfoEn;
      entry.muscleInfoEn = matchedLegacy.muscleInfoEn;
    }
    if (matchedLegacy?.actionLabel) entry.actionLabel = matchedLegacy.actionLabel;
    else if (muscleInfo?.action) {
      entry.actionLabel = muscleInfo.action.length > 52 ? muscleInfo.action.slice(0, 49).trimEnd() + '…' : muscleInfo.action;
    }
    if (matchedLegacy?.actionStyle) entry.actionStyle = matchedLegacy.actionStyle;
    else if (/orbicularis|constrictor/i.test(rawName)) entry.actionStyle = 'sphincter';
  }
  if (matchedLegacy?.nameRu) {
    entry.nameRu = side ? applyRussianSidePrefix(matchedLegacy.nameRu, side) : matchedLegacy.nameRu;
  } else {
    const inferredRu = inferRussianNameFromEn(displayBase, side);
    if (inferredRu) entry.nameRu = inferredRu;
  }
  if (matchedLegacy?.summaryRu) {
    entry.summaryRu = matchedLegacy.summaryRu;
  } else {
    const RU_REGION_LABELS = {
      head_neck: 'голова и шея',
      torso: 'туловище',
      upper_limb: 'верхняя конечность',
      lower_limb: 'нижняя конечность'
    };
    const sideWordRu = side ? (side === 'left' ? 'Левая парная структура' : 'Правая парная структура') : 'Срединная / непарная структура';
    const sysRu = (UI_STRINGS.ru[`sys_${system}`] || SYSTEM_CONFIG[system].label).toLowerCase();
    const regionRu = RU_REGION_LABELS[classification.region || 'head_neck'] || 'анатомическая область';
    const parentRu = translateZAnatomyGroupRu(immediateParent);
    const broaderRu = translateZAnatomyGroupRu(broaderGroup);
    const groupText = parentRu
      ? ` в группе: ${parentRu}${broaderRu && broaderRu !== parentRu ? ` (${broaderRu})` : ''}`
      : '';
    entry.summaryRu = `${sideWordRu} (${regionRu}, ${sysRu})${groupText}.`;
  }
  if (matchedLegacy?.muscleInfoRu) {
    entry.muscleInfoRu = matchedLegacy.muscleInfoRu;
  }
  if (matchedLegacy?.landmarksRu) {
    entry.landmarksRu = matchedLegacy.landmarksRu;
  } else if (!matchedLegacy?.landmarks && meaningfulAncestors.length) {
    entry.landmarksRu = {
      other: meaningfulAncestors.slice(0, 3).map((a, idx) => {
        const prefix = idx === 0 ? UI_STRINGS.ru.parentGroupPrefix : UI_STRINGS.ru.hierarchyPrefix;
        return `${prefix} ${translateZAnatomyGroupRu(a) || a}`;
      })
    };
  }
  if (matchedLegacy?.clinical) {
    entry.clinical = matchedLegacy.clinical;
  }
  if (matchedLegacy?.clinicalRu) {
    entry.clinicalRu = matchedLegacy.clinicalRu;
  }
  if (matchedLegacy?.actionLabelRu) {
    entry.actionLabelRu = matchedLegacy.actionLabelRu;
  }
  if (matchedLegacy?.nameAr) {
    entry.nameAr = side ? applyArabicSidePrefix(matchedLegacy.nameAr, side) : matchedLegacy.nameAr;
  } else {
    const inferredAr = inferArabicNameFromEn(displayBase, side, system, subtype);
    if (inferredAr) entry.nameAr = inferredAr;
  }
  const legacyEs = matchedLegacy?.nameEs || matchedLegacy?.answers?.es?.[0] || '';
  if (legacyEs) {
    entry.nameEs = side ? applySpanishSidePrefix(legacyEs, side) : legacyEs;
  } else {
    const inferredEs = inferSpanishNameFromEn(displayBase, side);
    if (inferredEs) entry.nameEs = inferredEs;
  }
  if (matchedLegacy?.summaryAr) {
    entry.summaryAr = matchedLegacy.summaryAr;
  } else {
    const AR_REGION_LABELS = {
      head_neck: 'الرأس والعنق',
      torso: 'الجذع',
      upper_limb: 'الطرف العلوي',
      lower_limb: 'الطرف السفلي'
    };
    const sideWordAr = side ? (side === 'left' ? 'بنية مزدوجة يسرى' : 'بنية مزدوجة يمنى') : 'بنية ناصفة / مفردة';
    const sysAr = UI_STRINGS.ar[`sys_${system}`] || SYSTEM_CONFIG[system].label;
    const regionAr = AR_REGION_LABELS[classification.region || 'head_neck'] || 'منطقة تشريحية';
    const parentAr = translateZAnatomyGroupAr(immediateParent);
    const broaderAr = translateZAnatomyGroupAr(broaderGroup);
    const groupTextAr = parentAr
      ? ` ضمن مجموعة: ${parentAr}${broaderAr && broaderAr !== parentAr ? ` (${broaderAr})` : ''}`
      : '';
    entry.summaryAr = `${sideWordAr} (${regionAr}، ${sysAr})${groupTextAr}.`;
  }
  if (matchedLegacy?.muscleInfoAr) {
    entry.muscleInfoAr = matchedLegacy.muscleInfoAr;
  }
  if (matchedLegacy?.landmarksAr) {
    entry.landmarksAr = matchedLegacy.landmarksAr;
  } else if (!matchedLegacy?.landmarks && meaningfulAncestors.length) {
    entry.landmarksAr = {
      other: meaningfulAncestors.slice(0, 3).map((a, idx) => {
        const prefix = idx === 0 ? UI_STRINGS.ar.parentGroupPrefix : UI_STRINGS.ar.hierarchyPrefix;
        return `${prefix} ${translateZAnatomyGroupAr(a) || a}`;
      })
    };
  }
  if (matchedLegacy?.articulationsAr) {
    entry.articulationsAr = matchedLegacy.articulationsAr;
  }
  if (matchedLegacy?.articulationsRu) {
    entry.articulationsRu = matchedLegacy.articulationsRu;
  }
  if (matchedLegacy?.clinicalAr) {
    entry.clinicalAr = matchedLegacy.clinicalAr;
  }
  if (matchedLegacy?.actionLabelAr) {
    entry.actionLabelAr = matchedLegacy.actionLabelAr;
  }
  if (matchedLegacy?.landmarkPins && typeof matchedLegacy.landmarkPins === 'object' && Object.keys(matchedLegacy.landmarkPins).length > 0) {
    entry.landmarkPins = matchedLegacy.landmarkPins;
  }

  return entry;
}

export function classifyZAnatomyNode(rawName, ancestors, materialNames, primitiveModes, deps = {}) {
  const { getSystemsForNode, activeRegions, activeSystemOverrides } = deps;
  // 1. Non-triangle helpers, 3D text labels, group headings, planes, lines, movement arrows, & unfinished '?x' placeholders
  const hasTriangles = primitiveModes.includes(4);
  if (!hasTriangles) return { keep: false, reason: 'helper' };
  if (/\.(g|t|st|j)$/i.test(rawName)) return { keep: false, reason: 'helper' };
  if (/^(Cross Section|BezierCircle|Medulla-path|Take a picture)/i.test(rawName)) {
    return { keep: false, reason: 'helper' };
  }
  if (/^\?/.test(rawName)) {
    return { keep: false, reason: 'ambiguous_placeholder' };
  }
  if (ancestors.some((a) => /^(General terms\.g|HOW TO \.\.\.|Movements\.g|Reference lines\.g|Reference planes\.g)$/i.test(a))) {
    return { keep: false, reason: 'helper' };
  }
  if (materialNames.length > 0 && materialNames.every((m) => /^(Text|Text-2|Lines|Directions|Movement|Planes|Black)$/i.test(m))) {
    return { keep: false, reason: 'helper' };
  }

  // 2. Muscle origin & insertion 2D paint-patch decals parented onto bone surfaces
  if (/\.(o\d*[lr]?|e\d*[lr]?)$/i.test(rawName)) return { keep: false, reason: 'decal' };
  if (materialNames.length > 0 && materialNames.every((m) => /^(Origin|End|Muscular origin)/i.test(m))) {
    return { keep: false, reason: 'decal' };
  }

  const hasAnc = (regex) => ancestors.some((a) => regex.test(a));

  // 3. Hollow paranasal sinus / ethmoid air-cell interior casts inside cranial bones
  if (hasAnc(/^Bones of cranium\.g$/i) && (
    materialNames.every((m) => m === 'NONE') ||
    /^(Sinus of |Anterior cells of |Middle cells of |Posterior cells of )/i.test(rawName)
  )) {
    return { keep: false, reason: 'sinus_cast' };
  }

  // 4. Classify strictly head & neck anatomical structures into the 7 layers
  const headNeckMatch = (() => {
    // Teeth
  if (hasAnc(/^Teeth\.g$/i)) {
    return { keep: true, system: 'teeth' };
  }

  // Bones (Skull, Mandible, Hyoid, C1-C7, Auditory Ossicles, Laryngeal & Nasal Cartilages + Epiglottis)
  const isSkullBone = hasAnc(/^Bones of cranium\.g$/i) || /^Mandible$/i.test(rawName);
  if (
    hasAnc(/^(Bones of cranium\.g|Extracranial bones of head\.g|Cervical vertebrae\.g|Laryngeal cartilages\.g|Auditory ossicles\.g|Nasal cartilages\.g)$/i) ||
    (/^Epiglottis$/i.test(rawName) && hasAnc(/^Larynx\.g$/i)) ||
    /\b(nasal septal cartilage|alar cartilage|laryngeal cartilage|thyroid cartilage|cricoid cartilage|arytenoid cartilage|corniculate cartilage|cuneiform cartilage|epiglottis|hyoid)\b/i.test(rawName)
  ) {
    const isPureCartilage = materialNames.length > 0 && materialNames.every((m) => /^Cartilage$/i.test(m));
    return {
      keep: true,
      system: 'bone',
      subtype: isPureCartilage ? 'cartilage' : 'bone',
      isSkullAnchor: isSkullBone,
      region: 'head_neck',
      regions: ['head_neck']
    };
  }

  // Cranial dural folds & meninges (falx cerebri, tentorium cerebelli, diaphragma sellae, cranial dura)
  if (
    hasAnc(/^Cranial dura\.g$/i) ||
    (/\b(falx|tentorium|diaphragma sellae|cranial dura)\b/i.test(rawName) && !/\bspinal\b/i.test(rawName))
  ) {
    return { keep: true, system: 'bone', subtype: 'cartilage', region: 'head_neck', regions: ['head_neck'] };
  }

  // Endocrine glands (head & neck: thyroid, parathyroid, pituitary, pineal)
  if (
    hasAnc(/^(Parathyroid glands\.g|Hypophysis\.g)$/i) ||
    (/^(Thyroid gland|Pineal gland|Adenohypophysis|Neurohypophysis)$/i.test(rawName) && hasAnc(/^Endocrine glands\.g$/i))
  ) {
    return { keep: true, system: 'endocrine', region: 'head_neck', regions: ['head_neck'] };
  }

  // Glands (Salivary glands + Lacrimal glands)
  if (
    hasAnc(/^Salivary glands\.g$/i) ||
    (/^Lacrimal gland\./i.test(rawName) && hasAnc(/^Lacrimal apparatus\.g$/i))
  ) {
    return { keep: true, system: 'gland', region: 'head_neck', regions: ['head_neck'] };
  }

  // Muscles (Head, Neck, and deep Suboccipital muscles; skip fibrous eyelid tarsal plates)
  if (hasAnc(/^(Muscles of head\.g|Muscles of neck\.g|Suboccipital muscles\.g)$/i)) {
    if (/^(Superior|Inferior) tarsus\./i.test(rawName)) {
      return { keep: false, reason: 'stray' };
    }
    // Lower back / scapular-hanging posterior muscles belong to Torso, not Head & Neck
    if (/\b(trapezius|levator scapulae|rhomboid|iliocostalis|longissimus|splenius (colli|cervicis)|semispinalis)\b/i.test(rawName)) {
      return { keep: true, system: 'muscle', region: 'torso', regions: ['torso'] };
    }
    return { keep: true, system: 'muscle' };
  }

  // Vagus nerve (X) and Spinal accessory nerve (XI) are long descending trunks -> Torso (reachable via Global Search)
  if (
    !hasAnc(/^Brain\.g$/i) &&
    /(vagus nerve \(x\)|vagal|cn\s*x\b|tenth cranial|recurrent laryngeal|superior laryngeal|esophageal plexus|gastric plexus)/i.test(rawName)
  ) {
    return { keep: true, system: 'nerve', region: 'torso', regions: ['torso'] };
  }
  if (
    !hasAnc(/^Brain\.g$/i) &&
    /\b(accessory nerve|nervus accessorius|cn\s*xi\b|eleventh cranial)\b/i.test(rawName)
  ) {
    return { keep: true, system: 'nerve', region: 'torso', regions: ['torso'] };
  }

  // Cranial Nerves (CN I-X & XII; CN XI Accessory nerve is assigned to Torso above)
  if (hasAnc(/^Cranial nerves\.g$/i)) {
    return { keep: true, system: 'nerve' };
  }
  if (/^Pons\.[lr]$/i.test(rawName) && hasAnc(/^Brainstem\.g$/i)) {
    return { keep: true, system: 'nerve', subtype: 'brainstem' };
  }

  // Head & Neck Arteries (Common/Internal/External Carotid trees, Circle of Willis, Vertebral & Thyrocervical trunks)
  if (
    hasAnc(/^Arterial system\.g$/i) && (
      hasAnc(/^(Right common carotid artery|Left common carotid artery|Cerebral arterial circle\.g|Vertebral artery\.[lr]|Thyrocervical trunk\.[lr])$/i) ||
      /^(Right common carotid artery|Left common carotid artery|Vertebral artery\.[lr]|Thyrocervical trunk\.[lr])$/i.test(rawName)
    )
  ) {
    if (/^Suprascapular artery\./i.test(rawName)) {
      return { keep: false, reason: 'stray' };
    }
    if (/transverse cervical artery/i.test(rawName) || hasAnc(/^Transverse cervical artery\.[lr]$/i)) {
      return { keep: true, system: 'vessel', subtype: 'artery', region: 'torso', regions: ['torso'] };
    }
    return { keep: true, system: 'vessel', subtype: 'artery' };
  }

  // Head & Neck Veins (Internal & External Jugular trees, Cranial Veins / Dural Sinuses, Vertebral veins)
  if (
    hasAnc(/^Venous system\.g$/i) && (
      hasAnc(/^(Internal jugular vein\.[lr]|External jugular vein\.[lr]|Cranial veins\.g|Vertebral vein\.[lr])$/i) ||
      /^(Internal jugular vein\.[lr]|External jugular vein\.[lr]|Vertebral vein\.[lr])$/i.test(rawName)
    )
  ) {
    if (/^Suprascapular vein\./i.test(rawName)) {
      return { keep: false, reason: 'stray' };
    }
    return { keep: true, system: 'vessel', subtype: 'vein' };
  }

    // Lower back / scapular-hanging posterior muscles -> strictly Torso (not Head & Neck)
    if (
      /^(Longissimus capitis muscle|Longissimus colli muscle|Splenius colli muscle|Iliocostalis colli muscle|Semispinalis colli muscle|Semispinalis capitis muscle|Levator scapulae)(?:\.[lr])?$/i.test(rawName) ||
      /^(Descending|Transverse|Ascending) part of trapezius muscle\.[lr]$/i.test(rawName) ||
      /\b(trapezius|levator scapulae|rhomboid|iliocostalis (colli|cervicis)|longissimus|splenius cervicis|semispinalis)\b/i.test(rawName)
    ) {
      return { keep: true, system: 'muscle', region: 'torso', regions: ['torso'] };
    }
    // Keep intrinsic posterior neck muscles in Head & Neck
    if (
      /^(Splenius capitis muscle|Spinalis capitis muscle|Spinalis colli muscle|Interspinales colli muscles|Multifidus colli muscle)(?:\.[lr])?$/i.test(rawName)
    ) {
      return { keep: true, system: 'muscle', region: 'head_neck', regions: ['head_neck'] };
    }

    // Head & cervical lymph nodes & deep cervical artery (keep strictly in head_neck)
    if (
      hasAnc(/^(Lymph nodes of neck|Lymph nodes of head)\.g$/i) ||
      /^(Mandibular node|Mastoid nodes|Superficial parotid nodes|Submandibular nodes|Submental nodes)\.[lr]$/i.test(rawName) ||
      /^(Mandibular node|Mastoid nodes|Superficial parotid nodes|Submandibular nodes|Submental nodes)$/i.test(rawName)
    ) {
      return { keep: true, system: 'lymphatic', region: 'head_neck', regions: ['head_neck'] };
    }
    if (/^Deep cervical artery\.[lr]$/i.test(rawName)) {
      return { keep: true, system: 'vessel', subtype: 'artery', region: 'head_neck', regions: ['head_neck'] };
    }

    if (hasAnc(/^Sense organs\.g$/i)) {
      if (/^Lacrimal gland\./i.test(rawName)) return { keep: false, reason: 'stray' };
      let subtype = 'sense';
      if (hasAnc(/^Ear\.g$/i)) subtype = 'ear';
      else if (/^(Cornea|Lens|Anterior chamber|Vitreous body)/i.test(rawName)) subtype = 'eye-cornea';
      else if (/^(Iris|Retina)/i.test(rawName)) subtype = 'eye-iris';
      else if (/^(Sclera|Anterior segment|Posterior segment)/i.test(rawName)) subtype = 'eye-sclera';
      else if (materialNames.some((m) => /Mucosa/i.test(m))) subtype = 'mucosa';
      return { keep: true, system: 'sense', subtype, region: 'head_neck', regions: ['head_neck'] };
    }
    if (hasAnc(/^Brain\.g$/i)) {
      if (/^Pons\.[lr]$/i.test(rawName)) return { keep: false, reason: 'stray' };
      return { keep: true, system: 'sense', subtype: 'brain', region: 'head_neck', regions: ['head_neck'] };
    }
    // Pharyngeal lymphoid ring (palatine tonsils)
    if (hasAnc(/^Pharyngeal lymphoid ring\.g$/i) || /\bpalatine tonsil\b/i.test(rawName)) {
      return { keep: true, system: 'lymphatic', region: 'head_neck', regions: ['head_neck'] };
    }
    // Nasal, pharyngeal, oral, palate & remaining laryngeal mucosa structures (strictly head_neck)
    if (
      hasAnc(/^(Pharynx\.g|Nose\.g|Larynx\.g|Mouth\.g|Palate\.g)$/i) ||
      /\b(nasopharynx|oropharynx|laryngopharynx|mucosa of nasal|soft palate|hard palate|uvula|gingiva|tongue)\b/i.test(rawName)
    ) {
      const isPureCartilage = materialNames.length > 0 && materialNames.every((m) => /^Cartilage$/i.test(m));
      return isPureCartilage
        ? { keep: true, system: 'bone', subtype: 'cartilage', region: 'head_neck', regions: ['head_neck'] }
        : { keep: true, system: 'sense', subtype: 'mucosa', region: 'head_neck', regions: ['head_neck'] };
    }
    return null;
  })();

  if (headNeckMatch) {
    const systems = getSystemsForNode(rawName, headNeckMatch.system, ancestors);
    const matchRegions = headNeckMatch.regions || [headNeckMatch.region || 'head_neck'];
    if (!matchRegions.some((r) => activeRegions.has(r)) && !systems.some((s) => activeSystemOverrides.has(s))) {
      return { keep: false, reason: 'stray' };
    }
    return { ...headNeckMatch, systems };
  }

  if (!activeRegions.has('torso') && !activeRegions.has('upper_limb') && !activeRegions.has('lower_limb') && activeSystemOverrides.size === 0) {
    return { keep: false, reason: 'stray' };
  }

  // Skip non-structural coverings, joint capsules, bursae, fasciae, tendon sheaths, peritoneal apron, overlapping liver segments, and region markers
  if (hasAnc(/^(Joints\.g|Joints of .*\.g|.*joints.*\.g|Bursae\.g|Bursae of .*\.g|Fasciae\.g|Fasciae of .*\.g|Skin\.g|Integumentary system\.g|Cervical fasciae\.g|Regions of .*\.g|Peritoneal structures\.g|Abdominopelvic cavity\.g|Thoracic cavity\.g)$/i) ||
      hasAnc(/^Liver$/i) ||
      /^(Bursae of |Tendon sheaths|.*tendon sheaths\.g|Articular capsule|Articular cavity|Articular recess)/i.test(rawName) ||
      hasAnc(/tendon sheaths\.g$/i)) {
    return { keep: false, reason: 'stray' };
  }

  // Detect body region for non-head-neck structures (check explicit lower-limb markers first so "extensor digitorum longus" is never misclassified as upper limb)
  const isExplicitLowerLimb =
    hasAnc(/^(Bones of lower limb\.g|Bones of pelvic girdle\.g|Bones of free part of lower limb\.g|Bones of foot\.g|Tarsal bones\.g|Metatarsal bones\.g|Phalanges of foot\.g|Muscles of lower limb\.g|Muscular system of lower limb\.g|Muscles of foot\.g|Lower limb\.g|(Deep|Superficial) gluteal muscles\.g|Anterior compartment of (thigh|leg)\.g|Posterior compartment of (thigh|leg)\.g|Medial compartment of thigh\.g|Lateral compartment of leg\.g|(Deep|Superficial) part of posterior compartment of leg\.g|Anterior region of thigh\.g|Deep inguinal nodes\.g|Superficial inguinal nodes\.g|Inguinal nodes\.g|Popliteal nodes\.g|Gluteal nodes\.g|Lymph nodes of lower limb\.g|Lumbar plexus\.g|Sacral plexus\.g|Branches of .* lumbar plexus\.g)$/i) ||
    hasAnc(/^(Femoral (artery|vein)\.[lr]|Popliteal (artery|vein)\.[lr]|.*tibial (artery|vein)\.[lr]|.*fibular (artery|vein)\.[lr]|.*saphenous vein\.[lr])$/i) ||
    /\b(femur|patella|tibia|fibula|tarsal|calcaneus|talus|navicular|cuboid|cuneiform|metatarsal|phalan.*foot|gluteus|gluteal|piriformis|gemellus|obturator|quadratus femoris|tensor fasciae latae|sartorius|quadriceps|rectus femoris|vastus|gracilis|pectineus|adductor (longus|brevis|magnus|hallucis)|biceps femoris|semitendinosus|semimembranosus|tibialis|gastrocnemius|soleus|plantaris|popliteus|fibularis|peroneus|peroneal|flexor hallucis|extensor hallucis|flexor digitorum (longus|brevis)|extensor digitorum (longus|brevis)|sciatic nerve|tibial nerve|fibular nerve|peroneal nerve|femoral|popliteal|saphenous|dorsalis pedis|sural|plantar|genicular|malleolar|profunda femoris|circumflex femoral|dorsal venous network of foot)\b/i.test(rawName);

  // Thoracic-wall vessels & nerves branching from axillary/subclavian/brachial plexus ancestors belong to torso visually and functionally
  const isChestWallVessel = /\b(lateral thoracic (?:artery|vein)|superior thoracic (?:artery|vein)|thoracoepigastric vein|internal thoracic (?:artery|vein)|thoracodorsal vein|lateral pectoral nerve|pectoral branch(?:es)? of (?:the )?thoracoacromial)\b/i.test(rawName);

  const isUpperLimb = !isExplicitLowerLimb && !isChestWallVessel && (
    hasAnc(/^(Bones of upper limb\.g|Bones of pectoral girdle\.g|Bones of free part of upper limb\.g|Bones of hand\.g|Carpal bones\.g|Metacarpal bones\.g|Phalanges of hand\.g|Muscles of upper limb\.g|Muscular system of upper limb\.g|Muscles of hand\.g|Upper limb\.g|Brachial plexus\.g|Branches of .* brachial plexus\.g|.*part of brachial plexus\.g|Supraclavicular branches of brachial plexus\.g|Anterior compartment of (arm|forearm)\.g|Posterior compartment of (arm|forearm)\.g|(Deep|Superficial) part of .* forearm\.g|Deltoid muscle\.g|Biceps brachii muscle\.g|Triceps brachii muscle\.g|Rotator cuff muscles\.g|Brachial region\.g|Antebrachial region\.g|Cubital region\.g|Carpal region\.g|Axillary nodes\.g|Lymph nodes of upper limb\.g|Cubital nodes\.[lr])$/i) ||
    hasAnc(/^(Subclavian (artery|vein)\.[lr]|Axillary (artery|vein)\.[lr]|Brachial (artery|vein)\.[lr]|Radial (artery|vein)\.[lr]|Ulnar (artery|vein)\.[lr])$/i) ||
    /\b(clavicle|scapula|humerus|radius|ulna|carpal|scaphoid|lunate|triquetrum|pisiform|trapezium|trapezoid|capitate|hamate|metacarpal|phalan.*hand|deltoid|biceps brachii|triceps brachii|brachialis|coracobrachialis|anconeus|pronator|supinator|brachioradialis|flexor carpi|extensor carpi|flexor digitorum (superficialis|profundus)|extensor digitorum(?!\s+(?:longus|brevis))|extensor indicis|extensor digiti minimi|flexor pollicis|extensor pollicis|abductor pollicis|adductor pollicis|opponens|palmaris|palmar|lumbrical.*hand|interosse.*hand|thenar|hypothenar|axillary|brachial|radial|ulnar|cephalic vein|basilic vein|median cubital|median nerve|musculocutaneous nerve|suprascapular|profunda brachii|circumflex humeral|dorsal venous network of hand)\b/i.test(rawName)
  );

  const isLowerLimb = isExplicitLowerLimb;

  const nodeRegion = isUpperLimb ? 'upper_limb' : isLowerLimb ? 'lower_limb' : 'torso';

  // Determine anatomical system for Torso / Upper Limb / Lower Limb
  let resolved = null;
  if (hasAnc(/^(Heart\.g|Valvular complex of heart\.g|Pericardium\.g)$/i) || /\b(atrium|ventricle|papillary muscle|atrioventricular valve|aortic valve|pulmonary valve|coronary leaflet|semilunar leaflet|pericardium)\b/i.test(rawName)) {
    resolved = { keep: true, system: 'cardiovascular', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Digestive system\.g)$/i) || /\b(liver|segment of liver|pancreas|stomach|esophag|duodenum|jejunum|ileum|colon|appendix|gallbladder|bile duct|omentum|mesocolon|taenia)\b/i.test(rawName)) {
    resolved = { keep: true, system: 'digestive', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Respiratory system\.g|Lungs\.g|Bronchi\.g)$/i) || /\b(lung|bronchus|trachea|pleura)\b/i.test(rawName)) {
    resolved = { keep: true, system: 'respiratory', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Urinary system\.g)$/i) || /\b(kidney|renal pelvis|ureter|urethra|urinary bladder)\b/i.test(rawName)) {
    resolved = { keep: true, system: 'urinary', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Genital system\.g|Genital systems\.g)$/i) || /\b(testis|epididymis|ductus deferens|ejaculatory|prostate|penis|seminal|ovary|uterus|vagina)\b/i.test(rawName)) {
    resolved = { keep: true, system: 'reproductive', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Endocrine glands\.g)$/i) || /\b(suprarenal|adrenal|thyroid|parathyroid|hypophysis|pituitary|pineal)\b/i.test(rawName)) {
    resolved = { keep: true, system: 'endocrine', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Lymphoid system\.g|Lymphoid organs\.g|Primary lymphoid organs\.g|Secondary lymphoid organs\.g|Lymph nodes\.g|.*nodes\.g)$/i) || /\b(node|spleen|thymus|tonsil)\b/i.test(rawName)) {
    resolved = { keep: true, system: 'lymphatic', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Skeletal system\.g|Axial skeleton\.g|Appendicular skeleton\.g|Bones of .*|Costal cartilages\.g|Bones of vertebral column\.g|Bones of thorax\.g|Bony pelvis\.g)$/i) ||
      materialNames.some((m) => /\b(Bone|Cartilage)\b/i.test(m))) {
    const isCartilage = hasAnc(/Costal cartilages\.g/i) || (materialNames.length > 0 && materialNames.every((m) => /Cartilage/i.test(m)));
    resolved = { keep: true, system: 'bone', subtype: isCartilage ? 'cartilage' : 'bone', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Muscular system\.g|.*part of muscular system\.g|.*muscles\.g|.*compartment of .*|Epaxial muscles\.g|Hypaxial muscles\.g)$/i) ||
      materialNames.some((m) => /\bMuscle\b/i.test(m))) {
    resolved = { keep: true, system: 'muscle', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Nervous system\.g|Peripheral nervous system\.g|Spinal nerves\.g|Cervical nerves\.g|Thoracic nerves\.g|Lumbar nerves\.g|Sacral nerves\.g|Brachial plexus\.g|Lumbar plexus\.g|Sacral plexus\.g|Autonomic .*)$/i) ||
      materialNames.some((m) => /\bNerve\b/i.test(m))) {
    resolved = { keep: true, system: 'nerve', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Arterial system\.g|Aorta\.g|Arteries of .*)$/i) || /\b(artery|aorta|arterial)\b/i.test(rawName)) {
    resolved = { keep: true, system: 'vessel', subtype: 'artery', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Venous system\.g|Cardiac veins\.g|Branches of hepatic portal vein\.g)$/i) || /\b(vein|vena cava|venous)\b/i.test(rawName)) {
    resolved = { keep: true, system: 'vessel', subtype: 'vein', region: nodeRegion, regions: [nodeRegion] };
  } else if (hasAnc(/^(Visceral systems\.g)$/i)) {
    resolved = { keep: true, system: 'digestive', region: nodeRegion, regions: [nodeRegion] };
  }

  if (!resolved) {
    return { keep: false, reason: 'stray' };
  }
  const systems = getSystemsForNode(rawName, resolved.system, ancestors);
  if (!activeRegions.has(nodeRegion) && !systems.some((s) => activeSystemOverrides.has(s))) {
    return { keep: false, reason: 'stray' };
  }
  return { ...resolved, systems };
}

export function bakePrimitiveGeometryToScene(primMesh, THREE) {
  const src = primMesh.geometry;
  if (!src || !src.attributes?.position) return null;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', src.attributes.position.clone());
  if (src.attributes.normal) {
    geo.setAttribute('normal', src.attributes.normal.clone());
  }
  if (src.index) {
    geo.setIndex(src.index.clone());
  }

  const worldMat = primMesh.matrixWorld;
  const isMirroredDeterminant = worldMat.determinant() < 0;
  geo.applyMatrix4(worldMat);

  // Many bilateral Z-Anatomy vessels/structures use negative mirror scale (-1,-1,-1);
  // flip triangle winding after baking matrixWorld so front-facing normals & shadows never invert
  if (isMirroredDeterminant) {
    flipTriangleWinding(geo);
  }

  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  } else {
    geo.normalizeNormals();
  }
  return geo;
}

export function flipTriangleWinding(geo) {
  {
    if (geo.index) {
      const idxArr = geo.index.array;
      for (let i = 0; i + 2 < idxArr.length; i += 3) {
        const tmp = idxArr[i + 1];
        idxArr[i + 1] = idxArr[i + 2];
        idxArr[i + 2] = tmp;
      }
      geo.index.needsUpdate = true;
    } else {
      const posArr = geo.attributes.position.array;
      const normArr = geo.attributes.normal?.array;
      for (let i = 0; i + 8 < posArr.length; i += 9) {
        for (let c = 0; c < 3; c++) {
          const tp = posArr[i + 3 + c];
          posArr[i + 3 + c] = posArr[i + 6 + c];
          posArr[i + 6 + c] = tp;
          if (normArr) {
            const tn = normArr[i + 3 + c];
            normArr[i + 3 + c] = normArr[i + 6 + c];
            normArr[i + 6 + c] = tn;
          }
        }
      }
    }
  }
}

// Reflect a baked geometry across the sagittal plane x = midX (scale.x = -1), fixing normals & winding
export function mirrorGeometryAcrossMidline(srcGeo, midX, THREE) {
  const geo = srcGeo.clone();
  const m = new THREE.Matrix4()
    .makeTranslation(midX, 0, 0)
    .multiply(new THREE.Matrix4().makeScale(-1, 1, 1))
    .multiply(new THREE.Matrix4().makeTranslation(-midX, 0, 0));
  geo.applyMatrix4(m); // normals are transformed by the normal matrix (x-component negated)
  flipTriangleWinding(geo);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

export function getOppositeSideName(rawName) {
  const dot = rawName.match(/^(.*?\.+)([lr])$/);
  if (dot) return `${dot[1]}${dot[2] === 'l' ? 'r' : 'l'}`;
  if (/^Left\s+/i.test(rawName)) return rawName.replace(/^Left\s+/i, 'Right ');
  if (/^Right\s+/i.test(rawName)) return rawName.replace(/^Right\s+/i, 'Left ');
  return null;
}

export function snapTargetToMeshVertex(mesh, targetVec, THREE) {
  const pos = mesh.geometry?.attributes?.position;
  if (!pos || pos.count === 0) return targetVec.clone();
  let bestIdx = 0;
  let bestD2 = Infinity;
  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i) - targetVec.x;
    const dy = pos.getY(i) - targetVec.y;
    const dz = pos.getZ(i) - targetVec.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      bestIdx = i;
    }
  }
  return new THREE.Vector3(pos.getX(bestIdx), pos.getY(bestIdx), pos.getZ(bestIdx));
}

export function generateZAnatomyPinsForMesh(key, mesh, entry, midX, deps = {}) {
  const {
    THREE,
    getSystemIdForEntry,
    roundPinCoord,
    normalizePinRecord,
    inferDefaultPinCategory,
    isPinWithinMeshBounds,
    formatCapitalized,
    getBoneLandmarksFlat,
    savedPins
  } = deps;
  const _snapVertex = (m, pt) => snapTargetToMeshVertex(m, pt, THREE);
  if (!mesh || !entry) return 0;
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const bb = mesh.geometry.boundingBox;
  if (!bb || bb.isEmpty()) return 0;

  const sysId = getSystemIdForEntry(entry);
  const cx = (bb.min.x + bb.max.x) / 2;
  const cy = (bb.min.y + bb.max.y) / 2;
  const cz = (bb.min.z + bb.max.z) / 2;
  const isLeft = cx >= midX;
  const lateralX = isLeft ? bb.max.x : bb.min.x;
  const medialX = isLeft ? bb.min.x : bb.max.x;
  const lerp = (a, b, t) => a + (b - a) * t;
  const fracPt = (fxLateral, fy, fz) => new THREE.Vector3(
    lerp(medialX, lateralX, fxLateral),
    lerp(bb.min.y, bb.max.y, fy),
    lerp(bb.min.z, bb.max.z, fz)
  );
  const snapArr = (pt) => {
    const s = _snapVertex(mesh, pt);
    return [roundPinCoord(s.x), roundPinCoord(s.y), roundPinCoord(s.z)];
  };

  const pins = {};
  if (entry.landmarkPins && typeof entry.landmarkPins === 'object') {
    Object.entries(entry.landmarkPins).forEach(([pName, raw]) => {
      const rec = normalizePinRecord(raw, inferDefaultPinCategory(entry, pName, 'other'));
      if (rec && isPinWithinMeshBounds(mesh, rec.pos)) {
        pins[pName] = rec;
      }
    });
  }

  if (sysId === 'muscle') {
    const lower = key.toLowerCase();
    let orgTarget = fracPt(0.5, 0.92, 0.45);
    let insTarget = fracPt(0.5, 0.08, 0.55);

    if (/temporalis/.test(lower)) {
      orgTarget = fracPt(0.75, 0.85, 0.35);
      insTarget = fracPt(0.35, 0.08, 0.85);
    } else if (/masseter/.test(lower)) {
      orgTarget = fracPt(0.75, 0.90, 0.65);
      insTarget = fracPt(0.80, 0.12, 0.35);
    } else if (/lateral pterygoid/.test(lower)) {
      orgTarget = fracPt(0.15, 0.55, 0.85);
      insTarget = fracPt(0.85, 0.55, 0.15);
    } else if (/medial pterygoid/.test(lower)) {
      orgTarget = fracPt(0.20, 0.85, 0.75);
      insTarget = fracPt(0.85, 0.15, 0.25);
    } else if (/sternocleidomastoid/.test(lower)) {
      orgTarget = fracPt(0.15, 0.08, 0.88);
      insTarget = fracPt(0.88, 0.92, 0.20);
    } else if (/digastric/.test(lower) && /posterior/.test(lower)) {
      orgTarget = fracPt(0.85, 0.88, 0.15);
      insTarget = fracPt(0.25, 0.12, 0.82);
    } else if (/digastric/.test(lower) && /anterior/.test(lower)) {
      orgTarget = fracPt(0.30, 0.78, 0.88);
      insTarget = fracPt(0.70, 0.18, 0.15);
    } else if (/zygomaticus|levator|risorius/.test(lower)) {
      orgTarget = fracPt(0.82, 0.88, 0.35);
      insTarget = fracPt(0.25, 0.15, 0.85);
    } else if (/depressor|mentalis/.test(lower)) {
      orgTarget = fracPt(0.45, 0.12, 0.75);
      insTarget = fracPt(0.55, 0.88, 0.65);
    } else if (/occipitalis/.test(lower)) {
      orgTarget = fracPt(0.5, 0.15, 0.10);
      insTarget = fracPt(0.5, 0.90, 0.75);
    } else if (/frontalis/.test(lower)) {
      orgTarget = fracPt(0.5, 0.90, 0.30);
      insTarget = fracPt(0.5, 0.12, 0.92);
    } else if (/orbicularis|constrictor/.test(lower)) {
      orgTarget = fracPt(0.20, 0.65, 0.85);
      insTarget = fracPt(0.85, 0.50, 0.75);
    }

    if (entry.muscleInfo?.origin?.trim()) {
      const orgLabel = `Origin: ${entry.muscleInfo.origin.split(';')[0].trim()}`;
      const orgRu = entry.muscleInfoRu?.origin?.trim()
        ? `Начало: ${entry.muscleInfoRu.origin.split(';')[0].trim()}`
        : null;
      pins[orgLabel] = { pos: snapArr(orgTarget), type: 'origin', ...(orgRu ? { nameRu: orgRu } : {}) };
    }
    if (entry.muscleInfo?.insertion?.trim()) {
      const insLabel = `Insertion: ${entry.muscleInfo.insertion.split(';')[0].trim()}`;
      const insRu = entry.muscleInfoRu?.insertion?.trim()
        ? `Прикрепление: ${entry.muscleInfoRu.insertion.split(';')[0].trim()}`
        : null;
      pins[insLabel] = { pos: snapArr(insTarget), type: 'insertion', ...(insRu ? { nameRu: insRu } : {}) };
    }
  } else if (sysId === 'teeth') {
    const isUpper = /upper/i.test(key);
    const crownPt = new THREE.Vector3(cx, isUpper ? bb.min.y : bb.max.y, bb.max.z);
    const rootPt = new THREE.Vector3(cx, isUpper ? bb.max.y : bb.min.y, cz);
    pins['Crown / Occlusal Surface'] = { pos: snapArr(crownPt), type: 'other' };
    pins['Root Apex'] = { pos: snapArr(rootPt), type: 'other' };
  } else if (sysId === 'nerve') {
    pins['Proximal Root / Trunk'] = { pos: snapArr(fracPt(0.35, 0.70, 0.15)), type: 'other' };
    pins['Distal Course / Branch'] = { pos: snapArr(fracPt(0.65, 0.35, 0.88)), type: 'other' };
  } else if (sysId === 'vessel') {
    // Y-up coordinate system: superior end (y=0.88 / max.y) is Proximal Origin, inferior end (y=0.12 / min.y) is Distal Course
    const pProx = _snapVertex(mesh, fracPt(0.50, 0.88, 0.55));
    const pDist = _snapVertex(mesh, fracPt(0.50, 0.12, 0.65));
    if (pProx.distanceTo(pDist) * 1000 < 0.8) {
      const altProx = _snapVertex(mesh, new THREE.Vector3(bb.max.x, bb.max.y, bb.max.z));
      const altDist = _snapVertex(mesh, new THREE.Vector3(bb.min.x, bb.min.y, bb.min.z));
      if (altProx.distanceTo(altDist) * 1000 >= 0.8) {
        pins['Proximal Origin'] = { pos: [roundPinCoord(altProx.x), roundPinCoord(altProx.y), roundPinCoord(altProx.z)], type: 'other' };
        pins['Distal Course'] = { pos: [roundPinCoord(altDist.x), roundPinCoord(altDist.y), roundPinCoord(altDist.z)], type: 'other' };
      } else {
        pins['Vessel Trunk'] = { pos: [roundPinCoord(pProx.x), roundPinCoord(pProx.y), roundPinCoord(pProx.z)], type: 'other' };
      }
    } else {
      pins['Proximal Origin'] = { pos: [roundPinCoord(pProx.x), roundPinCoord(pProx.y), roundPinCoord(pProx.z)], type: 'other' };
      pins['Distal Course'] = { pos: [roundPinCoord(pDist.x), roundPinCoord(pDist.y), roundPinCoord(pDist.z)], type: 'other' };
    }
  } else if (sysId === 'gland') {
    const glandName = formatCapitalized(entry.answers?.en?.[0] || key);
    pins[`${glandName} (superficial)`] = { pos: snapArr(fracPt(0.85, 0.55, 0.75)), type: 'other' };
  } else if (sysId === 'sense') {
    const senseName = formatCapitalized(entry.answers?.en?.[0] || key);
    pins[`${senseName} (surface)`] = { pos: snapArr(fracPt(0.55, 0.52, 0.80)), type: 'other' };
  } else {
    // Bones & cartilages: map every curated landmark to bounding-box regions snapped to real vertices
    const flat = getBoneLandmarksFlat(key);
    const isMidlineBone = !entry.pair;
    const boneWidth = bb.max.x - bb.min.x;

    // For midline bones, sideSign = -1 is anatomical right (-X) and +1 is anatomical left (+X)
    const midlineFracPt = (sideSign, offsetFromMidFrac, fy, fz) => new THREE.Vector3(
      midX + sideSign * (boneWidth * 0.5 * offsetFromMidFrac),
      lerp(bb.min.y, bb.max.y, fy),
      lerp(bb.min.z, bb.max.z, fz)
    );

    const guessBoneLandmarkTarget = (name, cat, sideSign = -1) => {
      const n = name.toLowerCase();
      const ptSide = (offsetFromMidFrac, fy, fz) => isMidlineBone
        ? midlineFracPt(sideSign, offsetFromMidFrac, fy, fz)
        : fracPt(offsetFromMidFrac, fy, fz);

      // Explicit (left)/(right) overrides for midline bones like Sphenoid
      const explicitSign = /\(left\)/i.test(n) ? 1 : /\(right\)/i.test(n) ? -1 : sideSign;
      const ptExp = (offsetFromMidFrac, fy, fz) => isMidlineBone
        ? midlineFracPt(explicitSign, offsetFromMidFrac, fy, fz)
        : fracPt(offsetFromMidFrac, fy, fz);

      // Occipital bone landmarks
      if (/occipital condyle/.test(n)) return ptSide(0.28, 0.04, 0.62);
      if (/jugular process/.test(n)) return ptSide(0.44, 0.14, 0.66);
      if (/foramen magnum/.test(n)) return new THREE.Vector3(midX, bb.min.y, lerp(bb.min.z, bb.max.z, 0.55));
      if (/hypoglossal canal/.test(n)) return ptSide(0.24, 0.12, 0.66);
      if (/condylar canal/.test(n)) return ptSide(0.32, 0.10, 0.46);
      if (/jugular notch/.test(n)) return ptSide(0.42, 0.16, 0.72);
      if (/external occipital protuberance/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.46), bb.min.z);
      if (/internal occipital protuberance/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.48), lerp(bb.min.z, bb.max.z, 0.12));
      if (/nuchal line/.test(n)) return ptSide(0.42, 0.34, 0.14);
      if (/transverse.*sigmoid|sigmoid.*sinus/.test(n)) return ptSide(0.58, 0.46, 0.22);
      if (/pharyngeal tubercle/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.18), lerp(bb.min.z, bb.max.z, 0.86));
      if (/clivus|basilar/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.24), lerp(bb.min.z, bb.max.z, 0.88));
      if (/lambdoid/.test(n)) return ptSide(0.48, 0.82, 0.24);

      // Frontal bone landmarks
      if (/glabella|nasion/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.20), bb.max.z);
      if (/nasal spine/.test(n) && !/anterior/.test(n)) return new THREE.Vector3(midX, bb.min.y, bb.max.z);
      if (/supraorbital/.test(n)) return ptSide(0.38, 0.24, 0.92);
      if (/supratrochlear/.test(n)) return ptSide(0.22, 0.22, 0.94);
      if (/foramen cecum/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.16), lerp(bb.min.z, bb.max.z, 0.56));
      if (/ethmoidal notch/.test(n)) return ptSide(0.14, 0.08, 0.48);
      if (/frontal tuberosit/.test(n)) return ptSide(0.44, 0.56, 0.84);
      if (/trochlear fovea/.test(n)) return ptSide(0.24, 0.16, 0.82);
      if (/temporal lines|lacrimal gland fossa/.test(n)) return ptSide(0.84, 0.34, 0.56);
      if (/coronal/.test(n)) return ptSide(0.50, 0.85, 0.28);

      // Sphenoid landmarks
      if (/rotundum/.test(n)) return ptExp(0.24, 0.48, 0.68);
      if (/ovale/.test(n)) return ptExp(0.36, 0.28, 0.48);
      if (/spinosum/.test(n)) return ptExp(0.44, 0.24, 0.38);
      if (/optic canal/.test(n)) return ptSide(0.16, 0.64, 0.78);
      if (/superior orbital fissure/.test(n)) return ptSide(0.32, 0.58, 0.78);
      if (/clinoid/.test(n)) return ptSide(0.18, 0.66, 0.56);
      if (/sella|hypophyseal/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.60), lerp(bb.min.z, bb.max.z, 0.50));
      if (/chiasmatic|carotid sulcus/.test(n)) return ptSide(0.14, 0.58, 0.58);
      if (/pterygoid.*process|hamulus/.test(n)) return ptSide(0.28, 0.12, 0.56);
      if (/pterygoid.*canal|vidian/.test(n)) return ptSide(0.22, 0.32, 0.58);
      if (/pterygoid fossa|scaphoid/.test(n)) return ptSide(0.26, 0.18, 0.50);
      if (/sphenoid crest|rostrum/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.44), bb.max.z);
      if (/greater wings|lesser wings/.test(n)) return ptSide(0.76, 0.62, 0.52);

      // Mandible landmarks
      if (/condylar|condyle/.test(n)) return ptSide(0.86, 0.94, 0.14);
      if (/coronoid/.test(n)) return ptSide(0.80, 0.86, 0.42);
      if (/mandibular notch/.test(n)) return ptSide(0.82, 0.80, 0.26);
      if (/angle|gonion/.test(n)) return ptSide(0.88, 0.18, 0.18);
      if (/mental protuberance/.test(n)) return new THREE.Vector3(midX, bb.min.y, bb.max.z);
      if (/mental spines/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.14), lerp(bb.min.z, bb.max.z, 0.86));
      if (/mental foramen/.test(n)) return ptSide(0.42, 0.28, 0.84);
      if (/mandibular foramen/.test(n)) return ptSide(0.72, 0.52, 0.28);
      if (/mandibular canal/.test(n)) return ptSide(0.68, 0.36, 0.48);
      if (/mylohyoid/.test(n)) return ptSide(0.58, 0.32, 0.56);
      if (/lingula/.test(n)) return ptSide(0.70, 0.56, 0.30);
      if (/submandibular|sublingual/.test(n)) return ptSide(0.44, 0.24, 0.68);

      // General skull / facial landmarks
      if (/sagittal/.test(n)) return new THREE.Vector3(midX, bb.max.y, cz);
      if (/zygomatic process/.test(n)) return ptSide(0.88, 0.30, 0.72);
      if (/frontal process/.test(n)) return ptSide(0.25, 0.92, 0.85);
      if (/temporal process/.test(n)) return ptSide(0.88, 0.35, 0.12);
      if (/mastoid process/.test(n)) return ptSide(0.85, 0.12, 0.20);
      if (/styloid process/.test(n)) return ptSide(0.45, 0.05, 0.45);
      if (/external acoustic/.test(n)) return ptSide(0.82, 0.38, 0.42);
      if (/internal acoustic/.test(n)) return ptSide(0.28, 0.46, 0.46);
      if (/carotid canal/.test(n)) return ptSide(0.24, 0.18, 0.56);
      if (/stylomastoid foramen/.test(n)) return ptSide(0.64, 0.12, 0.30);
      if (/petrotympanic fissure/.test(n)) return ptSide(0.56, 0.26, 0.54);
      if (/jugular fossa|mastoid foramen/.test(n)) return ptSide(0.48, 0.14, 0.26);
      if (/glenoid|articular tubercle/.test(n)) return ptSide(0.72, 0.34, 0.58);
      if (/mastoid notch|digastric groove/.test(n)) return ptSide(0.72, 0.10, 0.22);
      if (/arcuate eminence|tegmen tympani/.test(n)) return ptSide(0.42, 0.54, 0.48);
      if (/squamous suture/.test(n)) return ptSide(0.86, 0.90, 0.52);
      if (/squamous, petrous/.test(n)) return ptSide(0.84, 0.74, 0.54);

      // Ethmoid landmarks
      if (/crista galli/.test(n)) return new THREE.Vector3(midX, bb.max.y, lerp(bb.min.z, bb.max.z, 0.65));
      if (/perpendicular plate/.test(n)) return new THREE.Vector3(midX, bb.min.y, lerp(bb.min.z, bb.max.z, 0.50));
      if (/cribriform plate/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.80), lerp(bb.min.z, bb.max.z, 0.55));
      if (/olfactory foramina/.test(n)) return ptSide(0.22, 0.80, 0.60);
      if (/ethmoidal canals/.test(n)) return ptSide(0.45, 0.82, 0.45);
      if (/labyrinths/.test(n)) return ptSide(0.78, 0.55, 0.50);
      if (/lamina papyracea|orbital plate/.test(n)) return ptSide(0.92, 0.55, 0.58);
      if (/nasal conchae/.test(n)) return ptSide(0.48, 0.24, 0.32);
      if (/ethmoidal bulla/.test(n)) return ptSide(0.66, 0.36, 0.60);

      // Palatine landmarks
      if (/pyramidal process/.test(n)) return ptSide(0.82, 0.14, 0.20);
      if (/orbital process/.test(n)) return ptSide(0.62, 0.92, 0.78);
      if (/sphenoidal process/.test(n)) return ptSide(0.22, 0.88, 0.22);
      if (/greater palatine/.test(n)) return ptSide(0.62, 0.12, 0.42);
      if (/lesser palatine/.test(n)) return ptSide(0.74, 0.10, 0.28);
      if (/sphenopalatine/.test(n)) return ptSide(0.42, 0.86, 0.48);
      if (/horizontal plate/.test(n)) return ptSide(0.22, 0.10, 0.56);
      if (/perpendicular plate/.test(n)) return ptSide(0.66, 0.52, 0.44);
      if (/nasal crest|conchal crest/.test(n)) return ptSide(0.16, 0.26, 0.60);
      if (/transverse & median palatine/.test(n)) return ptSide(0.14, 0.12, 0.82);

      // Zygomatic landmarks
      if (/zygomaticofacial/.test(n)) return ptSide(0.65, 0.45, 0.86);
      if (/zygomaticotemporal/.test(n)) return ptSide(0.72, 0.56, 0.28);
      if (/zygomaticoorbital/.test(n)) return ptSide(0.32, 0.54, 0.68);
      if (/whitnall/.test(n)) return ptSide(0.42, 0.76, 0.74);
      if (/anterior zygomatic arch/.test(n)) return ptSide(0.88, 0.36, 0.18);
      if (/zygomaticomaxillary/.test(n)) return ptSide(0.22, 0.24, 0.82);
      if (/lateral \(malar\)/.test(n)) return ptSide(0.78, 0.42, 0.68);

      // Maxilla landmarks
      if (/anterior nasal spine/.test(n)) return ptSide(0.08, 0.35, 0.96);
      if (/alveolar/.test(n)) return ptSide(0.50, 0.12, 0.82);
      if (/infraorbital/.test(n)) return ptSide(0.55, 0.62, 0.88);
      if (/incisive/.test(n)) return ptSide(0.10, 0.14, 0.84);
      if (/canine fossa/.test(n)) return ptSide(0.48, 0.34, 0.86);
      if (/maxillary sinus/.test(n)) return ptSide(0.56, 0.48, 0.52);
      if (/piriform aperture/.test(n)) return ptSide(0.14, 0.58, 0.90);
      if (/intermaxillary/.test(n)) return ptSide(0.06, 0.16, 0.54);
      if (/tuberosity/.test(n)) return ptSide(0.75, 0.18, 0.25);

      // Lacrimal, Nasal, Vomer, Parietal, Hyoid, Thyroid cartilage
      if (/posterior lacrimal crest/.test(n)) return ptSide(0.76, 0.55, 0.35);
      if (/lacrimal groove/.test(n)) return ptSide(0.62, 0.48, 0.76);
      if (/lacrimal sac/.test(n)) return ptSide(0.52, 0.62, 0.68);
      if (/orbital \(lateral\) & nasal/.test(n)) return ptSide(0.32, 0.32, 0.50);
      if (/nasal foramen/.test(n)) return ptSide(0.56, 0.52, 0.72);
      if (/ethmoidal groove/.test(n)) return ptSide(0.48, 0.44, 0.28);
      if (/internasal suture/.test(n)) return ptSide(0.12, 0.55, 0.82);
      if (/nasomaxillary suture/.test(n)) return ptSide(0.84, 0.48, 0.52);
      if (/superior serrated/.test(n)) return ptSide(0.48, 0.90, 0.60);
      if (/vomerine crest/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.76), lerp(bb.min.z, bb.max.z, 0.18));
      if (/posteroinferior bony nasal/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.22), lerp(bb.min.z, bb.max.z, 0.78));
      if (/posterior free border/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.42), bb.min.z);
      if (/parietal eminence/.test(n)) return ptSide(0.90, 0.58, 0.44);
      if (/middle meningeal artery/.test(n)) return ptSide(0.58, 0.36, 0.64);
      if (/granular foveolae/.test(n)) return ptSide(0.14, 0.92, 0.52);
      if (/pterion & asterion/.test(n)) return ptSide(0.84, 0.14, 0.82);
      if (/parietal foramen/.test(n)) return ptSide(0.18, 0.78, 0.22);
      if (/frontal sinuses/.test(n)) return ptSide(0.18, 0.18, 0.84);
      if (/squamous part & orbital/.test(n)) return ptSide(0.32, 0.68, 0.68);
      if (/greater horns/.test(n)) return ptSide(0.82, 0.72, 0.18);
      if (/lesser horns/.test(n)) return ptSide(0.32, 0.78, 0.72);
      if (/body of hyoid/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.32), bb.max.z);
      if (/stylohyoid ligament/.test(n)) return ptSide(0.45, 0.68, 0.52);
      if (/superior horns/.test(n)) return ptSide(0.86, 0.92, 0.16);
      if (/inferior horns/.test(n)) return ptSide(0.82, 0.10, 0.24);
      if (/adam's apple|laryngeal prominence/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.52), bb.max.z);
      if (/superior thyroid notch/.test(n)) return new THREE.Vector3(midX, lerp(bb.min.y, bb.max.y, 0.74), lerp(bb.min.z, bb.max.z, 0.90));
      if (/oblique line/.test(n)) return ptSide(0.58, 0.44, 0.64);
      if (/right & left laminae/.test(n)) return ptSide(0.44, 0.46, 0.68);

      // Semantic + Raycast Snapping for non-curated bones (skip if ambiguous)
      const isProximal = /\b(head|proximal|superior|acromion|coracoid|greater tubercle|lesser tubercle|supraglenoid)\b/.test(n);
      const isNeck = /\b(surgical neck|anatomical neck|neck)\b/.test(n);
      const isDistal = /\b(distal|inferior|trochlea|capitulum|malleolus|condyle|epicondyle|styloid|infraglenoid)\b/.test(n);
      const isMid = /\b(shaft|body|diaphysis|deltoid tuberosity)\b/.test(n);
      const isMedial = /\b(medial|trochlea|coronoid)\b/.test(n);
      const isLateral = /\b(lateral|greater tubercle|capitulum|deltoid tuberosity|acromion)\b/.test(n);
      const isAnterior = /\b(anterior|coracoid|lesser tubercle|coronoid|radial fossa|coronoid fossa|bicipital|intertubercular)\b/.test(n);
      const isPosterior = /\b(posterior|olecranon|dorsal|spine of scapula|supraspinous|infraspinous|radial groove|spiral groove)\b/.test(n);

      if (!isProximal && !isNeck && !isDistal && !isMid && !isMedial && !isLateral && !isAnterior && !isPosterior) {
        return null;
      }

      const fy = isProximal ? 0.89 : isNeck ? 0.81 : isDistal ? 0.12 : /deltoid tuberosity/.test(n) ? 0.60 : 0.50;
      const targetY = lerp(bb.min.y, bb.max.y, fy);
      const targetX = isMedial ? lerp(medialX, lateralX, 0.20) : isLateral ? lerp(medialX, lateralX, 0.80) : cx;
      const pad = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) * 0.5 + 0.05;

      mesh.updateMatrixWorld(true);
      const pinRay = new THREE.Raycaster();
      const tryCast = (ox, oy, oz, dx, dy, dz) => {
        pinRay.set(new THREE.Vector3(ox, oy, oz), new THREE.Vector3(dx, dy, dz).normalize());
        const hits = pinRay.intersectObject(mesh, false);
        return hits.length > 0 ? hits[0].point.clone() : null;
      };

      let hitPt = null;
      if (isAnterior) {
        hitPt = tryCast(targetX, targetY, bb.max.z + pad, 0, 0, -1);
      } else if (isPosterior) {
        hitPt = tryCast(targetX, targetY, bb.min.z - pad, 0, 0, 1);
      } else if (isMedial) {
        const sign = medialX < cx ? -1 : 1;
        hitPt = tryCast(medialX + sign * pad, targetY, cz, -sign, 0, 0);
      } else if (isLateral) {
        const sign = lateralX > cx ? 1 : -1;
        hitPt = tryCast(lateralX + sign * pad, targetY, cz, -sign, 0, 0);
      }
      if (!hitPt) {
        hitPt = tryCast(targetX, targetY, bb.max.z + pad, 0, 0, -1)
          || tryCast(targetX, targetY, bb.min.z - pad, 0, 0, 1);
      }
      return hitPt || new THREE.Vector3(targetX, targetY, cz);
    };

    const isBilateralMidlineLandmark = (name) => {
      if (!isMidlineBone) return false;
      if (/\((left|right)\)/i.test(name)) return false;
      return /\(right\s*&\s*left\)|condyle|jugular|hypoglossal|condylar|coronoid|notch|canal|supraorbital|supratrochlear|zygomatic process|optic|orbital|wing|clinoid|pterygoid|tuberosit|temporal lines|trochlear|mental foramen|mandibular|lingula|mylohyoid|submandibular|nuchal|sinus|lambdoid|coronal|angle|carotid/i.test(name);
    };

    // Only keep meaningful anatomical landmarks (skip auto-generated "Hierarchy:" duplicates on C1-C7 / Epiglottis / Concha)
    const curatedFlat = flat.filter(({ name }) => !/^Hierarchy:/i.test(name));
    const placedPts = [];
    const nudgeIfDuplicate = (pt) => {
      let cur = _snapVertex(mesh, pt);
      const offsets = [
        [0.004, 0, 0], [-0.004, 0, 0], [0, 0.004, 0], [0, -0.004, 0],
        [0, 0, 0.004], [0, 0, -0.004], [0.006, 0.004, 0], [-0.006, -0.004, 0.004]
      ];
      for (let k = 0; k < offsets.length; k++) {
        if (!placedPts.some((p) => p.distanceTo(cur) * 1000 < 1.0)) break;
        cur = _snapVertex(mesh, pt.clone().add(new THREE.Vector3(...offsets[k])));
      }
      placedPts.push(cur);
      return cur;
    };

    if (curatedFlat.length > 0) {
      curatedFlat.forEach(({ name, category }) => {
        if (pins[name] || savedPins[key]?.[name]) return;
        const target = guessBoneLandmarkTarget(name, category, -1);
        if (!target) return;
        const rightSnap = nudgeIfDuplicate(target);
        pins[name] = {
          pos: [roundPinCoord(rightSnap.x), roundPinCoord(rightSnap.y), roundPinCoord(rightSnap.z)],
          type: category
        };
        if (isBilateralMidlineLandmark(name)) {
          const mirroredTarget = new THREE.Vector3(2 * midX - rightSnap.x, rightSnap.y, rightSnap.z);
          const leftSnap = _snapVertex(mesh, mirroredTarget);
          if (Math.abs(leftSnap.x - midX) > 0.005) {
            placedPts.push(leftSnap);
            pins[`${name} (Left)`] = {
              pos: [roundPinCoord(leftSnap.x), roundPinCoord(leftSnap.y), roundPinCoord(leftSnap.z)],
              type: category
            };
          }
        }
      });
    }
  }

  entry.landmarkPins = pins;
  return Object.keys(pins).length;
}

