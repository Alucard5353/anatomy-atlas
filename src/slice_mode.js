/**
 * src/slice_mode.js — Pure slice-bounds caching, plane-projection anchor sampling,
 * and slice label filtering/deduplication helpers extracted from app.js.
 * Camera, clip-plane lifecycle, and external DOM hooks remain in app.js.
 */
import * as THREE from 'three';
import { dedupeItemsByNormalizedLabel } from './overlay_bounds.js';

export const SLICE_MAX_PLANE_DIST = 0.015; // 15 mm max distance from active slice plane

export const SLICE_GROUP_ORDER = [
  'bone',
  'muscle',
  'artery',
  'vein',
  'nerve',
  'airway',
  'digestive',
  'respiratory',
  'urinary_repro',
  'endocrine',
  'sensory',
  'cardiovascular',
  'ligament',
  'organ',
  'other'
];

export const SLICE_GROUP_INDEX = Object.fromEntries(
  SLICE_GROUP_ORDER.map((id, i) => [id, i])
);

export const SLICE_GROUP_COLORS = {
  bone: '#e8dfd1',
  muscle: '#b85a5c',
  artery: '#dc2626',
  vein: '#3b82f6',
  nerve: '#eab308',
  airway: '#f4a261',
  digestive: '#d97757',
  respiratory: '#60a5fa',
  urinary_repro: '#c084fc',
  endocrine: '#34d399',
  sensory: '#f472b6',
  cardiovascular: '#fb7185',
  ligament: '#cbd5e1',
  organ: '#e07a5f',
  other: '#94a3b8'
};

export const SLICE_GROUP_LABELS = {
  en: {
    bone: 'BONES',
    muscle: 'MUSCLES',
    artery: 'ARTERIES',
    vein: 'VEINS',
    nerve: 'NERVES',
    airway: 'AIRWAYS / BRONCHI',
    digestive: 'DIGESTIVE',
    respiratory: 'RESPIRATORY',
    urinary_repro: 'URINARY / REPRO',
    endocrine: 'ENDOCRINE / GLANDS',
    sensory: 'SENSORY',
    cardiovascular: 'CARDIOVASCULAR',
    ligament: 'LIGAMENTS / JOINTS',
    organ: 'VISCERA / OTHER',
    other: 'OTHER'
  },
  la: {
    bone: 'OSSA',
    muscle: 'MUSCULI',
    artery: 'ARTERIAE',
    vein: 'VENAE',
    nerve: 'NERVI',
    airway: 'TRACHEA / BRONCHI',
    digestive: 'DIGESTORIUS',
    respiratory: 'RESPIRATORIUS',
    urinary_repro: 'UROGENITALIS',
    endocrine: 'ENDOCRINUS',
    sensory: 'SENSORIUS',
    cardiovascular: 'CARDIOVASCULARIS',
    ligament: 'LIGAMENTA / ARTIC.',
    organ: 'VISCERA',
    other: 'ALIA'
  },
  es: {
    bone: 'HUESOS',
    muscle: 'MÚSCULOS',
    artery: 'ARTERIAS',
    vein: 'VENAS',
    nerve: 'NERVIOS',
    airway: 'VÍAS AÉREAS',
    digestive: 'DIGESTIVO',
    respiratory: 'RESPIRATORIO',
    urinary_repro: 'URINARIO / REPRO',
    endocrine: 'ENDOCRINO',
    sensory: 'SENSORIAL',
    cardiovascular: 'CARDIOVASCULAR',
    ligament: 'LIGAMENTOS / ARTIC.',
    organ: 'VÍSCERAS',
    other: 'OTROS'
  },
  ru: {
    bone: 'КОСТИ',
    muscle: 'МЫШЦЫ',
    artery: 'АРТЕРИИ',
    vein: 'ВЕНЫ',
    nerve: 'НЕРВЫ',
    airway: 'ДЫХАТЕЛЬНЫЕ ПУТИ',
    digestive: 'ПИЩЕВАРЕНИЕ',
    respiratory: 'ДЫХАНИЕ',
    urinary_repro: 'МОЧЕПОЛОВАЯ',
    endocrine: 'ЭНДОКРИННАЯ',
    sensory: 'ОРГАНЫ ЧУВСТВ',
    cardiovascular: 'СЕРДЕЧНО-СОСУД.',
    ligament: 'СВЯЗКИ / СУСТАВЫ',
    organ: 'ОРГАНЫ',
    other: 'ДРУГОЕ'
  },
  ar: {
    bone: 'العظام',
    muscle: 'العضلات',
    artery: 'الشرايين',
    vein: 'الأوردة',
    nerve: 'الأعصاب',
    airway: 'الممرات الهوائية',
    digestive: 'الهضمي',
    respiratory: 'التنفسي',
    urinary_repro: 'البولي / التناسلي',
    endocrine: 'الغدد الصماء',
    sensory: 'الحسي',
    cardiovascular: 'القلبي الوعائي',
    ligament: 'الأربطة / المفاصل',
    organ: 'الأحشاء',
    other: 'أخرى'
  }
};

