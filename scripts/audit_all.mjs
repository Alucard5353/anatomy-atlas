/**
 * scripts/audit_all.mjs
 *
 * Single master verification script for Anatomy Atlas 3D.
 * Exits non-zero if any check fails.
 *
 * Usage:
 *   node scripts/audit_all.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const results = [];
let failed = false;

function record(name, pass, detail) {
  results.push({ name, pass, detail });
  if (!pass) failed = true;
}

// 1. Syntax check (node --check)
const jsFiles = ['app.js', 'sw.js', 'src/i18n.js', 'src/labels.js', 'src/ui.js'];
for (const rel of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', path.join(ROOT, rel)], { stdio: 'pipe' });
    record(`syntax: ${rel}`, true, 'OK');
  } catch (err) {
    record(`syntax: ${rel}`, false, String(err.stderr || err.message).trim().split('\n')[0]);
  }
}

// 2. UI_STRINGS key parity (ar, ru, es vs en)
try {
  const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  const start = appSrc.indexOf('const UI_STRINGS = {');
  if (start === -1) throw new Error('UI_STRINGS not found in app.js');
  const braceStart = appSrc.indexOf('{', start);
  let depth = 0;
  let end = braceStart;
  for (let i = braceStart; i < appSrc.length; i++) {
    if (appSrc[i] === '{') depth++;
    else if (appSrc[i] === '}') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
    }
  }
  const uiStrings = vm.runInNewContext(`(${appSrc.slice(braceStart, end)})`);
  const enKeys = Object.keys(uiStrings.en || {});
  for (const lang of ['ar', 'ru', 'es']) {
    const missing = enKeys.filter((k) => !(k in (uiStrings[lang] || {})));
    record(
      `UI_STRINGS parity: ${lang}`,
      missing.length === 0,
      missing.length === 0 ? `${Object.keys(uiStrings[lang]).length}/${enKeys.length} keys` : `missing ${missing.length}: ${missing.slice(0, 5).join(', ')}`
    );
  }
} catch (err) {
  record('UI_STRINGS parity', false, err.message);
}

// 3. ta_index.json integrity + 5-language flag checks
function stripAllowedLatinTokens(text) {
  return String(text || '')
    .replace(/\bCN\s*(?:XII|XI|IX|VIII|VII|VI|IV|III|II|I|V|X)\b/gi, '')
    .replace(/\bB(?:X|IX|VIII|VII|VI|IV|III|II|I|V)(?:\s*\+\s*B(?:X|IX|VIII|VII|VI|IV|III|II|I|V))?\b/gi, '')
    .replace(/\b(?:XII|XI|IX|VIII|VII|VI|IV|III|II|I|V|X)\b/g, '')
    .replace(/\b(?:C[1-7]|T(?:1[0-2]|[1-9])|L[1-5]|M[1-4]|V[1-3])\b/g, '');
}
const HYBRID_LA_RE = /\b(?:branch\s+of|artery|vein|nerve|left|right|maxillary|angular)\b|\bof\s+/i;
function isAllowedEsEqualsEn(en) {
  const norm = String(en || '').trim();
  if (!norm) return true;
  if (/^(?:CN\s+)?(?:XII|XI|IX|VIII|VII|VI|IV|III|II|I|V|X)$/i.test(norm)) return true;
  if (/^(?:C[1-7]|T(?:1[0-2]|[1-9])|L[1-5]|M[1-4]|V[1-3])$/i.test(norm)) return true;
  return /^(?:atlas|axis|sacrum|coccyx|humerus|femur|tibia|fibula|radius|ulna|sternum|mandible|maxilla|vomer|hyoid|clitoris|penis|testis|colon|rectum|duodenum|ileum|jejunum|cecum|pancreas|iris|retina|sclera|cornea|lens|cochlea|uvula|trachea|aorta|vena\s+cava|sinus|thymus|pleura|pia\s+mater|dura\s+mater|meniscus|patella|clavicle|scapula|pubis|ilium|ischium)(?:\s*\([^)]+\))?$/i.test(norm);
}

try {
  const taIndex = JSON.parse(fs.readFileSync(path.join(ROOT, 'ta_index.json'), 'utf8'));
  const keys = Object.keys(taIndex);
  let missAr = 0;
  let missRu = 0;
  let hybridLa = 0;
  let missEs = 0;
  let sideMismatch = 0;

  for (const k of keys) {
    const [en, ar, ru, la, es] = taIndex[k] || [];
    if (!ar || /[A-Za-z]/.test(stripAllowedLatinTokens(ar))) missAr++;
    if (!ru || /[A-Za-z]/.test(stripAllowedLatinTokens(ru))) missRu++;
    if (la && HYBRID_LA_RE.test(la)) hybridLa++;
    if (!es || (en && String(es).trim().toLowerCase() === String(en).trim().toLowerCase() && !isAllowedEsEqualsEn(en))) missEs++;

    const hasEnLeft = /\bleft\b/i.test(en || '');
    const hasEnRight = /\bright\b/i.test(en || '');
    if (hasEnLeft !== hasEnRight) {
      const arL = /(أيسر|ايسر|يسرى)/.test(ar || '');
      const arR = /(أيمن|ايمن|يمنى)/.test(ar || '');
      const ruL = /(?:^|[\s,(—–-])лев/i.test(ru || '');
      const ruR = /(?:^|[\s,(—–-])прав/i.test(ru || '');
      if (hasEnLeft && ((!arL || arR) || (!ruL || ruR))) sideMismatch++;
      if (hasEnRight && ((!arR || arL) || (!ruR || ruL))) sideMismatch++;
    }
  }

  const allZero = missAr === 0 && missRu === 0 && hybridLa === 0 && missEs === 0 && sideMismatch === 0;
  record(
    'ta_index.json integrity',
    keys.length > 0 && allZero,
    `${keys.length} rows | AR=${missAr} RU=${missRu} LA=${hybridLa} ES=${missEs} SIDE=${sideMismatch}`
  );
} catch (err) {
  record('ta_index.json integrity', false, err.message);
}

// 4. Protected symbols check
try {
  const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  record('protected: applyMeshVisualState', /function\s+applyMeshVisualState\s*\(/.test(appSrc), 'present in app.js');
  record('protected: BASE_MATERIAL_POOL', /const\s+BASE_MATERIAL_POOL\s*=\s*new\s+Map\(\)/.test(appSrc), 'present in app.js');
  record('protected: MODEL_CACHE', /const\s+MODEL_CACHE\s*=\s*'anatomy-models-v1'/.test(swSrc), "'anatomy-models-v1' in sw.js");
} catch (err) {
  record('protected symbols', false, err.message);
}

// 5. Service Worker hygiene check
try {
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const m = swSrc.match(/const\s+CORE_ASSETS\s*=\s*\[([\s\S]*?)\];/);
  if (!m) throw new Error('CORE_ASSETS not found in sw.js');
  const assets = m[1];
  const badEntries = [];
  if (/localization_audit\.tsv/i.test(assets)) badEntries.push('localization_audit.tsv');
  if (/scripts\//i.test(assets)) badEntries.push('scripts/*');
  record(
    'sw.js CORE_ASSETS hygiene',
    badEntries.length === 0,
    badEntries.length === 0 ? 'no dev/audit files precached' : `found: ${badEntries.join(', ')}`
  );
} catch (err) {
  record('sw.js CORE_ASSETS hygiene', false, err.message);
}

// Print summary table
console.log('');
console.log('STATUS | CHECK                           | DETAIL');
console.log('-------+---------------------------------+-----------------------------------------------');
for (const r of results) {
  const status = r.pass ? ' PASS ' : ' FAIL ';
  console.log(`${status} | ${r.name.padEnd(31)} | ${r.detail}`);
}
console.log('');
if (failed) {
  console.error('Audit FAILED.');
  process.exit(1);
}
console.log('Audit PASSED (all checks green).');
