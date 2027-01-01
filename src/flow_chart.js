/**
 * src/flow_chart.js — Interactive Pan/Zoom SVG/HTML DAG Flowchart Visualizer.
 *   1. Active Course Trace floating "Flow" overlay (legible 11.5px+ pills, click-through empty space).
 *   2. Menu -> "Parent Trees" full-screen pan/zoom canvas (mouse drag, wheel zoom-to-cursor,
 *      1-finger pan / 2-finger pinch zoom, human-readable names, stacked disconnected sub-trees).
 */
import {
  VESSEL_PARENT_MAP,
  NERVE_PARENT_MAP,
  ARTERIAL_TOPO_DEPTH,
  getVesselParentIds,
  getNerveParentIds
} from './parent_trees.js';
import {
  getCourseTraceFlowState,
  jumpToCourseTraceWave
} from './course_trace.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

let _flowTabBtn = null;
let _flowPanelEl = null;
let _flowPanelOpen = false;
let _flowZoom = 1.0;
let _parentTreesModalEl = null;
let _activeTreeTab = 'artery';
let _panState = { tx: 0, ty: 16, zoom: 1.0 };
let _spineExpandedIds = new Set();
let _spineAllExpanded = false;
let _activeCvsRegion = 'head_neck';
let _simFlowTimer = 0;
let _simFlowStep = -1;
let _simFlowPlaying = false;
let _savedHiddenEls = [];

function ensureSimFlowStyles() {
  if (typeof document === 'undefined' || document.getElementById('pt-flow-sim-style')) return;
  const st = document.createElement('style');
  st.id = 'pt-flow-sim-style';
  st.textContent = [
    '@keyframes ptSimDash { from { stroke-dashoffset: 28; } to { stroke-dashoffset: 0; } }',
    '@keyframes ptSimPulse { 0%, 100% { box-shadow: 0 0 0 2px currentColor, 0 0 12px currentColor; } 50% { box-shadow: 0 0 0 3px currentColor, 0 0 22px currentColor; } }',
    '.pt-sim-active { filter: brightness(1.25); z-index: 4 !important; transform: scale(1.04); transition: transform 180ms ease, filter 180ms ease, opacity 180ms ease; box-shadow: 0 0 0 2px #facc15, 0 0 18px rgba(250,204,21,0.55) !important; }',
    '.pt-sim-trail { filter: brightness(1.08); opacity: 0.9; box-shadow: 0 0 10px rgba(250,204,21,0.22) !important; transition: transform 180ms ease, filter 180ms ease, opacity 180ms ease; }',
    '.pt-sim-dash { stroke-dasharray: 8 6 !important; animation: ptSimDash 0.85s linear infinite; }'
  ].join('\n');
  document.head.appendChild(st);
}

function stopParentTreeSimFlow() {
  _simFlowPlaying = false;
  _simFlowStep = -1;
  if (_simFlowTimer) {
    clearInterval(_simFlowTimer);
    _simFlowTimer = 0;
  }
  const btn = document.getElementById('pt-sim-flow-btn');
  if (btn) btn.textContent = '▶ Flow';
  if (_parentTreesModalEl) {
    _parentTreesModalEl.querySelectorAll('.pt-sim-active').forEach((el) => el.classList.remove('pt-sim-active'));
    _parentTreesModalEl.querySelectorAll('.pt-sim-trail').forEach((el) => el.classList.remove('pt-sim-trail'));
    _parentTreesModalEl.querySelectorAll('.pt-sim-dash').forEach((el) => el.classList.remove('pt-sim-dash'));
  }
}
let _escHandlerAttached = false;
let _labelResolver = null;

export function setFlowChartLabelResolver(fn) {
  _labelResolver = typeof fn === 'function' ? fn : null;
}

export function refreshOpenFlowCharts() {
  if (_parentTreesModalEl && _parentTreesModalEl.style.display !== 'none' && _parentTreesModalEl._renderTree) {
    _parentTreesModalEl._renderTree(false);
  }
  if (_flowPanelOpen) {
    renderCourseTraceFlowPanel();
  }
}

const READABLE_EXACT_NAMES = {
  __cns_brain__: 'Brain (CNS)',
  __cns_cranial__: 'Cranial nerves (CN I–XII)',
  __cns_spinal__: 'Spinal cord',
  h_left_ventricle: 'Left ventricle',
  h_right_ventricle_art: 'Right ventricle',
  a_sma: 'Superior mesenteric artery',
  a_ima: 'Inferior mesenteric artery',
  a_prof_brachii: 'Profunda brachii artery',
  a_post_comm: 'Posterior communicating artery',
  a_pcomm: 'Posterior communicating artery',
  a_ant_comm: 'Anterior communicating artery',
  a_acomm: 'Anterior communicating artery',
  a_dors_dig_foot: 'Dorsal digital arteries of foot',
  a_plant_dig_foot: 'Plantar digital arteries of foot',
  a_pulm_trunk: 'Pulmonary trunk',
  a_pulm_lobar: 'Pulmonary lobar arteries',
  a_asc_aorta: 'Ascending aorta',
  a_arch_aorta: 'Aortic arch',
  a_brachioceph: 'Brachiocephalic trunk',
  a_thor_aorta: 'Thoracic aorta',
  a_abd_aorta: 'Abdominal aorta',
  v_imv: 'Inferior mesenteric vein',
  v_smv: 'Superior mesenteric vein',
  v_small_saph: 'Small saphenous vein',
  v_great_saph: 'Great saphenous vein',
  v_palm_ven_arch: 'Palmar venous arch',
  v_dorsal_net_hand: 'Dorsal venous network of hand',
  n_tr_spinal_cord: 'Spinal cord',
  tr_spinal_cord: 'Spinal cord',
  n_ll_bp_roots: 'Brachial plexus roots',
  n_ul_bp_roots: 'Brachial plexus roots',
  ll_bp_roots: 'Brachial plexus roots',
  ul_bp_roots: 'Brachial plexus roots',
  n_ll_quad_fem: 'Nerve to quadratus femoris',
  ll_quad_fem: 'Nerve to quadratus femoris',
  n_ul_axillary: 'Axillary nerve',
  ul_axillary: 'Axillary nerve',
  n_pfcn: 'Posterior femoral cutaneous nerve',
  n_lfcn: 'Lateral femoral cutaneous nerve',
  n_gf_fem: 'Femoral branch of genitofemoral nerve',
  n_ll_gf_fem: 'Femoral branch',
  n_ll_gf_gen: 'Genital branch',
  n_sup_fib: 'Superficial fibular nerve',
  n_deep_fib: 'Deep fibular nerve',
  ll_pfcn: 'Posterior femoral cutaneous nerve',
  ll_lfcn: 'Lateral femoral cutaneous nerve',
  ll_gf_fem: 'Femoral branch',
  ll_gf_gen: 'Genital branch',
  ll_sup_fib: 'Superficial fibular nerve',
  ll_deep_fib: 'Deep fibular nerve',
  n_cn3_nuc: 'Oculomotor nucleus',
  n_cn3_trunk: 'CN III · Oculomotor nerve',
  n_cn3_sup: 'Superior division',
  n_cn3_inf: 'Inferior division',
  n_cn3_cil: 'Ciliary ganglion',
  n_cn3_short_cil: 'Short ciliary nerves',
  n_cn4_nuc: 'Trochlear nucleus',
  n_cn4_trunk: 'CN IV · Trochlear nerve',
  n_cn5_root: 'Trigeminal ganglion / roots',
  n_cn5_trunk: 'CN V · Trigeminal nerve',
  n_cn5_v1: 'V1 · Ophthalmic nerve',
  n_cn5_v1_frontal: 'Frontal nerve',
  n_cn5_v1_supraorbital: 'Supraorbital nerve',
  n_cn5_v1_supratrochlear: 'Supratrochlear nerve',
  n_cn5_v1_nasociliary: 'Nasociliary nerve',
  n_cn5_v1_long_cil: 'Long ciliary nerves',
  n_cn5_v1_ethmoidal: 'Ethmoidal nerves (ant. / post.)',
  n_cn5_v1_infratrochlear: 'Infratrochlear nerve',
  n_cn5_v1_lacrimal: 'Lacrimal nerve',
  n_cn5_v2: 'V2 · Maxillary nerve',
  n_cn5_v2_meningeal: 'Meningeal branch (V2)',
  n_cn5_v2_infraorbital: 'Infraorbital nerve',
  n_cn5_v2_sup_alveolar: 'Superior alveolar nerves',
  n_cn5_v2_zygomatic: 'Zygomatic nerve',
  n_cn5_v2_palatine: 'Palatine nerves (greater / lesser)',
  n_cn5_v2_pterygopalatine: 'Pterygopalatine / nasal branches',
  n_cn5_v3: 'V3 · Mandibular nerve',
  n_cn5_v3_meningeal: 'Meningeal branch (V3)',
  n_cn5_v3_ant_div: 'Anterior division (V3)',
  n_cn5_v3_buccal: 'Buccal nerve',
  n_cn5_v3_masseteric: 'Masseteric nerve',
  n_cn5_v3_deep_temp: 'Deep temporal nerves',
  n_cn5_v3_pterygoid: 'Pterygoid nerves (med. / lat.)',
  n_cn5_v3_post_div: 'Posterior division (V3)',
  n_cn5_v3_inf_alveolar: 'Inferior alveolar nerve',
  n_cn5_v3_mental: 'Mental nerve',
  n_cn5_v3_mylohyoid: 'Mylohyoid nerve',
  n_cn5_v3_lingual: 'Lingual nerve',
  n_cn5_v3_auriculotemporal: 'Auriculotemporal nerve',
  n_cn6_nuc: 'Abducens nucleus',
  n_cn6_trunk: 'CN VI · Abducens nerve',
  n_cn7_nuc: 'Facial nucleus / geniculate ganglion',
  n_cn7_trunk: 'CN VII · Facial nerve',
  n_cn7_greater_petrosal: 'Greater petrosal nerve',
  n_cn7_stapedius: 'Nerve to stapedius',
  n_cn7_chorda_tympani: 'Chorda tympani',
  n_cn7_post_auricular: 'Posterior auricular nerve',
  n_cn7_temporal: 'Temporal branch (VII)',
  n_cn7_zygomatic: 'Zygomatic branch (VII)',
  n_cn7_buccal: 'Buccal branch (VII)',
  n_cn7_marg_mand: 'Marginal mandibular branch (VII)',
  n_cn7_cervical: 'Cervical branch (VII)',
  n_cn8_trunk: 'CN VIII · Vestibulocochlear nerve',
  n_cn8_vest: 'Vestibular nerve',
  n_cn8_coch: 'Cochlear nerve',
  n_cn9_trunk: 'CN IX · Glossopharyngeal nerve',
  n_cn9_tympanic: 'Tympanic nerve',
  n_cn9_lesser_petrosal: 'Lesser petrosal nerve',
  n_cn9_carotid_sinus: 'Carotid sinus nerve',
  n_cn9_pharyngeal: 'Pharyngeal branches (IX)',
  n_cn9_tonsillar: 'Tonsillar branches (IX)',
  n_cn9_lingual: 'Lingual branch (IX)',
  n_cn10_nuc: 'Vagal nuclei',
  n_cn10_trunk: 'CN X · Vagus nerve',
  n_cn10_auricular: 'Auricular branch (X)',
  n_cn10_pharyngeal: 'Pharyngeal branch (X)',
  n_cn10_sup_laryngeal: 'Superior laryngeal nerve',
  n_cn10_recurrent_laryngeal: 'Recurrent laryngeal nerve',
  n_cn10_cardiac: 'Cardiac branches (X)',
  n_cn10_pulmonary: 'Pulmonary branches / plexus',
  n_cn10_esophageal: 'Esophageal plexus',
  n_cn10_gastric: 'Gastric / abdominal branches (X)',
  n_cn11_nuc: 'Accessory nucleus',
  n_cn11_trunk: 'CN XI · Accessory nerve',
  n_cn11_cranial_root: 'Cranial root / internal branch',
  n_cn11_spinal_root: 'Spinal root / external branch',
  n_cn11_scm_trap: 'SCM & trapezius branches',
  n_cn12_nuc: 'Hypoglossal nucleus',
  n_cn12_trunk: 'CN XII · Hypoglossal nerve',
  n_cn12_c1_sup_ansa: 'Superior root of ansa cervicalis (C1)',
  n_cn12_c1_thyrohyoid: 'Thyrohyoid branch (C1)',
  n_cn12_c1_geniohyoid: 'Geniohyoid branch (C1)',
  n_cn12_lingual: 'Lingual / muscular branches (XII)',
  n_cn12_extrinsic: 'Extrinsic tongue muscles (genioglossus / hyoglossus / styloglossus)',
  n_cn12_intrinsic: 'Intrinsic tongue muscles',
  n_ul_dorsal_scapular: 'Dorsal scapular nerve',
  n_ul_long_thoracic: 'Long thoracic nerve',
  n_ul_suprascapular: 'Suprascapular nerve',
  n_ul_subclavian: 'Nerve to subclavius',
  n_ul_pectoral: 'Pectoral nerves (lat. / med.)',
  n_ul_subscapular: 'Subscapular nerves (sup. / inf.)',
  n_ul_thoracodorsal: 'Thoracodorsal nerve',
  n_ul_med_brach_cut: 'Medial brachial cutaneous nerve',
  n_ul_med_antebrach_cut: 'Medial antebrachial cutaneous nerve',
  n_tr_spinal_cord: 'Spinal cord',
  n_tr_spinal_root: 'Spinal roots & ganglia',
  n_tr_rami: 'Anterior & posterior rami',
  n_tr_intercostal: 'Intercostal nerves (T1–T11)',
  n_tr_subcostal: 'Subcostal nerve (T12)',
  n_tr_sympathetic: 'Sympathetic trunk',
  n_tr_symp_cervical: 'Cervical chain ganglia',
  n_tr_symp_thoracic: 'Thoracic ganglia & splanchnic nerves',
  n_tr_symp_lumbar: 'Lumbar ganglia & splanchnic nerves',
  n_tr_symp_sacral: 'Sacral ganglia & ganglion impar',
  n_cp_plexus: 'Cervical plexus (C1–C4)',
  n_cp_lesser_occipital: 'Lesser occipital nerve',
  n_cp_great_auricular: 'Great auricular nerve',
  n_cp_trans_cervical: 'Transverse cervical nerve',
  n_cp_supraclavicular: 'Supraclavicular nerves',
  n_cp_phrenic: 'Phrenic nerve (C3–C5)'
};

