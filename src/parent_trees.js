/**
 * src/parent_trees.js — Canonical cranial nerve, vessel, and nerve parent-tree hierarchy maps
 * plus precomputed O(1) node/children indexes and lightweight lookup helpers.
 * Zero circular imports; loaded natively as an ES module.
 */

export const CRANIAL_NERVE_MAP = [
  {
    id: 'cn1', num: 1, numeral: 'I', roman: 'CN I',
    trunkRx: /\b(olfactory\s+(nerve|bulb|tract)|nervus\s+olfactorius)\b/i,
    rx: /\b(olfactory|olfactori\w*|cn\s*i\b|cn\s*1\b)/i,
    foramenMeshRx: /\bcribriform plate\b/i,
    foramen: { en: 'Cribriform plate of ethmoid', ru: 'Решётчатая пластинка', ar: 'الصفيحة المصفوية' },
    target: { en: 'Olfactory mucosa (smell)', ru: 'Обонятельная слизистая (обоняние)', ar: 'الغشاء المخاطي الشمي' },
    aliases: ['olfactory', 'smell', 'first cranial nerve']
  },
  {
    id: 'cn2', num: 2, numeral: 'II', roman: 'CN II',
    trunkRx: /\b(optic\s+nerve|nervus\s+opticus)\b/i,
    rx: /\b(optic\s+(nerve|chiasm|tract)|nervus\s+opticus|chiasma\s+opticum|tractus\s+opticus|cn\s*ii\b|cn\s*2\b)/i,
    foramenMeshRx: /\boptic canal\b/i,
    foramen: { en: 'Optic canal', ru: 'Зрительный канал', ar: 'النفق البصري' },
    target: { en: 'Retina → Lateral geniculate body (vision)', ru: 'Сетчатка → ЛКТ (зрение)', ar: 'الشبكية ← الرؤية' },
    aliases: ['optic', 'vision', 'second cranial nerve']
  },
  {
    id: 'cn3', num: 3, numeral: 'III', roman: 'CN III',
    trunkRx: /\b(oculomotor\s+nerve|nervus\s+oculomotorius)\b/i,
    rx: /\b(oculomotor|oculomotori\w*|ciliary ganglion|ganglion ciliare|cn\s*iii\b|cn\s*3\b)/i,
    foramenMeshRx: /\bsuperior orbital fissure\b/i,
    foramen: { en: 'Superior orbital fissure', ru: 'Верхняя глазничная щель', ar: 'الشق الحجاجي العلوي' },
    target: { en: 'Extraocular muscles (SR, IR, MR, IO, LPS) & ciliary/sphincter pupillae', ru: 'Мышцы глаза (кроме SO и LR) и сфинктер зрачка', ar: 'عضلات العين ومعصرة الحدقة' },
    aliases: ['oculomotor', 'third cranial nerve']
  },
  {
    id: 'cn4', num: 4, numeral: 'IV', roman: 'CN IV',
    trunkRx: /\b(trochlear\s+nerve|nervus\s+trochlearis)\b/i,
    rx: /\b(trochlear|trochleari\w*|cn\s*iv\b|cn\s*4\b)/i,
    foramenMeshRx: /\bsuperior orbital fissure\b/i,
    foramen: { en: 'Superior orbital fissure', ru: 'Верхняя глазничная щель', ar: 'الشق الحجاجي العلوي' },
    target: { en: 'Superior oblique muscle', ru: 'Верхняя косая мышца глаза', ar: 'العضلة المائلة العلوية' },
    aliases: ['trochlear', 'fourth cranial nerve']
  },
  {
    id: 'cn5', num: 5, numeral: 'V', roman: 'CN V',
    trunkRx: /\b(trigeminal\s+nerve|nervus\s+trigeminus)\b/i,
    rx: /\b(trigeminal|trigemin\w*|gasserian|ophthalmic nerve|nervus ophthalmicus|maxillary nerve|nervus maxillaris|mandibular nerve|nervus mandibularis|buccal nerve|lingual nerve|inferior alveolar|alveolaris inferior|mental nerve|nerve to mylohyoid|mylohyoid nerve|auriculotemporal|infraorbital nerve|supraorbital nerve|supratrochlear nerve|frontal nerve|lacrimal nerve|nasociliary|infratrochlear|dorsal nasal nerve|ethmoidal nerve|long ciliary nerve|short ciliary nerve|pterygopalatine|palatine nerve|nasopalatine|sphenopalatine|zygomatic nerve|superior alveolar|masseteric nerve|deep temporal nerve|cn\s*v[123]?\b|cn\s*5\b)/i,
    foramenMeshRx: /\b(superior orbital fissure|foramen rotundum|foramen ovale)\b/i,
    foramen: { en: 'SOF (V1) · Foramen rotundum (V2) · Foramen ovale (V3)', ru: 'ВГЩ (V1) · Круглое (V2) · Овальное отверстие (V3)', ar: 'الشق الحجاجي (V1) · المدور (V2) · البيضي (V3)' },
    target: { en: 'Face sensation & muscles of mastication', ru: 'Чувствительность лица и жевательные мышцы', ar: 'حس الوجه وعضلات المضغ' },
    aliases: ['trigeminal', 'v1', 'v2', 'v3', 'ophthalmic', 'maxillary', 'mandibular', 'fifth cranial nerve']
  },
  {
    id: 'cn6', num: 6, numeral: 'VI', roman: 'CN VI',
    trunkRx: /\b(abducens\s+nerve|nervus\s+abducens)\b/i,
    rx: /\b(abducens|abducent|cn\s*vi\b|cn\s*6\b)/i,
    foramenMeshRx: /\bsuperior orbital fissure\b/i,
    foramen: { en: 'Superior orbital fissure', ru: 'Верхняя глазничная щель', ar: 'الشق الحجاجي العلوي' },
    target: { en: 'Lateral rectus muscle', ru: 'Латеральная прямая мышца глаза', ar: 'العضلة المستقيمة الوحشية' },
    aliases: ['abducens', 'abducent', 'sixth cranial nerve']
  },
  {
    id: 'cn7', num: 7, numeral: 'VII', roman: 'CN VII',
    trunkRx: /\b(facial\s+nerve|nervus\s+facialis)\b/i,
    rx: /\b(facial nerve|nervus facialis|chorda tympani|greater petrosal|petrosus major|stapedius nerve|nerve to stapedius|geniculate ganglion|ganglion geniculi|(temporal|zygomatic|buccal|marginal mandibular|cervical) branch.*facial|ramus.*facialis|radix.*facialis|cn\s*vii\b|cn\s*7\b)/i,
    foramenMeshRx: /\b(internal acoustic meatus|stylomastoid foramen)\b/i,
    foramen: { en: 'Internal acoustic meatus → Stylomastoid foramen', ru: 'Внутренний слуховой проход → Шилососцевидное отверстие', ar: 'الصماخ السمعي الداخلي ← الثقبة الإبرية الخشائية' },
    target: { en: 'Facial expression muscles, anterior 2/3 taste, lacrimal/salivary glands', ru: 'Мимические мышцы, вкус (пер. 2/3 языка), слёзная и слюнные железы', ar: 'عضلات التعبير الوجهي، التذوق الأمامي، الغدد الدمعية واللعابية' },
    aliases: ['facial', 'seventh cranial nerve']
  },
  {
    id: 'cn8', num: 8, numeral: 'VIII', roman: 'CN VIII',
    trunkRx: /\b(vestibulocochlear\s+nerve|nervus\s+vestibulocochlearis)\b/i,
    rx: /\b(vestibulocochlear|vestibulocochlearis|vestibular nerve|cochlear nerve|acoustic nerve|cn\s*viii\b|cn\s*8\b)/i,
    foramenMeshRx: /\binternal acoustic meatus\b/i,
    foramen: { en: 'Internal acoustic meatus', ru: 'Внутренний слуховой проход', ar: 'الصماخ السمعي الداخلي' },
    target: { en: 'Cochlea & vestibule (hearing & balance)', ru: 'Улитка и преддверие (слух и равновесие)', ar: 'القوقعة والدهليز (السمع والتوازن)' },
    aliases: ['vestibulocochlear', 'acoustic', 'auditory', 'eighth cranial nerve']
  },
  {
    id: 'cn9', num: 9, numeral: 'IX', roman: 'CN IX',
    trunkRx: /\b(glossopharyngeal\s+nerve|nervus\s+glossopharyngeus)\b/i,
    rx: /\b(glossopharyngeal|glossopharyngeus|tympanic nerve|lesser petrosal|petrosus minor|(superior|inferior) ganglion.*glossopharyn|ramus.*glossopharyn|radix.*glossopharyn|cn\s*ix\b|cn\s*9\b)/i,
    foramenMeshRx: /\bjugular foramen\b/i,
    foramen: { en: 'Jugular foramen', ru: 'Ярёмное отверстие', ar: 'الثقبة الوداجية' },
    target: { en: 'Pharynx, posterior 1/3 tongue & parotid gland', ru: 'Глотка, задняя 1/3 языка и околоушная железа', ar: 'البلعوم والثلث الخلفي للسان والغدة النكفية' },
    aliases: ['glossopharyngeal', 'ninth cranial nerve']
  },
  {
    id: 'cn10', num: 10, numeral: 'X', roman: 'CN X',
    trunkRx: /\b(vagus\s+nerve|nervus\s+vagus)\b/i,
    rx: /\b(vagus|recurrent laryngeal|laryngeus recurrens|superior laryngeal|internal laryngeal|external laryngeal|(pharyngeal|auricular|cardiac|gastric|hepatic|celiac|pulmonary) branch.*vagus|(superior|inferior) ganglion.*vagus|ramus.*vagi|radix.*vagi|cn\s*x\b|cn\s*10\b)/i,
    foramenMeshRx: /\bjugular foramen\b/i,
    foramen: { en: 'Jugular foramen', ru: 'Ярёмное отверстие', ar: 'الثقبة الوداجية' },
    target: { en: 'Larynx, pharynx, heart, lungs & GI tract', ru: 'Гортань, глотка, сердце, лёгкие и ЖКТ', ar: 'الحنجرة والبلعوم والقلب والرئتان والجهاز الهضمي' },
    aliases: ['vagus', 'tenth cranial nerve']
  },
  {
    id: 'cn11', num: 11, numeral: 'XI', roman: 'CN XI',
    trunkRx: /\b(accessory\s+nerve|nervus\s+accessorius)\b/i,
    rx: /^(?!.*oculomotor)(?=.*\b(accessory\s+nerve|nervus\s+accessorius|spinal\s+accessory|nucleus\s+of\s+accessory|cn\s*xi\b|cn\s*11\b|(spinal|cranial)\s+root.*accessor|radix\s+(spinalis|cranialis).*accessor|((internal|external)\s+branch|ramus\s+(internus|externus)|rami).*accessor|(trapezial|sternocleidomastoid).*accessor))/i,
    foramenMeshRx: /\bjugular foramen\b/i,
    targetMuscleRx: /\b(sternocleidomastoid|sternocleidomastoideus|trapezius|trapezii)\b/i,
    foramen: { en: 'Jugular foramen', ru: 'Ярёмное отверстие', ar: 'الثقبة الوداجية' },
    target: { en: 'Sternocleidomastoid & trapezius muscles', ru: 'Грудино-ключично-сосцевидная и трапециевидная мышцы', ar: 'العضلة القصية الترقوية الخشائية وشبه المنحرفة' },
    aliases: ['accessory', 'spinal accessory', 'nervus accessorius', 'eleventh cranial nerve']
  },
  {
    id: 'cn12', num: 12, numeral: 'XII', roman: 'CN XII',
    trunkRx: /\b(hypoglossal\s+nerve|nervus\s+hypoglossus)\b/i,
    rx: /\b(hypoglossal|hypoglossus|ansa cervicalis|(superior|inferior) root.*ansa|ramus.*hypogloss|radix.*hypogloss|cn\s*xii\b|cn\s*12\b)/i,
    foramenMeshRx: /\bhypoglossal canal\b/i,
    foramen: { en: 'Hypoglossal canal', ru: 'Подъязычный канал', ar: 'النفق تحت اللسان' },
    target: { en: 'Intrinsic & extrinsic tongue muscles', ru: 'Собственные и скелетные мышцы языка', ar: 'عضلات اللسان الداخلية والخارجية' },
    aliases: ['hypoglossal', 'twelfth cranial nerve']
  }
];
export const CRANIAL_NERVE_FAMILIES = CRANIAL_NERVE_MAP;

