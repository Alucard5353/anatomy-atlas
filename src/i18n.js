/**
 * src/i18n.js — Language constants, normalization, and gender-agreement helpers.
 * Zero circular imports; loaded as a native ES module (no build step required).
 */

export const SUPPORTED_LANGS = ['en', 'ar', 'ru', 'la', 'es'];

/**
 * Shared global laterality stripper for EN/ES/RU/AR display names (CT pills,
 * info card headings, search results, quiz choices, and lists).
 * Leave Latin anatomical names intact when calling sites opt out.
 */
export function stripLateralityGlobal(name) {
  return String(name || '')
    .replace(/\s*\(\s*(?:l|r|left|right|izq|der|л|п)\s*\)\s*/gi, ' ')
    .replace(/^(?:left|right|izquierdo|izquierda|derecho|derecha|левый|левая|левое|левые|правый|правая|правое|правые)\s+/i, '')
    .replace(/\s+(?:left|right|izquierdo|izquierda|derecho|derecha|левый|левая|левое|левые|правый|правая|правое|правые)$/i, '')
    .replace(/(?:^|\s)(?:الأيمن|الأيسر|اليمنى|اليسرى|أيمن|أيسر|يمنى|يسرى)(?=\s|$)/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export const REPRODUCTIVE_INGUINAL_OVERRIDES = {
  'superficial dorsal veins of penis': {
    ar: 'الأوردة الظهرية السطحية للقضيب',
    ru: 'поверхностные дорсальные вены полового члена',
    la: 'venae dorsales superficiales penis'
  },
  'superolateral superficial inguinal nodes': {
    ar: 'العقد اللمفاوية الإربية السطحية الوحشية العلوية',
    ru: 'верхнелатеральные поверхностные паховые лимфатические узлы',
    la: 'nodi lymphoidei inguinales superficiales superolaterales'
  },
  'superomedial superficial inguinal nodes': {
    ar: 'العقد اللمفاوية الإربية السطحية الإنسية العلوية',
    ru: 'верхнемедиальные поверхностные паховые лимфатические узлы',
    la: 'nodi lymphoidei inguinales superficiales superomediales'
  }
};

export const COURSE_TRACE_LABEL_OVERRIDES = {
  'internal acoustic meatus → stylomastoid foramen': {
    ar: 'الصماخ السمعي الباطن ← الثقبة الإبرية الخشائية',
    ru: 'Внутренний слуховой проход → Шилососцевидное отверстие'
  },
  'motor nucleus of facial nerve': {
    ar: 'النواة الحركية للعصب الوجهي',
    ru: 'двигательное ядро лицевого нерва'
  },
  'chorda tympani': {
    ar: 'حبل الطبل',
    ru: 'барабанная струна'
  },
  'right inferior suprarenal artery': {
    ar: 'الشريان الكظري السفلي الأيمن',
    ru: 'правая нижняя надпочечниковая артерия',
    la: 'arteria suprarenalis inferior dextra'
  },
  'inferior suprarenal artery': {
    ar: 'الشريان الكظري السفلي',
    ru: 'нижняя надпочечниковая артерия',
    la: 'arteria suprarenalis inferior'
  },
  'intrarenal arteries of right kidney': {
    ar: 'الشرايين داخل الكلية اليمنى',
    ru: 'внутрипочечные артерии правой почки',
    la: 'arteriae intrarenales renis dextri'
  },
  'ascending aorta': {
    ar: 'الأبهر الصاعد',
    ru: 'восходящая аорта',
    la: 'aorta ascendens',
    es: 'Aorta ascendente'
  },
  'aortic arch': {
    ar: 'قوس الأبهر',
    ru: 'дуга аорты',
    la: 'arcus aortae',
    es: 'Arco aórtico'
  },
  'arch of aorta': {
    ar: 'قوس الأبهر',
    ru: 'дуга аорты',
    la: 'arcus aortae',
    es: 'Arco aórtico'
  },
  'posterior lateral nasal branches of sphenopalatine artery': {
    ar: 'الفروع الأنفية الوحشية الخلفية للشريان الوتدي الحنكي',
    ru: 'задние латеральные носовые ветви клиновидно-нёбной артерии',
    la: 'rami nasales posteriores laterales arteriae sphenopalatinae',
    es: 'Ramas nasales posteriores laterales de la arteria esfenopalatina'
  },
  'greater palatine artery': {
    ar: 'الشريان الحنكي الكبير',
    ru: 'большая нёбная артерия',
    la: 'arteria palatina major',
    es: 'Arteria palatina mayor'
  },
  'buccal artery': {
    ar: 'الشريان الشدقي',
    ru: 'щёчная артерия',
    la: 'arteria buccalis',
    es: 'Arteria bucal'
  },
  'mylohyoid branch of inferior alveolar artery': {
    ar: 'الفرع الضرسي اللامي للشريان السنخي السفلي',
    ru: 'челюстно-подъязычная ветвь нижней альвеолярной артерии',
    la: 'ramus mylohyoideus arteriae alveolaris inferioris',
    es: 'Rama milohioidea de la arteria alveolar inferior'
  },
  'common facial vein': {
    ar: 'الوريد الوجهي المشترك',
    ru: 'общая лицевая вена',
    la: 'vena facialis communis',
    es: 'Vena facial común'
  },
  'angular vein': {
    ar: 'الوريد الزاوي',
    ru: 'угловая вена',
    la: 'vena angularis',
    es: 'Vena angular'
  }
};

export function normalizeLookupKeyForL10n(rawName) {
  return String(rawName || '')
    .replace(/\.(l|r|g)$/i, '')
    .replace(/\*+/g, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractSidePrefix(name) {
  const cleaned = normalizeLookupKeyForL10n(name);
  const m = cleaned.match(/^(Left|Right)\s+(.+)$/i);
  if (!m) return { base: cleaned, side: null };
  return { base: m[2].trim(), side: m[1].toLowerCase() };
}

export function applyRussianSidePrefix(ruName, side) {
  if (!ruName || !side) return ruName;
  if (/(?:^|[\s,(—–-])(левый|левая|левое|левые|левой|левого|слева|правый|правая|правое|правые|правой|правого|справа)(?:$|[\s,).;:])/i.test(ruName)) {
    return ruName;
  }
  const core = ruName.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
  const words = core.split(/\s+/).map((w) => w.replace(/[,;:]+$/g, ''));
  const firstWord = words[0] || '';
  const headWords = words.slice(0, 3);
  const isSingularNeutHead = (
    /(ое|ее)$/.test(firstWord) ||
    headWords.some((w) => /^(предсердие|ребро|преддверие|ядро|основание|крыло|тело|отверстие|сплетение|углубление|небо|нёбо|сухожилие|брюшко|кольцо|ушко|колено|влагалище|вещество|волокно|соединение|сочленение|пространство)$/.test(w))
  );
  const isPluralHead = (
    !isSingularNeutHead && (
      /(ые|ие)$/.test(firstWord) ||
      /^(ветви|извилины|борозды|узлы|ядра|вены|артерии|нервы|мышцы|кости|дольки|связки|пазухи|синусы|каналы)$/.test(firstWord) ||
      (headWords.length > 1 && /^(ветви|извилины|борозды|узлы|ядра|вены|артерии|нервы|мышцы|кости|дольки|связки|пазухи|синусы|каналы)$/.test(headWords[1]) && !/(ая|яя|ый|ий|ой|ое|ее)$/.test(firstWord))
    )
  );
  const isSingularFemHead = (
    /(ая|яя)$/.test(firstWord) ||
    headWords.some((w) => /^(почка|мышца|пирамида|артерия|вена|ветвь|кость|доля|долька|извилина|борозда|ножка|связка|железа|пазуха|ямка|пластинка|часть|скорлупа|склера|сумка|фасция|мембрана|перепонка|перегородка|головка|капсула|оболочка|вырезка|щель|дуга|ость|линия|поверхность|граница|челюсть|раковина|лопатка|ключица|роговица|радужка|сетчатка|конъюнктива|улитка|камера|ампула|зонула|труба|миндалина|полоска)$/.test(w))
  );

  let gender = 'm';
  if (isSingularNeutHead) gender = 'n';
  else if (isPluralHead) gender = 'p';
  else if (isSingularFemHead) gender = 'f';

  const prefix = side === 'left'
    ? (gender === 'p' ? 'левые' : gender === 'f' ? 'левая' : gender === 'n' ? 'левое' : 'левый')
    : (gender === 'p' ? 'правые' : gender === 'f' ? 'правая' : gender === 'n' ? 'правое' : 'правый');
  const firstTok = ruName.split(/\s+/)[0] || '';
  const body = /^[IVXLCDM]+$/.test(firstTok) ? ruName : `${ruName.charAt(0).toLowerCase()}${ruName.slice(1)}`;
  return `${prefix} ${body}`;
}

const TA_LANG_SLOT = { en: 0, ar: 1, ru: 2, la: 3, es: 4 };
let _canonicalTaMap = null;

export function setCanonicalTaIndex(indexObj) {
  if (!indexObj || typeof indexObj !== 'object') {
    _canonicalTaMap = null;
    return;
  }
  const map = new Map();
  const keys = Object.keys(indexObj);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const tup = indexObj[k];
    if (!Array.isArray(tup)) continue;
    map.set(k, tup);
    const low = k.toLowerCase().trim();
    if (low && !map.has(low)) map.set(low, tup);
    const enLow = String(tup[0] || '').toLowerCase().trim();
    if (enLow && !map.has(enLow)) map.set(enLow, tup);
  }
  _canonicalTaMap = map;
}

export function lookupCanonicalTaName(key, lang) {
  if (!_canonicalTaMap || !key) return '';
  const slot = TA_LANG_SLOT[lang];
  if (slot === undefined) return '';
  const tup = _canonicalTaMap.get(key) || _canonicalTaMap.get(String(key).toLowerCase().trim());
  return tup ? (tup[slot] || '') : '';
}

export function getLocalizedEntryName(entry, key, lang) {
  const canonical = lookupCanonicalTaName(key, lang);
  if (canonical) return canonical;
  if (!entry) return '';
  if (lang === 'ar') return entry.nameAr || entry.name_ar || entry.ar || '';
  if (lang === 'ru') return entry.nameRu || entry.name_ru || entry.ru || '';
  if (lang === 'es') return entry.nameEs || entry.name_es || entry.es || entry.answers?.es?.[0] || '';
  if (lang === 'la') return entry.answers?.la?.[0] || '';
  return entry.answers?.en?.[0] || key || '';
}

/**
 * Builds a single O(1) normalized Map index over parts.json entries.
 * Indexed by lowercase stripped key and every answers.en alias.
 */
export function buildPartsL10nIndex(partsObj) {
  const map = new Map();
  if (!partsObj || typeof partsObj !== 'object') return map;
  const keys = Object.keys(partsObj);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = partsObj[k];
    if (!v) continue;
    const rec = {
      ar: v.nameAr || v.name_ar || v.ar || '',
      ru: v.nameRu || v.name_ru || v.ru || '',
      es: v.nameEs || v.name_es || v.es || v.answers?.es?.[0] || '',
      la: v.answers?.la?.[0] || ''
    };
    const kBase = k.replace(/\.(l|r|g)$/i, '').toLowerCase().trim();
    if (kBase && !map.has(kBase)) map.set(kBase, rec);
    if (Array.isArray(v.answers?.en)) {
      for (let j = 0; j < v.answers.en.length; j++) {
        const alias = String(v.answers.en[j] || '').toLowerCase().trim();
        if (alias && !map.has(alias)) map.set(alias, rec);
      }
    }
  }
  return map;
}

const ES_FEMININE_HEADS = new Set([
  'arteria', 'arterias', 'vena', 'venas', 'rama', 'ramas', 'costilla', 'costillas',
  'vértebra', 'vértebras', 'clavícula', 'escápula', 'rótula', 'patela', 'tibia', 'fíbula',
  'mandíbula', 'maxila', 'fosa', 'fisura', 'cresta', 'espina', 'línea', 'lámina',
  'escotadura', 'apófisis', 'eminencia', 'tuberosidad', 'impresión', 'carilla', 'cara',
  'superficie', 'base', 'cabeza', 'cola', 'porción', 'parte', 'partes', 'división',
  'hoja', 'cúspide', 'valva', 'válvula', 'válvulas', 'glándula', 'glándulas', 'parótida',
  'amígdala', 'tonsila', 'tráquea', 'laringe', 'faringe', 'epiglotis', 'pleura',
  'membrana', 'fascia', 'cápsula', 'bolsa', 'bursa', 'vaina', 'aponeurosis',
  'córnea', 'esclera', 'esclerótica', 'iris', 'retina', 'conjuntiva', 'coroides',
  'úvea', 'pupila', 'cóclea', 'trompa', 'cavidad', 'cámara', 'aurícula', 'orejuela',
  'pared', 'capa', 'túnica', 'mucosa', 'corteza', 'médula', 'pirámide', 'columna',
  'sustancia', 'raíz', 'raíces', 'fibra', 'fibras', 'célula', 'células', 'área',
  'región', 'zona', 'banda', 'cinta', 'estría', 'estría', 'cintilla', 'comisura',
  'circunvolución', 'cisura', 'hendidura', 'lengüeta', 'úvula', 'píldora', 'piel',
  'uña', 'ceja', 'pestaña', 'oreja', 'nariz', 'boca', 'lengua', 'encía', 'encías',
  'mejilla', 'frente', 'sien', 'nuca', 'espalda', 'axila', 'ingle', 'cadera',
  'rodilla', 'pierna', 'pantorrilla', 'mano', 'muñeca', 'palma', 'planta',
  'falange', 'falanges', 'sutura', 'articulación', 'sincondrosis', 'sínfisis',
  'sindesmosis', 'vesícula', 'vejiga', 'uretra', 'vagina', 'vulva', 'trompa',
  'próstata', 'ampolla', 'papila', 'papilas', 'vellosidad', 'punta', 'ala', 'alas',
  'rama', 'concha', 'órbita', 'narina', 'coana', 'coanas', 'úlcera', 'cadena',
  'anastomosis', 'red', 'redes', 'vía', 'vías', 'cápsula', 'tira', 'tiras',
  'hojas', 'cuerdas', 'válvulas', 'células', 'unidades', 'asas', 'vueltas',
  'cisterna', 'hoz', 'tienda', 'silla', 'placa', 'placas', 'masas', 'masa',
  'muesca', 'perforación', 'fenestra', 'ventana', 'curvatura', 'curva', 'espiral',
  'cúpula', 'esfera', 'protuberancia', 'unión', 'intersección', 'decusación',
  'radiación', 'proyección', 'expansión', 'extensión', 'depresión', 'elevación',
  'prominencia', 'convexidad', 'concavidad', 'terminación', 'bifurcación',
  'trifurcación', 'confluencia', 'desembocadura', 'entrada', 'salida', 'abertura',
  'porción', 'sección', 'subdivisión', 'ramificación', 'ramificaciones',
  'colateral', 'colaterales', 'tributaria', 'tributarias', 'perforante', 'perforantes',
  'comunicante', 'comunicantes', 'arcada', 'arcadas', 'cintura', 'faja',
  'bóveda', 'corteza', 'superficies', 'paredes', 'membranas', 'fascias', 'láminas',
  'apófisis', 'fosas', 'fisuras', 'crestas', 'espinas', 'líneas', 'escotaduras',
  'suturas', 'articulaciones', 'cavidades', 'cámaras', 'glándulas', 'amígdalas',
  'tonsilas', 'fibras', 'raíces', 'cúspides', 'valvas', 'divisiones', 'porciones',
  'partes', 'circunvoluciones', 'cisuras', 'hendiduras', 'comisuras', 'vértebras',
  'costillas', 'falanges', 'túnicas', 'capas', 'bandas', 'cintas', 'estrías',
  'papilas', 'vellosidades', 'alas', 'redes', 'vías', 'asas', 'placas', 'válvulas',
  'vértebra', 'trígono', 'punta', 'cuña', 'língula', 'lúnula', 'mácuIa', 'mácula',
  'fóvea', 'papila', 'pupila', 'zónula', 'cintilla', 'tenia', 'tenias', 'haustras',
  'apéndices', 'glándula', 'vesícula', 'trompa', 'pelvis', 'cáliz', 'nefrona',
  'pirámide', 'médula', 'corteza', 'columna', 'columna', 'cápsula', 'senos',
  'cavidad', 'útero', 'vulva', 'clítoris', 'uretra', 'próstata', 'vesícula'
]);

const ES_PLURAL_EXCEPTIONS_SG = new Set([
  'apófisis', 'sínfisis', 'epífisis', 'diáfisis', 'metáfisis', 'anastomosis',
  'aponeurosis', 'sincondrosis', 'sindesmosis', 'sinartrosis', 'diartrosis',
  'pelvis', 'iris', 'epiglotis', 'glotis', 'clítoris', 'testis', 'axis', 'atlas',
  'esfenoides', 'etmoides', 'hioides', 'coroides', 'aracnoides', 'páncreas', 'tórax',
  'vérnix', 'cérvix', 'fórnix', 'hélix', 'antehélix', 'faringe', 'laringe',
  'bilis', 'dermis', 'epidermis', 'meninges', 'fórceps', 'bíceps', 'tríceps', 'cuádriceps',
  'psoas', 'dorsalis', 'sacrum', 'coccix', 'cóccix', 'vómer'
]);

export function applySpanishSidePrefix(esName, side) {
  const s = String(esName || '').trim();
  if (!s || !side) return s;
  const sideNorm = String(side).toLowerCase();
  if (sideNorm !== 'left' && sideNorm !== 'right') return s;
  // Already has a Spanish side adjective?
  if (/(?:^|[\s,(—–-])(izquierd[oa]s?|derech[oa]s?)(?:$|[\s,).;:])/i.test(s)) {
    return s;
  }

  // Strip parenthetical suffix temporarily so side agrees with the head noun
  const parenMatch = s.match(/^(.+?)(\s*\([^)]*\))$/);
  const core = parenMatch ? parenMatch[1].trim() : s;
  const parenSuffix = parenMatch ? parenMatch[2] : '';

  // Find the head noun (first word, skipping articles/leading prepositions)
  const words = core.split(/\s+/);
  let headIdx = 0;
  if (words.length > 1 && /^(el|la|los|las|de|del)$/i.test(words[0])) headIdx = 1;
  const head = (words[headIdx] || '').toLowerCase().replace(/[,;:]+$/g, '');

  const isPlural = !ES_PLURAL_EXCEPTIONS_SG.has(head) && (
    /(?:es|as|os)$/.test(head) &&
    !/(?:^|)(atlas|axis|páncreas|tórax|vómer|cóccix|bíceps|tríceps|cuádriceps|psoas|hueso|huesos)$/.test(head) &&
    (head === 'huesos' || head === 'ganglios' || head === 'nodos' || head === 'músculos' ||
      head === 'nervios' || head === 'ligamentos' || head === 'tendones' || head === 'dientes' ||
      head === 'senos' || head === 'lóbulos' || head === 'segmentos' || head === 'núcleos' ||
      head === 'surcos' || head === 'giros' || head === 'ramos' || head === 'vasos' ||
      head === 'arterias' || head === 'venas' || head === 'ramas' || head === 'costillas' ||
      head === 'vértebras' || head === 'fibras' || head === 'raíces' || head === 'falanges' ||
      head === 'partes' || head === 'divisiones' || head === 'cúspides' || head === 'valvas' ||
      head === 'válvulas' || head === 'glándulas' || head === 'suturas' || head === 'articulaciones' ||
      head === 'cámaras' || head === 'cavidades' || head === 'membranas' || head === 'fascias' ||
      head === 'láminas' || head === 'fosas' || head === 'fisuras' || head === 'crestas' ||
      head === 'espinas' || head === 'líneas' || head === 'escotaduras' || head === 'papilas' ||
      head === 'alas' || head === 'redes' || head === 'vías' || head === 'asas' ||
      head === 'placas' || head === 'túnicas' || head === 'capas' || head === 'bandas' ||
      head === 'cintas' || head === 'estrías' || head === 'cartílagos' || head === 'conductos' ||
      head === 'canales' || head === 'agujeros' || head === 'forámenes' || head === 'orificios' ||
      head === 'arcos' || head === 'troncos' || head === 'plexos' || head === 'fascículos' ||
      head === 'tractos' || head === 'cordones' || head === 'bordes' || head === 'márgenes' ||
      head === 'ángulos' || head === 'vértices' || head === 'cuerpos' || head === 'cuellos' ||
      head === 'brazos' || head === 'dedos' || head === 'hombros' || head === 'ojos' ||
      head === 'oídos' || head === 'pulmones' || head === 'riñones' || head === 'uréteres' ||
      head === 'testículos' || head === 'ovarios' || head === 'labios' || head === 'párpados' ||
      head === 'tabiques' || head === 'anillos' || head === 'recesos' || head === 'fondos' ||
      head === 'pedículos' || head === 'pedúnculos' || head === 'tubérculos' || head === 'cóndilos' ||
      head === 'epicóndilos' || head === 'trocánteres' || head === 'maléolos' || head === 'procesos' ||
      head === 'incisivos' || head === 'caninos' || head === 'premolares' || head === 'molares' ||
      head === 'metacarpianos' || head === 'metatarsianos' || head === 'carpianos' || head === 'tarsianos' ||
      head === 'espolones' || head === 'repliegues' || head === 'pliegues' || head === 'vasos')
  );

  let isFem = false;
  if (ES_FEMININE_HEADS.has(head)) {
    isFem = true;
  } else if (head === 'nervio' || head === 'nervios' || head === 'hueso' || head === 'huesos' ||
    head === 'músculo' || head === 'músculos' || head === 'ganglio' || head === 'ganglios' ||
    head === 'nodo' || head === 'nodos' || head === 'ligamento' || head === 'ligamentos' ||
    head === 'tendón' || head === 'tendones' || head === 'seno' || head === 'senos' ||
    head === 'lóbulo' || head === 'lóbulos' || head === 'segmento' || head === 'segmentos' ||
    head === 'núcleo' || head === 'núcleos' || head === 'surco' || head === 'surcos' ||
    head === 'giro' || head === 'giros' || head === 'ramo' || head === 'ramos' ||
    head === 'conducto' || head === 'conductos' || head === 'canal' || head === 'canales' ||
    head === 'agujero' || head === 'agujeros' || head === 'foramen' || head === 'forámenes' ||
    head === 'arco' || head === 'arcos' || head === 'tronco' || head === 'troncos' ||
    head === 'plexo' || head === 'plexos' || head === 'diente' || head === 'dientes' ||
    head === 'incisivo' || head === 'canino' || head === 'premolar' || head === 'molar' ||
    head === 'cuerpo' || head === 'cuello' || head === 'borde' || head === 'ángulo' ||
    head === 'tabique' || head === 'ventrículo' || head === 'cartílago' || head === 'tubérculo' ||
    head === 'cóndilo' || head === 'epicóndilo' || head === 'trocánter' || head === 'maléolo' ||
    head === 'pulmón' || head === 'riñón' || head === 'uréter' || head === 'testículo' ||
    head === 'ovario' || head === 'ojo' || head === 'oído' || head === 'labio' || head === 'párpado' ||
    head === 'pliegue' || head === 'repliegue' || head === 'receso' || head === 'fascículo' ||
    head === 'tracto' || head === 'cordón' || head === 'vientre' || head === 'anillo' ||
    head === 'orificio' || head === 'meato' || head === 'vestíbulo' || head === 'piso' ||
    head === 'techo' || head === 'hueco' || head === 'pedículo' || head === 'pedúnculo' ||
    head === 'tálamo' || head === 'hipotálamo' || head === 'globo' || head === 'cristalino' ||
    head === 'cerebro' || head === 'cerebelo' || head === 'mesencéfalo' || head === 'puente' ||
    head === 'bulbo' || head === 'acueducto' || head === 'cuerno' || head === 'asta' ||
    head === 'saco' || head === 'fondo' || head === 'apéndice' || head === 'pie' || head === 'brazo' ||
    head === 'antebrazo' || head === 'muslo' || head === 'dedo' || head === 'dedos' ||
    head === 'martillo' || head === 'yunque' || head === 'estribo' || head === 'diafragma' ||
    head === 'paladar' || head === 'esófago' || head === 'estómago' || head === 'hígado' ||
    head === 'bazo' || head === 'páncreas' || head === 'ciego' || head === 'colon' || head === 'recto' ||
    head === 'pene' || head === 'escroto' || head === 'clítoris') {
    isFem = false;
  } else if (/(?:a|as|ión|iones|dad|dades|tad|tades|tud|tudes|is)$/.test(head) &&
    !/(?:diafragma|sistema|estroma|parenquima|parénquima|quiasma|estigma|coma|drama|mapa|planeta|faringe|laringe)$/.test(head)) {
    isFem = true;
  }

  let sideAdj;
  if (sideNorm === 'left') {
    sideAdj = isPlural ? (isFem ? 'izquierdas' : 'izquierdos') : (isFem ? 'izquierda' : 'izquierdo');
  } else {
    sideAdj = isPlural ? (isFem ? 'derechas' : 'derechos') : (isFem ? 'derecha' : 'derecho');
  }

  return `${core} ${sideAdj}${parenSuffix}`;
}

const EXACT_ES_MAP = {
  // Core neurocranium / skull
  'frontal bone': 'hueso frontal',
  'occipital bone': 'hueso occipital',
  'sphenoid bone': 'hueso esfenoides',
  'ethmoid bone': 'hueso etmoides',
  'mandible': 'mandíbula',
  'vomer': 'vómer',
  'hyoid bone': 'hueso hioides',
  'parietal bone': 'hueso parietal',
  'temporal bone': 'hueso temporal',
  'maxilla': 'maxilar superior',
  'zygomatic bone': 'hueso cigomático',
  'palatine bone': 'hueso palatino',
  'nasal bone': 'hueso nasal',
  'lacrimal bone': 'hueso lagrimal',
  'inferior nasal concha': 'cornete nasal inferior',
  'inferior nasal concha bone': 'cornete nasal inferior',
  'malleus': 'martillo',
  'incus': 'yunque',
  'stapes': 'estribo',
  'atlas': 'atlas (C1)',
  'atlas (c1)': 'atlas (C1)',
  'axis': 'axis (C2)',
  'axis (c2)': 'axis (C2)',
  'sacrum': 'sacro',
  'coccyx': 'cóccix',
  'sternum': 'esternón',
  'clavicle': 'clavícula',
  'scapula': 'escápula',
  'humerus': 'húmero',
  'radius': 'radio',
  'ulna': 'cúbito',
  'femur': 'fémur',
  'tibia': 'tibia',
  'fibula': 'peroné',
  'patella': 'rótula',
  'hip bone': 'hueso coxal',
  'ilium': 'ilion',
  'ischium': 'isquion',
  'pubis': 'pubis',
  // Teeth
  'upper central incisor': 'incisivo central superior',
  'upper lateral incisor': 'incisivo lateral superior',
  'upper canine': 'canino superior',
  'upper first premolar': 'primer premolar superior',
  'upper second premolar': 'segundo premolar superior',
  'upper first molar': 'primer molar superior',
  'upper second molar': 'segundo molar superior',
  'upper third molar': 'tercer molar superior',
  'lower central incisor': 'incisivo central inferior',
  'lower lateral incisor': 'incisivo lateral inferior',
  'lower canine': 'canino inferior',
  'lower first premolar': 'primer premolar inferior',
  'lower second premolar': 'segundo premolar inferior',
  'lower first molar': 'primer molar inferior',
  'lower second molar': 'segundo molar inferior',
  'lower third molar': 'tercer molar inferior',
  // Cranial nerves & nuclei
  'olfactory nerve': 'nervio olfatorio (CN I)',
  'optic nerve': 'nervio óptico (CN II)',
  'oculomotor nerve': 'nervio oculomotor (CN III)',
  'trochlear nerve': 'nervio troclear (CN IV)',
  'trigeminal nerve': 'nervio trigémino (CN V)',
  'abducens nerve': 'nervio abducens (CN VI)',
  'facial nerve': 'nervio facial (CN VII)',
  'vestibulocochlear nerve': 'nervio vestibulococlear (CN VIII)',
  'glossopharyngeal nerve': 'nervio glosofaríngeo (CN IX)',
  'vagus nerve': 'nervio vago (CN X)',
  'accessory nerve': 'nervio accesorio (CN XI)',
  'hypoglossal nerve': 'nervio hipogloso (CN XII)',
  'ophthalmic nerve': 'nervio oftálmico (V1)',
  'maxillary nerve': 'nervio maxilar (V2)',
  'mandibular nerve': 'nervio mandibular (V3)',
  'chorda tympani': 'cuerda del tímpano',
  'motor nucleus of facial nerve': 'núcleo motor del nervio facial',
  'anterior cochlear nucleus': 'núcleo coclear anterior',
  'posterior cochlear nucleus': 'núcleo coclear posterior',
  'inferior salivatory nucleus': 'núcleo salivatorio inferior',
  'superior salivatory nucleus': 'núcleo salivatorio superior',
  'nucleus ambiguus': 'núcleo ambiguo',
  'nucleus of hypoglossal nerve': 'núcleo del nervio hipogloso',
  'posterior nucleus of vagus nerve': 'núcleo posterior del nervio vago',
  'accessory nucleus of oculomotor nerve': 'núcleo accesorio del nervio oculomotor',
  'nucleus of oculomotor nerve': 'núcleo del nervio oculomotor',
  'nucleus of abducens nerve': 'núcleo del nervio abducens',
  'nucleus of trochlear nerve': 'núcleo del nervio troclear',
  'nucleus of accessory nerve': 'núcleo del nervio accesorio',
  'motor root of trigeminal nerve': 'raíz motora del nervio trigémino',
  'sensory root of trigeminal nerve': 'raíz sensitiva del nervio trigémino',
  'mental nerve': 'nervio mentoniano',
  // Major vessels & branches
  'ascending aorta': 'aorta ascendente',
  'aortic arch': 'arco aórtico',
  'arch of aorta': 'arco aórtico',
  'descending aorta': 'aorta descendente',
  'thoracic aorta': 'aorta torácica',
  'abdominal aorta': 'aorta abdominal',
  'brachiocephalic trunk': 'tronco braquiocefálico',
  'thyrocervical trunk': 'tronco tirocervical',
  'costocervical trunk': 'tronco costocervical',
  'celiac trunk': 'tronco celíaco',
  'pulmonary trunk': 'tronco pulmonar',
  'bifurcation of pulmonary trunk': 'bifurcación del tronco pulmonar',
  'branch to angular gyrus': 'rama para el giro angular',
  'septal branches of posterior ethmoidal artery': 'ramas septales de la arteria etmoidal posterior',
  'mental branch of inferior alveolar artery': 'rama mentoniana de la arteria alveolar inferior',
  'posterior lateral nasal branches of sphenopalatine artery': 'ramas nasales posteriores laterales de la arteria esfenopalatina',
  'posterior septal branches of sphenopalatine artery': 'ramas septales posteriores de la arteria esfenopalatina',
  'greater palatine artery': 'arteria palatina mayor',
  'lesser palatine artery': 'arteria palatina menor',
  'buccal artery': 'arteria bucal',
  'mylohyoid branch of inferior alveolar artery': 'rama milohioidea de la arteria alveolar inferior',
  'common facial vein': 'vena facial común',
  'angular vein': 'vena angular',
  'angular artery': 'arteria angular',
  'cavernous sinus': 'seno cavernoso',
  'transverse sinus': 'seno transverso',
  'sigmoid sinus': 'seno sigmoideo',
  'superior sagittal sinus': 'seno sagital superior',
  'inferior sagittal sinus': 'seno sagital inferior',
  'straight sinus': 'seno recto',
  'occipital sinus': 'seno occipital',
  'confluence of sinuses': 'confluencia de los senos',
  'petrosal sinus': 'seno petroso',
  'superior petrosal sinus': 'seno petroso superior',
  'inferior petrosal sinus': 'seno petroso inferior',
  'sphenoparietal sinus': 'seno esfenoparietal',
  // Lymph nodes
  'anterior tibial node': 'ganglio linfático tibial anterior',
  'fibular node': 'ganglio linfático fibular',
  'intermediate deep inguinal node': 'ganglio linfático inguinal profundo intermedio',
  'proximal deep inguinal node': 'ganglio linfático inguinal profundo proximal',
  'distal deep inguinal node': 'ganglio linfático inguinal profundo distal',
  'inferior superficial inguinal nodes': 'ganglios linfáticos inguinales superficiales inferiores',
  'superolateral superficial inguinal nodes': 'ganglios linfáticos inguinales superficiales superolaterales',
  'superomedial superficial inguinal nodes': 'ganglios linfáticos inguinales superficiales superomediales',
  'deep popliteal nodes': 'ganglios linfáticos poplíteos profundos',
  'superficial popliteal nodes': 'ganglios linfáticos poplíteos superficiales',
  'anterior inferior jugular nodes': 'ganglios linfáticos yugulares anteriores inferiores',
  'jugulodigastric node': 'ganglio linfático yugulodigástrico',
  'jugulo-omohyoid node': 'ganglio linfático yugulo-omohioideo',
  'anterior axillary nodes': 'ganglios linfáticos axilares anteriores',
  'apical axillary nodes': 'ganglios linfáticos axilares apicales',
  'central axillary nodes': 'ganglios linfáticos axilares centrales',
  'lateral axillary nodes': 'ganglios linfáticos axilares laterales',
  'posterior axillary nodes': 'ganglios linfáticos axilares posteriores',
  'brachial nodes': 'ganglios linfáticos braquiales',
  'cubital nodes': 'ganglios linfáticos cubitales',
  'infraclavicular nodes': 'ganglios linfáticos infraclaviculares',
  'interpectoral nodes': 'ganglios linfáticos interpectorales',
  'obturator nodes': 'ganglios linfáticos obturadores',
  'inferior gluteal nodes': 'ganglios linfáticos glúteos inferiores',
  'superior gluteal nodes': 'ganglios linfáticos glúteos superiores',
  // CNS & sense organs
  'interpeduncular fossa': 'fosa interpeduncular',
  'mamillary body': 'cuerpo mamilar',
  'mammillary body': 'cuerpo mamilar',
  'transverse frontopolar gyrus and sulcus': 'giro y surco frontopolares transversos',
  'zonular fibres': 'fibras zonulares',
  'zonular fibers': 'fibras zonulares',
  'aqueduct of midbrain': 'acueducto del mesencéfalo',
  'base of peduncle': 'pie del pedúnculo cerebral',
  'pyramid of medulla oblongata': 'pirámide del bulbo raquídeo',
  'folium of vermis': 'folio del vermis',
  'lingula of cerebellum': 'língula del cerebelo',
  'nodule of vermis': 'nódulo del vermis',
  'peduncle of flocculus': 'pedúnculo del flóculo',
  'pyramis of vermis': 'pirámide del vermis',
  'tonsil of cerebellum': 'amígdala cerebelosa',
  'tuber of vermis': 'túber del vermis',
  'uvula of vermis': 'úvula del vermis',
  'wing of central lobule': 'ala del lobulillo central',
  'circular sulcus of insula': 'surco circular de la ínsula',
  'angular gyrus': 'giro angular',
  'white matter of telencephalon': 'sustancia blanca del telencéfalo',
  // Viscera & reproductive
  'superficial dorsal veins of penis': 'venas dorsales superficiales del pene',
  'deep dorsal vein of penis': 'vena dorsal profunda del pene',
  'corpus cavernosum of penis': 'cuerpo cavernoso del pene',
  'corpus spongiosum of penis': 'cuerpo esponjoso del pene',
  'deep artery of penis': 'arteria profunda del pene',
  'dorsal artery of penis': 'arteria dorsal del pene',
  'heart': 'corazón',
  'pericardium': 'pericardio',
  'trachea': 'tráquea',
  'esophagus': 'esófago',
  'oesophagus': 'esófago',
  'stomach': 'estómago',
  'liver': 'hígado',
  'gallbladder': 'vesícula biliar',
  'pancreas': 'páncreas',
  'spleen': 'bazo',
  'thymus': 'timo',
  'lobe of thymus': 'lóbulo del timo',
  'kidney': 'riñón',
  'urinary bladder': 'vejiga urinaria',
  'prostate': 'próstata',
  'uterus': 'útero',
  'ovary': 'ovario',
  'testis': 'testículo',
  'tongue': 'lengua',
  'soft palate': 'paladar blando',
  'hard palate': 'paladar duro',
  'uvula of palate': 'úvula palatina',
  'palatine tonsil': 'amígdala palatina',
  'thyroid gland': 'glándula tiroides',
  'parotid gland': 'glándula parótida',
  'submandibular gland': 'glándula submandibular',
  'sublingual gland': 'glándula sublingual',
  'lacrimal gland': 'glándula lagrimal',
  'pituitary gland': 'hipófisis',
  'pineal gland': 'glándula pineal',
  'suprarenal gland': 'glándula suprarrenal',
  'adrenal gland': 'glándula suprarrenal',
  'diaphragm': 'diafragma',
  'tendinous arch of levator ani': 'arco tendinoso del elevador del ano',
  'node of arch of azygos vein': 'ganglio linfático del arco de la vena ácigos',
  'node of ligamentum arteriosum': 'ganglio linfático del ligamento arterioso',
  'anterior belly of digastric': 'vientre anterior del músculo digástrico',
  'anterior belly of digastric muscle': 'vientre anterior del músculo digástrico',
  'posterior belly of digastric': 'vientre posterior del músculo digástrico',
  'posterior belly of digastric muscle': 'vientre posterior del músculo digástrico',
  'intermediate tendon of digastric muscle': 'tendón intermedio del músculo digástrico',
  'falx cerebri': 'hoz del cerebro',
  'tentorium cerebelli': 'tienda del cerebelo',
  'nasopharynx': 'nasofaringe',
  'oropharynx': 'orofaringe',
  'laryngopharynx': 'laringofaringe',
  'gingiva': 'encía',
  'epiglottis': 'epiglotis',
  'thyroid cartilage': 'cartílago tiroides',
  'cricoid cartilage': 'cartílago cricoides',
  'arytenoid cartilage': 'cartílago aritenoides',
  'corniculate cartilage': 'cartílago corniculado',
  'inferior leaflet of right atrioventricular valve': 'cúspide inferior de la válvula atrioventricular derecha',
  'posterior leaflet of left atrioventricular valve': 'cúspide posterior de la válvula atrioventricular izquierda',
  'septal leaflet of right atrioventricular valve': 'cúspide septal de la válvula atrioventricular derecha',
  'anterior semilunar leaflet of pulmonary valve': 'valva semilunar anterior de la válvula pulmonar',
  'semilunar leaflet of pulmonary valve': 'valva semilunar de la válvula pulmonar',
  'abdominal part of pectoralis major muscle': 'porción abdominal del músculo pectoral mayor',
  'clavicular head of pectoralis major muscle': 'porción clavicular del músculo pectoral mayor',
  'sternocostal head of pectoralis major muscle': 'porción esternocostal del músculo pectoral mayor',
  'dorsal parts of lateral intertransversarii lumborum muscles': 'partes dorsales de los músculos intertransversos laterales lumbares',
  'ventral parts of lateral intertransversarii lumborum muscles': 'partes ventrales de los músculos intertransversos laterales lumbares',
  'ganglia of sympathetic trunk': 'ganglios del tronco simpático',
  'anterior root of spinal nerve': 'raíz anterior del nervio espinal',
  'posterior root of spinal nerve': 'raíz posterior del nervio espinal',
  'inferior vein of left ventricle': 'vena inferior del ventrículo izquierdo',
  'inferior vein of left ventricle (//posterior \'\')': 'vena posterior del ventrículo izquierdo',
  'intrarenal arteries of left kidney': 'arterias intrarrenales del riñón izquierdo',
  'intrarenal arteries of right kidney': 'arterias intrarrenales del riñón derecho',
  'intrarenal veins of left kidney': 'venas intrarrenales del riñón izquierdo',
  'intrarenal veins of right kidney': 'venas intrarrenales del riñón derecho',
  // Exact phrases for commonly misordered muscles
  'superficial part of masseter': 'porción superficial del masetero',
  'deep part of masseter': 'porción profunda del masetero',
  'superior head of lateral pterygoid': 'cabeza superior del pterigoideo lateral',
  'inferior head of lateral pterygoid': 'cabeza inferior del pterigoideo lateral',
  'orbital part of orbicularis oculi': 'porción orbitaria del orbicular de los ojos',
  'palpebral part of orbicularis oculi': 'porción palpebral del orbicular de los ojos',
  'masseter': 'masetero',
  'lateral pterygoid': 'pterigoideo lateral',
  'medial pterygoid': 'pterigoideo medial',
  'orbicularis oculi': 'orbicular de los ojos',
  'lateral femoral cutaneous nerve': 'nervio cutáneo femoral lateral',
  // Forearm, hand, leg, foot muscles & bones
  'orbicularis oris': 'músculo orbicular de la boca',
  'flexor carpi radialis': 'músculo flexor radial del carpo',
  'flexor carpi ulnaris': 'músculo flexor cubital del carpo',
  'flexor digitorum superficialis': 'músculo flexor superficial de los dedos',
  'flexor digitorum profundus': 'músculo flexor profundo de los dedos',
  'flexor pollicis longus': 'músculo flexor largo del pulgar',
  'extensor carpi radialis longus': 'músculo extensor radial largo del carpo',
  'extensor carpi radialis brevis': 'músculo extensor radial corto del carpo',
  'extensor digitorum': 'músculo extensor de los dedos',
  'extensor digiti minimi': 'músculo extensor del meñique',
  'extensor carpi ulnaris': 'músculo extensor cubital del carpo',
  'abductor pollicis longus': 'músculo abductor largo del pulgar',
  'extensor pollicis brevis': 'músculo extensor corto del pulgar',
  'extensor pollicis longus': 'músculo extensor largo del pulgar',
  'extensor indicis': 'músculo extensor del índice',
  'abductor pollicis brevis': 'músculo abductor corto del pulgar',
  'flexor pollicis brevis': 'músculo flexor corto del pulgar',
  'talus': 'astrágalo',
  'calcaneus': 'calcáneo',
  'tensor fasciae latae': 'músculo tensor de la fascia lata',
  'extensor hallucis longus': 'músculo extensor largo del dedo gordo',
  'extensor digitorum longus': 'músculo extensor largo de los dedos',
  'flexor hallucis longus': 'músculo flexor largo del dedo gordo',
  'flexor digitorum longus': 'músculo flexor largo de los dedos',
  'extensor hallucis brevis': 'músculo extensor corto del dedo gordo',
  'extensor digitorum brevis': 'músculo extensor corto de los dedos',
  'abductor hallucis': 'músculo abductor del dedo gordo',
  'flexor digitorum brevis': 'músculo flexor corto de los dedos',
  // Additional TA Spanish entries
  'patellar anastomosis': 'red articular de la rodilla',
  'linea alba': 'línea alba',
  'levatores breves costarum': 'músculos elevadores cortos de las costillas',
  'levatores longi costarum': 'músculos elevadores largos de las costillas',
  'cauda equina': 'cola de caballo',
  'inferior vena cava': 'vena cava inferior',
  'superior vena cava': 'vena cava superior',
  'inferior vena cava (abdominal part)': 'vena cava inferior (porción abdominal)',
  'inferior vena cava (thoracic part)': 'vena cava inferior (porción torácica)',
  'meso-appendix': 'mesoapéndice',
  'mesocolon': 'mesocolon (peritoneal)',
  'free taenia': 'tenia libre',
  'ductus deferens': 'conducto deferente',
  'lateral patellar retinaculum': 'retináculo rotuliano lateral',
  'medial patellar retinaculum': 'retináculo rotuliano medial',
  'superior tarsus': 'tarso superior del párpado',
  'inferior tarsus': 'tarso inferior del párpado',
  'adenohypophysis': 'adenohipófisis',
  'neurohypophysis': 'neurohipófisis',
  'culmen': 'culmen del cerebelo',
  'declive': 'declive del cerebelo',
  'habenula': 'habénula',
  'posterior commissure': 'comisura posterior'
};

// Anatomical English -> Spanish phrase & word translation map (ordered for TA Spanish)
const ES_NOUN_MAP = {
  artery: 'arteria', arteries: 'arterias',
  vein: 'vena', veins: 'venas',
  nerve: 'nervio', nerves: 'nervios',
  muscle: 'músculo', muscles: 'músculos',
  bone: 'hueso', bones: 'huesos',
  ligament: 'ligamento', ligaments: 'ligamentos',
  tendon: 'tendón', tendons: 'tendones',
  cartilage: 'cartílago', cartilages: 'cartílagos',
  joint: 'articulación', joints: 'articulaciones',
  suture: 'sutura', sutures: 'suturas',
  node: 'ganglio linfático', nodes: 'ganglios linfáticos',
  ganglion: 'ganglio', ganglia: 'ganglios',
  branch: 'rama', branches: 'ramas',
  trunk: 'tronco', trunks: 'troncos',
  plexus: 'plexo',
  root: 'raíz', roots: 'raíces',
  division: 'división', divisions: 'divisiones',
  part: 'porción', parts: 'partes',
  head: 'cabeza', heads: 'cabezas',
  belly: 'vientre',
  body: 'cuerpo',
  neck: 'cuello',
  arch: 'arco', arches: 'arcos',
  duct: 'conducto', ducts: 'conductos',
  canal: 'canal', canals: 'canales',
  foramen: 'agujero', foramina: 'agujeros',
  fissure: 'fisura', fissures: 'fisuras',
  fossa: 'fosa', fossae: 'fosas',
  notch: 'escotadura', notches: 'escotaduras',
  sulcus: 'surco', sulci: 'surcos',
  gyrus: 'giro', gyri: 'giros',
  sinus: 'seno', sinuses: 'senos',
  lobe: 'lóbulo', lobes: 'lóbulos',
  lobule: 'lobulillo', lobules: 'lobulillos',
  segment: 'segmento', segments: 'segmentos',
  nucleus: 'núcleo', nuclei: 'núcleos',
  tract: 'tracto', tracts: 'tractos',
  fasciculus: 'fascículo', fasciculi: 'fascículos',
  cord: 'cordón', cords: 'cordones',
  bundle: 'haz',
  membrane: 'membrana',
  fascia: 'fascia',
  sheath: 'vaina',
  capsule: 'cápsula',
  bursa: 'bolsa serosa',
  aponeurosis: 'aponeurosis',
  valve: 'válvula', valves: 'válvulas',
  leaflet: 'cúspide', leaflets: 'cúspides',
  cusp: 'cúspide', cusps: 'cúspides',
  atrium: 'aurícula',
  ventricle: 'ventrículo',
  septum: 'tabique',
  wall: 'pared',
  floor: 'piso',
  roof: 'techo',
  cavity: 'cavidad',
  chamber: 'cámara',
  gland: 'glándula', glands: 'glándulas',
  tonsil: 'amígdala', tonsils: 'amígdalas',
  papilla: 'papila', papillae: 'papilas',
  lung: 'pulmón', lungs: 'pulmones',
  bronchus: 'bronquio', bronchi: 'bronquios',
  rib: 'costilla', ribs: 'costillas',
  vertebra: 'vértebra', vertebrae: 'vértebras',
  tooth: 'diente', teeth: 'dientes',
  incisor: 'incisivo',
  canine: 'canino',
  premolar: 'premolar',
  molar: 'molar',
  process: 'apófisis', processes: 'apófisis',
  tubercle: 'tubérculo', tubercles: 'tubérculos',
  tuberosity: 'tuberosidad',
  condyle: 'cóndilo', condyles: 'cóndilos',
  epicondyle: 'epicóndilo',
  trochanter: 'trocánter',
  malleolus: 'maléolo',
  spine: 'espina', spines: 'espinas',
  crest: 'cresta', crests: 'crestas',
  line: 'línea', lines: 'líneas',
  ridge: 'cresta',
  plate: 'lámina',
  lamina: 'lámina', laminae: 'láminas',
  wing: 'ala', wings: 'alas',
  horn: 'asta', horns: 'astas',
  border: 'borde', margin: 'borde',
  angle: 'ángulo',
  surface: 'superficie',
  base: 'base',
  apex: 'vértice',
  ring: 'anillo',
  opening: 'abertura',
  orifice: 'orificio',
  meatus: 'meato',
  vestibule: 'vestíbulo',
  fold: 'pliegue', folds: 'pliegues',
  layer: 'capa', layers: 'capas',
  fibre: 'fibra', fibres: 'fibras',
  fiber: 'fibra', fibers: 'fibras',
  peduncle: 'pedúnculo',
  pedicle: 'pedículo',
  stalk: 'tallo',
  horn: 'cuerno',
  loop: 'asa',
  network: 'red',
  plexus: 'plexo',
  recess: 'receso',
  pouch: 'fondo de saco',
  sac: 'saco',
  ampulla: 'ampolla',
  isthmus: 'istmo',
  hilum: 'hilio',
  kidney: 'riñón',
  liver: 'hígado',
  heart: 'corazón',
  brain: 'encéfalo',
  cerebellum: 'cerebelo',
  cerebrum: 'cerebro',
  midbrain: 'mesencéfalo',
  pons: 'puente',
  medulla: 'bulbo raquídeo',
  thalamus: 'tálamo',
  hypothalamus: 'hipotálamo',
  hippocampus: 'hipocampo',
  amygdala: 'amígdala',
  insula: 'ínsula',
  vermis: 'vermis',
  flocculus: 'flóculo',
  thymus: 'timo',
  spleen: 'bazo',
  pancreas: 'páncreas',
  stomach: 'estómago',
  duodenum: 'duodeno',
  jejunum: 'yeyuno',
  ileum: 'íleon',
  cecum: 'ciego',
  colon: 'colon',
  rectum: 'recto',
  appendix: 'apéndice',
  esophagus: 'esófago',
  oesophagus: 'esófago',
  pharynx: 'faringe',
  larynx: 'laringe',
  trachea: 'tráquea',
  bladder: 'vejiga',
  ureter: 'uréter',
  urethra: 'uretra',
  prostate: 'próstata',
  penis: 'pene',
  testis: 'testículo',
  epididymis: 'epidídimo',
  ovary: 'ovario',
  uterus: 'útero',
  vagina: 'vagina',
  clitoris: 'clítoris',
  eye: 'ojo',
  cornea: 'córnea',
  sclera: 'esclera',
  iris: 'iris',
  retina: 'retina',
  lens: 'cristalino',
  choroid: 'coroides',
  cochlea: 'cóclea',
  ear: 'oído',
  nose: 'nariz',
  mouth: 'boca',
  tongue: 'lengua',
  palate: 'paladar',
  lip: 'labio', lips: 'labios',
  eyelid: 'párpado', eyelids: 'párpados',
  hand: 'mano',
  foot: 'pie',
  arm: 'brazo',
  forearm: 'antebrazo',
  thigh: 'muslo',
  leg: 'pierna',
  shoulder: 'hombro',
  hip: 'cadera',
  knee: 'rodilla',
  ankle: 'tobillo',
  wrist: 'muñeca',
  elbow: 'codo',
  finger: 'dedo', fingers: 'dedos',
  toe: 'dedo del pie', toes: 'dedos del pie',
  thumb: 'pulgar',
  pelvis: 'pelvis',
  thorax: 'tórax',
  abdomen: 'abdomen',
  skull: 'cráneo',
  orbit: 'órbita',
  concha: 'cornete',
  phalanx: 'falange', phalanges: 'falanges',
  metacarpal: 'metacarpiano', metacarpals: 'metacarpianos',
  metatarsal: 'metatarsiano', metatarsals: 'metatarsianos',
  tarsal: 'tarsiano',
  carpal: 'carpiano',
  peritoneum: 'peritoneo',
  omentum: 'epiplón',
  mesentery: 'mesenterio',
  mesocolon: 'mesocolon',
  pericardium: 'pericardio',
  pleura: 'pleura',
  diaphragm: 'diafragma',
  skin: 'piel',
  matter: 'sustancia',
  aorta: 'aorta',
  venae: 'venas',
  arteriae: 'arterias'
};

const ES_ADJ_MAP = {
  anterior: ['anterior', 'anterior', 'anteriores', 'anteriores'],
  posterior: ['posterior', 'posterior', 'posteriores', 'posteriores'],
  superior: ['superior', 'superior', 'superiores', 'superiores'],
  inferior: ['inferior', 'inferior', 'inferiores', 'inferiores'],
  medial: ['medial', 'medial', 'mediales', 'mediales'],
  lateral: ['lateral', 'lateral', 'laterales', 'laterales'],
  internal: ['interno', 'interna', 'internos', 'internas'],
  external: ['externo', 'externa', 'externos', 'externas'],
  superficial: ['superficial', 'superficial', 'superficiales', 'superficiales'],
  deep: ['profundo', 'profunda', 'profundos', 'profundas'],
  proximal: ['proximal', 'proximal', 'proximales', 'proximales'],
  distal: ['distal', 'distal', 'distales', 'distales'],
  middle: ['medio', 'media', 'medios', 'medias'],
  central: ['central', 'central', 'centrales', 'centrales'],
  common: ['común', 'común', 'comunes', 'comunes'],
  proper: ['propio', 'propia', 'propios', 'propias'],
  main: ['principal', 'principal', 'principales', 'principales'],
  ascending: ['ascendente', 'ascendente', 'ascendentes', 'ascendentes'],
  descending: ['descendente', 'descendente', 'descendentes', 'descendentes'],
  transverse: ['transverso', 'transversa', 'transversos', 'transversas'],
  longitudinal: ['longitudinal', 'longitudinal', 'longitudinales', 'longitudinales'],
  oblique: ['oblicuo', 'oblicua', 'oblicuos', 'oblicuas'],
  straight: ['recto', 'recta', 'rectos', 'rectas'],
  circular: ['circular', 'circular', 'circulares', 'circulares'],
  dorsal: ['dorsal', 'dorsal', 'dorsales', 'dorsales'],
  ventral: ['ventral', 'ventral', 'ventrales', 'ventrales'],
  palmar: ['palmar', 'palmar', 'palmares', 'palmares'],
  plantar: ['plantar', 'plantar', 'plantares', 'plantares'],
  cranial: ['craneal', 'craneal', 'craneales', 'craneales'],
  caudal: ['caudal', 'caudal', 'caudales', 'caudales'],
  rostral: ['rostral', 'rostral', 'rostrales', 'rostrales'],
  apical: ['apical', 'apical', 'apicales', 'apicales'],
  basal: ['basal', 'basal', 'basales', 'basales'],
  lobar: ['lobar', 'lobar', 'lobares', 'lobares'],
  segmental: ['segmentario', 'segmentaria', 'segmentarios', 'segmentarias'],
  interlobar: ['interlobar', 'interlobar', 'interlobares', 'interlobares'],
  interlobular: ['interlobulillar', 'interlobulillar', 'interlobulillares', 'interlobulillares'],
  intrarenal: ['intrarrenal', 'intrarrenal', 'intrarrenales', 'intrarrenales'],
  renal: ['renal', 'renal', 'renales', 'renales'],
  hepatic: ['hepático', 'hepática', 'hepáticos', 'hepáticas'],
  splenic: ['esplénico', 'esplénica', 'esplénicos', 'esplénicas'],
  gastric: ['gástrico', 'gástrica', 'gástricos', 'gástricas'],
  colic: ['cólico', 'cólica', 'cólicos', 'cólicas'],
  mesenteric: ['mesentérico', 'mesentérica', 'mesentéricos', 'mesentéricas'],
  pancreatic: ['pancreático', 'pancreática', 'pancreáticos', 'pancreáticas'],
  duodenal: ['duodenal', 'duodenal', 'duodenales', 'duodenales'],
  ileal: ['ileal', 'ileal', 'ileales', 'ileales'],
  jejunal: ['yeyunal', 'yeyunal', 'yeyunales', 'yeyunales'],
  rectal: ['rectal', 'rectal', 'rectales', 'rectales'],
  cystic: ['cístico', 'cística', 'císticos', 'císticas'],
  biliary: ['biliar', 'biliar', 'biliares', 'biliares'],
  pulmonary: ['pulmonar', 'pulmonar', 'pulmonares', 'pulmonares'],
  bronchial: ['bronquial', 'bronquial', 'bronquiales', 'bronquiales'],
  tracheal: ['traqueal', 'traqueal', 'traqueales', 'traqueales'],
  pleural: ['pleural', 'pleural', 'pleurales', 'pleurales'],
  cardiac: ['cardíaco', 'cardíaca', 'cardíacos', 'cardíacas'],
  coronary: ['coronario', 'coronaria', 'coronarios', 'coronarias'],
  aortic: ['aórtico', 'aórtica', 'aórticos', 'aórticas'],
  pericardial: ['pericárdico', 'pericárdica', 'pericárdicos', 'pericárdicas'],
  atrial: ['auricular', 'auricular', 'auriculares', 'auriculares'],
  ventricular: ['ventricular', 'ventricular', 'ventriculares', 'ventriculares'],
  atrioventricular: ['atrioventricular', 'atrioventricular', 'atrioventriculares', 'atrioventriculares'],
  semilunar: ['semilunar', 'semilunar', 'semilunares', 'semilunares'],
  septal: ['septal', 'septal', 'septales', 'septales'],
  interventricular: ['interventricular', 'interventricular', 'interventriculares', 'interventriculares'],
  interatrial: ['interauricular', 'interauricular', 'interauriculares', 'interauriculares'],
  papillary: ['papilar', 'papilar', 'papilares', 'papilares'],
  frontal: ['frontal', 'frontal', 'frontales', 'frontales'],
  parietal: ['parietal', 'parietal', 'parietales', 'parietales'],
  temporal: ['temporal', 'temporal', 'temporales', 'temporales'],
  occipital: ['occipital', 'occipital', 'occipitales', 'occipitales'],
  sphenoid: ['esfenoidal', 'esfenoidal', 'esfenoidales', 'esfenoidales'],
  sphenoidal: ['esfenoidal', 'esfenoidal', 'esfenoidales', 'esfenoidales'],
  ethmoid: ['etmoidal', 'etmoidal', 'etmoidales', 'etmoidales'],
  ethmoidal: ['etmoidal', 'etmoidal', 'etmoidales', 'etmoidales'],
  nasal: ['nasal', 'nasal', 'nasales', 'nasales'],
  lacrimal: ['lagrimal', 'lagrimal', 'lagrimales', 'lagrimales'],
  orbital: ['orbitario', 'orbitaria', 'orbitarios', 'orbitarias'],
  ophthalmic: ['oftálmico', 'oftálmica', 'oftálmicos', 'oftálmicas'],
  optic: ['óptico', 'óptica', 'ópticos', 'ópticas'],
  maxillary: ['maxilar', 'maxilar', 'maxilares', 'maxilares'],
  mandibular: ['mandibular', 'mandibular', 'mandibulares', 'mandibulares'],
  zygomatic: ['cigomático', 'cigomática', 'cigomáticos', 'cigomáticas'],
  palatine: ['palatino', 'palatina', 'palatinos', 'palatinas'],
  pterygoid: ['pterigoideo', 'pterigoidea', 'pterigoideos', 'pterigoideas'],
  sphenopalatine: ['esfenopalatino', 'esfenopalatina', 'esfenopalatinos', 'esfenopalatinas'],
  infraorbital: ['infraorbitario', 'infraorbitaria', 'infraorbitarios', 'infraorbitarias'],
  supraorbital: ['supraorbitario', 'supraorbitaria', 'supraorbitarios', 'supraorbitarias'],
  supratrochlear: ['supratroclear', 'supratroclear', 'supratrocleares', 'supratrocleares'],
  infratrochlear: ['infratroclear', 'infratroclear', 'infratrocleares', 'infratrocleares'],
  mental: ['mentoniano', 'mentoniana', 'mentonianos', 'mentonianas'],
  alveolar: ['alveolar', 'alveolar', 'alveolares', 'alveolares'],
  lingual: ['lingual', 'lingual', 'linguales', 'linguales'],
  sublingual: ['sublingual', 'sublingual', 'sublinguales', 'sublinguales'],
  submandibular: ['submandibular', 'submandibular', 'submandibulares', 'submandibulares'],
  submental: ['submentoniano', 'submentoniana', 'submentonianos', 'submentonianas'],
  facial: ['facial', 'facial', 'faciales', 'faciales'],
  buccal: ['bucal', 'bucal', 'bucales', 'bucales'],
  labial: ['labial', 'labial', 'labiales', 'labiales'],
  angular: ['angular', 'angular', 'angulares', 'angulares'],
  auricular: ['auricular', 'auricular', 'auriculares', 'auriculares'],
  parotid: ['parotídeo', 'parotídea', 'parotídeos', 'parotídeas'],
  mastoid: ['mastoideo', 'mastoidea', 'mastoideos', 'mastoideas'],
  styloid: ['estiloideo', 'estiloidea', 'estiloideos', 'estiloideas'],
  stylomastoid: ['estilomastoideo', 'estilomastoidea', 'estilomastoideos', 'estilomastoideas'],
  tympanic: ['timpánico', 'timpánica', 'timpánicos', 'timpánicas'],
  pharyngeal: ['faríngeo', 'faríngea', 'faríngeos', 'faríngeas'],
  laryngeal: ['laríngeo', 'laríngea', 'laríngeos', 'laríngeas'],
  thyroid: ['tiroideo', 'tiroidea', 'tiroideos', 'tiroideas'],
  parathyroid: ['paratiroideo', 'paratiroidea', 'paratiroideos', 'paratiroideas'],
  cricoid: ['cricoideo', 'cricoidea', 'cricoideos', 'cricoideas'],
  cricothyroid: ['cricotiroideo', 'cricotiroidea', 'cricotiroideos', 'cricotiroideas'],
  hyoid: ['hioideo', 'hioidea', 'hioideos', 'hioideas'],
  mylohyoid: ['milohioideo', 'milohioidea', 'milohioideos', 'milohioideas'],
  carotid: ['carotídeo', 'carotídea', 'carotídeos', 'carotídeas'],
  jugular: ['yugular', 'yugular', 'yugulares', 'yugulares'],
  retromandibular: ['retromandibular', 'retromandibular', 'retromandibulares', 'retromandibulares'],
  meningeal: ['meníngeo', 'meníngea', 'meníngeos', 'meníngeas'],
  cerebral: ['cerebral', 'cerebral', 'cerebrales', 'cerebrales'],
  cerebellar: ['cerebeloso', 'cerebelosa', 'cerebelosos', 'cerebelosas'],
  pontine: ['pontino', 'pontina', 'pontinos', 'pontinas'],
  basilar: ['basilar', 'basilar', 'basilares', 'basilares'],
  vertebral: ['vertebral', 'vertebral', 'vertebrales', 'vertebrales'],
  spinal: ['espinal', 'espinal', 'espinales', 'espinales'],
  cervical: ['cervical', 'cervical', 'cervicales', 'cervicales'],
  thoracic: ['torácico', 'torácica', 'torácicos', 'torácicas'],
  lumbar: ['lumbar', 'lumbar', 'lumbares', 'lumbares'],
  sacral: ['sacro', 'sacra', 'sacros', 'sacras'],
  coccygeal: ['coccígeo', 'coccígea', 'coccígeos', 'coccígeas'],
  subclavian: ['subclavio', 'subclavia', 'subclavios', 'subclavias'],
  axillary: ['axilar', 'axilar', 'axilares', 'axilares'],
  brachial: ['braquial', 'braquial', 'braquiales', 'braquiales'],
  brachiocephalic: ['braquiocefálico', 'braquiocefálica', 'braquiocefálicos', 'braquiocefálicas'],
  radial: ['radial', 'radial', 'radiales', 'radiales'],
  ulnar: ['cubital', 'cubital', 'cubitales', 'cubitales'],
  cubital: ['cubital', 'cubital', 'cubitales', 'cubitales'],
  palmar: ['palmar', 'palmar', 'palmares', 'palmares'],
  digital: ['digital', 'digital', 'digitales', 'digitales'],
  interosseous: ['interóseo', 'interósea', 'interóseos', 'interóseas'],
  intercostal: ['intercostal', 'intercostal', 'intercostales', 'intercostales'],
  subcostal: ['subcostal', 'subcostal', 'subcostales', 'subcostales'],
  costal: ['costal', 'costal', 'costales', 'costales'],
  pectoral: ['pectoral', 'pectoral', 'pectorales', 'pectorales'],
  interpectoral: ['interpectoral', 'interpectoral', 'interpectorales', 'interpectorales'],
  scapular: ['escapular', 'escapular', 'escapulares', 'escapulares'],
  suprascapular: ['supraescapular', 'supraescapular', 'supraescapulares', 'supraescapulares'],
  subscapular: ['subescapular', 'subescapular', 'subescapulares', 'subescapulares'],
  clavicular: ['clavicular', 'clavicular', 'claviculares', 'claviculares'],
  infraclavicular: ['infraclavicular', 'infraclavicular', 'infraclaviculares', 'infraclaviculares'],
  supraclavicular: ['supraclavicular', 'supraclavicular', 'supraclaviculares', 'supraclaviculares'],
  abdominal: ['abdominal', 'abdominal', 'abdominales', 'abdominales'],
  epigastric: ['epigástrico', 'epigástrica', 'epigástricos', 'epigástricas'],
  phrenic: ['frénico', 'frénica', 'frénicos', 'frénicas'],
  suprarenal: ['suprarrenal', 'suprarrenal', 'suprarrenales', 'suprarrenales'],
  adrenal: ['suprarrenal', 'suprarrenal', 'suprarrenales', 'suprarrenales'],
  testicular: ['testicular', 'testicular', 'testiculares', 'testiculares'],
  ovarian: ['ovárico', 'ovárica', 'ováricos', 'ováricas'],
  uterine: ['uterino', 'uterina', 'uterinos', 'uterinas'],
  vaginal: ['vaginal', 'vaginal', 'vaginales', 'vaginales'],
  pelvic: ['pélvico', 'pélvica', 'pélvicos', 'pélvicas'],
  iliac: ['ilíaco', 'ilíaca', 'ilíacos', 'ilíacas'],
  gluteal: ['glúteo', 'glútea', 'glúteos', 'glúteas'],
  obturator: ['obturador', 'obturadora', 'obturadores', 'obturadoras'],
  pudendal: ['pudendo', 'pudenda', 'pudendos', 'pudendas'],
  perineal: ['perineal', 'perineal', 'perineales', 'perineales'],
  inguinal: ['inguinal', 'inguinal', 'inguinales', 'inguinales'],
  femoral: ['femoral', 'femoral', 'femorales', 'femorales'],
  popliteal: ['poplíteo', 'poplítea', 'poplíteos', 'poplíteas'],
  tibial: ['tibial', 'tibial', 'tibiales', 'tibiales'],
  fibular: ['fibular', 'fibular', 'fibulares', 'fibulares'],
  peroneal: ['peroneo', 'peronea', 'peroneos', 'peroneas'],
  saphenous: ['safeno', 'safena', 'safenos', 'safenas'],
  sural: ['sural', 'sural', 'surales', 'surales'],
  plantar: ['plantar', 'plantar', 'plantares', 'plantares'],
  greater: ['mayor', 'mayor', 'mayores', 'mayores'],
  great: ['mayor', 'mayor', 'mayores', 'mayores'],
  lesser: ['menor', 'menor', 'menores', 'menores'],
  major: ['mayor', 'mayor', 'mayores', 'mayores'],
  minor: ['menor', 'menor', 'menores', 'menores'],
  long: ['largo', 'larga', 'largos', 'largas'],
  short: ['corto', 'corta', 'cortos', 'cortas'],
  small: ['pequeño', 'pequeña', 'pequeños', 'pequeñas'],
  large: ['grande', 'grande', 'grandes', 'grandes'],
  broad: ['ancho', 'ancha', 'anchos', 'anchas'],
  deep: ['profundo', 'profunda', 'profundos', 'profundas'],
  superficial: ['superficial', 'superficial', 'superficiales', 'superficiales'],
  external: ['externo', 'externa', 'externos', 'externas'],
  internal: ['interno', 'interna', 'internos', 'internas'],
  accessory: ['accesorio', 'accesoria', 'accesorios', 'accesorias'],
  motor: ['motor', 'motora', 'motores', 'motoras'],
  sensory: ['sensitivo', 'sensitiva', 'sensitivos', 'sensitivas'],
  autonomic: ['autónomo', 'autónoma', 'autónomos', 'autónomas'],
  sympathetic: ['simpático', 'simpática', 'simpáticos', 'simpáticas'],
  parasympathetic: ['parasimpático', 'parasimpática', 'parasimpáticos', 'parasimpáticas'],
  visceral: ['visceral', 'visceral', 'viscerales', 'viscerales'],
  cutaneous: ['cutáneo', 'cutánea', 'cutáneos', 'cutáneas'],
  muscular: ['muscular', 'muscular', 'musculares', 'musculares'],
  articular: ['articular', 'articular', 'articulares', 'articulares'],
  nutrient: ['nutricio', 'nutricia', 'nutricios', 'nutricias'],
  perforating: ['perforante', 'perforante', 'perforantes', 'perforantes'],
  communicating: ['comunicante', 'comunicante', 'comunicantes', 'comunicantes'],
  recurrent: ['recurrente', 'recurrente', 'recurrentes', 'recurrentes'],
  circumflex: ['circunflejo', 'circunfleja', 'circunflejos', 'circunflejas'],
  collateral: ['colateral', 'colateral', 'colaterales', 'colaterales'],
  terminal: ['terminal', 'terminal', 'terminales', 'terminales'],
  lingular: ['lingular', 'lingular', 'lingulares', 'lingulares'],
  apicoposterior: ['apicoposterior', 'apicoposterior', 'apicoposteriores', 'apicoposteriores'],
  anteromedial: ['anteromedial', 'anteromedial', 'anteromediales', 'anteromediales'],
  posteromedial: ['posteromedial', 'posteromedial', 'posteromediales', 'posteromediales'],
  anterolateral: ['anterolateral', 'anterolateral', 'anterolaterales', 'anterolaterales'],
  posterolateral: ['posterolateral', 'posterolateral', 'posterolaterales', 'posterolaterales'],
  superolateral: ['superolateral', 'superolateral', 'superolaterales', 'superolaterales'],
  superomedial: ['superomedial', 'superomedial', 'superomediales', 'superomediales'],
  inferolateral: ['inferolateral', 'inferolateral', 'inferolaterales', 'inferolaterales'],
  inferomedial: ['inferomedial', 'inferomedial', 'inferomediales', 'inferomediales'],
  orbital: ['orbitario', 'orbitaria', 'orbitarios', 'orbitarias'],
  opercular: ['opercular', 'opercular', 'operculares', 'operculares'],
  triangular: ['triangular', 'triangular', 'triangulares', 'triangulares'],
  insular: ['insular', 'insular', 'insulares', 'insulares'],
  precentral: ['precentral', 'precentral', 'precentrales', 'precentrales'],
  postcentral: ['postcentral', 'postcentral', 'postcentrales', 'postcentrales'],
  prefrontal: ['prefrontal', 'prefrontal', 'prefrontales', 'prefrontales'],
  orbitofrontal: ['orbitofrontal', 'orbitofrontal', 'orbitofrontales', 'orbitofrontales'],
  callosomarginal: ['callosomarginal', 'callosomarginal', 'callosomarginales', 'callosomarginales'],
  supramarginal: ['supramarginal', 'supramarginal', 'supramarginales', 'supramarginales'],
  left: ['izquierdo', 'izquierda', 'izquierdos', 'izquierdas'],
  right: ['derecho', 'derecha', 'derechos', 'derechas'],
  upper: ['superior', 'superior', 'superiores', 'superiores'],
  lower: ['inferior', 'inferior', 'inferiores', 'inferiores'],
  first: ['primero', 'primera', 'primeros', 'primeras'],
  second: ['segundo', 'segunda', 'segundos', 'segundas'],
  third: ['tercero', 'tercera', 'terceros', 'terceras'],
  fourth: ['cuarto', 'cuarta', 'cuartos', 'cuartas'],
  fifth: ['quinto', 'quinta', 'quintos', 'quintas'],
  sixth: ['sexto', 'sexta', 'sextos', 'sextas'],
  seventh: ['séptimo', 'séptima', 'séptimos', 'séptimas'],
  eighth: ['octavo', 'octava', 'octavos', 'octavas'],
  ninth: ['noveno', 'novena', 'novenos', 'novenas'],
  tenth: ['décimo', 'décima', 'décimos', 'décimas'],
  eleventh: ['undécimo', 'undécima', 'undécimos', 'undécimas'],
  twelfth: ['duodécimo', 'duodécima', 'duodécimos', 'duodécimas'],
  intermediate: ['intermedio', 'intermedia', 'intermedios', 'intermedias'],
  tendinous: ['tendinoso', 'tendinosa', 'tendinosos', 'tendinosas'],
  sternocostal: ['esternocostal', 'esternocostal', 'esternocostales', 'esternocostales'],
  sternocleidomastoid: ['esternocleidomastoideo', 'esternocleidomastoidea', 'esternocleidomastoideos', 'esternocleidomastoideas'],
  omohyoid: ['omohioideo', 'omohioidea', 'omohioideos', 'omohioideas'],
  sternohyoid: ['esternohioideo', 'esternohioidea', 'esternohioideos', 'esternohioideas'],
  thyrohyoid: ['tirohioideo', 'tirohioidea', 'tirohioideos', 'tirohioideas'],
  geniohyoid: ['geniohioideo', 'geniohioidea', 'geniohioideos', 'geniohioideas'],
  genioglossus: ['geniogloso', 'genioglosa', 'genioglosos', 'genioglosas'],
  hyoglossus: ['hiogloso', 'hioglosa', 'hioglosos', 'hioglosas'],
  styloglossus: ['estilogloso', 'estiloglosa', 'estiloglosos', 'estiloglosas'],
  white: ['blanco', 'blanca', 'blancos', 'blancas'],
  gray: ['gris', 'gris', 'grises', 'grises'],
  grey: ['gris', 'gris', 'grises', 'grises'],
  hard: ['duro', 'dura', 'duros', 'duras'],
  soft: ['blando', 'blanda', 'blandos', 'blandas'],
  cochlear: ['coclear', 'coclear', 'cocleares', 'cocleares'],
  vestibular: ['vestibular', 'vestibular', 'vestibulares', 'vestibulares'],
  salivatory: ['salivatorio', 'salivatoria', 'salivatorios', 'salivatorias'],
  median: ['mediano', 'mediana', 'medianos', 'medianas'],
  radial: ['radial', 'radial', 'radiales', 'radiales'],
  ulnar: ['cubital', 'cubital', 'cubitales', 'cubitales'],
  azygos: ['ácigos', 'ácigos', 'ácigos', 'ácigos'],
  hemiazygos: ['hemiácigos', 'hemiácigos', 'hemiácigos', 'hemiácigos'],
  portal: ['portal', 'portal', 'portales', 'portales'],
  caval: ['cava', 'cava', 'cavas', 'cavas'],
  lymphatic: ['linfático', 'linfática', 'linfáticos', 'linfáticas'],
  lymphoid: ['linfoide', 'linfoide', 'linfoides', 'linfoides'],
  bronchopulmonary: ['broncopulmonar', 'broncopulmonar', 'broncopulmonares', 'broncopulmonares'],
  esophageal: ['esofágico', 'esofágica', 'esofágicos', 'esofágicas'],
  oesophageal: ['esofágico', 'esofágica', 'esofágicos', 'esofágicas'],
  mediastinal: ['mediastínico', 'mediastínica', 'mediastínicos', 'mediastínicas'],
  paravertebral: ['paravertebral', 'paravertebral', 'paravertebrales', 'paravertebrales'],
  prevertebral: ['prevertebral', 'prevertebral', 'prevertebrales', 'prevertebrales'],
  suboccipital: ['suboccipital', 'suboccipital', 'suboccipitales', 'suboccipitales'],
  atlantoaxial: ['atlantoaxial', 'atlantoaxial', 'atlantoaxiales', 'atlantoaxiales'],
  atlantooccipital: ['atlantooccipital', 'atlantooccipital', 'atlantooccipitales', 'atlantooccipitales'],
  sacroiliac: ['sacroilíaco', 'sacroilíaca', 'sacroilíacos', 'sacroilíacas'],
  acromioclavicular: ['acromioclavicular', 'acromioclavicular', 'acromioclaviculares', 'acromioclaviculares'],
  sternoclavicular: ['esternoclavicular', 'esternoclavicular', 'esternoclaviculares', 'esternoclaviculares'],
  glenohumeral: ['glenohumeral', 'glenohumeral', 'glenohumerales', 'glenohumerales'],
  temporomandibular: ['temporomandibular', 'temporomandibular', 'temporomandibulares', 'temporomandibulares'],
  nasolabial: ['nasolabial', 'nasolabial', 'nasolabiales', 'nasolabiales'],
  ethmoidal: ['etmoidal', 'etmoidal', 'etmoidales', 'etmoidales'],
  sphenoidal: ['esfenoidal', 'esfenoidal', 'esfenoidales', 'esfenoidales'],
  ciliary: ['ciliar', 'ciliar', 'ciliares', 'ciliares'],
  choroidal: ['coroideo', 'coroidea', 'coroideos', 'coroideas'],
  retinal: ['retiniano', 'retiniana', 'retinianos', 'retinianas'],
  scleral: ['escleral', 'escleral', 'esclerales', 'esclerales'],
  corneal: ['corneal', 'corneal', 'corneales', 'corneales'],
  zonular: ['zonular', 'zonular', 'zonulares', 'zonulares'],
  tricuspid: ['tricúspide', 'tricúspide', 'tricúspides', 'tricúspides'],
  mitral: ['mitral', 'mitral', 'mitrales', 'mitrales'],
  sigmoid: ['sigmoideo', 'sigmoidea', 'sigmoideos', 'sigmoideas'],
  umbilical: ['umbilical', 'umbilical', 'umbilicales', 'umbilicales'],
  vesical: ['vesical', 'vesical', 'vesicales', 'vesicales'],
  urethral: ['uretral', 'uretral', 'uretrales', 'uretrales'],
  ureteral: ['ureteral', 'ureteral', 'ureterales', 'ureterales'],
  cremasteric: ['cremastérico', 'cremastérica', 'cremastéricos', 'cremastéricas'],
  deferential: ['deferencial', 'deferencial', 'deferenciales', 'deferenciales'],
  scrotal: ['escrotal', 'escrotal', 'escrotales', 'escrotales'],
  clitoral: ['clitorídeo', 'clitorídea', 'clitorídeos', 'clitorídeas'],
  penile: ['peneano', 'peneana', 'peneanos', 'peneanas'],
  peritoneal: ['peritoneal', 'peritoneal', 'peritoneales', 'peritoneales'],
  omental: ['epiploico', 'epiploica', 'epiploicos', 'epiploicas'],
  mesocolic: ['mesocólico', 'mesocólica', 'mesocólicos', 'mesocólicas'],
  appendicular: ['apendicular', 'apendicular', 'apendiculares', 'apendiculares'],
  cecal: ['cecal', 'cecal', 'cecales', 'cecales'],
  gastroepiploic: ['gastroepiploico', 'gastroepiploica', 'gastroepiploicos', 'gastroepiploicas'],
  gastroomental: ['gastroepiploico', 'gastroepiploica', 'gastroepiploicos', 'gastroepiploicas'],
  gastroduodenal: ['gastroduodenal', 'gastroduodenal', 'gastroduodenales', 'gastroduodenales'],
  pancreaticoduodenal: ['pancreaticoduodenal', 'pancreaticoduodenal', 'pancreaticoduodenales', 'pancreaticoduodenales'],
  hepatoduodenal: ['hepatoduodenal', 'hepatoduodenal', 'hepatoduodenales', 'hepatoduodenales'],
  gastrosplenic: ['gastroesplénico', 'gastroesplénica', 'gastroesplénicos', 'gastroesplénicas'],
  splenorenal: ['esplenorrenal', 'esplenorrenal', 'esplenorrenales', 'esplenorrenales'],
  subphrenic: ['subfrénico', 'subfrénica', 'subfrénicos', 'subfrénicas'],
  musculophrenic: ['musculofrénico', 'musculofrénica', 'musculofrénicos', 'musculofrénicas'],
  pericardiacophrenic: ['pericardiofrénico', 'pericardiofrénica', 'pericardiofrénicos', 'pericardiofrénicas'],
  thoracodorsal: ['toracodorsal', 'toracodorsal', 'toracodorsales', 'toracodorsales'],
  thoracoacromial: ['toracoacromial', 'toracoacromial', 'toracoacromiales', 'toracoacromiales'],
  subclavian: ['subclavio', 'subclavia', 'subclavios', 'subclavias'],
  suprascapular: ['supraescapular', 'supraescapular', 'supraescapulares', 'supraescapulares'],
  circumflex: ['circunflejo', 'circunfleja', 'circunflejos', 'circunflejas'],
  genicular: ['genicular', 'genicular', 'geniculares', 'geniculares'],
  profunda: ['profundo', 'profunda', 'profundos', 'profundas'],
  malleolar: ['maleolar', 'maleolar', 'maleolares', 'maleolares'],
  calcaneal: ['calcáneo', 'calcánea', 'calcáneos', 'calcáneas'],
  tarsal: ['tarsiano', 'tarsiana', 'tarsianos', 'tarsianas'],
  metatarsal: ['metatarsiano', 'metatarsiana', 'metatarsianos', 'metatarsianas'],
  carpal: ['carpiano', 'carpiana', 'carpianos', 'carpianas'],
  metacarpal: ['metacarpiano', 'metacarpiana', 'metacarpianos', 'metacarpianas'],
  thenar: ['tenar', 'tenar', 'tenares', 'tenares'],
  hypothenar: ['hipotenar', 'hipotenar', 'hipotenares', 'hipotenares'],
  glenoid: ['glenoideo', 'glenoidea', 'glenoideos', 'glenoideas'],
  acromial: ['acromial', 'acromial', 'acromiales', 'acromiales'],
  coracoid: ['coracoideo', 'coracoidea', 'coracoideos', 'coracoideas'],
  deltoid: ['deltoideo', 'deltoidea', 'deltoideos', 'deltoideas'],
  trapezius: ['trapecio', 'trapecio', 'trapecios', 'trapecios'],
  biceps: ['bíceps', 'bíceps', 'bíceps', 'bíceps'],
  triceps: ['tríceps', 'tríceps', 'tríceps', 'tríceps'],
  quadriceps: ['cuádriceps', 'cuádriceps', 'cuádriceps', 'cuádriceps'],
  latissimus: ['dorsal ancho', 'dorsal ancho', 'dorsales anchos', 'dorsales anchos'],
  serratus: ['serrato', 'serrata', 'serratos', 'serratas'],
  rhomboid: ['romboides', 'romboides', 'romboides', 'romboides'],
  levator: ['elevador', 'elevadora', 'elevadores', 'elevadoras'],
  depressor: ['depresor', 'depresora', 'depresores', 'depresoras'],
  flexor: ['flexor', 'flexora', 'flexores', 'flexoras'],
  extensor: ['extensor', 'extensora', 'extensores', 'extensoras'],
  abductor: ['abductor', 'abductora', 'abductores', 'abductoras'],
  adductor: ['aductor', 'aductora', 'aductores', 'adductoras'],
  pronator: ['pronador', 'pronadora', 'pronadores', 'pronadoras'],
  supinator: ['supinador', 'supinadora', 'supinadores', 'supinadoras'],
  rotator: ['rotador', 'rotadora', 'rotadores', 'rotadoras'],
  tensor: ['tensor', 'tensora', 'tensores', 'tensoras'],
  sphincter: ['esfínter', 'esfínter', 'esfínteres', 'esfínteres'],
  constrictor: ['constrictor', 'constrictora', 'constrictores', 'constrictoras'],
  dilator: ['dilatador', 'dilatadora', 'dilatadores', 'dilatadoras'],
  masseter: ['masetero', 'masetero', 'maseteros', 'maseteros'],
  buccinator: ['buccinador', 'buccinador', 'buccinadores', 'buccinadores'],
  digastric: ['digástrico', 'digástrica', 'digástricos', 'digástricas'],
  platysma: ['platisma', 'platisma', 'platismas', 'platismas'],
  scalene: ['escaleno', 'escalena', 'escalenos', 'escalenas'],
  interspinal: ['interespinoso', 'interespinosa', 'interespinosos', 'interespinosas'],
  intertransverse: ['intertransverso', 'intertransversa', 'intertransversos', 'intertransversas'],
  rotatores: ['rotadores', 'rotadoras', 'rotadores', 'rotadoras'],
  multifidus: ['multífido', 'multífida', 'multífidos', 'multífidas'],
  erector: ['erector', 'erectora', 'erectores', 'erectoras'],
  epaxial: ['epiaxial', 'epiaxial', 'epiaxiales', 'epiaxiales'],
  hypaxial: ['hipoaxial', 'hipoaxial', 'hipoaxiales', 'hipoaxiales'],
  mammillary: ['mamilar', 'mamilar', 'mamilares', 'mamilares'],
  mamillary: ['mamilar', 'mamilar', 'mamilares', 'mamilares'],
  frontopolar: ['frontopolar', 'frontopolar', 'frontopolares', 'frontopolares'],
  parahippocampal: ['parahipocampal', 'parahipocampal', 'parahipocampales', 'parahipocampales'],
  cingulate: ['cingulado', 'cingulada', 'cingulados', 'cinguladas'],
  calcarine: ['calcarino', 'calcarina', 'calcarinos', 'calcarinas'],
  collateral: ['colateral', 'colateral', 'colaterales', 'colaterales'],
  fusiform: ['fusiforme', 'fusiforme', 'fusiformes', 'fusiformes'],
  olfactory: ['olfatorio', 'olfatoria', 'olfatorios', 'olfatorias'],
  oculomotor: ['oculomotor', 'oculomotora', 'oculomotores', 'oculomotoras'],
  trochlear: ['troclear', 'troclear', 'trocleares', 'trocleares'],
  trigeminal: ['trigémino', 'trigémina', 'trigéminos', 'trigéminas'],
  abducens: ['abducens', 'abducens', 'abducens', 'abducens'],
  vestibulocochlear: ['vestibulococlear', 'vestibulococlear', 'vestibulococleares', 'vestibulococleares'],
  glossopharyngeal: ['glosofaríngeo', 'glosofaríngea', 'glosofaríngeos', 'glosofaríngeas'],
  vagal: ['vagal', 'vagal', 'vagales', 'vagales'],
  hypoglossal: ['hipogloso', 'hipoglosa', 'hipoglosos', 'hipoglosas'],
  splanchnic: ['esplácnico', 'esplácnica', 'esplácnicos', 'esplácnicas'],
  caval: ['cava', 'cava', 'cavas', 'cavas'],
  renal: ['renal', 'renal', 'renales', 'renales'],
  iliac: ['ilíaco', 'ilíaca', 'ilíacos', 'ilíacas'],
  dorsalis: ['dorsal', 'dorsal', 'dorsales', 'dorsales'],
  superioris: ['superior', 'superior', 'superiores', 'superiores'],
  inferioris: ['inferior', 'inferior', 'inferiores', 'inferiores']
};

function getEsNounGenderPlural(esNoun) {
  const w = String(esNoun || '').trim().split(/\s+/)[0].toLowerCase();
  const isPlural = !ES_PLURAL_EXCEPTIONS_SG.has(w) && (
    w === 'arterias' || w === 'venas' || w === 'ramas' || w === 'costillas' || w === 'vértebras' ||
    w === 'ganglios' || w === 'músculos' || w === 'nervios' || w === 'huesos' || w === 'ligamentos' ||
    w === 'tendones' || w === 'dientes' || w === 'senos' || w === 'lóbulos' || w === 'segmentos' ||
    w === 'núcleos' || w === 'surcos' || w === 'giros' || w === 'ramos' || w === 'fibras' ||
    w === 'raíces' || w === 'partes' || w === 'divisiones' || w === 'cúspides' || w === 'valvas' ||
    w === 'válvulas' || w === 'glándulas' || w === 'suturas' || w === 'articulaciones' ||
    w === 'papilas' || w === 'alas' || w === 'pliegues' || w === 'capas' || w === 'falanges' ||
    w === 'metacarpianos' || w === 'metatarsianos' || w === 'cartílagos' || w === 'conductos' ||
    w === 'canales' || w === 'agujeros' || w === 'arcos' || w === 'troncos' || w === 'plexos' ||
    w === 'tractos' || w === 'fascículos' || w === 'cordones' || w === 'tubérculos' || w === 'cóndilos' ||
    w === 'espina' && false || w === 'espinas' || w === 'crestas' || w === 'líneas' || w === 'escotaduras' ||
    w === 'fosas' || w === 'fisuras' || w === 'láminas' || w === 'pulmones' || w === 'riñones' ||
    w === 'bronquios' || w === 'dedos' || w === 'labios' || w === 'párpados' || w === 'amígdalas'
  );
  const isFem = ES_FEMININE_HEADS.has(w) || (/(?:a|as|ión|iones|dad|dades|is)$/.test(w) && !/(?:diafragma|sistema|quiasma|estoma|parénquima)$/.test(w));
  if (isPlural) return isFem ? 3 : 2;
  return isFem ? 1 : 0;
}

function translateSpanishPhraseChunk(chunk) {
  const tokens = chunk.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return '';

  // Find the last token that is a known Spanish noun (English head nouns are at the end)
  let nounIdx = -1;
  for (let i = tokens.length - 1; i >= 0; i--) {
    const t = tokens[i].toLowerCase().replace(/^[,;:]+|[,;:]+$/g, '');
    if (ES_NOUN_MAP[t]) {
      nounIdx = i;
      break;
    }
  }

  // Fallback: translate each token individually, keeping side adjectives AFTER the noun phrase
  if (nounIdx === -1) {
    const out = [];
    const trailingSides = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const low = tok.toLowerCase();
      if (low === 'left' || low === 'right') {
        trailingSides.push(ES_ADJ_MAP[low][0]);
      } else if (ES_ADJ_MAP[low]) {
        out.push(ES_ADJ_MAP[low][0]);
      } else if (ES_NOUN_MAP[low]) {
        out.push(ES_NOUN_MAP[low]);
      } else {
        out.push(tok);
      }
    }
    return [...out, ...trailingSides].join(' ').replace(/\s+/g, ' ').trim();
  }

  const headEn = tokens[nounIdx].toLowerCase();
  const headEs = ES_NOUN_MAP[headEn];
  const formIdx = getEsNounGenderPlural(headEs);
  const isFem = formIdx === 1 || formIdx === 3;
  const isPlural = formIdx === 2 || formIdx === 3;

  const mods = [];
  for (let i = 0; i < tokens.length; i++) {
    if (i === nounIdx) continue;
    const raw = tokens[i];
    const low = raw.toLowerCase();
    if (low === 'the' || low === 'a' || low === 'an') continue;
    if (ES_ADJ_MAP[low]) {
      mods.push(ES_ADJ_MAP[low][formIdx]);
    } else if (ES_NOUN_MAP[low]) {
      mods.push(ES_NOUN_MAP[low]);
    } else {
      mods.push(raw);
    }
  }

  // Move ordinal/side adjectives cleanly; keep standard Spanish noun-first TA order
  const ordered = [headEs, ...mods];
  return ordered.join(' ').replace(/\s+/g, ' ').trim();
}