export function getSliceGroupLabel(groupId, lang = 'en') {
  const key = String(lang || 'en').toLowerCase().slice(0, 2);
  const dict = SLICE_GROUP_LABELS[key] || SLICE_GROUP_LABELS.en;
  return dict[groupId] || SLICE_GROUP_LABELS.en[groupId] || SLICE_GROUP_LABELS.en.other;
}

/**
 * Classifies a slice structure into a normalized display group using app system/subtype metadata.
 */
export function classifySliceGroup(sys, entry, key = '', enName = '') {
  const s = String(sys || entry?.system || 'other').toLowerCase();
  const sub = String(entry?.subtype || '').toLowerCase();
  const rawName = `${entry?.answers?.en?.[0] || ''} ${enName || ''} ${key || ''}`.toLowerCase();

  // Explicit vessel subtypes take highest priority
  if (sub === 'artery') return 'artery';
  if (sub === 'vein') return 'vein';

  if (s === 'vessel' || s === 'cardiovascular') {
    const isVeinLike = /\b(vein|vena|venous|sinus|venule|jugular|azygos|hemiazygos|cava)\b/.test(rawName) && !/\barter/.test(rawName);
    if (isVeinLike) return 'vein';
    const isArteryLike = /\b(aorta|aortic|artery|arterial|arteriol|pulmonary trunk|brachiocephalic trunk|celiac trunk|coronary)\b/.test(rawName);
    if (isArteryLike) return 'artery';
    if (s === 'cardiovascular') return 'organ';
    return 'artery';
  }

  // Ligaments, joints, cartilage
  if (sub === 'cartilage') return 'ligament';
  if (
    s !== 'muscle' &&
    s !== 'nerve' &&
    /\b(ligament|lig\.|joint|capsule|cartilage|meniscus|labrum|intervertebral disc|disc|disk|symphysis|suture|retinaculum|aponeurosis)\b/.test(rawName)
  ) {
    return 'ligament';
  }

  // Airways / bronchi vs lung parenchyma
  if (
    s === 'respiratory' &&
    /\b(trachea|bronch|larynx|laryngeal|pharynx|pharyngeal|glottis|epiglottis|airway|carina|nasal|choan|nostril|uvula|sinus)\b/.test(rawName)
  ) {
    return 'airway';
  }

  if (s === 'bone' || s === 'teeth') return 'bone';
  if (s === 'muscle') return 'muscle';
  if (s === 'nerve') return 'nerve';

  if (s === 'digestive' || s === 'liver_segment' || s === 'peritoneum') return 'digestive';
  if (s === 'respiratory') return 'respiratory';
  if (s === 'urinary' || s === 'reproductive') return 'urinary_repro';
  if (s === 'endocrine' || s === 'gland') return 'endocrine';
  if (s === 'sense') return 'sensory';
  if (s === 'cardiovascular') return 'cardiovascular';
  if (s === 'lymphatic') return 'organ';

  return 'other';
}

const _sliceTmpBox = new THREE.Box3();
const _sliceTmpCenter = new THREE.Vector3();
const _sliceScanVec = new THREE.Vector3();

/**
 * Picks the actual mesh vertex closest to the active slice plane
 * (respecting .l/.r side when applicable) rather than a hollow bbox center.
 */
export function sampleClosestVertexToPlane(mesh, axis, planeVal, key, scratchVec = _sliceScanVec) {
  const pos = mesh?.geometry?.attributes?.position;
  if (!pos || pos.count === 0) return null;
  const v = scratchVec;
  const wantLeft = /\.l$/i.test(key || '');
  const wantRight = /\.r$/i.test(key || '');
  let bestDist = Infinity;
  let bx = 0, by = 0, bz = 0;
  let found = false;
  const step = pos.count > 2500 ? Math.ceil(pos.count / 2500) : 1;
  for (let i = 0; i < pos.count; i += step) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (axis !== 'x') {
      if (wantLeft && v.x < -0.002) continue;
      if (wantRight && v.x > 0.002) continue;
    }
    const coord = axis === 'x' ? v.x : axis === 'y' ? v.y : v.z;
    const d = Math.abs(coord - planeVal);
    if (d < bestDist) {
      bestDist = d;
      bx = v.x; by = v.y; bz = v.z;
      found = true;
    }
  }
  if (!found || bestDist > SLICE_MAX_PLANE_DIST) return null;
  return { x: bx, y: by, z: bz, dist: bestDist };
}