// Recursive arterial & venous parent hierarchy (upstream to aorta / SVC / IVC; downstream to distal ends)
export const VESSEL_PARENT_MAP = [
  // ---- ARTERIAL SYSTEM ----
  { id: 'h_left_ventricle', kind: 'artery', midline: true, rx: /\b(left ventricle|ventriculus sinister)\b/i, parents: [] },
  { id: 'h_right_ventricle_art', kind: 'artery', midline: true, rx: /\b(right ventricle|ventriculus dexter)\b/i, parents: [] },
  { id: 'a_pulm_trunk', kind: 'artery', midline: true, rx: /\b(pulmonary trunk|pulmonary artery|truncus pulmonalis)\b/i, parents: ['h_right_ventricle_art'] },
  { id: 'a_asc_aorta', kind: 'artery', midline: true, rx: /\b(ascending aorta|aorta ascendens)\b/i, parents: ['h_left_ventricle'] },
  { id: 'a_arch_aorta', kind: 'artery', midline: true, rx: /\b(aortic arch|arch of aorta|arcus aortae)\b/i, parents: ['a_asc_aorta'] },
  { id: 'a_thor_aorta', kind: 'artery', midline: true, rx: /\b(thoracic aorta|descending aorta|aorta thoracica|aorta descendens)\b/i, parents: ['a_arch_aorta'] },
  { id: 'a_abd_aorta', kind: 'artery', midline: true, rx: /\b(abdominal aorta|aorta abdominalis)\b/i, parents: ['a_thor_aorta'] },
  { id: 'a_aorta_generic', kind: 'artery', midline: true, rx: /^aorta$/i, parents: ['a_asc_aorta'] },
  { id: 'a_brachioceph', kind: 'artery', rx: /\b(brachiocephalic trunk|brachiocephalic artery|truncus brachiocephalicus|innominate artery)\b/i, parents: ['a_arch_aorta'] },

  // Head & Neck arteries (every branch chains strictly to common carotid → brachiocephalic (R) / aortic arch (L) → aorta → left ventricle)
  { id: 'a_comm_carotid', kind: 'artery', rx: /\bcommon carotid\b/i, parents: (s) => (s === 'right' ? ['a_brachioceph'] : ['a_arch_aorta']) },
  { id: 'a_ext_carotid', kind: 'artery', rx: /\bexternal carotid\b/i, parents: ['a_comm_carotid'] },
  { id: 'a_int_carotid', kind: 'artery', rx: /\binternal carotid\b/i, parents: ['a_comm_carotid'] },
  { id: 'a_facial', kind: 'artery', rx: /\b(facial|angular|superior labial|inferior labial|submental|ascending palatine|tonsillar) artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_maxillary_br', kind: 'artery', rx: /\b(posterior deep temporal|anterior deep temporal|deep temporal|middle meningeal|accessory meningeal|sphenopalatine|descending palatine|greater palatine|lesser palatine|infra-?orbital|buccal|masseteric|pterygoid|posterior superior alveolar|anterior superior alveolar|deep auricular|anterior tympanic) arter(y|ies)\b|\bartery of pterygoid canal\b/i, parents: ['a_maxillary'] },
  { id: 'a_maxillary', kind: 'artery', rx: /\bmaxillary arter(y|ies)\b|\barteria maxillaris\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_inf_alveolar', kind: 'artery', rx: /\binferior alveolar arter(y|ies)\b/i, parents: ['a_maxillary'] },
  { id: 'a_sup_temporal_br', kind: 'artery', rx: /\b(transverse facial|middle temporal|zygomatico-?orbital) arter(y|ies)\b|\b(frontal|parietal) branch.*superficial temporal|\bramus (frontalis|parietalis).*temporalis superficialis/i, parents: ['a_sup_temporal'] },
  { id: 'a_sup_temporal', kind: 'artery', rx: /\bsuperficial temporal arter(y|ies)\b|\barteria temporalis superficialis\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_lingual', kind: 'artery', rx: /\b(lingual|sublingual) artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_occipital', kind: 'artery', rx: /\boccipital artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_asc_pharyng', kind: 'artery', rx: /\bascending pharyngeal artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_sup_thyroid', kind: 'artery', rx: /\bsuperior thyroid artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_post_auric', kind: 'artery', rx: /\bposterior auricular artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_ophthalmic', kind: 'artery', rx: /\b(ophthalmic|supraorbital|supratrochlear|lacrimal|central retinal|ciliary|posterior ciliary|anterior ciliary|ethmoidal|anterior ethmoidal|posterior ethmoidal|dorsal nasal) artery\b/i, parents: ['a_int_carotid'] },
  { id: 'a_ant_cerebral', kind: 'artery', rx: /\b(anterior cerebral|anterior communicating|callosomarginal|pericallosal) artery\b/i, parents: ['a_int_carotid'] },
  { id: 'a_mid_cerebral', kind: 'artery', rx: /\b(middle cerebral|posterior parietal|lateral frontobasal|prefrontal) artery\b|\bartery of (precentral|central) sulcus\b|\b((distal|proximal) lateral striate branch(es)?|postcentral arterial branch|(anterior|posterior) temporal branch|temporo[-\s]?occipital branch)\b/i, parents: ['a_int_carotid'] },
  { id: 'a_post_comm', kind: 'artery', rx: /\bposterior communicating artery\b/i, parents: ['a_int_carotid'] },
  { id: 'a_vertebral', kind: 'artery', rx: /\b(vertebral|anterior spinal|posterior spinal|posterior inferior cerebellar) artery\b/i, parents: ['a_subclavian'] },
  { id: 'a_basilar', kind: 'artery', midline: true, rx: /\b(basilar|anterior inferior cerebellar|superior cerebellar) artery\b/i, parents: ['a_vertebral'] },
  { id: 'a_post_cerebral', kind: 'artery', rx: /\bposterior cerebral artery\b/i, parents: ['a_basilar'] },

  // Coronary arteries (from ascending aorta)
  { id: 'a_coronary', kind: 'artery', rx: /\b(coronary artery|inferolateral branch of right coronary)\b/i, parents: ['a_asc_aorta'] },
  { id: 'a_ant_interventric', kind: 'artery', rx: /\b(anterior interventricular artery|septal branches? of anterior interventricular)\b/i, parents: ['a_coronary'] },
  { id: 'a_circ_heart', kind: 'artery', rx: /\bcircumflex artery of heart\b/i, parents: ['a_coronary'] },

  // Pulmonary arterial branches (from pulmonary trunk → right ventricle)
  { id: 'a_pulm_lobar', kind: 'artery', rx: /\b((superior|middle|inferior) lobar artery|lingular artery|segmental artery of (?:(?:left|right) )?lung)\b/i, parents: ['a_pulm_trunk'] },

  // Upper Limb arteries (complete chain through palmar arches, metacarpals, and digitals)
  { id: 'a_subclavian', kind: 'artery', rx: /\bsubclavian arter/i, parents: (s) => (s === 'right' ? ['a_brachioceph'] : ['a_arch_aorta']) },
  { id: 'a_costocervical', kind: 'artery', rx: /\b(costocervical trunk|deep cervical artery|supreme intercostal artery)\b/i, parents: ['a_subclavian'] },
  { id: 'a_int_thoracic', kind: 'artery', rx: /\b(internal thoracic|internal mammary|musculophrenic|superior epigastric) arter/i, parents: ['a_subclavian'] },
  { id: 'a_suprascapular', kind: 'artery', rx: /\b(suprascapular|transverse cervical|thyrocervical|inferior thyroid) arter|\bthyrocervical trunk\b/i, parents: ['a_subclavian'] },
  { id: 'a_axillary', kind: 'artery', rx: /\baxillary arter/i, parents: ['a_subclavian'] },
  { id: 'a_thoracoacromial', kind: 'artery', rx: /\b(thoraco\s*acromial|pectoral branch.*thoraco\s*acromial|lateral thoracic) arter/i, parents: ['a_axillary'] },
  { id: 'a_subscapular', kind: 'artery', rx: /\b(subscapular|circumflex scapular|thoracodorsal) arter/i, parents: ['a_axillary'] },
  { id: 'a_circ_humeral', kind: 'artery', rx: /\b(anterior|posterior) circumflex humeral arter/i, parents: ['a_axillary'] },
  { id: 'a_brachial', kind: 'artery', rx: /\bbrachial arter/i, parents: ['a_axillary'] },
  { id: 'a_prof_brachii', kind: 'artery', rx: /\b(deep artery of arm|profunda brachii|radial collateral|middle collateral)/i, parents: ['a_brachial'] },
  { id: 'a_ulnar_collateral', kind: 'artery', rx: /\b(superior|inferior) ulnar collateral arter/i, parents: ['a_brachial'] },
  { id: 'a_radial', kind: 'artery', rx: /\bradial arter/i, parents: ['a_brachial'] },
  { id: 'a_ulnar', kind: 'artery', rx: /\b(ulnar|ulnar recurrent) arter/i, parents: ['a_brachial'] },
  { id: 'a_comm_inteross', kind: 'artery', rx: /\b(common|anterior|posterior|recurrent) interosseous arter/i, parents: ['a_ulnar'] },
  { id: 'a_palmar_arch', kind: 'artery', rx: /\b((superficial|deep) palmar arch|arcus palmaris (superficialis|profundus)|palmar carpal branch)/i, parents: ['a_radial', 'a_ulnar'] },
  { id: 'a_metacarpal', kind: 'artery', rx: /\b((palmar|dorsal) metacarpal arter|arteriae metacarpales (palmares|dorsales))/i, parents: ['a_palmar_arch'] },
  { id: 'a_hand_digital', kind: 'artery', rx: /\b(((common|proper) )?(palmar|dorsal) digital arter|arteriae digitales (palmares|dorsales))/i, parents: ['a_metacarpal'] },

  // Thorax & Abdomen arteries
  { id: 'a_intercostal', kind: 'artery', rx: /\b(intercostal|subcostal|superior phrenic) arter/i, parents: ['a_thor_aorta'] },
  { id: 'a_inf_phrenic', kind: 'artery', rx: /\b(inferior phrenic|superior suprarenal) arter/i, parents: ['a_abd_aorta'] },
  { id: 'a_lumbar', kind: 'artery', rx: /\b(lumbar|median sacral) arter/i, parents: ['a_abd_aorta'] },
  { id: 'a_celiac', kind: 'artery', midline: true, rx: /\b(co?eliac (trunk|arter))\b/i, parents: ['a_abd_aorta'] },
  { id: 'a_splenic', kind: 'artery', rx: /\bsplenic arter/i, parents: ['a_celiac'] },
  { id: 'a_left_gastric', kind: 'artery', rx: /\b(left gastric|gastric) arter/i, parents: ['a_celiac'] },
  { id: 'a_comm_hepatic', kind: 'artery', rx: /\b(common hepatic|hepatic|gastroduodenal) arter/i, parents: ['a_celiac'] },
  { id: 'a_sma', kind: 'artery', midline: true, rx: /\bsuperior mesenteric arter/i, parents: ['a_abd_aorta'] },
  { id: 'a_sma_br', kind: 'artery', rx: /\b(middle colic|right colic|ileocolic|ileal branch.*ileocolic|colic branch.*ileocolic|appendicular|inferior pancreaticoduodenal|anterior inferior pancreaticoduodenal|marginal) arter/i, parents: ['a_sma'] },
  { id: 'a_ima', kind: 'artery', midline: true, rx: /\binferior mesenteric arter/i, parents: ['a_abd_aorta'] },
  { id: 'a_ima_br', kind: 'artery', rx: /\b(left colic|colic|sigmoid|superior (rectal|anorectal)|ascending branch of left colic|descending branch of left colic) arter/i, parents: ['a_ima'] },
  { id: 'a_renal', kind: 'artery', rx: /\b(renal|intrarenal|inferior suprarenal) arter/i, parents: ['a_abd_aorta'] },
  { id: 'a_gonadal', kind: 'artery', rx: /\b(testicular|ovarian|gonadal) arter/i, parents: ['a_abd_aorta'] },

  // Lower Limb arteries (complete chain through arches, metatarsals, and digitals to aorta)
  { id: 'a_comm_iliac', kind: 'artery', rx: /\bcommon iliac arter/i, parents: ['a_abd_aorta'] },
  { id: 'a_int_iliac', kind: 'artery', rx: /\binternal iliac arter/i, parents: ['a_comm_iliac'] },
  { id: 'a_int_iliac_br', kind: 'artery', rx: /\b(obturator|superior gluteal|inferior gluteal|internal pudendal|iliolumbar|iliacus branch.*iliolumbar|lumbar branch.*iliolumbar|spinal branch.*iliolumbar) arter|\b(deep|dorsal) artery of penis\b/i, parents: ['a_int_iliac'] },
  { id: 'a_ext_iliac', kind: 'artery', rx: /\bexternal iliac arter/i, parents: ['a_comm_iliac'] },
  { id: 'a_inf_epigastric', kind: 'artery', rx: /\binferior epigastric arter/i, parents: ['a_ext_iliac'] },
  { id: 'a_femoral', kind: 'artery', rx: /\b(femoral|profunda femoris|superficial epigastric|superficial external pudendal|deep external pudendal) arter/i, parents: ['a_ext_iliac'] },
  { id: 'a_popliteal', kind: 'artery', rx: /\bpopliteal arter/i, parents: ['a_femoral'] },
  { id: 'a_genicular', kind: 'artery', rx: /\b((superior|inferior|middle) (medial|lateral )?)?genicular arter/i, parents: ['a_popliteal'] },
  { id: 'a_ant_tibial', kind: 'artery', rx: /\banterior tibial arter/i, parents: ['a_popliteal'] },
  { id: 'a_post_tibial', kind: 'artery', rx: /\bposterior tibial arter/i, parents: ['a_popliteal'] },
  { id: 'a_fibular', kind: 'artery', rx: /\b(fibular|peroneal) arter/i, parents: ['a_post_tibial'] },
  { id: 'a_dorsalis_pedis', kind: 'artery', rx: /\b(dorsalis pedis|dorsal artery of foot|arteria dorsalis pedis|arcuate|lateral tarsal) arter/i, parents: ['a_ant_tibial'] },
  { id: 'a_dors_metatarsal', kind: 'artery', rx: /\b(dorsal metatarsal arter|arteriae metatarsales dorsales)/i, parents: ['a_dorsalis_pedis'] },
  { id: 'a_dors_dig_foot', kind: 'artery', rx: /\b(dorsal digital arter.*foot|arteriae digitales dorsales pedis)/i, parents: ['a_dors_metatarsal'] },
  { id: 'a_plantar', kind: 'artery', rx: /\b((medial|lateral|deep) plantar arter|arteria plantaris (medialis|lateralis|profunda)|superficial branch of medial plantar)/i, parents: ['a_post_tibial'] },
  { id: 'a_plantar_arch', kind: 'artery', rx: /\b(plantar arch|arcus plantaris)/i, parents: ['a_plantar'] },
  { id: 'a_plant_metatarsal', kind: 'artery', rx: /\b(plantar metatarsal arter|arteriae metatarsales plantares|perforating branches of plantar metatarsal)/i, parents: ['a_plantar_arch'] },
  { id: 'a_plant_dig_foot', kind: 'artery', rx: /\b(((common|proper) )?plantar digital arter|arteriae digitales plantares)/i, parents: ['a_plant_metatarsal'] },

  // ---- VENOUS SYSTEM ----
  { id: 'h_right_ventricle', kind: 'vein', midline: true, rx: /\b(right ventricle|ventriculus dexter)\b/i, parents: [] },
  { id: 'h_right_atrium', kind: 'vein', midline: true, rx: /\b(right atrium|atrium dextrum)\b/i, parents: ['h_right_ventricle'] },
  { id: 'h_left_ventricle_vein', kind: 'vein', midline: true, rx: /\b(left ventricle|ventriculus sinister)\b/i, parents: [] },
  { id: 'h_left_atrium', kind: 'vein', midline: true, rx: /\b(left atrium|atrium sinistrum)\b/i, parents: ['h_left_ventricle_vein'] },
  { id: 'v_pulm_sup', kind: 'vein', rx: /\b((?:(?:left|right) )?superior pulmonary vein|superior vein of (?:(?:left|right) )?lung|pulmonalis superior)\b/i, parents: ['h_left_atrium'] },
  { id: 'v_pulm_inf', kind: 'vein', rx: /\b((?:(?:left|right) )?inferior pulmonary vein|inferior vein of (?:(?:left|right) )?lung|pulmonalis inferior)\b/i, parents: ['h_left_atrium'] },
  { id: 'v_pulm_sup_trib', kind: 'vein', rx: /\b(apicoposterior vein|apical vein of (?:(?:left|right) )?lung|posterior vein of (?:(?:left|right) )?lung|anterior vein of (?:(?:left|right) )?lung|(lateral|medial) vein of (?:(?:left|right) )?lung|(superior |inferior )?lingular vein|middle lobe vein|middle vein of (?:(?:left|right) )?lung|upper lobe vein|intrasegmental.*(apical|posterior|anterior|lingular|middle lobe)|intersegmental.*(apical|posterior|anterior|lingular|middle lobe))\b/i, parents: ['v_pulm_sup', 'v_pulm_vein'] },
  { id: 'v_pulm_inf_trib', kind: 'vein', rx: /\b((superior|inferior|common|anterior|lateral|posterior|medial|subsuperior) basal vein|superior vein of (?:(?:left|right) )?(lower|inferior) lobe|lower lobe vein)\b/i, parents: ['v_pulm_inf', 'v_pulm_vein'] },
  { id: 'v_pulm_vein', kind: 'vein', rx: /\b(pulmonary vein|pulmonalis)\b/i, parents: ['h_left_atrium'] },
  { id: 'v_coronary_sinus', kind: 'vein', midline: true, rx: /\b(coronary sinus|great cardiac vein|middle cardiac vein|small cardiac vein|inferior vein of (?:left )?ventricle)\b/i, parents: ['h_right_atrium'] },
  { id: 'v_svc', kind: 'vein', midline: true, rx: /\b(superior (vena|vein) cava|vena cava superior|svc)\b/i, parents: ['h_right_atrium'] },
  { id: 'v_ivc', kind: 'vein', midline: true, rx: /\b(inferior (vena|vein) cava|vena cava inferior|ivc)\b/i, parents: ['h_right_atrium'] },
  { id: 'v_brachioceph', kind: 'vein', rx: /\b(brachiocephalic|brachiocephalica|innominate|vertebral) vein\b/i, parents: ['v_svc'] },
  { id: 'v_int_thoracic', kind: 'vein', rx: /\b(internal thoracic|musculophrenic|superior epigastric) vein\b/i, parents: ['v_brachioceph'] },
  { id: 'v_azygos', kind: 'vein', rx: /\b(hemi-?azygos|azygos|azygos?|superior intercostal|subcostal|ascending lumbar|superior phrenic) vein\b/i, parents: ['v_svc'] },

  // Head & Neck veins (every tributary chains strictly to IJV / EJV → subclavian / brachiocephalic → SVC → right atrium → right ventricle)
  { id: 'v_int_jugular', kind: 'vein', rx: /\b(internal jugular|lingual|superior thyroid) vein|\bjugularis interna\b/i, parents: ['v_brachioceph'] },
  { id: 'v_ext_jugular', kind: 'vein', rx: /\b(external jugular|anterior jugular) vein|\bjugularis externa\b/i, parents: ['v_subclavian'] },
  { id: 'v_common_facial', kind: 'vein', rx: /\b(common facial vein|facialis communis)\b/i, parents: ['v_int_jugular'] },
  { id: 'v_facial', kind: 'vein', rx: /\b(facial|superior labial|inferior labial|submental) vein\b|\bvena facialis\b/i, parents: ['v_common_facial', 'v_int_jugular'] },
  { id: 'v_angular', kind: 'vein', rx: /\b(angular|supraorbital|supratrochlear) vein\b|\bvena (angularis|supraorbitalis|supratrochlearis)\b/i, parents: ['v_facial'] },
  { id: 'v_retromandibular_div', kind: 'vein', rx: /\b(anterior|posterior)\s+division.*retromandibular|\bdivisio\s+(anterior|posterior).*retromandibular/i, parents: ['v_retromandibular'] },
  { id: 'v_retromandibular', kind: 'vein', rx: /\b(retromandibular vein|retromandibularis)\b/i, parents: ['v_int_jugular', 'v_ext_jugular'] },
  { id: 'v_maxillary', kind: 'vein', rx: /\b(maxillary vein|pterygoid plexus|deep temporal vein|posterior deep temporal vein|anterior deep temporal vein|infraorbital vein|inferior alveolar vein|middle meningeal vein|sphenopalatine vein)\b/i, parents: ['v_retromandibular'] },
  { id: 'v_sup_temporal', kind: 'vein', rx: /\b(superficial temporal vein|temporalis superficialis)\b/i, parents: ['v_retromandibular'] },
  { id: 'v_post_auric_occ', kind: 'vein', rx: /\b(posterior auricular vein|occipital vein)\b/i, parents: ['v_ext_jugular'] },
  { id: 'v_dural_sinus', kind: 'vein', midline: true, rx: /\b(sigmoid|transverse|superior sagittal|inferior sagittal|straight|occipital|cavernous|petrosal) sinus\b|\bbasilar venous plexus\b/i, parents: ['v_int_jugular'] },
  { id: 'v_ophthalmic', kind: 'vein', rx: /\b(superior|inferior) ophthalmic vein\b/i, parents: ['v_dural_sinus', 'v_int_jugular'] },

  // Upper Limb veins (complete chain through palmar arches, median cubital & dorsal venous network to SVC)
  { id: 'v_subclavian', kind: 'vein', rx: /\b(subclavian|suprascapular) (vein|vena)/i, parents: ['v_brachioceph'] },
  { id: 'v_axillary', kind: 'vein', rx: /\b(axillary|lateral thoracic|subscapular|circumflex scapular|thoracodorsal|(anterior|posterior) circumflex humeral) (vein|vena)/i, parents: ['v_subclavian'] },
  { id: 'v_cephalic', kind: 'vein', rx: /\bcephalic (vein|vena)/i, parents: ['v_axillary'] },
  { id: 'v_basilic', kind: 'vein', rx: /\bbasilic (vein|vena)/i, parents: ['v_axillary'] },
  { id: 'v_median_cubital', kind: 'vein', rx: /\b(median cubital|median antebrachial) (vein|vena)/i, parents: ['v_cephalic', 'v_basilic'] },
  { id: 'v_brachial', kind: 'vein', rx: /\bbrachial (vein|vena)/i, parents: ['v_axillary'] },
  { id: 'v_radial', kind: 'vein', rx: /\bradial (vein|vena)/i, parents: ['v_brachial'] },
  { id: 'v_ulnar', kind: 'vein', rx: /\bulnar (vein|vena)/i, parents: ['v_brachial'] },
  { id: 'v_dors_net_hand', kind: 'vein', rx: /\b(dorsal venous network of hand|rete venosum dorsale manus)/i, parents: ['v_cephalic', 'v_basilic'] },
  { id: 'v_dors_dig_hand', kind: 'vein', rx: /\b(dorsal digital veins? of hand|venae digitales dorsales manus)/i, parents: ['v_dors_net_hand'] },
  { id: 'v_palm_ven_arch', kind: 'vein', rx: /\b((superficial|deep) venous palmar arch|arcus venosus palmaris)/i, parents: ['v_radial', 'v_ulnar'] },
  { id: 'v_palm_dig_hand', kind: 'vein', rx: /\b(palmar digital veins?|venae digitales palmares)/i, parents: ['v_palm_ven_arch'] },

  // Abdomen / Portal veins
  { id: 'v_hepatic', kind: 'vein', rx: /\bhepatic vein/i, parents: ['v_ivc'] },
  { id: 'v_portal', kind: 'vein', midline: true, rx: /\bhepatic portal vein|portal vein/i, parents: ['v_hepatic'] },
  { id: 'v_splenic', kind: 'vein', rx: /\bsplenic vein/i, parents: ['v_portal'] },
  { id: 'v_smv', kind: 'vein', midline: true, rx: /\b(superior mesenteric|middle colic|colic|gastro\s*omental) vein/i, parents: ['v_portal'] },
  { id: 'v_imv', kind: 'vein', midline: true, rx: /\b(inferior mesenteric|sigmoid) vein/i, parents: ['v_splenic'] },
  { id: 'v_renal', kind: 'vein', rx: /\b(renal|intrarenal|lumbar) vein/i, parents: ['v_ivc'] },
  { id: 'v_gonadal', kind: 'vein', rx: /\b(testicular|ovarian|gonadal) vein/i, parents: ['v_ivc'] },

  // Lower Limb veins (complete superficial & deep chains from metatarsal/digital veins to IVC)
  { id: 'v_comm_iliac', kind: 'vein', rx: /\bcommon iliac vein|\bvena iliaca communis\b/i, parents: ['v_ivc'] },
  { id: 'v_int_iliac', kind: 'vein', rx: /\b(internal iliac|iliolumbar|superior gluteal|inferior gluteal|internal pudendal|lateral sacral) vein|\bdeep dorsal vein.*penis\b|\bvena iliaca interna\b/i, parents: ['v_comm_iliac'] },
  { id: 'v_ext_iliac', kind: 'vein', rx: /\b(external iliac|inferior epigastric) vein|\bvena iliaca externa\b/i, parents: ['v_comm_iliac'] },
  { id: 'v_femoral', kind: 'vein', rx: /\b(femoral|external pudendal|superficial epigastric) vein|\bsuperficial dorsal vein.*penis\b|\bvena femoralis\b/i, parents: ['v_ext_iliac'] },
  { id: 'v_great_saph', kind: 'vein', rx: /\b(great saphenous|perforating) vein|\bvena saphena magna\b/i, parents: ['v_femoral'] },
  { id: 'v_popliteal', kind: 'vein', rx: /\bpopliteal vein|\bvena poplitea\b/i, parents: ['v_femoral'] },
  { id: 'v_genicular', kind: 'vein', rx: /\b((superior lateral|superior medial|inferior lateral|inferior medial|middle) )?genicular vein|\b(superolateral|superomedial|inferolateral|inferomedial) genicular vein|\bgenicular\b.*\bvein|\b(venae|vena) genus\b|\bgenicularis\b/i, parents: ['v_popliteal'] },
  { id: 'v_small_saph', kind: 'vein', rx: /\bsmall saphenous vein|\bvena saphena parva\b/i, parents: ['v_popliteal'] },
  { id: 'v_ant_tibial', kind: 'vein', rx: /\banterior tibial vein|\bvenae tibiales anteriores\b/i, parents: ['v_popliteal'] },
  { id: 'v_post_tibial', kind: 'vein', rx: /\bposterior tibial vein|\bvenae tibiales posteriores\b/i, parents: ['v_popliteal'] },
  { id: 'v_fibular', kind: 'vein', rx: /\b(fibular|peroneal) vein|\bvenae fibulares\b/i, parents: ['v_post_tibial'] },
  { id: 'v_dors_ven_arch', kind: 'vein', rx: /\b(dorsal venous arch|intercapitular vein.*foot|arcus venosus dorsalis)/i, parents: ['v_great_saph', 'v_small_saph'] },
  { id: 'v_dors_metatarsal', kind: 'vein', rx: /\b(dorsal metatarsal veins?|venae metatarsales dorsales)/i, parents: ['v_dors_ven_arch'] },
  { id: 'v_dors_dig_foot', kind: 'vein', rx: /\b(dorsal digital veins? of foot|venae digitales dorsales pedis)/i, parents: ['v_dors_metatarsal'] },
  { id: 'v_plantar_vein', kind: 'vein', rx: /\b((medial|lateral) plantar veins?|venae plantares (mediales|laterales))/i, parents: ['v_post_tibial'] },
  { id: 'v_plant_ven_arch', kind: 'vein', rx: /\b(plantar venous arch|arcus venosus plantaris)/i, parents: ['v_plantar_vein'] },
  { id: 'v_plant_metatarsal', kind: 'vein', rx: /\b(plantar metatarsal veins?|venae metatarsales plantares)/i, parents: ['v_plant_ven_arch'] },
  { id: 'v_plant_dig_foot', kind: 'vein', rx: /\b(plantar digital veins?|venae digitales plantares)/i, parents: ['v_plant_metatarsal'] }
];

export const VESSEL_NODE_BY_ID = new Map(VESSEL_PARENT_MAP.map((n) => [n.id, n]));
export const VESSEL_CHILDREN_BY_ID = new Map();
VESSEL_PARENT_MAP.forEach((n) => {
  const plist = typeof n.parents === 'function'
    ? Array.from(new Set([...n.parents('left'), ...n.parents('right')]))
    : (n.parents || []);
  plist.forEach((pid) => {
    if (!VESSEL_CHILDREN_BY_ID.has(pid)) VESSEL_CHILDREN_BY_ID.set(pid, []);
    VESSEL_CHILDREN_BY_ID.get(pid).push(n.id);
  });
});

// Global canonical longest-path topological depths across the entire arterial tree (Kahn's algorithm).
// Guarantees: if artery A is an ancestor of artery B, ARTERIAL_TOPO_DEPTH.get(B) >= ARTERIAL_TOPO_DEPTH.get(A) + 1.
export const ARTERIAL_TOPO_DEPTH = (() => {
  const artNodes = VESSEL_PARENT_MAP.filter((n) => n.kind === 'artery');
  const artIds = new Set(artNodes.map((n) => n.id));
  const inDegree = new Map();
  const children = new Map();
  const depth = new Map();

  artNodes.forEach((n) => {
    inDegree.set(n.id, 0);
    children.set(n.id, []);
    depth.set(n.id, 0);
  });

  artNodes.forEach((n) => {
    const plist = typeof n.parents === 'function'
      ? Array.from(new Set([...n.parents('left'), ...n.parents('right')]))
      : (n.parents || []);
    const seenP = new Set();
    plist.forEach((pid) => {
      if (!artIds.has(pid) || pid === n.id || seenP.has(pid)) return;
      seenP.add(pid);
      children.get(pid).push(n.id);
      inDegree.set(n.id, (inDegree.get(n.id) || 0) + 1);
    });
  });

  const queue = [];
  inDegree.forEach((deg, id) => {
    if (deg === 0) queue.push(id);
  });

  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    const du = depth.get(u) || 0;
    const kids = children.get(u) || [];
    for (let i = 0; i < kids.length; i++) {
      const v = kids[i];
      if (du + 1 > (depth.get(v) || 0)) {
        depth.set(v, du + 1);
      }
      const nextDeg = (inDegree.get(v) || 1) - 1;
      inDegree.set(v, nextDeg);
      if (nextDeg === 0) queue.push(v);
    }
  }
  return depth;
})();

// Global canonical longest-path topological depths across the venous tree (reversed Kahn's algorithm).
// Distal tributaries start at depth 0; collectors and SVC/IVC/Right atrium fire strictly AFTER all their tributaries.
export const VENOUS_TOPO_DEPTH = (() => {
  const veinNodes = VESSEL_PARENT_MAP.filter((n) => n.kind === 'vein');
  const veinIds = new Set(veinNodes.map((n) => n.id));
  // Directed edge: tributary (child) -> collector (parent)
  const inDegree = new Map();
  const collectors = new Map();
  const depth = new Map();

  veinNodes.forEach((n) => {
    inDegree.set(n.id, 0);
    collectors.set(n.id, []);
    depth.set(n.id, 0);
  });

  veinNodes.forEach((n) => {
    const plist = typeof n.parents === 'function'
      ? Array.from(new Set([...n.parents('left'), ...n.parents('right')]))
      : (n.parents || []);
    const seenP = new Set();
    plist.forEach((pid) => {
      if (!veinIds.has(pid) || pid === n.id || seenP.has(pid)) return;
      seenP.add(pid);
      collectors.get(n.id).push(pid);
      inDegree.set(pid, (inDegree.get(pid) || 0) + 1);
    });
  });

  const queue = [];
  inDegree.forEach((deg, id) => {
    if (deg === 0) queue.push(id);
  });

  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    const du = depth.get(u) || 0;
    const cols = collectors.get(u) || [];
    for (let i = 0; i < cols.length; i++) {
      const p = cols[i];
      if (du + 1 > (depth.get(p) || 0)) {
        depth.set(p, du + 1);
      }
      const nextDeg = (inDegree.get(p) || 1) - 1;
      inDegree.set(p, nextDeg);
      if (nextDeg === 0) queue.push(p);
    }
  }
  return depth;
})();