const WORD_EXPAND = {
  asc: 'Ascending',
  desc: 'Descending',
  abd: 'Abdominal',
  thor: 'Thoracic',
  comm: 'Common',
  ext: 'External',
  int: 'Internal',
  ant: 'Anterior',
  post: 'Posterior',
  sup: 'Superior',
  inf: 'Inferior',
  med: 'Medial',
  lat: 'Lateral',
  br: 'Branches',
  div: 'Divisions',
  pulm: 'Pulmonary',
  brachioceph: 'Brachiocephalic',
  subcl: 'Subclavian',
  auric: 'Auricular',
  occ: 'Occipital',
  temp: 'Temporal',
  vert: 'Vertebral',
  cereb: 'Cerebral',
  interventric: 'Interventricular',
  circ: 'Circumflex',
  nuc: 'Nucleus',
  cil: 'Ciliary',
  gang: 'Ganglion',
  prof: 'Profunda',
  sma: 'Superior mesenteric artery',
  ima: 'Inferior mesenteric artery',
  pfcn: 'Posterior femoral cutaneous nerve',
  lfcn: 'Lateral femoral cutaneous nerve',
  fib: 'Fibular',
  tib: 'Tibial',
  dors: 'Dorsal',
  plant: 'Plantar',
  dig: 'Digital',
  saph: 'Saphenous',
  palm: 'Palmar',
  ven: 'Venous',
  quad: 'Quadratus',
  fem: 'Femoral',
  bp: 'Brachial Plexus',
  tr: 'Trunk',
  imv: 'Inferior Mesenteric Vein',
  smv: 'Superior Mesenteric Vein',
  ain: 'Anterior Interosseous Nerve',
  pin: 'Posterior Interosseous Nerve',
  ll: 'Lower Limb',
  ul: 'Upper Limb',
  ejv: 'External Jugular',
  ijv: 'Internal Jugular',
  svc: 'Superior Vena Cava',
  ivc: 'Inferior Vena Cava',
  cn1: 'CN I (Olfactory)',
  cn2: 'CN II (Optic)',
  cn3: 'CN III (Oculomotor)',
  cn4: 'CN IV (Trochlear)',
  cn5: 'CN V (Trigeminal)',
  cn6: 'CN VI (Abducens)',
  cn7: 'CN VII (Facial)',
  cn8: 'CN VIII (Vestibulocochlear)',
  cn9: 'CN IX (Glossopharyngeal)',
  cn10: 'CN X (Vagus)',
  cn11: 'CN XI (Accessory)',
  cn12: 'CN XII (Hypoglossal)'
};

function formatNodeIdTitle(id, rawNode = null) {
  const key = String(id || '').trim().toLowerCase();
  const fallback = READABLE_EXACT_NAMES[key] || (() => {
    const raw = key.replace(/^[avnh]_/, '').trim();
    const tokens = raw.split('_').filter(Boolean);
    let label = tokens
      .map((t) => {
        const low = t.toLowerCase();
        if (WORD_EXPAND[low]) return WORD_EXPAND[low];
        if (/^v[123]$/i.test(low)) return low.toUpperCase();
        return low.charAt(0).toUpperCase() + low.slice(1);
      })
      .join(' ');
    // Standardize bare arterial/venous fallback names and avoid awkward "artery Branches"
    label = label.replace(/^(Upper Limb|Lower Limb)\s+/i, '');
    label = label.replace(/\bGf\b/g, 'Genitofemoral');
    label = label.replace(/\b(artery|vein)\s+Branches\b/i, (_, kind) => `Branches (${kind})`);
    if (key.startsWith('a_') && !/\b(artery|arteries|aorta|trunk|ventricle|arch|canal|circle|branches)\b/i.test(label)) {
      label = `${label} artery`;
    }
    if (key.startsWith('v_') && !/\b(vein|veins|sinus|plexus|arch|network|cava|branches)\b/i.test(label)) {
      label = `${label} vein`;
    }
    return label.charAt(0).toUpperCase() + label.slice(1);
  })();
  if (_labelResolver && rawNode) {
    try {
      const localized = _labelResolver(rawNode, fallback);
      if (localized && typeof localized === 'string' && localized.trim()) {
        const cleaned = localized.trim().replace(/^(Upper Limb|Lower Limb)\s+/i, '');
        return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      }
    } catch (_) {
      // Fall back to clean English label
    }
  }
  return fallback.charAt(0).toUpperCase() + fallback.slice(1);
}

/**
 * Splits a graph into connected components so disconnected sub-trees stack vertically
 * instead of forming one giant wide horizontal row.
 */
function findConnectedComponents(nodes, edges) {
  const adj = new Map(nodes.map((n) => [n.id, new Set()]));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  edges.forEach((e) => {
    if (byId.has(e.from) && byId.has(e.to) && e.from !== e.to) {
      adj.get(e.from).add(e.to);
      adj.get(e.to).add(e.from);
    }
  });
  const seen = new Set();
  const comps = [];
  nodes.forEach((n) => {
    if (seen.has(n.id)) return;
    const comp = [];
    const stack = [n.id];
    seen.add(n.id);
    while (stack.length) {
      const cur = stack.pop();
      comp.push(byId.get(cur));
      adj.get(cur).forEach((nb) => {
        if (!seen.has(nb)) { seen.add(nb); stack.push(nb); }
      });
    }
    comps.push(comp);
  });
  // Largest/primary systems first
  comps.sort((a, b) => b.length - a.length);
  return comps;
}

/**
 * Builds a crisp, legible layered DAG flowchart stage (unscaled 1:1 coordinates;
 * caller handles pan/zoom transform smoothly).
 */
function buildFlowchartStage(nodes, edges, opts = {}) {
  const query = String(opts.query || '').trim().toLowerCase();
  const onNodeClick = opts.onNodeClick;
  const accent = opts.accent || '#38bdf8';
  const transparentNodes = Boolean(opts.transparentNodes);
  const stackComponents = Boolean(opts.stackComponents);

  const NODE_W = opts.nodeW || 176;
  const NODE_H = opts.nodeH || 42;
  const COL_GAP = opts.colGap || 20;
  const ROW_GAP = opts.rowGap || 44;
  const PAD_X = 28;
  const PAD_Y = 24;
  const COMP_GAP = 56;
  const MAX_COLS = opts.maxCols || 7;

  const components = stackComponents ? findConnectedComponents(nodes, edges) : [nodes];
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const inDeg = new Map(nodes.map((n) => [n.id, 0]));
  const outDeg = new Map(nodes.map((n) => [n.id, 0]));
  const parentsOf = new Map(nodes.map((n) => [n.id, []]));

  const validEdges = edges.filter((e) => nodeById.has(e.from) && nodeById.has(e.to) && e.from !== e.to);
  validEdges.forEach((e) => {
    outDeg.set(e.from, (outDeg.get(e.from) || 0) + 1);
    inDeg.set(e.to, (inDeg.get(e.to) || 0) + 1);
    parentsOf.get(e.to).push(e.from);
  });

  const posX = new Map();
  const posY = new Map();
  let curY = PAD_Y;
  let globalMaxW = 300;
  const compMeta = [];

  components.forEach((compNodes) => {
    const compIds = new Set(compNodes.map((n) => n.id));
    const layersMap = new Map();
    compNodes.forEach((n) => {
      const d = Number.isFinite(n.depth) ? n.depth : 0;
      if (!layersMap.has(d)) layersMap.set(d, []);
      layersMap.get(d).push(n);
    });
    const sortedDepths = Array.from(layersMap.keys()).sort((a, b) => a - b);

    // Wrap very wide layers into sub-rows of MAX_COLS so trees stay compact & readable
    const visualRows = [];
    const colIndex = new Map();
    sortedDepths.forEach((d, layerIdx) => {
      const layer = layersMap.get(d);
      if (layerIdx > 0) {
        layer.sort((a, b) => {
          const pa = (parentsOf.get(a.id) || []).filter((p) => compIds.has(p));
          const pb = (parentsOf.get(b.id) || []).filter((p) => compIds.has(p));
          const ba = pa.length ? pa.reduce((s, p) => s + (colIndex.get(p) ?? 0), 0) / pa.length : 0;
          const bb = pb.length ? pb.reduce((s, p) => s + (colIndex.get(p) ?? 0), 0) / pb.length : 0;
          return (ba - bb) || a.label.localeCompare(b.label);
        });
      } else {
        layer.sort((a, b) => a.label.localeCompare(b.label));
      }
      layer.forEach((n, idx) => colIndex.set(n.id, idx));
      for (let i = 0; i < layer.length; i += MAX_COLS) {
        visualRows.push(layer.slice(i, i + MAX_COLS));
      }
    });

    let compMaxW = 0;
    visualRows.forEach((row) => {
      const w = row.length * NODE_W + Math.max(0, row.length - 1) * COL_GAP;
      if (w > compMaxW) compMaxW = w;
    });
    if (compMaxW > globalMaxW) globalMaxW = compMaxW;

    compMeta.push({ compNodes, visualRows, compMaxW, startY: curY });
    curY += visualRows.length * NODE_H + Math.max(0, visualRows.length - 1) * ROW_GAP + COMP_GAP;
  });

  const totalW = globalMaxW + PAD_X * 2;
  const totalH = Math.max(140, curY - COMP_GAP + PAD_Y);

  compMeta.forEach(({ visualRows, startY }) => {
    visualRows.forEach((row, rIdx) => {
      const rowW = row.length * NODE_W + Math.max(0, row.length - 1) * COL_GAP;
      const startX = (totalW - rowW) * 0.5;
      const y = startY + rIdx * (NODE_H + ROW_GAP);
      row.forEach((n, idx) => {
        posX.set(n.id, startX + idx * (NODE_W + COL_GAP));
        posY.set(n.id, y);
      });
    });
  });

  const stage = document.createElement('div');
  stage.style.cssText = `position:relative;width:${totalW}px;height:${totalH}px;transform-origin:0 0;pointer-events:none;`;

  // SVG orthogonal elbow connectors with arrowhead markers
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', String(totalW));
  svg.setAttribute('height', String(totalH));
  svg.setAttribute('viewBox', `0 0 ${totalW} ${totalH}`);
  svg.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:visible;';

  const defs = document.createElementNS(SVG_NS, 'defs');
  const markerIds = new Map();
  const ensureArrowMarker = (hex) => {
    if (markerIds.has(hex)) return markerIds.get(hex);
    const id = `fc-arrow-${markerIds.size}`;
    const marker = document.createElementNS(SVG_NS, 'marker');
    marker.setAttribute('id', id);
    marker.setAttribute('viewBox', '0 0 10 10');
    marker.setAttribute('refX', '8.5');
    marker.setAttribute('refY', '5');
    marker.setAttribute('markerWidth', '6');
    marker.setAttribute('markerHeight', '6');
    marker.setAttribute('orient', 'auto');
    const poly = document.createElementNS(SVG_NS, 'path');
    poly.setAttribute('d', 'M 0 1.5 L 9 5 L 0 8.5 z');
    poly.setAttribute('fill', hex);
    marker.appendChild(poly);
    defs.appendChild(marker);
    markerIds.set(hex, id);
    return id;
  };
  svg.appendChild(defs);

  validEdges.forEach((e) => {
    const x1 = (posX.get(e.from) || 0) + NODE_W * 0.5;
    const y1 = (posY.get(e.from) || 0) + NODE_H;
    const x2 = (posX.get(e.to) || 0) + NODE_W * 0.5;
    const y2 = (posY.get(e.to) || 0);
    const dy = Math.max(18, (y2 - y1) * 0.55);
    const stroke = e.color || accent;
    const mId = ensureArrowMarker(stroke);

    // Individual smooth cubic Bezier curve per parent->child edge (never merges into shared horizontal bus bars)
    const path = document.createElementNS(SVG_NS, 'path');
    const dAttr = Math.abs(x1 - x2) < 1.5
      ? `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`
      : `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${(y1 + dy).toFixed(1)}, ${x2.toFixed(1)} ${(y2 - dy).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    path.setAttribute('d', dAttr);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', stroke);
    path.setAttribute('stroke-width', e.isActive ? '2.4' : '1.45');
    path.setAttribute('stroke-opacity', e.isActive ? '1' : '0.62');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('marker-end', `url(#${mId})`);
    svg.appendChild(path);
  });
  stage.appendChild(svg);

  // Subtle labeled section headers separating stacked sub-trees (e.g. PULMONARY CIRCUIT)
  if (stackComponents && compMeta.length > 1) {
    compMeta.forEach((cm, idx) => {
      if (idx === 0) return;
      const hasPulm = cm.compNodes.some((n) => /pulm/i.test(n.id) || /pulmonary/i.test(n.label));
      const hasCranial = cm.compNodes.some((n) => /^n_cn\d+/i.test(n.id));
      const hasSpinal = cm.compNodes.some((n) => !/^n_cn\d+/i.test(n.id) && /^n_/i.test(n.id));
      const secTitle = hasPulm
        ? 'PULMONARY CIRCUIT'
        : (hasCranial ? 'CRANIAL NERVES (CN I–XII)' : (hasSpinal ? 'SPINAL CORD & PLEXUSES' : 'SUB-CIRCUIT'));
      const header = document.createElement('div');
      header.style.cssText = `position:absolute;left:${PAD_X}px;right:${PAD_X}px;top:${cm.startY - COMP_GAP * 0.62}px;display:flex;align-items:center;gap:10px;pointer-events:none;`;
      const l1 = document.createElement('span');
      l1.style.cssText = 'flex:1;height:1px;background:rgba(148,163,184,0.22);';
      const lbl = document.createElement('span');
      lbl.textContent = secTitle;
      lbl.style.cssText = 'font-size:10px;font-weight:700;letter-spacing:0.14em;color:#94a3b8;white-space:nowrap;';
      const l2 = document.createElement('span');
      l2.style.cssText = 'flex:1;height:1px;background:rgba(148,163,184,0.22);';
      header.appendChild(l1);
      header.appendChild(lbl);
      header.appendChild(l2);
      stage.appendChild(header);
    });
  }

  let firstMatchPos = null;
  nodes.forEach((n) => {
    const x = posX.get(n.id) || 0;
    const y = posY.get(n.id) || 0;
    const inC = inDeg.get(n.id) || 0;
    const outC = outDeg.get(n.id) || 0;
    const isJunction = inC > 1 || outC > 1;
    const isMatch = Boolean(query && (n.label.toLowerCase().includes(query) || String(n.id).toLowerCase().includes(query)));
    const borderColor = n.isActive ? '#facc15' : (isMatch ? '#34d399' : (n.color || accent));

    const el = document.createElement('button');
    el.type = 'button';
    el.title = n.label;
    el.style.cssText = [
      'position:absolute',
      `left:${x}px`,
      `top:${y}px`,
      `width:${NODE_W}px`,
      `height:${NODE_H}px`,
      'box-sizing:border-box',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'gap:5px',
      'padding:4px 10px',
      `border-radius:${isJunction ? '8px' : '999px'}`,
      `border:${n.isActive || isMatch ? '2px' : '1.5px'} solid ${borderColor}`,
      `background:${n.isActive ? 'rgba(30,41,59,0.98)' : (isMatch ? 'rgba(6,78,59,0.92)' : (transparentNodes ? 'rgba(15,23,42,0.82)' : 'rgba(15,23,42,0.94)'))}`,
      `box-shadow:${n.isActive ? '0 0 14px rgba(250,204,21,0.58)' : (isMatch ? '0 0 12px rgba(52,211,153,0.45)' : '0 2px 10px rgba(0,0,0,0.35)')}`,
      'color:#f8fafc',
      `font-size:${opts.fontSize || 12}px`,
      'font-weight:600',
      'line-height:1.18',
      'text-align:center',
      'cursor:pointer',
      'overflow:hidden',
      'pointer-events:auto',
      'backdrop-filter:blur(6px)'
    ].join(';');

    if (isJunction) {
      const dm = document.createElement('span');
      dm.style.cssText = `flex:0 0 auto;width:6px;height:6px;transform:rotate(45deg);background:${n.color || accent};border-radius:1px;`;
      el.appendChild(dm);
    }

    const txt = document.createElement('span');
    txt.textContent = n.label;
    txt.style.cssText = 'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;white-space:normal;';
    el.appendChild(txt);

    if (typeof onNodeClick === 'function') {
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onNodeClick(n);
      });
    }
    if (isMatch && !firstMatchPos) firstMatchPos = { x: x + NODE_W * 0.5, y: y + NODE_H * 0.5 };
    stage.appendChild(el);
  });

  return { stage, totalW, totalH, firstMatchPos };
}