function getSpanishOfConnector(nextPhraseEs) {
  const w = String(nextPhraseEs || '').trim().split(/\s+/)[0].toLowerCase();
  if (!w) return 'de';
  const isPlural = !ES_PLURAL_EXCEPTIONS_SG.has(w) && (
    w === 'arterias' || w === 'venas' || w === 'ramas' || w === 'costillas' || w === 'vértebras' ||
    w === 'ganglios' || w === 'músculos' || w === 'nervios' || w === 'huesos' || w === 'ligamentos' ||
    w === 'tendones' || w === 'dientes' || w === 'senos' || w === 'lóbulos' || w === 'segmentos' ||
    w === 'núcleos' || w === 'surcos' || w === 'giros' || w === 'ramos' || w === 'fibras' ||
    w === 'raíces' || w === 'partes' || w === 'divisiones' || w === 'cúspides' || w === 'valvas' ||
    w === 'válvulas' || w === 'glándulas' || w === 'suturas' || w === 'articulaciones' ||
    w === 'papilas' || w === 'alas' || w === 'pliegues' || w === 'capas' || w === 'falanges' ||
    w === 'pulmones' || w === 'riñones' || w === 'bronquios' || w === 'dedos' || w === 'labios'
  );
  const isFem = ES_FEMININE_HEADS.has(w) || (/(?:a|as|ión|iones|dad|dades)$/.test(w) && !/(?:diafragma|sistema|quiasma)$/.test(w));
  if (isPlural) return isFem ? 'de las' : 'de los';
  return isFem ? 'de la' : 'del';
}

