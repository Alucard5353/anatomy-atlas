/**
 * scripts/export_localization_audit.mjs
 *
 * Exports every unique anatomical entry from BOTH:
 *   1. parts.json (all curated entries)
 *   2. models/whole_body_draco.glb (every mesh node kept by classifyZAnatomyNode + buildZAnatomyEntry)
 *
 * Evaluates all 5 supported languages (en, ar, ru, la, es) using the EXACT
 * runtime functions extracted directly from app.js and imported from src/i18n.js.
 *
 * Does NOT modify app.js, parts.json, or sw.js.
 *
 * Usage:
 *   node scripts/export_localization_audit.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  SUPPORTED_LANGS,
  REPRODUCTIVE_INGUINAL_OVERRIDES,
  COURSE_TRACE_LABEL_OVERRIDES,
  normalizeLookupKeyForL10n,
  extractSidePrefix,
  applyRussianSidePrefix,
  applySpanishSidePrefix,
  inferSpanishNameFromEn,
  getLocalizedEntryName,
  buildPartsL10nIndex
} from '../src/i18n.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const PARTS_PATH = path.join(ROOT, 'parts.json');
const APP_JS_PATH = path.join(ROOT, 'app.js');
const GLB_PATH = path.join(ROOT, 'models', 'whole_body_draco.glb');
const OUT_PATH = path.join(ROOT, 'localization_audit.tsv');

function sliceLines(lines, start1, end1) {
  return lines.slice(start1 - 1, end1).join('\n');
}

function findLineIndex(lines, pattern, fromIdx = 0) {
  for (let i = fromIdx; i < lines.length; i++) {
    if (pattern.test(lines[i])) return i;
  }
  throw new Error(`Could not find marker: ${pattern}`);
}

function loadAppRuntimeContext(partsJson) {
  const appLines = fs.readFileSync(APP_JS_PATH, 'utf8').split(/\r?\n/);

  const stripBlenderStart = findLineIndex(appLines, /^function stripBlenderSuffixes\(/);
  const stripBlenderEnd = findLineIndex(appLines, /^\}$/, stripBlenderStart) + 1;

  const normLookupStart = findLineIndex(appLines, /^function normalizeLookupKey\(/);
  const classifyEnd = findLineIndex(appLines, /^function bakePrimitiveGeometryToScene\(/);

  const resolveStart = findLineIndex(appLines, /^function resolveLocalizedPartName\(/);
  const resolveEnd = findLineIndex(appLines, /^function toggleFlaggedItem\(/);

  const courseSideStart = findLineIndex(appLines, /^function getCourseKeySide\(/);
  const courseSideEnd = findLineIndex(appLines, /^function getCoursePeripheralNerveMatch\(/);

  const normAnatStart = findLineIndex(appLines, /^function normalizeAnatomyName\(/);
  const normAnatEnd = findLineIndex(appLines, /^\}$/, normAnatStart) + 1;

  const ctx = {
    console,
    Map,
    Set,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Math,
    JSON,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    // Imported from src/i18n.js
    SUPPORTED_LANGS,
    REPRODUCTIVE_INGUINAL_OVERRIDES,
    COURSE_TRACE_LABEL_OVERRIDES,
    normalizeLookupKeyForL10n,
    extractSidePrefix,
    applyRussianSidePrefix,
    applySpanishSidePrefix,
    inferSpanishNameFromEn,
    getLocalizedEntryName,
    buildPartsL10nIndex,
    // Runtime state mutated during export
    partsData: partsJson,
    legacyReferenceIndex: null,
    langMode: 'en',
    uiLang: 'en',
    // Minimal constants referenced inside extracted slices
    LANDMARK_CATEGORIES: [
      { key: 'processes', title: 'Processes' },
      { key: 'foramina', title: 'Foramina & Canals' },
      { key: 'other', title: 'Tuberosities, Fossae & Sutures' }
    ],
    SYSTEM_CONFIG: new Proxy({}, { get: (_, prop) => ({ label: String(prop || 'structure') }) }),
    REGION_LABELS: { head_neck: 'Head & Neck', torso: 'Torso', upper_limb: 'Upper Limb', lower_limb: 'Lower Limb' },
    UI_STRINGS: { en: {}, ar: {}, ru: {}, la: {}, es: {} },
    activeRegions: new Set(['head_neck', 'torso', 'upper_limb', 'lower_limb']),
    activeSystemOverrides: new Set(),
    getSystemsForNode: (rawName, sys) => (sys ? [sys] : []),
    EXPLICIT_Z_PAIRS: {},
    parseRawGlbSideAndName: () => ({ isLeft: false, isRight: false, cleanName: '' }),
    normalizeAnatomyName: (s) => String(s || '').toLowerCase().trim(),
    getSystemIdForEntry: (e) => e?.system || 'other',
    isGenericSurfaceOrMeshName: () => false
  };

  vm.createContext(ctx);

  const codeParts = [
    appLines.slice(stripBlenderStart, stripBlenderEnd).join('\n'),
    appLines.slice(normLookupStart, classifyEnd).join('\n'),
    appLines.slice(resolveStart, resolveEnd).join('\n'),
    appLines.slice(courseSideStart, courseSideEnd).join('\n')
  ];

  // Extract the real normalizeAnatomyName if present
  try {
    vm.runInContext(appLines.slice(normAnatStart, normAnatEnd).join('\n'), ctx, { filename: 'app.js:normalizeAnatomyName' });
  } catch {
    // keep fallback
  }

  for (let i = 0; i < codeParts.length; i++) {
    vm.runInContext(codeParts[i], ctx, { filename: `app.js:slice_${i}` });
  }

  ctx.legacyReferenceIndex = ctx.buildLegacyReferenceIndex(partsJson);
  return ctx;
}

function parseGlbJsonChunk(glbPath) {
  const buf = fs.readFileSync(glbPath);
  const magic = buf.readUInt32LE(0);
  if (magic !== 0x46546c67) {
    throw new Error(`Invalid GLB magic in ${glbPath}`);
  }
  const chunkLength = buf.readUInt32LE(12);
  const chunkType = buf.readUInt32LE(16);
  if (chunkType !== 0x4e4f534a) {
    throw new Error(`Expected JSON chunk (0x4E4F534A) in ${glbPath}`);
  }
  return JSON.parse(buf.subarray(20, 20 + chunkLength).toString('utf8'));
}

function collectGlbMeshRegistry(gltf, ctx) {
  const gltfNodes = gltf.nodes || [];
  const gltfMeshes = gltf.meshes || [];
  const gltfMaterials = gltf.materials || [];
  const scenes = gltf.scenes || [];
  const defaultSceneIdx = gltf.scene ?? 0;
  const rootNodes = scenes[defaultSceneIdx]?.nodes || [];

  const parentNodeIndex = new Map();
  gltfNodes.forEach((n, idx) => {
    if (Array.isArray(n.children)) {
      n.children.forEach((cIdx) => parentNodeIndex.set(cIdx, idx));
    }
  });

  const sceneNodeSet = new Set();
  const stack = [...rootNodes];
  while (stack.length) {
    const idx = stack.pop();
    if (sceneNodeSet.has(idx)) continue;
    sceneNodeSet.add(idx);
    const ch = gltfNodes[idx]?.children;
    if (Array.isArray(ch)) {
      for (const cIdx of ch) stack.push(cIdx);
    }
  }

  const getAncestors = (nodeIdx) => {
    const chain = [];
    let cur = nodeIdx;
    while (parentNodeIndex.has(cur)) {
      cur = parentNodeIndex.get(cur);
      if (gltfNodes[cur]?.name) chain.push(gltfNodes[cur].name);
    }
    return chain;
  };

  const keptRecords = [];
  for (let nodeIdx = 0; nodeIdx < gltfNodes.length; nodeIdx++) {
    if (!sceneNodeSet.has(nodeIdx)) continue;
    const nodeDef = gltfNodes[nodeIdx];
    if (!nodeDef || nodeDef.mesh === undefined) continue;

    const rawName = (nodeDef.name || `Structure_${nodeIdx}`).trim();
    const ancestors = getAncestors(nodeIdx);
    const meshDef = gltfMeshes[nodeDef.mesh];
    const prims = meshDef?.primitives || [];
    const materialNames = prims.map((p) => (p.material !== undefined ? (gltfMaterials[p.material]?.name || 'NONE') : 'NONE'));
    const primitiveModes = prims.map((p) => (p.mode !== undefined ? p.mode : 4));

    const decision = ctx.classifyZAnatomyNode(rawName, ancestors, materialNames, primitiveModes);
    if (!decision?.keep) continue;

    keptRecords.push({ rawName, ancestors, decision });
  }

  const allKeptKeySet = new Set(keptRecords.map((r) => r.rawName));
  const seenKeys = new Set();
  const glbEntries = {};

  for (const { rawName, ancestors, decision } of keptRecords) {
    let key = rawName;
    for (let n = 2; seenKeys.has(key); n++) key = `${rawName} (${n})`;
    seenKeys.add(key);

    const entry = ctx.buildZAnatomyEntry(rawName, decision, ancestors, allKeptKeySet, null);
    glbEntries[key] = entry;
  }

  return glbEntries;
}

function stripAllowedLatinTokens(text) {
  return String(text || '')
    // Cranial nerve prefixes like "CN II", "CN V", "CN VII"
    .replace(/\bCN\s*(?:XII|XI|IX|VIII|VII|VI|IV|III|II|I|V|X)\b/gi, '')
    // Bronchopulmonary segment codes like (BI)–(BX) and (BI+BII) / (BVII+BVIII)
    .replace(/\bB(?:X|IX|VIII|VII|VI|IV|III|II|I|V)(?:\s*\+\s*B(?:X|IX|VIII|VII|VI|IV|III|II|I|V))?\b/gi, '')
    // Roman numerals I-XII as standalone tokens
    .replace(/\b(?:XII|XI|IX|VIII|VII|VI|IV|III|II|I|V|X)\b/g, '')
    // Segmental tokens C1-C7, T1-T12, L1-L5, M1-M4, V1-V3
    .replace(/\b(?:C[1-7]|T(?:1[0-2]|[1-9])|L[1-5]|M[1-4]|V[1-3])\b/g, '');
}

const HYBRID_LA_RE = /\b(?:branch\s+of|artery|vein|nerve|left|right|maxillary|angular)\b|\bof\s+/i;

// Legitimately identical EN/ES cognates/abbreviations (e.g. "Atlas (C1)", "Axis (C2)", "V1", etc.)
function isAllowedEsEqualsEn(en, es) {
  const norm = String(en || '').trim();
  if (!norm) return true;
  if (/^(?:CN\s+)?(?:XII|XI|IX|VIII|VII|VI|IV|III|II|I|V|X)$/i.test(norm)) return true;
  if (/^(?:C[1-7]|T(?:1[0-2]|[1-9])|L[1-5]|M[1-4]|V[1-3])$/i.test(norm)) return true;
  if (/^(?:atlas|axis|sacrum|coccyx|humerus|femur|tibia|fibula|radius|ulna|sternum|mandible|maxilla|vomer|hyoid|clitoris|penis|testis|colon|rectum|duodenum|ileum|jejunum|cecum|pancreas|iris|retina|sclera|cornea|lens|cochlea|uvula|trachea|aorta|vena\s+cava|sinus|thymus|pleura|pia\s+mater|dura\s+mater|meniscus|patella|clavicle|scapula)(?:\s*\([^)]+\))?$/i.test(norm)) {
    return true;
  }
  return false;
}

function computeFlags({ en, ar, ru, la, es, rawResolvedAr, rawResolvedRu, rawResolvedEs, rawResolvedLa }) {
  const flags = [];

  // MISS_AR: empty or contains English letters outside Roman numerals I–XII, C1–C7, T1–T12, L1–L5, M1–M4, V1–V3
  if (!rawResolvedAr || !ar || /[A-Za-z]/.test(stripAllowedLatinTokens(ar))) {
    flags.push('MISS_AR');
  }

  // MISS_RU: empty or contains Latin/English letters outside those same Roman/segmental tokens
  if (!rawResolvedRu || !ru || /[A-Za-z]/.test(stripAllowedLatinTokens(ru))) {
    flags.push('MISS_RU');
  }

  // HYBRID_LA: LA contains English fragments like branch of, artery, vein, nerve, of , left , right , maxillary, angular
  if (rawResolvedLa && HYBRID_LA_RE.test(la)) {
    flags.push('HYBRID_LA');
  }

  // MISS_ES: empty or identical to EN when it shouldn't be
  const enNorm = String(en || '').trim().toLowerCase();
  const esNorm = String(es || '').trim().toLowerCase();
  if (!rawResolvedEs || !es || (enNorm && esNorm === enNorm && !isAllowedEsEqualsEn(en, es))) {
    flags.push('MISS_ES');
  }

  // SIDE_MISMATCH: Left/Right in EN doesn't match أيسر/أيمن/يسرى/يمنى or лев/прав
  const hasEnLeft = /\bleft\b/i.test(en);
  const hasEnRight = /\bright\b/i.test(en);
  if (hasEnLeft !== hasEnRight) {
    const arHasLeft = /(أيسر|ايسر|يسرى)/.test(ar);
    const arHasRight = /(أيمن|ايمن|يمنى)/.test(ar);
    const ruHasLeft = /(?:^|[\s,(—–-])лев/i.test(ru);
    const ruHasRight = /(?:^|[\s,(—–-])прав/i.test(ru);

    let sideMismatch = false;
    if (hasEnLeft) {
      if ((rawResolvedAr && (!arHasLeft || arHasRight)) || (rawResolvedRu && (!ruHasLeft || ruHasRight))) {
        sideMismatch = true;
      }
    } else if (hasEnRight) {
      if ((rawResolvedAr && (!arHasRight || arHasLeft)) || (rawResolvedRu && (!ruHasRight || ruHasLeft))) {
        sideMismatch = true;
      }
    }
    if (sideMismatch) flags.push('SIDE_MISMATCH');
  }

  return flags;
}

function sanitizeTsvCell(value) {
  return String(value ?? '')
    .replace(/\t/g, ' ')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function main() {
  const partsJson = JSON.parse(fs.readFileSync(PARTS_PATH, 'utf8'));
  const ctx = loadAppRuntimeContext(partsJson);
  const gltf = parseGlbJsonChunk(GLB_PATH);
  const glbEntries = collectGlbMeshRegistry(gltf, ctx);

  const combinedPartsData = { ...partsJson };
  for (const [k, v] of Object.entries(glbEntries)) {
    if (!(k in combinedPartsData)) combinedPartsData[k] = v;
  }
  ctx.partsData = combinedPartsData;

  const partsKeySet = new Set(Object.keys(partsJson));
  const meshKeySet = new Set(Object.keys(glbEntries));
  const allKeys = Array.from(new Set([...partsKeySet, ...meshKeySet]));

  const rows = [['KEY', 'SOURCE', 'EN', 'AR', 'RU', 'LA', 'ES', 'FLAGS'].join('\t')];

  const stats = {
    total: allKeys.length,
    partsOnly: 0,
    meshOnly: 0,
    both: 0,
    flags: {
      MISS_AR: 0,
      MISS_RU: 0,
      HYBRID_LA: 0,
      MISS_ES: 0,
      SIDE_MISMATCH: 0
    }
  };

  for (const key of allKeys) {
    const inParts = partsKeySet.has(key);
    const inMesh = meshKeySet.has(key);
    let source;
    if (inParts && inMesh) {
      source = 'both';
      stats.both++;
    } else if (inParts) {
      source = 'parts.json';
      stats.partsOnly++;
    } else {
      source = 'mesh';
      stats.meshOnly++;
    }

    const entry = combinedPartsData[key];
    const vals = {};
    for (const lang of SUPPORTED_LANGS) {
      ctx.langMode = lang;
      ctx.uiLang = lang;
      vals[lang] = ctx.getDisplayName(key);
    }

    const rawResolvedAr = ctx.resolveLocalizedPartName(key, entry, 'ar');
    const rawResolvedRu = ctx.resolveLocalizedPartName(key, entry, 'ru');
    const rawResolvedEs = ctx.resolveLocalizedPartName(key, entry, 'es');
    const rawResolvedLa = entry?.answers?.la?.[0] || '';

    const flags = computeFlags({
      en: vals.en,
      ar: vals.ar,
      ru: vals.ru,
      la: vals.la,
      es: vals.es,
      rawResolvedAr,
      rawResolvedRu,
      rawResolvedEs,
      rawResolvedLa
    });

    for (const f of flags) stats.flags[f]++;

    rows.push([
      key,
      source,
      vals.en,
      vals.ar,
      vals.ru,
      vals.la,
      vals.es,
      flags.join(',')
    ].map(sanitizeTsvCell).join('\t'));
  }

  fs.writeFileSync(OUT_PATH, rows.join('\n') + '\n', 'utf8');

  console.log(`Exported ${stats.total} unique rows to ${path.relative(ROOT, OUT_PATH)}`);
  console.log(`  parts.json only: ${stats.partsOnly}`);
  console.log(`  mesh only:       ${stats.meshOnly}`);
  console.log(`  both:            ${stats.both}`);
  console.log('Flag counts:');
  for (const [flag, count] of Object.entries(stats.flags)) {
    console.log(`  ${flag}: ${count}`);
  }
}

main();