function makeZoomBar(onZoomOut, onReset, onZoomIn) {
  const bar = document.createElement('div');
  bar.style.cssText = 'display:inline-flex;align-items:center;gap:3px;flex:0 0 auto;pointer-events:auto;';
  const mk = (txt, fn, title) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = txt;
    b.title = title;
    b.style.cssText = 'padding:3px 7px;border-radius:6px;border:1px solid rgba(148,163,184,0.35);background:rgba(15,23,42,0.82);color:#e2e8f0;font-size:11px;font-weight:700;cursor:pointer;line-height:1.1;white-space:nowrap;';
    b.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
    return b;
  };
  bar.appendChild(mk('−', onZoomOut, 'Zoom out'));
  bar.appendChild(mk('Center', onReset, 'Center diagram in viewport'));
  bar.appendChild(mk('+', onZoomIn, 'Zoom in'));
  return bar;
}

function ensureFlowTabElements() {
  if (_flowTabBtn && _flowPanelEl) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'ct-flow-tab-btn';
  btn.textContent = 'Flow';
  btn.title = 'Toggle borderless flow overlay for the active Course Trace';
  btn.style.cssText = [
    'position:fixed',
    'right:14px',
    'top:72px',
    'z-index:26',
    'display:none',
    'padding:4px 11px',
    'border-radius:999px',
    'border:1px solid rgba(148,163,184,0.42)',
    'background:rgba(15,23,42,0.86)',
    'color:#f1f5f9',
    'font-size:12px',
    'font-weight:600',
    'cursor:pointer',
    'backdrop-filter:blur(6px)'
  ].join(';');

  const panel = document.createElement('div');
  panel.id = 'ct-flow-panel';
  panel.style.cssText = [
    'position:fixed',
    'right:12px',
    'top:106px',
    'z-index:25',
    'display:none',
    'width:min(380px, calc(100vw - 24px))',
    'max-height:68vh',
    'overflow:auto',
    'background:transparent',
    'border:none',
    'pointer-events:none',
    'padding:4px 0'
  ].join(';');

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    _flowPanelOpen = !_flowPanelOpen;
    btn.textContent = _flowPanelOpen ? '× Flow' : 'Flow';
    panel.style.display = _flowPanelOpen ? 'block' : 'none';
    if (_flowPanelOpen) renderCourseTraceFlowPanel();
  });

  document.body.appendChild(btn);
  document.body.appendChild(panel);
  _flowTabBtn = btn;
  _flowPanelEl = panel;
}

export function renderCourseTraceFlowPanel() {
  ensureFlowTabElements();
  const state = getCourseTraceFlowState();
  if (!state.active || !state.waves.length) {
    hideCourseTraceFlowTab();
    return;
  }
  _flowTabBtn.style.display = 'inline-flex';
  if (!_flowPanelOpen) {
    _flowPanelEl.style.display = 'none';
    return;
  }
  _flowPanelEl.style.display = 'block';
  _flowPanelEl.innerHTML = '';

  const tinyTools = document.createElement('div');
  tinyTools.style.cssText = 'display:flex;justify-content:flex-end;margin-bottom:6px;pointer-events:none;';
  tinyTools.appendChild(makeZoomBar(
    () => { _flowZoom = Math.max(0.8, _flowZoom - 0.12); renderCourseTraceFlowPanel(); },
    () => { _flowZoom = 1.0; renderCourseTraceFlowPanel(); },
    () => { _flowZoom = Math.min(1.4, _flowZoom + 0.12); renderCourseTraceFlowPanel(); }
  ));
  _flowPanelEl.appendChild(tinyTools);

  const nodes = [];
  const itemsByNodeId = new Map();
  const waveOfIdx = new Map();
  state.waves.forEach((wave, wIdx) => {
    wave.forEach((it) => {
      const uid = `w${wIdx}_${it.idx}`;
      waveOfIdx.set(uid, wIdx);
      nodes.push({
        id: uid,
        label: it.label || it.key || 'Segment',
        color: it.color,
        depth: wIdx,
        waveIdx: wIdx,
        isActive: state.stepIdx === wIdx,
        nodeId: it.nodeId
      });
      if (it.nodeId) {
        if (!itemsByNodeId.has(it.nodeId)) itemsByNodeId.set(it.nodeId, []);
        itemsByNodeId.get(it.nodeId).push(uid);
      }
    });
  });

  const edges = [];
  const sideArg = state.side === 'right' ? 'right' : 'left';
  nodes.forEach((n) => {
    if (!n.nodeId) return;
    const pids = state.kind === 'nerve'
      ? (getNerveParentIds(n.nodeId) || [])
      : (getVesselParentIds(n.nodeId, sideArg) || []);
    pids.forEach((pid) => {
      (itemsByNodeId.get(pid) || []).forEach((tid) => {
        if (tid === n.id) return;
        const fromW = waveOfIdx.get(state.kind === 'vein' ? n.id : tid);
        const toW = waveOfIdx.get(state.kind === 'vein' ? tid : n.id);
        if (fromW !== toW) {
          edges.push(state.kind === 'vein'
            ? { from: n.id, to: tid, color: n.color, isActive: n.isActive }
            : { from: tid, to: n.id, color: n.color, isActive: n.isActive });
        }
      });
    });
  });

  const connectedIn = new Set(edges.map((e) => e.to));
  for (let w = 1; w < state.waves.length; w++) {
    const prevWave = state.waves[w - 1];
    state.waves[w].forEach((it) => {
      const uid = `w${w}_${it.idx}`;
      if (!connectedIn.has(uid) && prevWave.length) {
        edges.push({
          from: `w${w - 1}_${prevWave[0].idx}`,
          to: uid,
          color: it.color,
          isActive: state.stepIdx === w
        });
      }
    });
  }

  const accent = state.kind === 'vein' ? '#38bdf8' : (state.kind === 'nerve' ? '#facc15' : '#ef4444');
  const { stage, totalW, totalH } = buildFlowchartStage(nodes, edges, {
    nodeW: 158,
    nodeH: 38,
    colGap: 14,
    rowGap: 36,
    maxCols: 2,
    fontSize: 11.5,
    accent,
    transparentNodes: true,
    onNodeClick: (n) => {
      jumpToCourseTraceWave(n.waveIdx);
      renderCourseTraceFlowPanel();
    }
  });
  // Minimum readable scale >= 0.85 so floating Flow text never shrinks to ants
  const scale = Math.max(0.85, _flowZoom);
  const holder = document.createElement('div');
  holder.style.cssText = `position:relative;width:${Math.round(totalW * scale)}px;height:${Math.round(totalH * scale)}px;margin-left:auto;pointer-events:none;`;
  stage.style.transform = `scale(${scale})`;
  holder.appendChild(stage);
  _flowPanelEl.appendChild(holder);
}

export function hideCourseTraceFlowTab() {
  _flowPanelOpen = false;
  if (_flowTabBtn) {
    _flowTabBtn.style.display = 'none';
    _flowTabBtn.textContent = 'Flow';
  }
  if (_flowPanelEl) {
    _flowPanelEl.style.display = 'none';
  }
}

function hide3DForFullScreenFlow() {
  _savedHiddenEls = [];
  const selectors = ['#viewport canvas', '#slice-callout-layer', '#pin-callout-layer', '#course-trace-overlay', '#floating-info-sheet', '#ct-flow-tab-btn', '#ct-flow-panel'];
  selectors.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el) => {
      _savedHiddenEls.push({ el, prevVis: el.style.visibility });
      el.style.visibility = 'hidden';
    });
  });
}

function restore3DAfterFullScreenFlow() {
  for (let i = 0; i < _savedHiddenEls.length; i++) {
    const rec = _savedHiddenEls[i];
    if (rec.el) rec.el.style.visibility = rec.prevVis || '';
  }
  _savedHiddenEls = [];
}