/**
 * Builds the cached AABB + center table for every currently visible mesh.
 */
export function buildSliceMeshBoundsCache(ctx) {
  const {
    skullRoot,
    meshMap,
    hiddenKeys,
    partsData,
    getSystemIdForEntry,
    formatSliceLabelName,
    getSliceCategoryColor,
    slicePriority,
    tmpBox = _sliceTmpBox,
    tmpCenter = _sliceTmpCenter
  } = ctx;
  const out = [];
  if (!skullRoot || !meshMap) return out;
  skullRoot.updateMatrixWorld(true);
  meshMap.forEach((mesh, key) => {
    if (!mesh || !mesh.visible || (hiddenKeys && hiddenKeys.has(key))) return;
    tmpBox.setFromObject(mesh);
    if (tmpBox.isEmpty()) return;
    tmpBox.getCenter(tmpCenter);
    const entry = partsData[key];
    const sys = mesh.userData?.system || getSystemIdForEntry(entry) || 'other';
    const label = formatSliceLabelName(key);
    const enName = entry?.answers?.en?.[0] || label;
    const group = classifySliceGroup(sys, entry, key, enName);
    out.push({
      key,
      mesh,
      name: label,
      enName,
      sys,
      group,
      groupOrder: SLICE_GROUP_INDEX[group] ?? SLICE_GROUP_ORDER.length,
      color: getSliceCategoryColor(sys, key, mesh),
      prio: (slicePriority && slicePriority[sys]) || 20,
      minX: tmpBox.min.x, maxX: tmpBox.max.x,
      minY: tmpBox.min.y, maxY: tmpBox.max.y,
      minZ: tmpBox.min.z, maxZ: tmpBox.max.z,
      cx: tmpCenter.x, cy: tmpCenter.y, cz: tmpCenter.z
    });
  });
  return out;
}

/**
 * Simplified slice mode: pick a balanced round-robin mix of 1–2 top-priority structures
 * per anatomical category up to maxSimple per side.
 */
export function filterSimplifiedSliceCol(col, maxSimple = 8) {
  const skipRx = /\b(lymph node|node|twig|branch of|tributary|septum|trabecul|gingiv|frenulum|ligament of|sheath|bursa|tendon of|sulcus|gyrus|fissure|papill)\b/i;
  const major = col.filter((it) => !skipRx.test(it.enName || it.name) && it.sys !== 'lymphatic' && it.sys !== 'teeth');
  const pool = major.length >= 4 ? major : col;
  const score = (it) => (it.prio || 20) + Math.min(45, Math.log10((it.vol || 0) * 1e6 + 1) * 12);

  const byGroup = new Map();
  for (let i = 0; i < pool.length; i++) {
    const it = pool[i];
    const g = it.group || 'other';
    let list = byGroup.get(g);
    if (!list) {
      list = [];
      byGroup.set(g, list);
    }
    list.push(it);
  }
  byGroup.forEach((list) => list.sort((a, b) => score(b) - score(a)));

  const orderedGroups = SLICE_GROUP_ORDER.filter((g) => byGroup.has(g));
  byGroup.forEach((_, g) => {
    if (!orderedGroups.includes(g)) orderedGroups.push(g);
  });

  const picked = [];
  let round = 0;
  while (picked.length < maxSimple) {
    let addedInRound = false;
    for (let i = 0; i < orderedGroups.length && picked.length < maxSimple; i++) {
      const list = byGroup.get(orderedGroups[i]);
      if (list && round < list.length) {
        picked.push(list[round]);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }
  return picked;
}

/**
 * Deduplicates identical normalized slice labels, keeping the larger-volume mesh on each side.
 */
export function dedupeSliceCol(col) {
  return dedupeItemsByNormalizedLabel(
    col,
    (it) => it?.name || it?.key || '',
    (prev, next) => (next.vol || 0) > (prev.vol || 0)
  );
}