export function inferSpanishNameFromEn(displayBase, side = null) {
  const cleanRaw = String(displayBase || '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
  if (!cleanRaw) return '';

  // Preserve trailing parenthetical segment/code like "(BVIII)", "(C1)", "(M2)", "(II)"
  const parenMatch = cleanRaw.match(/^(.+?)\s*(\([^)]*\))$/);
  const hasWrapperParens = /^\([^()]+\)$/.test(cleanRaw);
  const body = hasWrapperParens
    ? cleanRaw.slice(1, -1).trim()
    : (parenMatch ? parenMatch[1].trim() : cleanRaw);
  const trailingParen = hasWrapperParens ? '' : (parenMatch ? ` ${parenMatch[2]}` : '');

  const lowBody = body.toLowerCase();

  // Check exact curated TA Spanish map first (with and without leading Left/Right)
  const leadSideMatch = lowBody.match(/^(left|right)\s+(.+)$/);
  const effectiveSide = side || (leadSideMatch ? leadSideMatch[1] : null);
  const lookupKey = leadSideMatch ? leadSideMatch[2].trim() : lowBody;

  if (EXACT_ES_MAP[lowBody]) {
    const out = EXACT_ES_MAP[lowBody];
    return `${side ? applySpanishSidePrefix(out, side) : out}${trailingParen}`;
  }
  if (EXACT_ES_MAP[lookupKey]) {
    const out = EXACT_ES_MAP[lookupKey];
    return `${effectiveSide ? applySpanishSidePrefix(out, effectiveSide) : out}${trailingParen}`;
  }

  // Handle "Vertebra C4", "Vertebra T1", "Vertebra L5"
  const vertMatch = lookupKey.match(/^vertebra\s+([ctl])(\d{1,2})$/i);
  if (vertMatch) {
    const lvlMap = { c: 'cervical', t: 'torácica', l: 'lumbar' };
    return `vértebra ${lvlMap[vertMatch[1].toLowerCase()]} ${vertMatch[1].toUpperCase()}${vertMatch[2]}${trailingParen}`;
  }

  // Handle "Rib I" .. "Rib XII"
  const ribMatch = lookupKey.match(/^rib\s+([ivx]+|\d{1,2})$/i);
  if (ribMatch) {
    const out = `costilla ${ribMatch[1].toUpperCase()}`;
    return `${effectiveSide ? applySpanishSidePrefix(out, effectiveSide) : out}${trailingParen}`;
  }

  // Handle compositional "X of Y (of Z)" and "X to Y"
  const partsOf = lookupKey.split(/\s+of\s+/);
  const translatedChunks = partsOf.map((chunk) => {
    if (/\s+to\s+/.test(chunk)) {
      const [a, b] = chunk.split(/\s+to\s+/);
      const ta = translateSpanishPhraseChunk(a);
      const tb = translateSpanishPhraseChunk(b);
      return `${ta} ${getSpanishOfConnector(tb).replace(/^de/, 'para')} ${tb}`;
    }
    return translateSpanishPhraseChunk(chunk);
  });

  let result = translatedChunks[0];
  for (let i = 1; i < translatedChunks.length; i++) {
    const nextChunk = translatedChunks[i];
    const conn = getSpanishOfConnector(nextChunk);
    result = `${result} ${conn} ${nextChunk}`;
  }

  if (effectiveSide && !/(?:^|[\s,(—–-])(izquierd[oa]s?|derech[oa]s?)(?:$|[\s,).;:])/i.test(result)) {
    result = applySpanishSidePrefix(result, effectiveSide);
  }

  return `${result}${trailingParen}`.replace(/\s+/g, ' ').trim();
}