function buildSystemDag(tab) {
  const srcRaw = tab === 'nerve'
    ? NERVE_PARENT_MAP
    : VESSEL_PARENT_MAP.filter((n) => n.kind === tab);
  // Hide generic placeholder entry from the visual arterial chart
  const src = tab === 'artery'
    ? srcRaw.filter((n) => n.id !== 'a_aorta_generic')
    : srcRaw;
  const byId = new Map(src.map((n) => [n.id, n]));
  const accent = tab === 'vein' ? '#38bdf8' : (tab === 'nerve' ? '#facc15' : '#ef4444');

  const depthMemo = new Map();
  const visiting = new Set();
  const getParents = (n) => {
    const plist = typeof n.parents === 'function'
      ? Array.from(new Set([...(n.parents('left') || []), ...(n.parents('right') || [])]))
      : (n.parents || []);
    return plist.filter((pid) => byId.has(pid) && pid !== n.id);
  };
  const getDepth = (id) => {
    if (tab === 'artery' && ARTERIAL_TOPO_DEPTH.has(id)) return ARTERIAL_TOPO_DEPTH.get(id);
    if (depthMemo.has(id)) return depthMemo.get(id);
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const n = byId.get(id);
    let d = 0;
    if (n) {
      const ps = getParents(n);
      if (ps.length) d = Math.max(...ps.map(getDepth)) + 1;
    }
    visiting.delete(id);
    depthMemo.set(id, d);
    return d;
  };

  let maxD = 0;
  const rawDepth = new Map();
  src.forEach((n) => {
    const d = getDepth(n.id);
    rawDepth.set(n.id, d);
    if (d > maxD) maxD = d;
  });

  // Separate Cranial Nerves (CN I-XII) and Spinal Cord/Plexuses cleanly into non-interleaved depth bands
  const isCranialNode = (n) => Boolean(n.cn || /^n_cn\d+/i.test(n.id));
  let maxCnDepth = 0;
  if (tab === 'nerve') {
    src.forEach((n) => {
      if (isCranialNode(n)) {
        const d = rawDepth.get(n.id) || 0;
        if (d > maxCnDepth) maxCnDepth = d;
      }
    });
  }

  const nodes = src.map((n) => {
    let depth = 0;
    if (tab === 'vein') {
      depth = maxD - (rawDepth.get(n.id) || 0);
    } else if (tab === 'nerve') {
      depth = isCranialNode(n)
        ? (2 + (rawDepth.get(n.id) || 0))
        : (2 + maxCnDepth + 2 + (rawDepth.get(n.id) || 0));
    } else {
      depth = rawDepth.get(n.id) || 0;
    }
    return {
      id: n.id,
      label: formatNodeIdTitle(n.id, n),
      color: accent,
      depth,
      rawNode: n
    };
  });

  const edges = [];
  src.forEach((n) => {
    getParents(n).forEach((pid) => {
      edges.push(tab === 'vein'
        ? { from: n.id, to: pid, color: accent }
        : { from: pid, to: n.id, color: accent });
    });
  });

  // Root the Nerves flowchart cleanly at Brain (CNS) -> Cranial Nerves (CN I-XII) + Spinal Cord -> Plexuses
  if (tab === 'nerve') {
    const spinalHeaderDepth = 2 + maxCnDepth + 1;
    const synthNodes = [
      { id: '__cns_brain__', label: formatNodeIdTitle('__cns_brain__'), color: accent, depth: 0 },
      { id: '__cns_cranial__', label: formatNodeIdTitle('__cns_cranial__'), color: accent, depth: 1 },
      { id: '__cns_spinal__', label: formatNodeIdTitle('__cns_spinal__'), color: accent, depth: spinalHeaderDepth }
    ];
    edges.push({ from: '__cns_brain__', to: '__cns_cranial__', color: accent });
    edges.push({ from: '__cns_brain__', to: '__cns_spinal__', color: accent });
    src.forEach((n) => {
      if (getParents(n).length === 0) {
        if (isCranialNode(n)) {
          edges.push({ from: '__cns_cranial__', to: n.id, color: accent });
        } else {
          edges.push({ from: '__cns_spinal__', to: n.id, color: accent });
        }
      }
    });
    nodes.unshift(...synthNodes);
  }

  return { nodes, edges, accent };
}

export function closeParentTreesModal() {
  stopParentTreeSimFlow();
  if (_parentTreesModalEl) {
    _parentTreesModalEl.style.display = 'none';
  }
  restore3DAfterFullScreenFlow();
}

function ensureParentTreesModal(onSelectNode) {
  if (_parentTreesModalEl) return _parentTreesModalEl;
  const screen = document.createElement('div');
  screen.id = 'parent-trees-modal';
  screen.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:1200',
    'display:none',
    'flex-direction:column',
    'background:var(--bg-canvas, #12100e)',
    'color:#f1f5f9',
    'overflow:hidden',
    'user-select:none',
    '-webkit-user-select:none'
  ].join(';');

  const topBar = document.createElement('div');
  topBar.style.cssText = 'position:absolute;top:12px;left:12px;right:12px;display:flex;flex-wrap:wrap;align-items:center;gap:6px;pointer-events:none;z-index:3;';

  const seg = document.createElement('div');
  seg.style.cssText = 'display:inline-flex;flex:0 0 auto;border-radius:999px;border:1px solid rgba(148,163,184,0.35);overflow:hidden;pointer-events:auto;backdrop-filter:blur(8px);';
  const tabBtns = {};
  const tabs = [
    { id: 'artery', label: 'Arteries (A)', accent: '#ef4444' },
    { id: 'vein', label: 'Veins (V)', accent: '#38bdf8' },
    { id: 'nerve', label: 'Nerves (N)', accent: '#facc15' },
    { id: 'cvs_ladder', label: 'CVS Ladder', accent: '#a855f7' },
    { id: 'cvs_regions', label: 'CVS Regions', accent: '#c084fc' },
    { id: 'cvs_fig8', label: 'CVS Figure-8', accent: '#ec4899' }
  ];

  const search = document.createElement('input');
  search.type = 'search';
  search.placeholder = 'Search...';
  search.style.cssText = 'flex:0 1 180px;min-width:110px;padding:5px 10px;border-radius:999px;border:1px solid rgba(148,163,184,0.32);background:rgba(15,23,42,0.82);color:#f8fafc;font-size:12px;pointer-events:auto;backdrop-filter:blur(8px);';

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.textContent = 'Go back to model';
  backBtn.style.cssText = 'flex:0 0 auto;width:auto;white-space:nowrap;margin-left:auto;padding:5px 12px;border-radius:999px;border:1px solid rgba(255,255,255,0.28);background:rgba(18,16,14,0.88);color:#f8fafc;font-size:12px;font-weight:700;cursor:pointer;pointer-events:auto;backdrop-filter:blur(8px);';
  backBtn.addEventListener('click', () => closeParentTreesModal());

  // Interactive Pan/Zoom canvas viewport
  const canvasWrap = document.createElement('div');
  canvasWrap.style.cssText = 'position:relative;flex:1;overflow:hidden;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;';

  let activeStageEl = null;
  let activeTotalW = 1000;
  let activeTotalH = 600;

  const applyPanZoom = () => {
    if (!activeStageEl) return;
    activeStageEl.style.transform = `translate3d(${_panState.tx.toFixed(1)}px, ${_panState.ty.toFixed(1)}px, 0) scale(${_panState.zoom.toFixed(3)})`;
  };

  const resetCenter = () => {
    const cw = canvasWrap.clientWidth || window.innerWidth;
    if (activeStageEl) {
      activeTotalW = Math.max(activeStageEl.scrollWidth || 0, activeStageEl.offsetWidth || activeTotalW);
      activeTotalH = Math.max(activeStageEl.scrollHeight || 0, activeStageEl.offsetHeight || activeTotalH);
    }
    // Strictly center the focal midpoint (.pt-central-spine) at viewportWidth / 2
    // at a comfortable, readable scale positioned neatly below the top toolbar.
    // On CVS tabs, strictly center the Heart / Pulmonary midpoint (.pt-cvs-anchor);
    // on A/V/N, strictly center the central vertical spine (.pt-central-spine).
    const isCvsTab = _activeTreeTab === 'cvs_ladder' || _activeTreeTab === 'cvs_regions' || _activeTreeTab === 'cvs_fig8';
    const targetRefW = isCvsTab ? Math.min(activeTotalW, 1020) : Math.min(activeTotalW, 960);
    const minZ = isCvsTab ? 0.65 : 0.72;
    _panState.zoom = Math.max(minZ, Math.min(1.0, (cw - 32) / Math.max(1, targetRefW)));

    const spineEl = isCvsTab
      ? (activeStageEl?.querySelector?.('.pt-cvs-anchor') || activeStageEl?.querySelector?.('.pt-central-spine'))
      : activeStageEl?.querySelector?.('.pt-central-spine');
    let spineCenterX = activeTotalW * 0.5;
    if (spineEl && activeStageEl) {
      let sx = spineEl.offsetWidth * 0.5;
      let cur = spineEl;
      while (cur && cur !== activeStageEl) {
        sx += cur.offsetLeft || 0;
        cur = cur.offsetParent;
      }
      spineCenterX = sx;
    }
    _panState.tx = Math.round(cw * 0.5 - spineCenterX * _panState.zoom);
    _panState.ty = 64;
    applyPanZoom();
  };

  const zoomAt = (nextZoom, clientX, clientY) => {
    const clamped = Math.max(0.35, Math.min(2.2, nextZoom));
    const rect = canvasWrap.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const worldX = (px - _panState.tx) / _panState.zoom;
    const worldY = (py - _panState.ty) / _panState.zoom;
    _panState.zoom = clamped;
    _panState.tx = px - worldX * clamped;
    _panState.ty = py - worldY * clamped;
    applyPanZoom();
  };

  // Mouse / 1-finger pan + 2-finger pinch zoom
  const pointers = new Map();
  let lastPinchDist = 0;

  canvasWrap.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.target.closest('input')) return;
    e.preventDefault();
    window.getSelection?.()?.removeAllRanges?.();
    canvasWrap.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvasWrap.style.cursor = 'grabbing';
    if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }
  });
  canvasWrap.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      _panState.tx += e.clientX - prev.x;
      _panState.ty += e.clientY - prev.y;
      applyPanZoom();
    } else if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (lastPinchDist > 5 && dist > 5) {
        const cx = (pts[0].x + pts[1].x) * 0.5;
        const cy = (pts[0].y + pts[1].y) * 0.5;
        zoomAt(_panState.zoom * (dist / lastPinchDist), cx, cy);
      }
      lastPinchDist = dist;
    }
  });
  const endPtr = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinchDist = 0;
    if (pointers.size === 0) canvasWrap.style.cursor = 'grab';
  };
  canvasWrap.addEventListener('pointerup', endPtr);
  canvasWrap.addEventListener('pointercancel', endPtr);
  canvasWrap.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    zoomAt(_panState.zoom * factor, e.clientX, e.clientY);
  }, { passive: false });

// Curated textbook central-vertical-spine definitions for Arteries, Veins, and Nerves
const SPINE_DEFS = {
  artery: {
    accent: '#ef4444',
    inward: false,
    sections: [
      {
        title: 'SYSTEMIC CIRCUIT',
        nodes: [
          { id: 'h_left_ventricle', label: 'Left ventricle', left: [], right: [] },
          {
            id: 'a_asc_aorta', label: 'Ascending aorta',
            left: [{ id: 'a_coronary', label: 'Left coronary artery', sub: ['Anterior interventricular', 'Circumflex artery'] }],
            right: [{ id: 'a_coronary', label: 'Right coronary artery' }]
          },
          {
            id: 'a_arch_aorta', label: 'Aortic arch',
            left: [
              { id: 'a_comm_carotid', label: 'Common carotid artery', sub: ['Internal carotid artery', 'External carotid artery'] },
              { id: 'a_subclavian', label: 'Subclavian artery', sub: ['Vertebral artery', 'Axillary → Brachial', 'Radial / Ulnar'] }
            ],
            right: [
              { id: 'a_brachioceph', label: 'Brachiocephalic trunk', sub: ['Right common carotid', 'Right subclavian → Axillary', 'Brachial → Radial / Ulnar'] }
            ]
          },
          {
            id: 'a_thor_aorta', label: 'Thoracic aorta',
            left: [
              { label: 'Bronchial arteries' },
              { label: 'Pericardial branches' },
              { label: 'Esophageal arteries' },
              { label: 'Mediastinal branches' }
            ],
            right: [
              { id: 'a_intercostal', label: 'Posterior intercostal arteries' },
              { label: 'Superior phrenic arteries' }
            ]
          },
          {
            id: 'a_abd_aorta', label: 'Abdominal aorta',
            left: [
              { id: 'a_celiac', label: 'Celiac trunk', sub: ['Left gastric artery', 'Splenic artery', 'Common hepatic artery'] },
              { id: 'a_sma', label: 'Superior mesenteric artery' },
              { id: 'a_ima', label: 'Inferior mesenteric artery' }
            ],
            right: [
              { label: 'Inferior phrenic arteries' },
              { label: 'Middle suprarenal arteries' },
              { id: 'a_renal', label: 'Renal arteries' },
              { id: 'a_gonadal', label: 'Gonadal arteries' },
              { label: 'Lumbar arteries' },
              { id: 'a_comm_iliac', label: 'Common iliac arteries', sub: ['Internal iliac artery', 'External iliac → Femoral', 'Popliteal → Ant. / Post. tibial'] }
            ]
          },
          { label: 'Median sacral artery' }
        ]
      },
      {
        title: 'PULMONARY CIRCUIT',
        nodes: [
          { id: 'h_right_ventricle_art', label: 'Right ventricle', left: [], right: [] },
          { id: 'a_pulm_trunk', label: 'Pulmonary trunk', left: [{ id: 'a_pulm_lobar', label: 'Left pulmonary artery' }], right: [{ id: 'a_pulm_lobar', label: 'Right pulmonary artery' }] },
          { id: 'a_pulm_lobar', label: 'Pulmonary lobar arteries', left: [], right: [] }
        ]
      }
    ]
  },
  vein: {
    accent: '#38bdf8',
    inward: true,
    sections: [
      {
        title: 'VENOUS RETURN TO RIGHT ATRIUM',
        nodes: [
          {
            id: 'v_svc', label: 'Superior vena cava',
            left: [
              { id: 'v_dural_sinus', label: 'Dural venous sinuses', sub: ['Superior sagittal sinus', 'Inferior sagittal sinus', 'Straight sinus', 'Transverse & Sigmoid sinuses', 'Cavernous & Petrosal sinuses'] },
              { id: 'v_int_jugular', label: 'Internal jugular vein', sub: ['Facial / Lingual veins', 'Retromandibular vein'] },
              { id: 'v_ext_jugular', label: 'External jugular vein', sub: ['Superficial temporal vein', 'Posterior auricular vein'] }
            ],
            right: [
              { id: 'v_vertebral', label: 'Vertebral vein' },
              { id: 'v_brachioceph', label: 'Brachiocephalic veins', skipDescendants: true, sub: ['Internal thoracic vein', 'Vertebral vein'] },
              { id: 'v_subclavian', label: 'Subclavian vein', sub: ['Axillary → Brachial', 'Cephalic / Basilic veins'] },
              { label: 'Azygos venous system' }
            ]
          },
          { id: 'h_right_atrium', label: 'Right atrium', left: [], right: [] },
          {
            id: 'v_ivc', label: 'Inferior vena cava',
            left: [
              { id: 'v_hepatic', label: 'Hepatic veins', sub: ['Portal vein ← SMV / IMV', 'Splenic vein'] },
              { id: 'v_renal', label: 'Renal veins' },
              { id: 'v_gonadal', label: 'Gonadal veins' }
            ],
            right: [
              { label: 'Lumbar veins' },
              { id: 'v_comm_iliac', label: 'Common iliac veins', sub: ['Internal iliac vein', 'External iliac → Femoral', 'Great & Small saphenous'] }
            ]
          }
        ]
      }
    ]
  },
  nerve: {
    accent: '#facc15',
    inward: false,
    sections: [
      {
        title: 'CENTRAL & CRANIAL NERVES',
        nodes: [
          {
            id: '__cns_brain__', label: 'Brain (CNS)',
            left: [
              { id: 'n_cn1_nerve', label: 'CN I · Olfactory' },
              { id: 'n_cn2_nerve', label: 'CN II · Optic' },
              { id: 'n_cn3_trunk', label: 'CN III · Oculomotor' },
              { id: 'n_cn4_trunk', label: 'CN IV · Trochlear' },
              { id: 'n_cn5_trunk', label: 'CN V · Trigeminal', sub: ['V1 Ophthalmic', 'V2 Maxillary', 'V3 Mandibular'] },
              { id: 'n_cn6_trunk', label: 'CN VI · Abducens' }
            ],
            right: [
              { id: 'n_cn7_trunk', label: 'CN VII · Facial', sub: ['Temporal / Zygomatic', 'Buccal / Mandibular / Cervical'] },
              { id: 'n_cn8_trunk', label: 'CN VIII · Vestibulocochlear' },
              { id: 'n_cn9_trunk', label: 'CN IX · Glossopharyngeal' },
              { id: 'n_cn10_trunk', label: 'CN X · Vagus' },
              { id: 'n_cn11_trunk', label: 'CN XI · Accessory' },
              { id: 'n_cn12_trunk', label: 'CN XII · Hypoglossal' }
            ]
          },
          {
            id: 'n_tr_spinal_cord', label: 'Spinal cord',
            left: [
              { label: 'Cervical plexus', sub: ['Phrenic nerve', 'Great auricular nerve', 'Lesser occipital nerve', 'Transverse cervical nerve', 'Supraclavicular nerves'] },
              { id: 'n_tr_spinal_root', label: 'Spinal roots & intercostal' },
              { id: 'n_ul_brachial_plexus', label: 'Brachial plexus', sub: ['Median nerve', 'Ulnar nerve', 'Radial nerve', 'Axillary & Musculocutaneous'] }
            ],
            right: [
              { id: 'n_ll_lumbar_plexus', label: 'Lumbar plexus', sub: ['Femoral nerve', 'Obturator nerve', 'Lateral femoral cutaneous'] },
              { id: 'n_ll_sacral_plexus', label: 'Sacral plexus', sub: ['Sciatic nerve', 'Tibial nerve', 'Common fibular nerve'] },
              { id: 'n_tr_sympathetic', label: 'Sympathetic trunk' }
            ]
          }
        ]
      }
    ]
  }
};