// Unified recursive cranial nerve hierarchy (CN I–XII: upstream to root/nucleus, downstream to all named branches)
export const NERVE_PARENT_MAP = [
  // CN I — Olfactory
  { id: 'n_cn1_tract', cn: 'cn1', midline: false, rx: /\bolfactory\s+(bulb|tract|trigone|stria|striae)/i, parents: [] },
  { id: 'n_cn1_nerve', cn: 'cn1', rx: /\bolfactory\s+nerves?|nerv(us|i)\s+olfactori/i, parents: ['n_cn1_tract'] },

  // CN II — Optic
  { id: 'n_cn2_chiasm', cn: 'cn2', midline: true, rx: /\boptic\s+chiasm|chiasma\s+opticum/i, parents: [] },
  { id: 'n_cn2_tract', cn: 'cn2', rx: /\boptic\s+tract|tractus\s+opticus/i, parents: ['n_cn2_chiasm'] },
  { id: 'n_cn2_nerve', cn: 'cn2', rx: /\boptic\s+nerve|nervus\s+opticus/i, parents: ['n_cn2_chiasm'] },

  // CN III — Oculomotor
  { id: 'n_cn3_nuc', cn: 'cn3', rx: /\b(oculomotor\s+nucleus|accessory\s+nucleus\s+of\s+oculomotor)/i, parents: [] },
  { id: 'n_cn3_trunk', cn: 'cn3', rx: /^(?!.*(superior|inferior)\s+(branch|division|ramus)).*\b(oculomotor\s+nerve|nervus\s+oculomotorius)/i, parents: ['n_cn3_nuc'] },
  { id: 'n_cn3_sup', cn: 'cn3', rx: /\bsuperior\s+(branch|division|ramus).*oculomotor/i, parents: ['n_cn3_trunk'] },
  { id: 'n_cn3_inf', cn: 'cn3', rx: /\binferior\s+(branch|division|ramus).*oculomotor/i, parents: ['n_cn3_trunk'] },
  { id: 'n_cn3_cil', cn: 'cn3', rx: /\b(ciliary\s+ganglion|ganglion\s+ciliare)/i, parents: ['n_cn3_inf'] },
  { id: 'n_cn3_short_cil', cn: 'cn3', rx: /\bshort\s+ciliary\s+nerves?/i, parents: ['n_cn3_cil'] },

  // CN IV — Trochlear
  { id: 'n_cn4_nuc', cn: 'cn4', rx: /\btrochlear\s+nucleus/i, parents: [] },
  { id: 'n_cn4_trunk', cn: 'cn4', rx: /\b(trochlear\s+nerve|nervus\s+trochlearis)/i, parents: ['n_cn4_nuc'] },

  // CN V — Trigeminal (complete V1 / V2 / V3 hierarchy with non-overlapping regexes)
  { id: 'n_cn5_root', cn: 'cn5', rx: /\b(sensory|motor)\s+root\s+of\s+trigeminal|trigeminal\s+(ganglion|nucleus)|gasserian/i, parents: [] },
  { id: 'n_cn5_trunk', cn: 'cn5', rx: /^(?!.*(ophthalmic|maxillary|mandibular|ganglion|nucleus|root)).*\b(trigeminal\s+nerve|nervus\s+trigeminus)/i, parents: ['n_cn5_root'] },

  // V1 — Ophthalmic nerve
  { id: 'n_cn5_v1', cn: 'cn5', rx: /^(?!.*(frontal|supraorbital|supratrochlear|nasociliary|infratrochlear|ethmoidal|ciliary|lacrimal|meningeal)).*\b(ophthalmic\s+nerve|nervus\s+ophthalmicus)/i, parents: ['n_cn5_trunk'] },
  { id: 'n_cn5_v1_frontal', cn: 'cn5', rx: /^(?!.*(supraorbital|supratrochlear)).*\bfrontal\s+nerves?\b/i, parents: ['n_cn5_v1'] },
  { id: 'n_cn5_v1_supraorbital', cn: 'cn5', rx: /\bsupraorbital\s+nerves?\b/i, parents: ['n_cn5_v1_frontal'] },
  { id: 'n_cn5_v1_supratrochlear', cn: 'cn5', rx: /\bsupratrochlear\s+nerves?\b/i, parents: ['n_cn5_v1_frontal'] },
  { id: 'n_cn5_v1_nasociliary', cn: 'cn5', rx: /^(?!.*(ciliary|ethmoidal|infratrochlear)).*\bnasociliary\s+nerves?\b/i, parents: ['n_cn5_v1'] },
  { id: 'n_cn5_v1_long_cil', cn: 'cn5', rx: /\blong\s+ciliary\s+nerves?\b/i, parents: ['n_cn5_v1_nasociliary'] },
  { id: 'n_cn5_v1_ethmoidal', cn: 'cn5', rx: /\b(anterior|posterior)?\s*ethmoidal\s+nerves?\b/i, parents: ['n_cn5_v1_nasociliary'] },
  { id: 'n_cn5_v1_infratrochlear', cn: 'cn5', rx: /\binfratrochlear\s+nerves?\b/i, parents: ['n_cn5_v1_nasociliary'] },
  { id: 'n_cn5_v1_lacrimal', cn: 'cn5', rx: /\blacrimal\s+nerves?\b/i, parents: ['n_cn5_v1'] },

  // V2 — Maxillary nerve
  { id: 'n_cn5_v2', cn: 'cn5', rx: /^(?!.*(meningeal|infraorbital|zygomatic|alveolar|palatine|pterygopalatine|nasal|branch\s+of\s+maxillary)).*\b(maxillary\s+nerve|nervus\s+maxillaris)/i, parents: ['n_cn5_trunk'] },
  { id: 'n_cn5_v2_meningeal', cn: 'cn5', rx: /\bmeningeal\s+branch.*maxillary/i, parents: ['n_cn5_v2'] },
  { id: 'n_cn5_v2_infraorbital', cn: 'cn5', rx: /\binfraorbital\s+nerves?\b/i, parents: ['n_cn5_v2'] },
  { id: 'n_cn5_v2_sup_alveolar', cn: 'cn5', rx: /\b(superior\s+(anterior|middle|posterior)?\s*alveolar|anterior\s+superior\s+alveolar|middle\s+superior\s+alveolar|posterior\s+superior\s+alveolar)\s+nerves?\b/i, parents: ['n_cn5_v2'] },
  { id: 'n_cn5_v2_zygomatic', cn: 'cn5', rx: /\bzygomatic(ofacial|otemporal)?\s+nerves?\b/i, parents: ['n_cn5_v2'] },
  { id: 'n_cn5_v2_palatine', cn: 'cn5', rx: /\b(greater|lesser|naso)?palatine\s+nerves?\b/i, parents: ['n_cn5_v2'] },
  { id: 'n_cn5_v2_pterygopalatine', cn: 'cn5', rx: /\b(pterygopalatine\s+(ganglion|nerves?)|posterior\s+superior\s+nasal)\b/i, parents: ['n_cn5_v2'] },

  // V3 — Mandibular nerve
  { id: 'n_cn5_v3', cn: 'cn5', rx: /^(?!.*(division|meningeal|buccal|masseteric|temporal|pterygoid|alveolar|mental|lingual|auriculotemporal|mylohyoid|branch\s+of\s+mandibular)).*\b(mandibular\s+nerve|nervus\s+mandibularis)/i, parents: ['n_cn5_trunk'] },
  { id: 'n_cn5_v3_meningeal', cn: 'cn5', rx: /\bmeningeal\s+branch.*mandibular/i, parents: ['n_cn5_v3'] },
  { id: 'n_cn5_v3_ant_div', cn: 'cn5', rx: /\banterior\s+division\s+of\s+mandibular/i, parents: ['n_cn5_v3'] },
  { id: 'n_cn5_v3_buccal', cn: 'cn5', rx: /\bbuccal\s+nerves?\b/i, parents: ['n_cn5_v3_ant_div'] },
  { id: 'n_cn5_v3_masseteric', cn: 'cn5', rx: /\bmasseteric\s+nerves?\b/i, parents: ['n_cn5_v3_ant_div'] },
  { id: 'n_cn5_v3_deep_temp', cn: 'cn5', rx: /\bdeep\s+temporal\s+nerves?\b/i, parents: ['n_cn5_v3_ant_div'] },
  { id: 'n_cn5_v3_pterygoid', cn: 'cn5', rx: /\b(medial|lateral)\s+pterygoid\s+nerves?|nerve\s+to\s+(medial|lateral)\s+pterygoid\b/i, parents: ['n_cn5_v3_ant_div'] },
  { id: 'n_cn5_v3_post_div', cn: 'cn5', rx: /\bposterior\s+division\s+of\s+mandibular/i, parents: ['n_cn5_v3'] },
  { id: 'n_cn5_v3_inf_alveolar', cn: 'cn5', rx: /\binferior\s+alveolar\s+nerves?\b/i, parents: ['n_cn5_v3_post_div'] },
  { id: 'n_cn5_v3_mental', cn: 'cn5', rx: /\bmental\s+nerves?\b/i, parents: ['n_cn5_v3_inf_alveolar'] },
  { id: 'n_cn5_v3_mylohyoid', cn: 'cn5', rx: /\bmylohyoid\s+nerves?|nerve\s+to\s+mylohyoid\b/i, parents: ['n_cn5_v3_inf_alveolar'] },
  { id: 'n_cn5_v3_lingual', cn: 'cn5', rx: /\blingual\s+nerves?\b/i, parents: ['n_cn5_v3_post_div'] },
  { id: 'n_cn5_v3_auriculotemporal', cn: 'cn5', rx: /\bauriculotemporal\s+nerves?\b/i, parents: ['n_cn5_v3_post_div'] },

  // CN VI — Abducens
  { id: 'n_cn6_nuc', cn: 'cn6', rx: /\babducens\s+nucleus/i, parents: [] },
  { id: 'n_cn6_trunk', cn: 'cn6', rx: /\b(abducens\s+nerve|abducent\s+nerve|nervus\s+abducens)/i, parents: ['n_cn6_nuc'] },

  // CN VII — Facial
  { id: 'n_cn7_nuc', cn: 'cn7', rx: /\b(facial\s+nucleus|geniculate\s+ganglion|ganglion\s+geniculi)/i, parents: [] },
  { id: 'n_cn7_trunk', cn: 'cn7', rx: /^(?!.*(branch|branches|ramus|rami|chorda|petrosal|stapedius|auricular)).*\b(facial\s+nerve|nervus\s+facialis)/i, parents: ['n_cn7_nuc'] },
  { id: 'n_cn7_greater_petrosal', cn: 'cn7', rx: /\b(greater\s+petrosal|petrosus\s+major)/i, parents: ['n_cn7_trunk'] },
  { id: 'n_cn7_stapedius', cn: 'cn7', rx: /\b(stapedius\s+nerve|nerve\s+to\s+stapedius)/i, parents: ['n_cn7_trunk'] },
  { id: 'n_cn7_chorda_tympani', cn: 'cn7', rx: /\bchorda\s+tympani/i, parents: ['n_cn7_trunk'] },
  { id: 'n_cn7_post_auricular', cn: 'cn7', rx: /\bposterior\s+auricular\s+nerve/i, parents: ['n_cn7_trunk'] },
  { id: 'n_cn7_temporal', cn: 'cn7', rx: /\btemporal\s+(branch|branches|ramus|rami).*facial/i, parents: ['n_cn7_trunk'] },
  { id: 'n_cn7_zygomatic', cn: 'cn7', rx: /\bzygomatic\s+(branch|branches|ramus|rami).*facial/i, parents: ['n_cn7_trunk'] },
  { id: 'n_cn7_buccal', cn: 'cn7', rx: /\bbuccal\s+(branch|branches|ramus|rami).*facial/i, parents: ['n_cn7_trunk'] },
  { id: 'n_cn7_marg_mand', cn: 'cn7', rx: /\bmarginal\s+mandibular\s+(branch|branches|ramus|rami)/i, parents: ['n_cn7_trunk'] },
  { id: 'n_cn7_cervical', cn: 'cn7', rx: /\bcervical\s+(branch|branches|ramus|rami).*facial/i, parents: ['n_cn7_trunk'] },

  // CN VIII — Vestibulocochlear
  { id: 'n_cn8_trunk', cn: 'cn8', rx: /\b(vestibulocochlear\s+nerve|nervus\s+vestibulocochlearis|acoustic\s+nerve)/i, parents: [] },
  { id: 'n_cn8_vest', cn: 'cn8', rx: /^(?!.*nucleus).*\bvestibular\s+(nerve|division|ganglion)/i, parents: ['n_cn8_trunk'] },
  { id: 'n_cn8_coch', cn: 'cn8', rx: /^(?!.*nucleus).*\bcochlear\s+(nerve|division|ganglion)/i, parents: ['n_cn8_trunk'] },

  // CN IX — Glossopharyngeal
  { id: 'n_cn9_trunk', cn: 'cn9', rx: /^(?!.*(branch|branches|ramus|rami|tympanic|petrosal|carotid\s+sinus)).*\b(glossopharyngeal\s+nerve|nervus\s+glossopharyngeus)/i, parents: [] },
  { id: 'n_cn9_tympanic', cn: 'cn9', rx: /\btympanic\s+nerve/i, parents: ['n_cn9_trunk'] },
  { id: 'n_cn9_lesser_petrosal', cn: 'cn9', rx: /\b(lesser\s+petrosal|petrosus\s+minor)/i, parents: ['n_cn9_tympanic'] },
  { id: 'n_cn9_carotid_sinus', cn: 'cn9', rx: /\bcarotid\s+sinus\s+nerve/i, parents: ['n_cn9_trunk'] },
  { id: 'n_cn9_pharyngeal', cn: 'cn9', rx: /\bpharyngeal\s+(branch|branches|ramus|rami).*glossopharyn/i, parents: ['n_cn9_trunk'] },
  { id: 'n_cn9_tonsillar', cn: 'cn9', rx: /\btonsillar\s+(branch|branches|ramus|rami).*glossopharyn/i, parents: ['n_cn9_trunk'] },
  { id: 'n_cn9_lingual', cn: 'cn9', rx: /\blingual\s+(branch|branches|ramus|rami).*glossopharyn/i, parents: ['n_cn9_trunk'] },

  // CN X — Vagus
  { id: 'n_cn10_nuc', cn: 'cn10', rx: /\b(vagal\s+nucleus|nucleus\s+of\s+vagus|posterior\s+nucleus\s+of\s+vagus|dorsal\s+nucleus\s+of\s+vagus)/i, parents: [] },
  { id: 'n_cn10_trunk', cn: 'cn10', rx: /^(?!.*(branch|branches|ramus|rami|laryngeal|auricular|pharyngeal|cardiac|pulmonary|esophageal|oesophageal|gastric)).*\b(vagus\s+nerve|nervus\s+vagus|(anterior|posterior)\s+vagal\s+trunk)/i, parents: ['n_cn10_nuc'] },
  { id: 'n_cn10_auricular', cn: 'cn10', rx: /\bauricular\s+(branch|ramus).*vagus/i, parents: ['n_cn10_trunk'] },
  { id: 'n_cn10_pharyngeal', cn: 'cn10', rx: /\bpharyngeal\s+(branch|branches|ramus|rami).*vagus/i, parents: ['n_cn10_trunk'] },
  { id: 'n_cn10_sup_laryngeal', cn: 'cn10', rx: /\b(superior|internal|external)\s+laryngeal\s+nerves?/i, parents: ['n_cn10_trunk'] },
  { id: 'n_cn10_recurrent_laryngeal', cn: 'cn10', rx: /\b(recurrent\s+laryngeal|laryngeus\s+recurrens)/i, parents: ['n_cn10_trunk'] },
  { id: 'n_cn10_cardiac', cn: 'cn10', rx: /\bcardiac\s+(branch|branches|plexus).*vagus/i, parents: ['n_cn10_trunk'] },
  { id: 'n_cn10_pulmonary', cn: 'cn10', rx: /\bpulmonary\s+(branch|branches|plexus).*vagus/i, parents: ['n_cn10_trunk'] },
  { id: 'n_cn10_esophageal', cn: 'cn10', rx: /\b(esophageal|oesophageal)\s+(branch|branches|plexus)/i, parents: ['n_cn10_trunk'] },
  { id: 'n_cn10_gastric', cn: 'cn10', rx: /\b(gastric|hepatic|celiac|renal)\s+(branch|branches|plexus).*vagus/i, parents: ['n_cn10_trunk'] },

  // CN XI — Accessory (strictly excludes oculomotor, artery, vein, parotid, pancreatic, ligament, visual)
  { id: 'n_cn11_nuc', cn: 'cn11', rx: /\bnucleus\s+of\s+accessory\s+nerve/i, parents: [] },
  { id: 'n_cn11_trunk', cn: 'cn11', rx: /^(?!.*(oculomotor|branch|ramus|root)).*\b(accessory\s+nerve|nervus\s+accessorius|spinal\s+accessory)\b/i, parents: ['n_cn11_nuc'] },
  { id: 'n_cn11_cranial_root', cn: 'cn11', rx: /^(?!.*oculomotor).*\b(cranial\s+root.*accessor|radix\s+cranialis.*accessor|internal\s+branch.*accessor)/i, parents: ['n_cn11_trunk'] },
  { id: 'n_cn11_spinal_root', cn: 'cn11', rx: /^(?!.*oculomotor).*\b(spinal\s+root.*accessor|radix\s+spinalis.*accessor|external\s+branch.*accessor)/i, parents: ['n_cn11_trunk'] },
  { id: 'n_cn11_scm_trap', cn: 'cn11', rx: /^(?!.*oculomotor).*\b(trapezial|sternocleidomastoid).*accessor/i, parents: ['n_cn11_spinal_root'] },

  // CN XII — Hypoglossal (including C1 hitchhiking fibers & tongue muscles)
  { id: 'n_cn12_nuc', cn: 'cn12', rx: /\bhypoglossal\s+nucleus/i, parents: [] },
  { id: 'n_cn12_trunk', cn: 'cn12', rx: /^(?!.*(branch|branches|ramus|rami|ansa|thyrohyoid|geniohyoid|genioglossus|hyoglossus|styloglossus)).*\b(hypoglossal\s+nerve|nervus\s+hypoglossus)/i, parents: ['n_cn12_nuc'] },
  { id: 'n_cn12_c1_sup_ansa', cn: 'cn12', rx: /\b(ansa\s+cervicalis|(descending|superior)\s+root\s+of\s+ansa)/i, parents: ['n_cn12_trunk'] },
  { id: 'n_cn12_c1_thyrohyoid', cn: 'cn12', rx: /\b(nerve\s+to\s+thyrohyoid|thyrohyoid\s+branch.*(hypogloss|c1))/i, parents: ['n_cn12_trunk'] },
  { id: 'n_cn12_c1_geniohyoid', cn: 'cn12', rx: /\b(nerve\s+to\s+geniohyoid|geniohyoid\s+branch.*(hypogloss|c1))/i, parents: ['n_cn12_trunk'] },
  { id: 'n_cn12_lingual', cn: 'cn12', rx: /\b(lingual|muscular)\s+(branch|branches|ramus|rami).*hypogloss/i, parents: ['n_cn12_trunk'] },
  { id: 'n_cn12_extrinsic', cn: 'cn12', rx: /\b(genioglossus|hyoglossus|styloglossus)\s+(branch|nerve)/i, parents: ['n_cn12_lingual'] },
  { id: 'n_cn12_intrinsic', cn: 'cn12', rx: /\bintrinsic\s+(tongue|lingual)\s+(branch|muscles?).*hypogloss/i, parents: ['n_cn12_lingual'] },

  // --- Cervical Plexus (C1–C4) ---
  { id: 'n_cp_plexus', family: 'cervical_plexus', rootLevel: 'C1–C4', rx: /\b(cervical\s+plexus|plexus\s+cervicalis)\b/i, parents: [] },
  { id: 'n_cp_lesser_occipital', family: 'cervical_plexus', rootLevel: 'C2', rx: /\blesser\s+occipital\s+nerves?\b/i, parents: ['n_cp_plexus'] },
  { id: 'n_cp_great_auricular', family: 'cervical_plexus', rootLevel: 'C2–C3', rx: /\bgreat\s+auricular\s+nerves?\b/i, parents: ['n_cp_plexus'] },
  { id: 'n_cp_trans_cervical', family: 'cervical_plexus', rootLevel: 'C2–C3', rx: /\btransverse\s+cervical\s+nerves?\b/i, parents: ['n_cp_plexus'] },
  { id: 'n_cp_supraclavicular', family: 'cervical_plexus', rootLevel: 'C3–C4', rx: /\bsupraclavicular\s+nerves?\b/i, parents: ['n_cp_plexus'] },
  { id: 'n_cp_phrenic', family: 'cervical_plexus', rootLevel: 'C3–C5', rx: /\bphrenic\s+nerves?\b/i, parents: ['n_cp_plexus'] },

  // --- Lower-Limb & Lumbosacral / Lumbar Plexus Nerves (bilateral via side matching) ---
  { id: 'n_ll_lumbar_plexus', family: 'lower_limb', rx: /\b(lumbar\s+plexus|plexus\s+lumbalis)\b/i, parents: [] },
  { id: 'n_ll_femoral', family: 'lower_limb', rx: /^(?!.*(cutaneous|genitofemoral|obturator|saphenous|infrapatellar)).*\b(femoral\s+nerve|nervus\s+femoralis)\b/i, parents: ['n_ll_lumbar_plexus'] },
  { id: 'n_ll_femoral_ant_cut', family: 'lower_limb', rx: /\b(anterior\s+cutaneous\s+branches?\s+of\s+femoral|anterior\s+femoral\s+cutaneous|rami\s+cutanei\s+anteriores\s+nervi\s+femoralis)\b/i, parents: ['n_ll_femoral'] },
  { id: 'n_ll_femoral_div', family: 'lower_limb', rx: /\b(anterior|posterior)\s+division\s+of\s+femoral\s+nerve\b/i, parents: ['n_ll_femoral'] },
  { id: 'n_ll_saphenous', family: 'lower_limb', rx: /^(?!.*(infrapatellar|crural)).*\b(saphenous\s+nerve|nervus\s+sapheno?us)\b/i, parents: ['n_ll_femoral'] },
  { id: 'n_ll_infrapatellar', family: 'lower_limb', rx: /\b(infrapatellar\s+branch.*saphen|ramus\s+infrapatellaris\s+nervi\s+sapheni)\b/i, parents: ['n_ll_saphenous'] },
  { id: 'n_ll_med_crural_saph', family: 'lower_limb', rx: /\b(medial\s+crural\s+cutaneous|rami\s+cutanei\s+cruris\s+mediales\s+nervi\s+sapheni)\b/i, parents: ['n_ll_saphenous'] },

  { id: 'n_ll_obturator', family: 'lower_limb', rx: /^(?!.*(anterior|posterior)\s+(branch|division)|ramus\s+(anterior|posterior)).*\b(obturator\s+nerve|nervus\s+obturatorius)\b/i, parents: ['n_ll_lumbar_plexus'] },
  { id: 'n_ll_obturator_ant', family: 'lower_limb', rx: /\b(anterior\s+(branch|division)\s+of\s+obturator|ramus\s+anterior\s+nervi\s+obturatorii)\b/i, parents: ['n_ll_obturator'] },
  { id: 'n_ll_obturator_post', family: 'lower_limb', rx: /\b(posterior\s+(branch|division)\s+of\s+obturator|ramus\s+posterior\s+nervi\s+obturatorii)\b/i, parents: ['n_ll_obturator'] },

  { id: 'n_ll_lfcn', family: 'lower_limb', rx: /\b(lateral\s+femoral\s+cutaneous|lateral\s+cutaneous\s+nerve\s+of\s+thigh|nervus\s+cutaneus\s+femoris\s+lateralis)\b/i, parents: ['n_ll_lumbar_plexus'] },
  { id: 'n_ll_genitofemoral', family: 'lower_limb', rx: /^(?!.*(femoral|genital)\s+branch|ramus\s+(femoralis|genitalis)).*\b(genitofemoral\s+nerve|nervus\s+genitofemoralis)\b/i, parents: ['n_ll_lumbar_plexus'] },
  { id: 'n_ll_gf_fem', family: 'lower_limb', rx: /\b(femoral\s+branch\s+of\s+genitofemoral|ramus\s+femoralis\s+nervi\s+genitofemoralis)\b/i, parents: ['n_ll_genitofemoral'] },
  { id: 'n_ll_gf_gen', family: 'lower_limb', rx: /\b(genital\s+branch\s+of\s+genitofemoral|ramus\s+genitalis\s+nervi\s+genitofemoralis)\b/i, parents: ['n_ll_genitofemoral'] },
  { id: 'n_ll_ilioinguinal', family: 'lower_limb', rx: /\b(ilio\s*inguinal\s+nerve|nervus\s+ilioinguinalis)\b/i, parents: ['n_ll_lumbar_plexus'] },
  { id: 'n_ll_iliohypogastric', family: 'lower_limb', rx: /\b(ilio\s*hypogastric\s+nerve|nervus\s+iliohypogastricus)\b/i, parents: ['n_ll_lumbar_plexus'] },

  { id: 'n_ll_sacral_plexus', family: 'lower_limb', rx: /\b(sacral\s+plexus|lumbosacral\s+(plexus|trunk)|plexus\s+sacralis|truncus\s+lumbosacralis)\b/i, parents: [] },
  { id: 'n_ll_sup_gluteal', family: 'lower_limb', rx: /\b(superior\s+gluteal\s+nerve|nervus\s+gluteus\s+superior)\b/i, parents: ['n_ll_sacral_plexus'] },
  { id: 'n_ll_inf_gluteal', family: 'lower_limb', rx: /\b(inferior\s+gluteal\s+nerve|nervus\s+gluteus\s+inferior)\b/i, parents: ['n_ll_sacral_plexus'] },
  { id: 'n_ll_pudendal', family: 'lower_limb', rx: /\b(pudendal\s+nerve|nervus\s+pudendus)\b/i, parents: ['n_ll_sacral_plexus'] },
  { id: 'n_ll_pfcn', family: 'lower_limb', rx: /^(?!.*(anterior|posterior)\s+root|radix\s+(anterior|posterior)).*\b(posterior\s+femoral\s+cutaneous|posterior\s+cutaneous\s+nerve\s+of\s+thigh|nervus\s+cutaneus\s+femoris\s+posterior)\b/i, parents: ['n_ll_sacral_plexus'] },
  { id: 'n_ll_pfcn_root', family: 'lower_limb', rx: /\b((anterior|posterior)\s+root\s+of\s+posterior\s+femoral\s+cutaneous|radix\s+(anterior|posterior)\s+nervi\s+cutanei\s+femoris\s+posterioris)\b/i, parents: ['n_ll_pfcn'] },
  { id: 'n_ll_piriformis', family: 'lower_limb', rx: /\b(nerve\s+to\s+piriformis|nervus\s+musculi\s+piriformis)\b/i, parents: ['n_ll_sacral_plexus'] },
  { id: 'n_ll_quad_fem', family: 'lower_limb', rx: /\b(nerve\s+to\s+quadratus\s+femoris|nervus\s+musculi\s+quadrati\s+femoris)\b/i, parents: ['n_ll_sacral_plexus'] },

  // Sciatic -> Tibial lineage
  { id: 'n_ll_sciatic', family: 'lower_limb', rx: /\b(sciatic\s+nerve|nervus\s+ischiadicus)\b/i, parents: ['n_ll_sacral_plexus'] },
  { id: 'n_ll_tibial', family: 'lower_limb', rx: /^(?!.*(plantar|sural|calcaneal)).*\b(tibial\s+nerve|nervus\s+tibialis)\b/i, parents: ['n_ll_sciatic'] },
  { id: 'n_ll_med_sural_cut', family: 'lower_limb', rx: /\b(medial\s+sural\s+cutaneous|nervus\s+cutaneus\s+surae\s+medialis)\b/i, parents: ['n_ll_tibial'] },
  { id: 'n_ll_sural', family: 'lower_limb', rx: /^(?!.*(medial\s+sural|lateral\s+sural|communicating|communicans)).*\b(sural\s+nerve|nervus\s+suralis)\b/i, parents: ['n_ll_med_sural_cut', 'n_ll_sural_comm'] },
  { id: 'n_ll_calcaneal', family: 'lower_limb', rx: /\b(calcaneal\s+branch|rami\s+calcanei)\b/i, parents: ['n_ll_tibial'] },
  { id: 'n_ll_med_plantar', family: 'lower_limb', rx: /^(?!.*\bdigital\b).*\b(medial\s+plantar\s+nerve|nervus\s+plantaris\s+medialis)\b/i, parents: ['n_ll_tibial'] },
  { id: 'n_ll_med_plantar_dig', family: 'lower_limb', rx: /\b((common|proper)\s+plantar\s+digital\s+branches?\s+of\s+medial\s+plantar|nervi\s+digitales\s+plantares\s+(communes|proprii)\s+nervi\s+plantaris\s+medialis)\b/i, parents: ['n_ll_med_plantar'] },
  { id: 'n_ll_lat_plantar', family: 'lower_limb', rx: /^(?!.*\bdigital\b).*\b(lateral\s+plantar\s+nerve|nervus\s+plantaris\s+lateralis)\b/i, parents: ['n_ll_tibial'] },
  { id: 'n_ll_lat_plantar_dig', family: 'lower_limb', rx: /\b((common|proper)\s+plantar\s+digital\s+branches?\s+of\s+lateral\s+plantar|nervi\s+digitales\s+plantares\s+(communes|proprii)\s+nervi\s+plantaris\s+lateralis)\b/i, parents: ['n_ll_lat_plantar'] },

  // Sciatic -> Common fibular (peroneal) lineage
  { id: 'n_ll_common_fibular', family: 'lower_limb', rootLevel: 'L4–S2', rx: /^(?!.*(communicating|communicans|superficial|deep|sural)).*\b(common\s+(fibular|peroneal)\s+nerve|nervus\s+fibularis\s+communis)\b/i, parents: ['n_ll_sciatic'] },
  { id: 'n_ll_lat_sural_cut', family: 'lower_limb', rx: /\b(lateral\s+sural\s+cutaneous|nervus\s+cutaneus\s+surae\s+lateralis)\b/i, parents: ['n_ll_common_fibular'] },
  { id: 'n_ll_sural_comm', family: 'lower_limb', rx: /\b(sural\s+communicating|fibular\s+communicating|ramus\s+communicans\s+fibularis)\b/i, parents: ['n_ll_common_fibular'] },
  { id: 'n_ll_sup_fibular', family: 'lower_limb', rx: /^(?!.*(dorsal\s+digital|medial\s+dorsal|intermediate\s+dorsal)).*\b(superficial\s+(fibular|peroneal)\s+nerve|nervus\s+fibularis\s+superficialis)\b/i, parents: ['n_ll_common_fibular'] },
  { id: 'n_ll_med_dors_cut', family: 'lower_limb', rx: /\b(medial\s+dorsal\s+cutaneous\s+nerve\s+of\s+foot|nervus\s+cutaneus\s+dorsalis\s+medialis)\b/i, parents: ['n_ll_sup_fibular'] },
  { id: 'n_ll_int_dors_cut', family: 'lower_limb', rx: /\b(intermediate\s+dorsal\s+cutaneous\s+nerve\s+of\s+foot|nervus\s+cutaneus\s+dorsalis\s+intermedius)\b/i, parents: ['n_ll_sup_fibular'] },
  { id: 'n_ll_sup_fib_dig', family: 'lower_limb', rx: /\b(dorsal\s+digital\s+branches?\s+of\s+superficial\s+(fibular|peroneal)|nervi\s+digitales\s+dorsales\s+pedis\b(?!\s+nervi\s+fibularis\s+profundi))\b/i, parents: ['n_ll_sup_fibular'] },
  { id: 'n_ll_deep_fibular', family: 'lower_limb', rx: /^(?!.*(muscular|dorsal\s+digital)).*\b(deep\s+(fibular|peroneal)\s+nerve|nervus\s+fibularis\s+profundus)\b/i, parents: ['n_ll_common_fibular'] },
  { id: 'n_ll_deep_fib_musc', family: 'lower_limb', rx: /\b(muscular\s+branches?\s+of\s+deep\s+(fibular|peroneal)|rami\s+musculares\s+nervi\s+fibularis\s+profundi)\b/i, parents: ['n_ll_deep_fibular'] },
  { id: 'n_ll_deep_fib_dig', family: 'lower_limb', rx: /\b(dorsal\s+digital\s+branches?\s+of\s+deep\s+(fibular|peroneal)|nervi\s+digitales\s+dorsales\s+pedis\s+nervi\s+fibularis\s+profundi)\b/i, parents: ['n_ll_deep_fibular'] },

  // --- Upper-Limb / Brachial Plexus Nerves (bilateral via side matching) ---
  { id: 'n_ul_brachial_plexus', family: 'upper_limb', rootLevel: 'C5–T1', rx: /\b(brachial\s+plexus|plexus\s+brachialis)\b/i, parents: [] },
  { id: 'n_ul_dorsal_scapular', family: 'upper_limb', rootLevel: 'C5', rx: /\bdorsal\s+scapular\s+nerves?\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_long_thoracic', family: 'upper_limb', rootLevel: 'C5–C7', rx: /\blong\s+thoracic\s+nerves?\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_suprascapular', family: 'upper_limb', rootLevel: 'C5–C6', rx: /\bsuprascapular\s+nerves?\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_subclavian', family: 'upper_limb', rootLevel: 'C5–C6', rx: /\b(nerve\s+to\s+subclavius|subclavian\s+nerve)\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_pectoral', family: 'upper_limb', rootLevel: 'C5–T1', rx: /\b(lateral|medial)\s+pectoral\s+nerves?\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_subscapular', family: 'upper_limb', rootLevel: 'C5–C6', rx: /\b(superior|upper|inferior|lower)\s+subscapular\s+nerves?\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_thoracodorsal', family: 'upper_limb', rootLevel: 'C6–C8', rx: /\bthoracodorsal\s+nerves?\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_med_brach_cut', family: 'upper_limb', rootLevel: 'C8–T1', rx: /\bmedial\s+(brachial\s+cutaneous|cutaneous\s+nerve\s+of\s+arm)\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_med_antebrach_cut', family: 'upper_limb', rootLevel: 'C8–T1', rx: /\bmedial\s+(antebrachial\s+cutaneous|cutaneous\s+nerve\s+of\s+forearm)\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_axillary', family: 'upper_limb', rootLevel: 'C5–C6', rx: /\b(axillary\s+nerve|nervus\s+axillaris|superior\s+lateral\s+brachial\s+cutaneous)\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_musculocutaneous', family: 'upper_limb', rootLevel: 'C5–C7', rx: /\b(musculocutaneous\s+nerve|nervus\s+musculocutaneus)\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_lat_antebrach_cut', family: 'upper_limb', rx: /\b(lateral\s+antebrachial\s+cutaneous|lateral\s+cutaneous\s+nerve\s+of\s+forearm|nervus\s+cutaneus\s+antebrachii\s+lateralis)\b/i, parents: ['n_ul_musculocutaneous'] },
  { id: 'n_ul_median', family: 'upper_limb', rootLevel: 'C5–T1', rx: /^(?!.*(anterior\s+interosseous|palmar\s+digital|recurrent)).*\b(median\s+nerve|nervus\s+medianus)\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_median_dig', family: 'upper_limb', rx: /\b((common|proper)\s+palmar\s+digital\s+branches?\s+of\s+median)\b/i, parents: ['n_ul_median'] },
  { id: 'n_ul_ain', family: 'upper_limb', rx: /\b(anterior\s+interosseous\s+nerve|nervus\s+interosseus\s+antebrachii\s+anterior)\b/i, parents: ['n_ul_median'] },
  { id: 'n_ul_ulnar', family: 'upper_limb', rootLevel: 'C8–T1', rx: /^(?!.*(dorsal|palmar\s+digital)).*\b(ulnar\s+nerve|nervus\s+ulnaris)\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_ulnar_br', family: 'upper_limb', rx: /\b((dorsal\s+branch|dorsal\s+digital\s+branches?|(common|proper)\s+palmar\s+digital\s+branches?)\s+of\s+ulnar)\b/i, parents: ['n_ul_ulnar'] },
  { id: 'n_ul_radial', family: 'upper_limb', rootLevel: 'C5–T1', rx: /^(?!.*(posterior\s+interosseous|superficial\s+branch|deep\s+branch|inferior\s+lateral\s+brachial|posterior\s+antebrachial)).*\b(radial\s+nerve|nervus\s+radialis)\b/i, parents: ['n_ul_brachial_plexus'] },
  { id: 'n_ul_radial_cut', family: 'upper_limb', rx: /\b(inferior\s+lateral\s+brachial\s+cutaneous|posterior\s+antebrachial\s+cutaneous)\b/i, parents: ['n_ul_radial'] },
  { id: 'n_ul_deep_radial', family: 'upper_limb', rx: /\bdeep\s+branch\s+of\s+radial\s+nerve\b/i, parents: ['n_ul_radial'] },
  { id: 'n_ul_pin', family: 'upper_limb', rx: /\b(posterior\s+interosseous\s+nerve|nervus\s+interosseus\s+antebrachii\s+posterior)\b/i, parents: ['n_ul_deep_radial', 'n_ul_radial'] },
  { id: 'n_ul_radial_sup', family: 'upper_limb', rx: /\b(superficial\s+branch\s+of\s+radial\s+nerve|ramus\s+superficialis\s+nervi\s+radialis)\b/i, parents: ['n_ul_radial'] },

  // --- Spinal Cord / Thoracic / Autonomic Trunk Nerves ---
  { id: 'n_tr_spinal_cord', family: 'trunk', rx: /\b(spinal\s+cord|medulla\s+spinalis|cauda\s+equina)\b/i, parents: [] },
  { id: 'n_tr_spinal_root', family: 'trunk', rx: /\b((anterior|posterior)\s+root\s+of\s+spinal\s+nerv\w*|spinal\s+ganglion)\b/i, parents: ['n_tr_spinal_cord'] },
  { id: 'n_tr_rami', family: 'trunk', rx: /\b(anterior|posterior|ventral|dorsal)\s+ram(us|i)\s+of\s+spinal\s+nerv/i, parents: ['n_tr_spinal_root'] },
  { id: 'n_tr_intercostal', family: 'trunk', rx: /\bintercostal\s+nerves?\b/i, parents: ['n_tr_rami'] },
  { id: 'n_tr_subcostal', family: 'trunk', rx: /\bsubcostal\s+nerves?\b/i, parents: ['n_tr_rami'] },
  { id: 'n_tr_sympathetic', family: 'trunk', rx: /\b(sympathetic\s+(trunk|nerves?|ganglia)|ganglia\s+of\s+sympathetic\s+trunk)\b/i, parents: ['n_tr_spinal_cord'] },
  { id: 'n_tr_symp_cervical', family: 'trunk', rx: /\b(superior|middle|inferior|cervicothoracic|stellate)\s+cervical\s+gangli/i, parents: ['n_tr_sympathetic'] },
  { id: 'n_tr_symp_thoracic', family: 'trunk', rx: /\bthoracic\s+(sympathetic\s+)?gangli|greater\s+splanchnic|lesser\s+splanchnic|least\s+splanchnic/i, parents: ['n_tr_sympathetic'] },
  { id: 'n_tr_symp_lumbar', family: 'trunk', rx: /\blumbar\s+(sympathetic\s+gangli|splanchnic)/i, parents: ['n_tr_sympathetic'] },
  { id: 'n_tr_symp_sacral', family: 'trunk', rx: /\bsacral\s+(sympathetic\s+gangli|splanchnic)|ganglion\s+impar/i, parents: ['n_tr_sympathetic'] }
];

export const NERVE_NODE_BY_ID = new Map(NERVE_PARENT_MAP.map((n) => [n.id, n]));
export const NERVE_CHILDREN_BY_ID = new Map();
NERVE_PARENT_MAP.forEach((n) => {
  (n.parents || []).forEach((pid) => {
    if (!NERVE_CHILDREN_BY_ID.has(pid)) NERVE_CHILDREN_BY_ID.set(pid, []);
    NERVE_CHILDREN_BY_ID.get(pid).push(n.id);
  });
});

export function findCranialNerveFamily(label) {
  const txt = String(label || '');
  if (!txt) return null;
  for (const fam of CRANIAL_NERVE_MAP) {
    if (fam.matchRx && fam.matchRx.test(txt)) return fam;
    if (fam.trunkRx && fam.trunkRx.test(txt)) return fam;
  }
  return null;
}

export function getVesselParentIds(nodeId, side = null) {
  const node = VESSEL_NODE_BY_ID.get(nodeId);
  if (!node) return [];
  if (typeof node.parentsBySide === 'object' && side && Array.isArray(node.parentsBySide[side])) {
    return node.parentsBySide[side];
  }
  return Array.isArray(node.parents) ? node.parents : [];
}

export function getNerveParentIds(nodeId) {
  const node = NERVE_NODE_BY_ID.get(nodeId);
  return node && Array.isArray(node.parents) ? node.parents : [];
}