function resolveSpineRawNode(item, tab) {
  if (!item?.id) return null;
  const src = tab === 'nerve' ? NERVE_PARENT_MAP : VESSEL_PARENT_MAP;
  return src.find((n) => n.id === item.id) || null;
}

function getLocalizedSpineLabel(item) {
  // Always return the clean canonical bilateral/summary label for spine nodes
  // (never overwrite with an arbitrary unilateral sub-mesh like "left motor nucleus of...").
  // Click-to-3D selection still resolves separately via resolveSpineRawNode(item, tab).
  return item.label;
}

function buildCentralSpineStage(tab, query, onSelectNode) {
  const def = SPINE_DEFS[tab] || SPINE_DEFS.artery;
  const accent = def.accent;
  const q = String(query || '').trim().toLowerCase();

  const STAGE_W = 860;
  const CENTER_X = STAGE_W * 0.5;
  const TRUNK_W = 200;
  const BRANCH_W = 225;
  const ARM_LEN = 54;
  const SUB_INDENT = 16;

  const stage = document.createElement('div');
  stage.style.cssText = `position:absolute;left:0;top:0;width:max-content;min-width:${STAGE_W}px;padding:34px 48px 64px;box-sizing:border-box;transform-origin:0 0;pointer-events:none;`;

  let firstMatchEl = null;

  const mkPill = (item, isTrunk = false, flowDepth = 0) => {
    const label = getLocalizedSpineLabel(item, tab);
    const isMatch = Boolean(q && label.toLowerCase().includes(q));
    const el = document.createElement('button');
    el.type = 'button';
    el.dataset.flowDepth = String(flowDepth);
    el.textContent = label;
    el.title = label;
    el.style.cssText = [
      'display:inline-flex',
      'align-items:center',
      'justify-content:center',
      `width:${isTrunk ? TRUNK_W : BRANCH_W}px`,
      `padding:${isTrunk ? '10px 16px' : '7px 12px'}`,
      `border-radius:${isTrunk ? '999px' : '10px'}`,
      `border:${isMatch ? '2px' : (isTrunk ? '2px' : '1.5px')} solid ${isMatch ? '#34d399' : accent}`,
      `background:${isMatch ? 'rgba(6,78,59,0.92)' : (isTrunk ? 'rgba(30,41,59,0.96)' : 'rgba(15,23,42,0.90)')}`,
      `box-shadow:${isMatch ? '0 0 12px rgba(52,211,153,0.45)' : (isTrunk ? `0 0 16px ${accent}33` : '0 2px 8px rgba(0,0,0,0.35)')}`,
      'color:#f8fafc',
      `font-size:${isTrunk ? '13px' : '12px'}`,
      `font-weight:${isTrunk ? '700' : '600'}`,
      'line-height:1.25',
      'text-align:center',
      'cursor:pointer',
      'pointer-events:auto'
    ].join(';');
    const raw = resolveSpineRawNode(item, tab);
    if (raw && typeof onSelectNode === 'function') {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        closeParentTreesModal();
        onSelectNode(raw, tab);
      });
    }
    if (isMatch && !firstMatchEl) firstMatchEl = el;
    return el;
  };

  const renderBranchCol = (branches, side, baseDepth = 0) => {
    const col = document.createElement('div');
    col.style.cssText = `display:flex;flex-direction:column;gap:12px;align-items:${side === 'left' ? 'flex-end' : 'flex-start'};min-width:${BRANCH_W + ARM_LEN}px;width:max-content;`;
    (branches || []).forEach((b) => {
      const wrap = document.createElement('div');
      // Expand sideways OUTWARD from the central spine (left wings grow left, right wings grow right)
      wrap.style.cssText = `display:flex;flex-direction:${side === 'left' ? 'row-reverse' : 'row'};align-items:center;gap:0;`;

      const row = document.createElement('div');
      row.style.cssText = `display:flex;align-items:center;flex-direction:${side === 'left' ? 'row-reverse' : 'row'};`;

      // Horizontal arm connecting branch directly to central vertical spine
      const arm = document.createElement('span');
      arm.style.cssText = `position:relative;display:inline-block;width:${ARM_LEN}px;height:2px;background:${accent};opacity:0.85;flex:0 0 auto;`;
      const arrow = document.createElement('span');
      const pointRight = (side === 'left' && def.inward) || (side === 'right' && !def.inward);
      arrow.style.cssText = pointRight
        ? `position:absolute;right:-1px;top:-4px;border-top:5px solid transparent;border-bottom:5px solid transparent;border-left:7px solid ${accent};`
        : `position:absolute;left:-1px;top:-4px;border-top:5px solid transparent;border-bottom:5px solid transparent;border-right:7px solid ${accent};`;
      arm.appendChild(arrow);

      const branchDepth = def.inward ? (baseDepth - 1) : (baseDepth + 1);
      row.appendChild(arm);
      row.appendChild(mkPill(b, false, branchDepth));
      wrap.appendChild(row);

      // TRUE recursive collapsible parent -> child sub-tree with vertical rail & L-branch connectors
      const srcAll = tab === 'nerve'
        ? NERVE_PARENT_MAP
        : VESSEL_PARENT_MAP.filter((n) => n.kind === tab);
      const byIdMap = new Map(srcAll.map((n) => [n.id, n]));
      const childrenMap = new Map(srcAll.map((n) => [n.id, []]));
      srcAll.forEach((n) => {
        const plist = typeof n.parents === 'function'
          ? Array.from(new Set([...(n.parents('left') || []), ...(n.parents('right') || [])]))
          : (n.parents || []);
        const seenP = new Set();
        plist.forEach((pid) => {
          if (byIdMap.has(pid) && pid !== n.id && !seenP.has(pid)) {
            seenP.add(pid);
            childrenMap.get(pid).push(n);
          }
        });
      });

      const stripUnilateral = (s) => String(s || '')
        .replace(/^\s*(left|right)\s+/i, '')
        .replace(/\s*\([^)]*(sinist|dext)[^)]*\)\s*/gi, '')
        .replace(/\s+(sinister|sinistra|dexter|dextra)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim();

      const getDirectKids = (id) => {
        const rawKids = childrenMap.get(id) || [];
        const seenLabels = new Set();
        const deduped = [];
        rawKids.forEach((k) => {
          const clean = stripUnilateral(formatNodeIdTitle(k.id, k))
            .replace(/\s*\([^)]*\)\s*/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
          if (!clean || seenLabels.has(clean)) return;
          seenLabels.add(clean);
          deduped.push(k);
        });
        return deduped;
      };

      const countTotalDesc = (id, visited = new Set([id])) => {
        let total = 0;
        getDirectKids(id).forEach((k) => {
          if (visited.has(k.id)) return;
          visited.add(k.id);
          total += 1 + countTotalDesc(k.id, visited);
        });
        return total;
      };

      const hasMatchingDesc = (id, visited = new Set([id])) => {
        if (!q) return false;
        return getDirectKids(id).some((k) => {
          if (visited.has(k.id)) return false;
          visited.add(k.id);
          const lbl = stripUnilateral(formatNodeIdTitle(k.id, k)).toLowerCase();
          return lbl.includes(q) || hasMatchingDesc(k.id, visited);
        });
      };

      const totalDescCount = (!b.skipDescendants && b.id && byIdMap.has(b.id)) ? countTotalDesc(b.id) : 0;
      const hasDescendants = totalDescCount > 0;
      const isExpanded = hasDescendants && (_spineAllExpanded || _spineExpandedIds.has(b.id) || hasMatchingDesc(b.id));

      if (hasDescendants) {
        const badge = document.createElement('button');
        badge.type = 'button';
        badge.textContent = `${isExpanded ? '▾' : '▸'} ${totalDescCount}`;
        badge.title = isExpanded ? 'Collapse sub-tree' : `Expand sub-tree (${totalDescCount})`;
        badge.style.cssText = [
          'flex:0 0 auto',
          'padding:2px 6px',
          'border-radius:999px',
          `border:1px solid ${accent}88`,
          'background:rgba(15,23,42,0.88)',
          'color:#e2e8f0',
          'font-size:10px',
          'font-weight:700',
          'cursor:pointer',
          'pointer-events:auto',
          side === 'left' ? 'margin-right:5px;' : 'margin-left:5px;'
        ].join(';');
        badge.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (_spineExpandedIds.has(b.id)) _spineExpandedIds.delete(b.id);
          else _spineExpandedIds.add(b.id);
          _spineAllExpanded = false;
          if (_parentTreesModalEl?._renderTree) _parentTreesModalEl._renderTree(false);
        });
        row.appendChild(badge);
      }

      const renderRecursiveKids = (parentId, visited, parentDepth) => {
        const kids = getDirectKids(parentId).filter((k) => !visited.has(k.id));
        if (!kids.length) return null;
        const container = document.createElement('div');
        container.style.cssText = [
          'display:flex',
          'flex-direction:column',
          'gap:5px',
          'justify-content:center',
          side === 'left'
            ? `margin-right:6px;padding-right:0;border-right:1.5px solid ${accent}66;align-items:flex-end;`
            : `margin-left:6px;padding-left:0;border-left:1.5px solid ${accent}66;align-items:flex-start;`
        ].join(';');

        const childDepth = def.inward ? (parentDepth - 1) : (parentDepth + 1);
        kids.forEach((kn) => {
          const nextVisited = new Set(visited);
          nextVisited.add(kn.id);
          const kLabel = stripUnilateral(formatNodeIdTitle(kn.id, kn));
          const kDesc = countTotalDesc(kn.id, new Set(nextVisited));
          const kOpen = kDesc > 0 && (_spineAllExpanded || _spineExpandedIds.has(kn.id) || hasMatchingDesc(kn.id, new Set(nextVisited)));
          const sMatch = Boolean(q && kLabel.toLowerCase().includes(q));

          const itemWrap = document.createElement('div');
          // Sideways outward nesting: parent beside its children column
          itemWrap.style.cssText = `display:flex;flex-direction:${side === 'left' ? 'row-reverse' : 'row'};align-items:center;gap:0;`;

          const itemRow = document.createElement('div');
          itemRow.style.cssText = `display:flex;align-items:center;flex-direction:${side === 'left' ? 'row-reverse' : 'row'};`;

          // Horizontal L-branch tick from parent vertical rail into this direct child
          const tick = document.createElement('span');
          tick.style.cssText = `display:inline-block;width:10px;height:1.5px;background:${accent}77;flex:0 0 auto;`;
          itemRow.appendChild(tick);

          const nodeBtn = document.createElement('button');
          nodeBtn.type = 'button';
          nodeBtn.dataset.flowDepth = String(childDepth);
          nodeBtn.textContent = kLabel;
          nodeBtn.title = kLabel;
          nodeBtn.style.cssText = [
            'padding:3px 8px',
            'border-radius:6px',
            `border:1px solid ${sMatch ? '#34d399' : `${accent}55`}`,
            `background:${sMatch ? 'rgba(6,78,59,0.92)' : 'rgba(15,23,42,0.82)'}`,
            'color:#e2e8f0',
            'font-size:11px',
            'line-height:1.25',
            'max-width:210px',
            'cursor:pointer',
            'pointer-events:auto',
            `text-align:${side === 'left' ? 'right' : 'left'}`
          ].join(';');
          if (typeof onSelectNode === 'function') {
            nodeBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              closeParentTreesModal();
              onSelectNode(kn, tab);
            });
          }
          if (sMatch && !firstMatchEl) firstMatchEl = nodeBtn;
          itemRow.appendChild(nodeBtn);

          if (kDesc > 0) {
            const kToggle = document.createElement('button');
            kToggle.type = 'button';
            kToggle.textContent = `${kOpen ? '▾' : '▸'} ${kDesc}`;
            kToggle.style.cssText = [
              'flex:0 0 auto',
              'padding:1px 5px',
              'border-radius:999px',
              `border:1px solid ${accent}66`,
              'background:rgba(15,23,42,0.9)',
              'color:#cbd5e1',
              'font-size:9.5px',
              'font-weight:700',
              'cursor:pointer',
              'pointer-events:auto',
              side === 'left' ? 'margin-right:4px;' : 'margin-left:4px;'
            ].join(';');
            kToggle.addEventListener('click', (ev) => {
              ev.stopPropagation();
              if (_spineExpandedIds.has(kn.id)) _spineExpandedIds.delete(kn.id);
              else _spineExpandedIds.add(kn.id);
              _spineAllExpanded = false;
              if (_parentTreesModalEl?._renderTree) _parentTreesModalEl._renderTree(false);
            });
            itemRow.appendChild(kToggle);
          }

          itemWrap.appendChild(itemRow);
          if (kOpen) {
            const nested = renderRecursiveKids(kn.id, nextVisited, childDepth);
            if (nested) itemWrap.appendChild(nested);
          }
          container.appendChild(itemWrap);
        });
        return container;
      };

      if (isExpanded) {
        const treeEl = renderRecursiveKids(b.id, new Set([b.id]), branchDepth);
        if (treeEl) wrap.appendChild(treeEl);
      } else if (Array.isArray(b.sub) && b.sub.length && !hasDescendants) {
        const subWrap = document.createElement('div');
        subWrap.style.cssText = [
          'display:flex',
          'flex-direction:column',
          'gap:4px',
          'margin-top:5px',
          side === 'left' ? `margin-right:${SUB_INDENT}px;padding-right:10px;border-right:2px solid ${accent}88;align-items:flex-end;` : `margin-left:${SUB_INDENT}px;padding-left:10px;border-left:2px solid ${accent}88;align-items:flex-start;`
        ].join(';');
        b.sub.forEach((subTxt) => {
          const sMatch = Boolean(q && subTxt.toLowerCase().includes(q));
          const subEl = document.createElement('div');
          subEl.textContent = subTxt;
          subEl.style.cssText = [
            'padding:3px 9px',
            'border-radius:6px',
            `border:1px solid ${sMatch ? '#34d399' : `${accent}55`}`,
            `background:${sMatch ? 'rgba(6,78,59,0.9)' : 'rgba(15,23,42,0.72)'}`,
            'color:#e2e8f0',
            'font-size:11px',
            'line-height:1.25',
            'max-width:205px',
            `text-align:${side === 'left' ? 'right' : 'left'}`
          ].join(';');
          if (sMatch && !firstMatchEl) firstMatchEl = subEl;
          subWrap.appendChild(subEl);
        });
        wrap.appendChild(subWrap);
      }

      col.appendChild(wrap);
    });
    return col;
  };

  def.sections.forEach((sec, sIdx) => {
    if (sIdx > 0 || sec.title) {
      const hdr = document.createElement('div');
      hdr.style.cssText = `display:flex;align-items:center;gap:12px;margin:${sIdx === 0 ? '0 0 22px' : '42px 0 22px'};`;
      const l1 = document.createElement('span');
      l1.style.cssText = 'flex:1;height:1px;background:rgba(148,163,184,0.22);';
      const txt = document.createElement('span');
      txt.textContent = sec.title;
      txt.style.cssText = 'font-size:10.5px;font-weight:700;letter-spacing:0.14em;color:#94a3b8;white-space:nowrap;';
      const l2 = document.createElement('span');
      l2.style.cssText = 'flex:1;height:1px;background:rgba(148,163,184,0.22);';
      hdr.appendChild(l1);
      hdr.appendChild(txt);
      hdr.appendChild(l2);
      stage.appendChild(hdr);
    }

    // Section container with one continuous bold central vertical spine behind its rows
    const secBody = document.createElement('div');
    secBody.style.cssText = 'position:relative;display:flex;flex-direction:column;gap:28px;';

    const spineLine = document.createElement('div');
    spineLine.className = 'pt-central-spine';
    spineLine.style.cssText = `position:absolute;left:50%;top:18px;bottom:18px;width:5px;transform:translateX(-50%);border-radius:999px;background:linear-gradient(180deg, ${accent}, ${accent}cc);box-shadow:0 0 12px ${accent}55;pointer-events:none;`;
    secBody.appendChild(spineLine);

    sec.nodes.forEach((node, rIdx) => {
      const baseDepth = def.inward ? (sec.nodes.length - 1 - rIdx) : rIdx;
      const row = document.createElement('div');
      row.className = 'pt-spine-row';
      row.style.cssText = 'position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:0;z-index:1;';

      const leftCell = document.createElement('div');
      leftCell.style.cssText = 'display:flex;justify-content:flex-end;';
      leftCell.appendChild(renderBranchCol(node.left, 'left', baseDepth));

      const centerCell = document.createElement('div');
      centerCell.style.cssText = 'display:flex;justify-content:center;';
      centerCell.appendChild(mkPill(node, true, baseDepth));

      const rightCell = document.createElement('div');
      rightCell.style.cssText = 'display:flex;justify-content:flex-start;';
      rightCell.appendChild(renderBranchCol(node.right, 'right', baseDepth));

      row.appendChild(leftCell);
      row.appendChild(centerCell);
      row.appendChild(rightCell);
      secBody.appendChild(row);
    });

    stage.appendChild(secBody);
  });

  // Measure natural height after append by caller (provide conservative initial estimate)
  return { stage, totalW: STAGE_W, totalH: 900, firstMatchEl };
}

  const CVS_REGIONS = [
    {
      id: 'head_neck',
      label: 'Head & Neck',
      artRoots: ['a_comm_carotid', 'a_vertebral'],
      caps: 'Head & Neck capillaries',
      veinRoots: ['v_dural_sinus', 'v_int_jugular', 'v_ext_jugular']
    },
    {
      id: 'upper_limb',
      label: 'Upper Limb',
      artRoots: ['a_subclavian'],
      artExclude: ['a_vertebral', 'a_basilar', 'a_post_cereb', 'a_post_cerebral', 'a_pica', 'a_aica', 'a_deep_cervical', 'a_costocervical', 'a_int_thoracic', 'a_inf_thyroid', 'a_thyrocervical', 'a_suprascapular', 'a_transverse_cervical', 'a_ascending_cervical'],
      caps: 'Upper Limb capillaries',
      veinRoots: ['v_subclavian']
    },
    {
      id: 'thorax',
      label: 'Thorax',
      artRoots: ['a_coronary', 'a_intercostal'],
      caps: 'Thoracic capillaries',
      veinRoots: ['v_coronary_sinus', 'v_azygos', 'v_int_thoracic']
    },
    {
      id: 'abdomen',
      label: 'Abdomen & Portal',
      artRoots: ['a_celiac', 'a_sma', 'a_ima', 'a_renal', 'a_gonadal'],
      caps: 'Gut caps → Portal vein → Liver sinusoids',
      veinRoots: ['v_hepatic', 'v_renal', 'v_gonadal']
    },
    {
      id: 'lower_limb',
      label: 'Lower Limb',
      artRoots: ['a_comm_iliac'],
      caps: 'Lower Limb capillaries',
      veinRoots: ['v_comm_iliac']
    }
  ];

  // Shared helper: renders a TRUE recursive collapsible parent -> child vessel tree
  // with vertical rails, horizontal L-branch ticks, per-node toggles, and column-wide dedupe.
  function renderVesselMiniTree(rootIds, kind, align, accent, queryStr, depthStart, depthDir, excludeIds = null) {
    const excludeSet = Array.isArray(excludeIds) ? new Set(excludeIds) : null;
    const src = VESSEL_PARENT_MAP.filter((n) => n.kind === kind && (!excludeSet || !excludeSet.has(n.id)));
    const byId = new Map(src.map((n) => [n.id, n]));
    const children = new Map(src.map((n) => [n.id, []]));
    src.forEach((n) => {
      const plist = typeof n.parents === 'function'
        ? Array.from(new Set([...(n.parents('left') || []), ...(n.parents('right') || [])]))
        : (n.parents || []);
      const seenP = new Set();
      plist.forEach((pid) => {
        if (byId.has(pid) && pid !== n.id && !seenP.has(pid)) {
          seenP.add(pid);
          children.get(pid).push(n);
        }
      });
    });
    const stripUni = (s) => String(s || '')
      .replace(/^\s*(left|right)\s+/i, '')
      .replace(/\s*\([^)]*(sinist|dext)[^)]*\)\s*/gi, '')
      .replace(/\s+(sinister|sinistra|dexter|dextra)\b/gi, '')
      .replace(/\s*\([^)]*\)\s*/g, ' ')
      .replace(/\bBranches\b/g, 'branches')
      .replace(/\s+/g, ' ')
      .trim();
    const ql = String(queryStr || '').trim().toLowerCase();
    const seenColumnLabels = new Set();

    const getDedupedKids = (id, visited) => {
      const out = [];
      (children.get(id) || []).forEach((k) => {
        if (visited.has(k.id)) return;
        const norm = stripUni(formatNodeIdTitle(k.id, k)).toLowerCase();
        if (!norm || seenColumnLabels.has(norm)) return;
        seenColumnLabels.add(norm);
        out.push(k);
      });
      return out;
    };

    const countKidsDeep = (id, visited = new Set([id])) => {
      let total = 0;
      (children.get(id) || []).forEach((k) => {
        if (visited.has(k.id)) return;
        visited.add(k.id);
        total += 1 + countKidsDeep(k.id, visited);
      });
      return total;
    };

    const isRightAligned = align === 'right';
    const wrap = document.createElement('div');
    wrap.style.cssText = `display:flex;flex-direction:column;gap:5px;align-items:${isRightAligned ? 'flex-end' : 'flex-start'};`;

    const buildNodeEl = (node, level, visited) => {
      const lbl = stripUni(formatNodeIdTitle(node.id, node));
      const match = Boolean(ql && lbl.toLowerCase().includes(ql));
      const totalDesc = countKidsDeep(node.id, new Set(visited));
      const expanded = totalDesc > 0 && (_spineAllExpanded || _spineExpandedIds.has(node.id) || Boolean(ql));

      const itemWrap = document.createElement('div');
      itemWrap.style.cssText = `display:flex;flex-direction:column;align-items:${isRightAligned ? 'flex-end' : 'flex-start'};`;

      const row = document.createElement('div');
      row.style.cssText = `display:flex;align-items:center;flex-direction:${isRightAligned ? 'row-reverse' : 'row'};`;

      if (level > 0) {
        const tick = document.createElement('span');
        tick.style.cssText = `display:inline-block;width:10px;height:1.5px;background:${accent}88;flex:0 0 auto;`;
        row.appendChild(tick);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.flowDepth = String(depthStart + depthDir * Math.min(3, level));
      btn.textContent = lbl;
      btn.title = lbl;
      btn.style.cssText = [
        'padding:3px 8px',
        'border-radius:6px',
        `border:1px solid ${match ? '#34d399' : `${accent}88`}`,
        `background:${match ? 'rgba(6,78,59,0.9)' : 'rgba(15,23,42,0.88)'}`,
        `color:${kind === 'artery' ? '#fecaca' : '#bae6fd'}`,
        `font-size:${level === 0 ? '11.5px' : '10.5px'}`,
        `font-weight:${level === 0 ? '700' : '500'}`,
        'line-height:1.2',
        'cursor:pointer',
        'pointer-events:auto',
        'max-width:255px',
        `text-align:${align}`
      ].join(';');
      if (typeof onSelectNode === 'function') {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          closeParentTreesModal();
          onSelectNode(node, kind);
        });
      }
      row.appendChild(btn);

      if (totalDesc > 0) {
        const tog = document.createElement('button');
        tog.type = 'button';
        tog.textContent = `${expanded ? '▾' : '▸'} ${totalDesc}`;
        tog.style.cssText = [
          'flex:0 0 auto',
          'padding:1px 5px',
          'border-radius:999px',
          `border:1px solid ${accent}66`,
          'background:rgba(15,23,42,0.92)',
          'color:#cbd5e1',
          'font-size:9.5px',
          'font-weight:700',
          'cursor:pointer',
          'pointer-events:auto',
          isRightAligned ? 'margin-right:4px;' : 'margin-left:4px;'
        ].join(';');
        tog.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (_spineExpandedIds.has(node.id)) _spineExpandedIds.delete(node.id);
          else _spineExpandedIds.add(node.id);
          _spineAllExpanded = false;
          renderTree(false);
        });
        row.appendChild(tog);
      }

      itemWrap.appendChild(row);

      if (expanded) {
        const kids = getDedupedKids(node.id, visited);
        if (kids.length) {
          const rail = document.createElement('div');
          rail.style.cssText = [
            'display:flex',
            'flex-direction:column',
            'gap:4px',
            'margin-top:4px',
            isRightAligned
              ? `margin-right:10px;border-right:1.5px solid ${accent}66;align-items:flex-end;`
              : `margin-left:10px;border-left:1.5px solid ${accent}66;align-items:flex-start;`
          ].join(';');
          kids.forEach((kn) => {
            const nv = new Set(visited);
            nv.add(kn.id);
            rail.appendChild(buildNodeEl(kn, level + 1, nv));
          });
          itemWrap.appendChild(rail);
        }
      }
      return itemWrap;
    };

    rootIds.forEach((rid) => {
      const rn = byId.get(rid);
      if (!rn) return;
      const norm = stripUni(formatNodeIdTitle(rn.id, rn)).toLowerCase();
      if (!norm || seenColumnLabels.has(norm)) return;
      seenColumnLabels.add(norm);
      wrap.appendChild(buildNodeEl(rn, 0, new Set([rid])));
    });
    return wrap;
  }

  function buildCvsHeartHeader() {
    const HW = 820;
    const HH = 230;
    const box = document.createElement('div');
    box.style.cssText = `position:relative;width:${HW}px;height:${HH}px;flex:0 0 auto;`;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', String(HW));
    svg.setAttribute('height', String(HH));
    svg.setAttribute('viewBox', `0 0 ${HW} ${HH}`);
    svg.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
    const defs = document.createElementNS(SVG_NS, 'defs');
    const mk = (id, col) => {
      const m = document.createElementNS(SVG_NS, 'marker');
      m.setAttribute('id', id); m.setAttribute('viewBox', '0 0 10 10');
      m.setAttribute('refX', '8.5'); m.setAttribute('refY', '5');
      m.setAttribute('markerWidth', '6'); m.setAttribute('markerHeight', '6');
      m.setAttribute('orient', 'auto');
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', 'M 0 1.5 L 9 5 L 0 8.5 z'); p.setAttribute('fill', col);
      m.appendChild(p); defs.appendChild(m);
    };
    mk('ch-red', '#ef4444'); mk('ch-blue', '#38bdf8');
    svg.appendChild(defs);
    const draw = (d, col, id) => {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', col);
      p.setAttribute('stroke-width', '2.6'); p.setAttribute('marker-end', `url(#${id})`);
      p.classList.add('cvs-flow-path');
      svg.appendChild(p);
    };
    // Right ventricle -> Pulmonary trunk -> Lungs -> Pulmonary veins -> Left atrium
    draw('M 575 182 L 660 182 L 660 64 L 555 64', '#38bdf8', 'ch-blue');
    draw('M 265 64 L 160 64 L 160 116 L 245 116', '#ef4444', 'ch-red');
    // Atria -> Ventricles
    draw('M 330 138 L 330 162', '#ef4444', 'ch-red');
    draw('M 490 138 L 490 162', '#38bdf8', 'ch-blue');
    // Left ventricle -> Aorta rail down; Vena cava rail up -> Right atrium
    draw('M 245 182 L 150 182 L 150 226', '#ef4444', 'ch-red');
    draw('M 670 226 L 670 116 L 575 116', '#38bdf8', 'ch-blue');
    box.appendChild(svg);

    const mkPill = (x, y, w, text, col, depth, cls = '') => {
      const el = document.createElement('div');
      if (cls) el.className = cls;
      el.dataset.flowDepth = String(depth);
      el.textContent = text;
      el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;padding:7px 10px;box-sizing:border-box;border-radius:999px;border:2px solid ${col};background:rgba(15,23,42,0.95);box-shadow:0 0 12px ${col}33;color:#f8fafc;font-size:11.5px;font-weight:700;text-align:center;pointer-events:auto;`;
      box.appendChild(el);
    };
    const hdr = document.createElement('div');
    hdr.textContent = 'PULMONARY LOOP & HEART';
    hdr.style.cssText = 'position:absolute;left:0;right:0;top:10px;text-align:center;font-size:10px;font-weight:700;letter-spacing:0.14em;color:#94a3b8;';
    box.appendChild(hdr);

    // Clean 40px gap between oxygenated left chambers and deoxygenated right chambers
    mkPill(265, 42, 290, 'Pulmonary a. → Lungs (O₂) → Pulmonary v.', '#a855f7', 10, 'pt-cvs-anchor');
    mkPill(225, 96, 165, 'Left atrium (O₂)', '#ef4444', 11);
    mkPill(430, 96, 165, 'Right atrium (de-O₂)', '#38bdf8', 8);
    mkPill(225, 162, 165, 'Left ventricle (O₂)', '#ef4444', 0);
    mkPill(430, 162, 165, 'Right ventricle (de-O₂)', '#38bdf8', 9);
    return box;
  }

  function buildCvsLadderStage() {
    const W = 880;
    const stage = document.createElement('div');
    stage.style.cssText = `position:absolute;left:0;top:0;width:${W}px;display:flex;flex-direction:column;align-items:center;padding:18px 20px 64px;box-sizing:border-box;transform-origin:0 0;pointer-events:none;`;
    stage.appendChild(buildCvsHeartHeader());

    const ladder = document.createElement('div');
    ladder.style.cssText = 'position:relative;width:820px;display:flex;flex-direction:column;gap:14px;padding:18px 0;';

    // Left vertical red rail (Aorta) & Right vertical blue rail (SVC / IVC)
    const leftRail = document.createElement('div');
    leftRail.style.cssText = 'position:absolute;left:148px;top:0;bottom:0;width:5px;border-radius:999px;background:linear-gradient(180deg,#ef4444,#dc2626);box-shadow:0 0 10px rgba(239,68,68,0.45);pointer-events:none;';
    const rightRail = document.createElement('div');
    rightRail.style.cssText = 'position:absolute;right:148px;top:0;bottom:0;width:5px;border-radius:999px;background:linear-gradient(180deg,#38bdf8,#2563eb);box-shadow:0 0 10px rgba(56,189,248,0.45);pointer-events:none;';
    ladder.appendChild(leftRail);
    ladder.appendChild(rightRail);

    const rungs = [
      { id: 'l_hn', title: 'Head & Neck', artRoots: ['a_comm_carotid', 'a_vertebral'], cap: 'Capillaries', veinRoots: ['v_dural_sinus', 'v_int_jugular', 'v_ext_jugular'] },
      { id: 'l_ul', title: 'Upper Limb', artRoots: ['a_subclavian'], artExclude: ['a_vertebral', 'a_basilar', 'a_post_cereb', 'a_post_cerebral', 'a_pica', 'a_aica', 'a_deep_cervical', 'a_costocervical', 'a_int_thoracic', 'a_inf_thyroid', 'a_thyrocervical'], cap: 'Capillaries', veinRoots: ['v_subclavian'] },
      { id: 'l_th', title: 'Thorax', artRoots: ['a_coronary', 'a_intercostal'], cap: 'Capillaries', veinRoots: ['v_coronary_sinus', 'v_azygos'] },
      { id: 'l_gi', title: 'GI / Hepatic Portal', artRoots: ['a_celiac', 'a_sma', 'a_ima'], cap: 'Gut caps → Portal v. → Liver sinusoids', veinRoots: ['v_hepatic'] },
      { id: 'l_rn', title: 'Kidneys', artRoots: ['a_renal'], cap: 'Renal capillaries', veinRoots: ['v_renal'] },
      { id: 'l_ll', title: 'Lower Limb', artRoots: ['a_comm_iliac'], cap: 'Capillaries', veinRoots: ['v_comm_iliac'] }
    ];

    rungs.forEach((rg, idx) => {
      const open = _spineAllExpanded || _spineExpandedIds.has(rg.id);
      const wrap = document.createElement('div');
      wrap.style.cssText = 'position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:6px;';

      const row = document.createElement('div');
      row.style.cssText = 'width:100%;display:grid;grid-template-columns:150px 1fr auto 1fr 150px;align-items:center;';

      const aTag = document.createElement('div');
      aTag.dataset.flowDepth = String(1 + idx * 0.2);
      aTag.textContent = idx === 0 ? 'Aortic arch' : (idx < 3 ? 'Thoracic aorta' : 'Abdominal aorta');
      aTag.style.cssText = 'justify-self:end;margin-right:10px;padding:4px 9px;border-radius:999px;border:1.5px solid #ef4444;background:rgba(15,23,42,0.92);color:#fecaca;font-size:10.5px;font-weight:700;';

      const lLine = document.createElement('div');
      lLine.style.cssText = 'height:2.5px;background:linear-gradient(90deg,#ef4444,#a855f7);';

      const capBtn = document.createElement('button');
      capBtn.type = 'button';
      capBtn.dataset.flowDepth = '4';
      capBtn.textContent = `${open ? '▾' : '▸'} ${rg.title}`;
      capBtn.style.cssText = 'padding:6px 12px;border-radius:999px;border:1.5px solid #a855f7;background:rgba(88,28,135,0.42);color:#f3e8ff;font-size:11.5px;font-weight:700;cursor:pointer;pointer-events:auto;white-space:nowrap;';
      capBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (_spineExpandedIds.has(rg.id)) _spineExpandedIds.delete(rg.id);
        else _spineExpandedIds.add(rg.id);
        _spineAllExpanded = false;
        renderTree(false);
      });

      const rLine = document.createElement('div');
      rLine.style.cssText = 'height:2.5px;background:linear-gradient(90deg,#a855f7,#38bdf8);';

      const vTag = document.createElement('div');
      vTag.dataset.flowDepth = '6';
      vTag.textContent = idx < 3 ? 'SVC' : 'IVC';
      vTag.style.cssText = 'justify-self:start;margin-left:10px;padding:4px 9px;border-radius:999px;border:1.5px solid #38bdf8;background:rgba(15,23,42,0.92);color:#bae6fd;font-size:10.5px;font-weight:700;';

      row.appendChild(aTag); row.appendChild(lLine); row.appendChild(capBtn); row.appendChild(rLine); row.appendChild(vTag);
      wrap.appendChild(row);

      if (open) {
        const detail = document.createElement('div');
        // No nested overflow-y/max-height — let expanded rungs grow naturally on the pan/zoom canvas
        detail.style.cssText = 'width:520px;display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(168,85,247,0.35);background:rgba(15,23,42,0.92);font-size:10.5px;pointer-events:auto;';
        const dA = renderVesselMiniTree(rg.artRoots, 'artery', 'right', '#ef4444', search.value, 1, 1, rg.artExclude || null);
        const dC = document.createElement('div'); dC.textContent = `[${rg.cap}]`; dC.style.cssText = 'color:#e9d5ff;font-weight:700;text-align:center;padding:4px 8px;border-radius:8px;background:rgba(88,28,135,0.45);align-self:center;max-width:140px;'; dC.dataset.flowDepth = '4';
        const dV = renderVesselMiniTree(rg.veinRoots, 'vein', 'left', '#38bdf8', search.value, 7, -1);
        detail.appendChild(dA); detail.appendChild(dC); detail.appendChild(dV);
        wrap.appendChild(detail);
      }

      ladder.appendChild(wrap);
    });

    stage.appendChild(ladder);
    return { stage, totalW: W, totalH: 760, firstMatchEl: null };
  }

  function buildCvsRegionsStage() {
    const region = CVS_REGIONS.find((r) => r.id === _activeCvsRegion) || CVS_REGIONS[0];
    const W = 900;
    const stage = document.createElement('div');
    stage.style.cssText = `position:absolute;left:0;top:0;width:${W}px;display:flex;flex-direction:column;align-items:center;gap:14px;padding:18px 20px 64px;box-sizing:border-box;transform-origin:0 0;pointer-events:none;`;

    // Compact region pill switcher
    const pills = document.createElement('div');
    pills.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center;gap:6px;pointer-events:auto;';
    CVS_REGIONS.forEach((rg) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = rg.label;
      const active = rg.id === region.id;
      b.style.cssText = `padding:5px 11px;border-radius:999px;border:1px solid ${active ? '#c084fc' : 'rgba(148,163,184,0.35)'};background:${active ? 'rgba(168,85,247,0.32)' : 'rgba(15,23,42,0.85)'};color:${active ? '#faf5ff' : '#cbd5e1'};font-size:11.5px;font-weight:700;cursor:pointer;`;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        _activeCvsRegion = rg.id;
        renderTree(true);
      });
      pills.appendChild(b);
    });
    stage.appendChild(pills);
    stage.appendChild(buildCvsHeartHeader());

    // Focused horizontal Artery -> Capillary Bed -> Vein circuit (FULL recursive trees from parent_trees.js)
    const circuit = document.createElement('div');
    circuit.style.cssText = 'width:860px;display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:14px;padding:18px;border-radius:14px;border:1px solid rgba(168,85,247,0.3);background:rgba(15,23,42,0.72);';

    const artCol = renderVesselMiniTree(region.artRoots, 'artery', 'right', '#ef4444', search.value, 1, 1, region.artExclude || null);

    const capNode = document.createElement('div');
    capNode.dataset.flowDepth = '4';
    capNode.style.cssText = 'display:flex;align-items:center;gap:8px;align-self:center;';
    const la = document.createElement('span'); la.textContent = '→'; la.style.cssText = 'color:#ef4444;font-weight:900;font-size:18px;';
    const cb = document.createElement('div');
    cb.textContent = region.caps;
    cb.style.cssText = 'padding:12px 16px;border-radius:12px;border:2px solid #a855f7;background:rgba(88,28,135,0.42);color:#f3e8ff;font-size:12px;font-weight:700;text-align:center;max-width:200px;box-shadow:0 0 16px rgba(168,85,247,0.3);';
    const ra = document.createElement('span'); ra.textContent = '→'; ra.style.cssText = 'color:#38bdf8;font-weight:900;font-size:18px;';
    capNode.appendChild(la); capNode.appendChild(cb); capNode.appendChild(ra);

    const veinCol = renderVesselMiniTree(region.veinRoots, 'vein', 'left', '#38bdf8', search.value, 7, -1);

    circuit.appendChild(artCol);
    circuit.appendChild(capNode);
    circuit.appendChild(veinCol);
    stage.appendChild(circuit);

    return { stage, totalW: W, totalH: 520, firstMatchEl: null };
  }

  function buildCvsFigure8Stage() {
    const W = 860;
    const H = 760;
    const CX = W * 0.5;
    const stage = document.createElement('div');
    stage.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;pointer-events:none;`;

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', String(W));
    svg.setAttribute('height', String(H));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
    const defs = document.createElementNS(SVG_NS, 'defs');
    const mk = (id, col) => {
      const m = document.createElementNS(SVG_NS, 'marker');
      m.setAttribute('id', id); m.setAttribute('viewBox', '0 0 10 10');
      m.setAttribute('refX', '8.5'); m.setAttribute('refY', '5');
      m.setAttribute('markerWidth', '6'); m.setAttribute('markerHeight', '6');
      m.setAttribute('orient', 'auto');
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', 'M 0 1.5 L 9 5 L 0 8.5 z'); p.setAttribute('fill', col);
      m.appendChild(p); defs.appendChild(m);
    };
    mk('f8-red', '#ef4444');
    mk('f8-blue', '#38bdf8');
    svg.appendChild(defs);

    const drawCurve = (d, col, mId) => {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', col);
      p.setAttribute('stroke-width', '3.2'); p.setAttribute('marker-end', `url(#${mId})`);
      p.classList.add('cvs-flow-path');
      svg.appendChild(p);
    };

    // TOP LOOP (Pulmonary): RV -> Pulm trunk -> Lungs -> Pulm veins -> LA
    drawCurve('M 610 388 C 720 388, 720 105, 570 105', '#38bdf8', 'f8-blue');
    drawCurve('M 290 105 C 140 105, 140 288, 250 288', '#ef4444', 'f8-red');
    // HEART VERTICAL FLOW: LA -> LV, RA -> RV
    drawCurve('M 335 316 L 335 362', '#ef4444', 'f8-red');
    drawCurve('M 525 316 L 525 362', '#38bdf8', 'f8-blue');
    // BOTTOM LOOP (Systemic): LV -> Aorta arc -> Systemic Capillaries -> IVC/SVC -> RA
    drawCurve('M 250 388 C 110 388, 110 645, 270 645', '#ef4444', 'f8-red');
    drawCurve('M 590 645 C 750 645, 750 288, 610 288', '#38bdf8', 'f8-blue');
    stage.appendChild(svg);

    // Subtle vertical septum divider between oxygenated left heart & deoxygenated right heart
    const septum = document.createElement('div');
    septum.className = 'pt-cvs-anchor';
    septum.style.cssText = `position:absolute;left:${CX - 1}px;top:256px;width:2px;height:166px;border-left:2px dashed rgba(148,163,184,0.55);pointer-events:none;`;
    stage.appendChild(septum);

    const mkPill = (x, y, w, text, col, depth, extra = '') => {
      const el = document.createElement('div');
      el.dataset.flowDepth = String(depth);
      el.textContent = text;
      el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;padding:9px 12px;box-sizing:border-box;border-radius:999px;border:2px solid ${col};background:rgba(15,23,42,0.95);box-shadow:0 0 14px ${col}33;color:#f8fafc;font-size:12px;font-weight:700;text-align:center;pointer-events:auto;${extra}`;
      stage.appendChild(el);
    };

    const topLbl = document.createElement('div');
    topLbl.textContent = 'PULMONARY CIRCUIT (TOP LOOP)';
    topLbl.style.cssText = 'position:absolute;left:0;right:0;top:28px;text-align:center;font-size:10.5px;font-weight:700;letter-spacing:0.14em;color:#94a3b8;';
    stage.appendChild(topLbl);

    // Top Pulmonary Capillary Beds
    mkPill(CX - 140, 78, 280, 'Pulmonary Capillaries · Lungs (O₂)', '#a855f7', 7);
    mkPill(585, 196, 175, 'Pulmonary trunk · L/R pulmonary a.', '#38bdf8', 6, 'font-size:10.5px;padding:6px 9px;');
    mkPill(100, 196, 175, 'Pulmonary veins (O₂)', '#ef4444', 8, 'font-size:10.5px;padding:6px 9px;');

    // Center 4-Chamber Heart (zero overlap)
    mkPill(250, 266, 170, 'Left atrium (O₂)', '#ef4444', 9);
    mkPill(440, 266, 170, 'Right atrium (de-O₂)', '#38bdf8', 4);
    mkPill(250, 366, 170, 'Left ventricle (O₂)', '#ef4444', 0);
    mkPill(440, 366, 170, 'Right ventricle (de-O₂)', '#38bdf8', 5);

    // Systemic arcs labels
    mkPill(52, 496, 190, 'Ascending · Arch · Thoracic · Abdominal aorta', '#ef4444', 1, 'font-size:10.5px;padding:6px 10px;');
    mkPill(618, 496, 190, 'IVC / SVC · Venous return', '#38bdf8', 3, 'font-size:10.5px;padding:6px 10px;');

    // Bottom Systemic Capillary Beds (compact interactive chips populated from parent_trees.js)
    const botHdr = document.createElement('div');
    botHdr.textContent = 'SYSTEMIC CAPILLARY BEDS (BOTTOM LOOP)';
    botHdr.style.cssText = 'position:absolute;left:0;right:0;top:594px;text-align:center;font-size:10.5px;font-weight:700;letter-spacing:0.14em;color:#94a3b8;';
    stage.appendChild(botHdr);

    const capBox = document.createElement('div');
    capBox.dataset.flowDepth = '2';
    capBox.style.cssText = 'position:absolute;left:270px;top:618px;width:320px;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:10px;border-radius:14px;border:2px solid #a855f7;background:rgba(88,28,135,0.34);box-shadow:0 0 18px rgba(168,85,247,0.28);pointer-events:auto;';
    CVS_REGIONS.forEach((rg) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = rg.label;
      btn.title = `Inspect ${rg.label} Artery → Capillary → Vein circuit`;
      btn.style.cssText = 'padding:4px 9px;border-radius:999px;border:1px solid rgba(216,180,254,0.6);background:rgba(15,23,42,0.88);color:#f3e8ff;font-size:10.5px;font-weight:700;cursor:pointer;';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        _activeCvsRegion = rg.id;
        _activeTreeTab = 'cvs_regions';
        renderTree(true);
      });
      capBox.appendChild(btn);
    });
    stage.appendChild(capBox);

    return { stage, totalW: W, totalH: H, firstMatchEl: null };
  }

  const renderTree = (shouldReset = false) => {
    tabs.forEach((t) => {
      const b = tabBtns[t.id];
      const active = _activeTreeTab === t.id;
      b.style.background = active ? t.accent : 'rgba(15,23,42,0.75)';
      b.style.color = active ? '#0f172a' : '#cbd5e1';
    });
    canvasWrap.innerHTML = '';
    const built = _activeTreeTab === 'cvs_ladder'
      ? buildCvsLadderStage()
      : (_activeTreeTab === 'cvs_regions'
        ? buildCvsRegionsStage()
        : (_activeTreeTab === 'cvs_fig8'
          ? buildCvsFigure8Stage()
          : buildCentralSpineStage(_activeTreeTab, search.value, onSelectNode)));
    const { stage, totalW, firstMatchEl } = built;
    activeStageEl = stage;
    activeTotalW = totalW;
    canvasWrap.appendChild(stage);
    activeTotalH = stage.offsetHeight || built.totalH || 900;
    if (shouldReset) {
      resetCenter();
    } else if (firstMatchEl) {
      firstMatchEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      applyPanZoom();
    } else {
      applyPanZoom();
    }
  };

  tabs.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t.label;
    b.style.cssText = 'padding:5px 11px;border:none;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;';
    b.addEventListener('click', () => {
      stopParentTreeSimFlow();
      _activeTreeTab = t.id;
      renderTree(true);
    });
    tabBtns[t.id] = b;
    seg.appendChild(b);
  });

  const expandAllBtn = document.createElement('button');
  expandAllBtn.type = 'button';
  expandAllBtn.textContent = 'Expand All';
  expandAllBtn.style.cssText = 'flex:0 0 auto;white-space:nowrap;padding:4px 9px;border-radius:6px;border:1px solid rgba(148,163,184,0.35);background:rgba(15,23,42,0.82);color:#e2e8f0;font-size:11px;font-weight:700;cursor:pointer;pointer-events:auto;backdrop-filter:blur(6px);';
  expandAllBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    _spineAllExpanded = !_spineAllExpanded;
    if (!_spineAllExpanded) _spineExpandedIds.clear();
    expandAllBtn.textContent = _spineAllExpanded ? 'Collapse All' : 'Expand All';
    renderTree(false);
  });

  const simFlowBtn = document.createElement('button');
  simFlowBtn.id = 'pt-sim-flow-btn';
  simFlowBtn.type = 'button';
  simFlowBtn.textContent = '▶ Flow';
  simFlowBtn.title = 'Simulate live flow animation across the active diagram';
  simFlowBtn.style.cssText = 'flex:0 0 auto;white-space:nowrap;padding:4px 10px;border-radius:6px;border:1px solid rgba(56,189,248,0.45);background:rgba(15,23,42,0.86);color:#e0f2fe;font-size:11px;font-weight:700;cursor:pointer;pointer-events:auto;backdrop-filter:blur(6px);';
  simFlowBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    ensureSimFlowStyles();
    if (_simFlowPlaying) {
      stopParentTreeSimFlow();
      return;
    }
    _simFlowPlaying = true;
    simFlowBtn.textContent = '⏸ Pause';
    _simFlowStep = -1;
    const stepSim = () => {
      const nodesWithDepth = Array.from(canvasWrap.querySelectorAll('[data-flow-depth]'));
      if (!nodesWithDepth.length) return;
      canvasWrap.querySelectorAll('.cvs-flow-path').forEach((p) => p.classList.add('pt-sim-dash'));
      const depthVals = Array.from(new Set(nodesWithDepth.map((el) => Number(el.dataset.flowDepth)))).filter(Number.isFinite).sort((a, b) => a - b);
      if (!depthVals.length) return;
      const prevWave = _simFlowStep >= 0 ? depthVals[_simFlowStep % depthVals.length] : null;
      _simFlowStep = (_simFlowStep + 1) % depthVals.length;
      const curWave = depthVals[_simFlowStep];
      nodesWithDepth.forEach((el) => {
        const d = Number(el.dataset.flowDepth);
        el.classList.toggle('pt-sim-active', d === curWave);
        el.classList.toggle('pt-sim-trail', prevWave !== null && d === prevWave && d !== curWave);
      });
    };
    stepSim();
    _simFlowTimer = setInterval(stepSim, 850);
  });

  topBar.appendChild(seg);
  topBar.appendChild(search);
  topBar.appendChild(expandAllBtn);
  topBar.appendChild(simFlowBtn);
  topBar.appendChild(makeZoomBar(
    () => {
      const r = canvasWrap.getBoundingClientRect();
      zoomAt(_panState.zoom * 0.85, r.left + r.width * 0.5, r.top + r.height * 0.5);
    },
    () => resetCenter(),
    () => {
      const r = canvasWrap.getBoundingClientRect();
      zoomAt(_panState.zoom * 1.18, r.left + r.width * 0.5, r.top + r.height * 0.5);
    }
  ));
  topBar.appendChild(backBtn);
  search.addEventListener('input', () => renderTree(false));

  screen.appendChild(topBar);
  screen.appendChild(canvasWrap);
  document.body.appendChild(screen);
  screen._renderTree = renderTree;
  _parentTreesModalEl = screen;

  if (!_escHandlerAttached) {
    _escHandlerAttached = true;
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && _parentTreesModalEl && _parentTreesModalEl.style.display !== 'none') {
        closeParentTreesModal();
      }
    });
  }

  return screen;
}

export function openParentTreesModal(onSelectNode, initialTab = 'artery') {
  _activeTreeTab = initialTab;
  const screen = ensureParentTreesModal(onSelectNode);
  hide3DForFullScreenFlow();
  screen.style.display = 'flex';
  screen._renderTree(true);
}

export function ensureParentTreesMenuButton(onSelectNode) {
  if (typeof document === 'undefined') return;
  if (document.getElementById('open-parent-trees-btn')) return;
  const row = document.querySelector('.menu-feedback-row');
  if (!row) return;
  const btn = document.createElement('button');
  btn.id = 'open-parent-trees-btn';
  btn.type = 'button';
  btn.className = 'menu-feedback-btn';
  btn.textContent = 'Parent Trees';
  btn.title = 'Open full-screen interactive arterial, venous, and nerve flowcharts';
  btn.addEventListener('click', () => openParentTreesModal(onSelectNode, 'artery'));
  row.appendChild(btn);
}
