import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { REPRODUCTIVE_INGUINAL_OVERRIDES, COURSE_TRACE_LABEL_OVERRIDES, normalizeLookupKeyForL10n, applyRussianSidePrefix, applySpanishSidePrefix, inferSpanishNameFromEn, buildPartsL10nIndex, setCanonicalTaIndex, lookupCanonicalTaName } from './src/i18n.js';
import { syncSliceLeaderLines as _syncSliceLeaderLinesImpl, updatePinCalloutLayout as _updatePinCalloutLayoutImpl } from './src/labels.js';
import {
  SLICE_MAX_PLANE_DIST,
  sampleClosestVertexToPlane as _sampleClosestVertexToPlaneImpl,
  buildSliceMeshBoundsCache as _buildSliceMeshBoundsCacheImpl,
  filterSimplifiedSliceCol as _filterSimplifiedSliceColImpl,
  dedupeSliceCol as _dedupeSliceColImpl
} from './src/slice_mode.js';
import { runLayoutAssertions } from './src/layout_assert.js';
import {
  serializeStateSnapshot,
  parseStateSnapshot,
  copyStateSnapshotLink
} from './src/state_snapshot.js';
import {
  startSliceBlindPinQuiz,
  exitSliceBlindPinQuiz,
  isSliceBlindPinQuizActive,
  syncSliceBlindPinMask
} from './src/slice_quiz.js';
import {
  renderCourseTraceFlowPanel,
  hideCourseTraceFlowTab,
  ensureParentTreesMenuButton,
  setFlowChartLabelResolver,
  refreshOpenFlowCharts
} from './src/flow_chart.js';
import {
  startFullBodyCvsFlow,
  stopFullBodyCvsFlow,
  updateFullBodyCvsFlow,
  isFullBodyCvsFlowActive,
  ensureCvsFlowMenuButton
} from './src/cvs_flow.js';
import { getCameraMatrixSignature, wireSliceSliderWheel, debounce } from './src/ui.js';
import {
  COURSE_QUALIFIERS as _IMPORTED_COURSE_QUALIFIERS,
  COURSE_STOPWORDS as _IMPORTED_COURSE_STOPWORDS,
  canonicalizeInnervationTokens,
  innervationJaccard,
  formatCourseStepChain,
  collectUniqueLineageKeys,
  getCourseOverlayEl,
  hideCourseTraceOverlay,
  isCourseTraceStepActive,
  updateCourseTraceFlowPulse,
  restoreCourseTraceFlowPulse,
  setCourseTraceStepCallback,
  buildCourseTraceOverlayItems as _buildCourseTraceOverlayItemsImpl,
  scheduleCourseTraceOverlaySync as _scheduleCourseTraceOverlaySyncImpl,
  syncCourseTraceOverlay as _syncCourseTraceOverlayImpl
} from './src/course_trace.js';
import { renderExploreCard as _renderExploreCardImpl } from './src/explore_card.js';
import { CRANIAL_NERVE_MAP, CRANIAL_NERVE_FAMILIES, VESSEL_PARENT_MAP, VESSEL_NODE_BY_ID, VESSEL_CHILDREN_BY_ID, NERVE_PARENT_MAP, NERVE_NODE_BY_ID, NERVE_CHILDREN_BY_ID, findCranialNerveFamily, getVesselParentIds, getNerveParentIds } from './src/parent_trees.js';
import { buildExplicitRegionOutlinePoints, buildAutoRegionOutlinePoints } from './src/region_outlines.js';
import {
  buildZAnatomyEntry as _buildZAnatomyEntryImpl,
  classifyZAnatomyNode as _classifyZAnatomyNodeImpl,
  bakePrimitiveGeometryToScene as _bakePrimitiveGeometryToSceneImpl,
  flipTriangleWinding,
  mirrorGeometryAcrossMidline as _mirrorGeometryAcrossMidlineImpl,
  getOppositeSideName,
  snapTargetToMeshVertex as _snapTargetToMeshVertexImpl,
  generateZAnatomyPinsForMesh as _generateZAnatomyPinsForMeshImpl
} from './src/zanatomy_loader.js';
import {
  WEAK_SPOTS_STORAGE_KEY,
  TA_SLOT_BY_LANG,
  shuffleQuizArray,
  normalizeBilateralQuizKey,
  loadWeakSpotsMap,
  saveWeakSpotsMap,
  applyWeakSpotOutcome,
  buildLanguageBridgeFromIndex,
  buildHierarchyQuestion as _buildHierarchyQuestionImpl,
  buildMuscleClinicalQuestion as _buildMuscleClinicalQuestionImpl,
  buildNeurovascularQuestion as _buildNeurovascularQuestionImpl,
  buildArticulationQuestion as _buildArticulationQuestionImpl,
  classifyNeurovascularType,
  isTextCleanForQuizLang,
  renderExtraQuizQuestion as _renderExtraQuizQuestionImpl
} from './src/quiz.js';

const SUGGEST_EDIT_URL_BASE = 'https://github.com/Alucard5353/anatomy-atlas/issues/new';

const viewport = document.getElementById('viewport');
const loadingOverlayEl = document.getElementById('loading-overlay');
const loadingOverlayTextEl = document.getElementById('loading-overlay-text');
const loadingBarFillEl = document.getElementById('loading-bar-fill');
const hoverTooltipEl = document.getElementById('hover-tooltip');
const sidebarEl = document.getElementById('sidebar');
const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
const input = document.getElementById('answer-input');
const feedback = document.getElementById('feedback');
const hintText = document.getElementById('hint-text');
const scoreEl = document.getElementById('score');
const streakEl = document.getElementById('streak');
const bestEl = document.getElementById('best');
const accuracyEl = document.getElementById('accuracy');
const missedTotalEl = document.getElementById('missed-total');
const missedListEl = document.getElementById('missed-list');
const resetStatsBtn = document.getElementById('reset-stats-btn');
const langButtons = Array.from(document.querySelectorAll('.lang-btn'));
const uiLangButtons = Array.from(document.querySelectorAll('.ui-lang-btn'));
const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));
const genreButtons = Array.from(document.querySelectorAll('.genre-btn'));
const regionButtons = Array.from(document.querySelectorAll('.region-btn'));
const REGION_LABELS = {
  head_neck: 'Head & Neck',
  torso: 'Torso',
  upper_limb: 'Upper Limb',
  lower_limb: 'Lower Limb',
  full_body: 'Full Body'
};
const INDIVIDUAL_REGIONS = ['head_neck', 'torso', 'upper_limb', 'lower_limb'];
const activeRegions = new Set(['head_neck']);
let activeRegion = 'head_neck';
let isRegionLoading = false;
const genrePoolCountEl = document.getElementById('genre-pool-count');
const includeLandmarksCheckbox = document.getElementById('include-landmarks-checkbox');
const revealBtn = document.getElementById('reveal-btn');
const nextQuestionBtn = document.getElementById('next-question-btn');
const nextLetterBtn = document.getElementById('next-letter-btn');
const quizFormEl = document.getElementById('quiz-form');
const submitBtnEl = document.getElementById('submit-btn');
const mcOptionsEl = document.getElementById('mc-options');
const submodeButtons = Array.from(document.querySelectorAll('.quiz-submode-btn'));
const reviewMissedBtn = document.getElementById('review-missed-btn');
const flaggedOnlyBtn = document.getElementById('flagged-only-btn');
const quizTypeBadgeEl = document.getElementById('quiz-type-badge');
const quizPromptTextEl = document.getElementById('quiz-prompt-text');
const quizRevealedCardEl = document.getElementById('quiz-revealed-card');
const loadingStatusEl = document.getElementById('loading-status');
const layersGridEl = document.getElementById('layers-grid');
const layersTotalEl = document.getElementById('layers-total');
const systemsGridEl = document.getElementById('systems-grid');
const systemsToggleBtn = document.getElementById('systems-toggle-btn');
const systemsClearBtn = document.getElementById('systems-clear-btn');
const systemsOverrideBadgeEl = document.getElementById('systems-override-badge');
const boneOpacitySlider = document.getElementById('bone-opacity-slider');
const boneOpacityValEl = document.getElementById('bone-opacity-val');
const ghostBonesBtn = document.getElementById('ghost-bones-btn');
const hideModeBtn = document.getElementById('hide-mode-btn');
const hiddenCountBadgeEl = document.getElementById('hidden-count-badge');
const undoHideBtn = document.getElementById('undo-hide-btn');
const unhideAllBtn = document.getElementById('unhide-all-btn');
const resetCameraBtn = document.getElementById('reset-camera-btn');
const sliceAxisButtons = Array.from(document.querySelectorAll('.slice-axis-btn'));
const sliceSliderRow = document.getElementById('slice-slider-row');
const sliceSlider = document.getElementById('slice-slider');
const sliceValEl = document.getElementById('slice-val');
const sliceFlipBtn = document.getElementById('slice-flip-btn');
const sliceLabelsCycleBtn = document.getElementById('slice-labels-cycle-btn');
let sliceLabelsMode = 'simplified'; // 'all' | 'simplified' | 'off'
const SLICE_LABEL_MODES = ['all', 'simplified', 'off'];
const SLICE_LABEL_TEXT = {
  all: 'Labels: All',
  simplified: 'Labels: Simplified',
  off: 'Labels: Off'
};
const SLICE_LABEL_I18N_KEY = {
  all: 'sliceLabelsAll',
  simplified: 'sliceLabelsSimplified',
  off: 'sliceLabelsOff'
};
function syncSliceLabelsCycleBtn() {
  if (!sliceLabelsCycleBtn) return;
  sliceLabelsCycleBtn.dataset.labelMode = sliceLabelsMode;
  const i18nKey = SLICE_LABEL_I18N_KEY[sliceLabelsMode] || 'sliceLabelsSimplified';
  const localized = (typeof tUI === 'function') ? tUI(i18nKey) : '';
  const label = (localized && localized !== i18nKey) ? localized : (SLICE_LABEL_TEXT[sliceLabelsMode] || 'Labels: Simplified');
  const txtEl = sliceLabelsCycleBtn.querySelector('.slice-mode-txt');
  if (txtEl) txtEl.textContent = label;
  else sliceLabelsCycleBtn.textContent = label;
  sliceLabelsCycleBtn.setAttribute('aria-label', label);
  sliceLabelsCycleBtn.setAttribute('aria-pressed', String(sliceLabelsMode !== 'off'));
}
const explodeSlider = document.getElementById('explode-slider');
const explodeValEl = document.getElementById('explode-val');
const explodeResetBtn = document.getElementById('explode-reset-btn');
const viewPresetButtons = Array.from(document.querySelectorAll('.view-preset-btn'));
const searchInputEl = document.getElementById('search-input');
const searchResultsEl = document.getElementById('search-results');
const searchResetBtn = document.getElementById('search-reset-btn');
const quizPanel = document.getElementById('quiz-panel');
const startQuizBtn = document.getElementById('start-quiz-btn');
const endQuizBtn = document.getElementById('end-quiz-btn');
const quizTimerEl = document.getElementById('quiz-timer');
const quizActiveControlsEl = document.getElementById('quiz-active-controls');
const quizSummaryCardEl = document.getElementById('quiz-summary-card');
const quizSummaryModalEl = document.getElementById('quiz-summary-modal');
const quizSummaryModalSubtitleEl = document.getElementById('quiz-summary-modal-subtitle');
const quizSummaryModalStatsEl = document.getElementById('quiz-summary-modal-stats');
const quizSummaryModalListEl = document.getElementById('quiz-summary-modal-list');
const quizSummaryModalFooterEl = document.getElementById('quiz-summary-modal-footer');
const quizSummaryCloseBtn = document.getElementById('quiz-summary-close-btn');
const explorePanel = document.getElementById('explore-panel');
const exploreEmpty = document.getElementById('explore-empty');
const exploreCard = document.getElementById('explore-card');
const multiSelectBtn = document.getElementById('multi-select-btn');
const multiSelectCountEl = document.getElementById('multi-select-count');
const isolateSelectedBtn = document.getElementById('isolate-selected-btn');
const clearIsolateBtn = document.getElementById('clear-isolate-btn');
const clearSelectionBtn = document.getElementById('clear-selection-btn');
const layoutButtons = Array.from(document.querySelectorAll('.layout-btn'));
const floatingInfoSheet = document.getElementById('floating-info-sheet');
const floatingInfoBody = document.getElementById('floating-info-body');
const floatingInfoToggle = document.getElementById('floating-info-toggle');
const floatingInfoToggleLabel = document.getElementById('floating-info-toggle-label');
const floatingInfoClose = document.getElementById('floating-info-close');

// Theme UI elements
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const themePanel = document.getElementById('theme-panel');
const resetThemeBtn = document.getElementById('reset-theme-btn');
const presetButtons = Array.from(document.querySelectorAll('.preset-btn'));
const colorInputs = {
  bgCanvas: document.getElementById('color-bg-canvas'),
  bgSidebar: document.getElementById('color-bg-sidebar'),
  textMain: document.getElementById('color-text-main'),
  accent: document.getElementById('color-accent'),
  highlightBone: document.getElementById('color-highlight-bone')
};

// Storage keys (Z-Anatomy pins/actions namespaced so legacy BodyParts3D STL millimeter pins stay untouched & never float)
const STATS_STORAGE_KEY = 'skull_bone_stats';
const LANG_STORAGE_KEY = 'skull_lang_mode';
const UI_LANG_STORAGE_KEY = 'anatomy_ui_lang';
const QUIZ_GENRE_STORAGE_KEY = 'skull_quiz_genre';
const INCLUDE_LANDMARKS_STORAGE_KEY = 'skull_include_landmarks';
const QUIZ_SUBMODE_STORAGE_KEY = 'skull_quiz_submode';
const MISSED_ITEMS_STORAGE_KEY = 'skull_missed_items';
const FLAGGED_ITEMS_STORAGE_KEY = 'skull_flagged_items';
const PINS_STORAGE_KEY = 'skull_zanatomy_pins';
const ACTIONS_STORAGE_KEY = 'skull_zanatomy_actions';
const PIN_MODE_STORAGE_KEY = 'skull_pin_display_mode';
const THEME_STORAGE_KEY = 'skull_theme';
const LAYERS_STORAGE_KEY = 'skull_layer_visibility';
const BONE_OPACITY_STORAGE_KEY = 'skull_bone_opacity';
const UI_LAYOUT_STORAGE_KEY = 'skull_ui_layout';

// Anatomical System Registry (7 core layers + 7 organ systems for full-body override)
const SYSTEM_ORDER = ['bone', 'teeth', 'muscle', 'nerve', 'vessel', 'gland', 'sense'];
const ORGAN_SYSTEM_ORDER = ['digestive', 'respiratory', 'urinary', 'reproductive', 'endocrine', 'lymphatic', 'cardiovascular'];
const ALL_SYSTEM_ORDER = [...SYSTEM_ORDER, ...ORGAN_SYSTEM_ORDER];
const activeSystemOverrides = new Set();
const SYSTEM_CONFIG = {
  bone: {
    id: 'bone',
    label: 'Bones',
    color: 0xe8dfd1,       // warm ivory shaded for crisp cranial fossa & foramina contrast
    cartilageColor: 0xcbd5e1,
    roughness: 0.50,
    metalness: 0.07,
    clearcoat: 0.05,
    clearcoatRoughness: 0.55,
    swatch: '#e8dfd1'
  },
  teeth: {
    id: 'teeth',
    label: 'Teeth',
    color: 0xf4f1ea,       // glossy enamel white
    roughness: 0.25,
    metalness: 0.04,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    swatch: '#f4f1ea'
  },
  muscle: {
    id: 'muscle',
    label: 'Muscles',
    color: 0x822c2e,       // deeper anatomical burgundy / brick-red
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.14,
    clearcoatRoughness: 0.40,
    sheen: 0.24,
    sheenRoughness: 0.62,
    sheenColor: 0xb85a5c,
    swatch: '#822c2e'
  },
  nerve: {
    id: 'nerve',
    label: 'Nerves',
    color: 0xeab308,       // crisp warm yellow
    roughness: 0.35,
    metalness: 0.05,
    clearcoat: 0.2,
    clearcoatRoughness: 0.3,
    swatch: '#eab308'
  },
  vessel: {
    id: 'vessel',
    label: 'Vessels',
    color: 0xb91c1c,       // arterial crimson (default)
    veinColor: 0x2563eb,   // venous blue when subtype === 'vein'
    roughness: 0.32,
    metalness: 0.06,
    clearcoat: 0.3,
    clearcoatRoughness: 0.25,
    swatch: 'linear-gradient(135deg, #b91c1c 50%, #2563eb 50%)'
  },
  gland: {
    id: 'gland',
    label: 'Glands',
    color: 0xd97757,       // warm glandular salmon-peach
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.22,
    clearcoatRoughness: 0.3,
    swatch: '#d97757'
  },
  sense: {
    id: 'sense',
    label: 'Sensory',
    color: 0xe2c2b3,       // warm brain/sensory default
    roughness: 0.38,
    metalness: 0.04,
    clearcoat: 0.25,
    clearcoatRoughness: 0.25,
    swatch: '#c084fc'
  },
  digestive: {
    id: 'digestive',
    label: 'Digestive',
    color: 0xe07a5f,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.2,
    clearcoatRoughness: 0.3,
    swatch: '#e07a5f'
  },
  respiratory: {
    id: 'respiratory',
    label: 'Respiratory',
    color: 0xf4a261,
    roughness: 0.45,
    metalness: 0.04,
    clearcoat: 0.18,
    clearcoatRoughness: 0.35,
    swatch: '#f4a261'
  },
  urinary: {
    id: 'urinary',
    label: 'Urinary',
    color: 0xb56576,
    roughness: 0.40,
    metalness: 0.04,
    clearcoat: 0.22,
    clearcoatRoughness: 0.3,
    swatch: '#b56576'
  },
  reproductive: {
    id: 'reproductive',
    label: 'Reproductive',
    color: 0xc77dff,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.2,
    clearcoatRoughness: 0.3,
    swatch: '#c77dff'
  },
  endocrine: {
    id: 'endocrine',
    label: 'Endocrine',
    color: 0xf59e0b,
    roughness: 0.40,
    metalness: 0.05,
    clearcoat: 0.22,
    clearcoatRoughness: 0.28,
    swatch: '#f59e0b'
  },
  lymphatic: {
    id: 'lymphatic',
    label: 'Lymphatic',
    color: 0x22c55e,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.2,
    clearcoatRoughness: 0.3,
    swatch: '#22c55e'
  },
  cardiovascular: {
    id: 'cardiovascular',
    label: 'Cardiovascular',
    color: 0xdc2626,
    roughness: 0.36,
    metalness: 0.06,
    clearcoat: 0.28,
    clearcoatRoughness: 0.25,
    swatch: '#dc2626'
  }
};

// Theme Presets
const THEME_PRESETS = {
  'dark-blue': {
    bgCanvas: '#141210',
    bgSidebar: '#12100e',
    textMain: '#f0ece4',
    accent: '#C8B58A',
    highlightBone: '#d8c7a0'
  },
  'high-contrast': {
    bgCanvas: '#0b0a09',
    bgSidebar: '#12100e',
    textMain: '#faf8f5',
    accent: '#C8B58A',
    highlightBone: '#e0cfa6'
  },
  'slate': {
    bgCanvas: '#171513',
    bgSidebar: '#1d1a17',
    textMain: '#f0ece4',
    accent: '#C8B58A',
    highlightBone: '#d8c7a0'
  },
  'light': {
    bgCanvas: '#F6F3EC',
    bgSidebar: '#f1ede4',
    textMain: '#1f1c18',
    accent: '#7A6238',
    highlightBone: '#7A6238'
  }
};

function loadJSONStorage(storageKey, fallback) {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : fallback;
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

// 1. Scene, Camera & WebGLRenderer
const scene = new THREE.Scene();
scene.background = null;

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 0.25, 5.2);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);
const IS_TOUCH_DEVICE = Boolean(
  (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
  (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
);
let _cachedVpW = Math.max(1, viewport.clientWidth || window.innerWidth);
let _cachedVpH = Math.max(1, viewport.clientHeight || window.innerHeight);

const camera = new THREE.PerspectiveCamera(45, _cachedVpW / _cachedVpH, 0.02, 100);
camera.position.copy(DEFAULT_CAMERA_POS);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
renderer.setSize(_cachedVpW, _cachedVpH);
const MAX_PIXEL_RATIO = (IS_TOUCH_DEVICE || window.innerWidth <= 1024) ? 1.5 : 2;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
viewport.appendChild(renderer.domElement);

// Surface WebGL context loss explicitly instead of leaving a black/frozen screen on mobile GPUs
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  const msg = 'WebGL graphics context was lost (low device memory). Reload the page to restore the 3D model.';
  console.error('[WebGL]', msg);
  if (typeof loadingStatusEl !== 'undefined' && loadingStatusEl) {
    loadingStatusEl.textContent = msg;
    loadingStatusEl.classList.remove('hidden');
    loadingStatusEl.classList.add('wrong');
  }
  if (typeof loadingOverlayTextEl !== 'undefined' && loadingOverlayTextEl) {
    loadingOverlayTextEl.textContent = msg;
  }
}, false);
renderer.domElement.addEventListener('webglcontextrestored', () => {
  console.info('[WebGL] Context restored.');
  if (typeof needsRender !== 'undefined') needsRender = true;
  if (typeof requestRender === 'function') requestRender();
}, false);

function invalidateShadowMap() {
  renderer.shadowMap.needsUpdate = true;
}

function _inspectVisibleRenderState() {
  const mats = new Map();
  let matrixAutoUpdateCount = 0;
  let visibleMeshCount = 0;
  if (typeof meshMap !== 'undefined' && meshMap) {
    meshMap.forEach((m) => {
      if (!m || !m.visible) return;
      visibleMeshCount++;
      if (m.matrixAutoUpdate) matrixAutoUpdateCount++;
      const mat = m.material;
      if (!mat) return;
      const list = Array.isArray(mat) ? mat : [mat];
      for (let i = 0; i < list.length; i++) {
        const entry = list[i];
        if (!entry) continue;
        const prev = mats.get(entry);
        if (prev) prev.count++;
        else {
          mats.set(entry, {
            type: entry.userData?.__poolType || entry.type || 'Material',
            cloned: Boolean(m.userData?.isClonedMat),
            transparent: Boolean(entry.transparent),
            count: 1
          });
        }
      }
    });
  }
  const topMaterials = Array.from(mats.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  return {
    visibleMeshCount,
    matrixAutoUpdateCount,
    uniqueMaterials: mats.size,
    topMaterials
  };
}

function _countUniqueMaterials() {
  return _inspectVisibleRenderState().uniqueMaterials;
}

window.__anatomyAssertLayout = runLayoutAssertions;

function captureViewerSnapshot() {
  const hasGhost = Boolean(typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup && tempGhostBodyGroup.visible);
  const hasClip = Boolean(
    (typeof sliceAxis !== 'undefined' && sliceAxis !== 'off') ||
    (typeof surgicalClippedMaterials !== 'undefined' && surgicalClippedMaterials && surgicalClippedMaterials.size > 0)
  );
  const clipGhostMode = hasGhost && hasClip ? 'ghost+clip' : hasGhost ? 'ghost' : hasClip ? 'clip' : 'normal';
  return {
    camPos: camera ? [camera.position.x, camera.position.y, camera.position.z] : null,
    camTarget: (typeof controls !== 'undefined' && controls?.target)
      ? [controls.target.x, controls.target.y, controls.target.z]
      : null,
    zoom: camera ? camera.zoom : 1,
    sliceAxis: typeof sliceAxis !== 'undefined' ? sliceAxis : 'off',
    slicePercent: typeof slicePercent !== 'undefined' ? slicePercent : 50,
    sliceLabelsMode: typeof sliceLabelsMode !== 'undefined' ? sliceLabelsMode : 'simplified',
    clipGhostMode,
    selectedKey: typeof selectedExploreKey === 'string' ? selectedExploreKey : '',
    courseTraceKey: typeof activeCourseTraceKey === 'string' ? activeCourseTraceKey : '',
    layers: (typeof layerVisibility === 'object' && layerVisibility) ? { ...layerVisibility } : null
  };
}

function applyViewerSnapshot(rawSnap) {
  const snap = typeof rawSnap === 'string' ? parseStateSnapshot(rawSnap) : rawSnap;
  if (!snap || typeof snap !== 'object') return false;
  try {
    if (snap.layers && typeof layerVisibility === 'object' && layerVisibility) {
      Object.keys(snap.layers).forEach((k) => {
        if (Object.prototype.hasOwnProperty.call(layerVisibility, k)) {
          layerVisibility[k] = Boolean(snap.layers[k]);
        }
      });
      if (typeof applyVisibility === 'function') applyVisibility();
      if (typeof renderLayersPanel === 'function') renderLayersPanel();
    }
    if (snap.selectedKey && typeof meshMap !== 'undefined' && meshMap.has(snap.selectedKey)) {
      if (typeof selectExploreStructure === 'function') {
        selectExploreStructure(snap.selectedKey);
      }
    }
    if (snap.courseTraceKey && typeof meshMap !== 'undefined' && meshMap.has(snap.courseTraceKey) && typeof traceFullCourse === 'function') {
      traceFullCourse(snap.courseTraceKey);
    }
    if (snap.sliceAxis && ['off', 'x', 'y', 'z'].includes(snap.sliceAxis)) {
      sliceAxis = snap.sliceAxis;
      if (Number.isFinite(snap.slicePercent)) slicePercent = snap.slicePercent;
      if (snap.sliceLabelsMode) sliceLabelsMode = snap.sliceLabelsMode;
      if (typeof sliceSlider !== 'undefined' && sliceSlider) sliceSlider.value = String(slicePercent);
      if (typeof updateSlicePlane === 'function') updateSlicePlane({ fromSlider: false });
    }
    if (Array.isArray(snap.camTarget) && snap.camTarget.length === 3 && typeof controls !== 'undefined' && controls?.target) {
      controls.target.set(snap.camTarget[0], snap.camTarget[1], snap.camTarget[2]);
      targetLerpGoal = null;
    }
    if (Array.isArray(snap.camPos) && snap.camPos.length === 3 && camera) {
      camera.position.set(snap.camPos[0], snap.camPos[1], snap.camPos[2]);
      cameraLerpGoal = null;
    }
    if (Number.isFinite(snap.zoom) && camera) {
      camera.zoom = snap.zoom;
      camera.updateProjectionMatrix();
    }
    if (typeof controls !== 'undefined' && controls) controls.update();
    needsRender = true;
    if (typeof requestRender === 'function') requestRender();
    return true;
  } catch (err) {
    console.warn('[Snapshot] Failed to restore hash snapshot:', err);
    return false;
  }
}

window.__anatomyCopyLink = () => copyStateSnapshotLink(captureViewerSnapshot());
window.__anatomyRestoreSnapshot = (hash) => applyViewerSnapshot(hash ?? window.location.hash);

window.__debugRenderInfo = () => {
  const hasGhost = Boolean(typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup && tempGhostBodyGroup.visible);
  const hasClip = Boolean(
    (typeof sliceAxis !== 'undefined' && sliceAxis !== 'off') ||
    (typeof surgicalClippedMaterials !== 'undefined' && surgicalClippedMaterials && surgicalClippedMaterials.size > 0)
  );
  const state = _inspectVisibleRenderState();
  return {
    mode: hasGhost && hasClip ? 'ghost+clip' : hasGhost ? 'ghost' : hasClip ? 'clip' : 'normal',
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    programs: renderer.info.programs ? renderer.info.programs.length : 0,
    visibleMeshes: state.visibleMeshCount,
    matrixAutoUpdateCount: state.matrixAutoUpdateCount,
    uniqueMaterials: state.uniqueMaterials,
    topMaterials: state.topMaterials,
    shadowAutoUpdate: renderer.shadowMap.autoUpdate,
    pixelRatio: renderer.getPixelRatio()
  };
};

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 0.45;
controls.maxDistance = 60;

// Reduce OrbitControls sensitivity on touch / coarse-pointer devices so small swipes never fling the model
const _applyOrbitControlsSensitivity = (isTouch) => {
  if (isTouch) {
    controls.rotateSpeed = 0.4;
    controls.panSpeed = 0.5;
    controls.zoomSpeed = 0.58;
  } else {
    controls.rotateSpeed = 1.0;
    controls.panSpeed = 1.0;
    controls.zoomSpeed = 1.0;
  }
};
const _isCoarsePointer = typeof window !== 'undefined' && (
  window.matchMedia?.('(pointer: coarse)').matches ||
  window.matchMedia?.('(hover: none)').matches ||
  ('ontouchstart' in window && navigator.maxTouchPoints > 0)
);
_applyOrbitControlsSensitivity(Boolean(_isCoarsePointer));
renderer.domElement.addEventListener('touchstart', () => _applyOrbitControlsSensitivity(true), { passive: true, once: true });

// Smooth camera transition targets (cancelled automatically if user drags/zooms)
let targetLerpGoal = null;
let cameraLerpGoal = null;
let _camTransition = null;
let _hasCompletedInitialRegionLoad = false;
let needsRender = true;
function requestRender() {
  needsRender = true;
}
function startSmoothCameraFocus(endTarget, endPos, durationMs = 400) {
  _camTransition = {
    startMs: performance.now(),
    durationMs: Math.max(120, Number(durationMs) || 400),
    startTarget: controls.target.clone(),
    endTarget: endTarget.clone(),
    startPos: camera.position.clone(),
    endPos: endPos.clone()
  };
  targetLerpGoal = endTarget.clone();
  cameraLerpGoal = endPos.clone();
  requestRender();
}
const _prevAnimCamPos = new THREE.Vector3();
const _prevAnimTarget = new THREE.Vector3();
let _lastPerfFrameMs = 0;
let _lastPerfLogMs = 0;
const cancelCameraLerp = () => {
  _camTransition = null;
  cameraLerpGoal = null;
  targetLerpGoal = null;
  needsRender = true;
};
let _isOrbiting = false;
let _isPointerButtonDown = false;
let _lastCameraChangeMs = 0;
let _hoverSettleTimer = 0;
let _pointerInsideCanvas = false;
let _lastPointerClientX = 0;
let _lastPointerClientY = 0;
let _lastHoverRaycastX = -9999;
let _lastHoverRaycastY = -9999;
let _lastHoverCamSig = '';
let _isRunningHoverRaycast = false;

function queueHoverRaycast(clientX, clientY) {
  _pendingHoverX = clientX;
  _pendingHoverY = clientY;
  if (!_hoverRafId) {
    _hoverRafId = requestAnimationFrame(() => {
      _hoverRafId = 0;
      runHoverRaycast(_pendingHoverX, _pendingHoverY);
    });
  }
}

function scheduleHoverAfterCameraSettle() {
  if (_hoverSettleTimer) clearTimeout(_hoverSettleTimer);
  _hoverSettleTimer = setTimeout(() => {
    _hoverSettleTimer = 0;
    if (_pointerInsideCanvas && !_isOrbiting && !_isPointerButtonDown && !_camTransition && !cameraLerpGoal && !targetLerpGoal) {
      queueHoverRaycast(_lastPointerClientX, _lastPointerClientY);
    }
  }, 110);
}
function resetPointerOrbitState({ leftCanvas = false } = {}) {
  _isOrbiting = false;
  _isPointerButtonDown = false;
  pointerDownInfo = null;
  if (_hoverRafId) {
    cancelAnimationFrame(_hoverRafId);
    _hoverRafId = 0;
  }
  if (leftCanvas) {
    _pointerInsideCanvas = false;
    _lastHoverTipKey = null;
    if (typeof updateHoverTooltip === 'function') updateHoverTooltip(0, 0, null);
    if (appMode === 'explore' || hideMode) {
      if (hoveredKey || hoveredMesh || hoveredPinName) {
        clearHover();
        hoveredPinName = null;
        if (typeof updateActivePinVisuals === 'function') updateActivePinVisuals();
      }
      if (renderer?.domElement) renderer.domElement.style.cursor = '';
    }
  }
}
controls.addEventListener('change', () => {
  _lastCameraChangeMs = performance.now();
  requestRender();
});
controls.addEventListener('start', () => {
  _isOrbiting = true;
  if (_hoverSettleTimer) {
    clearTimeout(_hoverSettleTimer);
    _hoverSettleTimer = 0;
  }
  cancelCameraLerp();
});
controls.addEventListener('end', () => {
  resetPointerOrbitState();
  _lastHoverRaycastMs = 0;
  _lastHoverTipKey = null;
  if (typeof needsRender !== 'undefined') needsRender = true;
  if (_pointerInsideCanvas) scheduleHoverAfterCameraSettle();
});
window.addEventListener('pointerdown', (e) => {
  if (e.button === 0 || e.buttons !== 0) _isPointerButtonDown = true;
  if (typeof updateHoverTooltip === 'function') updateHoverTooltip(0, 0, null);
}, { passive: true });
window.addEventListener('pointerup', () => {
  resetPointerOrbitState();
  if (_pointerInsideCanvas) scheduleHoverAfterCameraSettle();
}, { passive: true });
window.addEventListener('pointercancel', () => {
  resetPointerOrbitState();
}, { passive: true });
window.addEventListener('blur', () => {
  resetPointerOrbitState({ leftCanvas: true });
});
renderer.domElement.addEventListener('lostpointercapture', () => {
  resetPointerOrbitState();
  if (_pointerInsideCanvas) scheduleHoverAfterCameraSettle();
}, { passive: true });
renderer.domElement.addEventListener('pointerleave', () => {
  resetPointerOrbitState({ leftCanvas: true });
});
renderer.domElement.addEventListener('pointerdown', cancelCameraLerp, { passive: true });
renderer.domElement.addEventListener('wheel', cancelCameraLerp, { passive: true });
renderer.domElement.addEventListener('touchstart', cancelCameraLerp, { passive: true });

// 3-Point Warm Museum Gallery Lighting Rig + Grazing Cranial-Fossa Relief Shadows
const hemiLight = new THREE.HemisphereLight(0xf5f0e8, 0x0c0a08, 0.50);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xFFF4E4, 2.18);
keyLight.position.set(4.4, 5.4, 6.0);
keyLight.castShadow = true;
const keyShadowRes = IS_TOUCH_DEVICE ? 1024 : 2048;
keyLight.shadow.mapSize.set(keyShadowRes, keyShadowRes);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 16;
keyLight.shadow.camera.left = -2.3;
keyLight.shadow.camera.right = 2.3;
keyLight.shadow.camera.top = 2.3;
keyLight.shadow.camera.bottom = -2.3;
keyLight.shadow.bias = -0.00025;
keyLight.shadow.normalBias = 0.007;
scene.add(keyLight);

// Soft grazing overhead detail light for skull base & middle cranial fossa relief
const fossaLight = new THREE.DirectionalLight(0xfffbeb, 0.85);
fossaLight.position.set(1.4, 6.0, 1.2);
fossaLight.castShadow = true;
const fossaShadowRes = IS_TOUCH_DEVICE ? 512 : 1024;
fossaLight.shadow.mapSize.set(fossaShadowRes, fossaShadowRes);
fossaLight.shadow.camera.near = 1;
fossaLight.shadow.camera.far = 15;
fossaLight.shadow.camera.left = -2.1;
fossaLight.shadow.camera.right = 2.1;
fossaLight.shadow.camera.top = 2.1;
fossaLight.shadow.camera.bottom = -2.1;
fossaLight.shadow.bias = -0.00025;
fossaLight.shadow.normalBias = 0.007;
scene.add(fossaLight);

// Subtle cool fill light lifting dark veins, nerves, and muscles cleanly
const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.68);
fillLight.position.set(-5.2, 0.6, 4.4);
scene.add(fillLight);

// Gentle cool sculptural rim light separating specimen silhouettes from darkened gallery hall
const rimLight = new THREE.DirectionalLight(0xCBD5E1, 1.22);
rimLight.position.set(-3.8, 3.8, -5.8);
scene.add(rimLight);

const backRightRim = new THREE.DirectionalLight(0xCBD5E1, 0.72);
backRightRim.position.set(4.2, 1.6, -5.6);
scene.add(backRightRim);

// Raycaster
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

// State
let appMode = 'explore'; // Always boot into Explore Mode on load
let partsData = {};
const meshMap = new Map();
let skullScale = 1;

let targetKey = null;
let targetItem = null; // { id, kind: 'organ' | 'pin', key, pinName?, category?, system }
let quizSessionActive = false;
let sessionStartMs = 0;
let sessionTimerId = null;
let sessionElapsedText = '00:00';
let sessionLog = [];
let sessionResults = [];
let currentQuestionLoggedIdx = -1;
let currentQuestionAttempts = 0;
let quizGenre = localStorage.getItem(QUIZ_GENRE_STORAGE_KEY) || 'all';
if (!['all', 'bone', 'teeth', 'muscle', 'nerve', 'vessel', 'gland', 'sense'].includes(quizGenre)) quizGenre = 'all';
let includeLandmarksInQuiz = localStorage.getItem(INCLUDE_LANDMARKS_STORAGE_KEY) !== 'false';
if (includeLandmarksCheckbox) includeLandmarksCheckbox.checked = includeLandmarksInQuiz;
const quizTempHiddenKeys = new Set();
const quizGhostKeys = new Set();
let quizTargetPinGroup = null;
let quizTargetPinParent = null;
let isRevealed = false;
let isTransitioning = false;
let transitionTimer = null;
let score = 0;
let streak = 0;
let missedCurrentQuestion = false;
let wrongAttempts = 0;
let best = Number(localStorage.getItem('skull_best_streak') || 0);
bestEl.textContent = best;

let langMode = localStorage.getItem(LANG_STORAGE_KEY) || 'both';
if (!['en', 'la', 'both', 'ru', 'ar', 'es'].includes(langMode)) langMode = 'both';
let uiLang = localStorage.getItem(UI_LANG_STORAGE_KEY) || 'en';
if (!['en', 'ru', 'ar', 'es'].includes(uiLang)) uiLang = 'en';

const UI_STRINGS = { en: {}, es: {}, ru: {}, ar: {} };

function tUI(key) {
  return UI_STRINGS[uiLang]?.[key] || UI_STRINGS.en[key] || key;
}

function tSystemLabel(sysId) {
  return tUI(`sys_${sysId}`) || SYSTEM_CONFIG[sysId]?.label || sysId;
}

function tLandmarkCategoryTitle(catKey, fallbackTitle, entrySystem = 'bone') {
  if (catKey === 'processes') return tUI('catProcesses');
  if (catKey === 'foramina') return tUI('catForamina');
  if (catKey === 'other') {
    if (entrySystem && entrySystem !== 'bone') {
      if (uiLang === 'es') return 'Relaciones y jerarquía';
      if (uiLang === 'ru') return 'Отношения и иерархия';
      if (uiLang === 'ar') return 'العلاقات والتسلسل';
      return 'Relations & Hierarchy';
    }
    return tUI('catOther');
  }
  return fallbackTitle || catKey;
}

function normalizeArabicText(str) {
  return String(str || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

function normalizeSearchText(str) {
  return normalizeArabicText(String(str || '').toLowerCase().replace(/ё/g, 'е'));
}

function extractMuscleInfoFromOtherLines(lines, lang) {
  if (!Array.isArray(lines) || !lines.length) return {};
  const info = {};
  const prefixMap = lang === 'ar'
    ? [
        ['origin', /^المنشأ\s*:\s*(.+)$/],
        ['insertion', /^المرتكز\s*:\s*(.+)$/],
        ['innervation', /^التعصيب\s*:\s*(.+)$/],
        ['action', /^(?:الوظيفة|الفعل|العمل)\s*:\s*(.+)$/]
      ]
    : [
        ['origin', /^Начало\s*:\s*(.+)$/i],
        ['insertion', /^Прикрепление\s*:\s*(.+)$/i],
        ['innervation', /^Иннервация\s*:\s*(.+)$/i],
        ['action', /^(?:Функция|Действие)\s*:\s*(.+)$/i]
      ];
  lines.forEach((line) => {
    if (typeof line !== 'string') return;
    for (const [key, re] of prefixMap) {
      const m = line.match(re);
      if (m && !info[key]) {
        info[key] = m[1].trim();
        break;
      }
    }
  });
  return info;
}

function formatPlacedPinName(name, pinRec = null, entry = null) {
  if (!name) return name;
  if (uiLang === 'ar') {
    if (pinRec?.nameAr) return pinRec.nameAr;
    const raw = String(name);
    const parsedAr = extractMuscleInfoFromOtherLines(entry?.landmarksAr?.other, 'ar');
    const originAr = entry?.muscleInfoAr?.origin?.trim() || parsedAr.origin?.trim() || '';
    const insertionAr = entry?.muscleInfoAr?.insertion?.trim() || parsedAr.insertion?.trim() || '';
    if (/^Origin\b/i.test(raw) && originAr) {
      return `المنشأ: ${originAr.split(/[;؛]/)[0].trim()}`;
    }
    if (/^Insertion\b/i.test(raw) && insertionAr) {
      return `المرتكز: ${insertionAr.split(/[;؛]/)[0].trim()}`;
    }
    return raw
      .replace(/^Origin\b/i, 'المنشأ')
      .replace(/^Insertion\b/i, 'المرتكز');
  }
  if (uiLang !== 'ru') return name;
  if (pinRec?.nameRu) return pinRec.nameRu;
  const raw = String(name);
  const parsedRu = extractMuscleInfoFromOtherLines(entry?.landmarksRu?.other, 'ru');
  const originRu = entry?.muscleInfoRu?.origin?.trim() || parsedRu.origin?.trim() || '';
  const insertionRu = entry?.muscleInfoRu?.insertion?.trim() || parsedRu.insertion?.trim() || '';
  if (/^Origin\b/i.test(raw) && originRu) {
    return `Начало: ${originRu.split(';')[0].trim()}`;
  }
  if (/^Insertion\b/i.test(raw) && insertionRu) {
    return `Прикрепление: ${insertionRu.split(';')[0].trim()}`;
  }
  return raw
    .replace(/^Origin\b/i, 'Начало')
    .replace(/^Insertion\b/i, 'Прикрепление');
}

function getLocalizedField(entry, fieldName) {
  if (!entry) return '';
  if (uiLang === 'ar') {
    const arKey = `${fieldName}Ar`;
    if (entry[arKey]) return entry[arKey];
    if (fieldName === 'description' && entry.summaryAr) return entry.summaryAr;
    if (fieldName === 'summary' && entry.descriptionAr) return entry.descriptionAr;
  }
  if (uiLang === 'ru') {
    const ruKey = `${fieldName}Ru`;
    if (entry[ruKey]) return entry[ruKey];
    if (fieldName === 'description' && entry.summaryRu) return entry.summaryRu;
    if (fieldName === 'summary' && entry.descriptionRu) return entry.descriptionRu;
  }
  if (uiLang === 'es') {
    const esKey = `${fieldName}Es`;
    if (entry[esKey]) return entry[esKey];
    if (fieldName === 'description' && entry.summaryEs) return entry.summaryEs;
    if (fieldName === 'summary' && entry.descriptionEs) return entry.descriptionEs;
  }
  return entry[fieldName] || entry.summary || entry.description || '';
}

function getLocalizedMuscleField(entry, fieldKey) {
  if (!entry) return '';
  if (uiLang === 'ar') {
    if (entry.muscleInfoAr?.[fieldKey]) return entry.muscleInfoAr[fieldKey];
    const parsedAr = extractMuscleInfoFromOtherLines(entry.landmarksAr?.other, 'ar');
    if (parsedAr[fieldKey]) return parsedAr[fieldKey];
  }
  if (uiLang === 'ru') {
    if (entry.muscleInfoRu?.[fieldKey]) return entry.muscleInfoRu[fieldKey];
    const parsedRu = extractMuscleInfoFromOtherLines(entry.landmarksRu?.other, 'ru');
    if (parsedRu[fieldKey]) return parsedRu[fieldKey];
  }
  if (uiLang === 'es') {
    if (entry.muscleInfoEs?.[fieldKey]) return entry.muscleInfoEs[fieldKey];
    const parsedEs = extractMuscleInfoFromOtherLines(entry.landmarksEs?.other, 'es');
    if (parsedEs[fieldKey]) return parsedEs[fieldKey];
  }
  return entry.muscleInfo?.[fieldKey] || '';
}

let boneStats = loadJSONStorage(STATS_STORAGE_KEY, {});
let missedItems = loadJSONStorage(MISSED_ITEMS_STORAGE_KEY, {});
let flaggedItems = loadJSONStorage(FLAGGED_ITEMS_STORAGE_KEY, {});
let quizInteractionMode = localStorage.getItem(QUIZ_SUBMODE_STORAGE_KEY) || 'type'; // 'type' | 'mc' | 'find'
let activeExtraQuizMode = null; // 'lang_bridge' | 'hierarchy' | 'clinical' | 'weak_spots' | 'neurovascular' | 'articulations' | null
let _dedicatedSessionMode = null; // 'bone_landmarks' | 'muscle_attachments' | null
let _boneLandmarkViewMode = 'body'; // 'isolated' | 'body' (defaults to 'On the Body')

// Single source of truth for all 8 Quiz Modes + shared question types.
// All quiz lifecycle handlers consult getActiveQuizRules() instead of scattered if/else checks.
const QUIZ_MODE_RULES = Object.freeze({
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
  // Shared question-type overlays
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

function getActiveQuizRules(item = targetItem) {
  const modeKey = activeExtraQuizMode || _dedicatedSessionMode || null;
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
  if (typeof quizInteractionMode === 'string' && quizInteractionMode === 'find') {
    Object.assign(base, QUIZ_MODE_RULES.findOnModel);
  }
  return base;
}

function syncQuizToolButtonsUI(rules = getActiveQuizRules(targetItem)) {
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
if (!['type', 'mc', 'find'].includes(quizInteractionMode)) quizInteractionMode = 'type';
let reviewMissedOnly = false;
let flaggedOnlyMode = false;
let revealedLetterCount = 0;
let savedPins = loadJSONStorage(PINS_STORAGE_KEY, {});
let savedActions = loadJSONStorage(ACTIONS_STORAGE_KEY, {});
const savedLayers = loadJSONStorage(LAYERS_STORAGE_KEY, {});
const layerVisibility = {
  bone: savedLayers.bone !== undefined ? Boolean(savedLayers.bone) : true,
  teeth: savedLayers.teeth !== undefined ? Boolean(savedLayers.teeth) : true,
  muscle: savedLayers.muscle !== undefined ? Boolean(savedLayers.muscle) : true,
  nerve: savedLayers.nerve !== undefined ? Boolean(savedLayers.nerve) : true,
  vessel: savedLayers.vessel !== undefined ? Boolean(savedLayers.vessel) : true,
  gland: savedLayers.gland !== undefined ? Boolean(savedLayers.gland) : true,
  sense: savedLayers.sense !== undefined ? Boolean(savedLayers.sense) : true,
  digestive: true,
  respiratory: true,
  urinary: true,
  reproductive: true,
  endocrine: true,
  lymphatic: true,
  cardiovascular: true
};
const storedBoneOpacity = Number(localStorage.getItem(BONE_OPACITY_STORAGE_KEY));
let boneOpacity = Number.isFinite(storedBoneOpacity) && storedBoneOpacity >= 0.08 && storedBoneOpacity <= 1
  ? storedBoneOpacity
  : 1;

// Explore Mode & Dissection state
let hideMode = false;
const hiddenKeys = new Set();
const hiddenByUserSet = new Set(); // THREE.Mesh instances hidden directly by user (always wins)
const hiddenMeshStack = [];
// Visual state flags
const pulseHighlightKeys = new Set(); // keys with active 4s pulse highlight
let _budgetedGhostMat = null;
const _budgetedContextMeshes = new Map(); // mesh -> { wasHiddenByWindow, renderOrder }
let _budgetedContextKeySig = '';
const _budgetedContextActiveKeys = new Set(); // blockers hidden by active context window
const _budgetedContextTargetKeys = new Set(); // target/kept organs kept opaque in active context window
const _budgetedContextFadedKeys = new Set();  // meshes faded by active context window
let _budgetedContextLock = false;
function isWindowActive() {
  return Boolean(
    (_budgetedContextLock || _budgetedContextMeshes.size > 0) &&
    (_budgetedContextTargetKeys.size > 0 || _budgetedContextActiveKeys.size > 0 || _budgetedContextFadedKeys.size > 0)
  );
}
// Pooled base materials shared across unmodified meshes by layer/type
const BASE_MATERIAL_POOL = new Map();
const BONE_GHOST_MATERIAL_POOL = new Map();
const _FASCIA_POOL_RX = /\b(fascia|aponeurosis|retinaculum|tendon\s+sheath|ligament|membrane|dura|periosteum)\b/i;

function getBaseMaterialType(sysId, entry, key = '') {
  if (sysId === 'bone' || sysId === 'teeth') return 'bone';
  if (sysId === 'vessel') return entry?.subtype === 'vein' ? 'vein' : 'artery';
  if (sysId === 'nerve') return 'nerve';
  const label = `${key || ''} ${entry?.answers?.en?.[0] || ''}`;
  if (entry?.subtype === 'fascia' || _FASCIA_POOL_RX.test(label)) return 'fascia';
  if (sysId === 'muscle') return 'muscle';
  return 'organ';
}

function getPooledBaseMaterial(sysId, entry, key, baseColor) {
  const matType = getBaseMaterialType(sysId, entry, key);
  const isCornea = entry?.subtype === 'eye-cornea';
  const poolKey = `${matType}|${sysId}|${baseColor}|${isCornea ? 'cornea' : 'opaque'}`;
  const existing = BASE_MATERIAL_POOL.get(poolKey);
  if (existing) return existing;

  const cfg = SYSTEM_CONFIG[sysId] || SYSTEM_CONFIG.bone;
  const needsPhysical = isCornea || sysId === 'teeth' || matType === 'artery' || matType === 'vein' || matType === 'organ';
  const matOptions = {
    color: baseColor,
    roughness: cfg.roughness,
    metalness: cfg.metalness,
    flatShading: false,
    side: THREE.DoubleSide
  };
  if (needsPhysical) {
    matOptions.clearcoat = cfg.clearcoat ?? 0;
    matOptions.clearcoatRoughness = cfg.clearcoatRoughness ?? 0.4;
  }
  // Reserve MeshPhysicalMaterial for glossy/transmissive surfaces (cornea, teeth enamel, wet vessels/organs);
  // use lighter MeshStandardMaterial for matte bone, muscle, nerve, and fascia pools.
  if (isCornea) {
    matOptions.roughness = 0.08;
    matOptions.metalness = 0.02;
    matOptions.clearcoat = 0.85;
    matOptions.clearcoatRoughness = 0.08;
    matOptions.transparent = true;
    matOptions.opacity = 0.34;
    matOptions.depthWrite = false;
  } else if (matType === 'artery' || matType === 'vein') {
    matOptions.roughness = 0.24;
    matOptions.metalness = 0.05;
    matOptions.clearcoat = 0.45;
    matOptions.clearcoatRoughness = 0.18;
  } else if (matType === 'organ') {
    matOptions.roughness = 0.28;
    matOptions.metalness = 0.04;
    matOptions.clearcoat = 0.38;
    matOptions.clearcoatRoughness = 0.22;
  } else if (matType === 'muscle') {
    matOptions.roughness = 0.52;
    matOptions.metalness = 0.04;
  } else if (matType === 'nerve') {
    matOptions.roughness = 0.36;
    matOptions.metalness = 0.04;
  } else if (matType === 'fascia') {
    matOptions.roughness = 0.68;
    matOptions.metalness = 0.03;
  } else if (matType === 'bone') {
    if (sysId === 'teeth') {
      matOptions.roughness = 0.22;
      matOptions.metalness = 0.04;
      matOptions.clearcoat = 0.50;
      matOptions.clearcoatRoughness = 0.16;
    } else {
      matOptions.roughness = 0.64;
      matOptions.metalness = 0.04;
    }
  }
  const mat = needsPhysical
    ? new THREE.MeshPhysicalMaterial(matOptions)
    : new THREE.MeshStandardMaterial(matOptions);
  mat.userData.__isSharedBaseMat = true;
  mat.userData.__poolType = matType;
  BASE_MATERIAL_POOL.set(poolKey, mat);
  return mat;
}

function getPooledGhostBoneMaterial(mesh, opacity) {
  const baseColor = mesh?.userData?.baseColor ?? BASE_COLOR;
  const poolKey = `bone-ghost|${baseColor}`;
  let mat = BONE_GHOST_MATERIAL_POOL.get(poolKey);
  const nextDepthWrite = opacity >= 0.85;
  if (!mat) {
    const src = mesh?.userData?.baseMaterial;
    if (!src) return null;
    mat = src.clone();
    mat.userData = { ...(src.userData || {}), __isSharedBaseMat: true, __isSharedGhostBoneMat: true, __poolType: 'bone' };
    mat.transparent = true;
    mat.depthWrite = nextDepthWrite;
    mat.opacity = opacity;
    mat.emissive?.setHex(0x000000);
    mat.emissiveIntensity = 0;
    mat.needsUpdate = true;
    BONE_GHOST_MATERIAL_POOL.set(poolKey, mat);
    return mat;
  }
  const shaderChanged = mat.transparent !== true || mat.depthWrite !== nextDepthWrite;
  mat.transparent = true;
  mat.depthWrite = nextDepthWrite;
  mat.opacity = opacity;
  if (shaderChanged) mat.needsUpdate = true;
  return mat;
}

function ensureClonedMaterial(mesh, { fromBase = false } = {}) {
  if (!mesh || !mesh.material) return null;
  if (_budgetedGhostMat && mesh.material === _budgetedGhostMat) return null;
  if (!mesh.userData) mesh.userData = {};
  if (!mesh.userData.isClonedMat || mesh.material.userData?.__isSharedBaseMat) {
    const src = (fromBase && mesh.userData.baseMaterial) ? mesh.userData.baseMaterial : mesh.material;
    const cloned = src.clone();
    cloned.userData = { ...(src.userData || {}), __isSharedBaseMat: false, __isSharedGhostBoneMat: false };
    mesh.material = cloned;
    mesh.userData.isClonedMat = true;
  }
  return mesh.material;
}

function releaseClonedMaterial(mesh, targetSharedMat = mesh?.userData?.baseMaterial) {
  if (!mesh || !targetSharedMat) return;
  const oldMat = mesh.material;
  if (oldMat !== targetSharedMat) {
    mesh.material = targetSharedMat;
    if (mesh.userData) mesh.userData.isClonedMat = false;
    if (oldMat && !oldMat.userData?.__isSharedBaseMat && oldMat !== _budgetedGhostMat && typeof oldMat.dispose === 'function') {
      oldMat.dispose();
    }
  } else if (mesh.userData) {
    mesh.userData.isClonedMat = false;
  }
}

let searchFocusState = null; // { targetKey, isPinFocus, neighborKeys: Set, tempUnhidden: Set }
let searchIndex = [];
var globalSearchPrevRegions = null;
var activeSurgicalClipBox = null;
var surgicalClipPlanes = [];
var surgicalClippedMaterials = new Map();
var activeCourseTraceKey = null;
var activeCourseTraceKeys = new Set();
var activeCourseTraceTargetKeys = new Set();
var courseTracePrevGroupVis = null;
var tempCourseOverlayGroup = null;
var tempGhostBodyGroup = null;
var tempGhostBodyPromise = null;
var tempGhostMeshByKey = new Map();

const BLENDER_HELPER_SUFFIX_RX = /\.(j|t|i|s)(?:_\d+)?$/i;
const BLENDER_HELPER_NAME_RX = /\b(coronal|sagittal|transverse|horizontal|median|longitudinal|oblique)\s+planes?\b|\b(reference\s+lines?|general\s+terms?|planes?\s+of|axes\s+of|surface\s+lines?|diagram\s+frame|background|bg\s*plane|grid|fibrous\s+joints?|joints?\s+of\s+skull|endocrine\s+glands?|hairs)\b|^(arterial|venous|skeletal|muscular|nervous|digestive|respiratory|urinary|reproductive|endocrine|lymphatic|cardiovascular|integumentary|articular|fascial)\s+system\b|^(regions|joints|divisions|general)\s+of\b|^cranium$/i;
// Three.js GLTFLoader strips the dot from Blender ".g" group/label nodes (e.g. "Fasciae of abdomen.g" -> "Fasciae of abdomeng", "Cervical_plexus.g" -> "Cervical_plexusg")
const BLENDER_FLATTENED_G_HELPER_RX = /(?:^|[\s_-])(?:fasciae?|system|bones|muscles|arteries|veins|nerves|nodes|glands|organs|joints|bursae|ligaments|regions|cavities|planes|lines|terms|sheaths|spaces|triangles|compartments|teeth|lungs|limbs|abdomen|head|neck|thorax|pelvis|upper\s+limb|lower\s+limb|forearm|thigh|cervical\s+fasciae|fasciae\s+of\s+[a-z\s]+|[a-z]+plexus)g$/i;
const REAL_G_ENDING_WORDS_RX = /(?:^|[\s_-])(?:lung|ring|sling|wing|leg|diaphragm|mening|ganglion)$/i;
const REAL_ING_ANATOMY_RX = /(?:^|[\s_-])(?:opening|lining|covering|crossing|folding|string)$/i;

function isFlattenedGHelperName(rawName) {
  const raw = String(rawName || '').trim();
  if (!raw) return false;
  // Explicit Blender ".g" group/label suffix (even on words like "Lung.g")
  if (/\.g(?:_\d+)?$/i.test(raw)) return true;
  const s = raw.replace(/[_]+/g, ' ').trim();
  if (!s) return false;
  // Trailing standalone " g" (e.g. "Name_g") or flattened fascia/known helper "*g"
  if (/\sg$/i.test(s)) return true;
  if (/^fascia.*g$/i.test(s)) return true;
  if (BLENDER_FLATTENED_G_HELPER_RX.test(s)) return true;
  // Broadly catch any remaining flattened Z-Anatomy trailing-"g" group/label helper
  // while preserving real anatomical words ending in "g"
  if (/[a-z]g$/i.test(s)) {
    if (REAL_G_ENDING_WORDS_RX.test(s)) return false;
    if (REAL_ING_ANATOMY_RX.test(s)) return false;
    return true;
  }
  return false;
}

function isBlenderHelperMesh(obj) {
  if (!obj) return true;
  const rawName = obj.name || '';
  const nm = rawName.replace(/[_]+/g, ' ').trim();
  if (rawName) {
    if (isFlattenedGHelperName(rawName)) return true;
    if (BLENDER_HELPER_SUFFIX_RX.test(rawName)) return true;
    if (BLENDER_HELPER_NAME_RX.test(nm)) return true;
    if (/\.(t|j|i|s)\b/i.test(rawName) && !/\.(l|r)$/i.test(rawName)) return true;
  }
  // Check immediate parent ONLY for non-anatomy label/text/marker suffixes (NOT ".g" system groups!)
  const pRaw = obj.parent?.name || '';
  const pName = pRaw.replace(/[_]+/g, ' ').trim();
  if (pRaw && !pRaw.endsWith('.g')) {
    if (BLENDER_HELPER_SUFFIX_RX.test(pRaw)) return true;
    if (BLENDER_HELPER_NAME_RX.test(pName)) return true;
  }
  // Skip giant flat diagram/background planes (tiny thickness along 1 axis, huge span on another)
  if (obj.isMesh && obj.geometry) {
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    const bb = obj.geometry.boundingBox;
    if (bb && !bb.isEmpty()) {
      const dx = bb.max.x - bb.min.x;
      const dy = bb.max.y - bb.min.y;
      const dz = bb.max.z - bb.min.z;
      const maxD = Math.max(dx, dy, dz);
      const minD = Math.min(dx, dy, dz);
      if (maxD > 0.8 && minD < 0.002) return true;
    }
  }
  return false;
}

// Keep the merged __ghost_shell_merged__ group cached (hidden) instead of disposing & re-merging
// every time ghost/region/course mode toggles (eliminates 260-980ms filter+merge stalls).
function clearTempGhostBody({ dispose = false } = {}) {
  if (!tempGhostBodyGroup) return;
  if (!dispose) {
    tempGhostBodyGroup.visible = false;
    tempGhostBodyGroup.traverse((c) => {
      if (!c.isMesh) return;
      if (c.userData?.isGhostShellMesh) {
        c.visible = false;
      } else {
        c.visible = false;
        if (c.userData?.ghostBaseMat && c.material !== c.userData.ghostBaseMat) {
          c.material = c.userData.ghostBaseMat;
        }
      }
    });
    return;
  }
  tempGhostMeshByKey.clear();
  _wholeBodyCourseCandidatesLoaded = false;
  if (tempGhostBodyGroup.parent) tempGhostBodyGroup.parent.remove(tempGhostBodyGroup);
  tempGhostBodyGroup.traverse((c) => {
    if (c.isMesh) {
      if (c.userData?.__isTempGhostGeo && c.geometry) {
        c.geometry.dispose?.();
      }
      if (c.material && c.material.userData?.__isTempGhostMat) {
        c.material.dispose?.();
      }
    }
  });
  tempGhostBodyGroup = null;
}

let cachedGhostBodyGltf = null;
let ghostBodyLoadPromise = null;
let cachedPrebakedGhostShellGltf = null;
let prebakedGhostShellLoadPromise = null;
let prebakedGhostShellUnavailable = false;

function loadPrebakedGhostShellGLBOnce() {
  if (cachedPrebakedGhostShellGltf) return Promise.resolve(cachedPrebakedGhostShellGltf);
  if (prebakedGhostShellUnavailable) return Promise.resolve(null);
  if (prebakedGhostShellLoadPromise) return prebakedGhostShellLoadPromise;

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);

  prebakedGhostShellLoadPromise = new Promise((resolve) => {
    loader.load(
      './models/ghost_shell_merged.glb',
      (gltf) => {
        cachedPrebakedGhostShellGltf = gltf;
        dracoLoader.dispose();
        resolve(gltf);
      },
      undefined,
      () => {
        prebakedGhostShellUnavailable = true;
        dracoLoader.dispose();
        prebakedGhostShellLoadPromise = null;
        resolve(null);
      }
    );
  });
  return prebakedGhostShellLoadPromise;
}

function loadGhostBodyGLBOnce() {
  if (cachedGhostBodyGltf) return Promise.resolve(cachedGhostBodyGltf);
  if (ghostBodyLoadPromise) return ghostBodyLoadPromise;

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);

  ghostBodyLoadPromise = new Promise((resolve, reject) => {
    loader.load(
      './models/ghost_body.glb',
      (gltf) => {
        cachedGhostBodyGltf = gltf;
        dracoLoader.dispose();
        resolve(gltf);
      },
      undefined,
      (err) => {
        dracoLoader.dispose();
        ghostBodyLoadPromise = null;
        reject(err);
      }
    );
  });
  return ghostBodyLoadPromise;
}

async function ensureTempGhostBody() {
  if (tempGhostBodyGroup) {
    const abdOpen = typeof abdomenGridActive === 'boolean' && abdomenGridActive;
    for (let p = tempGhostBodyGroup; p; p = p.parent) p.visible = true;
    tempGhostBodyGroup.traverse((c) => {
      if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = !abdOpen;
    });
    return tempGhostBodyGroup;
  }
  if (tempGhostBodyPromise) return tempGhostBodyPromise;
  if (typeof skullModels === 'undefined' || !skullModels) return null;
  const isFullBodyActive = typeof INDIVIDUAL_REGIONS !== 'undefined' && INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r));

  tempGhostBodyPromise = (async () => {
    const yieldFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    console.time('[Perf:Ghost] total');
    const group = new THREE.Group();
    group.name = '__temp_ghost_body__';

    // Single shared unlit MeshBasicMaterial applied to the merged ghost silhouette mesh
    // Darkened slate tone to match the subtle HD ghost silhouette
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.FrontSide,
      clippingPlanes: []
    });
    ghostMat.userData = { __isTempGhostMat: true };

    // 0. Fast path: load pre-baked single-mesh ./models/ghost_shell_merged.glb if present
    //    (falls back cleanly to runtime filter + mergeGeometries() on 404 or parse failure)
    const prebakedGltf = await loadPrebakedGhostShellGLBOnce();
    let prebakedMesh = null;
    if (prebakedGltf?.scene) {
      prebakedGltf.scene.traverse((c) => {
        if (!prebakedMesh && c.isMesh && c.geometry?.attributes?.position) {
          prebakedMesh = c;
        }
      });
    }
    if (prebakedMesh) {
      const mergedGeo = prebakedMesh.geometry;
      if (!mergedGeo.boundingSphere) mergedGeo.computeBoundingSphere();
      const mergedShell = new THREE.Mesh(mergedGeo, ghostMat);
      mergedShell.name = '__ghost_shell_merged__';
      mergedShell.userData = { isGhostShellMesh: true, __isTempGhostGeo: true, ghostBaseMat: ghostMat };
      mergedShell.castShadow = false;
      mergedShell.receiveShadow = false;
      mergedShell.frustumCulled = true;
      mergedShell.matrixAutoUpdate = false;
      mergedShell.updateMatrix();
      mergedShell.renderOrder = 1;
      mergedShell.visible = !(typeof abdomenGridActive === 'boolean' && abdomenGridActive);
      group.add(mergedShell);
      console.log('[GhostShell:prebaked]', { loaded: true });
    }

    // 1. Fallback: load, filter out non-anatomy helpers/planes/label plates, and merge ./models/ghost_body.glb into 1 draw call
    let ghostGltf = null;
    if (group.children.length === 0) {
      console.time('[Perf:Ghost] load');
      try {
        ghostGltf = await loadGhostBodyGLBOnce();
      } catch (err) {
        console.warn('Could not load ./models/ghost_body.glb:', err);
      }
      console.timeEnd('[Perf:Ghost] load');
      await yieldFrame();
    }
    if (ghostGltf?.scene) {
      console.time('[Perf:Ghost] filter');
      const GHOST_GLB_HELPER_RX = /(?:^|[\s_.-])(text|label|font|annotation|note|curve|arrow|line|plane|grid|ref|reference|box|cube|widget|pin|helper|frame|diagram|backdrop|background|cross\s*section|bezier|take\s*a\s*picture|how\s*to|movements?|directions?)(?:$|[\s_.-])|^\?/i;
      const keptGeos = [];
      let skippedHelpers = 0;
      const _tmpBox = new THREE.Box3();
      const _tmpSize = new THREE.Vector3();

      // Build raw glTF node/ancestor/material/primitiveModes whitelist (same exact pipeline as loadGLBHeadNeck)
      const gJson = ghostGltf.parser?.json || {};
      const gNodes = gJson.nodes || [];
      const gMeshes = gJson.meshes || [];
      const gMaterials = gJson.materials || [];
      const gParentIdx = new Map();
      gNodes.forEach((n, idx) => {
        if (Array.isArray(n.children)) {
          n.children.forEach((ci) => gParentIdx.set(ci, idx));
        }
      });
      const getGAncestors = (nodeIdx) => {
        const chain = [];
        let cur = nodeIdx;
        while (gParentIdx.has(cur)) {
          cur = gParentIdx.get(cur);
          if (gNodes[cur]?.name) chain.push(gNodes[cur].name);
        }
        return chain;
      };

      const gSceneObjs = new Set();
      ghostGltf.scene.updateMatrixWorld(true);
      ghostGltf.scene.traverse((o) => gSceneObjs.add(o));
      const gNodeObjs = ghostGltf.parser && gNodes.length > 0
        ? await Promise.all(gNodes.map((_, i) => ghostGltf.parser.getDependency('node', i).catch(() => null)))
        : [];
      const gNodeObjSet = new Set(gNodeObjs.filter(Boolean));

      const processGhostMesh = (rawName, ancestors, obj) => {
        if (!obj || !obj.isMesh || !obj.geometry || !obj.geometry.attributes?.position) return;
        const ancHasHelper = ancestors.some((a) => !String(a).endsWith('.g') && GHOST_GLB_HELPER_RX.test(String(a)));
        if (isBlenderHelperMesh(obj) || GHOST_GLB_HELPER_RX.test(rawName) || ancHasHelper) {
          skippedHelpers++;
          return;
        }
        const posCount = obj.geometry.attributes.position.count;
        if (posCount < 3) {
          skippedHelpers++;
          return;
        }

        // Clone geometry, convert to non-indexed, strip unused attributes (keep position & normal)
        let geom = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
        Object.keys(geom.attributes).forEach((attrName) => {
          if (attrName !== 'position' && attrName !== 'normal') {
            geom.deleteAttribute(attrName);
          }
        });
        if (!geom.attributes.normal) {
          geom.computeVertexNormals();
        }
        geom.applyMatrix4(obj.matrixWorld);

        // Skip flat label/reference plates and tiny degenerate floating flecks
        geom.computeBoundingBox();
        if (!geom.boundingBox || geom.boundingBox.isEmpty()) {
          geom.dispose();
          skippedHelpers++;
          return;
        }
        _tmpBox.copy(geom.boundingBox).getSize(_tmpSize);
        const maxD = Math.max(_tmpSize.x, _tmpSize.y, _tmpSize.z);
        const minD = Math.min(_tmpSize.x, _tmpSize.y, _tmpSize.z);
        if ((maxD > 0.15 && minD / maxD < 0.02) || minD < 0.0015 || maxD < 0.008) {
          geom.dispose();
          skippedHelpers++;
          return;
        }

        // Fix triangle winding on mirrored right-side Z-Anatomy meshes so FrontSide renders left & right cleanly
        if (obj.matrixWorld.determinant() < 0) {
          const pos = geom.attributes.position;
          const arr = pos.array;
          for (let i = 0; i + 8 < arr.length; i += 9) {
            const x1 = arr[i + 3], y1 = arr[i + 4], z1 = arr[i + 5];
            arr[i + 3] = arr[i + 6]; arr[i + 4] = arr[i + 7]; arr[i + 5] = arr[i + 8];
            arr[i + 6] = x1; arr[i + 7] = y1; arr[i + 8] = z1;
          }
          pos.needsUpdate = true;
          if (geom.attributes.normal) {
            const nrm = geom.attributes.normal;
            const narr = nrm.array;
            for (let i = 0; i + 8 < narr.length; i += 9) {
              const x1 = narr[i + 3], y1 = narr[i + 4], z1 = narr[i + 5];
              narr[i + 3] = narr[i + 6]; narr[i + 4] = narr[i + 7]; narr[i + 5] = narr[i + 8];
              narr[i + 6] = x1; narr[i + 7] = y1; narr[i + 8] = z1;
            }
            nrm.needsUpdate = true;
          }
        }

        keptGeos.push(geom);
      };

      const savedRegionsG = Array.from(activeRegions);
      if (typeof INDIVIDUAL_REGIONS !== 'undefined') {
        INDIVIDUAL_REGIONS.forEach((r) => activeRegions.add(r));
      }
      try {
        if (gNodeObjs.length > 0 && typeof classifyZAnatomyNode === 'function') {
          gNodeObjs.forEach((obj, nodeIdx) => {
            if (!obj || !gSceneObjs.has(obj)) return;
            const nodeDef = gNodes[nodeIdx];
            if (!nodeDef || nodeDef.mesh === undefined) return;
            const rawName = (nodeDef.name || obj.name || '').trim();
            const ancestors = getGAncestors(nodeIdx);
            const meshDef = gMeshes[nodeDef.mesh];
            const prims = meshDef?.primitives || [];
            const materialNames = prims.map((p) => (p.material !== undefined ? (gMaterials[p.material]?.name || 'NONE') : 'NONE'));
            const primitiveModes = prims.map((p) => (p.mode !== undefined ? p.mode : 4));
            const decision = classifyZAnatomyNode(rawName, ancestors, materialNames, primitiveModes);
            if (!decision || !decision.keep) {
              skippedHelpers++;
              return;
            }
            const primMeshes = obj.isMesh
              ? [obj]
              : obj.children.filter((c) => c.isMesh && !gNodeObjSet.has(c));
            primMeshes.forEach((pm) => processGhostMesh(rawName, ancestors, pm));
          });
        } else {
          ghostGltf.scene.traverse((obj) => {
            if (!obj || !obj.isMesh) return;
            const ancestors = [];
            let p = obj.parent;
            while (p && p !== ghostGltf.scene) {
              if (p.name) ancestors.push(p.name);
              p = p.parent;
            }
            processGhostMesh(obj.name || '', ancestors, obj);
          });
        }
      } finally {
        activeRegions.clear();
        savedRegionsG.forEach((r) => activeRegions.add(r));
      }
      console.timeEnd('[Perf:Ghost] filter');
      await yieldFrame();

      console.time('[Perf:Ghost] merge');
      if (keptGeos.length > 0 && typeof mergeGeometries === 'function') {
        const mergedGeo = keptGeos.length === 1 ? keptGeos[0] : mergeGeometries(keptGeos, false);
        if (keptGeos.length > 1) {
          keptGeos.forEach((g) => g.dispose());
        }
        if (mergedGeo) {
          mergedGeo.computeBoundingSphere();
          const mergedShell = new THREE.Mesh(mergedGeo, ghostMat);
          mergedShell.name = '__ghost_shell_merged__';
          mergedShell.userData = { isGhostShellMesh: true, __isTempGhostGeo: true, ghostBaseMat: ghostMat };
          mergedShell.castShadow = false;
          mergedShell.receiveShadow = false;
          mergedShell.frustumCulled = true;
          mergedShell.matrixAutoUpdate = false;
          mergedShell.updateMatrix();
          mergedShell.renderOrder = 1;
          mergedShell.visible = !(typeof abdomenGridActive === 'boolean' && abdomenGridActive);
          group.add(mergedShell);
        } else {
          keptGeos.forEach((g) => g.dispose());
        }
      } else {
        keptGeos.forEach((g) => g.dispose());
      }
      console.timeEnd('[Perf:Ghost] merge');
      console.log('[GhostShell:filter]', { keptParts: keptGeos.length, skippedHelpers });
      await yieldFrame();
    }

    // Cross-region whole_body_draco.glb course candidates are now lazy-loaded inside
    // ensureWholeBodyCourseCandidates() when traceFullCourse() is actually invoked.
    if (group.children.length === 0) {
      ghostMat.dispose?.();
      return null;
    }
    skullModels.add(group);
    // Keep group hidden until the caller hides full meshMap meshes, preventing a
    // double-draw transition frame (e.g. 1679 calls / 5.91M tris in clip -> ghost+clip).
    group.visible = false;
    group.matrixAutoUpdate = false;
    group.updateMatrix();
    group.updateMatrixWorld(true);
    tempGhostBodyGroup = group;
    let ghostMeshCount = 0;
    group.traverse((c) => { if (c.isMesh && c.visible) ghostMeshCount++; });
    console.log('[GhostShell:mount]', {
      ghostMeshCount,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries
    });
    console.timeEnd('[Perf:Ghost] total');
    return group;
  })();

  try {
    return await tempGhostBodyPromise;
  } finally {
    tempGhostBodyPromise = null;
  }
}
let activeViewPreset = null;
let sliceAxis = 'off'; // 'off' | 'x' | 'y' | 'z'
let sliceFlip = 1; // 1 | -1
let slicePercent = 50;
const slicePlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
let sceneWorldBounds = new THREE.Box3(new THREE.Vector3(-1.8, -2.2, -1.8), new THREE.Vector3(1.8, 2.2, 1.8));
let explodeT = 0;
let explodeGridMaxExtent = 3.2;
let selectedExploreKey = null;
let selectedSubSurface = null;
let isolatedKey = null;
let fadeOthersKey = null;
let multiSelectMode = false;
const selectedExploreKeys = new Set();
const isolatedKeys = new Set();
let showNervesWhenIsolated = true;
let hoveredKey = null;
let hoveredMesh = null;
let hoveredPinName = null;
let pointerDownInfo = null;
const activePointerIds = new Set();
let multiTouchGestureActive = false;
const TAP_DRAG_THRESHOLD_PX = 6;
const isMobileNarrow = () => window.innerWidth <= 768;
let lastMobilePinScaleState = isMobileNarrow();
const storedPinDisplayMode = localStorage.getItem(PIN_MODE_STORAGE_KEY);
let pinDisplayMode = storedPinDisplayMode || (isMobileNarrow() ? 'dots' : 'labels'); // 'hide' | 'dots' | 'labels'
if (!['hide', 'dots', 'labels'].includes(pinDisplayMode)) pinDisplayMode = isMobileNarrow() ? 'dots' : 'labels';
let editPinsMode = false;
let editSessionSnapshot = null;
let mirrorToPair = true;
let activeLandmarkName = null;
let selectedMusclePinType = 'origin'; // 'origin' | 'insertion' | 'other'
let calibrationStatusMsg = 'Click directly on the 3D bone to place a pin.';

// Active 3D pin objects & muscle action arrow
let activePinGroup = null;
let activePinParent = null;
let activePinEntries = []; // [{ name, category, mesh, labelObj, labelEl }]
let activeActionLabelEl = null;
let activeActionLabelObj = null;
let activeActionLabelParent = null;
let skullCenterInModels = new THREE.Vector3(0, 0, 0);

// Hint shuffler state
let hintQueue = [];
let hintPos = 0;
let lastHintIdx = -1;

// Dynamic Theme / 3D Colors
const BASE_COLOR = 0xe8dfd1;
const GHOST_COLOR = 0x94a3b8;
const CORRECT_COLOR = 0x4ade80;
const CORRECT_EMISSIVE = 0x16a34a;

let highlightColorHex = 0x38bdf8;
let highlightEmissiveHex = 0x0284c7;
let hoverColorHex = 0xbae6fd;

const PIN_CATEGORY_COLORS = {
  processes: 0x34d399,
  foramina: 0xfb7185,
  other: 0xfbbf24,
  origin: 0xef4444,
  insertion: 0x3b82f6
};
const ACTION_ARROW_COLOR = 0xfacc15;
const ACTION_ARROW_EMISSIVE = 0xd97706;

const LANDMARK_CATEGORIES = [
  { key: 'processes', title: 'Processes' },
  { key: 'foramina', title: 'Foramina & Canals' },
  { key: 'other', title: 'Tuberosities, Fossae & Sutures' }
];

// 2. Theme Management
let currentTheme = {
  ...THEME_PRESETS['dark-blue'],
  ...loadJSONStorage(THEME_STORAGE_KEY, {})
};

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function mixHex(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t
  );
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function getContrastingText(bgHex) {
  return relativeLuminance(bgHex) > 0.42 ? '#0f172a' : '#ffffff';
}

function detectMatchingPreset(theme) {
  for (const [name, preset] of Object.entries(THEME_PRESETS)) {
    const matches = Object.keys(preset).every(
      (k) => (theme[k] || '').toLowerCase() === preset[k].toLowerCase()
    );
    if (matches) return name;
  }
  return null;
}

const APPEARANCE_MODE_STORAGE_KEY = 'skull_appearance_mode';
const ACCENT_SCHEME_STORAGE_KEY = 'skull_accent_scheme';
const ACCENT_SCHEMES = {
  brass: { accent: '#C8B58A', lightAccent: '#7A6238', highlightBone: '#d8c7a0', lightHighlight: '#7A6238' },
  verdigris: { accent: '#6E918B', lightAccent: '#3D5E59', highlightBone: '#88ada6', lightHighlight: '#3D5E59' },
  oxblood: { accent: '#A85A52', lightAccent: '#7E3B35', highlightBone: '#c0746c', lightHighlight: '#7E3B35' }
};
let currentAppearanceMode = localStorage.getItem(APPEARANCE_MODE_STORAGE_KEY) || 'dark';
if (currentAppearanceMode !== 'light' && currentAppearanceMode !== 'dark') currentAppearanceMode = 'dark';
let currentAccentScheme = localStorage.getItem(ACCENT_SCHEME_STORAGE_KEY) || 'brass';
if (!ACCENT_SCHEMES[currentAccentScheme]) currentAccentScheme = 'brass';

function composeThemeFromModeAndScheme(mode = currentAppearanceMode, scheme = currentAccentScheme) {
  const base = mode === 'light' ? THEME_PRESETS['light'] : THEME_PRESETS['dark-blue'];
  const acc = ACCENT_SCHEMES[scheme] || ACCENT_SCHEMES.brass;
  return {
    ...base,
    accent: mode === 'light' && acc.lightAccent ? acc.lightAccent : acc.accent,
    highlightBone: mode === 'light' ? acc.lightHighlight : acc.highlightBone
  };
}

function setAppearanceMode(mode, { persist = true } = {}) {
  currentAppearanceMode = mode === 'light' ? 'light' : 'dark';
  if (persist) localStorage.setItem(APPEARANCE_MODE_STORAGE_KEY, currentAppearanceMode);
  applyTheme(composeThemeFromModeAndScheme(currentAppearanceMode, currentAccentScheme), { persist });
}

function setAccentScheme(scheme, { persist = true } = {}) {
  if (!ACCENT_SCHEMES[scheme]) return;
  currentAccentScheme = scheme;
  if (persist) localStorage.setItem(ACCENT_SCHEME_STORAGE_KEY, currentAccentScheme);
  applyTheme(composeThemeFromModeAndScheme(currentAppearanceMode, currentAccentScheme), { persist });
}

function syncIntroThemeToggleBtn() {
  const isLight = currentAppearanceMode === 'light';
  document.querySelectorAll('[data-intro-theme-mode]').forEach((btn) => {
    const active = (btn.dataset.introThemeMode === 'light') === isLight;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('[data-accent-scheme]').forEach((btn) => {
    const active = btn.dataset.accentScheme === currentAccentScheme;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  const hudThemeBtn = document.getElementById('hud-theme-quick-btn');
  if (hudThemeBtn) {
    hudThemeBtn.textContent = isLight ? '☀️' : '🌙';
    hudThemeBtn.setAttribute('aria-pressed', String(isLight));
  }
}

function applyTheme(theme, { persist = true } = {}) {
  currentTheme = { ...THEME_PRESETS['dark-blue'], ...theme };

  const rootStyle = document.documentElement.style;
  const isLightSidebar = relativeLuminance(currentTheme.bgSidebar) > 0.45;
  document.body.dataset.themeMode = isLightSidebar ? 'light' : 'dark';
  const borderColor = isLightSidebar
    ? mixHex(currentTheme.bgSidebar, '#000000', 0.18)
    : mixHex(currentTheme.bgSidebar, '#ffffff', 0.14);
  const borderStrong = isLightSidebar
    ? mixHex(currentTheme.bgSidebar, '#000000', 0.32)
    : mixHex(currentTheme.bgSidebar, '#ffffff', 0.26);
  const textMuted = mixHex(currentTheme.textMain, currentTheme.bgSidebar, 0.42);
  const textStrong = isLightSidebar ? '#09090b' : '#ffffff';
  const accentHover = relativeLuminance(currentTheme.accent) > 0.35
    ? mixHex(currentTheme.accent, '#000000', 0.18)
    : mixHex(currentTheme.accent, '#ffffff', 0.16);
  const accentText = getContrastingText(currentTheme.accent);

  const bgCanvasCenter = isLightSidebar ? '#F6F3EC' : '#1A1816';
  const bgCanvasEdge = isLightSidebar ? '#E8E3D8' : '#0B0A09';
  rootStyle.setProperty('--bg-canvas', currentTheme.bgCanvas);
  rootStyle.setProperty('--bg-canvas-center', bgCanvasCenter);
  rootStyle.setProperty('--bg-canvas-edge', bgCanvasEdge);
  rootStyle.setProperty('--bg-sidebar', currentTheme.bgSidebar);
  rootStyle.setProperty('--border-color', borderColor);
  rootStyle.setProperty('--border-strong', borderStrong);
  rootStyle.setProperty('--text-main', currentTheme.textMain);
  rootStyle.setProperty('--text-strong', textStrong);
  rootStyle.setProperty('--text-muted', textMuted);
  rootStyle.setProperty('--accent', currentTheme.accent);
  rootStyle.setProperty('--accent-hover', accentHover);
  rootStyle.setProperty('--accent-text', accentText);
  rootStyle.setProperty('--highlight-bone', currentTheme.highlightBone);

  // Sync color picker values
  Object.keys(colorInputs).forEach((k) => {
    if (colorInputs[k]) colorInputs[k].value = currentTheme[k];
  });

  // Sync preset button active states
  const matchedPreset = detectMatchingPreset(currentTheme);
  presetButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === matchedPreset);
  });

  // Keep 3D canvas transparent over the radial studio vignette backdrop
  scene.background = null;
  const hlColor = new THREE.Color(currentTheme.highlightBone);
  highlightColorHex = hlColor.getHex();
  highlightEmissiveHex = hlColor.clone().multiplyScalar(0.55).getHex();
  hoverColorHex = hlColor.clone().lerp(new THREE.Color(0xffffff), 0.55).getHex();
  rimLight.color.copy(new THREE.Color(0xCBD5E1).lerp(hlColor, 0.14));
  requestRender();

  // Refresh active 3D highlights immediately
  if (meshMap.size > 0) {
    if (appMode === 'explore') {
      refreshExploreHighlights();
      // If fadeOthersKey is active while picking a landmark, keep the single-mesh ghost shell active
      if (typeof fadeOthersKey === 'string' && fadeOthersKey && typeof requestLightGhostShell === 'function') {
        requestLightGhostShell();
      }
      updateActivePinVisuals();
    } else {
      meshMap.forEach((m) => applyMeshVisualState(m));
      requestRender();
    }
  }

  if (persist) {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(currentTheme));
  }
  syncIntroThemeToggleBtn();
}

themeToggleBtn.addEventListener('click', () => {
  const isHidden = themePanel.classList.toggle('hidden');
  themeToggleBtn.classList.toggle('active', !isHidden);
  themeToggleBtn.setAttribute('aria-expanded', String(!isHidden));
});

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = THEME_PRESETS[btn.dataset.preset];
    if (preset) applyTheme(preset);
  });
});

Object.entries(colorInputs).forEach(([key, el]) => {
  if (!el) return;
  el.addEventListener('input', () => {
    applyTheme({ ...currentTheme, [key]: el.value });
  });
});

resetThemeBtn.addEventListener('click', () => {
  localStorage.removeItem(THEME_STORAGE_KEY);
  applyTheme(THEME_PRESETS['dark-blue'], { persist: false });
});

// 3. Load Z-Anatomy Head & Neck GLB Organized Into 6 Anatomical Layers
const skullRoot = new THREE.Group();
const skullModels = new THREE.Group();
// Z-Anatomy glTF world transforms are already Y-up (superior), +Z-anterior, X=0 sagittal midline
skullModels.rotation.set(0, 0, 0);
skullRoot.add(skullModels);
scene.add(skullRoot);

const bonesGroup = new THREE.Group();
bonesGroup.name = 'bonesGroup';
const teethGroup = new THREE.Group();
teethGroup.name = 'teethGroup';
const musclesGroup = new THREE.Group();
musclesGroup.name = 'musclesGroup';
const nervesGroup = new THREE.Group();
nervesGroup.name = 'nervesGroup';
const vesselsGroup = new THREE.Group();
vesselsGroup.name = 'vesselsGroup';
const glandsGroup = new THREE.Group();
glandsGroup.name = 'glandsGroup';
const senseGroup = new THREE.Group();
senseGroup.name = 'senseGroup';

const systemGroups = {
  bone: bonesGroup,
  teeth: teethGroup,
  muscle: musclesGroup,
  nerve: nervesGroup,
  vessel: vesselsGroup,
  gland: glandsGroup,
  sense: senseGroup,
  digestive: new THREE.Group(),
  respiratory: new THREE.Group(),
  urinary: new THREE.Group(),
  reproductive: new THREE.Group(),
  endocrine: new THREE.Group(),
  lymphatic: new THREE.Group(),
  cardiovascular: new THREE.Group()
};
ORGAN_SYSTEM_ORDER.forEach((sysId) => {
  systemGroups[sysId].name = `${sysId}Group`;
});

let legacyReferenceIndex = new Map();

// Explicit asymmetric bilateral node pairs in Z-Anatomy's head_neck.glb
const EXPLICIT_Z_PAIRS = {
  'Cochlear nerve.l': 'Cochlear nerve',
  'Cochlear nerve': 'Cochlear nerve.l',
  'Left common carotid artery': 'Right common carotid artery',
  'Right common carotid artery': 'Left common carotid artery',
  'Middle cerebral artery (M3 segment).l': 'Middle cerebral artery (M3-segment).r',
  'Middle cerebral artery (M3-segment).r': 'Middle cerebral artery (M3 segment).l',
  'Insular branches of middle cerebral artery (M2-segment).l': 'Insular branches of middle cerebral artery (M2).r',
  'Insular branches of middle cerebral artery (M2).r': 'Insular branches of middle cerebral artery (M2-segment).l'
};

ALL_SYSTEM_ORDER.forEach((sysId) => {
  systemGroups[sysId].visible = layerVisibility[sysId];
  skullModels.add(systemGroups[sysId]);
});

function getSystemIdForEntry(entry) {
  const sys = entry?.system;
  return sys && SYSTEM_CONFIG[sys] ? sys : 'bone';
}

function getBaseColorForEntry(entry, meshName = '') {
  const sysId = getSystemIdForEntry(entry);
  const cfg = SYSTEM_CONFIG[sysId];
  if (typeof entry?.color === 'string') {
    return new THREE.Color(entry.color).getHex();
  }

  const label = `${meshName || ''} ${entry?.answers?.en?.[0] || ''}`.toLowerCase();
  const isVesselOrHeart = sysId === 'cardiovascular' || sysId === 'vessel';

  // 1. Heart chambers, valves & great vessels (oxygenated vs. deoxygenated blood)
  if (isVesselOrHeart || /\b(heart|atrium|auricle|ventricle|aorta|vena cava|coronary sinus|pulmonary trunk|pulmonary arter|pulmonary vein|heart valve)/.test(label)) {
    if (sysId === 'cardiovascular' && /\b(valve|cusp|leaflet|chordae)/.test(label)) {
      return 0xe2d2c5; // cream-pink valves & chordae
    }
    if (/\b(right atrium|right auricle|right ventricle|pulmonary trunk|pulmonary arter|superior vena cava|inferior vena cava|coronary sinus)/.test(label)) {
      return 0x3b6ea5; // muted textbook blue (deoxygenated / CO2)
    }
    if (/\b(left atrium|left auricle|left ventricle|aorta|aortic arch|ascending aorta|descending aorta|pulmonary vein)/.test(label)) {
      return 0xb83a3a; // muted textbook red (oxygenated)
    }
    if (sysId === 'cardiovascular' && /\b(papillary|septum|myocardium|trabeculae|heart)\b/.test(label)) {
      return 0x9e3b46; // myocardium / septum
    }
  }

  // 2. Classic desaturated anatomical colors for visceral organs & recognizable structures
  if (sysId === 'bone' && entry?.subtype === 'cartilage') {
    if (/costal cartilage/.test(label)) return 0xa9c4d6;
    return cfg.cartilageColor;
  }
  if (sysId !== 'vessel' && sysId !== 'nerve' && sysId !== 'muscle' && sysId !== 'bone' && sysId !== 'teeth') {
    if (/\b(gallbladder|biliary|cystic duct|common bile|bile duct)/.test(label)) return 0x4f7d3a; // olive/bile green
    if (/\b(liver|hepar)/.test(label)) return 0x7a352b; // deep reddish-brown
    if (/\b(spleen|lien)/.test(label)) return 0x6e3252; // muted purple-burgundy
    if (/\b(lung|pulmo)/.test(label)) return 0xc98a8e; // soft dusty pink
    if (/\b(trachea|bronch|laryn|costal cartilage)/.test(label)) return 0xa9c4d6; // pale cartilage blue-grey
    if (/\b(adrenal|suprarenal)/.test(label)) return 0xc9a64b; // muted ochre-yellow
    if (/\b(kidney|renal|\bren\b)/.test(label)) return 0x8c3f36; // warm mahogany brown-red
    if (/\b(ureter|bladder|vesica)/.test(label)) return 0xd4a373; // soft tan-pink
    if (/\b(stomach|gaster|esophag)/.test(label)) return 0xcf8272; // warm peach-pink
    if (/\bpancreas/.test(label)) return 0xd8c28a; // pale buttery yellow-tan
    if (/\b(colon|cecum|caecum|rectum|appendix)/.test(label)) return 0xc48e78; // large intestine tan-pink
    if (/\b(duoden|jejun|ileum)/.test(label)) return 0xd6a28c; // small intestine tan-pink
    if ((sysId === 'endocrine' || sysId === 'gland') && /\b(thyroid|parathyroid)/.test(label)) return 0xb55d52; // brownish-coral
  }

  // 3. Existing vessel / nerve / sensory tissue colors
  if (sysId === 'vessel' && entry?.subtype === 'vein') {
    return cfg.veinColor;
  }
  if (sysId === 'nerve') {
    if (entry?.subtype === 'brainstem' || /\b(brain|cerebr|cerebell|pons|medulla)/.test(label)) {
      return 0xd9c3b8; // soft pinkish-beige
    }
    if (/\b(nerve|cord|gangli)/.test(label)) {
      return 0xd4b64c; // classic muted yellow
    }
  }
  if (sysId === 'sense') {
    if (entry?.subtype === 'eye-sclera') return 0xf8fafc;
    if (entry?.subtype === 'eye-iris') return 0x3b82f6;
    if (entry?.subtype === 'eye-cornea') return 0xbae6fd;
    if (entry?.subtype === 'ear') return 0xdbeafe;
    if (entry?.subtype === 'mucosa') return 0xf472b6;
    return 0xd9c3b8; // brain / cerebrum / cerebellum tissue
  }
  return cfg.color;
}

function getVisibleSystemMeshes({ nonBoneOnly = false, boneOnly = false } = {}) {
  const meshes = [];
  const skipGhostedCourse = Boolean(
    typeof activeCourseTraceKey !== 'undefined' &&
    activeCourseTraceKey &&
    typeof activeCourseTraceKeys !== 'undefined' &&
    activeCourseTraceKeys &&
    activeCourseTraceKeys.size > 0
  );
  const skipNonRegionSurgical = Boolean(
    typeof isSurgicalRegionGhostActive === 'function' &&
    isSurgicalRegionGhostActive()
  );
  ALL_SYSTEM_ORDER.forEach((sysId) => {
    if (nonBoneOnly && sysId === 'bone') return;
    if (boneOnly && sysId !== 'bone') return;
    const group = systemGroups[sysId];
    if (layerVisibility[sysId] && group.visible) {
      group.children.forEach((m) => {
        if (!m.visible || hiddenKeys.has(m.name)) return;
        if (
          skipGhostedCourse &&
          !activeCourseTraceKeys.has(m.name) &&
          !(activeCourseTraceTargetKeys && activeCourseTraceTargetKeys.has(m.name))
        ) {
          return;
        }
        if (skipNonRegionSurgical && !isKeyPermittedByActiveRegion(m.name)) {
          return;
        }
        meshes.push(m);
      });
    }
  });
  return meshes;
}

function updateDissectionUI() {
  const windowHiddenCount = isWindowActive() ? _budgetedContextActiveKeys.size : 0;
  const count = hiddenByUserSet.size + windowHiddenCount;
  if (hiddenCountBadgeEl) {
    hiddenCountBadgeEl.textContent = `${tUI('hiddenPrefix')} ${count}`;
    hiddenCountBadgeEl.classList.toggle('has-hidden', count > 0);
  }
  if (undoHideBtn) undoHideBtn.disabled = hiddenMeshStack.length === 0;
  if (unhideAllBtn) unhideAllBtn.disabled = count === 0;
  if (hideModeBtn) {
    hideModeBtn.classList.toggle('active-hide', hideMode);
    hideModeBtn.textContent = hideMode ? tUI('hideModeOn') : tUI('hideMode');
  }
  const dockHideBtn = document.querySelector('.dock-btn[data-slide-target="#dissection-box"]');
  if (dockHideBtn) dockHideBtn.classList.toggle('active-hide', hideMode);
  const sheetHideBtn = document.getElementById('quiz-sheet-hide-btn');
  if (sheetHideBtn) {
    sheetHideBtn.classList.toggle('active-hide', hideMode);
    sheetHideBtn.textContent = hideMode ? tUI('hideModeOn') : tUI('hideMode');
    sheetHideBtn.setAttribute('aria-pressed', String(hideMode));
  }
  const sheetRestoreRow = document.getElementById('quiz-sheet-restore-row');
  const sheetShowAllBtn = document.getElementById('quiz-sheet-show-all-btn');
  const sheetUndoBtn = document.getElementById('quiz-sheet-undo-btn');
  const sheetHideHint = document.getElementById('quiz-sheet-hide-hint');
  if (sheetRestoreRow) {
    const manualHidden = hiddenByUserSet.size;
    const isFindQuiz = quizSessionActive && quizInteractionMode === 'find';
    sheetRestoreRow.style.display = (isFindQuiz || manualHidden > 0 || hideMode) ? 'flex' : 'none';
    if (sheetShowAllBtn) {
      sheetShowAllBtn.disabled = manualHidden === 0;
      sheetShowAllBtn.textContent = uiLang === 'ru'
        ? `Показать все (${manualHidden})`
        : uiLang === 'ar'
          ? `إظهار الكل (${manualHidden})`
          : `Show All (${manualHidden})`;
    }
    if (sheetUndoBtn) {
      sheetUndoBtn.disabled = hiddenMeshStack.length === 0;
    }
  }
  if (sheetHideHint) {
    sheetHideHint.style.display = (quizSessionActive && hideMode) ? 'block' : 'none';
  }
}

let _dissectionUiRafId = 0;
function _scheduleDissectionUI() {
  if (_dissectionUiRafId) return;
  _dissectionUiRafId = requestAnimationFrame(() => {
    _dissectionUiRafId = 0;
    updateDissectionUI();
  });
}

function toggleHideMode(forceState) {
  hideMode = typeof forceState === 'boolean' ? forceState : !hideMode;
  if (hideMode && multiSelectMode && typeof setMultiSelectMode === 'function') {
    setMultiSelectMode(false);
  }
  // Update button text/class/cursor immediately (O(1)) so the UI never hitches
  renderer.domElement.style.cursor = hideMode ? 'crosshair' : '';
  if (hideModeBtn) {
    hideModeBtn.classList.toggle('active-hide', hideMode);
    hideModeBtn.textContent = hideMode ? tUI('hideModeOn') : tUI('hideMode');
  }
  const dockHideBtn = document.querySelector('.dock-btn[data-slide-target="#dissection-box"]');
  if (dockHideBtn) dockHideBtn.classList.toggle('active-hide', hideMode);
  const sheetHideBtn = document.getElementById('quiz-sheet-hide-btn');
  if (sheetHideBtn) {
    sheetHideBtn.classList.toggle('active-hide', hideMode);
    sheetHideBtn.textContent = hideMode ? tUI('hideModeOn') : tUI('hideMode');
    sheetHideBtn.setAttribute('aria-pressed', String(hideMode));
  }
  const sheetHideHint = document.getElementById('quiz-sheet-hide-hint');
  if (sheetHideHint) {
    sheetHideHint.style.display = (quizSessionActive && hideMode) ? 'block' : 'none';
  }
  const sheetRestoreRow = document.getElementById('quiz-sheet-restore-row');
  if (sheetRestoreRow) {
    const isFindQuiz = quizSessionActive && quizInteractionMode === 'find';
    sheetRestoreRow.style.display = (isFindQuiz || hiddenByUserSet.size > 0 || hideMode) ? 'flex' : 'none';
  }
  if (!hideMode && appMode === 'quiz') {
    clearHover();
  } else if (hoveredMesh) {
    _applyHoverVisualStateChecked(hoveredMesh, 'toggleHideMode');
    requestRender();
  }
}

function hideMeshByKey(key) {
  if (!key || !meshMap.has(key) || hiddenKeys.has(key)) return;
  const mesh = meshMap.get(key);
  hiddenKeys.add(key);
  hiddenByUserSet.add(mesh);
  hiddenMeshStack.push(key);
  invalidateShadowMap();
  if (hoveredKey === key || hoveredMesh === mesh) {
    hoveredKey = null;
    hoveredMesh = null;
  }
  applyMeshVisualState(mesh);
  requestRender();

  if (appMode === 'quiz' && quizSessionActive) {
    // Fast path in quiz Hide mode: avoid full-scene traversals, card re-renders, or layout thrash
    if (targetKey === key) {
      pickNextTarget();
    }
    _scheduleDissectionUI();
    return;
  }
  selectedExploreKeys.delete(key);
  isolatedKeys.delete(key);
  if (isolatedKey === key) {
    isolatedKey = null;
    resetCameraToOverview();
  }
  if (selectedExploreKey === key) {
    const remaining = Array.from(selectedExploreKeys);
    selectedExploreKey = remaining.length > 0 ? remaining[remaining.length - 1] : null;
    activeLandmarkName = null;
    editPinsMode = false;
    clearActivePins();
    renderExploreCard(selectedExploreKey);
  }
  if (appMode === 'explore') {
    refreshExploreHighlights();
    if (typeof updateMultiSelectUI === 'function') updateMultiSelectUI();
  } else if (targetKey === key) {
    pickNextTarget();
  }
  _scheduleDissectionUI();
}

function undoLastHide() {
  while (hiddenMeshStack.length > 0) {
    const key = hiddenMeshStack.pop();
    if (!hiddenKeys.has(key)) continue;
    hiddenKeys.delete(key);
    const mesh = meshMap.get(key);
    if (mesh) {
      hiddenByUserSet.delete(mesh);
      applyMeshVisualState(mesh);
    }
    break;
  }
  requestRender();
  if (appMode === 'explore') {
    rebuildPinsForSelectedBone();
  } else if (!targetKey && getEligibleQuizKeys().length > 0) {
    pickNextTarget();
  }
  updateDissectionUI();
}

function unhideAllMeshes({ keepContextWindow = false } = {}) {
  const hasWindowHidden = !keepContextWindow && isWindowActive();
  if (hiddenByUserSet.size === 0 && hiddenKeys.size === 0 && !hasWindowHidden) return;
  const meshesToRestore = new Set(hiddenByUserSet);
  hiddenKeys.forEach((k) => {
    const m = meshMap.get(k);
    if (m) meshesToRestore.add(m);
  });
  hiddenByUserSet.clear();
  hiddenKeys.clear();
  hiddenMeshStack.length = 0;
  if (!keepContextWindow && isWindowActive() && typeof closeContextWindow === 'function') {
    closeContextWindow({ skipRender: true });
  }
  meshesToRestore.forEach((mesh) => applyMeshVisualState(mesh));
  requestRender();
  if (appMode === 'explore') {
    rebuildPinsForSelectedBone();
  } else if (!targetKey && getEligibleQuizKeys().length > 0) {
    pickNextTarget();
  }
  updateDissectionUI();
}

if (hideModeBtn) hideModeBtn.addEventListener('click', () => toggleHideMode());
if (undoHideBtn) undoHideBtn.addEventListener('click', undoLastHide);
if (unhideAllBtn) unhideAllBtn.addEventListener('click', unhideAllMeshes);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && appMode === 'quiz' && targetItem && !isTransitioning && !isRevealed) {
    e.preventDefault();
    revealAnswer();
    return;
  }

  const keyLower = (e.key || '').toLowerCase();
  if (e.key === 'Escape') {
    if (searchResultsEl && !searchResultsEl.classList.contains('hidden')) {
      searchResultsEl.classList.add('hidden');
    }
    if (typeof closeDockPopover === 'function') closeDockPopover();
    if (typeof closeHudRegionMenu === 'function') closeHudRegionMenu();
    if (searchFocusState) {
      e.preventDefault();
      clearSearchFocus();
    }
    return;
  }

  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
    return;
  }

  if (((e.ctrlKey || e.metaKey) && keyLower === 'k') || (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === '/')) {
    if (searchInputEl) {
      e.preventDefault();
      if (document.body.classList.contains('sidebar-collapsed') && typeof openDockPopover === 'function') {
        const searchDockBtn = document.querySelector('.dock-btn[data-slide-target=".search-box"]');
        openDockPopover('.search-box', searchDockBtn);
      }
      searchInputEl.focus();
      searchInputEl.select();
    }
    return;
  }
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && keyLower === 'z') {
    if (hiddenMeshStack.length > 0) {
      e.preventDefault();
      undoLastHide();
    }
    return;
  }
  if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && keyLower === 'h') {
    if (hiddenKeys.size > 0) {
      e.preventDefault();
      unhideAllMeshes();
    }
    return;
  }
  if (!e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && keyLower === 'r') {
    e.preventDefault();
    resetCameraAndView();
    return;
  }
  if (!e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && keyLower === 'h') {
    e.preventDefault();
    toggleHideMode();
  }
});

function applyBoneOpacityUI() {
  const pct = Math.round(boneOpacity * 100);
  boneOpacitySlider.value = String(pct);
  boneOpacityValEl.textContent = `${pct}%`;
  const isGhosted = boneOpacity < 0.99;
  ghostBonesBtn.classList.toggle('active', isGhosted);
  ghostBonesBtn.textContent = isGhosted ? 'Solid' : 'Ghost';
}

function setBoneOpacity(newOpacity, { persist = true } = {}) {
  boneOpacity = Math.max(0.08, Math.min(1, newOpacity));
  applyBoneOpacityUI();
  if (persist) {
    localStorage.setItem(BONE_OPACITY_STORAGE_KEY, String(boneOpacity));
  }
  if (meshMap.size > 0) {
    if (appMode === 'explore') {
      if (isolatedKey && meshMap.has(isolatedKey)) {
        refreshExploreHighlights();
      } else {
        meshMap.forEach((mesh) => {
          if (mesh.userData?.system === 'bone') applyMeshVisualState(mesh);
        });
        requestRender();
      }
    } else {
      meshMap.forEach((mesh) => {
        if (mesh.userData?.system === 'bone') applyMeshVisualState(mesh);
      });
      requestRender();
    }
  }
}

boneOpacitySlider.addEventListener('input', () => {
  setBoneOpacity(Number(boneOpacitySlider.value) / 100);
});

ghostBonesBtn.addEventListener('click', () => {
  setBoneOpacity(boneOpacity < 0.99 ? 1 : 0.15);
});

function getEligibleQuizKeys() {
  return Object.keys(partsData).filter((k) => {
    if (!meshMap.has(k) || hiddenKeys.has(k)) return false;
    const sysId = getSystemIdForEntry(partsData[k]);
    if (quizGenre !== 'all' && sysId !== quizGenre) return false;
    return Boolean(layerVisibility[sysId]);
  });
}

function normalizeRegionKey(r) {
  const s = String(r || '').trim().toLowerCase();
  if (s === 'head & neck' || s === 'head_neck') return 'head_neck';
  if (s === 'torso') return 'torso';
  if (s === 'upper limb' || s === 'upper_limb') return 'upper_limb';
  if (s === 'lower limb' || s === 'lower_limb') return 'lower_limb';
  return s;
}

function getQuizItemsForGenre(genre = quizGenre, { ignoreLayerVisibility = false, includeLandmarks = includeLandmarksInQuiz, regions = activeRegions } = {}) {
  const items = [];
  const rawRegions = regions instanceof Set ? regions : activeRegions;
  const regionSet = new Set(Array.from(rawRegions).map(normalizeRegionKey));
  meshMap.forEach((mesh, key) => {
    if (hiddenKeys.has(key)) return;
    const entry = partsData[key];
    if (!entry) return;
    const entryRegions = (Array.isArray(entry.regions) && entry.regions.length > 0
      ? entry.regions
      : [entry.region || 'head_neck']
    ).map(normalizeRegionKey);
    if (regionSet.size > 0 && !entryRegions.some((r) => regionSet.has(r))) return;
    const sysId = getSystemIdForEntry(entry);
    if (genre !== 'all' && sysId !== genre) return;
    if (!ignoreLayerVisibility && !layerVisibility[sysId]) return;

    items.push({ id: key, kind: 'organ', key, system: sysId });

    if (includeLandmarks && sysId === 'bone') {
      const pins = getEffectiveBonePins(key);
      const flat = getBoneLandmarksFlat(key).filter(({ name }) => !/^Hierarchy:/i.test(name));
      flat.forEach(({ name, category }) => {
        if (pins[name]) {
          items.push({
            id: `${key}::${name}`,
            kind: 'pin',
            key,
            pinName: name,
            category,
            system: sysId
          });
        }
      });
    }
  });
  return items;
}

if (includeLandmarksCheckbox) {
  includeLandmarksCheckbox.addEventListener('change', () => {
    includeLandmarksInQuiz = includeLandmarksCheckbox.checked;
    localStorage.setItem(INCLUDE_LANDMARKS_STORAGE_KEY, String(includeLandmarksInQuiz));
    updateQuizGenreUI();
    if (quizSessionActive && appMode === 'quiz' && !includeLandmarksInQuiz && targetItem?.kind === 'pin') {
      feedback.textContent = '';
      feedback.className = '';
      pickNextTarget();
    }
  });
}

function updateQuizGenreUI() {
  const breakdown = {};
  ['bone', 'teeth', 'muscle', 'nerve', 'vessel', 'gland', 'sense'].forEach((g) => {
    const allItems = getQuizItemsForGenre(g, { ignoreLayerVisibility: true });
    const organs = allItems.filter((i) => i.kind === 'organ').length;
    const landmarks = allItems.filter((i) => i.kind === 'pin').length;
    breakdown[g] = { organs, landmarks, total: allItems.length };
  });
  document.body.dataset.quizGenreCounts = JSON.stringify(breakdown);

  const totalAcrossAllGenres = Object.values(breakdown).reduce((sum, b) => sum + b.total, 0);
  if (totalAcrossAllGenres > 0 && quizGenre !== 'all' && (!breakdown[quizGenre] || breakdown[quizGenre].total === 0)) {
    quizGenre = 'all';
    localStorage.setItem(QUIZ_GENRE_STORAGE_KEY, quizGenre);
  }

  genreButtons.forEach((btn) => {
    const g = btn.dataset.genre;
    btn.classList.toggle('active', g === quizGenre);
    if (g === 'all') {
      btn.classList.remove('disabled');
    } else if (breakdown[g]) {
      btn.classList.toggle('disabled', totalAcrossAllGenres > 0 && breakdown[g].total === 0);
    }
  });

  if (genrePoolCountEl) {
    const activeItems = getQuizItemsForGenre(quizGenre);
    genrePoolCountEl.textContent = isRegionLoading && meshMap.size === 0
      ? 'Loading…'
      : `${activeItems.length} items`;
  }
}

genreButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const g = btn.dataset.genre;
    if (!g) return;
    quizGenre = g;
    localStorage.setItem(QUIZ_GENRE_STORAGE_KEY, quizGenre);
    if (quizGenre !== 'all' && !layerVisibility[quizGenre]) {
      layerVisibility[quizGenre] = true;
      systemGroups[quizGenre].visible = true;
      localStorage.setItem(LAYERS_STORAGE_KEY, JSON.stringify(layerVisibility));
      renderLayersPanel();
    }
    updateQuizGenreUI();
    if (quizSessionActive && appMode === 'quiz') {
      feedback.textContent = '';
      feedback.className = '';
      pickNextTarget();
    }
  });
});

function renderLayersPanel() {
  const counts = { bone: 0, teeth: 0, muscle: 0, nerve: 0, vessel: 0, gland: 0, sense: 0 };
  meshMap.forEach((mesh) => {
    const sysId = mesh.userData.system || 'bone';
    if (sysId in counts) counts[sysId]++;
  });

  const totalLoaded = meshMap.size;
  layersTotalEl.textContent = `${totalLoaded} ${tUI('loadedSuffix')}`;
  layersGridEl.innerHTML = '';

  SYSTEM_ORDER.forEach((sysId) => {
    const cfg = SYSTEM_CONFIG[sysId];
    const sysLabel = tSystemLabel(sysId);
    const count = counts[sysId];
    const isEmpty = count === 0;

    const label = document.createElement('label');
    label.className = `layer-item${isEmpty ? ' disabled' : ''}`;
    if (isEmpty) {
      label.title = `No ${cfg.label.toLowerCase()} models loaded yet`;
    }

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = !isEmpty && Boolean(layerVisibility[sysId]);
    checkbox.disabled = isEmpty;

    checkbox.addEventListener('change', () => {
      setLayerVisibility(sysId, checkbox.checked);
    });

    const swatch = document.createElement('span');
    swatch.className = 'layer-swatch';
    swatch.style.background = cfg.swatch;

    const nameSpan = document.createElement('span');
    nameSpan.className = 'layer-name';
    nameSpan.textContent = sysLabel;

    const countSpan = document.createElement('span');
    countSpan.className = 'layer-count';
    countSpan.textContent = String(count);

    label.appendChild(checkbox);
    label.appendChild(swatch);
    label.appendChild(nameSpan);
    label.appendChild(countSpan);
    layersGridEl.appendChild(label);
  });

  if (typeof renderSystemsPanel === 'function') renderSystemsPanel();
}

function getSystemsForNode(rawName, primarySystem, ancestors = []) {
  const tags = new Set();
  if (primarySystem) tags.add(primarySystem);
  const name = String(rawName || '');
  const hasAnc = (re) => ancestors.some((a) => re.test(a));
  const isNonOrganAccessory = primarySystem === 'muscle' || primarySystem === 'nerve' || primarySystem === 'vessel';

  // Cardiovascular: Heart + great vessels + all arteries, veins, vascular sinuses & trunks
  if (
    primarySystem === 'cardiovascular' ||
    primarySystem === 'vessel' ||
    hasAnc(/^(Arterial system\.g|Venous system\.g|Heart\.g|Valvular complex of heart\.g|Pericardium\.g|Aorta\.g|Arteries of .*|Cardiac veins\.g|Dural venous sinuses\.g)$/i) ||
    /\b(artery|arteries|vein|veins|vena cava|aorta|sinus|atrium|ventricle|pericardium)\b/i.test(name) && !isNonOrganAccessory && primarySystem !== 'bone'
  ) {
    if (!/\b(paranasal|frontal sinus|maxillary sinus|sphenoidal sinus|ethmoidal|mastoid|tarsal sinus)\b/i.test(name)) {
      tags.add('cardiovascular');
    }
  }

  // Endocrine: pituitary/hypophysis, pineal, thyroid, parathyroid, adrenal/suprarenal, thymus, pancreas
  if (
    primarySystem === 'endocrine' ||
    hasAnc(/^(Endocrine glands\.g|Hypophysis\.g|Parathyroid glands\.g|Thymus\.g)$/i) ||
    (!isNonOrganAccessory &&
      !/\b(cartilage|membrane|ligament|notch|prominence|tubercle|muscle|line)\b/i.test(name) &&
      /\b(pituitary|hypophysis|pineal|thyroid|parathyroid|adrenal|suprarenal|thymus|pancreas)\b/i.test(name)) ||
    (/(thyroid|parathyroid|suprarenal|adrenal|pituitary|hypophys|pineal|pancrea)/i.test(name) &&
      /(arter|vein|nerve|plexus)/i.test(name))
  ) {
    tags.add('endocrine');
  }

  // Reproductive: gonads, genital organs, and reproductive/pelvic vessels & nerves
  if (
    primarySystem === 'reproductive' ||
    (!/\biliohypogastric\b/i.test(name) &&
      /(testic|ovar|gonad|uterin|prostat|pudend|pelvic|hypogastric|splanchnic|scrot|penis|clitor|vagina|deferens)/i.test(name) &&
      /(arter|vein|nerve|plexus)/i.test(name))
  ) {
    tags.add('reproductive');
  }

  // Lymphatic: all lymphoid organs + lymph nodes
  if (
    primarySystem === 'lymphatic' ||
    hasAnc(/^(Lymphoid organs\.g|Primary lymphoid organs\.g|Secondary lymphoid organs\.g|Lymph nodes\.g|.*nodes\.g)$/i)
  ) {
    tags.add('lymphatic');
  }

  // Digestive: include salivary glands/ducts, oral cavity, palate, pharynx, pancreas, digestive canal, oesophageal nodes
  if (
    primarySystem === 'digestive' ||
    hasAnc(/^(Digestive system\.g|Salivary glands\.g|Major salivary glands\.g|Mouth\.g|Palate\.g|Pharynx\.g|Extrahepatic bile ducts\.g)$/i) ||
    /(oesophag|esophag)/i.test(name) ||
    (!isNonOrganAccessory && /\b(salivary|parotid gland|parotid duct|submandibular gland|submandibular duct|sublingual gland|sublingual duct)\b/i.test(name))
  ) {
    tags.add('digestive');
  }

  // Respiratory: include larynx/laryngeal cartilages, nose, nasal cartilages, tracheobronchial tree
  if (
    primarySystem === 'respiratory' ||
    hasAnc(/^(Respiratory system\.g|Lungs\.g|Bronchi\.g|Larynx\.g|Laryngeal cartilages\.g|Tracheobronchial tree\.g|Nose\.g|Nasal cartilages\.g|Paranasal sinuses\.g)$/i)
  ) {
    tags.add('respiratory');
  }

  return Array.from(tags);
}

function getSystemsForEntry(entry) {
  if (!entry) return ['bone'];
  if (Array.isArray(entry.systems) && entry.systems.length > 0) return entry.systems;
  return [getSystemIdForEntry(entry)];
}

function renderSystemsPanel() {
  if (!systemsGridEl) return;
  const counts = {};
  ORGAN_SYSTEM_ORDER.forEach((s) => { counts[s] = 0; });
  meshMap.forEach((mesh) => {
    const sysList = Array.isArray(mesh.userData.systems) && mesh.userData.systems.length > 0
      ? mesh.userData.systems
      : [mesh.userData.system];
    sysList.forEach((sysId) => {
      if (sysId in counts) counts[sysId]++;
    });
  });

  if (systemsOverrideBadgeEl) {
    const activeCount = activeSystemOverrides.size;
    systemsOverrideBadgeEl.textContent = `${activeCount} ${tUI('activeSuffix')}`;
    systemsOverrideBadgeEl.style.color = activeCount > 0 ? 'var(--highlight-bone)' : 'var(--text-muted)';
  }
  if (systemsToggleBtn && systemsGridEl) {
    const isCollapsed = systemsGridEl.classList.contains('hidden');
    systemsToggleBtn.textContent = `${isCollapsed ? '▸' : '▾'} ${tUI('systemsAllRegions')}`;
  }
  if (systemsClearBtn) {
    systemsClearBtn.disabled = activeSystemOverrides.size === 0;
  }

  systemsGridEl.innerHTML = '';
  ORGAN_SYSTEM_ORDER.forEach((sysId) => {
    const cfg = SYSTEM_CONFIG[sysId];
    const sysLabel = tSystemLabel(sysId);
    const count = counts[sysId] || 0;

    const label = document.createElement('label');
    label.className = 'layer-item';
    label.title = `Show all ${cfg.label.toLowerCase()} structures across all regions`;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = activeSystemOverrides.has(sysId);
    checkbox.addEventListener('change', () => {
      toggleSystemOverride(sysId, checkbox.checked);
    });

    const swatch = document.createElement('span');
    swatch.className = 'layer-swatch';
    swatch.style.background = cfg.swatch;

    const nameSpan = document.createElement('span');
    nameSpan.className = 'layer-name';
    nameSpan.textContent = sysLabel;

    const countSpan = document.createElement('span');
    countSpan.className = 'layer-count';
    countSpan.textContent = String(count);

    label.appendChild(checkbox);
    label.appendChild(swatch);
    label.appendChild(nameSpan);
    label.appendChild(countSpan);
    systemsGridEl.appendChild(label);
  });

  // Sync floating "▶ CVS Flow" pill button (matches Info pill style) when Cardiovascular is active
  let floatCvsBtn = document.getElementById('floating-cvs-flow-btn');
  const cvsOn = activeSystemOverrides.has('cardiovascular');
  if (cvsOn && !floatCvsBtn) {
    floatCvsBtn = document.createElement('button');
    floatCvsBtn.type = 'button';
    floatCvsBtn.id = 'floating-cvs-flow-btn';
    floatCvsBtn.title = 'Toggle full-body directional CVS Flow shader animation';
    floatCvsBtn.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:26;padding:6px 14px;border-radius:999px;border:1px solid rgba(239,68,68,0.55);background:rgba(15,23,42,0.88);color:#fecaca;font-size:12px;font-weight:700;cursor:pointer;backdrop-filter:blur(8px);box-shadow:0 4px 14px rgba(0,0,0,0.35);align-items:center;gap:6px;white-space:nowrap;';
    floatCvsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isFullBodyCvsFlowActive()) {
        stopFullBodyCvsFlow(() => {
          floatCvsBtn.textContent = '▶ CVS Flow';
          floatCvsBtn.style.display = activeSystemOverrides.has('cardiovascular') ? 'inline-flex' : 'none';
          needsRender = true;
          requestRender();
        });
      } else {
        if (typeof clearCourseTrace === 'function') clearCourseTrace();
        startFullBodyCvsFlow(meshMap, partsData);
        floatCvsBtn.style.display = 'none';
        needsRender = true;
        requestRender();
      }
    });
    document.body.appendChild(floatCvsBtn);
  }
  if (floatCvsBtn) {
    floatCvsBtn.style.display = (cvsOn && !isFullBodyCvsFlowActive()) ? 'inline-flex' : 'none';
    floatCvsBtn.textContent = '▶ CVS Flow';
  }
}

async function toggleSystemOverride(sysId, enabled) {
  if (isRegionLoading || !ORGAN_SYSTEM_ORDER.includes(sysId)) return;
  if (enabled) {
    activeSystemOverrides.add(sysId);
    layerVisibility[sysId] = true;
    if (systemGroups[sysId]) systemGroups[sysId].visible = true;
    // Also ensure backing Layers for dual-tagged Systems are turned on
    if (sysId === 'cardiovascular') {
      layerVisibility.vessel = true;
      if (systemGroups.vessel) systemGroups.vessel.visible = true;
    } else if (sysId === 'endocrine') {
      layerVisibility.gland = true;
      if (systemGroups.gland) systemGroups.gland.visible = true;
      layerVisibility.vessel = true;
      if (systemGroups.vessel) systemGroups.vessel.visible = true;
    } else if (sysId === 'reproductive') {
      layerVisibility.vessel = true;
      if (systemGroups.vessel) systemGroups.vessel.visible = true;
      layerVisibility.nerve = true;
      if (systemGroups.nerve) systemGroups.nerve.visible = true;
    } else if (sysId === 'digestive') {
      layerVisibility.gland = true;
      if (systemGroups.gland) systemGroups.gland.visible = true;
      layerVisibility.lymphatic = true;
      if (systemGroups.lymphatic) systemGroups.lymphatic.visible = true;
    }
    localStorage.setItem(LAYERS_STORAGE_KEY, JSON.stringify(layerVisibility));
  } else {
    if (sysId === 'cardiovascular' && isFullBodyCvsFlowActive()) {
      stopFullBodyCvsFlow();
    }
    activeSystemOverrides.delete(sysId);
  }
  clearLoadedRegionScene();
  await loadGLBHeadNeck();
}

async function clearSystemOverrides() {
  if (isRegionLoading || activeSystemOverrides.size === 0) return;
  activeSystemOverrides.clear();
  clearLoadedRegionScene();
  await loadGLBHeadNeck();
}

if (systemsToggleBtn && systemsGridEl) {
  systemsToggleBtn.addEventListener('click', () => {
    const isHidden = systemsGridEl.classList.toggle('hidden');
    systemsToggleBtn.textContent = isHidden ? '▸ Systems (All Regions)' : '▾ Systems (All Regions)';
    systemsToggleBtn.setAttribute('aria-expanded', String(!isHidden));
  });
}
if (systemsClearBtn) {
  systemsClearBtn.addEventListener('click', clearSystemOverrides);
}

function syncDerivedLayerVisibility() {
  // Keep organ-system groups without a direct checkbox in the 7 Layers panel
  // synced with their backing Layer unless explicitly overridden in Systems (All Regions)
  const backingLayer = {
    lymphatic: 'gland',
    endocrine: 'gland',
    cardiovascular: 'vessel'
  };
  Object.entries(backingLayer).forEach(([organSys, layerId]) => {
    const visible = activeSystemOverrides.has(organSys)
      ? true
      : Boolean(layerVisibility[layerId]);
    layerVisibility[organSys] = visible;
    if (systemGroups[organSys]) systemGroups[organSys].visible = visible;
  });
}

function setLayerVisibility(sysId, isVisible) {
  if (!systemGroups[sysId]) return;
  layerVisibility[sysId] = isVisible;
  systemGroups[sysId].visible = isVisible;
  invalidateShadowMap();
  syncDerivedLayerVisibility();
  localStorage.setItem(LAYERS_STORAGE_KEY, JSON.stringify(layerVisibility));

  if (appMode === 'explore') {
    Array.from(selectedExploreKeys).forEach((k) => {
      const kSys = getSystemIdForEntry(partsData[k]);
      if (!layerVisibility[kSys]) {
        selectedExploreKeys.delete(k);
        isolatedKeys.delete(k);
      }
    });
    if (selectedExploreKey) {
      const selSys = getSystemIdForEntry(partsData[selectedExploreKey]);
      if (!layerVisibility[selSys]) {
        const remaining = Array.from(selectedExploreKeys);
        selectedExploreKey = remaining.length > 0 ? remaining[remaining.length - 1] : null;
        isolatedKey = null;
        editPinsMode = false;
        activeLandmarkName = null;
        clearActivePins();
        if (!selectedExploreKey) resetCameraToOverview();
        renderExploreCard(selectedExploreKey);
      }
    }
    if (typeof updateMultiSelectUI === 'function') updateMultiSelectUI();
    if (typeof clearSurgicalOutlineIfPrimaryHidden === 'function') clearSurgicalOutlineIfPrimaryHidden();
    refreshExploreHighlights();
  } else {
    const eligible = getEligibleQuizKeys();
    if (!eligible.length) {
      if (transitionTimer) {
        clearTimeout(transitionTimer);
        transitionTimer = null;
        isTransitioning = false;
      }
      targetKey = null;
      resetColors();
      resetHintsForTarget();
      feedback.textContent = 'Enable at least one layer to continue quizzing.';
      feedback.className = 'wrong';
    } else if (!targetKey || !eligible.includes(targetKey)) {
      feedback.textContent = '';
      feedback.className = '';
      pickNextTarget();
    }
  }
}

function stripBlenderSuffixes(name) {
  return (name || '')
    .trim()
    .replace(/(?:\.\d{3}|_\d+)$/g, '')
    .replace(/\.+[lr]$/i, '')
    .trim();
}

function isGenericSurfaceOrMeshName(name) {
  const clean = stripBlenderSuffixes(name);
  if (!clean) return true;
  if (/^(superficial|internal|external|medial|lateral|anterior|posterior|inferior|superior|deep|distal|proximal|ventral|dorsal)(\s+surface)?$/i.test(clean)) {
    return true;
  }
  if (/^(mesh|primitive|object|node|bone|muscle|surface|part)[_\s-]*\d*$/i.test(clean)) {
    return true;
  }
  return /^__.*__$/.test(clean);
}

function resolveAnatomicalTarget(obj) {
  if (!obj) return { key: null, subSurface: null };
  let cur = obj;
  let subSurface = null;
  while (cur && cur !== skullModels && cur !== skullRoot && cur !== scene) {
    const rawName = (cur.name || '').trim();
    if (rawName && !isGenericSurfaceOrMeshName(rawName)) {
      if (meshMap.has(rawName)) {
        return { key: rawName, subSurface };
      }
      const normalized = stripBlenderSuffixes(rawName);
      if (meshMap.has(normalized)) {
        return { key: normalized, subSurface };
      }
      return { key: rawName, subSurface };
    }
    if (rawName && !subSurface && !/^__.*__$/.test(rawName)) {
      subSurface = stripBlenderSuffixes(rawName);
    }
    cur = cur.parent;
  }
  return { key: obj.name || null, subSurface };
}

function updateHoverTooltip(clientX, clientY, text) {
  if (!hoverTooltipEl) return;
  const isUnrevealedQuiz =
    typeof appMode !== 'undefined' &&
    appMode === 'quiz' &&
    !isRevealed &&
    (quizSessionActive || (typeof activeExtraQuizMode !== 'undefined' && activeExtraQuizMode && !currentExtraQuestion?._answered));
  if (!text || isUnrevealedQuiz) {
    hoverTooltipEl.classList.add('hidden');
    hoverTooltipEl.textContent = '';
    return;
  }
  const rect = viewport.getBoundingClientRect();
  hoverTooltipEl.textContent = text;
  hoverTooltipEl.style.left = `${Math.round(clientX - rect.left)}px`;
  hoverTooltipEl.style.top = `${Math.round(clientY - rect.top)}px`;
  hoverTooltipEl.classList.remove('hidden');
}

function normalizeLookupKey(str) {
  return stripBlenderSuffixes(str || '')
    .toLowerCase()
    .replace(/[()]/g, '')
    .replace(/-/g, ' ')
    .replace(/\bcriminal\b/g, 'cranial')
    .replace(/\bbucinator\b/g, 'buccinator')
    .replace(/\bmedial incisor\b/g, 'central incisor')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLegacyCoordinatesFromLandmarks(landmarks) {
  if (!landmarks || typeof landmarks !== 'object') return undefined;
  const clean = {};
  LANDMARK_CATEGORIES.forEach(({ key: catKey }) => {
    if (Array.isArray(landmarks[catKey])) {
      clean[catKey] = landmarks[catKey]
        .map((item) => (typeof item === 'string' ? item : item?.name))
        .filter(Boolean);
    }
  });
  if (Array.isArray(landmarks.articulations)) {
    clean.articulations = [...landmarks.articulations];
  }
  return clean;
}

function buildLegacyReferenceIndex(legacyData) {
  const index = new Map();
  if (!legacyData || typeof legacyData !== 'object') return index;
  Object.values(legacyData).forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const enList = entry.answers?.en || [];
    enList.forEach((ans, idx) => {
      const k = normalizeLookupKey(ans);
      if (!k) return;
      // Prefer exact primary answer (idx === 0) over broader fallback aliases
      if (!index.has(k) || idx === 0) {
        index.set(k, entry);
      }
    });
  });
  return index;
}

function parseZAnatomyName(rawName, ancestors, geoBox = null) {
  let clean = (rawName || '').trim().replace(/(?:\.\d{3}|_\d+)$/g, '');
  let side = null;

  // Z-Anatomy convention (verified on Maxilla.l / Maxilla.r): +X = anatomical left, -X = anatomical right
  const inferSideFromGeometry = () => {
    if (!geoBox || geoBox.isEmpty()) return undefined;
    const cx = (geoBox.min.x + geoBox.max.x) / 2;
    const w = geoBox.max.x - geoBox.min.x;
    if (Math.abs(cx) < 0.15 * w + 0.002) return null; // straddles sagittal midline
    return cx > 0 ? 'left' : 'right';
  };

  const dotMatch = clean.match(/^(.*?)\.+([lr])$/i);
  if (dotMatch) {
    clean = dotMatch[1].trim();
    side = dotMatch[2].toLowerCase() === 'l' ? 'left' : 'right';
  } else if (/^left\s+/i.test(clean)) {
    clean = clean.replace(/^left\s+/i, '').trim();
    side = 'left';
  } else if (/^right\s+/i.test(clean)) {
    clean = clean.replace(/^right\s+/i, '').trim();
    side = 'right';
  } else if (ancestors.some((a) => /\.[lr]$/i.test(a))) {
    // Side only inherited from a parent group: trust the actual geometry position (parents are sometimes cross-filed)
    const geoSide = inferSideFromGeometry();
    if (geoSide !== undefined) {
      side = geoSide;
    } else {
      side = ancestors.some((a) => /\.l$/i.test(a)) ? 'left' : 'right';
    }
  }

  // Strip surrounding parentheses used by Z-Anatomy on anatomical variants like "(Accessory parotid gland)"
  if (clean.startsWith('(') && clean.endsWith(')')) {
    clean = clean.slice(1, -1).trim();
  }

  return { baseName: clean, side };
}

function inferLatinName(baseName, side) {
  const clean = String(baseName || '').trim();
  if (!clean) return [];
  const keyWithSide = side ? `${side === 'left' ? 'left' : 'right'} ${clean}` : clean;
  const hit = lookupCanonicalTaName(keyWithSide, 'la') || lookupCanonicalTaName(clean, 'la');
  if (hit) return [hit];
  // Omit parenthetical rather than fabricating hybrid English-Latin
  return [];
}


function cleanGroupLabel(ancName) {
  return (ancName || '')
    .replace(/\.(g|l|r)$/i, '')
    .replace(/^\(|\)$/g, '')
    .trim();
}

// applyRussianSidePrefix extracted to ./src/i18n.js

const ARABIC_UNMARKED_FEMININE_NOUNS = new Set([
  'عين', 'أذن', 'اذن', 'يد', 'رجل', 'ساق', 'قدم', 'كتف',
  'سن', 'ذراع', 'شفة', 'نعل', 'كعب', 'رحى'
]);

const ARABIC_NON_HUMAN_PLURALS = new Set([
  'عضلات', 'عظام', 'شرايين', 'أوردة', 'اوردة', 'أعصاب', 'اعصاب',
  'أضلاع', 'اضلاع', 'فقرات', 'أربطة', 'اربطة', 'أوتار', 'اوتار',
  'أسنان', 'اسنان', 'جيوب', 'عقد', 'فصوص', 'غدد', 'قنوات',
  'غضاريف', 'صمامات', 'أوعية', 'اوعية', 'حجرات', 'مفاصل', 'رؤوس',
  'بطون', 'طبقات', 'ألياف', 'الياف', 'أغشية', 'اغشية', 'شعب',
  'قصبات', 'أجزاء', 'اجزاء', 'أقسام', 'اقسام', 'حفر', 'شقوق',
  'ثلوم', 'حويصلات', 'نواتئ', 'أنسجة', 'انسجة', 'أعضاء', 'اعضاء',
  'خلايا', 'شعيرات', 'أطراف', 'اطراف', 'جفون', 'أصابع', 'اصابع',
  'أظافر', 'اظافر', 'سبل', 'أغلفة', 'اغلفة', 'قرون'
]);

function isArabicFeminine(nameAr) {
  if (!nameAr) return false;
  const cleaned = String(nameAr)
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic diacritics
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
  if (!cleaned) return false;
  const firstWord = cleaned
    .split(/\s+/)[0]
    .replace(/^[\s([\]{}"'«»\u2018\u201C]+/, '')
    .replace(/[\s)\]}.,:;؛،"'«»\u2019\u201D]+$/, '');
  const headNoun = firstWord.replace(/^ال/, '');
  if (!headNoun) return false;
  if (headNoun.endsWith('ة')) return true;
  if (ARABIC_UNMARKED_FEMININE_NOUNS.has(headNoun)) return true;
  if (ARABIC_NON_HUMAN_PLURALS.has(headNoun)) return true;
  return false;
}

function applyArabicSidePrefix(arName, side) {
  if (!arName || !side) return arName;
  if (/(أيمن|أيسر|يمنى|يسرى|الأيمن|الأيسر|اليمنى|اليسرى)/.test(arName)) {
    return arName;
  }
  const core = arName.replace(/\s*\([^)]*\)/g, '').trim();
  const isFeminine = isArabicFeminine(core);
  const hasDefinite = /^ال/.test(core);
  const sideAdj = side === 'left'
    ? (isFeminine ? (hasDefinite ? 'اليسرى' : 'يسرى') : (hasDefinite ? 'الأيسر' : 'أيسر'))
    : (isFeminine ? (hasDefinite ? 'اليمنى' : 'يمنى') : (hasDefinite ? 'الأيمن' : 'أيمن'));
  return `${core} ${sideAdj}`;
}

function inferArabicNameFromEn(displayBase, side) {
  const cleanRaw = String(displayBase || '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
  if (!cleanRaw) return '';
  const unwrapped = cleanRaw.replace(/\s*\([^)]*\)/g, '').trim() || cleanRaw.replace(/[()]/g, '').trim();
  const keyWithSide = side ? `${side === 'left' ? 'left' : 'right'} ${unwrapped}` : unwrapped;
  const hit = lookupCanonicalTaName(keyWithSide, 'ar') || lookupCanonicalTaName(unwrapped, 'ar');
  if (hit) return side ? applyArabicSidePrefix(hit, side) : hit;
  return '';
}

function inferRussianNameFromEn(displayBase, side) {
  const cleanRaw = String(displayBase || '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
  if (!cleanRaw) return '';
  const unwrapped = cleanRaw.replace(/\s*\([^)]*\)/g, '').trim() || cleanRaw.replace(/[()]/g, '').trim();
  const keyWithSide = side ? `${side === 'left' ? 'left' : 'right'} ${unwrapped}` : unwrapped;
  const hit = lookupCanonicalTaName(keyWithSide, 'ru') || lookupCanonicalTaName(unwrapped, 'ru');
  if (hit) return side ? applyRussianSidePrefix(hit, side) : hit;
  return '';
}


let Z_ANATOMY_GROUP_RU = {};

let Z_ANATOMY_GROUP_AR = {};

function parseSideFromAncestorName(raw) {
  let text = String(raw || '').trim();
  let side = null;
  if (/\.l$/i.test(text)) {
    side = 'left';
    text = text.replace(/\.l$/i, '').trim();
  } else if (/\.r$/i.test(text)) {
    side = 'right';
    text = text.replace(/\.r$/i, '').trim();
  } else if (/\.g$/i.test(text)) {
    text = text.replace(/\.g$/i, '').trim();
  }
  const lead = text.match(/^(Left|Right)\s+(.+)$/i);
  if (lead) {
    side = side || lead[1].toLowerCase();
    text = lead[2].trim();
  }
  return { base: text, side };
}

let _partsL10nMap = null;
let _partsL10nKeyCount = -1;

function lookupLocalizedNameInPartsData(base, side, lang) {
  if (typeof partsData !== 'object' || !partsData) return '';
  const curCount = Object.keys(partsData).length;
  if (!_partsL10nMap || curCount !== _partsL10nKeyCount) {
    _partsL10nMap = buildPartsL10nIndex(partsData);
    _partsL10nKeyCount = curCount;
  }
  const target = String(base || '').toLowerCase().trim();
  const rec = _partsL10nMap.get(target);
  if (!rec) return '';
  const val = lang === 'ar' ? rec.ar : (lang === 'es' ? rec.es : rec.ru);
  if (!val) return '';
  if (!side) return val;
  if (lang === 'ar') return applyArabicSidePrefix(val, side);
  if (lang === 'es') return applySpanishSidePrefix(val, side);
  return applyRussianSidePrefix(val, side);
}

function translateZAnatomyGroupRu(grp) {
  if (!grp) return '';
  const g = String(grp).trim();
  const { base, side } = parseSideFromAncestorName(g);
  if (Z_ANATOMY_GROUP_RU[g]) return Z_ANATOMY_GROUP_RU[g];
  const lowerG = g.toLowerCase();
  for (const [k, v] of Object.entries(Z_ANATOMY_GROUP_RU)) {
    if (lowerG === k.toLowerCase()) return v;
  }
  const lowerBase = base.toLowerCase();
  if (Z_ANATOMY_GROUP_RU[base]) {
    return side ? applyRussianSidePrefix(Z_ANATOMY_GROUP_RU[base], side) : Z_ANATOMY_GROUP_RU[base];
  }
  for (const [k, v] of Object.entries(Z_ANATOMY_GROUP_RU)) {
    if (lowerBase === k.toLowerCase()) {
      return side ? applyRussianSidePrefix(v, side) : v;
    }
  }
  const inferred = inferRussianNameFromEn(base, side);
  if (inferred) return inferred;
  const fromParts = lookupLocalizedNameInPartsData(base, side, 'ru');
  if (fromParts) return fromParts;
  return '';
}

function translateZAnatomyGroupAr(grp) {
  if (!grp) return '';
  const g = String(grp).trim();
  const { base, side } = parseSideFromAncestorName(g);
  if (Z_ANATOMY_GROUP_AR[g]) return Z_ANATOMY_GROUP_AR[g];
  const lowerG = g.toLowerCase();
  for (const [k, v] of Object.entries(Z_ANATOMY_GROUP_AR)) {
    if (lowerG === k.toLowerCase()) return v;
  }
  const lowerBase = base.toLowerCase();
  if (Z_ANATOMY_GROUP_AR[base]) {
    return side ? applyArabicSidePrefix(Z_ANATOMY_GROUP_AR[base], side) : Z_ANATOMY_GROUP_AR[base];
  }
  for (const [k, v] of Object.entries(Z_ANATOMY_GROUP_AR)) {
    if (lowerBase === k.toLowerCase()) {
      return side ? applyArabicSidePrefix(v, side) : v;
    }
  }
  const inferred = inferArabicNameFromEn(base, side);
  if (inferred) return inferred;
  const fromParts = lookupLocalizedNameInPartsData(base, side, 'ar');
  if (fromParts) return fromParts;
  return '';
}

// Extracted to ./src/zanatomy_loader.js (zero circular imports, explicit context injection)
function _getZAnatomyEntryDeps() {
  return {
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
  };
}

function buildZAnatomyEntry(rawName, classification, ancestors, allKeptKeySet, geoBox = null) {
  return _buildZAnatomyEntryImpl(rawName, classification, ancestors, allKeptKeySet, geoBox, _getZAnatomyEntryDeps());
}

function classifyZAnatomyNode(rawName, ancestors, materialNames, primitiveModes) {
  return _classifyZAnatomyNodeImpl(rawName, ancestors, materialNames, primitiveModes, {
    getSystemsForNode,
    activeRegions,
    activeSystemOverrides
  });
}

function bakePrimitiveGeometryToScene(primMesh) {
  return _bakePrimitiveGeometryToSceneImpl(primMesh, THREE);
}

function mirrorGeometryAcrossMidline(srcGeo, midX) {
  return _mirrorGeometryAcrossMidlineImpl(srcGeo, midX, THREE);
}

function snapTargetToMeshVertex(mesh, targetVec) {
  return _snapTargetToMeshVertexImpl(mesh, targetVec, THREE);
}

function generateZAnatomyPinsForMesh(key, mesh, entry, midX) {
  return _generateZAnatomyPinsForMeshImpl(key, mesh, entry, midX, {
    THREE,
    getSystemIdForEntry,
    roundPinCoord,
    normalizePinRecord,
    inferDefaultPinCategory,
    isPinWithinMeshBounds,
    formatCapitalized,
    getBoneLandmarksFlat,
    savedPins
  });
}

function findClosestBoneSurfaceToPassageMesh(boneMesh, passageMeshes, { maxY = Infinity } = {}) {
  const validPassages = (Array.isArray(passageMeshes) ? passageMeshes : [passageMeshes]).filter(
    (m) => m && m.geometry?.attributes?.position?.count > 0
  );
  if (!boneMesh || !validPassages.length) return null;

  if (!boneMesh.geometry.boundingBox) boneMesh.geometry.computeBoundingBox();
  const boneBox = boneMesh.geometry.boundingBox.clone().expandByScalar(0.025);
  const bonePos = boneMesh.geometry.attributes.position;
  if (!bonePos || bonePos.count === 0) return null;

  let bestPassagePt = null;
  let bestDistSq = Infinity;
  const pVec = new THREE.Vector3();
  const boneStride = bonePos.count > 25000 ? 2 : 1;

  validPassages.forEach((pMesh) => {
    const pPos = pMesh.geometry.attributes.position;
    const pStride = Math.max(1, Math.floor(pPos.count / 450));

    for (let i = 0; i < pPos.count; i += pStride) {
      pVec.fromBufferAttribute(pPos, i);
      if (pVec.y > maxY || !boneBox.containsPoint(pVec)) continue;

      let localMinD2 = Infinity;
      for (let j = 0; j < bonePos.count; j += boneStride) {
        const dx = bonePos.getX(j) - pVec.x;
        const dy = bonePos.getY(j) - pVec.y;
        const dz = bonePos.getZ(j) - pVec.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < localMinD2) localMinD2 = d2;
      }
      if (localMinD2 < bestDistSq) {
        bestDistSq = localMinD2;
        bestPassagePt = pVec.clone();
      }
    }
  });

  if (!bestPassagePt) return null;
  return snapToMeshSurface(boneMesh, bestPassagePt);
}

const FORAMEN_PASSAGE_LINKS = {
  'Sphenoid bone::Foramen rotundum (right)': ['Maxillary nerve.r'],
  'Sphenoid bone::Foramen rotundum (left)': ['Maxillary nerve.l'],
  'Sphenoid bone::Foramen ovale (right)': ['Posterior division of mandibular nerve.r', 'Anterior division of mandibular nerve.r'],
  'Sphenoid bone::Foramen ovale (left)': ['Posterior division of mandibular nerve.l', 'Anterior division of mandibular nerve.l'],
  'Sphenoid bone::Foramen spinosum (right)': ['Middle meningeal artery.r'],
  'Sphenoid bone::Foramen spinosum (left)': ['Middle meningeal artery.l'],
  'Sphenoid bone::Optic canal': ['Optic nerve (II).r'],
  'Sphenoid bone::Optic canal (Left)': ['Optic nerve (II).l'],
  'Sphenoid bone::Superior orbital fissure': ['Ophthalmic nerve.r', 'Oculomotor nerve (III).r', 'Abducens nerve (VI).r'],
  'Sphenoid bone::Superior orbital fissure (Left)': ['Ophthalmic nerve.l', 'Oculomotor nerve (III).l', 'Abducens nerve (VI).l'],
  'Occipital bone::Hypoglossal canal': ['Hypoglossal nerve (XII).r'],
  'Occipital bone::Hypoglossal canal (Left)': ['Hypoglossal nerve (XII).l'],
  'Mandible::Mental foramen': ['Mental nerve.r'],
  'Mandible::Mental foramen (Left)': ['Mental nerve.l'],
  'Mandible::Mandibular foramen': ['Inferior alveolar nerve.r'],
  'Mandible::Mandibular foramen (Left)': ['Inferior alveolar nerve.l']
};

function snapSkullBaseForaminaPins() {
  skullRoot.updateMatrixWorld(true);
  const sphenoidMesh = meshMap.get('Sphenoid bone');
  const occipitalMesh = meshMap.get('Occipital bone');
  const snapReport = [];

  const applyForamenSnap = (boneMesh, boneKey, landmarkName, passageKeys, opts = {}) => {
    if (!boneMesh || !partsData[boneKey]) return null;
    const passages = passageKeys.map((pk) => meshMap.get(pk)).filter(Boolean);
    const localPt = passages.length
      ? findClosestBoneSurfaceToPassageMesh(boneMesh, passages, opts)
      : null;

    if (localPt) {
      if (!partsData[boneKey].landmarkPins) partsData[boneKey].landmarkPins = {};
      partsData[boneKey].landmarkPins[landmarkName] = {
        pos: [roundPinCoord(localPt.x), roundPinCoord(localPt.y), roundPinCoord(localPt.z)],
        type: 'foramina'
      };
      const worldPt = boneMesh.localToWorld(localPt.clone());
      snapReport.push({
        bone: boneKey,
        landmark: landmarkName,
        passages: passages.map((p) => p.name),
        method: 'nerve-bone intersection',
        world: [Number(worldPt.x.toFixed(4)), Number(worldPt.y.toFixed(4)), Number(worldPt.z.toFixed(4))]
      });
      return localPt;
    }
    return null;
  };

  if (sphenoidMesh) {
    if (!sphenoidMesh.geometry.boundingBox) sphenoidMesh.geometry.computeBoundingBox();
    const sbb = sphenoidMesh.geometry.boundingBox;
    const sphenoidMidY = (sbb.min.y + sbb.max.y) / 2 + 0.004;

    applyForamenSnap(sphenoidMesh, 'Sphenoid bone', 'Foramen rotundum (right)', ['Maxillary nerve.r']);
    applyForamenSnap(sphenoidMesh, 'Sphenoid bone', 'Foramen rotundum (left)', ['Maxillary nerve.l']);
    applyForamenSnap(sphenoidMesh, 'Sphenoid bone', 'Optic canal', ['Optic nerve (II).r']);
    applyForamenSnap(sphenoidMesh, 'Sphenoid bone', 'Optic canal (Left)', ['Optic nerve (II).l']);
    applyForamenSnap(sphenoidMesh, 'Sphenoid bone', 'Superior orbital fissure', ['Ophthalmic nerve.r', 'Oculomotor nerve (III).r', 'Abducens nerve (VI).r']);
    applyForamenSnap(sphenoidMesh, 'Sphenoid bone', 'Superior orbital fissure (Left)', ['Ophthalmic nerve.l', 'Oculomotor nerve (III).l', 'Abducens nerve (VI).l']);

    const ovaleR = applyForamenSnap(
      sphenoidMesh,
      'Sphenoid bone',
      'Foramen ovale (right)',
      ['Posterior division of mandibular nerve.r', 'Anterior division of mandibular nerve.r'],
      { maxY: sphenoidMidY }
    );
    const ovaleL = applyForamenSnap(
      sphenoidMesh,
      'Sphenoid bone',
      'Foramen ovale (left)',
      ['Posterior division of mandibular nerve.l', 'Anterior division of mandibular nerve.l'],
      { maxY: sphenoidMidY }
    );

    const spinosumR = applyForamenSnap(
      sphenoidMesh,
      'Sphenoid bone',
      'Foramen spinosum (right)',
      ['Middle meningeal artery.r'],
      { maxY: sphenoidMidY }
    );
    if (!spinosumR && ovaleR) {
      const fallback = snapToMeshSurface(sphenoidMesh, ovaleR.clone().add(new THREE.Vector3(-0.006, -0.001, -0.005)));
      partsData['Sphenoid bone'].landmarkPins['Foramen spinosum (right)'] = {
        pos: [roundPinCoord(fallback.x), roundPinCoord(fallback.y), roundPinCoord(fallback.z)],
        type: 'foramina'
      };
      const w = sphenoidMesh.localToWorld(fallback.clone());
      snapReport.push({ bone: 'Sphenoid bone', landmark: 'Foramen spinosum (right)', passages: [], method: 'posterolateral fallback', world: [Number(w.x.toFixed(4)), Number(w.y.toFixed(4)), Number(w.z.toFixed(4))] });
    }

    const spinosumL = applyForamenSnap(
      sphenoidMesh,
      'Sphenoid bone',
      'Foramen spinosum (left)',
      ['Middle meningeal artery.l'],
      { maxY: sphenoidMidY }
    );
    if (!spinosumL && ovaleL) {
      const fallback = snapToMeshSurface(sphenoidMesh, ovaleL.clone().add(new THREE.Vector3(0.006, -0.001, -0.005)));
      partsData['Sphenoid bone'].landmarkPins['Foramen spinosum (left)'] = {
        pos: [roundPinCoord(fallback.x), roundPinCoord(fallback.y), roundPinCoord(fallback.z)],
        type: 'foramina'
      };
      const w = sphenoidMesh.localToWorld(fallback.clone());
      snapReport.push({ bone: 'Sphenoid bone', landmark: 'Foramen spinosum (left)', passages: [], method: 'posterolateral fallback', world: [Number(w.x.toFixed(4)), Number(w.y.toFixed(4)), Number(w.z.toFixed(4))] });
    }
  }

  if (occipitalMesh) {
    applyForamenSnap(occipitalMesh, 'Occipital bone', 'Hypoglossal canal', ['Hypoglossal nerve (XII).r']);
    applyForamenSnap(occipitalMesh, 'Occipital bone', 'Hypoglossal canal (Left)', ['Hypoglossal nerve (XII).l']);
  }

  const mandibleMesh = meshMap.get('Mandible');
  if (mandibleMesh) {
    applyForamenSnap(mandibleMesh, 'Mandible', 'Mental foramen', ['Mental nerve.r']);
    applyForamenSnap(mandibleMesh, 'Mandible', 'Mental foramen (Left)', ['Mental nerve.l']);
    applyForamenSnap(mandibleMesh, 'Mandible', 'Mandibular foramen', ['Inferior alveolar nerve.r']);
    applyForamenSnap(mandibleMesh, 'Mandible', 'Mandibular foramen (Left)', ['Inferior alveolar nerve.l']);
  }

  window.__foraminaSnapReport = snapReport;
  document.body.dataset.foraminaReport = JSON.stringify(snapReport);
  console.info('[Foramina Snapped World Coords]', snapReport);
}

function runPinAudit(midX) {
  const needsAttention = [];
  const unplacedStructures = [];
  let totalPins = 0;
  let okCount = 0;

  const FORAMEN_AUDIT_LINKS = [
    { bone: 'Sphenoid bone', match: /foramen rotundum \(right\)/i, passages: ['Maxillary nerve.r'] },
    { bone: 'Sphenoid bone', match: /foramen rotundum \(left\)/i, passages: ['Maxillary nerve.l'] },
    { bone: 'Sphenoid bone', match: /foramen ovale \(right\)/i, passages: ['Posterior division of mandibular nerve.r', 'Anterior division of mandibular nerve.r'] },
    { bone: 'Sphenoid bone', match: /foramen ovale \(left\)/i, passages: ['Posterior division of mandibular nerve.l', 'Anterior division of mandibular nerve.l'] },
    { bone: 'Sphenoid bone', match: /foramen spinosum \(right\)/i, passages: ['Middle meningeal artery.r'] },
    { bone: 'Sphenoid bone', match: /foramen spinosum \(left\)/i, passages: ['Middle meningeal artery.l'] },
    { bone: 'Occipital bone', match: /^hypoglossal canal$/i, passages: ['Hypoglossal nerve (XII).r'] },
    { bone: 'Occipital bone', match: /^hypoglossal canal \(left\)$/i, passages: ['Hypoglossal nerve (XII).l'] },
    { bone: 'Sphenoid bone', match: /^optic canal$/i, passages: ['Optic nerve (II).r'] },
    { bone: 'Sphenoid bone', match: /^optic canal \(left\)$/i, passages: ['Optic nerve (II).l'] },
    { bone: 'Sphenoid bone', match: /^superior orbital fissure$/i, passages: ['Ophthalmic nerve.r', 'Oculomotor nerve (III).r', 'Abducens nerve (VI).r'] },
    { bone: 'Sphenoid bone', match: /^superior orbital fissure \(left\)$/i, passages: ['Ophthalmic nerve.l', 'Oculomotor nerve (III).l', 'Abducens nerve (VI).l'] },
    { bone: 'Mandible', match: /^mental foramen$/i, passages: ['Mental nerve.r'] },
    { bone: 'Mandible', match: /^mental foramen \(left\)$/i, passages: ['Mental nerve.l'] },
    { bone: 'Mandible', match: /^mandibular foramen$/i, passages: ['Inferior alveolar nerve.r'] },
    { bone: 'Mandible', match: /^mandibular foramen \(left\)$/i, passages: ['Inferior alveolar nerve.l'] },
    { bone: 'Maxilla.r', match: /infraorbital/i, passages: ['Infra-orbital artery.r'] },
    { bone: 'Maxilla.l', match: /infraorbital/i, passages: ['Infra-orbital artery.l'] }
  ];

  const minVertexDistMm = (pt, targetMesh) => {
    const pos = targetMesh?.geometry?.attributes?.position;
    if (!pos || pos.count === 0) return Infinity;
    let bestD2 = Infinity;
    for (let i = 0; i < pos.count; i++) {
      const dx = pos.getX(i) - pt.x;
      const dy = pos.getY(i) - pt.y;
      const dz = pos.getZ(i) - pt.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestD2) bestD2 = d2;
    }
    return Math.sqrt(bestD2) * 1000;
  };

  meshMap.forEach((mesh, key) => {
    const entry = partsData[key];
    if (!entry) return;
    const pins = getEffectiveBonePins(key);
    const pinNames = Object.keys(pins);

    if (pinNames.length === 0) {
      unplacedStructures.push({ organ: key, system: entry.system });
      return;
    }

    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const bb = mesh.geometry.boundingBox;
    const hasGenericBody = pinNames.some((n) => /\(body\)$|^superficial surface$/i.test(n));
    const hasCuratedLandmarks = getBoneLandmarksFlat(key).length > 0;
    const seenCoords = [];

    pinNames.forEach((pinName) => {
      totalPins++;
      const rec = pins[pinName];
      const pt = new THREE.Vector3(...rec.pos);
      const issues = [];

      if (isGenericSurfaceOrMeshName(key) || /^superficial surface$/i.test(pinName)) {
        issues.push('generic name');
      }
      if (hasGenericBody && hasCuratedLandmarks && /\(body\)$/i.test(pinName)) {
        issues.push('generic (body) dot on bone with sub-landmarks');
      }

      // 1. Surface & bounding box check
      const outOfBox = !bb ||
        pt.x < bb.min.x - 0.0005 || pt.x > bb.max.x + 0.0005 ||
        pt.y < bb.min.y - 0.0005 || pt.y > bb.max.y + 0.0005 ||
        pt.z < bb.min.z - 0.0005 || pt.z > bb.max.z + 0.0005;
      let surfDistMm = minVertexDistMm(pt, mesh);
      if (surfDistMm > 0.5) {
        surfDistMm = snapToMeshSurface(mesh, pt).distanceTo(pt) * 1000;
      }
      if (outOfBox || surfDistMm > 0.5) {
        issues.push(`floating/buried (${surfDistMm.toFixed(2)} mm from surface${outOfBox ? ', outside bbox' : ''})`);
      }

      // 2. Duplicate coordinate check on same organ
      const dup = seenCoords.find((prev) => prev.pt.distanceTo(pt) * 1000 < 0.5);
      if (dup) {
        issues.push(`duplicate coords with "${dup.name}"`);
      } else {
        seenCoords.push({ name: pinName, pt });
      }

      // 3. Bilateral symmetry check (only check once per pair: on .r or non-(Left) side)
      if (entry.pair && /\.r$/i.test(key) && meshMap.has(entry.pair)) {
        const pairPins = getEffectiveBonePins(entry.pair);
        const oppPin = pairPins[pinName] || pairPins[getOppositeSideLandmarkName(pinName) || ''];
        if (!oppPin) {
          issues.push(`missing pair pin on ${entry.pair}`);
        } else {
          const opt = new THREE.Vector3(...oppPin.pos);
          const dxMm = Math.abs((pt.x - midX) + (opt.x - midX)) * 1000;
          const dyMm = Math.abs(pt.y - opt.y) * 1000;
          const dzMm = Math.abs(pt.z - opt.z) * 1000;
          if (Math.max(dxMm, dyMm, dzMm) > 3.5) {
            issues.push(`asymmetric vs ${entry.pair} (dx=${dxMm.toFixed(1)}, dy=${dyMm.toFixed(1)}, dz=${dzMm.toFixed(1)} mm)`);
          }
        }
      } else if (!entry.pair && !/\(left\)$/i.test(pinName)) {
        const leftTwinName = /\(right\)/i.test(pinName)
          ? getOppositeSideLandmarkName(pinName)
          : `${pinName} (Left)`;
        if (leftTwinName && pins[leftTwinName]) {
          const lpt = new THREE.Vector3(...pins[leftTwinName].pos);
          const dxMm = Math.abs((pt.x - midX) + (lpt.x - midX)) * 1000;
          const dyMm = Math.abs(pt.y - lpt.y) * 1000;
          const dzMm = Math.abs(pt.z - lpt.z) * 1000;
          if (Math.max(dxMm, dyMm, dzMm) > 3.5) {
            issues.push(`asymmetric vs "${leftTwinName}" (dx=${dxMm.toFixed(1)}, dy=${dyMm.toFixed(1)}, dz=${dzMm.toFixed(1)} mm)`);
          }
        }
      }

      // 4. Foramen/canal <-> nerve/vessel proximity check
      const link = FORAMEN_AUDIT_LINKS.find((l) => l.bone === key && l.match.test(pinName));
      if (link) {
        let bestPassMm = Infinity;
        let bestPassName = null;
        link.passages.forEach((pk) => {
          const pm = meshMap.get(pk);
          if (!pm) return;
          const d = minVertexDistMm(pt, pm);
          if (d < bestPassMm) {
            bestPassMm = d;
            bestPassName = pk;
          }
        });
        if (!bestPassName) {
          issues.push(`matching nerve/vessel not loaded (${link.passages.join(', ')})`);
        } else if (bestPassMm > 5.0) {
          issues.push(`off-target from ${bestPassName} (${bestPassMm.toFixed(1)} mm away)`);
        }
      }

      if (issues.length > 0) {
        needsAttention.push({
          organ: key,
          landmark: pinName,
          issue: issues.join('; ')
        });
      } else {
        okCount++;
      }
    });
  });

  const report = {
    totalPins,
    okCount,
    needsAttentionCount: needsAttention.length,
    needsAttention,
    unplacedCount: unplacedStructures.length,
    unplacedStructures
  };
  document.body.dataset.pinAuditReport = JSON.stringify(report);
  window.__lastPinAuditReport = report;
  console.info('[Pin Audit Report]', report);
}

function clearLoadedRegionScene() {
  clearActivePins();
  if (typeof clearQuizTargetPin === 'function') clearQuizTargetPin();
  if (quizSessionActive && typeof endQuizSession === 'function') endQuizSession();
  hoveredKey = null;
  hoveredMesh = null;
  selectedExploreKey = null;
  selectedExploreKeys.clear();
  isolatedKey = null;
  isolatedKeys.clear();
  targetKey = null;
  if (typeof updateMultiSelectUI === 'function') updateMultiSelectUI();
  if (searchInputEl) searchInputEl.value = '';
  searchFocusState = null;
  hiddenKeys.clear();
  hiddenByUserSet.clear();
  hiddenMeshStack.length = 0;
  quizTempHiddenKeys.clear();
  quizGhostKeys.clear();
  pulseHighlightKeys.clear();
  _budgetedContextLock = false;
  _budgetedContextKeySig = '';
  _budgetedContextMeshes.clear();
  _budgetedContextActiveKeys.clear();
  _budgetedContextTargetKeys.clear();
  _budgetedContextFadedKeys.clear();

  ALL_SYSTEM_ORDER.forEach((sysId) => {
    const grp = systemGroups[sysId];
    if (!grp) return;
    while (grp.children.length > 0) {
      const child = grp.children[0];
      grp.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (m && !m.userData?.__isSharedBaseMat && m !== _budgetedGhostMat) {
            m.dispose?.();
          }
        });
      }
    }
  });
  meshMap.clear();
  skullRoot.scale.setScalar(1);
  skullRoot.position.set(0, 0, 0);
  if (explodeSlider) {
    explodeSlider.value = '0';
    if (explodeValEl) explodeValEl.textContent = '0%';
    if (explodeResetBtn) explodeResetBtn.disabled = true;
  }
  if (typeof setSliceAxis === 'function') setSliceAxis('off');
  if (typeof clearActiveSurgicalRegion === 'function') {
    clearActiveSurgicalRegion({ skipRefresh: true });
  }
  if (typeof hideFloatingInfoSheet === 'function') {
    hideFloatingInfoSheet();
  }
}

function updateRegionButtonsUI() {
  const allActive = INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r));
  activeRegion = allActive ? 'full_body' : (Array.from(activeRegions)[0] || 'head_neck');
  regionButtons.forEach((b) => {
    const r = b.dataset.region;
    const isActive = r === 'full_body' ? allActive : activeRegions.has(r);
    b.classList.toggle('active', isActive);
    b.setAttribute('aria-pressed', String(isActive));
  });
  document.querySelectorAll('[data-hud-region]').forEach((b) => {
    const r = b.dataset.hudRegion;
    const isActive = r === 'full_body' ? allActive : activeRegions.has(r);
    b.classList.toggle('active', isActive);
    b.setAttribute('aria-pressed', String(isActive));
  });
  const hudRegionLabelEl = document.getElementById('hud-region-label');
  if (hudRegionLabelEl) {
    const regionKeyMap = {
      head_neck: 'regionHeadNeck',
      torso: 'regionTorso',
      upper_limb: 'regionUpperLimb',
      lower_limb: 'regionLowerLimb',
      full_body: 'regionFullBody'
    };
    if (allActive) {
      hudRegionLabelEl.textContent = tUI('regionFullBody') || 'Full Body';
    } else if (activeRegions.size === 1) {
      const only = Array.from(activeRegions)[0];
      hudRegionLabelEl.textContent = tUI(regionKeyMap[only]) || REGION_LABELS[only] || 'Head & Neck';
    } else {
      hudRegionLabelEl.textContent = uiLang === 'ru'
        ? `${activeRegions.size} обл.`
        : uiLang === 'ar'
          ? `${activeRegions.size} مناطق`
          : `${activeRegions.size} Regions`;
    }
  }
  try {
    if (typeof syncSurgicalRegionsBar === 'function') syncSurgicalRegionsBar();
  } catch (err) {
    console.warn('Regions bar sync skipped:', err);
  }
}

async function toggleRegion(regionKey) {
  if (isRegionLoading || !REGION_LABELS[regionKey]) return;
  if (regionKey === 'full_body') {
    const allActive = INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r));
    if (allActive) return;
    INDIVIDUAL_REGIONS.forEach((r) => activeRegions.add(r));
  } else {
    if (activeRegions.has(regionKey)) {
      if (activeRegions.size <= 1) {
        if (appMode === 'quiz' && feedback) {
          feedback.textContent = 'At least one region must remain selected.';
          feedback.className = 'hint';
        }
        return; // Keep at least one region active
      }
      activeRegions.delete(regionKey);
    } else {
      activeRegions.add(regionKey);
    }
  }
  updateRegionButtonsUI();
  clearLoadedRegionScene();
  await loadGLBHeadNeck();
  sessionResults = [];
  sessionLog = [];
  currentQuestionLoggedIdx = -1;
  currentQuestionAttempts = 0;
  updateQuizGenreUI();
  if (typeof renderExamDecksPanel === 'function') renderExamDecksPanel();
  if (quizSessionActive && appMode === 'quiz') {
    startQuizSession();
  }
}

regionButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const r = btn.dataset.region;
    if (!r || isRegionLoading) return;
    toggleRegion(r);
  });
});

let cachedWholeBodyGltf = null;
let wholeBodyLoadPromise = null;

function isTransientModelFetchError(err) {
  const msg = String(err?.message || err?.type || err || '').toLowerCase();
  const name = String(err?.name || '').toLowerCase();
  return (
    name === 'aborterror' ||
    msg.includes('ns_binding_aborted') ||
    msg.includes('networkerror') ||
    msg.includes('failed to fetch') ||
    msg.includes('load failed') ||
    msg.includes('abort') ||
    msg.includes('timeout') ||
    msg.includes('status 503') ||
    msg.includes('502') ||
    msg.includes('504')
  );
}

function loadWholeBodyGLBOnce(regionLabel, maxRetries = 2) {
  if (cachedWholeBodyGltf) return Promise.resolve(cachedWholeBodyGltf);
  if (wholeBodyLoadPromise) return wholeBodyLoadPromise;

  const attemptLoad = (attempt) => new Promise((resolve, reject) => {
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    if (typeof dracoLoader.preload === 'function') dracoLoader.preload();
    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    loader.load(
      './models/whole_body_draco.glb',
      (gltf) => {
        cachedWholeBodyGltf = gltf;
        dracoLoader.dispose();
        resolve(gltf);
      },
      (xhr) => {
        if (xhr && xhr.total > 0) {
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
          const msg = `Loading Z-Anatomy ${regionLabel} (${pct}%)...`;
          loadingStatusEl.textContent = msg;
          if (loadingOverlayTextEl) loadingOverlayTextEl.textContent = msg;
          if (loadingBarFillEl) loadingBarFillEl.style.width = `${Math.round(pct * 0.60)}%`;
          if (typeof updateIntroLoadProgress === 'function') updateIntroLoadProgress(Math.round(pct * 0.60), false);
        } else if (xhr && xhr.loaded > 0) {
          const mb = (xhr.loaded / (1024 * 1024)).toFixed(1);
          const msg = `Loading Z-Anatomy ${regionLabel} (${mb} MB)...`;
          loadingStatusEl.textContent = msg;
          if (loadingOverlayTextEl) loadingOverlayTextEl.textContent = msg;
        }
      },
      (err) => {
        dracoLoader.dispose();
        if (attempt < maxRetries && isTransientModelFetchError(err)) {
          const nextAttempt = attempt + 1;
          const retryMsg = `Connection interrupted — retrying ${regionLabel} (${nextAttempt}/${maxRetries})...`;
          loadingStatusEl.textContent = retryMsg;
          if (loadingOverlayTextEl) loadingOverlayTextEl.textContent = retryMsg;
          setTimeout(() => {
            attemptLoad(nextAttempt).then(resolve, reject);
          }, 450 * nextAttempt);
          return;
        }
        reject(err);
      }
    );
  });

  wholeBodyLoadPromise = attemptLoad(0).catch((err) => {
    wholeBodyLoadPromise = null;
    throw err;
  });

  return wholeBodyLoadPromise;
}

async function loadGLBHeadNeck() {
  isRegionLoading = true;
  const regionLabel = INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r))
    ? 'Full Body'
    : Array.from(activeRegions).map((r) => REGION_LABELS[r] || r).join(' + ');

  const yieldFrame = () => new Promise((r) => requestAnimationFrame(r));
  const setStageProgress = (pct, msg) => {
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    if (msg) {
      loadingStatusEl.textContent = msg;
      if (loadingOverlayTextEl) loadingOverlayTextEl.textContent = msg;
      if (typeof introProgressStatusOverride !== 'undefined') introProgressStatusOverride = msg;
    }
    if (loadingBarFillEl) loadingBarFillEl.style.width = `${p}%`;
    if (typeof updateIntroLoadProgress === 'function' && !introModelReady) {
      updateIntroLoadProgress(p, false);
    }
  };

  const isFirstFetch = !cachedWholeBodyGltf;
  loadingStatusEl.textContent = isFirstFetch
    ? `Loading Z-Anatomy ${regionLabel} (0%)...`
    : `Updating ${regionLabel} (0%)...`;
  loadingStatusEl.classList.remove('hidden', 'wrong');
  if (!introOverlayEl || introOverlayEl.classList.contains('is-hidden')) {
    if (loadingOverlayEl) loadingOverlayEl.classList.remove('hidden');
  }
  if (loadingOverlayTextEl) loadingOverlayTextEl.textContent = loadingStatusEl.textContent;
  if (isFirstFetch) {
    setStageProgress(2, `Loading Z-Anatomy ${regionLabel} (2%)...`);
  } else {
    setStageProgress(15, `Updating ${regionLabel} (15%)...`);
  }
  await yieldFrame();

  let gltf;
  try {
    gltf = await loadWholeBodyGLBOnce(regionLabel);
  } catch (err) {
    console.error('Failed to load ./models/whole_body_draco.glb:', err);
    const detail = String(err?.message || err || 'Unknown error');
    const isAborted = isTransientModelFetchError(err);
    const msg = isAborted
      ? `Model download interrupted (${detail}). Check connection and reload.`
      : `Failed to load 3D model: ${detail}`;
    loadingStatusEl.textContent = msg;
    loadingStatusEl.classList.remove('hidden');
    loadingStatusEl.classList.add('wrong');
    if (loadingOverlayTextEl) loadingOverlayTextEl.textContent = msg;
    if (typeof introProgressStatusOverride !== 'undefined') introProgressStatusOverride = msg;
    if (loadingOverlayEl) loadingOverlayEl.classList.add('hidden');
    isRegionLoading = false;
    renderLayersPanel();
    return;
  }

  try {
  setStageProgress(62, `Filtering & classifying ${regionLabel} layers...`);
  await yieldFrame();
  gltf.scene.updateMatrixWorld(true);

  const gltfJson = gltf.parser?.json || {};
  const gltfNodes = gltfJson.nodes || [];
  const gltfMeshes = gltfJson.meshes || [];
  const gltfMaterials = gltfJson.materials || [];

  // Build raw glTF parent lookup so node names & ancestors are never mangled by Three.js PropertyBinding sanitization
  const parentNodeIndex = new Map();
  gltfNodes.forEach((n, idx) => {
    if (Array.isArray(n.children)) {
      n.children.forEach((childIdx) => parentNodeIndex.set(childIdx, idx));
    }
  });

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
  const skullAnchorMeshes = [];
  const filterStats = {
    helper: 0,
    decal: 0,
    sinus_cast: 0,
    ambiguous_placeholder: 0,
    stray: 0
  };

async function resolveGltfNodesBatched(parser, nodeCount, chunkSize = 150, onChunk = null) {
  const out = new Array(nodeCount);
  if (!parser || nodeCount <= 0) return out;
  for (let start = 0; start < nodeCount; start += chunkSize) {
    const end = Math.min(nodeCount, start + chunkSize);
    const slice = [];
    for (let i = start; i < end; i++) {
      slice.push(parser.getDependency('node', i).catch(() => null));
    }
    const resolved = await Promise.all(slice);
    for (let i = 0; i < resolved.length; i++) {
      out[start + i] = resolved[i];
    }
    if (typeof onChunk === 'function') onChunk(end, nodeCount);
    if (end < nodeCount) await new Promise((r) => setTimeout(r, 0));
  }
  return out;
}

  // Resolve each glTF node index to its exact Object3D in memory-safe batches
  // (prevents mobile Safari/Chrome OOM spikes from Promise.all across thousands of nodes).
  const sceneObjects = new Set();
  gltf.scene.traverse((o) => sceneObjects.add(o));
  const nodeObjects = await resolveGltfNodesBatched(gltf.parser, gltfNodes.length, 150, (done, total) => {
    const frac = total > 0 ? (done / total) : 1;
    const pct = Math.round(62 + frac * 12);
    setStageProgress(pct, `Preparing ${regionLabel} (${Math.round(frac * 100)}%)...`);
  });
  const nodeObjectSet = new Set(nodeObjects.filter(Boolean));

  nodeObjects.forEach((obj, nodeIdx) => {
    if (!obj || !sceneObjects.has(obj)) return;
    const nodeDef = gltfNodes[nodeIdx];
    if (!nodeDef || nodeDef.mesh === undefined) return;

    const rawName = (nodeDef.name || obj.name || `Structure_${nodeIdx}`).trim();
    const ancestors = getAncestors(nodeIdx);
    const meshDef = gltfMeshes[nodeDef.mesh];
    const prims = meshDef?.primitives || [];
    const materialNames = prims.map((p) => (p.material !== undefined ? (gltfMaterials[p.material]?.name || 'NONE') : 'NONE'));
    const primitiveModes = prims.map((p) => (p.mode !== undefined ? p.mode : 4));

    const decision = classifyZAnatomyNode(rawName, ancestors, materialNames, primitiveModes);
    if (!decision.keep) {
      if (decision.reason in filterStats) filterStats[decision.reason]++;
      else filterStats.stray++;
      return;
    }

    // Collect only this glTF node's own primitive Mesh(es), excluding descendant glTF child nodes
    const primMeshes = obj.isMesh
      ? [obj]
      : obj.children.filter((c) => c.isMesh && !nodeObjectSet.has(c));
    if (!primMeshes.length) return;

    keptRecords.push({
      rawName,
      ancestors,
      decision,
      primMeshes
    });
  });

  const allKeptKeySet = new Set(keptRecords.map((r) => r.rawName));
  const nextPartsData = {};
  const recordInfo = new Map();

  const createLayerMesh = (key, entry, geometry) => {
    const sysId = getSystemIdForEntry(entry);
    const baseColor = getBaseColorForEntry(entry, key);
    const sharedMat = getPooledBaseMaterial(sysId, entry, key, baseColor);

    const mesh = new THREE.Mesh(geometry, sharedMat);
    mesh.name = key;
    mesh.userData.system = sysId;
    mesh.userData.systems = Array.isArray(entry.systems) && entry.systems.length > 0 ? entry.systems : [sysId];
    mesh.userData.subtype = entry.subtype || null;
    mesh.userData.baseColor = baseColor;
    mesh.userData.baseMaterial = sharedMat;
    mesh.userData.materialPoolType = sharedMat.userData.__poolType;
    mesh.userData.isClonedMat = false;
    mesh.castShadow = sysId === 'bone' || sysId === 'teeth';
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
    // Static anatomy meshes never move except during Explode; freeze matrices to cut projectObject cost during orbit
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();

    systemGroups[sysId].add(mesh);
    meshMap.set(key, mesh);
    nextPartsData[key] = entry;
    return mesh;
  };

  const BUILD_CHUNK = 50;
  for (let ri = 0; ri < keptRecords.length; ri++) {
    const { rawName, ancestors, decision, primMeshes } = keptRecords[ri];
    const bakedGeos = primMeshes.map(bakePrimitiveGeometryToScene).filter(Boolean);
    if (!bakedGeos.length) continue;

    let geometry;
    if (bakedGeos.length === 1) {
      geometry = bakedGeos[0];
    } else {
      geometry = mergeGeometries(bakedGeos, false);
      bakedGeos.forEach((g) => g.dispose());
    }
    if (!geometry) continue;
    geometry.computeBoundingBox();

    let key = rawName;
    for (let n = 2; meshMap.has(key); n++) key = `${rawName} (${n})`;

    const entry = buildZAnatomyEntry(rawName, decision, ancestors, allKeptKeySet, geometry.boundingBox);
    const mesh = createLayerMesh(key, entry, geometry);
    recordInfo.set(key, { decision, ancestors });
    if (decision.isSkullAnchor) {
      skullAnchorMeshes.push(mesh);
    }

    if ((ri + 1) % BUILD_CHUNK === 0 || ri === keptRecords.length - 1) {
      const buildPct = 66 + ((ri + 1) / Math.max(1, keptRecords.length)) * 20;
      setStageProgress(buildPct, `Building ${regionLabel} (${Math.round(buildPct)}%)...`);
      await yieldFrame();
    }
  }

  // Bilateral completion safety net: mirror across the sagittal midline (scale.x = -1, winding & normals fixed)
  // for any half-modeled midline structure or any lateral structure whose opposite side is missing.
  const anchorBox = new THREE.Box3();
  skullAnchorMeshes.forEach((m) => anchorBox.union(m.geometry.boundingBox));
  const midX = anchorBox.isEmpty() ? 0 : anchorBox.getCenter(new THREE.Vector3()).x;
  const mirrorReport = { completedMidline: [], createdOpposite: [] };

  Array.from(meshMap.entries()).forEach(([key, mesh]) => {
    const entry = nextPartsData[key];
    const info = recordInfo.get(key);
    if (!entry || !info) return;
    const bb = mesh.geometry.boundingBox;
    const width = bb.max.x - bb.min.x;
    if (width < 0.002) return;
    const oneSided = bb.min.x > midX - 0.15 * width || bb.max.x < midX + 0.15 * width;
    if (!oneSided) return;

    const { side } = parseZAnatomyName(key, info.ancestors, bb);
    const ASYMMETRIC_VISCERAL_SYSTEMS = new Set([
      'digestive', 'respiratory', 'urinary', 'reproductive', 'cardiovascular', 'peritoneum', 'liver_segment'
    ]);
    const isAsymmetricOrgan = ASYMMETRIC_VISCERAL_SYSTEMS.has(entry.system) ||
      /\b(spleen|aorta|vena cava|azygos|hemiazygos|portal vein|brachiocephalic|thoracic duct|cisterna chyli)\b/i.test(key);
    if (!side && !entry.pair && !isAsymmetricOrgan && (entry.region === 'head_neck' || entry.system === 'bone')) {
      // Midline organ modeled as a single half (e.g. thyroid gland): merge in its mirror image
      const mirrored = mirrorGeometryAcrossMidline(mesh.geometry, midX);
      const merged = mergeGeometries([mesh.geometry, mirrored], false);
      mirrored.dispose();
      if (merged) {
        mesh.geometry.dispose();
        merged.computeBoundingBox();
        mesh.geometry = merged;
        mirrorReport.completedMidline.push(key);
      }
    } else if (side && !entry.pair) {
      const oppName = getOppositeSideName(key) || `${key} (mirrored)`;
      if (meshMap.has(oppName)) return;
      const mirroredGeo = mirrorGeometryAcrossMidline(mesh.geometry, midX);
      allKeptKeySet.add(oppName);
      const oppEntry = buildZAnatomyEntry(oppName, info.decision, info.ancestors, allKeptKeySet, mirroredGeo.boundingBox);
      oppEntry.pair = key;
      entry.pair = oppName;
      createLayerMesh(oppName, oppEntry, mirroredGeo);
      recordInfo.set(oppName, info);
      mirrorReport.createdOpposite.push(oppName);
    }
  });

  // Keep cachedWholeBodyGltf intact so future region switches reuse the decoded GLTF without re-fetching or re-decoding.

  partsData = nextPartsData;

  // Generate surface-anchored Z-Anatomy pins (preserving explicit saved coordinates, skipping ambiguous landmarks)
  let totalPinsGenerated = 0;
  let matchedMuscles = 0;
  const unmatchedMuscleNames = [];
  const pinEntries = Array.from(meshMap.entries());
  const PIN_CHUNK = 80;
  for (let pi = 0; pi < pinEntries.length; pi++) {
    const [key, mesh] = pinEntries[pi];
    const entry = partsData[key];
    if (!entry) continue;
    totalPinsGenerated += generateZAnatomyPinsForMesh(key, mesh, entry, midX);
    if (entry.system === 'muscle') {
      if (entry.muscleMatched) matchedMuscles++;
      else unmatchedMuscleNames.push(key);
    }
    if ((pi + 1) % PIN_CHUNK === 0 || pi === pinEntries.length - 1) {
      const pinPct = 88 + ((pi + 1) / Math.max(1, pinEntries.length)) * 9;
      setStageProgress(pinPct, `Preparing ${regionLabel} landmarks (${Math.round(pinPct)}%)...`);
      await yieldFrame();
    }
  }

  if (!meshMap.size) {
    loadingStatusEl.textContent = `No ${regionLabel} meshes found in whole_body_draco.glb.`;
    loadingStatusEl.classList.add('wrong');
    if (loadingOverlayEl) loadingOverlayEl.classList.add('hidden');
    isRegionLoading = false;
    renderLayersPanel();
    return;
  }

  // Anchor centering & scaling to cranial/facial skull bones for Head & Neck, or combined region bounding box otherwise
  skullRoot.updateMatrixWorld(true);
  const box = new THREE.Box3();
  if (activeRegions.size === 1 && activeRegions.has('head_neck') && skullAnchorMeshes.length > 0) {
    skullAnchorMeshes.forEach((m) => box.expandByObject(m));
  } else {
    box.setFromObject(bonesGroup.children.length > 0 ? bonesGroup : skullModels);
  }
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const desiredSize = activeRegions.size > 1 ? 3.8 : 3.2;
  skullScale = desiredSize / maxDim;

  // Store skull center in skullModels native space for outward surface-offsetting of 3D action arrows
  skullCenterInModels.copy(skullModels.worldToLocal(center.clone()));

  skullRoot.scale.setScalar(skullScale);
  skullRoot.position.copy(center).multiplyScalar(-skullScale);

  // Cache original positions & compute clean 2D/3D grid positions for Explode view
  cacheOriginalPositionsAndGrid();

  // Snap skull-base foramina pins (rotundum, ovale, spinosum, hypoglossal) to nerve/vessel-bone intersections
  if (activeRegions.has('head_neck')) {
    snapSkullBaseForaminaPins();
  }
  updateQuizGenreUI();

  skullRoot.updateMatrixWorld(true);
  sceneWorldBounds.setFromObject(skullRoot);
  if (!_hasCompletedInitialRegionLoad) {
    resetCameraToOverview({ immediate: true });
  }

  // Defer heavy indexing & pin audit until after the first rendered frame
  const runDeferredPostLoad = () => {
    try {
      runPinAudit(midX);
      buildSearchIndex();
      // One-time parent-tree coverage audit across loaded Nerves, Arteries, and Veins
      if (!window.__parentTreeAuditLogged) {
        window.__parentTreeAuditLogged = true;
        const unmappedNerves = [];
        const unmappedArteries = [];
        const unmappedVeins = [];
        let nTotal = 0, aTotal = 0, vTotal = 0;
        meshMap.forEach((_, k) => {
          if (typeof isFlattenedGHelperName === 'function' && isFlattenedGHelperName(k)) return;
          const e = partsData[k];
          if (!e) return;
          const sys = getSystemIdForEntry(e);
          const en0 = e.answers?.en?.[0] || k;
          const la0 = e.answers?.la?.[0] || '';
          const txt = normalizeAnatomyName(`${en0} ${la0} ${k}`);
          if (sys === 'nerve') {
            // Exclude CNS brainstem structures (e.g. Pons.l/.r) from peripheral/CN nerve audit
            if (/^pons(?:\.[lr])?$/i.test(k.trim())) return;
            nTotal++;
            if (!NERVE_PARENT_MAP.some((n) => n.rx.test(txt))) unmappedNerves.push(k);
          } else if (sys === 'vessel' || sys === 'artery' || sys === 'vein') {
            const isArt = /\b(artery|arteries|arteria|aorta|aortic|truncus)\b/i.test(txt);
            const isVein = /\b(vein|veins|vena|venae|vena cava|venous sinus|dural sinus|venous plexus)\b/i.test(txt);
            if (isArt && !isVein) {
              aTotal++;
              if (!VESSEL_PARENT_MAP.some((n) => n.kind === 'artery' && n.rx.test(txt))) unmappedArteries.push(k);
            } else if (isVein) {
              vTotal++;
              if (!VESSEL_PARENT_MAP.some((n) => n.kind === 'vein' && n.rx.test(txt))) unmappedVeins.push(k);
            }
          }
        });
        console.info('[ParentTreeAudit]', {
          nerves: `${nTotal - unmappedNerves.length}/${nTotal}`,
          arteries: `${aTotal - unmappedArteries.length}/${aTotal}`,
          veins: `${vTotal - unmappedVeins.length}/${vTotal}`,
          unmappedNerves: JSON.stringify(unmappedNerves),
          unmappedArteries: JSON.stringify(unmappedArteries),
          unmappedVeins: JSON.stringify(unmappedVeins)
        });
      }
    } catch (err) {
      console.warn('Deferred post-load indexing failed:', err);
    }
  };
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(runDeferredPostLoad, { timeout: 600 });
  } else {
    setTimeout(runDeferredPostLoad, 0);
  }

  const layerSummary = {};
  ALL_SYSTEM_ORDER.forEach((s) => { layerSummary[s] = systemGroups[s].children.length; });
  console.info('[Z-Anatomy GLB Loaded]', {
    keptByLayer: layerSummary,
    totalKept: meshMap.size,
    pinsGenerated: totalPinsGenerated,
    muscleMatchStats: {
      matched: matchedMuscles,
      total: matchedMuscles + unmatchedMuscleNames.length,
      unmatched: unmatchedMuscleNames
    },
    mirroredMidlineHalves: mirrorReport.completedMidline,
    mirroredMissingSides: mirrorReport.createdOpposite,
    filteredOut: filterStats
  });
  _bvhIdleQueue = [];
  if (typeof scheduleBvhIdleWarmup === 'function') scheduleBvhIdleWarmup();

  setStageProgress(100, `${regionLabel} ready`);
  await yieldFrame();
  loadingStatusEl.classList.add('hidden');
  if (loadingBarFillEl) loadingBarFillEl.style.width = '100%';
  if (loadingOverlayEl) loadingOverlayEl.classList.add('hidden');
  if (typeof updateIntroLoadProgress === 'function') updateIntroLoadProgress(100, true);
  } catch (parseErr) {
    console.error('[Z-Anatomy] Post-fetch parse/build error:', parseErr);
    const detail = String(parseErr?.message || parseErr || 'Parse error');
    const msg = `Model setup failed: ${detail}`;
    if (loadingStatusEl) {
      loadingStatusEl.textContent = msg;
      loadingStatusEl.classList.remove('hidden');
      loadingStatusEl.classList.add('wrong');
    }
    if (loadingOverlayTextEl) loadingOverlayTextEl.textContent = msg;
    if (typeof introProgressStatusOverride !== 'undefined') introProgressStatusOverride = msg;
    if (loadingOverlayEl) loadingOverlayEl.classList.add('hidden');
    isRegionLoading = false;
    renderLayersPanel();
    return;
  }
  updateRegionButtonsUI();
  ALL_SYSTEM_ORDER.forEach((sysId) => {
    if (systemGroups[sysId]) {
      systemGroups[sysId].visible = Boolean(layerVisibility[sysId]);
    }
  });
  syncDerivedLayerVisibility();
  meshMap.forEach((mesh, key) => {
    mesh.visible = !hiddenKeys.has(key);
  });
  resizeViewport();
  skullRoot.updateMatrixWorld(true);
  sceneWorldBounds.setFromObject(skullRoot);
  resetCameraToOverview({ immediate: !_hasCompletedInitialRegionLoad });
  _hasCompletedInitialRegionLoad = true;
  updateSlicePlane();
  renderLayersPanel();
  applyBoneOpacityUI();
  updateDissectionUI();
  updateQuizGenreUI();
  if (floatingInfoToggleLabel) {
    floatingInfoToggleLabel.textContent = floatingInfoSheet?.classList.contains('expanded') ? tUI('tapToCollapse') : tUI('tapToExpand');
  }
  renderStatsSummary();
  if (appMode === 'explore') {
    refreshExploreHighlights();
  }
  if (typeof updatePinScales === 'function') updatePinScales(true);
  renderer.render(scene, camera);
  isRegionLoading = false;
}

// 4. Mesh Visual State & Geometry Bounding Box Helpers
const OUTER_SUPERFICIAL_BONES = new Set([
  'Frontal bone', 'Parietal bone.l', 'Parietal bone.r', 'Occipital bone',
  'Temporal bone.l', 'Temporal bone.r', 'Mandible',
  'Maxilla.l', 'Maxilla.r', 'Zygomatic bone.l', 'Zygomatic bone.r',
  'Nasal bone.l', 'Nasal bone.r'
]);

const QUIZ_TYPE_HIGHLIGHT = {
  bone: {
    label: 'Bone',
    prompt: 'Which bone is highlighted?',
    pinPrompt: 'Which bone landmark is highlighted?',
    color: 0xf43f5e,
    emissive: 0xbe123c,
    badgeBg: 'rgba(244, 63, 94, 0.18)',
    badgeBorder: '#f43f5e',
    badgeText: '#fda4af'
  },
  muscle: {
    label: 'Muscle',
    prompt: 'Which muscle is highlighted?',
    color: 0xf97316,
    emissive: 0xc2410c,
    badgeBg: 'rgba(249, 115, 22, 0.18)',
    badgeBorder: '#f97316',
    badgeText: '#fdba74'
  },
  nerve: {
    label: 'Nerve',
    prompt: 'Which nerve is highlighted?',
    color: 0xfacc15,
    emissive: 0xca8a04,
    badgeBg: 'rgba(250, 204, 21, 0.18)',
    badgeBorder: '#facc15',
    badgeText: '#fef08a'
  },
  artery: {
    label: 'Artery',
    prompt: 'Which artery is highlighted?',
    color: 0xef4444,
    emissive: 0xb91c1c,
    badgeBg: 'rgba(239, 68, 68, 0.18)',
    badgeBorder: '#ef4444',
    badgeText: '#fca5a5'
  },
  vein: {
    label: 'Vein',
    prompt: 'Which vein is highlighted?',
    color: 0x38bdf8,
    emissive: 0x0284c7,
    badgeBg: 'rgba(56, 189, 248, 0.18)',
    badgeBorder: '#38bdf8',
    badgeText: '#bae6fd'
  },
  teeth: {
    label: 'Tooth',
    prompt: 'Which tooth is highlighted?',
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    badgeBg: 'rgba(224, 242, 254, 0.18)',
    badgeBorder: '#7dd3fc',
    badgeText: '#e0f2fe'
  },
  gland: {
    label: 'Gland',
    prompt: 'Which gland is highlighted?',
    color: 0xa855f7,
    emissive: 0x7e22ce,
    badgeBg: 'rgba(168, 85, 247, 0.18)',
    badgeBorder: '#a855f7',
    badgeText: '#d8b4fe'
  },
  sense: {
    label: 'Sensory',
    prompt: 'Which sensory / brain structure is highlighted?',
    color: 0x2dd4bf,
    emissive: 0x0f766e,
    badgeBg: 'rgba(45, 212, 191, 0.18)',
    badgeBorder: '#2dd4bf',
    badgeText: '#99f6e4'
  }
};

function getQuizHighlightStyle(item) {
  if (!item) return QUIZ_TYPE_HIGHLIGHT.bone;
  const sysId = item.system || 'bone';
  if (sysId === 'vessel') {
    const subtype = partsData[item.key]?.subtype;
    return subtype === 'vein' ? QUIZ_TYPE_HIGHLIGHT.vein : QUIZ_TYPE_HIGHLIGHT.artery;
  }
  return QUIZ_TYPE_HIGHLIGHT[sysId] || QUIZ_TYPE_HIGHLIGHT.bone;
}

// Shared pool for non-hovered ghost/semi/abdomen-wall/region-bone/target-soft materials
// so 800+ surrounding meshes in clip/abdomen/fade mode never clone per-mesh materials.
const STATE_MATERIAL_POOL = new Map();

function _getPooledStateMaterial(mesh, poolKey, configureFn) {
  let pooled = STATE_MATERIAL_POOL.get(poolKey);
  if (!pooled) {
    const src = mesh?.userData?.baseMaterial || mesh?.material;
    if (!src || typeof src.clone !== 'function') return null;
    pooled = src.clone();
    configureFn(pooled);
    pooled.userData = { ...(src.userData || {}), __isSharedBaseMat: true, __isSharedStateMat: true };
    pooled.needsUpdate = true;
    STATE_MATERIAL_POOL.set(poolKey, pooled);
  }
  return pooled;
}

function setMeshState(mesh, state, customStyle = null, { forceOpaque = false } = {}) {
  if (!mesh) return;
  let mat = mesh.material;
  if (!mat) return;
  // Never mutate shared translucent ghost material (MeshBasicMaterial has no .emissive)
  if ((_budgetedGhostMat && mat === _budgetedGhostMat) || !mat.emissive) return;

  // Return unmodified meshes directly to their pooled shared base material (zero clones & zero shader recompiles!)
  if (state === 'base') {
    if (!forceOpaque && mesh.userData?.system === 'bone' && boneOpacity < 0.99 && mesh.userData?.baseMaterial) {
      const ghostBoneMat = getPooledGhostBoneMaterial(mesh, boneOpacity);
      if (ghostBoneMat) {
        releaseClonedMaterial(mesh, ghostBoneMat);
        return;
      }
    }
    if (mesh.userData?.baseMaterial && (!forceOpaque || mesh.userData?.subtype !== 'eye-cornea')) {
      releaseClonedMaterial(mesh, mesh.userData.baseMaterial);
      return;
    }
  }

  // Pool uniform ghost / semi / region-bone / abdomen-wall / target-soft materials across all meshes
  if (state === 'ghost' || state === 'quiz-ghost') {
    const nextOpacity = state === 'quiz-ghost' ? 0.13 : ((isolatedKey && boneOpacity < 0.99) ? 0.03 : 0.08);
    const poolKey = `${state}|${nextOpacity.toFixed(2)}|${mesh.userData?.materialPoolType || 'std'}`;
    const pooled = _getPooledStateMaterial(mesh, poolKey, (m) => {
      m.color.setHex(GHOST_COLOR);
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
      m.transparent = true;
      m.opacity = nextOpacity;
      m.depthWrite = false;
    });
    if (pooled) {
      releaseClonedMaterial(mesh, pooled);
      return;
    }
  }

  const baseHex = mesh.userData?.baseColor ?? BASE_COLOR;

  if (state === 'semi' || state === 'origin-semi' || state === 'region-bone' || state === 'abdomen-wall') {
    const nextOpacity = state === 'origin-semi'
      ? 0.52
      : state === 'region-bone'
        ? 0.50
        : state === 'abdomen-wall'
          ? 0.25
          : 0.30;
    const poolKey = `${state}|${nextOpacity.toFixed(2)}|${baseHex}|${mesh.userData?.materialPoolType || 'std'}`;
    const pooled = _getPooledStateMaterial(mesh, poolKey, (m) => {
      m.color.setHex(baseHex);
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
      m.transparent = true;
      m.opacity = nextOpacity;
      m.depthWrite = false;
    });
    if (pooled) {
      releaseClonedMaterial(mesh, pooled);
      return;
    }
  }

  if (state === 'target-soft') {
    const poolKey = `target-soft|${mesh.userData?.materialPoolType || 'std'}`;
    const pooled = _getPooledStateMaterial(mesh, poolKey, (m) => {
      m.color.setHex(0xe11d48);
      m.emissive.setHex(0x881337);
      m.emissiveIntensity = 0.16;
      m.transparent = true;
      m.opacity = 0.24;
      m.depthWrite = false;
    });
    if (pooled) {
      releaseClonedMaterial(mesh, pooled);
      return;
    }
  }

  // Lazily clone from the shared base material ONLY while a mesh is actively highlighted/isolated
  const isOpaqueState =
    state === 'highlight' ||
    state === 'quiz-highlight' ||
    state === 'pathway-highlight' ||
    state === 'hover' ||
    state === 'correct' ||
    (state === 'isolated' && (forceOpaque || !(mesh.userData?.system === 'bone' && boneOpacity < 0.99)));
  mat = ensureClonedMaterial(mesh, { fromBase: isOpaqueState });
  if (!mat || !mat.emissive) return;

  if (state === 'pathway-highlight') {
    const changed = mat.transparent !== false || mat.depthWrite !== true;
    mat.transparent = false;
    mat.opacity = 1;
    mat.depthWrite = true;
    mat.color.setHex(0xfacc15);
    mat.emissive.setHex(0xd97706);
    mat.emissiveIntensity = 0.58;
    if (changed) mat.needsUpdate = true;
    return;
  }

  // Allow adjusting/ghosting bone opacity even on an isolated bone so nerves & foramina pins remain visible through it
  if (state === 'isolated' && !forceOpaque && mesh.userData?.system === 'bone' && boneOpacity < 0.99) {
    const nextDepthWrite = boneOpacity >= 0.85;
    const changed = mat.transparent !== true || mat.depthWrite !== nextDepthWrite;
    mat.color.setHex(baseHex);
    mat.emissive.setHex(highlightEmissiveHex);
    mat.emissiveIntensity = 0.14;
    mat.transparent = true;
    mat.opacity = boneOpacity;
    mat.depthWrite = nextDepthWrite;
    if (changed) mat.needsUpdate = true;
    return;
  }

  if (mat.transparent !== false || mat.opacity < 1 || mat.depthWrite !== true) {
    const shaderChanged = mat.transparent !== false || mat.depthWrite !== true;
    mat.transparent = false;
    mat.opacity = 1;
    mat.depthWrite = true;
    if (shaderChanged) mat.needsUpdate = true;
  }

  if (state === 'quiz-highlight') {
    const hlCol = customStyle?.color ?? highlightColorHex;
    const hlEm = customStyle?.emissive ?? highlightEmissiveHex;
    mat.color.setHex(hlCol);
    mat.emissive.setHex(hlEm);
    mat.emissiveIntensity = 0.48;
  } else if (state === 'highlight') {
    mat.color.setHex(highlightColorHex);
    mat.emissive.setHex(highlightEmissiveHex);
    mat.emissiveIntensity = 0.35;
  } else if (state === 'isolated') {
    mat.color.setHex(baseHex);
    mat.emissive.setHex(highlightEmissiveHex);
    mat.emissiveIntensity = 0.14;
  } else if (state === 'hover') {
    mat.color.setHex(hoverColorHex);
    mat.emissive.setHex(highlightColorHex);
    mat.emissiveIntensity = 0.22;
  } else if (state === 'correct') {
    mat.color.setHex(CORRECT_COLOR);
    mat.emissive.setHex(CORRECT_EMISSIVE);
    mat.emissiveIntensity = 0.4;
  } else {
    mat.color.setHex(baseHex);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
  }
}

// Apply a subtle hover emissive tint ON TOP of whatever state the mesh already has
// without flipping transparent/depthWrite or triggering material.needsUpdate
function applyHoverTintOnTop(mesh) {
  if (!mesh || !mesh.visible) return;
  if (typeof isSurgicalRegionGhostActive === 'function' && isSurgicalRegionGhostActive()) {
    if (!mesh.name || !isKeyPermittedByActiveRegion(mesh.name)) return;
  }
  const mat = ensureClonedMaterial(mesh, { fromBase: false });
  if (!mat || !mat.emissive) return;
  const tintHex = hideMode ? 0xef4444 : highlightColorHex;
  const baseIntensity = Number.isFinite(mat.emissiveIntensity) ? mat.emissiveIntensity : 0;
  mat.emissive.setHex(tintHex);
  mat.emissiveIntensity = Math.min(0.75, baseIntensity + 0.22);
}

function _resolveWindowTargetState(key) {
  if (appMode === 'quiz') {
    const pairKey = targetItem?.kind === 'organ' ? partsData[targetItem.key]?.pair : null;
    if (key === targetKey || (pairKey && key === pairKey)) {
      if (isTransitioning && targetItem?.kind === 'organ') {
        return { state: 'correct', customStyle: null };
      }
      if (targetItem?.kind === 'pin') {
        return { state: 'isolated', customStyle: null };
      }
      if (targetItem?.kind === 'meta' && ((typeof _quizMetaHighlightExpired !== 'undefined' && _quizMetaHighlightExpired) || (typeof getActiveQuizRules === 'function' && getActiveQuizRules(targetItem).highlightBehavior === 'none'))) {
        return { state: 'isolated', customStyle: null };
      }
      return { state: 'quiz-highlight', customStyle: getQuizHighlightStyle(targetItem) };
    }
    return { state: 'isolated', customStyle: null };
  }
  if (selectedExploreKeys.has(key) || key === selectedExploreKey) {
    return { state: 'highlight', customStyle: null };
  }
  return { state: 'isolated', customStyle: null };
}

function _resolveBaseModeVisualState(mesh, key) {
  if (appMode === 'quiz') {
    if (key && quizTempHiddenKeys.has(key)) return { visible: false };
    const pairKey = targetItem?.kind === 'organ' ? partsData[targetItem.key]?.pair : null;
    if (key && (key === targetKey || (pairKey && key === pairKey))) {
      if (quizInteractionMode === 'find' && !isRevealed && !isTransitioning) {
        return { visible: true, state: 'base', customStyle: null };
      }
      if (isTransitioning && targetItem?.kind === 'organ') {
        return { visible: true, state: 'correct', customStyle: null };
      }
      if (targetItem?.kind === 'pin') {
        return { visible: true, state: 'isolated', customStyle: null };
      }
      if (targetItem?.kind === 'meta' && ((typeof _quizMetaHighlightExpired !== 'undefined' && _quizMetaHighlightExpired) || (typeof getActiveQuizRules === 'function' && getActiveQuizRules(targetItem).highlightBehavior === 'none'))) {
        return { visible: true, state: 'base', customStyle: null };
      }
      return { visible: true, state: 'quiz-highlight', customStyle: getQuizHighlightStyle(targetItem) };
    }
    if (key && quizGhostKeys.has(key)) {
      return { visible: true, state: 'quiz-ghost', customStyle: null };
    }
    return { visible: true, state: 'base', customStyle: null };
  }

  // Explore Mode branches (matching refreshExploreHighlights priority order)
  if (isolatedKeys.size > 0) {
    if (!isolatedKeys.has(key)) return { visible: false };
    if (selectedExploreKeys.has(key) || key === selectedExploreKey) {
      return { visible: true, state: 'highlight', customStyle: null };
    }
    return { visible: true, state: 'isolated', customStyle: null };
  }

  if (isolatedKey && meshMap.has(isolatedKey)) {
    if (key === isolatedKey) return { visible: true, state: 'isolated', customStyle: null };
    const isolatedSys = getSystemIdForEntry(partsData[isolatedKey]);
    if (
      isolatedSys === 'bone' &&
      showNervesWhenIsolated &&
      layerVisibility.nerve &&
      mesh.userData?.system === 'nerve'
    ) {
      return { visible: true, state: 'base', customStyle: null };
    }
    return { visible: false };
  }

  if (fadeOthersKey && meshMap.has(fadeOthersKey)) {
    if (key === fadeOthersKey || selectedExploreKeys.has(key)) return { visible: true, state: 'isolated', customStyle: null };
    if (typeof extraLineageRevealKeys !== 'undefined' && extraLineageRevealKeys.has(key)) {
      return { visible: true, state: 'base', customStyle: { opacity: 0.42 } };
    }
    if (typeof extraQuizInnervationRevealActive !== 'undefined' && extraQuizInnervationRevealActive) {
      // Keep only outer bony reference shell ghosted to prevent transparent overdraw during orbit
      if (mesh.userData?.system === 'bone') {
        return { visible: true, state: 'ghost', customStyle: null };
      }
      return { visible: false };
    }
    return { visible: false };
  }

  if (
    abdomenGridActive &&
    activeAbdomenCellId &&
    activeAbdomenOrganKeys &&
    activeAbdomenWallKeys &&
    (activeAbdomenOrganKeys.size > 0 || activeAbdomenWallKeys.size > 0)
  ) {
    if (activeAbdomenOrganKeys.has(key)) return { visible: true, state: 'isolated', customStyle: null };
    if (activeAbdomenWallKeys.has(key)) return { visible: true, state: 'abdomen-wall', customStyle: null };
    return { visible: true, state: 'ghost', customStyle: null };
  }

  if (tempCourseOverlayGroup && tempCourseOverlayGroup.children.length > 0) {
    const hasLightOverlayGhost = Boolean(
      tempGhostBodyGroup &&
      tempGhostBodyGroup.visible &&
      tempGhostBodyGroup.children.some((c) => c.userData?.isGhostShellMesh)
    );
    if (hasLightOverlayGhost) return { visible: false };
    return { visible: true, state: 'ghost', customStyle: null };
  }

  if (activeCourseTraceKey && activeCourseTraceKeys && activeCourseTraceKeys.size > 0) {
    const isNerveTrace = Boolean(typeof getCourseCranialNerveFamily === 'function' && getCourseCranialNerveFamily(activeCourseTraceKey));
    if (activeCourseTraceKeys.has(key)) {
      return { visible: true, state: isNerveTrace ? 'pathway-highlight' : 'isolated', customStyle: null };
    }
    if (activeCourseTraceTargetKeys && activeCourseTraceTargetKeys.has(key)) {
      return { visible: true, state: 'target-soft', customStyle: null };
    }
    const hasLightGhostShell = Boolean(
      tempGhostBodyGroup &&
      tempGhostBodyGroup.visible &&
      tempGhostBodyGroup.children.some((c) => c.userData?.isGhostShellMesh)
    );
    if (hasLightGhostShell) return { visible: false };
    return { visible: true, state: 'ghost', customStyle: null };
  }

  if (activeSurgicalRegionKeys && activeSurgicalRegionId && activeSurgicalRegionKeys.size > 0) {
    if (surgicalViewMode === 'normal') {
      if (activeSurgicalRegionBoneKeys && activeSurgicalRegionBoneKeys.has(key)) {
        return { visible: true, state: 'base', customStyle: null };
      }
      if (activeSurgicalRegionKeys.has(key)) {
        return { visible: true, state: 'isolated', customStyle: null };
      }
      return { visible: true, state: 'base', customStyle: null };
    }
    const isBone = activeSurgicalRegionBoneKeys && activeSurgicalRegionBoneKeys.has(key);
    const isPrimary = activeSurgicalRegionKeys.has(key);
    const isNerveKey = activeSurgicalNerveKeys && activeSurgicalNerveKeys.has(key);
    const isVesselKey = activeSurgicalVesselKeys && activeSurgicalVesselKeys.has(key);
    const isPassNerve = surgicalIsolateNerves && isNerveKey;
    const isPassVessel = surgicalIsolateVessels && isVesselKey;
    const blockedByLayerCheck = (!surgicalIsolateNerves && isNerveKey) || (!surgicalIsolateVessels && isVesselKey);
    if (isPassNerve || isPassVessel) return { visible: true, state: 'base', customStyle: null };
    if (isBone) return { visible: true, state: 'region-bone', customStyle: null };
    if (isPrimary && !blockedByLayerCheck) return { visible: true, state: 'isolated', customStyle: null };
    if (surgicalViewMode === 'fade') {
      const hasLightGhost = Boolean(
        tempGhostBodyGroup &&
        tempGhostBodyGroup.visible &&
        tempGhostBodyGroup.children.some((c) => c.userData?.isGhostShellMesh)
      );
      if (hasLightGhost) return { visible: false };
      return { visible: true, state: 'semi', customStyle: null };
    }
    return { visible: false };
  }

  if (searchFocusState?.kind === 'pathway') {
    if (searchFocusState.nerveKeys.has(key)) return { visible: true, state: 'pathway-highlight', customStyle: null };
    if (searchFocusState.originKeys.has(key)) return { visible: true, state: 'origin-semi', customStyle: null };
    if (searchFocusState.contextBoneKeys.has(key)) return { visible: true, state: 'semi', customStyle: null };
    return { visible: false };
  }

  if (searchFocusState && meshMap.has(searchFocusState.targetKey)) {
    const isCnTarget = Boolean(
      typeof getCourseCranialNerveFamily === 'function' &&
      getCourseCranialNerveFamily(searchFocusState.targetKey)
    );
    if (key === searchFocusState.targetKey) {
      return { visible: true, state: searchFocusState.isPinFocus ? 'isolated' : 'highlight', customStyle: null };
    }
    if (isCnTarget) {
      if (searchFocusState.neighborKeys && searchFocusState.neighborKeys.has(key)) {
        return { visible: true, state: 'base', customStyle: null };
      }
      return { visible: false };
    }
    return { visible: true, state: 'base', customStyle: null };
  }

  // Default Explore state
  if (selectedExploreKeys.has(key) || key === selectedExploreKey) {
    return { visible: true, state: 'highlight', customStyle: null };
  }
  return { visible: true, state: 'base', customStyle: null };
}

// Single source of truth for mesh visibility, transparency, opacity, and emissive state.
// Priority order:
//   1. hiddenByUserSet (always wins)
//   2. pulseHighlightKeys (active 4s highlight, opaque without hiding neighbors)
//   3. isWindowActive() (target/kept opaque, window-faded faded, window-hidden hidden)
//   4. hoveredMesh (subtle hover tint layered on top of resolved state)
//   5. Default / active layer state
function applyMeshVisualState(mesh) {
  if (!mesh || mesh.userData?.isGhostShellMesh) return;
  const key = mesh.name || '';

  // 1. User-hidden always wins
  if (hiddenByUserSet.has(mesh) || (key && hiddenKeys.has(key))) {
    mesh.visible = false;
    releaseClonedMaterial(mesh);
    return;
  }

  // 1b. Multi-Select ghosted structures ALWAYS stay ghosted across hover / clearHover
  if (key && typeof _multiSelectGhostedKeys !== 'undefined' && _multiSelectGhostedKeys.has(key)) {
    mesh.visible = true;
    setMeshState(mesh, 'ghost');
    if (hoveredMesh === mesh || hoveredKey === key) applyHoverTintOnTop(mesh);
    return;
  }

  // 1c. Multi-Select color-tagged structures retain their distinct amber tag tint across hover / orbit
  if (key && typeof _multiSelectTaggedKeys !== 'undefined' && _multiSelectTaggedKeys.has(key)) {
    mesh.visible = true;
    const mat = ensureClonedMaterial(mesh, { fromBase: true });
    if (mat && mat.emissive) {
      const shaderChanged = mat.transparent !== false || mat.depthWrite !== true;
      mat.transparent = false;
      mat.opacity = 1;
      mat.depthWrite = true;
      if (shaderChanged) mat.needsUpdate = true;
      mat.emissive.setHex(0xf59e0b);
      mat.emissiveIntensity = (hoveredMesh === mesh || hoveredKey === key) ? 0.85 : 0.62;
    }
    return;
  }

  // 2. Active pulse highlight (opaque & glowing, never hides neighbors)
  if (key && pulseHighlightKeys.has(key)) {
    mesh.visible = true;
    const mat = ensureClonedMaterial(mesh, { fromBase: true });
    if (mat && mat.emissive) {
      const shaderChanged = mat.transparent !== false || mat.depthWrite !== true;
      mat.transparent = false;
      mat.opacity = 1;
      mat.depthWrite = true;
      if (shaderChanged) mat.needsUpdate = true;
      mat.emissive.setHex(0x38bdf8);
      if (!Number.isFinite(mat.emissiveIntensity) || mat.emissiveIntensity <= 0) {
        mat.emissiveIntensity = 0.55;
      }
    }
    return;
  }

  const isHovered = hoveredMesh === mesh || (key && hoveredKey === key);

  // 3. Active Context Window (Open Window)
  if (isWindowActive()) {
    if (key && _budgetedContextActiveKeys.has(key)) {
      mesh.visible = false;
      releaseClonedMaterial(mesh);
      return;
    }
    if (key && _budgetedContextFadedKeys.has(key)) {
      mesh.visible = true;
      setMeshState(mesh, 'quiz-ghost');
      if (isHovered) applyHoverTintOnTop(mesh);
      return;
    }
    if (key && _budgetedContextTargetKeys.has(key)) {
      mesh.visible = true;
      mesh.renderOrder = 10;
      const ts = _resolveWindowTargetState(key);
      setMeshState(mesh, ts.state, ts.customStyle, { forceOpaque: true });
      if (isHovered) applyHoverTintOnTop(mesh);
      return;
    }
  }

  // 5. Default / active mode layer state
  const resolved = _resolveBaseModeVisualState(mesh, key);
  if (!resolved.visible) {
    mesh.visible = false;
    releaseClonedMaterial(mesh);
    return;
  }
  mesh.visible = true;
  setMeshState(mesh, resolved.state, resolved.customStyle);

  // 4. Subtle hover tint layered on top of whatever state it already has
  if (isHovered) {
    applyHoverTintOnTop(mesh);
  }
}

function resetColors() {
  meshMap.forEach((mesh) => setMeshState(mesh, 'base'));
}

function getBoneWorldBox(mesh) {
  mesh.updateWorldMatrix(true, false);
  if (!mesh.geometry.boundingBox) {
    mesh.geometry.computeBoundingBox();
  }
  return mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
}

function getActiveRegionsWorldBounds() {
  const box = new THREE.Box3();
  meshMap.forEach((mesh, key) => {
    const entry = partsData[key];
    const entryRegions = Array.isArray(entry?.regions) && entry.regions.length > 0
      ? entry.regions
      : [entry?.region || 'head_neck'];
    const isOverride = getSystemsForEntry(entry).some((s) => activeSystemOverrides.has(s));
    if ((isOverride || entryRegions.some((r) => activeRegions.has(r))) && mesh.visible) {
      box.union(getBoneWorldBox(mesh));
    }
  });
  if (box.isEmpty()) {
    meshMap.forEach((mesh) => {
      if (mesh.visible) box.union(getBoneWorldBox(mesh));
    });
  }
  if (box.isEmpty()) return sceneWorldBounds.clone();
  return box;
}

function focusCameraOnMeshes(targetMeshes) {
  const list = Array.isArray(targetMeshes)
    ? targetMeshes.filter((m) => m && m.isObject3D && m.visible !== false)
    : [];
  if (!list.length) return;
  const box = new THREE.Box3();
  for (let i = 0; i < list.length; i++) {
    box.expandByObject(list[i]);
  }
  if (box.isEmpty()) return;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.01);
  const sphereRadius = Math.max(0.03, maxDim * 0.55);

  const fovRad = THREE.MathUtils.degToRad(camera.fov || 40);
  const idealDist = (sphereRadius / Math.sin(fovRad * 0.5)) * 2.15;
  const dist = Math.max(0.28, Math.min(2.6, idealDist));

  // Approach from the structure's outward-facing side relative to body/head midline
  const bodyCenter = (typeof sceneWorldBounds !== 'undefined' && !sceneWorldBounds.isEmpty())
    ? sceneWorldBounds.getCenter(new THREE.Vector3())
    : new THREE.Vector3(0, center.y, 0);
  const outDir = new THREE.Vector3(center.x - bodyCenter.x, 0, center.z - bodyCenter.z);
  if (outDir.lengthSq() < 0.0008) {
    outDir.set(0, 0, 1);
  } else {
    outDir.normalize();
    // Keep a gentle frontal bias so midline-ish structures remain readable
    outDir.z += 0.35;
    outDir.normalize();
  }
  outDir.y = 0.16;
  outDir.normalize();

  targetLerpGoal = center.clone();
  cameraLerpGoal = center.clone().addScaledVector(outDir, dist);
  _camTransition = null;
  requestRender();
}

function focusCameraOnKeys(keys) {
  const box = new THREE.Box3();
  keys.forEach((k) => {
    const mesh = meshMap.get(k);
    if (mesh) box.union(getBoneWorldBox(mesh));
    if (typeof tempGhostMeshByKey !== 'undefined' && tempGhostMeshByKey.has(k)) {
      tempGhostMeshByKey.get(k).forEach((gm) => {
        if (gm && gm.visible) box.union(getBoneWorldBox(gm));
      });
    }
  });
  if (box.isEmpty()) return;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 0.5;

  const viewDir = camera.position.clone().sub(controls.target);
  if (viewDir.lengthSq() < 0.0001) viewDir.set(0, 0.1, 1);
  viewDir.normalize();

  const idealDist = Math.max(1.0, Math.min(5.2, maxDim * 2.4));
  const nextTarget = center.clone();
  const nextCamPos = center.clone().addScaledVector(viewDir, idealDist);
  startSmoothCameraFocus(nextTarget, nextCamPos, 400);
}

function focusCameraOnBone(key) {
  const mesh = meshMap.get(key);
  if (!mesh) return;
  const box = getBoneWorldBox(mesh);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 0.5;

  const viewDir = camera.position.clone().sub(controls.target);
  if (viewDir.lengthSq() < 0.0001) viewDir.set(0, 0.1, 1);
  viewDir.normalize();

  const idealDist = Math.max(1.0, Math.min(4.2, maxDim * 2.8));
  const nextTarget = center.clone();
  const nextCamPos = center.clone().addScaledVector(viewDir, idealDist);
  startSmoothCameraFocus(nextTarget, nextCamPos, 400);
}

function resetCameraToOverview({ immediate = false } = {}) {
  let nextTarget;
  let nextCamPos;
  if (meshMap.size === 0) {
    nextTarget = DEFAULT_TARGET.clone();
    nextCamPos = DEFAULT_CAMERA_POS.clone();
  } else {
    const box = getActiveRegionsWorldBounds();
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const vFov = THREE.MathUtils.degToRad(camera.fov) * 0.5;
    const hFov = Math.atan(Math.tan(vFov) * (camera.aspect || 1));
    const distV = (size.y * 0.5) / Math.tan(vFov);
    const distH = (size.x * 0.5) / Math.tan(hFov);
    const dist = Math.max(distV, distH, 1.0) * 1.18 + (size.z * 0.5);
    const dir = DEFAULT_CAMERA_POS.clone().sub(DEFAULT_TARGET).normalize();
    nextTarget = center;
    nextCamPos = center.clone().addScaledVector(dir, dist);
  }
  if (immediate) {
    _camTransition = null;
    targetLerpGoal = null;
    cameraLerpGoal = null;
    controls.target.copy(nextTarget);
    camera.position.copy(nextCamPos);
    controls.update();
  } else {
    startSmoothCameraFocus(nextTarget, nextCamPos, 400);
  }
}

// 4B. 3-Plane Cross-Section / Clipping & Anatomical View Presets
let _prevSliceAxis = 'off';
let _sliceMeshBounds = [];
let _sliceRafId = 0;
let _isScrubbingSlice = false;
let _sliceOverlayEl = null;
let _sliceLeftColEl = null;
let _sliceRightColEl = null;
let _sliceLastSetKey = '';
let _sliceActiveItems = [];
let _sliceLastPlaneVal = 0;
const CT_COLLAPSE_STORAGE_KEY = 'anatomy_ct_group_collapse_v1';
const _savedCtCollapseState = loadJSONStorage(CT_COLLAPSE_STORAGE_KEY, {});
const _ctCollapsedGroups = new Set(Array.isArray(_savedCtCollapseState.collapsed) ? _savedCtCollapseState.collapsed : []);
const _ctExpandedGroups = new Set(Array.isArray(_savedCtCollapseState.expanded) ? _savedCtCollapseState.expanded : []);
function saveCtCollapseState() {
  try {
    localStorage.setItem(CT_COLLAPSE_STORAGE_KEY, JSON.stringify({
      collapsed: Array.from(_ctCollapsedGroups),
      expanded: Array.from(_ctExpandedGroups)
    }));
  } catch {}
}
const _slicePoolItems = [];
let _sliceSvgEl = null;
const _sliceTmpBox = new THREE.Box3();
const _sliceTmpCenter = new THREE.Vector3();
const _sliceOrientSizeVec = new THREE.Vector3();
const _sliceOrientDirVec = new THREE.Vector3();
const _sliceOrientTargetScratch = new THREE.Vector3();
const _sliceOrientCamScratch = new THREE.Vector3();
const SLICE_PRIORITY = {
  cardiovascular: 100, respiratory: 95, digestive: 90, urinary: 85,
  endocrine: 80, gland: 78, sense: 75, vessel: 72, nerve: 68,
  bone: 58, muscle: 48, teeth: 30
};

function getSliceCategoryColor(sys, key, mesh) {
  const hex = mesh?.userData?.baseColor;
  if (typeof hex === 'number' && Number.isFinite(hex)) {
    return `#${hex.toString(16).padStart(6, '0')}`;
  }
  const cfg = typeof SYSTEM_CONFIG !== 'undefined' ? SYSTEM_CONFIG[sys] : null;
  if (cfg?.swatch) return cfg.swatch;
  if (typeof cfg?.color === 'number') {
    return `#${cfg.color.toString(16).padStart(6, '0')}`;
  }
  return '#38bdf8';
}

function stripOverlayLatinSuffix(text) {
  if (typeof langMode !== 'undefined' && langMode === 'la') return text;
  const s = String(text || '').trim();
  if (typeof langMode !== 'undefined' && langMode !== 'both') return s;
  // Strip trailing parenthetical Latin name (preserve short segment/level codes like (C1), (M2), (CN VII), (BVIII))
  return s.replace(/\s*\((?!(?:CN\s*[IVX]+|[CTLMV]\d{1,2}|B[IVX+]+|[IVX]+|\d+)$)[^()]{4,}\)\s*$/i, '').trim();
}

function formatSliceLabelName(key) {
  const entry = partsData[key];
  const raw = (typeof getDisplayName === 'function')
    ? getDisplayName(key)
    : (entry?.answers?.en?.[0] || key);
  const cleaned = stripOverlayLatinSuffix(
    String(raw || '')
      .replace(/\.(l|r|g)$/i, '')
      .replace(/\*+$/g, '')
      .replace(/[_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
  const isLatinScript = /^[A-Za-z0-9\s\-(),.'/+]+$/.test(cleaned);
  return isLatinScript ? formatCapitalized(cleaned || key) : (cleaned || key);
}

function ensureSliceOverlayEl() {
  if (_sliceOverlayEl) return _sliceOverlayEl;
  const host = viewport || document.body;
  const el = document.createElement('div');
  el.id = 'slice-callout-layer';
  el.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:22;overflow:hidden;display:none;';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;';
  el.appendChild(svg);

  const onColScroll = () => {
    if (sliceAxis !== 'off' && _sliceActiveItems.length) {
      syncSliceLeaderLines(_sliceLastPlaneVal);
    }
  };
  const leftCol = document.createElement('div');
  leftCol.className = 'slice-side-col left';
  leftCol.addEventListener('scroll', onColScroll, { passive: true });
  el.appendChild(leftCol);

  const rightCol = document.createElement('div');
  rightCol.className = 'slice-side-col right';
  rightCol.addEventListener('scroll', onColScroll, { passive: true });
  el.appendChild(rightCol);

  host.appendChild(el);
  _sliceSvgEl = svg;
  _sliceLeftColEl = leftCol;
  _sliceRightColEl = rightCol;
  _sliceOverlayEl = el;
  return el;
}

// Extracted to ./src/slice_mode.js (zero circular imports, module-level scratch Vector3/Box3 reuse)
function _sampleClosestVertexToPlane(mesh, axis, planeVal, key) {
  return _sampleClosestVertexToPlaneImpl(mesh, axis, planeVal, key, _sliceOrientDirVec);
}

function buildSliceMeshBoundsCache() {
  _sliceMeshBounds = _buildSliceMeshBoundsCacheImpl({
    skullRoot,
    meshMap,
    hiddenKeys,
    partsData,
    getSystemIdForEntry,
    formatSliceLabelName,
    getSliceCategoryColor,
    slicePriority: SLICE_PRIORITY,
    tmpBox: _sliceTmpBox,
    tmpCenter: _sliceTmpCenter
  });
}

function hideSliceOverlay() {
  if (_sliceOverlayEl) _sliceOverlayEl.style.display = 'none';
  _sliceLastSetKey = '';
}

// Extracted to ./src/labels.js (zero circular imports, module-level scratch Vector3 reuse)
function syncSliceLeaderLines(planeVal) {
  _syncSliceLeaderLinesImpl(planeVal, {
    sliceOverlayEl: _sliceOverlayEl,
    sliceSvgEl: _sliceSvgEl,
    sliceLeftColEl: _sliceLeftColEl,
    sliceRightColEl: _sliceRightColEl,
    sliceActiveItems: _sliceActiveItems,
    slicePoolItems: _slicePoolItems,
    sliceAxis,
    slicePlane: sliceAxis !== 'off' ? slicePlane : null,
    surgicalClipPlanes: (activeSurgicalRegionId && surgicalViewMode !== 'normal' && Array.isArray(surgicalClipPlanes) && surgicalClipPlanes.length)
      ? surgicalClipPlanes
      : null,
    abdomenClipPlane: (abdomenGridActive && abdomenClipPlane) ? abdomenClipPlane : null,
    sliceLastSetKey: _sliceLastSetKey,
    getSliceLastPlaneVal: () => _sliceLastPlaneVal,
    getSliceAxis: () => sliceAxis,
    onResync: syncSliceLeaderLines,
    camera,
    cachedVpW: _cachedVpW,
    cachedVpH: _cachedVpH,
    uiLang: typeof uiLang !== 'undefined' ? uiLang : 'en',
    langMode: typeof langMode !== 'undefined' ? langMode : 'en',
    collapsedGroups: _ctCollapsedGroups,
    expandedGroups: _ctExpandedGroups,
    onCollapseStateChange: saveCtCollapseState
  });
}

function updateSliceCalloutOverlay(planeVal) {
  const regionActive = typeof activeSurgicalRegionId === 'string' && activeSurgicalRegionId.length > 0;
  if (sliceAxis === 'off' || !_sliceMeshBounds.length || sliceLabelsMode === 'off' || regionActive) {
    hideSliceOverlay();
    return;
  }
  const overlay = ensureSliceOverlayEl();
  overlay.style.display = 'block';
  _sliceLastPlaneVal = planeVal;
  const minKey = sliceAxis === 'x' ? 'minX' : sliceAxis === 'y' ? 'minY' : 'minZ';
  const maxKey = sliceAxis === 'x' ? 'maxX' : sliceAxis === 'y' ? 'maxY' : 'maxZ';

  // Split strictly by anatomical anchor position on the slice plane (never unstable screen-space Y/X)
  const sMin = sceneWorldBounds.min;
  const sMax = sceneWorldBounds.max;
  const midX = (sMin.x + sMax.x) * 0.5;
  const midZ = (sMin.z + sMax.z) * 0.5;

  const leftCol = [];
  const rightCol = [];
  for (let i = 0; i < _sliceMeshBounds.length; i++) {
    const b = _sliceMeshBounds[i];
    if (b[minKey] > planeVal || b[maxKey] < planeVal) continue;
    const planeAnchor = _sampleClosestVertexToPlane(b.mesh, sliceAxis, planeVal, b.key);
    if (!planeAnchor) continue;
    const isLeft = sliceAxis === 'x' ? (planeAnchor.z >= midZ) : (planeAnchor.x <= midX);
    const dx = Math.max(0.001, b.maxX - b.minX);
    const dy = Math.max(0.001, b.maxY - b.minY);
    const dz = Math.max(0.001, b.maxZ - b.minZ);
    const vol = dx * dy * dz;
    const item = {
      key: b.key,
      name: formatSliceLabelName(b.key),
      enName: b.enName || b.name,
      sys: b.sys,
      group: b.group || 'other',
      groupOrder: b.groupOrder ?? 99,
      color: b.color,
      prio: b.prio || 20,
      vol,
      cx: planeAnchor.x,
      cy: planeAnchor.y,
      cz: planeAnchor.z,
      side: isLeft ? 'left' : 'right',
      sortVal: sliceAxis === 'y' ? -planeAnchor.z : -planeAnchor.y
    };
    if (isLeft) leftCol.push(item);
    else rightCol.push(item);
  }

  // Simplified/deduplication helpers extracted to ./src/slice_mode.js
  const dedupedLeft = _dedupeSliceColImpl(leftCol);
  const dedupedRight = _dedupeSliceColImpl(rightCol);

  // True Labels: All — show every visible unique cross-section structure without an artificial cap
  const finalLeft = sliceLabelsMode === 'simplified' ? _filterSimplifiedSliceColImpl(dedupedLeft) : dedupedLeft;
  const finalRight = sliceLabelsMode === 'simplified' ? _filterSimplifiedSliceColImpl(dedupedRight) : dedupedRight;

  const cmp = (a, b) => (a.sortVal - b.sortVal) || a.name.localeCompare(b.name);
  finalLeft.sort(cmp);
  finalRight.sort(cmp);

  const allItems = finalLeft.concat(finalRight);
  const nextSetKey = `${sliceAxis}|${sliceLabelsMode}|${typeof langMode !== 'undefined' ? langMode : ''}|${typeof uiLang !== 'undefined' ? uiLang : ''}|${allItems.map((it) => `${it.side[0]}:${it.key}`).join(',')}`;

  // Rebuild scrollable left/right columns ONLY when the actual intersected structure set changes
  // (rotating the camera keeps the exact same structures & scroll position with zero flickering)
  if (nextSetKey !== _sliceLastSetKey) {
    _sliceLastSetKey = nextSetKey;
    _sliceActiveItems = allItems;
    while (_slicePoolItems.length < allItems.length) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('class', 'slice-leader-line');
      line.setAttribute('stroke-linecap', 'round');
      if (_sliceSvgEl) _sliceSvgEl.appendChild(line);

      const dot = document.createElement('span');
      dot.className = 'slice-hit-dot';
      overlay.appendChild(dot);

      const pill = document.createElement('div');
      pill.className = 'slice-hit-chip';
      pill.setAttribute('dir', 'auto');
      const setPoolHover = (active) => {
        line.classList.toggle('is-hover-active', active);
        dot.classList.toggle('is-hover-active', active);
        pill.classList.toggle('is-hover-active', active);
        line.classList.toggle('is-hovered', active);
        dot.classList.toggle('is-hovered', active);
        pill.classList.toggle('is-hovered', active);
        overlay.classList.toggle('has-hover', active);
        overlay.classList.toggle('has-hovered-label', active);
        if (active && _sliceSvgEl) _sliceSvgEl.appendChild(line); // bring hovered line to front
      };
      pill.addEventListener('pointerenter', () => setPoolHover(true));
      pill.addEventListener('pointerleave', () => setPoolHover(false));
      dot.addEventListener('pointerenter', () => setPoolHover(true));
      dot.addEventListener('pointerleave', () => setPoolHover(false));
      let downX = 0;
      let downY = 0;
      let hasDown = false;
      pill.addEventListener('pointerdown', (e) => {
        downX = e.clientX;
        downY = e.clientY;
        hasDown = true;
      });
      pill.addEventListener('pointerup', (e) => {
        if (!hasDown) return;
        hasDown = false;
        // Ignore drag gestures (> 5px movement) so orbiting never triggers accidental selection
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
        e.stopPropagation();
        const key = pill._sliceKey;
        if (!key || !meshMap.has(key)) return;
        if (appMode !== 'explore') setAppMode('explore');
        if (typeof selectExploreStructure === 'function') {
          selectExploreStructure(key);
        } else {
          selectedExploreKey = key;
          selectedExploreKeys.clear();
          selectedExploreKeys.add(key);
          refreshExploreHighlights();
          rebuildPinsForSelectedBone();
          renderExploreCard(key);
          if (typeof showFloatingInfoSheet === 'function') showFloatingInfoSheet({ resetExpanded: true });
        }
      });

      _slicePoolItems.push({ line, dot, pill });
    }

    if (_sliceLeftColEl) _sliceLeftColEl.textContent = '';
    if (_sliceRightColEl) _sliceRightColEl.textContent = '';
    for (let i = 0; i < _slicePoolItems.length; i++) {
      const pool = _slicePoolItems[i];
      if (i < allItems.length) {
        const it = allItems[i];
        pool.pill._sliceKey = it.key;
        pool.pill.dataset.key = it.key;
        pool.dot.dataset.key = it.key;
        pool.line.setAttribute('data-key', it.key);
        pool.pill.setAttribute('dir', 'auto');
        pool.pill.style.display = 'block';
        pool.pill.style.borderColor = it.color;
        if (pool.pill.textContent !== it.name) pool.pill.textContent = it.name;
        if (pool.pill.parentElement !== overlay) overlay.appendChild(pool.pill);
      } else {
        pool.pill.style.display = 'none';
        pool.dot.style.display = 'none';
        pool.line.style.display = 'none';
      }
    }
  }

  syncSliceLeaderLines(planeVal);
  if (isSliceBlindPinQuizActive()) {
    syncSliceBlindPinMask();
  }
}

function orientCameraForSliceAxis(axis) {
  if (!axis || axis === 'off') {
    camera.up.set(0, 1, 0);
    return;
  }
  const box = meshMap.size > 0 ? getActiveRegionsWorldBounds() : sceneWorldBounds;
  if (!box || box.isEmpty()) return;
  box.getCenter(_sliceOrientTargetScratch);
  box.getSize(_sliceOrientSizeVec);
  const minV = sceneWorldBounds.min[axis];
  const maxV = sceneWorldBounds.max[axis];
  const cutPos = minV + (maxV - minV) * (slicePercent / 100);
  const flip = sliceFlip;

  const vFov = THREE.MathUtils.degToRad(camera.fov || 45) * 0.5;
  const hFov = Math.atan(Math.tan(vFov) * (camera.aspect || 1));

  let spanH = _sliceOrientSizeVec.x;
  let spanV = _sliceOrientSizeVec.y;
  _sliceOrientDirVec.set(0, 0, 1);

  if (axis === 'y') {
    spanH = _sliceOrientSizeVec.x;
    spanV = _sliceOrientSizeVec.z;
    _sliceOrientTargetScratch.y = cutPos;
    _sliceOrientDirVec.set(0, flip, 0);
    camera.up.set(0, 0, 1);
  } else if (axis === 'z') {
    spanH = _sliceOrientSizeVec.x;
    spanV = _sliceOrientSizeVec.y;
    _sliceOrientTargetScratch.z = cutPos;
    _sliceOrientDirVec.set(0, 0, flip);
    camera.up.set(0, 1, 0);
  } else if (axis === 'x') {
    spanH = _sliceOrientSizeVec.z;
    spanV = _sliceOrientSizeVec.y;
    _sliceOrientTargetScratch.x = cutPos;
    _sliceOrientDirVec.set(flip, 0, 0);
    camera.up.set(0, 1, 0);
  }

  const distV = (Math.max(spanV, 0.15) * 0.5) / Math.tan(vFov);
  const distH = (Math.max(spanH, 0.15) * 0.5) / Math.tan(hFov);
  const dist = Math.max(distV, distH, 0.65) * 1.25;

  targetLerpGoal = _sliceOrientTargetScratch;
  cameraLerpGoal = _sliceOrientCamScratch.copy(_sliceOrientTargetScratch).addScaledVector(_sliceOrientDirVec, dist);
  requestRender();
}

function updateSlicePlane({ fromSlider = false } = {}) {
  if (typeof updateHoverTooltip === 'function') updateHoverTooltip(0, 0, null);
  const axisChanged = sliceAxis !== _prevSliceAxis;
  const turningOn = sliceAxis !== 'off' && _prevSliceAxis === 'off';
  const turningOff = sliceAxis === 'off' && _prevSliceAxis !== 'off';
  _prevSliceAxis = sliceAxis;

  if (sliceAxis === 'off') {
    if (isSliceBlindPinQuizActive()) {
      exitSliceBlindPinQuiz({ onExit: () => { sliceLabelsMode = 'all'; syncSliceLabelsCycleBtn(); } });
    }
    renderer.clippingPlanes = [];
    if (sliceSliderRow) sliceSliderRow.classList.add('hidden');
    hideSliceOverlay();
    if (turningOff) {
      camera.up.set(0, 1, 0);
      // Avoid mass material.needsUpdate = true (THREE.WebGLRenderer automatically selects the non-clipped cached program).
    }
  } else {
    renderer.localClippingEnabled = true;
    if (sliceSliderRow) sliceSliderRow.classList.remove('hidden');
    const t = slicePercent / 100;
    const minV = sceneWorldBounds.min[sliceAxis];
    const maxV = sceneWorldBounds.max[sliceAxis];
    const pos = minV + (maxV - minV) * t;
    const nx = sliceAxis === 'x' ? -sliceFlip : 0;
    const ny = sliceAxis === 'y' ? -sliceFlip : 0;
    const nz = sliceAxis === 'z' ? -sliceFlip : 0;
    slicePlane.normal.set(nx, ny, nz);
    slicePlane.constant = sliceFlip * pos;
    if (!renderer.clippingPlanes || renderer.clippingPlanes.length !== 1 || renderer.clippingPlanes[0] !== slicePlane) {
      renderer.clippingPlanes = [slicePlane];
    }

    // Build mesh bounds cache ONLY once on enable/axis change (never during slider drag)
    // Skip redundant mass material.needsUpdate = true — Three.js reuses compiled clipped shader programs automatically.
    if (!fromSlider && (turningOn || axisChanged || !_sliceMeshBounds.length)) {
      buildSliceMeshBoundsCache();
    }
    if (!fromSlider && (turningOn || axisChanged)) {
      if (_sliceOverlayEl) _sliceOverlayEl._lastLayoutSig = '';
      orientCameraForSliceAxis(sliceAxis);
    } else {
      updateSliceCalloutOverlay(pos);
    }
  }

  sliceAxisButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.axis === sliceAxis);
  });
  if (sliceValEl) sliceValEl.textContent = `${slicePercent}%`;
  if (sliceFlipBtn) sliceFlipBtn.classList.toggle('active', sliceFlip === -1);
  syncSliceLabelsCycleBtn();
  requestRender();
}

if (sliceLabelsCycleBtn) {
  syncSliceLabelsCycleBtn();
  sliceLabelsCycleBtn.addEventListener('click', () => {
    if (typeof updateHoverTooltip === 'function') updateHoverTooltip(0, 0, null);
    const idx = SLICE_LABEL_MODES.indexOf(sliceLabelsMode);
    sliceLabelsMode = SLICE_LABEL_MODES[(idx + 1) % SLICE_LABEL_MODES.length];
    syncSliceLabelsCycleBtn();
    if (sliceAxis !== 'off') {
      if (sliceLabelsMode === 'off') {
        hideSliceOverlay();
      } else {
        _sliceLastSetKey = '';
        updateSlicePlane({ fromSlider: true });
      }
    }
  });
  // Phase 3: Lightweight Slice Blind-Pin Quiz button next to Labels cycle button
  if (!document.getElementById('slice-blind-quiz-btn') && sliceLabelsCycleBtn.parentElement) {
    const qBtn = document.createElement('button');
    qBtn.type = 'button';
    qBtn.id = 'slice-blind-quiz-btn';
    qBtn.className = 'slice-labels-cycle-btn';
    qBtn.textContent = 'Blind Quiz';
    qBtn.title = 'Mask one slice structure as "?" and quiz yourself';
    qBtn.style.marginTop = '4px';
    qBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (sliceAxis === 'off') return;
      if (isSliceBlindPinQuizActive()) {
        exitSliceBlindPinQuiz({
          onExit: () => {
            qBtn.textContent = 'Blind Quiz';
            sliceLabelsMode = 'all';
            syncSliceLabelsCycleBtn();
            _sliceLastSetKey = '';
            updateSlicePlane({ fromSlider: true });
          }
        });
      } else {
        if (sliceLabelsMode !== 'all') {
          sliceLabelsMode = 'all';
          syncSliceLabelsCycleBtn();
          _sliceLastSetKey = '';
          updateSlicePlane({ fromSlider: true });
        }
        const ok = startSliceBlindPinQuiz({
          getSliceActiveItems: () => _sliceActiveItems,
          onEnter: () => { qBtn.textContent = 'Exit Quiz'; },
          onExit: () => {
            qBtn.textContent = 'Blind Quiz';
            sliceLabelsMode = 'all';
            syncSliceLabelsCycleBtn();
          }
        });
        if (!ok) qBtn.textContent = 'Blind Quiz';
      }
    });
    sliceLabelsCycleBtn.parentElement.appendChild(qBtn);
  }
}

// Phase 3: Lightweight "Copy Link" snapshot button in its own clean footer row
// (keeps it strictly out of the "Tap to collapse" drag-handle row with zero overlap).
if (typeof document !== 'undefined') {
  const sheetEl = document.getElementById('floating-info-sheet');
  if (sheetEl && !document.getElementById('snapshot-copy-link-row')) {
    const row = document.createElement('div');
    row.id = 'snapshot-copy-link-row';
    row.style.cssText = 'display:flex;justify-content:flex-end;align-items:center;gap:6px;padding:6px 12px 10px;border-top:1px solid rgba(148,163,184,0.16);';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.id = 'snapshot-copy-link-btn';
    copyBtn.textContent = 'Copy Link';
    copyBtn.title = 'Copy shareable URL with current camera, slice, selection & layers';
    copyBtn.style.cssText = 'padding:4px 10px;border-radius:999px;border:1px solid rgba(148,163,184,0.35);background:rgba(15,23,42,0.75);color:#cbd5e1;font-size:11px;font-weight:600;cursor:pointer;';
    copyBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const res = await copyStateSnapshotLink(captureViewerSnapshot());
      copyBtn.textContent = res.copied ? 'Copied!' : 'Link Updated';
      setTimeout(() => { copyBtn.textContent = 'Copy Link'; }, 1400);
    });
    row.appendChild(copyBtn);
    sheetEl.appendChild(row);
  }
}

// Phase 3 Flow Tree visualizer hooks: sync active playback wave, obey active language selector & inject "Parent Trees"
setFlowChartLabelResolver((node, fallbackEn) => {
  if (!node?.rx || typeof meshMap === 'undefined') return fallbackEn;
  const isNerveNode = Boolean(node.cn || /^n_/i.test(node.id || ''));
  const isArteryNode = node.kind === 'artery' || /^a_/i.test(node.id || '');
  const isVeinNode = node.kind === 'vein' || /^v_/i.test(node.id || '');
  const isTrunkNode = /_trunk$|_v[123]$/i.test(node.id || '');
  for (const mk of meshMap.keys()) {
    const probe = `${partsData[mk]?.answers?.en?.[0] || ''} ${mk}`;
    // Prevent cross-system regex leaks (e.g. an artery matching a nerve node under Cranial Nerves)
    if (isNerveNode && /\b(artery|arteries|arteria|vein|veins|vena|muscle|musculus|bone|cartilage|ligament|gland|fascia)\b/i.test(probe)) continue;
    if (isArteryNode && /\b(vein|veins|vena|nerve|nerves|nervus|muscle|musculus|bone|cartilage|ligament)\b/i.test(probe)) continue;
    if (isVeinNode && /\b(artery|arteries|arteria|nerve|nerves|nervus|muscle|musculus|bone|cartilage|ligament)\b/i.test(probe)) continue;
    // Prevent parent trunk/division nodes (e.g. n_cn5_v2) from adopting a child branch's label (e.g. "meningeal branch of maxillary nerve")
    if (isNerveNode && isTrunkNode && /\b(branch|branches|ramus|rami|division|meningeal)\b/i.test(probe)) continue;
    if (node.rx.test(probe)) {
      const disp = typeof getDisplayName === 'function' ? getDisplayName(mk) : '';
      if (disp && disp.trim()) {
        return disp.replace(/\.(l|r|g)$/i, '').replace(/\*+$/g, '').trim();
      }
      break;
    }
  }
  return fallbackEn;
});
setCourseTraceStepCallback(() => {
  renderCourseTraceFlowPanel();
});
ensureCvsFlowMenuButton(() => {
  if (isFullBodyCvsFlowActive()) {
    stopFullBodyCvsFlow(() => { needsRender = true; requestRender(); });
  } else {
    if (typeof clearCourseTrace === 'function') clearCourseTrace();
    startFullBodyCvsFlow(meshMap, partsData);
    needsRender = true;
    requestRender();
  }
});

ensureParentTreesMenuButton((node) => {
  if (!node?.rx || typeof meshMap === 'undefined') return;
  let matchedKey = null;
  for (const mk of meshMap.keys()) {
    const label = `${partsData[mk]?.answers?.en?.[0] || ''} ${mk}`;
    if (node.rx.test(label)) {
      matchedKey = mk;
      break;
    }
  }
  if (matchedKey) {
    if (appMode !== 'explore') setAppMode('explore');
    if (typeof selectExploreStructure === 'function') selectExploreStructure(matchedKey);
    if (typeof focusCameraOnBone === 'function') focusCameraOnBone(matchedKey);
  }
});

sliceAxisButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const prevAxis = sliceAxis;
    sliceAxis = btn.dataset.axis || 'off';
    updateSlicePlane({ fromSlider: false });
    if (prevAxis !== 'off' && sliceAxis === 'off') {
      if (typeof camera !== 'undefined' && camera) camera.up.set(0, 1, 0);
      if (typeof controls !== 'undefined' && controls) {
        controls.enableRotate = true;
        controls.enabled = true;
      }
      if (typeof applyAnatomicalViewPreset === 'function') {
        applyAnatomicalViewPreset('anterior');
      }
      needsRender = true;
      if (typeof requestRender === 'function') requestRender();
    }
  });
});

if (sliceSlider) {
  sliceSlider.addEventListener('input', () => {
    _isScrubbingSlice = true;
    slicePercent = Number(sliceSlider.value);
    if (!_sliceRafId) {
      _sliceRafId = requestAnimationFrame(() => {
        _sliceRafId = 0;
        updateSlicePlane({ fromSlider: true });
      });
    }
  });
  sliceSlider.addEventListener('change', () => {
    _isScrubbingSlice = false;
    slicePercent = Number(sliceSlider.value);
    updateSlicePlane({ fromSlider: true });
    requestRender();
  });

  // Scroll-on-hover scrubs the cross-section slice slider (delegated to ./src/ui.js)
  wireSliceSliderWheel(sliceSlider, sliceSliderRow, () => sliceAxis !== 'off', () => {
    _isScrubbingSlice = false;
  });
}

if (sliceFlipBtn) {
  sliceFlipBtn.addEventListener('click', () => {
    sliceFlip *= -1;
    updateSlicePlane({ fromSlider: false });
  });
}

function cacheOriginalPositionsAndGrid({ visibleOnly = false } = {}) {
  const entries = [];
  meshMap.forEach((mesh, key) => {
    if (!mesh.userData.origPos) {
      mesh.userData.origPos = mesh.position.clone();
    }
    const sys = getSystemIdForEntry(partsData[key]);
    if (visibleOnly && (!mesh.visible || hiddenKeys.has(key) || !layerVisibility[sys])) {
      mesh.userData.gridPos = mesh.userData.origPos.clone();
      return;
    }
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const bb = mesh.geometry.boundingBox;
    const size = bb.getSize(new THREE.Vector3());
    const bbCenter = bb.getCenter(new THREE.Vector3());
    const resolvedName = (partsData[key]?.answers?.en?.[0] || key).toLowerCase();
    entries.push({ key, mesh, sys, size, bbCenter, resolvedName });
  });

  if (!entries.length) return;

  // Compute intact modelCenter at 0% and intermediate radialPos for Phase 1 (0% -> 55%)
  const intactBox = new THREE.Box3();
  entries.forEach((item) => intactBox.union(item.mesh.geometry.boundingBox));
  const modelCenter = intactBox.getCenter(new THREE.Vector3());

  entries.forEach((item) => {
    const offset = item.bbCenter.clone().sub(modelCenter);
    const distFromCenter = offset.length();
    const dir = distFromCenter > 1e-5 ? offset.divideScalar(distFromCenter) : new THREE.Vector3(0, 1, 0);
    const radialDist = 0.08 + Math.min(0.28, distFromCenter * 1.35);
    item.mesh.userData.radialPos = item.mesh.userData.origPos.clone().addScaledVector(dir, radialDist);
  });

  const sysRank = new Map(ALL_SYSTEM_ORDER.map((s, i) => [s, i]));
  entries.sort((a, b) => {
    const rDiff = (sysRank.get(a.sys) ?? 99) - (sysRank.get(b.sys) ?? 99);
    if (rDiff !== 0) return rDiff;
    return a.resolvedName.localeCompare(b.resolvedName);
  });

  const pad = 0.02;
  const maxRowWidth = 2.6;
  const rows = [];
  let currentRow = [];
  let rowW = 0;
  let rowH = 0;
  let prevSys = null;

  entries.forEach((item) => {
    const w = Math.max(item.size.x, 0.02) + pad;
    const h = Math.max(item.size.y, 0.02) + pad;
    const startNewSection = prevSys !== null && item.sys !== prevSys && currentRow.length > 0;
    if (startNewSection || (currentRow.length > 0 && rowW + w > maxRowWidth)) {
      rows.push({ items: currentRow, width: rowW - pad, height: rowH });
      currentRow = [];
      rowW = 0;
      rowH = 0;
    }
    currentRow.push({ ...item, cellW: w, cellH: h });
    rowW += w;
    if (h > rowH) rowH = h;
    prevSys = item.sys;
  });
  if (currentRow.length > 0) {
    rows.push({ items: currentRow, width: rowW - pad, height: rowH });
  }

  const totalHeight = rows.reduce((sum, r) => sum + r.height, 0);
  const maxGridWidth = rows.reduce((m, r) => Math.max(m, r.width), 0);
  explodeGridMaxExtent = Math.max(maxGridWidth, totalHeight) * skullScale;

  let curY = skullCenterInModels.y + totalHeight / 2;
  const baseZ = skullCenterInModels.z;

  rows.forEach((row) => {
    const rowCenterY = curY - row.height / 2;
    let curX = skullCenterInModels.x - row.width / 2;
    row.items.forEach((item) => {
      const targetCenterX = curX + (item.cellW - pad) / 2;
      const targetCenter = new THREE.Vector3(targetCenterX, rowCenterY, baseZ);
      item.mesh.userData.gridPos = targetCenter.sub(item.bbCenter);
      curX += item.cellW;
    });
    curY -= row.height;
  });
}

const _explodeTargetScratch = new THREE.Vector3();
const _explodeCamScratch = new THREE.Vector3();

function applyExplodeFactor(t, { adjustCamera = true } = {}) {
  explodeT = Math.max(0, Math.min(1, t));
  const pct = Math.round(explodeT * 100);
  if (explodeSlider) explodeSlider.value = String(pct);
  if (explodeValEl) explodeValEl.textContent = `${pct}%`;
  if (explodeResetBtn) explodeResetBtn.disabled = explodeT === 0;

  const smoothstep = (x) => x * x * (3 - 2 * x);
  const inPhase1 = explodeT <= 0.55;
  const phase1U = smoothstep(Math.max(0, Math.min(1, explodeT / 0.55)));
  const phase2U = smoothstep(Math.max(0, Math.min(1, (explodeT - 0.55) / 0.45)));

  meshMap.forEach((mesh) => {
    const orig = mesh.userData.origPos;
    const radial = mesh.userData.radialPos || orig;
    const grid = mesh.userData.gridPos;
    if (!orig || !grid) return;
    if (explodeT === 0) {
      mesh.position.copy(orig);
    } else if (inPhase1) {
      mesh.position.lerpVectors(orig, radial, phase1U);
    } else {
      mesh.position.lerpVectors(radial, grid, phase2U);
    }
    mesh.updateMatrix();
    mesh.updateMatrixWorld(true);
  });
  invalidateShadowMap();

  if (adjustCamera) {
    if (explodeT === 0) {
      resetCameraToOverview();
    } else if (inPhase1) {
      targetLerpGoal = _explodeTargetScratch.copy(DEFAULT_TARGET);
      cameraLerpGoal = _explodeCamScratch.set(0, 0.2, 5.2 + 2.0 * phase1U);
    } else {
      const radialCamZ = 7.2;
      const gridCamZ = Math.max(radialCamZ, explodeGridMaxExtent * 1.15);
      targetLerpGoal = _explodeTargetScratch.copy(DEFAULT_TARGET);
      cameraLerpGoal = _explodeCamScratch.set(0, 0.1, radialCamZ + (gridCamZ - radialCamZ) * phase2U);
    }
  }
}

if (explodeSlider) {
  explodeSlider.addEventListener('input', () => {
    const nextT = Number(explodeSlider.value) / 100;
    if (explodeT === 0 && nextT > 0) {
      cacheOriginalPositionsAndGrid({ visibleOnly: true });
    }
    applyExplodeFactor(nextT, { adjustCamera: true });
  });
}

if (explodeResetBtn) {
  explodeResetBtn.addEventListener('click', () => {
    applyExplodeFactor(0, { adjustCamera: true });
  });
}

const ANATOMICAL_VIEW_DIRECTIONS = {
  anterior: new THREE.Vector3(0, 0.08, 1),
  posterior: new THREE.Vector3(0, 0.08, -1),
  lateral: new THREE.Vector3(1, 0.06, 0.06),
  superior: new THREE.Vector3(0, 1, 0.14),
  inferior: new THREE.Vector3(0, -1, 0.14)
};

function applyAnatomicalViewPreset(presetId) {
  const dirVec = ANATOMICAL_VIEW_DIRECTIONS[presetId];
  if (!dirVec) return;
  activeViewPreset = presetId;
  viewPresetButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === presetId);
  });

  const center = new THREE.Vector3(0, 0, 0);
  let radius = 2.3;
  if (!sceneWorldBounds.isEmpty()) {
    sceneWorldBounds.getCenter(center);
    const sz = sceneWorldBounds.getSize(new THREE.Vector3());
    radius = Math.max(1.2, sz.length() * 0.5);
  }
  const dist = Math.max(3.6, radius * 2.25);
  const dir = dirVec.clone().normalize();

  targetLerpGoal = center.clone();
  cameraLerpGoal = center.clone().addScaledVector(dir, dist);

  if (appMode === 'explore') {
    refreshExploreHighlights();
  } else if (targetItem) {
    applyQuizFocusAndIsolation(targetItem);
  } else {
    resetColors();
  }
}

function resetCameraAndView() {
  activeViewPreset = null;
  viewPresetButtons.forEach((btn) => btn.classList.remove('active'));
  if (searchFocusState) {
    clearSearchFocus();
    return;
  }
  resetCameraToOverview();
  if (appMode === 'explore') {
    refreshExploreHighlights();
  } else if (targetItem) {
    applyQuizFocusAndIsolation(targetItem);
  } else {
    resetColors();
  }
}

viewPresetButtons.forEach((btn) => {
  btn.addEventListener('click', () => applyAnatomicalViewPreset(btn.dataset.preset));
});

if (resetCameraBtn) {
  resetCameraBtn.addEventListener('click', resetCameraAndView);
}

// 5. Landmark Pin Data Helpers (parts.json + localStorage merge, with Origin/Insertion support)
function isPlaceholderPinName(name) {
  if (!name) return true;
  return /^(origin|insertion|начало|прикрепление)(\s*\d*)?\s*:?\s*$/i.test(String(name).trim());
}

function inferDefaultPinCategory(entry, name, listCatKey) {
  if (getSystemIdForEntry(entry) === 'muscle') {
    const lower = (name || '').toLowerCase();
    if (lower.startsWith('origin') || lower.includes('origin')) return 'origin';
    if (lower.startsWith('insertion') || lower.includes('insertion')) return 'insertion';
  }
  return listCatKey || 'other';
}

function normalizePinRecord(raw, fallbackCategory = 'other') {
  if (Array.isArray(raw) && raw.length === 3) {
    return { pos: raw, type: fallbackCategory };
  }
  if (raw && typeof raw === 'object' && Array.isArray(raw.pos) && raw.pos.length === 3) {
    return { pos: raw.pos, type: raw.type || fallbackCategory };
  }
  return null;
}

function getDefaultMuscleAction(entry) {
  if (!entry) return '';
  if (uiLang === 'ar') {
    const ar = (typeof entry.actionLabelAr === 'string' && entry.actionLabelAr.trim())
      ? entry.actionLabelAr.trim()
      : getLocalizedMuscleField(entry, 'action');
    if (ar) return ar.length > 64 ? ar.slice(0, 61).trimEnd() + '…' : ar;
  } else if (uiLang === 'ru') {
    const ru = (typeof entry.actionLabelRu === 'string' && entry.actionLabelRu.trim())
      ? entry.actionLabelRu.trim()
      : getLocalizedMuscleField(entry, 'action');
    if (ru) return ru.length > 64 ? ru.slice(0, 61).trimEnd() + '…' : ru;
  }
  if (typeof entry.actionLabel === 'string' && entry.actionLabel.trim()) {
    return entry.actionLabel.trim();
  }
  const other = entry.landmarks?.other || [];
  const actionLine = other.find((item) => typeof item === 'string' && /^action\s*:/i.test(item));
  if (actionLine) {
    const cleaned = actionLine.replace(/^action\s*:\s*/i, '').trim();
    return cleaned.length > 52 ? cleaned.slice(0, 49).trimEnd() + '…' : cleaned;
  }
  return uiLang === 'ar' ? 'اتجاه الشد' : uiLang === 'ru' ? 'Направление тяги' : 'Direction of pull';
}

function getEffectiveMuscleAction(key) {
  if (typeof savedActions[key] === 'string' && savedActions[key].trim()) {
    return savedActions[key].trim();
  }
  return getDefaultMuscleAction(partsData[key]);
}

function saveMuscleAction(key, note) {
  const trimmed = (note || '').trim();
  if (trimmed) {
    savedActions[key] = trimmed;
  } else {
    delete savedActions[key];
  }
  localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(savedActions));
}

function getBoneLandmarksFlat(key) {
  const entry = partsData[key];
  if (!entry || !entry.landmarks) return [];
  const list = [];
  const seen = new Set();
  LANDMARK_CATEGORIES.forEach(({ key: catKey }) => {
    const items = entry.landmarks[catKey] || [];
    items.forEach((item) => {
      const name = typeof item === 'string' ? item : item.name;
      if (!seen.has(name)) {
        seen.add(name);
        list.push({ name, category: inferDefaultPinCategory(entry, name, catKey) });
      }
    });
  });
  return list;
}

function isPinWithinMeshBounds(mesh, pos) {
  if (!mesh || !Array.isArray(pos) || pos.length !== 3) return false;
  if (!pos.every((v) => Number.isFinite(v))) return false;
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const bb = mesh.geometry.boundingBox;
  if (!bb) return true;
  const size = bb.getSize(new THREE.Vector3());
  const margin = Math.max(size.x, size.y, size.z, 0.02) * 0.35 + 0.02;
  return (
    pos[0] >= bb.min.x - margin && pos[0] <= bb.max.x + margin &&
    pos[1] >= bb.min.y - margin && pos[1] <= bb.max.y + margin &&
    pos[2] >= bb.min.z - margin && pos[2] <= bb.max.z + margin
  );
}

function getEffectiveBonePins(key) {
  const result = {};
  const entry = partsData[key];
  const mesh = meshMap.get(key);
  const flat = getBoneLandmarksFlat(key);
  const catByName = new Map(flat.map((l) => [l.name, l.category]));

  if (entry?.landmarkPins) {
    Object.entries(entry.landmarkPins).forEach(([name, raw]) => {
      if (isPlaceholderPinName(name)) return;
      const rec = normalizePinRecord(raw, catByName.get(name) || inferDefaultPinCategory(entry, name, 'other'));
      if (rec && (!mesh || isPinWithinMeshBounds(mesh, rec.pos))) result[name] = rec;
    });
  }
  if (entry?.landmarks) {
    LANDMARK_CATEGORIES.forEach(({ key: catKey }) => {
      (entry.landmarks[catKey] || []).forEach((item) => {
        if (item && typeof item === 'object' && Array.isArray(item.pos) && item.pos.length === 3) {
          if (isPlaceholderPinName(item.name)) return;
          if (!mesh || isPinWithinMeshBounds(mesh, item.pos)) {
            result[item.name] = {
              pos: item.pos,
              type: item.type || inferDefaultPinCategory(entry, item.name, catKey)
            };
          }
        }
      });
    });
  }
  if (savedPins[key]) {
    Object.entries(savedPins[key]).forEach(([name, raw]) => {
      if (raw === null) {
        delete result[name];
      } else {
        const rec = normalizePinRecord(raw, catByName.get(name) || inferDefaultPinCategory(entry, name, 'other'));
        if (rec && (!mesh || isPinWithinMeshBounds(mesh, rec.pos))) result[name] = rec;
      }
    });
  }
  return result;
}

function serializePinsForExport(key) {
  const pins = getEffectiveBonePins(key);
  const isMuscle = getSystemIdForEntry(partsData[key]) === 'muscle';
  const out = {};
  Object.entries(pins).forEach(([name, rec]) => {
    if (isMuscle || rec.type === 'origin' || rec.type === 'insertion') {
      out[name] = { pos: rec.pos, type: rec.type };
    } else {
      out[name] = rec.pos;
    }
  });
  return out;
}

function savePinCoordinate(key, landmarkName, coords, pinType = null) {
  if (!savedPins[key]) savedPins[key] = {};
  const entry = partsData[key];
  const isMuscle = getSystemIdForEntry(entry) === 'muscle';
  if (pinType && (isMuscle || pinType === 'origin' || pinType === 'insertion')) {
    savedPins[key][landmarkName] = { pos: coords, type: pinType };
  } else {
    savedPins[key][landmarkName] = coords;
  }
  localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(savedPins));
}

function removePinCoordinate(key, landmarkName) {
  if (!savedPins[key]) savedPins[key] = {};
  if (partsData[key]?.landmarkPins && landmarkName in partsData[key].landmarkPins) {
    savedPins[key][landmarkName] = null;
  } else {
    delete savedPins[key][landmarkName];
  }
  if (Object.keys(savedPins[key]).length === 0) {
    delete savedPins[key];
  }
  localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(savedPins));
}

function clearBoneCustomPins(key) {
  delete savedPins[key];
  delete savedActions[key];
  localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(savedPins));
  localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(savedActions));
}

function snapToMeshSurface(mesh, localPoint) {
  const pos = mesh.geometry?.attributes?.position;
  if (!pos || pos.count < 3) return localPoint.clone();

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const tri = new THREE.Triangle();
  const candidate = new THREE.Vector3();
  const best = localPoint.clone();
  let bestDistSq = Infinity;

  const index = mesh.geometry.index;
  if (index) {
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(pos, index.getX(i));
      b.fromBufferAttribute(pos, index.getX(i + 1));
      c.fromBufferAttribute(pos, index.getX(i + 2));
      tri.set(a, b, c);
      tri.closestPointToPoint(localPoint, candidate);
      const dSq = candidate.distanceToSquared(localPoint);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best.copy(candidate);
      }
    }
  } else {
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i);
      b.fromBufferAttribute(pos, i + 1);
      c.fromBufferAttribute(pos, i + 2);
      tri.set(a, b, c);
      tri.closestPointToPoint(localPoint, candidate);
      const dSq = candidate.distanceToSquared(localPoint);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best.copy(candidate);
      }
    }
  }
  return best;
}

function getOppositeSideLandmarkName(name) {
  if (!name) return null;
  if (/\(right\)/i.test(name)) {
    return name.replace(/\(right\)/ig, (m) => (m[1] === 'R' ? '(Left)' : '(left)'));
  }
  if (/\(left\)/i.test(name)) {
    return name.replace(/\(left\)/ig, (m) => (m[1] === 'L' ? '(Right)' : '(right)'));
  }
  if (/\bright\b/i.test(name)) {
    return name.replace(/\bright\b/ig, (m) => (m[0] === 'R' ? 'Left' : 'left'));
  }
  if (/\bleft\b/i.test(name)) {
    return name.replace(/\bleft\b/ig, (m) => (m[0] === 'L' ? 'Right' : 'right'));
  }
  return null;
}

function hasBilateralLandmarks(key) {
  return getBoneLandmarksFlat(key).some((l) => Boolean(getOppositeSideLandmarkName(l.name)));
}

function roundPinCoord(val) {
  return Number(val.toFixed(5));
}

const _pinMirrorScratchA = new THREE.Vector3();
const _pinMirrorScratchB = new THREE.Vector3();

function computeSelfMirroredPinCoordinate(key, sourceLocalPt) {
  const mesh = meshMap.get(key);
  if (!mesh) return null;
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox;
  const midX = (box.min.x + box.max.x) / 2;
  const mirroredLocal = _pinMirrorScratchA.set(2 * midX - sourceLocalPt.x, sourceLocalPt.y, sourceLocalPt.z);
  const snapped = snapToMeshSurface(mesh, mirroredLocal);
  return [
    roundPinCoord(snapped.x),
    roundPinCoord(snapped.y),
    roundPinCoord(snapped.z)
  ];
}

function computeMirroredPinCoordinate(sourceKey, pairKey, sourceLocalPt) {
  const sourceMesh = meshMap.get(sourceKey);
  const pairMesh = meshMap.get(pairKey);
  if (!sourceMesh || !pairMesh) return null;

  sourceMesh.updateWorldMatrix(true, false);
  pairMesh.updateWorldMatrix(true, false);
  skullModels.updateWorldMatrix(true, false);

  if (!sourceMesh.geometry.boundingBox) sourceMesh.geometry.computeBoundingBox();
  if (!pairMesh.geometry.boundingBox) pairMesh.geometry.computeBoundingBox();

  // Compute the pair's sagittal midline X in skullModels native space
  const sBox = sourceMesh.geometry.boundingBox;
  const pBox = pairMesh.geometry.boundingBox;
  const midlineX = (sBox.min.x + sBox.max.x + pBox.min.x + pBox.max.x) / 4;

  // Convert source local point -> skullModels space, mirror across sagittal midline X
  const worldPt = sourceMesh.localToWorld(_pinMirrorScratchA.copy(sourceLocalPt));
  const skullPt = skullModels.worldToLocal(worldPt);
  const mirroredSkullPt = _pinMirrorScratchB.set(2 * midlineX - skullPt.x, skullPt.y, skullPt.z);

  // Convert back into paired bone's local space and snap flush to its triangle surface
  const mirroredWorldPt = skullModels.localToWorld(mirroredSkullPt);
  const pairLocalPt = pairMesh.worldToLocal(mirroredWorldPt);
  const snapped = snapToMeshSurface(pairMesh, pairLocalPt);

  return [
    roundPinCoord(snapped.x),
    roundPinCoord(snapped.y),
    roundPinCoord(snapped.z)
  ];
}

// 6. 3D Landmark Dots, Muscle Action Arrow & CSS2D Labels (3-State: hide | dots | labels)
function clearActivePins() {
  activePinEntries.forEach(({ mesh, labelObj, labelEl }) => {
    if (labelObj && mesh) mesh.remove(labelObj);
    if (labelEl && labelEl.parentNode) labelEl.parentNode.removeChild(labelEl);
  });
  if (activeActionLabelObj && activeActionLabelParent) {
    activeActionLabelParent.remove(activeActionLabelObj);
  }
  if (activeActionLabelEl && activeActionLabelEl.parentNode) {
    activeActionLabelEl.parentNode.removeChild(activeActionLabelEl);
  }
  if (activePinGroup && activePinParent) {
    activePinGroup.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose();
        obj.material?.dispose();
      }
    });
    activePinParent.remove(activePinGroup);
  }
  const pinLeaderSvg = document.getElementById('pin-leader-svg');
  const pinCalloutLayer = document.getElementById('pin-callout-layer');
  if (pinLeaderSvg) pinLeaderSvg.innerHTML = '';
  if (pinCalloutLayer) pinCalloutLayer.innerHTML = '';
  activePinGroup = null;
  activePinParent = null;
  activePinEntries = [];
  activeActionLabelEl = null;
  activeActionLabelObj = null;
  activeActionLabelParent = null;
  hoveredPinName = null;
}

function sampleOutwardSurfaceNormal(mesh, samplePts, fallbackDir) {
  const pos = mesh.geometry?.attributes?.position;
  const norm = mesh.geometry?.attributes?.normal;
  if (!pos || !norm || pos.count === 0) return fallbackDir.clone().normalize();

  const accum = new THREE.Vector3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const radial = new THREE.Vector3();

  // For each sample point along the muscle belly, find nearest surface vertex and take its outward-facing normal
  samplePts.forEach((pt) => {
    let bestIdx = -1;
    let bestD2 = Infinity;
    const stride = pos.count > 12000 ? 3 : 1;
    for (let i = 0; i < pos.count; i += stride) {
      const dx = pos.getX(i) - pt.x;
      const dy = pos.getY(i) - pt.y;
      const dz = pos.getZ(i) - pt.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      v.fromBufferAttribute(pos, bestIdx);
      n.fromBufferAttribute(norm, bestIdx);
      radial.copy(v).sub(skullCenterInModels);
      if (n.dot(radial) < 0) n.negate();
      accum.add(n);
    }
  });

  if (accum.lengthSq() < 1e-4) {
    return fallbackDir.clone().normalize();
  }
  return accum.normalize();
}

function buildMuscleActionArrow(group, mesh, key, originPts, insertionPts) {
  if (!originPts.length || !insertionPts.length) return;

  const entry = partsData[key];
  const isSphincter = entry?.actionStyle === 'sphincter';

  const avgOrg = new THREE.Vector3();
  originPts.forEach((p) => avgOrg.add(p));
  avgOrg.divideScalar(originPts.length);

  const avgIns = new THREE.Vector3();
  insertionPts.forEach((p) => avgIns.add(p));
  avgIns.divideScalar(insertionPts.length);

  let startAnchor = avgIns.clone();
  let endAnchor = avgOrg.clone();

  if (isSphincter) {
    // Avoid drawing a straight arrow cutting across the eyeball or mouth:
    // Place a short, sleek tangential/inward pull cue right on the anterior rim of the sphincter
    const rimAnchor = insertionPts[0].clone();
    const towardOrigin = avgOrg.clone().sub(rimAnchor);
    const len = towardOrigin.length();
    if (len < 1e-5) return;
    towardOrigin.divideScalar(len);
    const cueLen = Math.min(len * 0.42, 0.24 / skullScale);
    startAnchor = rimAnchor.clone();
    endAnchor = rimAnchor.clone().addScaledVector(towardOrigin, cueLen);
  }

  const pullVec = endAnchor.clone().sub(startAnchor);
  const totalLen = pullVec.length();
  if (totalLen < 1e-5) return;

  const dirNorm = pullVec.clone().divideScalar(totalLen);

  // Offset slightly outward along the average surface normal (away from skull center) so the arrow never clips inside bone or muscle
  const midPt = startAnchor.clone().add(endAnchor).multiplyScalar(0.5);
  const radialFallback = midPt.clone().sub(skullCenterInModels);
  if (radialFallback.lengthSq() < 1e-8) radialFallback.set(0, 0, 1);

  const outward = sampleOutwardSurfaceNormal(mesh, [startAnchor, midPt, endAnchor], radialFallback);
  outward.addScaledVector(dirNorm, -outward.dot(dirNorm));
  if (outward.lengthSq() < 1e-8) {
    outward.copy(radialFallback);
    outward.addScaledVector(dirNorm, -outward.dot(dirNorm));
  }
  if (outward.lengthSq() < 1e-8) outward.set(0, 0, 1);
  outward.normalize();

  const surfaceOffset = (isolatedKey === key ? 0.025 : 0.032) / skullScale;
  const startPt = startAnchor.clone().addScaledVector(outward, surfaceOffset);
  const endPt = endAnchor.clone().addScaledVector(outward, surfaceOffset);

  // Bow the quadratic Bezier curve cleanly outward over curved muscle bellies (e.g., temporalis)
  const bowHeight = isSphincter
    ? Math.min(totalLen * 0.25, 0.09 / skullScale)
    : Math.min(Math.max(totalLen * 0.16, 0.09 / skullScale), 0.30 / skullScale);
  const controlPt = startPt.clone().add(endPt).multiplyScalar(0.5).addScaledVector(outward, bowHeight * 2);

  const fullCurve = new THREE.QuadraticBezierCurve3(startPt, controlPt, endPt);
  const curveLen = fullCurve.getLength();

  const arrowMat = new THREE.MeshPhysicalMaterial({
    color: ACTION_ARROW_COLOR,
    emissive: ACTION_ARROW_EMISSIVE,
    emissiveIntensity: 0.48,
    roughness: 0.25,
    metalness: 0.1,
    clearcoat: 0.35,
    transparent: true,
    opacity: 1,
    depthTest: false,
    depthWrite: false
  });

  const headLen = Math.min(curveLen * 0.32, 0.13 / skullScale);
  const shaftRadius = (isolatedKey === key ? 0.013 : 0.016) / skullScale;
  const headRadius = shaftRadius * 2.55;

  // Subdivide the quadratic Bezier at tBase so the tube meets the arrowhead cone base cleanly
  const tBase = Math.max(0.55, Math.min(0.95, 1 - headLen / Math.max(curveLen, 1e-4)));
  const q1 = startPt.clone().lerp(controlPt, tBase);
  const basePt = fullCurve.getPoint(tBase);
  const shaftCurve = new THREE.QuadraticBezierCurve3(startPt, q1, basePt);

  const arrowGroup = new THREE.Group();
  arrowGroup.name = '__muscle_action_arrow__';
  arrowGroup.renderOrder = 999;

  const shaftGeo = new THREE.TubeGeometry(shaftCurve, 28, shaftRadius, 12, false);
  const shaftMesh = new THREE.Mesh(shaftGeo, arrowMat);
  shaftMesh.renderOrder = 999;
  arrowGroup.add(shaftMesh);

  const coneAxis = endPt.clone().sub(basePt);
  const actualHeadLen = Math.max(coneAxis.length(), 1e-4);
  coneAxis.divideScalar(actualHeadLen);

  const headGeo = new THREE.ConeGeometry(headRadius, actualHeadLen, 16);
  const headMesh = new THREE.Mesh(headGeo, arrowMat);
  headMesh.position.copy(basePt).addScaledVector(coneAxis, actualHeadLen * 0.5);
  headMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), coneAxis);
  headMesh.renderOrder = 999;
  arrowGroup.add(headMesh);

  // Floating action label positioned right at the bowed midpoint of the Bezier curve
  const actionText = getEffectiveMuscleAction(key);
  const actionLabelEl = document.createElement('div');
  actionLabelEl.className = 'pin-label cat-action';
  actionLabelEl.dir = uiLang === 'ar' ? 'rtl' : 'ltr';
  actionLabelEl.textContent = actionText;
  if (pinDisplayMode !== 'labels') {
    actionLabelEl.classList.add('dots-only-hidden');
  }

  const labelAnchor = new THREE.Object3D();
  labelAnchor.position.copy(fullCurve.getPoint(0.5));
  arrowGroup.add(labelAnchor);

  const pinCalloutLayer = document.getElementById('pin-callout-layer');
  if (pinCalloutLayer) {
    pinCalloutLayer.appendChild(actionLabelEl);
  }

  activeActionLabelEl = actionLabelEl;
  activeActionLabelObj = null;
  activeActionLabelParent = labelAnchor;

  group.add(arrowGroup);
}

function rebuildPinsForSelectedBone() {
  clearActivePins();
  if (appMode !== 'explore' || !selectedExploreKey || pinDisplayMode === 'hide') return;

  const mesh = meshMap.get(selectedExploreKey);
  const sysId = mesh?.userData?.system || 'bone';
  if (!mesh || !mesh.visible || hiddenKeys.has(selectedExploreKey) || !layerVisibility[sysId]) return;

  const entry = partsData[selectedExploreKey];
  const isMuscle = getSystemIdForEntry(entry) === 'muscle';
  const pins = getEffectiveBonePins(selectedExploreKey);
  const flatLandmarks = getBoneLandmarksFlat(selectedExploreKey);
  const categoryByName = new Map(flatLandmarks.map((l) => [l.name, l.category]));

  const pinKeys = Object.keys(pins);
  if (!pinKeys.length) return;

  const group = new THREE.Group();
  group.name = '__landmark_pins__';

  const isCompactPinViewport = isMobileNarrow() || IS_TOUCH_DEVICE;
  const isFullBodyLoaded = typeof INDIVIDUAL_REGIONS !== 'undefined' && INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r));
  const baseRadius = isolatedKey === selectedExploreKey ? 0.025 : 0.03;
  const fullBodyFactor = isFullBodyLoaded ? (isCompactPinViewport ? 0.32 : 0.38) : 1;
  const localRadius = (baseRadius * fullBodyFactor) / skullScale;
  const originPts = [];
  const insertionPts = [];

  // When Trace Course is active on this vessel/nerve, anchor Proximal Origin / Root at the
  // most superior/central end of the full traced chain and Distal Course at the distal end
  let chainProxLocal = null;
  let chainDistLocal = null;
  if (
    !editPinsMode &&
    typeof activeCourseTraceKey !== 'undefined' &&
    activeCourseTraceKey === selectedExploreKey &&
    typeof activeCourseTraceKeys !== 'undefined' &&
    activeCourseTraceKeys &&
    activeCourseTraceKeys.size > 1
  ) {
    mesh.updateWorldMatrix(true, false);
    const tmpBox = new THREE.Box3();
    let bestProxY = -Infinity;
    let bestProxPt = null;
    let bestDistY = Infinity;
    let bestDistPt = null;
    const isRootTrunkName = (k) => /\b(left ventricle|right ventricle|left atrium|right atrium|ventriculus sinister|ventriculus dexter|atrium sinistrum|atrium dextrum|superior vena cava|inferior vena cava|svc|ivc|ascending aorta|aortic arch|arch of aorta|thoracic aorta|abdominal aorta|aorta)\b/i.test(normalizeAnatomyName(k));
    const selBox = new THREE.Box3();
    selBox.setFromObject(mesh);
    const selCenter = selBox.isEmpty() ? null : selBox.getCenter(new THREE.Vector3());
    let rootPt = null;
    activeCourseTraceKeys.forEach((ck) => {
      const ghostClones = (typeof tempGhostMeshByKey !== 'undefined' && tempGhostMeshByKey.get(ck)) || null;
      const cm = meshMap.get(ck) || (ghostClones && ghostClones[0]) || null;
      if (!cm) return;
      tmpBox.setFromObject(cm);
      if (tmpBox.isEmpty()) return;
      const cCenter = tmpBox.getCenter(new THREE.Vector3());
      const topPt = new THREE.Vector3(cCenter.x, tmpBox.max.y, cCenter.z);
      const botPt = new THREE.Vector3(cCenter.x, tmpBox.min.y, cCenter.z);
      if (isRootTrunkName(ck)) {
        if (!rootPt || cCenter.y < rootPt.y) rootPt = cCenter.clone();
      }
      if (topPt.y > bestProxY) {
        bestProxY = topPt.y;
        bestProxPt = cCenter.clone();
      }
      if (botPt.y < bestDistY) {
        bestDistY = botPt.y;
        bestDistPt = cCenter.clone();
      }
    });
    if (rootPt && selCenter) {
      bestProxPt = rootPt;
      bestDistPt = selCenter;
    }
    if (bestProxPt && bestDistPt && bestProxPt.distanceTo(bestDistPt) > 0.02) {
      const pL = mesh.worldToLocal(bestProxPt.clone());
      const dL = mesh.worldToLocal(bestDistPt.clone());
      chainProxLocal = [pL.x, pL.y, pL.z];
      chainDistLocal = [dL.x, dL.y, dL.z];
    }
  }

  pinKeys.forEach((name) => {
    if (!editPinsMode && isPlaceholderPinName(name)) return;
    const rec = pins[name];
    if (!rec || !Array.isArray(rec.pos) || rec.pos.length !== 3) return;
    let coords = rec.pos;
    if (chainProxLocal && /^(proximal origin|proximal root)/i.test(name)) {
      coords = chainProxLocal;
    } else if (chainDistLocal && /^distal course/i.test(name)) {
      coords = chainDistLocal;
    }

    const category = rec.type || categoryByName.get(name) || 'other';
    const colorHex = PIN_CATEGORY_COLORS[category] || PIN_CATEGORY_COLORS.other;

    if (category === 'origin') {
      originPts.push(new THREE.Vector3(coords[0], coords[1], coords[2]));
    } else if (category === 'insertion') {
      insertionPts.push(new THREE.Vector3(coords[0], coords[1], coords[2]));
    }

    const isChainOverridePin = Boolean((chainProxLocal && /^(proximal origin|proximal root)/i.test(name)) || (chainDistLocal && /^distal course/i.test(name)));
    // Always render landmark pin dots cleanly on top of their parent bone/muscle in Dots Only & Dots + Names
    const isAlwaysOnTopPin = true;
    const mobilePinScale = isCompactPinViewport ? 0.65 : 1;
    const geo = new THREE.SphereGeometry(localRadius * 0.45 * mobilePinScale, 16, 16);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.1,
      transparent: isAlwaysOnTopPin,
      opacity: 1,
      depthTest: false,
      depthWrite: false
    });

    const dot = new THREE.Mesh(geo, mat);
    dot.position.set(coords[0], coords[1], coords[2]);
    dot.userData = { landmarkName: name, category, baseLocalRadius: localRadius * 0.45 * mobilePinScale };
    dot.renderOrder = 1000;

    if (isCompactPinViewport) {
      const hitGeo = new THREE.SphereGeometry(localRadius * 0.65, 10, 10);
      const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData = { landmarkName: name, category };
      dot.add(hitMesh);
    }

    const labelEl = document.createElement('div');
    labelEl.className = `pin-label cat-${category}`;
    labelEl.dir = uiLang === 'ar' ? 'rtl' : 'auto';
    const prefix = category === 'origin' ? `${tUI('originLabel')} · ` : category === 'insertion' ? `${tUI('insertionLabel')} · ` : '';
    const localizedRaw = getLocalizedLandmarkDisplayName(entry, name);
    const localizedFull = localizedRaw !== name ? localizedRaw : formatPlacedPinName(name, rec, entry);
    const stripCalloutLaterality = (txt) => String(txt || '')
      .replace(/\s*\(\s*(?:left|right|l|r|левый|левая|левое|правый|правая|правое|أيسر|أيمن|يسرى|يمنى)\s*\)/gi, '')
      .replace(/\b(?:left|right|dextri|sinistri|dexter|sinister|dextrum|sinistrum|правый|правая|правое|левый|левая|левое)\b/gi, '')
      .replace(/(?:^|\s)(?:الأيمن|الأيسر|اليمنى|اليسرى|أيمن|أيسر|يمنى|يسرى)(?=\s|$)/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
    const shortName = stripCalloutLaterality(
      localizedFull.replace(/^(origin|insertion|начало|прикрепление|المنشأ|المرتكز)\s*[:·\-–—]\s*/i, '').trim()
    );
    labelEl.textContent = prefix
      ? (shortName && !isPlaceholderPinName(shortName) ? `${prefix}${shortName}` : prefix.replace(/\s*·\s*$/, ''))
      : stripCalloutLaterality(localizedFull);
    labelEl.addEventListener('pointerdown', (e) => e.stopPropagation());
    labelEl.addEventListener('pointerenter', () => updateHoverTooltip(0, 0, null));
    labelEl.addEventListener('click', (e) => {
      e.stopPropagation();
      selectLandmark(name, { scrollSidebar: true });
    });

    const pinCalloutLayer = document.getElementById('pin-callout-layer');
    if (pinCalloutLayer) {
      pinCalloutLayer.appendChild(labelEl);
    }

    group.add(dot);
    activePinEntries.push({ name, category, mesh: dot, labelObj: null, labelEl });
  });

  if (isMuscle && originPts.length > 0 && insertionPts.length > 0) {
    buildMuscleActionArrow(group, mesh, selectedExploreKey, originPts, insertionPts);
  }

  mesh.add(group);
  activePinGroup = group;
  activePinParent = mesh;
  // If fadeOthersKey is active while picking a landmark, keep the single-mesh ghost shell active
  if (typeof fadeOthersKey === 'string' && fadeOthersKey && typeof requestLightGhostShell === 'function') {
    requestLightGhostShell();
  }

  updateActivePinVisuals();
  if (typeof updatePinScales === 'function') updatePinScales(true);
  needsRender = true;
}

function updateActivePinVisuals() {
  if (activePinGroup) {
    const parentSys = activePinParent?.userData?.system || 'bone';
    const parentVisible = Boolean(
      activePinParent &&
      activePinParent.visible &&
      layerVisibility[parentSys] &&
      (!selectedExploreKey || !hiddenKeys.has(selectedExploreKey))
    );
    activePinGroup.visible = parentVisible;
  }
  activePinEntries.forEach(({ name, category, mesh, labelEl }) => {
    const isActive = name === activeLandmarkName;
    const isHovered = name === hoveredPinName;
    const baseHex = PIN_CATEGORY_COLORS[category] || PIN_CATEGORY_COLORS.other;

    mesh.scale.setScalar(isActive ? 1.55 : isHovered ? 1.3 : 1);
    mesh.material.color.setHex(isActive ? 0xffffff : baseHex);
    mesh.material.emissive.setHex(isActive ? highlightColorHex : baseHex);
    mesh.material.emissiveIntensity = isActive ? 0.95 : isHovered ? 0.75 : 0.45;

    labelEl.classList.toggle('active', isActive);
    // Dots Only strictly hides all text pill boxes while leaving 3D pin dots visible
    const hideLabel = pinDisplayMode !== 'labels';
    labelEl.classList.toggle('dots-only-hidden', hideLabel);
  });

  if (activeActionLabelEl) {
    activeActionLabelEl.classList.toggle('dots-only-hidden', pinDisplayMode !== 'labels');
  }
}

function setPinDisplayMode(mode) {
  if (!['hide', 'dots', 'labels'].includes(mode)) return;
  pinDisplayMode = mode;
  localStorage.setItem(PIN_MODE_STORAGE_KEY, pinDisplayMode);

  if (pinDisplayMode === 'hide' && editPinsMode) {
    editPinsMode = false;
  }

  rebuildPinsForSelectedBone();
  renderExploreCard(selectedExploreKey);
  needsRender = true;
  updatePinCalloutLayout();
}

function selectLandmark(name, { scrollSidebar = false } = {}) {
  activeLandmarkName = name;

  // If the landmark has coordinates and pins were hidden, switch to Dots Only so it becomes visible
  if (selectedExploreKey && name) {
    const pins = getEffectiveBonePins(selectedExploreKey);
    if (pins[name] && pinDisplayMode === 'hide') {
      pinDisplayMode = 'dots';
      localStorage.setItem(PIN_MODE_STORAGE_KEY, pinDisplayMode);
      rebuildPinsForSelectedBone();
      renderExploreCard(selectedExploreKey);
    }
  }

  // If fadeOthersKey is active while picking a landmark, keep the single-mesh ghost shell active
  if (typeof fadeOthersKey === 'string' && fadeOthersKey && typeof requestLightGhostShell === 'function') {
    requestLightGhostShell();
  }

  updateActivePinVisuals();

  const items = exploreCard.querySelectorAll('.landmark-item');
  items.forEach((el) => {
    const match = el.dataset.landmark === name;
    el.classList.toggle('active', match);
    if (match && scrollSidebar) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });

  const selectEl = document.getElementById('pin-landmark-select');
  if (selectEl && name) {
    selectEl.value = name;
  }
}

// 7. Mode Switching & Quick Search Focus (including V1/V2/V3/CN V Pathway Highlighting)
const TRIGEMINAL_PATHWAYS = [
  {
    id: 'pathway::v1',
    title: 'V1 — Ophthalmic Nerve Pathway (CN V₁)',
    subtitle: 'Pathway · Superior orbital fissure',
    aliases: [
      'v1', 'cn v1', 'cn5 v1', 'cn v 1', 'v1 pathway', 'ophthalmic', 'ophthalmic nerve',
      'ophthalmic division', 'supraorbital', 'supratrochlear', 'lacrimal nerve',
      'nasociliary', 'ethmoidal nerve', 'infratrochlear', 'long ciliary'
    ],
    nerveBases: ['Trigeminal nerve (V)', 'Sensory root of trigeminal nerve', 'Ophthalmic nerve'],
    originBases: ['Pons'],
    contextBoneBases: ['Sphenoid bone', 'Frontal bone', 'Ethmoid bone', 'Lacrimal bone'],
    exitForamen: 'Superior orbital fissure (Sphenoid bone)',
    course: 'Pons → Sensory root → Trigeminal (Gasserian) ganglion → Lateral wall of cavernous sinus → Superior orbital fissure → Orbit & forehead',
    presentNote: 'Loaded meshes: Pons, Sensory root, Trigeminal ganglion/trunk (V), and Ophthalmic nerve (V1).',
    missingNote: 'Separate frontal (supraorbital/supratrochlear), lacrimal, and nasociliary (ethmoidal, infratrochlear, long ciliary) sub-branches are merged into the Ophthalmic nerve mesh in head_neck.glb.'
  },
  {
    id: 'pathway::v2',
    title: 'V2 — Maxillary Nerve Pathway (CN V₂)',
    subtitle: 'Pathway · Foramen rotundum',
    aliases: [
      'v2', 'cn v2', 'cn5 v2', 'cn v 2', 'v2 pathway', 'maxillary', 'maxillary nerve',
      'maxillary division', 'zygomatic nerve', 'pterygopalatine', 'palatine nerve',
      'superior alveolar', 'asa', 'msa', 'psa', 'infraorbital nerve', 'infra-orbital nerve'
    ],
    nerveBases: ['Trigeminal nerve (V)', 'Sensory root of trigeminal nerve', 'Maxillary nerve', 'Meningeal branch of maxillary nerve'],
    originBases: ['Pons'],
    contextBoneBases: ['Sphenoid bone', 'Maxilla', 'Palatine bone', 'Zygomatic bone'],
    exitForamen: 'Foramen rotundum (Sphenoid bone) → Inferior orbital fissure → Infraorbital foramen',
    course: 'Pons → Sensory root → Trigeminal (Gasserian) ganglion → Foramen rotundum → Pterygopalatine fossa → Inferior orbital fissure → Infraorbital canal',
    presentNote: 'Loaded meshes: Pons, Sensory root, Trigeminal ganglion/trunk (V), Maxillary nerve (V2), and Meningeal branch of maxillary nerve.',
    missingNote: 'Separate zygomatic, pterygopalatine/palatine, and superior alveolar (ASA/MSA/PSA) sub-meshes are not exported individually in head_neck.glb (infraorbital continuation is part of the Maxillary nerve mesh).'
  },
  {
    id: 'pathway::v3',
    title: 'V3 — Mandibular Nerve Pathway (CN V₃)',
    subtitle: 'Pathway · Foramen ovale',
    aliases: [
      'v3', 'cn v3', 'cn5 v3', 'cn v 3', 'v3 pathway', 'mandibular', 'mandibular nerve',
      'mandibular division', 'buccal nerve', 'auriculotemporal', 'lingual nerve',
      'inferior alveolar', 'inferior alveolar nerve', 'mental nerve', 'mylohyoid nerve', 'incisive'
    ],
    nerveBases: [
      'Trigeminal nerve (V)', 'Sensory root of trigeminal nerve', 'Motor root of trigeminal nerve',
      'Anterior division of mandibular nerve', 'Posterior division of mandibular nerve',
      'Buccal nerve', 'Lingual nerve', 'Inferior alveolar nerve', 'Nerve to mylohyoid muscle', 'Mental nerve'
    ],
    originBases: ['Pons'],
    contextBoneBases: ['Sphenoid bone', 'Mandible', 'Temporal bone'],
    exitForamen: 'Foramen ovale (Sphenoid bone) → Mandibular foramen → Mental foramen',
    course: 'Pons → Sensory & Motor roots → Trigeminal ganglion → Foramen ovale → Infratemporal fossa (Anterior & Posterior divisions) → Buccal, Lingual & Inferior alveolar → Mental nerve',
    presentNote: 'Loaded meshes: Pons, Sensory & Motor roots, Trigeminal (V), Anterior & Posterior divisions, Buccal, Lingual, Inferior alveolar, Nerve to mylohyoid, and Mental nerve.',
    missingNote: 'Auriculotemporal nerve and terminal incisive sub-branch are not exported as separate meshes in head_neck.glb.'
  },
  {
    id: 'pathway::cn5',
    title: 'CN V — Full Trigeminal Nerve (V₁ + V₂ + V₃)',
    subtitle: 'Pathway · All 3 divisions',
    aliases: [
      'cn v', 'cn 5', 'cn5', 'trigeminal', 'trigeminal nerve', 'trigeminal pathway',
      'fifth cranial nerve', 'gasserian', 'trigeminal ganglion', 'v1 v2 v3'
    ],
    nerveBases: [
      'Trigeminal nerve (V)', 'Sensory root of trigeminal nerve', 'Motor root of trigeminal nerve',
      'Ophthalmic nerve', 'Maxillary nerve', 'Meningeal branch of maxillary nerve',
      'Anterior division of mandibular nerve', 'Posterior division of mandibular nerve',
      'Buccal nerve', 'Lingual nerve', 'Inferior alveolar nerve', 'Nerve to mylohyoid muscle', 'Mental nerve'
    ],
    originBases: ['Pons'],
    contextBoneBases: ['Sphenoid bone', 'Frontal bone', 'Maxilla', 'Mandible'],
    exitForamen: 'Superior orbital fissure (V₁), Foramen rotundum (V₂), Foramen ovale (V₃)',
    course: 'Pons → Trigeminal roots & Gasserian ganglion → Trifurcation into V1 (Ophthalmic), V2 (Maxillary), and V3 (Mandibular) divisions',
    presentNote: 'Loaded meshes: Pons, Sensory & Motor roots, Trigeminal (V), V1 Ophthalmic, V2 Maxillary, and all loaded V3 Mandibular branches.',
    missingNote: 'Sub-branches not exported separately in head_neck.glb: supraorbital/supratrochlear/lacrimal/nasociliary (V1), palatine/zygomatic/ASA-MSA-PSA (V2), and auriculotemporal (V3).'
  }
];

function resolvePathwaySideKeys(bases, sideFilter) {
  const keys = [];
  bases.forEach((base) => {
    if (meshMap.has(base)) {
      keys.push(base);
      return;
    }
    if ((sideFilter === 'both' || sideFilter === 'left') && meshMap.has(`${base}.l`)) {
      keys.push(`${base}.l`);
    }
    if ((sideFilter === 'both' || sideFilter === 'right') && meshMap.has(`${base}.r`)) {
      keys.push(`${base}.r`);
    }
  });
  return Array.from(new Set(keys));
}

const _FLAT_SIDE_NOUN_RX = /^(.+\b(?:artery|vein|nerve|muscle|bone|gland|node|nodes|duct|trunk|branch|branches|ligament|tendon|sinus|plexus|fascia|lata|hand|cartilage|process|foramen|fossa|sulcus|canal|crest|spine|tubercle|condyle|epicondyle|ganglion|nucleus|ramus|rami|arch|head|body|neck|root|valve|lobe|organ|joint|bursa|sheath|cavity|membrane|septum|groove|notch|ridge|line|margin|border|surface|pole|wing|horn|tuberosity|trochanter|malleolus|phalange|phalanx|rib|vertebra|disk|disc|capsule|retinaculum|aponeurosis|biceps|triceps|quadriceps|division))([lr])$/i;

function parseRawGlbSideAndName(rawKey) {
  const s = String(rawKey || '').trim();
  if (!s) return { isLeft: false, isRight: false, stripped: '', dotRestored: '' };
  // 1. Standard Blender ".l" / ".r"
  if (/\.(l|r)$/i.test(s)) {
    const isLeft = /\.l$/i.test(s);
    const stripped = s.replace(/\.(l|r)$/i, '').replace(/[_]+/g, ' ').trim();
    return { isLeft, isRight: !isLeft, stripped, dotRestored: s };
  }
  // 2. Three.js-flattened ")l" / ")r" (e.g. "Vagus nerve (X)l")
  if (/\)[lr]$/i.test(s)) {
    const isLeft = /l$/i.test(s);
    const stripped = s.replace(/(\))[lr]$/i, '$1').replace(/[_]+/g, ' ').trim();
    return { isLeft, isRight: !isLeft, stripped, dotRestored: `${s.slice(0, -1)}.${isLeft ? 'l' : 'r'}` };
  }
  // 3. Direct check: if inserting a dot before a trailing l/r matches a real partsData or meshMap key
  const tailSide = s.match(/^(.+[a-z0-9)])([lr])$/i);
  if (tailSide) {
    const candidateDot = `${tailSide[1]}.${tailSide[2].toLowerCase()}`;
    const candidateDotCap = `${tailSide[1]}.${tailSide[2].toUpperCase()}`;
    if ((typeof partsData !== 'undefined' && (partsData[candidateDot] || partsData[candidateDotCap])) ||
        (typeof meshMap !== 'undefined' && (meshMap.has(candidateDot) || meshMap.has(candidateDotCap)))) {
      const isLeft = tailSide[2].toLowerCase() === 'l';
      return {
        isLeft,
        isRight: !isLeft,
        stripped: tailSide[1].replace(/[_]+/g, ' ').trim(),
        dotRestored: (partsData[candidateDot] || meshMap.has(candidateDot)) ? candidateDot : candidateDotCap
      };
    }
  }
  // 4. Anatomical noun + flattened l/r (e.g. "Popliteal arteryl" -> "Popliteal artery.l")
  const flatMatch = s.match(_FLAT_SIDE_NOUN_RX);
  if (flatMatch) {
    const isLeft = flatMatch[2].toLowerCase() === 'l';
    const base = flatMatch[1].replace(/[_]+/g, ' ').trim();
    return { isLeft, isRight: !isLeft, stripped: base, dotRestored: `${flatMatch[1]}.${isLeft ? 'l' : 'r'}` };
  }
  return { isLeft: false, isRight: false, stripped: s.replace(/[_]+/g, ' ').trim(), dotRestored: s };
}

// O(1) lookup caches for resolving raw GLB names to canonical partsData/meshMap keys
let _partsNormCacheCount = -1;
let _partsByNormEn = new Map();
let _partsByNormEnNoSide = new Map();
let _meshNormCacheCount = -1;
let _meshByNormEn = new Map();
let _meshByNormEnNoSide = new Map();

function _ensurePartsNormCache() {
  if (typeof partsData === 'undefined' || !partsData) return;
  const keys = Object.keys(partsData);
  if (keys.length === _partsNormCacheCount && keys.length > 0) return;
  _partsNormCacheCount = keys.length;
  _partsByNormEn = new Map();
  _partsByNormEnNoSide = new Map();
  const normFn = typeof normalizeAnatomyName === 'function'
    ? normalizeAnatomyName
    : (s) => String(s || '').toLowerCase().trim();
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const entry = partsData[k];
    if (!entry) continue;
    const enArr = Array.isArray(entry.answers?.en) ? entry.answers.en : [];
    const laArr = Array.isArray(entry.answers?.la) ? entry.answers.la : [];
    const allNames = [...enArr, ...laArr, k];
    for (let j = 0; j < allNames.length; j++) {
      const kNorm = normFn(allNames[j]);
      if (!kNorm) continue;
      if (!_partsByNormEn.has(kNorm)) _partsByNormEn.set(kNorm, k);
      const noSide = kNorm.replace(/^(left|right)\s+/, '');
      if (noSide && !_partsByNormEnNoSide.has(noSide)) _partsByNormEnNoSide.set(noSide, k);
    }
  }
}

function _ensureMeshNormCache() {
  if (typeof meshMap === 'undefined' || !meshMap) return;
  if (meshMap.size === _meshNormCacheCount) return;
  _meshNormCacheCount = meshMap.size;
  _meshByNormEn = new Map();
  _meshByNormEnNoSide = new Map();
  const normFn = typeof normalizeAnatomyName === 'function'
    ? normalizeAnatomyName
    : (s) => String(s || '').toLowerCase();
  meshMap.forEach((_, k) => {
    const e = typeof partsData !== 'undefined' ? partsData[k] : null;
    if (!e) return;
    const kEn = normFn(e.answers?.en?.[0] || k);
    if (!kEn) return;
    if (!_meshByNormEn.has(kEn)) _meshByNormEn.set(kEn, k);
    const noSide = kEn.replace(/^(left|right)\s+/, '');
    if (noSide && !_meshByNormEnNoSide.has(noSide)) _meshByNormEnNoSide.set(noSide, k);
  });
}

function resolveCanonicalPartsKey(rawKey) {
  if (!rawKey) return null;
  if (typeof meshMap !== 'undefined' && meshMap.has(rawKey) && partsData[rawKey]) return rawKey;
  if (partsData[rawKey]) return rawKey;
  const parsed = parseRawGlbSideAndName(rawKey);
  if (parsed.dotRestored) {
    if (typeof meshMap !== 'undefined' && meshMap.has(parsed.dotRestored)) return parsed.dotRestored;
    if (partsData[parsed.dotRestored]) return parsed.dotRestored;
  }
  const tryNorms = [];
  if (parsed.stripped) tryNorms.push(parsed.stripped);
  // Extra safety: if rawKey ends in a flattened anatomical side suffix without dot, try stripping trailing l/r
  if (/[a-z][lr]$/i.test(rawKey) && rawKey.length > 5 && !/\.(l|r)$/i.test(rawKey)) {
    tryNorms.push(rawKey.slice(0, -1).replace(/[_]+/g, ' ').trim());
  }
  const normFn = typeof normalizeAnatomyName === 'function'
    ? normalizeAnatomyName
    : (s) => String(s || '').toLowerCase().trim();
  const wantSide = parsed.isLeft ? 'left' : parsed.isRight ? 'right' : null;
  _ensureMeshNormCache();
  _ensurePartsNormCache();

  for (let i = 0; i < tryNorms.length; i++) {
    const cand = tryNorms[i];
    if (typeof meshMap !== 'undefined' && meshMap.has(cand) && partsData[cand]) return cand;
    if (partsData[cand]) return cand;
    const targetNorm = normFn(cand);
    if (!targetNorm) continue;
    const baseTarget = targetNorm.replace(/^(left|right)\s+/, '');

    // 1. O(1) lookup in loaded meshes (prefer exact side match)
    if (_meshByNormEn.has(targetNorm)) return _meshByNormEn.get(targetNorm);
    if (wantSide && _meshByNormEn.has(`${wantSide} ${baseTarget}`)) return _meshByNormEn.get(`${wantSide} ${baseTarget}`);
    if (!wantSide && _meshByNormEnNoSide.has(baseTarget)) return _meshByNormEnNoSide.get(baseTarget);

    // 2. O(1) lookup across ALL partsData entries (handles keys like LL_ART_POPLITEAL outside active region)
    if (_partsByNormEn.has(targetNorm)) return _partsByNormEn.get(targetNorm);
    if (wantSide && _partsByNormEn.has(`${wantSide} ${baseTarget}`)) return _partsByNormEn.get(`${wantSide} ${baseTarget}`);
    if (_partsByNormEnNoSide.has(baseTarget)) return _partsByNormEnNoSide.get(baseTarget);
  }
  return null;
}

function buildSearchIndex() {
  const items = [];
  TRIGEMINAL_PATHWAYS.forEach((pw) => {
    items.push({
      kind: 'pathway',
      key: pw.id,
      pathway: pw,
      title: pw.title,
      subtitle: pw.subtitle,
      cnCode: pw.id === 'pathway::v1' ? 'v1' : pw.id === 'pathway::v2' ? 'v2' : pw.id === 'pathway::v3' ? 'v3' : 'cn v',
      cnRoman: pw.id === 'pathway::cn5' ? 'v' : pw.id.replace('pathway::', ''),
      cnIsTrunk: pw.id === 'pathway::cn5',
      searchText: `${pw.title} ${pw.aliases.join(' ')}`.toLowerCase()
    });
  });
  meshMap.forEach((mesh, key) => {
    const entry = partsData[key];
    if (!entry) return;
    const enPrimary = formatCapitalized(entry.answers?.en?.[0] || key);
    const ruPrimary = entry.nameRu ? formatCapitalized(entry.nameRu) : '';
    const arPrimary = entry.nameAr ? entry.nameAr : '';
    const laPrimary = formatCapitalized(entry.answers?.la?.[0] || '');
    const sysLabel = SYSTEM_CONFIG[getSystemIdForEntry(entry)]?.label || 'Structure';
    const cnFam = typeof getCourseCranialNerveFamily === 'function' ? getCourseCranialNerveFamily(key) : null;
    const cnPrefix = cnFam ? `${cnFam.roman} — ` : '';
    const cnAliases = cnFam ? ` ${cnFam.roman} ${cnFam.roman.replace(/\s+/g, '')} ${cnFam.numeral} cn${cnFam.num} cn ${cnFam.num} ${(cnFam.aliases || []).join(' ')}` : '';
    const cnExcludeFromTrunkRx = /\b(nucleus|nuclei|ganglion|ganglia|tract|root|roots|radix|canal|foramen|fissure|sulcus|muscle|plexus|artery|vein|branch|branches|ramus|rami|division|sheath|sheet|process)\b/i;
    const cnBranchRx = /\b(branch|branches|ramus|rami|division|plexus)\b/i;
    const cnNameForTier = normalizeAnatomyName(`${enPrimary} ${laPrimary} ${key}`);
    const isExcludedFromTrunk = cnExcludeFromTrunkRx.test(cnNameForTier);
    const cnTier = !cnFam
      ? 0
      : (!isExcludedFromTrunk && cnFam.trunkRx && (cnFam.trunkRx.test(enPrimary) || cnFam.trunkRx.test(laPrimary) || cnFam.trunkRx.test(key)))
        ? 1
        : (cnBranchRx.test(cnNameForTier) && !/\b(nucleus|nuclei|ganglion|ganglia|tract|root|roots|radix|canal|foramen|fissure|sulcus|muscle|artery|vein)\b/i.test(cnNameForTier))
          ? 2
          : 3;
    const cnIsTrunk = cnTier === 1;
    const aliases = [...(entry.answers?.en || []), ...(entry.answers?.la || []), entry.nameRu || '', entry.nameAr || '', key].join(' ');
    const baseTitle = formatCapitalized(getDisplayName(key));
    const displayTitle = (cnFam && !new RegExp(`\\b${cnFam.roman.replace(/\s+/g, '\\s*')}\\b`, 'i').test(baseTitle))
      ? `${cnPrefix}${baseTitle}`
      : baseTitle;

    items.push({
      kind: 'organ',
      key,
      title: displayTitle,
      subtitle: `${cnFam ? `${cnFam.roman} · ` : ''}${sysLabel}${(uiLang === 'ru' || uiLang === 'ar') && laPrimary ? ` · ${laPrimary}` : langMode === 'en' && laPrimary ? ` · ${laPrimary}` : langMode === 'la' ? ` · ${enPrimary}` : ''}`,
      cnCode: cnFam ? cnFam.roman.toLowerCase() : null,
      cnRoman: cnFam ? cnFam.numeral.toLowerCase() : null,
      cnTier,
      cnIsTrunk,
      searchText: normalizeSearchText(`${enPrimary} ${ruPrimary} ${arPrimary} ${laPrimary} ${aliases}${cnAliases}`)
    });

    const pins = getEffectiveBonePins(key);
    Object.keys(pins).forEach((pinName) => {
      items.push({
        kind: 'pin',
        key,
        pinName,
        title: pinName,
        subtitle: `Pin · ${displayTitle}`,
        searchText: normalizeSearchText(`${pinName} ${enPrimary} ${ruPrimary} ${arPrimary} ${laPrimary}`)
      });
    });
  });
  // Global Search: also index unloaded meshes from the cached full-body GLB so Search
  // spans every body region regardless of the active region tab (no Full Body pill/switch)
  if (typeof cachedWholeBodyGltf !== 'undefined' && cachedWholeBodyGltf && cachedWholeBodyGltf.scene) {
    const indexedKeys = new Set();
    meshMap.forEach((m, k) => indexedKeys.add(k));
    const guessRegionLabel = (nm) => {
      const l = nm.toLowerCase();
      if (/\b(femur|tibia|fibula|patella|foot|pedis|metatars|plantar|saphen|popliteal|femoral|iliac|sciatic|glute|quadricep|hamstring|calf|soleus|gastroc|ankle|tarsal)\b/.test(l)) return 'Lower Limb';
      if (/\b(humerus|radius|ulna|hand|manus|metacarp|palmar|cephalic|basilic|cubital|brachial|radial|ulnar|axillar|clavicle|scapula|deltoid|biceps|triceps|wrist|carpal)\b/.test(l)) return 'Upper Limb';
      if (/\b(aorta|vena cava|heart|lung|pleura|diaphragm|rib|sternum|thorac|abdomin|liver|stomach|spleen|pancreas|kidney|renal|colon|intestin|celiac|mesenteric|portal|azygos|vagus|esophag|gastric|hepatic)\b/.test(l)) return 'Torso';
      if (/\b(nerve|nervus|ganglion|plexus|nucleus|tract|chiasm|radix|ramus|rami|chorda|petrosal|laryngeal|ansa)\b/.test(l)) return 'Nerves';
      return 'Other';
    };
    // One-time console audit of real fascia/aponeurosis/retinaculum meshes in full-body GLB
    const shouldAuditFasciae = !window.__fasciaAuditLogged;
    const fasciaAuditRows = shouldAuditFasciae ? [] : null;
    const _auditTmpBox = shouldAuditFasciae ? new THREE.Box3() : null;
    const _auditTmpSize = shouldAuditFasciae ? new THREE.Vector3() : null;
    cachedWholeBodyGltf.scene.traverse((obj) => {
      if (!obj || !obj.isMesh || !obj.name) return;
      const rawKey = obj.name;
      if (isFlattenedGHelperName(rawKey)) return;
      if (shouldAuditFasciae && /fascia|aponeurosis|retinaculum/i.test(rawKey) && !isBlenderHelperMesh(obj)) {
        const posCount = obj.geometry?.attributes?.position?.count || 0;
        const tris = obj.geometry?.index ? Math.floor(obj.geometry.index.count / 3) : Math.floor(posCount / 3);
        _auditTmpBox.setFromObject(obj);
        _auditTmpBox.getSize(_auditTmpSize);
        const sysLabel = partsData[rawKey] ? (SYSTEM_CONFIG[getSystemIdForEntry(partsData[rawKey])]?.label || 'Other') : guessRegionLabel(rawKey);
        fasciaAuditRows.push({
          rawName: rawKey,
          layer: sysLabel,
          tris,
          size: `${_auditTmpSize.x.toFixed(3)}×${_auditTmpSize.y.toFixed(3)}×${_auditTmpSize.z.toFixed(3)}`
        });
      }
      if (indexedKeys.has(rawKey) || isBlenderHelperMesh(obj)) return;
      if (!/[a-z]{3,}/i.test(rawKey)) return;
      indexedKeys.add(rawKey);
      // Handle Blender ".l"/".r" AND Three.js-flattened "arteryl"/"Vagus nerve (X)l" naming
      const canonicalKey = resolveCanonicalPartsKey(rawKey);
      if (canonicalKey && indexedKeys.has(canonicalKey)) return;
      const canonicalEntry = canonicalKey ? partsData[canonicalKey] : null;
      const parsedSide = parseRawGlbSideAndName(rawKey);
      const isLeft = parsedSide.isLeft;
      const isRight = parsedSide.isRight;
      const strippedKey = parsedSide.stripped;
      const cleanName = formatCapitalized(strippedKey);
      const sidePrefix = isLeft ? 'Left ' : isRight ? 'Right ' : '';
      const loweredClean = /^[A-Z][a-z]/.test(cleanName)
        ? cleanName.charAt(0).toLowerCase() + cleanName.slice(1)
        : cleanName;
      const displayBase = canonicalEntry
        ? formatCapitalized(getDisplayName(canonicalKey))
        : (/^left |^right /i.test(cleanName)
          ? cleanName
          : (sidePrefix ? `${sidePrefix}${loweredClean}` : cleanName));
      const cnFam = CRANIAL_NERVE_MAP.find((f) => f.rx.test(strippedKey) || f.rx.test(rawKey)) || null;
      // Only tag actual nerve/brainstem items as CN family (never bones/vessels/muscles)
      const isLikelyCN = Boolean(cnFam && /\b(nerve|nervus|nucleus|nuclei|ganglion|ganglia|optic|chiasm|tract|radix|ramus|rami|chorda|petrosal|vagus|laryngeal|ansa)\b/i.test(strippedKey));
      const useCn = isLikelyCN ? cnFam : null;
      const cnPrefix = useCn ? `${useCn.roman} — ` : '';
      const cnAliases = useCn ? ` ${useCn.roman} ${useCn.roman.replace(/\s+/g, '')} ${useCn.numeral} cn${useCn.num} cn ${useCn.num} ${(useCn.aliases || []).join(' ')}` : '';
      const cnNegRx = /\b(nucleus|nuclei|ganglion|ganglia|tract|root|roots|radix|canal|foramen|fissure|sulcus|muscle|plexus|artery|vein|branch|branches|ramus|rami|division|sheath|sheet|process)\b/i;
      const cnBrRx = /\b(branch|branches|ramus|rami|division|plexus)\b/i;
      const cnNorm = typeof normalizeAnatomyName === 'function' ? normalizeAnatomyName(strippedKey) : strippedKey.toLowerCase();
      const cnTier = !useCn
        ? 0
        : (!cnNegRx.test(cnNorm) && useCn.trunkRx && (useCn.trunkRx.test(strippedKey) || useCn.trunkRx.test(rawKey)))
          ? 1
          : (cnBrRx.test(cnNorm) && !/\b(nucleus|nuclei|ganglion|ganglia|tract|root|roots|radix|canal|foramen|fissure|sulcus|muscle|artery|vein)\b/i.test(cnNorm))
            ? 2
            : 3;
      const regLabel = useCn && cnTier === 1 ? 'Nerves' : guessRegionLabel(rawKey);
      const title = (useCn && !new RegExp(`\\b${useCn.roman.replace(/\s+/g, '\\s*')}\\b`, 'i').test(displayBase))
        ? `${cnPrefix}${displayBase}`
        : displayBase;
      items.push({
        kind: 'organ',
        key: canonicalKey || rawKey,
        title,
        subtitle: `${useCn ? `${useCn.roman} · ` : ''}${canonicalEntry ? (SYSTEM_CONFIG[getSystemIdForEntry(canonicalEntry)]?.label || regLabel) : regLabel}`,
        outsideRegion: !(canonicalKey && meshMap.has(canonicalKey)),
        cnCode: useCn ? useCn.roman.toLowerCase() : null,
        cnRoman: useCn ? useCn.numeral.toLowerCase() : null,
        cnTier,
        cnIsTrunk: cnTier === 1,
        searchText: normalizeSearchText(`${displayBase} ${strippedKey} ${rawKey}${cnAliases}`)
      });
    });
    if (shouldAuditFasciae) {
      window.__fasciaAuditLogged = true;
    }
  }
  searchIndex = items;
}

function parseRomanCranialQuery(q) {
  const norm = String(q || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const m = norm.match(/^(?:cn\s*)?(xii|xi|ix|viii|vii|vi|iv|iii|ii|i|v[123]|v|x|1[0-2]|[1-9])$/);
  if (!m) return null;
  const numToRom = { '1': 'i', '2': 'ii', '3': 'iii', '4': 'iv', '5': 'v', '6': 'vi', '7': 'vii', '8': 'viii', '9': 'ix', '10': 'x', '11': 'xi', '12': 'xii' };
  const raw = m[1];
  return numToRom[raw] || raw;
}

function renderSearchResults(query) {
  if (!searchResultsEl) return;
  const q = normalizeSearchText((query || '').trim());
  if (!q) {
    searchResultsEl.classList.add('hidden');
    searchResultsEl.innerHTML = '';
    return;
  }

  const romanTarget = parseRomanCranialQuery(q);
  const tokens = q.split(/\s+/).filter(Boolean);
  const scored = [];
  for (let i = 0; i < searchIndex.length; i++) {
    const item = searchIndex[i];
    let score = 0;
    const titleLower = normalizeSearchText(item.title);

    if (romanTarget) {
      if (item.cnRoman === romanTarget) {
        const cnNormName = normalizeAnatomyName(`${item.title} ${item.key}`);
        const negRx = /\b(nucleus|nuclei|ganglion|ganglia|tract|root|roots|radix|canal|foramen|fissure|sulcus|muscle|plexus|artery|vein|branch|branches|ramus|rami|process)\b/i;
        const brRx = /\b(branch|branches|ramus|rami)\b/i;
        if (item.kind === 'organ') {
          if (negRx.test(cnNormName)) {
            score = brRx.test(cnNormName) && !/\b(nucleus|nuclei|ganglion|ganglia|tract|root|roots|radix|canal|foramen|fissure|sulcus|muscle|artery|vein)\b/i.test(cnNormName)
              ? 900
              : 650;
          } else if (item.cnTier === 1) {
            score = 1100;
          } else {
            score = 700;
          }
        } else if (item.kind === 'pathway') {
          score = item.cnIsTrunk ? 980 : 940;
        } else {
          score = 650;
        }
        scored.push({ item, score });
        continue;
      }
      // For Roman numeral queries like "X", "V", "XII", avoid substring noise like "axilla", "flexor", "maxilla"
      const wordRx = new RegExp(`\\b${romanTarget}\\b`, 'i');
      if (wordRx.test(item.title)) {
        scored.push({ item, score: 25 });
      }
      continue;
    }

    if (tokens.every((t) => item.searchText.includes(t))) {
      if (titleLower === q) score = 100;
      else if (titleLower.startsWith(q)) score = 60;
      else if (titleLower.includes(q)) score = 30;
      else score = 10;
      if (item.kind === 'pathway') score += 18;
      else if (item.kind === 'organ') score += 5;
      scored.push({ item, score });
    } else if (item.kind === 'pathway' && q.length >= 2) {
      // Fuzzy/shorthand match for pathway aliases (e.g. "trgeminal", "opthalmic", "cn5v2")
      const qNoSpace = q.replace(/\s+/g, '');
      const hitAlias = item.pathway.aliases.some((al) => {
        const aNoSpace = al.replace(/\s+/g, '');
        if (aNoSpace.includes(qNoSpace) || qNoSpace.includes(aNoSpace)) return true;
        return al.length >= 5 && Math.abs(al.length - q.length) <= 2 && levenshtein(al, q) <= 2;
      });
      if (hitAlias) {
        scored.push({ item, score: 45 });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));
  const top = scored.slice(0, 24);

  searchResultsEl.innerHTML = '';
  if (!top.length) {
    const empty = document.createElement('div');
    empty.className = 'search-result-item';
    empty.textContent = 'No matching structures or pins.';
    searchResultsEl.appendChild(empty);
  } else {
    top.forEach(({ item }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-result-item';
      btn.dataset.key = item.key || '';

      const t = document.createElement('span');
      t.className = 'search-result-title';
      t.textContent = item.title;

      const s = document.createElement('span');
      s.className = 'search-result-sub';
      s.textContent = item.subtitle;

      btn.appendChild(t);
      btn.appendChild(s);
      btn.addEventListener('click', () => focusSearchResult(item));
      searchResultsEl.appendChild(btn);
    });
  }
  searchResultsEl.classList.remove('hidden');
}

function renderPathwayCard(pathway, sideFilter) {
  exploreEmpty.classList.add('hidden');
  exploreCard.classList.remove('hidden');
  exploreCard.innerHTML = '';
  if (typeof showFloatingInfoSheet === 'function') {
    showFloatingInfoSheet({ resetExpanded: true });
  }

  const header = document.createElement('div');
  header.className = 'explore-card-header';
  const titleRow = document.createElement('div');
  titleRow.className = 'explore-title-row';
  const enEl = document.createElement('div');
  enEl.className = 'explore-en';
  enEl.textContent = pathway.title;
  const badge = document.createElement('span');
  badge.className = 'explore-fma';
  badge.textContent = 'Pathway';
  titleRow.appendChild(enEl);
  titleRow.appendChild(badge);
  header.appendChild(titleRow);
  exploreCard.appendChild(header);

  // Side Toggle: Both | Left | Right
  const sideWrap = document.createElement('div');
  sideWrap.className = 'pin-mode-toggle';
  sideWrap.setAttribute('role', 'group');
  sideWrap.setAttribute('aria-label', 'Pathway side filter');
  [
    { id: 'both', label: 'Both Sides' },
    { id: 'left', label: 'Left Only' },
    { id: 'right', label: 'Right Only' }
  ].forEach(({ id, label }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pin-mode-btn${sideFilter === id ? ' active' : ''}`;
    btn.textContent = label;
    btn.addEventListener('click', () => focusPathwayResult(pathway, id));
    sideWrap.appendChild(btn);
  });
  exploreCard.appendChild(sideWrap);

  const meta = document.createElement('div');
  meta.className = 'pathway-meta';
  [
    { lbl: 'Exit Foramen', val: pathway.exitForamen },
    { lbl: 'Course', val: pathway.course },
    { lbl: 'Loaded Meshes', val: pathway.presentNote }
  ].forEach(({ lbl, val }) => {
    const row = document.createElement('div');
    row.className = 'pathway-row';
    const l = document.createElement('span');
    l.className = 'pathway-lbl';
    l.textContent = lbl;
    const v = document.createElement('span');
    v.textContent = val;
    row.appendChild(l);
    row.appendChild(v);
    meta.appendChild(row);
  });
  exploreCard.appendChild(meta);

  if (pathway.missingNote) {
    const note = document.createElement('div');
    note.className = 'pathway-note';
    note.textContent = pathway.missingNote;
    exploreCard.appendChild(note);
  }
}

function selectExploreStructure(hitKey, { subSurface = null, pinName = null, skipRefresh = false } = {}) {
  if (typeof updateHoverTooltip === 'function') updateHoverTooltip(0, 0, null);
  selectedExploreKeys.clear();
  if (hitKey) {
    selectedExploreKeys.add(hitKey);
  }
  if (hitKey !== selectedExploreKey) {
    selectedExploreKey = hitKey;
    selectedSubSurface = subSurface;
    activeLandmarkName = pinName;
    editPinsMode = false;
  } else {
    selectedSubSurface = subSurface;
    if (pinName !== null) activeLandmarkName = pinName;
  }
  const safeHoverKey = (hitKey && isKeyPermittedByActiveRegion(hitKey)) ? hitKey : null;
  hoveredKey = safeHoverKey;
  hoveredMesh = safeHoverKey ? (meshMap.get(safeHoverKey) || null) : null;
  renderer.domElement.style.cursor = safeHoverKey ? 'pointer' : '';
  if (!skipRefresh) refreshExploreHighlights();
  rebuildPinsForSelectedBone();
  if (typeof updateMultiSelectUI === 'function') updateMultiSelectUI();
  renderExploreCard(selectedExploreKey);
  if (hitKey && typeof showFloatingInfoSheet === 'function') {
    showFloatingInfoSheet({ resetExpanded: true });
  }
}

function focusPathwayResult(pathway, sideFilter = 'both') {
  if (!pathway) return;
  if (searchResultsEl) searchResultsEl.classList.add('hidden');
  if (searchInputEl) searchInputEl.value = pathway.title;
  if (searchResetBtn) searchResetBtn.classList.remove('hidden');

  if (appMode !== 'explore') {
    setAppMode('explore');
  }

  isolatedKey = null;
  isolatedKeys.clear();
  editPinsMode = false;
  selectedExploreKey = null;
  selectedExploreKeys.clear();
  if (typeof updateMultiSelectUI === 'function') updateMultiSelectUI();
  activeLandmarkName = null;
  clearActivePins();

  ['nerve', 'bone'].forEach((sys) => {
    if (!layerVisibility[sys]) {
      layerVisibility[sys] = true;
      systemGroups[sys].visible = true;
    }
  });
  localStorage.setItem(LAYERS_STORAGE_KEY, JSON.stringify(layerVisibility));

  const nerveKeys = new Set(resolvePathwaySideKeys(pathway.nerveBases, sideFilter));
  const originKeys = new Set(resolvePathwaySideKeys(pathway.originBases, sideFilter));
  const contextBoneKeys = new Set(resolvePathwaySideKeys(pathway.contextBoneBases, 'both'));

  const tempUnhidden = new Set();
  [...nerveKeys, ...originKeys, ...contextBoneKeys].forEach((k) => {
    const m = meshMap.get(k);
    if (m && !m.visible) {
      m.visible = true;
      tempUnhidden.add(k);
    }
  });

  searchFocusState = {
    kind: 'pathway',
    pathway,
    sideFilter,
    nerveKeys,
    originKeys,
    contextBoneKeys,
    tempUnhidden
  };

  // Frame full trajectory from a clean lateral-oblique angle
  const trajBox = new THREE.Box3();
  nerveKeys.forEach((k) => {
    const m = meshMap.get(k);
    if (m) trajBox.union(getBoneWorldBox(m));
  });
  originKeys.forEach((k) => {
    const m = meshMap.get(k);
    if (m) trajBox.union(getBoneWorldBox(m));
  });
  if (!trajBox.isEmpty()) {
    const center = trajBox.getCenter(new THREE.Vector3());
    const size = trajBox.getSize(new THREE.Vector3());
    const dist = Math.max(2.0, Math.min(4.6, size.length() * 1.45));
    const sideSign = sideFilter === 'right' ? -1 : 1;
    const obliqueDir = new THREE.Vector3(0.85 * sideSign, 0.22, 0.72).normalize();
    targetLerpGoal = center.clone();
    cameraLerpGoal = center.clone().addScaledVector(obliqueDir, dist);
  }

  // Also call the exact same shared manual-tap selection handler for pathway searches
  const primaryPathwayKey = [...nerveKeys].find((k) => meshMap.has(k) && partsData[k])
    || [...originKeys].find((k) => meshMap.has(k) && partsData[k])
    || null;
  if (primaryPathwayKey) {
    const primaryMesh = meshMap.get(primaryPathwayKey);
    selectExploreStructure(primaryPathwayKey);
  } else {
    renderLayersPanel();
    refreshExploreHighlights();
    renderPathwayCard(pathway, sideFilter);
  }
}

function clearTempCourseOverlay() {
  if (!(typeof activeSurgicalRegionId === 'string' && activeSurgicalRegionId && surgicalViewMode === 'fade')) {
    clearTempGhostBody();
  }
  if (!tempCourseOverlayGroup) return;
  if (tempCourseOverlayGroup.parent) tempCourseOverlayGroup.parent.remove(tempCourseOverlayGroup);
  tempCourseOverlayGroup.traverse((c) => {
    if (c.isMesh) {
      c.material?.dispose?.();
    }
  });
  tempCourseOverlayGroup = null;
}

async function showTempOutsideCourseOverlay(item) {
  if (!item || !cachedWholeBodyGltf?.scene || typeof skullModels === 'undefined' || !skullModels) return false;
  clearTempCourseOverlay();
  if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
  if (typeof clearCourseTrace === 'function' && activeCourseTraceKey) clearCourseTrace({ skipRefresh: true });

  const rawKey = item.key;
  const parsedSide = parseRawGlbSideAndName(rawKey);
  const isLeft = parsedSide.isLeft;
  const isRight = parsedSide.isRight;
  const side = isLeft ? 'left' : isRight ? 'right' : 'both';
  const stripped = parsedSide.stripped;
  const canonicalKey = resolveCanonicalPartsKey(rawKey);
  const cnFam = item.cnRoman
    ? CRANIAL_NERVE_MAP.find((f) => f.numeral.toLowerCase() === item.cnRoman)
    : null;

  const group = new THREE.Group();
  group.name = '__temp_course_overlay__';
  const matchedMeshes = [];
  const chainKeys = [];

  cachedWholeBodyGltf.scene.updateMatrixWorld(true);
  cachedWholeBodyGltf.scene.traverse((obj) => {
    if (!obj || !obj.isMesh || !obj.name) return;
    if (isBlenderHelperMesh(obj)) return;
    const nm = obj.name;
    const nmParsed = parseRawGlbSideAndName(nm);
    const nmSide = nmParsed.isLeft ? 'left' : nmParsed.isRight ? 'right' : 'both';
    if (side !== 'both' && nmSide !== 'both' && nmSide !== side) return;
    const nmStripped = nmParsed.stripped;
    const isExact = nm === rawKey || nmStripped.toLowerCase() === stripped.toLowerCase();
    const isSameCn = Boolean(cnFam && cnFam.rx.test(nmStripped) && !/\b(bone|muscle|artery|vein|canal|foramen|fissure|process)\b/i.test(nmStripped));
    if (!isExact && !isSameCn) return;

    const mat = new THREE.MeshStandardMaterial({
      color: cnFam ? 0xfacc15 : 0xf97316,
      emissive: cnFam ? 0xd97706 : 0xc2410c,
      emissiveIntensity: 0.58,
      roughness: 0.35,
      metalness: 0.05,
      transparent: false,
      opacity: 1,
      depthWrite: true,
      clippingPlanes: []
    });
    const clone = new THREE.Mesh(obj.geometry, mat);
    clone.applyMatrix4(obj.matrixWorld);
    clone.renderOrder = 20;
    group.add(clone);
    chainKeys.push(nm);
    matchedMeshes.push(nmStripped);
  });

  if (group.children.length === 0) return false;
  skullModels.add(group);
  tempCourseOverlayGroup = group;

  // Attach single-draw-call __ghost_shell_merged__ instead of ghosting thousands of HD meshes
  console.time('[Perf:Search] ensureTempGhostBody');
  const ghostGroup = await ensureTempGhostBody();
  console.timeEnd('[Perf:Search] ensureTempGhostBody');
  const hasLightGhostShell = Boolean(
    ghostGroup &&
    ghostGroup.children.some((c) => c.userData?.isGhostShellMesh)
  );
  // Hide full clipped meshMap BEFORE enabling GhostShell visibility so both passes never draw together
  meshMap.forEach((mesh, key) => {
    if (hasLightGhostShell) {
      mesh.visible = false;
    } else {
      mesh.visible = !hiddenKeys.has(key);
      setMeshState(mesh, 'ghost');
    }
  });
  if (ghostGroup && hasLightGhostShell) {
    for (let p = ghostGroup; p; p = p.parent) p.visible = true;
    requestRender();
  }

  // Frame camera smoothly to fit the entire temporary course pathway's Box3
  group.updateMatrixWorld(true);
  const ovBox = new THREE.Box3().setFromObject(group);
  if (!ovBox.isEmpty() && typeof controls !== 'undefined' && typeof camera !== 'undefined') {
    const c = ovBox.getCenter(new THREE.Vector3());
    const sz = ovBox.getSize(new THREE.Vector3());
    const dist = Math.max(1.4, Math.min(4.8, sz.length() * 1.45));
    const viewDir = camera.position.clone().sub(controls.target);
    if (viewDir.lengthSq() < 0.0001) viewDir.set(0.3, 0.2, 1);
    viewDir.normalize();
    targetLerpGoal = c.clone();
    cameraLerpGoal = c.clone().addScaledVector(viewDir, dist);
  }

  // Resolve canonical partsData key (try item.key, stripped name, and every matched GLB chain key)
  let cardKey = (canonicalKey && partsData[canonicalKey]) ? canonicalKey : null;
  if (!cardKey) {
    cardKey = resolveCanonicalPartsKey(stripped)
      || chainKeys.map((ck) => resolveCanonicalPartsKey(ck)).find((k) => k && partsData[k])
      || null;
  }
  // Outside active region: partsData only holds loaded region entries, so build the full OG entry
  // from legacyReferenceIndex (full parts.json) via buildZAnatomyEntry()
  if (!cardKey && typeof buildZAnatomyEntry === 'function') {
    const cleanRaw = parsedSide.dotRestored || `${stripped}${isLeft ? '.l' : isRight ? '.r' : ''}`;
    const lowerStr = stripped.toLowerCase();
    const guessedSys = /\bartery|\barteria|\baorta|\btrunk\b/.test(lowerStr)
      ? 'artery'
      : /\bvein|\bvena|\bsinus\b/.test(lowerStr)
        ? 'vein'
        : /\bnerve|\bnervus|\bganglion|\bplexus|\btract\b|\bchiasm|\bramus\b/.test(lowerStr)
          ? 'nerve'
          : /\bmuscle|\bmusculus|\bbelly\b|\bhead of\b|\btendon\b/.test(lowerStr)
            ? 'muscle'
            : /\bbone|\bvertebra|\brib\b|\bclavicle|\bscapula|\bhumerus|\bradius|\bulna|\bfemur|\btibia|\bfibula|\bpatella/.test(lowerStr)
              ? 'bone'
              : /\blymph|\bnode\b/.test(lowerStr)
                ? 'lymphatic'
                : 'organ';
    try {
      const builtEntry = buildZAnatomyEntry(
        cleanRaw,
        { system: guessedSys, subtype: guessedSys === 'artery' || guessedSys === 'vein' ? guessedSys : null },
        [],
        new Set(),
        null
      );
      if (builtEntry) {
        const entryKey = cleanRaw;
        partsData[entryKey] = builtEntry;
        cardKey = entryKey;
      }
    } catch (err) {
      console.warn('[SearchSelect] buildZAnatomyEntry failed:', err);
    }
  }
  if (cardKey && partsData[cardKey]) {
    if (searchInputEl) {
      const cleanDisplay = formatCapitalized(getDisplayName(cardKey));
      if (cleanDisplay) searchInputEl.value = cleanDisplay;
    }
    selectExploreStructure(cardKey, { skipRefresh: true });
  } else {
    const cleanBase = formatCapitalized(stripped);
    const cleanTitle = /^left |^right /i.test(cleanBase)
      ? cleanBase
      : `${isLeft ? 'Left ' : isRight ? 'Right ' : ''}${cleanBase}`;
    if (searchInputEl && cleanTitle) searchInputEl.value = cleanTitle;
  }
  if (typeof updateFloatingShowAllPill === 'function') updateFloatingShowAllPill();
  return true;
}

function guessRegionKeyForSearchItem(item) {
  const s = `${item?.key || ''} ${item?.title || ''} ${item?.subtitle || ''}`.toLowerCase();
  if (/\b(lower limb|femur|tibia|fibula|patella|foot|pedis|metatars|plantar|saphen|popliteal|femoral|iliac|sciatic|glute|quadricep|hamstring|calf|soleus|gastroc|ankle|tarsal|peroneal|fibular|sural|obturator|pectineus|sartorius|gracilis|adductor|quadratus femoris|piriformis|tensor fasciae)\b/.test(s)) {
    return 'lower_limb';
  }
  if (/\b(upper limb|humerus|radius|ulna|hand|manus|metacarp|palmar|cephalic|basilic|cubital|brachial|radial|ulnar|axillar|clavicle|scapula|deltoid|biceps|triceps|wrist|carpal|median nerve|forearm|pronator|supinator|flexor carpi|extensor carpi|rotator cuff|supraspinatus|infraspinatus|teres|subscapularis)\b/.test(s)) {
    return 'upper_limb';
  }
  if (/\b(torso|aorta|vena cava|heart|lung|pleura|diaphragm|rib|sternum|thorac|abdomin|liver|stomach|spleen|pancreas|kidney|renal|colon|intestin|celiac|mesenteric|portal|azygos|esophag|gastric|hepatic|rectus abdominis|oblique|lumbar|sacr|pelvi|bladder|prostate|uterus|ovary|trachea|bronch|pericard)\b/.test(s)) {
    return 'torso';
  }
  if (/\b(head|neck|skull|brain|cerebr|cranial|facial|trigeminal|vagus|carotid|jugular|mandib|maxill|orbit|optic|nasal|oral|tongue|pharyn|laryn|thyroid|parotid|submandibular|sublingual|submental|temporal|zygomat|sphenoid|ethmoid|frontal|parietal|occipital|masseter|sternocleidomastoid|trapezius|scalene|hyoid|tooth|teeth|incisor|molar|premolar|canine)\b/.test(s)) {
    return 'head_neck';
  }
  return 'full_body';
}

async function focusSearchResult(item) {
  if (!item) return;
  console.time('[Perf:Search] focusSearchResult');
  if (item.kind === 'pathway') {
    focusPathwayResult(item.pathway, 'both');
    console.timeEnd('[Perf:Search] focusSearchResult');
    return;
  }
  console.time('[Perf:Search] resolveKey');
  let resolvedItemKey = resolveCanonicalPartsKey(item.key) || item.key;
  console.timeEnd('[Perf:Search] resolveKey');
  if (resolvedItemKey !== item.key && meshMap.has(resolvedItemKey)) {
    item = { ...item, key: resolvedItemKey, outsideRegion: false };
  }
  // If outside the active region, await loading the target region GLB so the real THREE.Mesh
  // is registered in meshMap & partsData, then run the exact same manual tap handler
  if (!meshMap.has(item.key) && item.outsideRegion) {
    if (searchResultsEl) searchResultsEl.classList.add('hidden');
    if (searchResetBtn) searchResetBtn.classList.remove('hidden');
    if (appMode !== 'explore') setAppMode('explore');
    const targetRegion = guessRegionKeyForSearchItem(item);
    const needLoad = targetRegion === 'full_body'
      ? !INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r))
      : !activeRegions.has(targetRegion);
    if (needLoad && typeof toggleRegion === 'function') {
      console.time('[Perf:Search] awaitRegionLoad');
      await toggleRegion(targetRegion);
      console.timeEnd('[Perf:Search] awaitRegionLoad');
    }
    resolvedItemKey = resolveCanonicalPartsKey(item.key) || resolveCanonicalPartsKey(item.title) || item.key;
    if (meshMap.has(resolvedItemKey)) {
      item = { ...item, key: resolvedItemKey, outsideRegion: false };
    } else {
      // Fallback: keep ghost_body.glb overlay if mesh still cannot be found
      await showTempOutsideCourseOverlay(item);
      console.timeEnd('[Perf:Search] focusSearchResult');
      return;
    }
  }
  clearTempCourseOverlay();
  if (!meshMap.has(item.key)) {
    console.timeEnd('[Perf:Search] focusSearchResult');
    return;
  }
  if (searchResultsEl) searchResultsEl.classList.add('hidden');
  if (searchInputEl) searchInputEl.value = item.title;
  if (searchResetBtn) searchResetBtn.classList.remove('hidden');

  if (appMode !== 'explore') {
    setAppMode('explore');
  }

  isolatedKey = null;
  isolatedKeys.clear();
  editPinsMode = false;

  const targetMesh = meshMap.get(item.key);
  const targetSys = getSystemIdForEntry(partsData[item.key]);
  if (!layerVisibility[targetSys]) {
    layerVisibility[targetSys] = true;
    systemGroups[targetSys].visible = true;
    localStorage.setItem(LAYERS_STORAGE_KEY, JSON.stringify(layerVisibility));
    renderLayersPanel();
  }

  const tempUnhidden = new Set();
  if (hiddenKeys.has(item.key) || !targetMesh.visible) {
    targetMesh.visible = true;
    tempUnhidden.add(item.key);
  }

  // Compute focus world point & proximity box for neighboring structures
  const targetBox = getBoneWorldBox(targetMesh);
  let focusCenter = targetBox.getCenter(new THREE.Vector3());
  let focusDist = Math.max(1.05, Math.min(3.6, targetBox.getSize(new THREE.Vector3()).length() * 1.35));

  const neighborBox = targetBox.clone().expandByScalar(0.16);
  if (item.kind === 'pin') {
    const pins = getEffectiveBonePins(item.key);
    const pinRec = pins[item.pinName];
    if (pinRec?.pos) {
      targetMesh.updateWorldMatrix(true, false);
      const pinWorld = targetMesh.localToWorld(new THREE.Vector3(...pinRec.pos));
      focusCenter = pinWorld;
      focusDist = 1.05;
      neighborBox.setFromCenterAndSize(pinWorld, new THREE.Vector3(0.45, 0.45, 0.45));
    }
  }

  // Auto-create a clear visual "window" through overlying muscles/bones to the searched item
  // (only explicit foramen-passage links stay solid when focusing a foramen pin)
  const neighborKeys = new Set();
  const linkKey = item.kind === 'pin' ? `${item.key}::${item.pinName}` : null;
  const explicitLinks = linkKey && FORAMEN_PASSAGE_LINKS[linkKey] ? FORAMEN_PASSAGE_LINKS[linkKey] : [];
  explicitLinks.forEach((pk) => {
    const pm = meshMap.get(pk);
    if (pm) {
      neighborKeys.add(pk);
      const pSys = getSystemIdForEntry(partsData[pk]);
      if (!layerVisibility[pSys]) {
        layerVisibility[pSys] = true;
        systemGroups[pSys].visible = true;
      }
      if (!pm.visible) {
        pm.visible = true;
        tempUnhidden.add(pk);
      }
    }
  });

  if (typeof clearCourseTrace === 'function' && activeCourseTraceKey) {
    clearCourseTrace({ skipRefresh: true });
  }
  searchFocusState = {
    targetKey: item.key,
    isPinFocus: item.kind === 'pin',
    neighborKeys,
    tempUnhidden
  };

  selectedExploreKey = item.key;
  selectedExploreKeys.clear();
  selectedExploreKeys.add(item.key);
  selectedSubSurface = null;
  activeLandmarkName = item.kind === 'pin' ? item.pinName : null;
  if (item.kind === 'pin' && pinDisplayMode === 'hide') {
    pinDisplayMode = 'labels';
    localStorage.setItem(PIN_MODE_STORAGE_KEY, pinDisplayMode);
  }

  const viewDir = camera.position.clone().sub(controls.target);
  if (viewDir.lengthSq() < 0.0001) viewDir.set(0, 0.15, 1);
  viewDir.normalize();
  targetLerpGoal = focusCenter.clone();
  cameraLerpGoal = focusCenter.clone().addScaledVector(viewDir, focusDist);

  renderLayersPanel();

  // Auto-trace full course when selecting any Roman numeral cranial nerve trunk/branch from Search
  if (item.kind === 'organ' && item.cnRoman && (item.cnTier === 1 || item.cnTier === 2) && typeof traceFullCourse === 'function') {
    selectExploreStructure(item.key, { pinName: item.kind === 'pin' ? item.pinName : null, skipRefresh: true });
    traceFullCourse(item.key);
    console.timeEnd('[Perf:Search] focusSearchResult');
    return;
  }

  selectExploreStructure(item.key, { pinName: item.kind === 'pin' ? item.pinName : null });
  if (item.kind === 'pin') {
    selectLandmark(item.pinName, { scrollSidebar: true });
  }
  console.timeEnd('[Perf:Search] focusSearchResult');
}

function clearSearchFocus() {
  if (searchInputEl) searchInputEl.value = '';
  if (searchResultsEl) searchResultsEl.classList.add('hidden');
  if (searchResetBtn) searchResetBtn.classList.add('hidden');

  if (searchFocusState?.tempUnhidden) {
    searchFocusState.tempUnhidden.forEach((k) => {
      if (hiddenKeys.has(k) && meshMap.has(k)) {
        applyMeshVisualState(meshMap.get(k));
      }
    });
  }
  searchFocusState = null;
  resetCameraToOverview();
  if (appMode === 'explore') {
    refreshExploreHighlights();
    rebuildPinsForSelectedBone();
  } else {
    meshMap.forEach((m) => applyMeshVisualState(m));
    requestRender();
  }
}

if (searchInputEl) {
  const debouncedRenderSearch = debounce((val) => renderSearchResults(val), 120);
  searchInputEl.addEventListener('input', () => {
    debouncedRenderSearch(searchInputEl.value);
    if (searchResetBtn) {
      const showReset = Boolean(searchInputEl.value.trim()) || Boolean(searchFocusState);
      searchResetBtn.classList.toggle('hidden', !showReset);
    }
  });
  searchInputEl.addEventListener('focus', () => {
    if (searchInputEl.value.trim()) renderSearchResults(searchInputEl.value);
  });
  searchInputEl.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const firstBtn = searchResultsEl?.querySelector('button.search-result-item');
    if (firstBtn) {
      firstBtn.click();
    } else if (searchInputEl.value.trim()) {
      renderSearchResults(searchInputEl.value);
      const nextBtn = searchResultsEl?.querySelector('button.search-result-item');
      if (nextBtn) nextBtn.click();
    }
  });
}

if (searchResetBtn) {
  searchResetBtn.addEventListener('click', clearSearchFocus);
}

document.addEventListener('click', (e) => {
  if (searchResultsEl && !searchResultsEl.classList.contains('hidden')) {
    if (!e.target.closest('.search-box')) {
      searchResultsEl.classList.add('hidden');
    }
  }
});

// Triangle-budgeted local HD ghost window for deep structures (single shared translucent material)
function getBudgetedGhostMaterial() {
  if (!_budgetedGhostMat) {
    _budgetedGhostMat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.04,
      depthWrite: false,
      side: THREE.FrontSide
    });
  }
  return _budgetedGhostMat;
}

let _windowPulseRafId = 0;
let _windowPulseTarget = null; // { key, mesh }

function syncHighlightButtonUI() {
  const btns = document.querySelectorAll('.highlight-btn');
  const activeKey = _windowPulseTarget ? _windowPulseTarget.key : null;
  btns.forEach((btn) => {
    const btnKey = btn.dataset.key || selectedExploreKey || '';
    const isActive = Boolean(activeKey && btnKey && activeKey === btnKey);
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });
}

function stopHighlightPulse() {
  if (_windowPulseRafId) {
    cancelAnimationFrame(_windowPulseRafId);
    _windowPulseRafId = 0;
  }
  if (_windowPulseTarget) {
    const { key: pKey, mesh } = _windowPulseTarget;
    _windowPulseTarget = null;
    if (pKey) pulseHighlightKeys.delete(pKey);
    if (mesh) applyMeshVisualState(mesh);
    syncHighlightButtonUI();
    if (typeof requestRender === 'function') requestRender();
  } else if (pulseHighlightKeys.size > 0) {
    const keys = Array.from(pulseHighlightKeys);
    pulseHighlightKeys.clear();
    keys.forEach((k) => {
      const m = meshMap.get(k);
      if (m) applyMeshVisualState(m);
    });
    syncHighlightButtonUI();
    if (typeof requestRender === 'function') requestRender();
  }
}

function stopOpenWindowPulse() {
  stopHighlightPulse();
}

function pulseHighlightMesh(meshKey, durationMs = 4000) {
  stopHighlightPulse();
  const mesh = meshKey ? meshMap.get(meshKey) : null;
  if (!mesh || !mesh.material) return;
  if (_budgetedGhostMat && mesh.material === _budgetedGhostMat) return;
  if (!mesh.material.emissive) return;
  pulseHighlightKeys.add(meshKey);
  _windowPulseTarget = { key: meshKey, mesh };
  applyMeshVisualState(mesh);
  syncHighlightButtonUI();
  const startMs = performance.now();
  const dur = Math.max(250, Number(durationMs) || 4000);
  const tick = (now) => {
    const elapsed = now - startMs;
    const isQuiz = typeof appMode !== 'undefined' && appMode === 'quiz' && (quizSessionActive || (typeof activeExtraQuizMode !== 'undefined' && Boolean(activeExtraQuizMode)));
    const activeKey = isQuiz
      ? (typeof targetKey !== 'undefined' && targetKey ? targetKey : (typeof currentExtraQuestion !== 'undefined' ? currentExtraQuestion?.key : null))
      : (typeof selectedExploreKey !== 'undefined' ? selectedExploreKey : null);
    const targetChanged = activeKey !== meshKey;
    if (!_windowPulseTarget || _windowPulseTarget.mesh !== mesh || targetChanged || elapsed >= dur) {
      stopHighlightPulse();
      return;
    }
    const t = elapsed / dur;
    // Smooth bright cyan pulse that eases out gently over durationMs
    const wave = 0.5 + 0.5 * Math.sin(elapsed * 0.0085);
    const fade = 1 - t * t;
    if (mesh.material && mesh.material.emissive) {
      mesh.material.emissive.setHex(0x38bdf8);
      mesh.material.emissiveIntensity = (0.28 + wave * 0.72) * fade;
    }
    if (typeof requestRender === 'function') requestRender();
    _windowPulseRafId = requestAnimationFrame(tick);
  };
  _windowPulseRafId = requestAnimationFrame(tick);
}

function triggerOpenWindowPulse(key) {
  pulseHighlightMesh(key, 3000);
}

function clearBudgetedContextWindow({ skipRender = false } = {}) {
  stopOpenWindowPulse();
  if (_budgetedContextMeshes.size === 0 && _budgetedContextActiveKeys.size === 0 && _budgetedContextTargetKeys.size === 0 && _budgetedContextFadedKeys.size === 0) {
    _budgetedContextKeySig = '';
    if (typeof syncOpenWindowButtonUI === 'function') syncOpenWindowButtonUI();
    return;
  }
  const affectedMeshes = [];
  _budgetedContextMeshes.forEach((rec, mesh) => {
    if (!mesh) return;
    mesh.renderOrder = rec.renderOrder;
    affectedMeshes.push(mesh);
  });
  _budgetedContextMeshes.clear();
  _budgetedContextActiveKeys.clear();
  _budgetedContextTargetKeys.clear();
  _budgetedContextFadedKeys.clear();
  _budgetedContextKeySig = '';
  affectedMeshes.forEach((mesh) => applyMeshVisualState(mesh));
  if (typeof syncOpenWindowButtonUI === 'function') syncOpenWindowButtonUI();
  if (typeof updateDissectionUI === 'function') updateDissectionUI();
  if (!skipRender && typeof requestRender === 'function') requestRender();
}

function closeContextWindow({ skipRender = false } = {}) {
  _budgetedContextLock = false;
  clearBudgetedContextWindow({ skipRender });
}

function syncOpenWindowButtonUI() {
  const btns = document.querySelectorAll('.open-window-btn');
  const isActive = isWindowActive();
  const label = uiLang === 'ru'
    ? (isActive ? 'Закрыть окно' : 'Открыть окно')
    : uiLang === 'ar'
      ? (isActive ? 'إغلاق النافذة' : 'فتح نافذة')
      : uiLang === 'es'
        ? (isActive ? 'Cerrar ventana' : 'Abrir ventana')
        : (isActive ? 'Close Window' : 'Open Window');
  btns.forEach((btn) => {
    btn.classList.toggle('active', isActive);
    btn.textContent = label;
    btn.setAttribute('aria-pressed', String(isActive));
  });
}

function stopCameraGlide() {
  if (typeof _camTransition !== 'undefined') _camTransition = null;
}

function glideCameraTo(destPos, destTarget, durationMs = 460) {
  if (!destPos || !destTarget || typeof startSmoothCameraFocus !== 'function') return;
  startSmoothCameraFocus(destTarget, destPos, durationMs);
}

function glideCameraToMesh(mesh, distScale = 1.45) {
  if (!mesh) return;
  const box = new THREE.Box3().setFromObject(mesh);
  if (box.isEmpty()) return;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.08);
  const fov = (camera.fov * Math.PI) / 180;
  const dist = Math.max(0.24, (maxDim / (2 * Math.tan(fov / 2))) * distScale);
  const dir = camera.position.clone().sub(controls.target);
  if (dir.lengthSq() < 1e-6) dir.set(0, 0.08, 1);
  dir.normalize();
  glideCameraTo(center.clone().addScaledVector(dir, dist), center, 480);
}

function glideToAnteriorRegionPreset() {
  try {
    const box = new THREE.Box3();
    meshMap.forEach((m) => { if (m.visible) box.expandByObject(m); });
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.25);
    const fov = (camera.fov * Math.PI) / 180;
    const dist = Math.max(0.55, (maxDim / (2 * Math.tan(fov / 2))) * 1.25);
    glideCameraTo(new THREE.Vector3(center.x, center.y + maxDim * 0.05, center.z + dist), center, 520);
  } catch {
    // ignore camera reset edge cases
  }
}

function getClosestMeshSurfacePoint(mesh, targetPoint) {
  const pos = mesh?.geometry?.attributes?.position;
  if (!pos || pos.count === 0) return targetPoint.clone();
  mesh.updateMatrixWorld(true);
  const stride = Math.max(1, Math.floor(pos.count / 450));
  const v = new THREE.Vector3();
  let best = targetPoint.clone();
  let bestD2 = Infinity;
  for (let i = 0; i < pos.count; i += stride) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    const d2 = v.distanceToSquared(targetPoint);
    if (d2 < bestD2) {
      bestD2 = d2;
      best.copy(v);
    }
  }
  return best;
}

function ensureQuizWindowOpen(winKey) {
  if (!winKey || !meshMap.has(winKey)) return false;
  if (typeof clearCourseTrace === 'function' && activeCourseTraceKey) {
    clearCourseTrace({ skipRefresh: true });
  }
  if (isolatedKeys.size > 0) isolatedKeys.clear();
  _budgetedContextKeySig = '';
  _budgetedContextLock = true;
  applyBudgetedContextWindow([winKey]);
  syncOpenWindowButtonUI();
  _scheduleDissectionUI();
  if (typeof requestRender === 'function') requestRender();
  return true;
}

function openQuizContextWindowForKey(winKey) {
  return ensureQuizWindowOpen(winKey);
}

function toggleOpenWindowForKey(winKey) {
  if (!winKey || !meshMap.has(winKey)) return;
  if (isWindowActive()) {
    closeContextWindow();
    syncOpenWindowButtonUI();
    return;
  }
  if (typeof clearCourseTrace === 'function' && activeCourseTraceKey) {
    clearCourseTrace({ skipRefresh: true });
  }
  fadeOthersKey = null;
  isolatedKey = null;
  if (isolatedKeys.size > 0) isolatedKeys.clear();
  _budgetedContextKeySig = '';
  _budgetedContextLock = true;
  applyBudgetedContextWindow([winKey]);
  pulseHighlightMesh(winKey, 3000);
  glideCameraToMesh(meshMap.get(winKey), 1.55);
  syncOpenWindowButtonUI();
  _scheduleDissectionUI();
}

function toggleOpenWindowSelected() {
  toggleOpenWindowForKey(selectedExploreKey);
}

function applyBudgetedContextWindow(targetKeys) {
  if (typeof abdomenGridActive === 'boolean' && abdomenGridActive) {
    clearBudgetedContextWindow();
    return new Set();
  }
  const keyArr = Array.from(targetKeys || []).filter((k) => meshMap.has(k));
  if (!keyArr.length || typeof camera === 'undefined' || !camera) {
    clearBudgetedContextWindow();
    return new Set();
  }
  clearBudgetedContextWindow();
  _budgetedContextKeySig = keyArr.slice().sort().join('|');

  const targetSet = new Set(keyArr);
  const targetMeshes = [];
  const targetBox = new THREE.Box3();
  const tmpBox = new THREE.Box3();
  keyArr.forEach((k) => {
    const m = meshMap.get(k);
    if (m) {
      targetMeshes.push(m);
      tmpBox.setFromObject(m);
      if (!tmpBox.isEmpty()) targetBox.union(tmpBox);
    }
  });
  if (targetBox.isEmpty() || !targetMeshes.length) return new Set();

  // Compute screen-aligned right/up vectors so our 9-ray grid samples the target silhouette accurately
  camera.updateMatrixWorld(true);
  const camPos = camera.position.clone();
  const targetCenter = targetBox.getCenter(new THREE.Vector3());
  const targetSize = targetBox.getSize(new THREE.Vector3());
  const halfSpan = Math.max(targetSize.x, targetSize.y, targetSize.z) * 0.35;
  const forward = targetCenter.clone().sub(camPos).normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(forward, worldUp);
  if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
  right.normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();

  const offsets = [
    [0, 0],
    [0, halfSpan], [0, -halfSpan], [halfSpan, 0], [-halfSpan, 0],
    [halfSpan * 0.7, halfSpan * 0.7], [-halfSpan * 0.7, halfSpan * 0.7],
    [halfSpan * 0.7, -halfSpan * 0.7], [-halfSpan * 0.7, -halfSpan * 0.7]
  ];

  // Collect visible candidate meshes (excluding targets themselves)
  const candidateMeshes = [];
  meshMap.forEach((mesh, key) => {
    if (targetSet.has(key) || !mesh || hiddenKeys.has(key) || !mesh.visible) return;
    candidateMeshes.push(mesh);
  });

  const rc = new THREE.Raycaster();
  const blockerHits = new Map(); // mesh -> closest hit distance
  const keyByMesh = new Map();
  meshMap.forEach((mesh, key) => keyByMesh.set(mesh, key));

  for (let i = 0; i < offsets.length; i++) {
    const [ox, oy] = offsets[i];
    const aimPt = targetCenter.clone()
      .addScaledVector(right, ox)
      .addScaledVector(up, oy);
    const dir = aimPt.sub(camPos).normalize();
    rc.set(camPos, dir);

    // Find distance to target mesh along this ray (fall back to camera->center distance if edge ray misses)
    const tHits = rc.intersectObjects(targetMeshes, true);
    const targetHitDist = tHits.length > 0 ? tHits[0].distance : camPos.distanceTo(targetCenter);

    // Keep ONLY hits strictly closer to the camera than the target part itself
    const hits = rc.intersectObjects(candidateMeshes, true);
    for (let j = 0; j < hits.length; j++) {
      const h = hits[j];
      if (h.distance >= targetHitDist - 0.002) break;
      const obj = h.object;
      if (!obj || !obj.isMesh) continue;
      const prev = blockerHits.get(obj);
      if (prev === undefined || h.distance < prev) {
        blockerHits.set(obj, h.distance);
      }
    }
  }

  // Sort strictly closest-to-camera first; cap at 40 unique direct ray blockers
  const sortedBlockers = Array.from(blockerHits.entries())
    .sort((a, b) => a[1] - b[1])
    .slice(0, 40);
  const hiddenNames = [];

  for (let i = 0; i < sortedBlockers.length; i++) {
    const mesh = sortedBlockers[i][0];
    if (!_budgetedContextMeshes.has(mesh)) {
      _budgetedContextMeshes.set(mesh, { wasHiddenByWindow: true, renderOrder: mesh.renderOrder });
    }
    const k = keyByMesh.get(mesh) || mesh.name || '';
    if (k) {
      _budgetedContextActiveKeys.add(k);
      hiddenNames.push(k);
    }
    applyMeshVisualState(mesh);
  }

  // Keep target/kept organs opaque and raise renderOrder inside the cutout window
  for (let i = 0; i < targetMeshes.length; i++) {
    const tm = targetMeshes[i];
    if (tm && tm.isMesh) {
      if (!_budgetedContextMeshes.has(tm)) {
        _budgetedContextMeshes.set(tm, { wasHiddenByWindow: false, renderOrder: tm.renderOrder });
      }
      const tk = keyByMesh.get(tm) || tm.name || '';
      if (tk) _budgetedContextTargetKeys.add(tk);
      tm.renderOrder = 10;
      applyMeshVisualState(tm);
    }
  }
  if (typeof requestRender === 'function') requestRender();
  return _budgetedContextActiveKeys;
}

function hasLightGhostShellActive() {
  return Boolean(
    typeof tempGhostBodyGroup !== 'undefined' &&
    tempGhostBodyGroup &&
    tempGhostBodyGroup.visible &&
    tempGhostBodyGroup.children.some((c) => c.userData?.isGhostShellMesh)
  );
}

let _pendingGhostRefresh = false;
let _activeQuizGhostMode = null; // 'ghostboy' | 'hd' | null

function _applyHdQuizGhostFallback(targetSet, hideNonTarget = false) {
  _activeQuizGhostMode = 'hd';
  quizGhostKeys.clear();
  quizTempHiddenKeys.clear();
  meshMap.forEach((_, k) => {
    if (!targetSet.has(k)) {
      if (hideNonTarget) quizTempHiddenKeys.add(k);
      else quizGhostKeys.add(k);
    }
  });
  meshMap.forEach((m) => applyMeshVisualState(m));
  if (typeof requestRender === 'function') requestRender();
}

/**
 * Centralized quiz ghosting helper:
 * Defaults to lightweight `ghostboy` shell (ghost_shell_merged.glb / ghost_body.glb)
 * and only falls back to HD per-mesh ghosting if `ghostboy` throws or is unavailable.
 */
function applyQuizGhost(targetKeys, { hideNonTarget = false } = {}) {
  const arr = Array.isArray(targetKeys) ? targetKeys : (targetKeys ? [targetKeys] : []);
  const targetSet = new Set();
  arr.forEach((k) => {
    if (!k) return;
    targetSet.add(k);
    const p = partsData[k]?.pair;
    if (p) targetSet.add(p);
  });

  if (!targetSet.size) {
    clearQuizGhost();
    return;
  }

  // If caller explicitly requests pure hard isolation (e.g. Bone Landmarks "Isolated"), hide non-targets directly
  if (hideNonTarget) {
    _activeQuizGhostMode = 'isolated';
    quizGhostKeys.clear();
    quizTempHiddenKeys.clear();
    meshMap.forEach((_, k) => {
      if (!targetSet.has(k)) quizTempHiddenKeys.add(k);
    });
    meshMap.forEach((m) => applyMeshVisualState(m));
    if (typeof requestRender === 'function') requestRender();
    return;
  }

  // Attempt ghostboy FIRST
  if (typeof ensureTempGhostBody === 'function' && !(typeof abdomenGridActive === 'boolean' && abdomenGridActive)) {
    try {
      const ghostPromise = ensureTempGhostBody();
      if (ghostPromise && typeof ghostPromise.then === 'function') {
        ghostPromise
          .then((gg) => {
            if (!quizSessionActive && !activeExtraQuizMode) return;
            if (!gg) {
              console.warn('[QuizGhost] ghostboy failed; falling back to HD ghost', new Error('Empty ghost group'));
              _applyHdQuizGhostFallback(targetSet, false);
              return;
            }
            _activeQuizGhostMode = 'ghostboy';
            gg.visible = true;
            gg.traverse((c) => {
              if (c.isMesh) c.visible = true;
            });
            quizGhostKeys.clear();
            quizTempHiddenKeys.clear();
            meshMap.forEach((_, k) => {
              if (!targetSet.has(k)) quizTempHiddenKeys.add(k);
            });
            meshMap.forEach((m) => applyMeshVisualState(m));
            if (typeof requestRender === 'function') requestRender();
          })
          .catch((err) => {
            console.warn('[QuizGhost] ghostboy failed; falling back to HD ghost', err);
            if (!quizSessionActive && !activeExtraQuizMode) return;
            _applyHdQuizGhostFallback(targetSet, false);
          });
        return;
      }
    } catch (err) {
      console.warn('[QuizGhost] ghostboy failed; falling back to HD ghost', err);
    }
  } else {
    console.warn('[QuizGhost] ghostboy failed; falling back to HD ghost', new Error('ensureTempGhostBody unavailable'));
  }

  _applyHdQuizGhostFallback(targetSet, false);
}

function clearQuizGhost() {
  quizGhostKeys.clear();
  quizTempHiddenKeys.clear();
  if (_activeQuizGhostMode === 'ghostboy' && typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup) {
    tempGhostBodyGroup.visible = false;
  }
  _activeQuizGhostMode = null;
  if (typeof meshMap !== 'undefined') {
    meshMap.forEach((m) => applyMeshVisualState(m));
  }
  if (typeof requestRender === 'function') requestRender();
}

function requestLightGhostShell() {
  if (hasLightGhostShellActive() || _pendingGhostRefresh) return;
  if (typeof abdomenGridActive === 'boolean' && abdomenGridActive) return;
  if (typeof ensureTempGhostBody !== 'function') return;
  _pendingGhostRefresh = true;
  ensureTempGhostBody()
    .then((gg) => {
      _pendingGhostRefresh = false;
      if (gg && !(typeof abdomenGridActive === 'boolean' && abdomenGridActive)) {
        refreshExploreHighlights();
      }
    })
    .catch(() => { _pendingGhostRefresh = false; });
}

function ensureRegionGhostVisible() {
  if (typeof activeSurgicalRegionId === 'string' && activeSurgicalRegionId && surgicalViewMode === 'fade') {
    requestLightGhostShell();
    if (typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup) {
      tempGhostBodyGroup.visible = true;
      tempGhostBodyGroup.traverse((c) => {
        if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = true;
      });
    }
  }
}

function refreshExploreHighlights() {
  invalidateShadowMap();
  requestRender();
  if (typeof updateFloatingShowAllPill === 'function') updateFloatingShowAllPill();

  if (isolatedKeys.size > 0) {
    meshMap.forEach((mesh) => applyMeshVisualState(mesh));
    return;
  }

  if (isolatedKey && meshMap.has(isolatedKey)) {
    if (boneOpacity < 0.99) {
      requestLightGhostShell();
    }
    meshMap.forEach((mesh) => applyMeshVisualState(mesh));
    return;
  }

  if (fadeOthersKey && meshMap.has(fadeOthersKey)) {
    // Tier A: pure __ghost_shell_merged__ (no HD neighbor ghosting)
    clearBudgetedContextWindow({ skipRender: true });
    requestLightGhostShell();
    meshMap.forEach((mesh) => applyMeshVisualState(mesh));
    return;
  }

  // Never let __ghost_shell_merged__ cover the anterior abdomen when the 9-region grid is active (desktop & touch)
  if (typeof abdomenGridActive === 'boolean' && abdomenGridActive && typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup) {
    tempGhostBodyGroup.traverse((c) => {
      if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = false;
    });
  }

  if (typeof abdomenGridActive === 'boolean' && abdomenGridActive && activeAbdomenCellId && activeAbdomenOrganKeys && activeAbdomenWallKeys && (activeAbdomenOrganKeys.size > 0 || activeAbdomenWallKeys.size > 0)) {
    meshMap.forEach((mesh) => applyMeshVisualState(mesh));
    return;
  }

  // Use single-draw-call __ghost_shell_merged__ whenever a cross-region course overlay is active
  if (typeof tempCourseOverlayGroup !== 'undefined' && tempCourseOverlayGroup && tempCourseOverlayGroup.children.length > 0) {
    if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
    meshMap.forEach((mesh) => applyMeshVisualState(mesh));
    return;
  }

  if (activeCourseTraceKey && activeCourseTraceKeys && activeCourseTraceKeys.size > 0) {
    if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
    clearBudgetedContextWindow({ skipRender: true });
    meshMap.forEach((mesh, key) => {
      if (activeCourseTraceKeys.has(key) && mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (m && Array.isArray(m.clippingPlanes) && m.clippingPlanes.length > 0) {
            m.clippingPlanes = [];
            m.needsUpdate = true;
          }
        });
      }
      applyMeshVisualState(mesh);
    });
    return;
  }

  if (activeSurgicalRegionKeys && activeSurgicalRegionId && activeSurgicalRegionKeys.size > 0) {
    if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
    if (surgicalViewMode === 'fade') {
      const hasLightRegionGhost = Boolean(
        tempGhostBodyGroup &&
        tempGhostBodyGroup.visible &&
        tempGhostBodyGroup.children.some((c) => c.userData?.isGhostShellMesh)
      );
      if (!hasLightRegionGhost) requestLightGhostShell();
    } else if (typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup) {
      tempGhostBodyGroup.visible = false;
    }
    meshMap.forEach((mesh) => applyMeshVisualState(mesh));
    if (surgicalViewMode !== 'normal' && typeof applySurgicalClipPlanes === 'function') {
      applySurgicalClipPlanes();
    }
    needsRender = true;
    return;
  }

  if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();

  if (searchFocusState?.kind === 'pathway') {
    requestLightGhostShell();
    meshMap.forEach((mesh) => applyMeshVisualState(mesh));
    return;
  }

  if (searchFocusState && meshMap.has(searchFocusState.targetKey)) {
    const isCnTarget = Boolean(
      typeof getCourseCranialNerveFamily === 'function' &&
      getCourseCranialNerveFamily(searchFocusState.targetKey)
    );
    if (isCnTarget) {
      clearBudgetedContextWindow({ skipRender: true });
      requestLightGhostShell();
    } else {
      applyBudgetedContextWindow([searchFocusState.targetKey]);
    }
    meshMap.forEach((mesh) => applyMeshVisualState(mesh));
    return;
  }

  // Restore any local budgeted context materials when leaving ghost/fade/trace/search modes
  if (!_budgetedContextLock) {
    clearBudgetedContextWindow({ skipRender: true });
  }

  // Hide __ghost_shell_merged__ only when leaving ALL ghost/fade/trace/search/region modes
  if (typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup && !fadeOthersKey && !isolatedKey && !searchFocusState && !activeCourseTraceKey && !activeSurgicalRegionId && !(typeof tempCourseOverlayGroup !== 'undefined' && tempCourseOverlayGroup && tempCourseOverlayGroup.children.length > 0)) {
    tempGhostBodyGroup.traverse((c) => {
      if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = false;
    });
  } else {
    ensureRegionGhostVisible();
  }

  meshMap.forEach((mesh) => applyMeshVisualState(mesh));
}

function setAppMode(mode) {
  if (mode === appMode) return;
  appMode = mode;

  modeButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === appMode);
  });
  const dockQuizBtn = document.getElementById('dock-quiz-btn');
  if (dockQuizBtn) {
    const isQuiz = appMode === 'quiz';
    dockQuizBtn.classList.toggle('active', isQuiz);
    dockQuizBtn.setAttribute('aria-pressed', String(isQuiz));
  }

  if (appMode === 'explore') {
    if (transitionTimer) {
      clearTimeout(transitionTimer);
      transitionTimer = null;
      isTransitioning = false;
    }
    if (quizSessionActive) {
      stopQuizTimer();
      if (typeof resetQuizStageForNextQuestion === 'function') {
    resetQuizStageForNextQuestion({ glideAnterior: true });
  }
  quizSessionActive = false;
      if (startQuizBtn) startQuizBtn.classList.remove('hidden');
      if (endQuizBtn) endQuizBtn.classList.add('hidden');
      if (quizActiveControlsEl) quizActiveControlsEl.classList.add('hidden');
    }
    restoreQuizVisualState();

    quizPanel.classList.add('hidden');
    explorePanel.classList.remove('hidden');
    clearHover({ skipRender: true });
    resetCameraToOverview();
    if (typeof updateMultiSelectUI === 'function') updateMultiSelectUI();
    if (typeof clearSurgicalOutlineIfPrimaryHidden === 'function') clearSurgicalOutlineIfPrimaryHidden();
    refreshExploreHighlights();
    rebuildPinsForSelectedBone();
    renderExploreCard(selectedExploreKey);
  } else {
    isolatedKey = null;
    if (isolatedKeys.size > 0) {
      isolatedKeys.clear();
      meshMap.forEach((mesh) => applyMeshVisualState(mesh));
    }
    editPinsMode = false;
    clearHover({ skipRender: true });
    clearActivePins();
    if (searchFocusState) clearSearchFocus();
    if (typeof hideFloatingInfoSheet === 'function') hideFloatingInfoSheet();
    if (typeof updateMultiSelectUI === 'function') updateMultiSelectUI();

    explorePanel.classList.add('hidden');
    quizPanel.classList.remove('hidden');
    renderer.domElement.style.cursor = '';
    if (!quizSessionActive && document.body.classList.contains('sidebar-collapsed') && typeof setSidebarCollapsed === 'function') {
      setSidebarCollapsed(false);
    }

    updateRegionButtonsUI();
    updateQuizGenreUI();
    if (quizSessionActive) {
      if (targetItem && getQuizItemsForGenre(quizGenre).some((i) => i.id === targetItem.id)) {
        applyQuizFocusAndIsolation(targetItem);
      } else if (!isRegionLoading && meshMap.size) {
        pickNextTarget();
      }
      input.focus({ preventScroll: true });
    } else {
      restoreQuizVisualState();
    }
  }
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => setAppMode(btn.dataset.mode));
});

const dockMultiSelectBtn = document.getElementById('dock-multiselect-btn');
const floatingMultiSelectTab = document.getElementById('floating-multiselect-tab');
const floatingRestoreChip = document.getElementById('floating-restore-chip');
const frcUndoBtn = document.getElementById('frc-undo-btn');
const frcShowAllBtn = document.getElementById('frc-show-all-btn');
const fmsToggleBtn = document.getElementById('fms-toggle-btn');
const fmsCountLabel = document.getElementById('fms-count-label');
const fmsHdrShowAllBtn = document.getElementById('fms-hdr-show-all-btn');
const fmsCloseBtn = document.getElementById('fms-close-btn');
const fmsActionsBody = document.getElementById('fms-actions-body');
const fmsIsolateBtn = document.getElementById('fms-isolate-btn');
const fmsHideBtn = document.getElementById('fms-hide-btn');
const fmsGhostBtn = document.getElementById('fms-ghost-btn');
const fmsClearBtn = document.getElementById('fms-clear-btn');
const fmsUndoBtn = document.getElementById('fms-undo-btn');
const fmsShowAllBtn = document.getElementById('fms-show-all-btn');
const fmsFadeOthersBtn = document.getElementById('fms-fade-others-btn');
const fmsBilateralBtn = document.getElementById('fms-bilateral-btn');
const fmsInvertBtn = document.getElementById('fms-invert-btn');
const fmsQuizBtn = document.getElementById('fms-quiz-btn');
const fmsTagBtn = document.getElementById('fms-tag-btn');
const _multiSelectGhostedKeys = new Set();
const _multiSelectTaggedKeys = new Map(); // key -> { origEmissiveHex, origEmissiveIntensity }
const _multiSelectUndoStack = [];
let _multiSelectFadedActive = false;
let _multiSelectQuizKeys = null;
let _fmsExpanded = null;

function _pushMultiSelectUndo(actionType) {
  _multiSelectUndoStack.push({
    type: actionType,
    hiddenKeys: Array.from(hiddenKeys),
    ghostedKeys: Array.from(_multiSelectGhostedKeys),
    isolatedKeys: Array.from(isolatedKeys),
    isolatedKey,
    fadedActive: _multiSelectFadedActive
  });
  if (_multiSelectUndoStack.length > 25) _multiSelectUndoStack.shift();
}

function _getHiddenOrModifiedCount() {
  const s = new Set();
  hiddenKeys.forEach((k) => s.add(k));
  hiddenByUserSet.forEach((m) => { if (m?.name) s.add(m.name); });
  _multiSelectGhostedKeys.forEach((k) => s.add(k));
  _multiSelectTaggedKeys.forEach((_, k) => s.add(k));
  return s.size + ((isolatedKeys.size > 0 || isolatedKey) ? 1 : 0);
}

function _syncFloatingMultiSelectExpanded() {
  if (!floatingMultiSelectTab || !fmsActionsBody || !fmsToggleBtn) return;
  const expanded = typeof _fmsExpanded === 'boolean'
    ? _fmsExpanded
    : (typeof preferredInfoSheetExpanded === 'boolean' ? preferredInfoSheetExpanded : true);
  floatingMultiSelectTab.classList.toggle('expanded', expanded);
  fmsActionsBody.style.display = expanded ? 'flex' : 'none';
  fmsToggleBtn.setAttribute('aria-expanded', String(expanded));
}

function updateMultiSelectUI() {
  const selCount = selectedExploreKeys.size;
  const modCount = _getHiddenOrModifiedCount();
  const hasUndo = _multiSelectUndoStack.length > 0;
  const showAllLabel = modCount > 0 ? `Show All (${modCount})` : 'Show All';

  if (multiSelectBtn) {
    multiSelectBtn.classList.toggle('active', multiSelectMode);
    multiSelectBtn.setAttribute('aria-pressed', String(multiSelectMode));
    multiSelectBtn.textContent = multiSelectMode ? 'Multi-Select: ON' : 'Multi-Select';
  }
  if (dockMultiSelectBtn) {
    dockMultiSelectBtn.classList.toggle('active', multiSelectMode);
    dockMultiSelectBtn.setAttribute('aria-pressed', String(multiSelectMode));
  }
  if (multiSelectCountEl) {
    multiSelectCountEl.textContent = `${selCount} selected`;
    multiSelectCountEl.classList.toggle('has-selection', selCount > 0);
  }
  if (isolateSelectedBtn) {
    isolateSelectedBtn.disabled = selCount === 0;
    isolateSelectedBtn.classList.toggle('active', isolatedKeys.size > 0);
  }
  if (clearIsolateBtn) {
    clearIsolateBtn.disabled = isolatedKeys.size === 0 && !isolatedKey;
  }
  if (clearSelectionBtn) {
    clearSelectionBtn.disabled = selCount === 0;
  }

  // Show the compact floating multi-select tab whenever multi-select is ON or 2+ items are selected
  const showTab = appMode === 'explore' && (multiSelectMode || selCount > 1);
  if (floatingMultiSelectTab) {
    floatingMultiSelectTab.classList.toggle('hidden', !showTab);
    if (showTab) {
      if (fmsCountLabel) {
        fmsCountLabel.textContent = selCount === 0
          ? (modCount > 0 ? `0 selected · ${modCount} hidden` : 'Tap structures to select')
          : `${selCount} selected`;
      }
      if (fmsHdrShowAllBtn) {
        fmsHdrShowAllBtn.classList.toggle('hidden', modCount === 0);
        fmsHdrShowAllBtn.textContent = showAllLabel;
      }
      if (fmsIsolateBtn) {
        fmsIsolateBtn.disabled = selCount === 0;
        fmsIsolateBtn.classList.toggle('active', isolatedKeys.size > 0);
      }
      if (fmsHideBtn) fmsHideBtn.disabled = selCount === 0;
      if (fmsGhostBtn) {
        fmsGhostBtn.disabled = selCount === 0;
        const anyGhosted = Array.from(selectedExploreKeys).some((k) => _multiSelectGhostedKeys.has(k));
        fmsGhostBtn.classList.toggle('active', anyGhosted);
      }
      if (fmsClearBtn) fmsClearBtn.disabled = !multiSelectMode && selCount === 0;
      if (fmsUndoBtn) fmsUndoBtn.disabled = !hasUndo;
      if (fmsShowAllBtn) {
        fmsShowAllBtn.disabled = modCount === 0;
        fmsShowAllBtn.textContent = showAllLabel;
        fmsShowAllBtn.classList.toggle('active', modCount > 0);
      }
      if (fmsFadeOthersBtn) {
        fmsFadeOthersBtn.disabled = selCount === 0 && !_multiSelectFadedActive;
        fmsFadeOthersBtn.classList.toggle('active', _multiSelectFadedActive);
      }
      if (fmsBilateralBtn) fmsBilateralBtn.disabled = selCount === 0;
      if (fmsInvertBtn) fmsInvertBtn.disabled = meshMap.size === 0;
      if (fmsQuizBtn) fmsQuizBtn.disabled = selCount === 0;
      if (fmsTagBtn) {
        fmsTagBtn.disabled = selCount === 0;
        const anyTagged = Array.from(selectedExploreKeys).some((k) => _multiSelectTaggedKeys.has(k));
        fmsTagBtn.classList.toggle('active', anyTagged);
      }
      _syncFloatingMultiSelectExpanded();
    }
  }

  // Standalone Restore / Undo chip stays visible even after closing Multi-Select when anything is hidden/ghosted/isolated
  if (floatingRestoreChip) {
    const showRestore = appMode === 'explore' && !showTab && (modCount > 0 || hasUndo);
    floatingRestoreChip.classList.toggle('hidden', !showRestore);
    if (frcUndoBtn) frcUndoBtn.disabled = !hasUndo;
    if (frcShowAllBtn) {
      frcShowAllBtn.textContent = showAllLabel;
      frcShowAllBtn.disabled = modCount === 0;
    }
  }
}

function setMultiSelectMode(forceState) {
  multiSelectMode = typeof forceState === 'boolean' ? forceState : !multiSelectMode;
  if (multiSelectMode && hideMode) {
    toggleHideMode(false);
  }
  if (multiSelectMode) {
    _fmsExpanded = true;
  }
  updateMultiSelectUI();
}

function _applySnapshotState(snap) {
  hiddenKeys.clear();
  hiddenByUserSet.clear();
  hiddenMeshStack.length = 0;
  snap.hiddenKeys.forEach((k) => {
    hiddenKeys.add(k);
    hiddenMeshStack.push(k);
    const m = meshMap.get(k);
    if (m) hiddenByUserSet.add(m);
  });
  _multiSelectGhostedKeys.clear();
  snap.ghostedKeys.forEach((k) => _multiSelectGhostedKeys.add(k));
  isolatedKeys.clear();
  snap.isolatedKeys.forEach((k) => isolatedKeys.add(k));
  isolatedKey = snap.isolatedKey || null;
  _multiSelectFadedActive = Boolean(snap.fadedActive);

  meshMap.forEach((mesh, key) => {
    if (isolatedKeys.size > 0) {
      mesh.visible = isolatedKeys.has(key) && !hiddenKeys.has(key);
    } else if (isolatedKey) {
      mesh.visible = key === isolatedKey && !hiddenKeys.has(key);
    } else {
      mesh.visible = !hiddenKeys.has(key);
    }
    if (!mesh.visible) {
      releaseClonedMaterial(mesh);
      return;
    }
    if (_multiSelectGhostedKeys.has(key)) {
      setMeshState(mesh, 'ghost');
    } else {
      applyMeshVisualState(mesh);
    }
  });
  invalidateShadowMap();
  if (typeof updateDissectionUI === 'function') updateDissectionUI();
  refreshExploreHighlights();
  rebuildPinsForSelectedBone();
  updateMultiSelectUI();
  requestRender();
}

function undoMultiSelectAction() {
  if (!_multiSelectUndoStack.length) return;
  const snap = _multiSelectUndoStack.pop();
  _applySnapshotState(snap);
}

function restoreAllMultiSelectHidden() {
  if (_getHiddenOrModifiedCount() === 0 && !isolatedKey && hiddenByUserSet.size === 0) return;
  _pushMultiSelectUndo('restore');
  hiddenKeys.clear();
  hiddenByUserSet.clear();
  hiddenMeshStack.length = 0;
  _multiSelectGhostedKeys.clear();
  _multiSelectTaggedKeys.clear();
  isolatedKeys.clear();
  isolatedKey = null;
  _multiSelectFadedActive = false;
  meshMap.forEach((mesh) => {
    if (!mesh || mesh.userData?.isGhostShellMesh) return;
    mesh.visible = true;
    releaseClonedMaterial(mesh);
    applyMeshVisualState(mesh);
  });
  invalidateShadowMap();
  if (typeof updateDissectionUI === 'function') updateDissectionUI();
  refreshExploreHighlights();
  rebuildPinsForSelectedBone();
  updateMultiSelectUI();
  requestRender();
}

function hideSelectedGroup() {
  if (selectedExploreKeys.size === 0) return;
  _pushMultiSelectUndo('hide');
  const keys = Array.from(selectedExploreKeys);
  keys.forEach((k) => {
    _multiSelectGhostedKeys.delete(k);
    if (meshMap.has(k) && !hiddenKeys.has(k)) {
      hideMeshByKey(k);
    }
  });
  updateMultiSelectUI();
  requestRender();
}

function ghostSelectedGroup() {
  if (selectedExploreKeys.size === 0) return;
  const keys = Array.from(selectedExploreKeys).filter((k) => meshMap.has(k) && !hiddenKeys.has(k));
  if (!keys.length) return;
  _pushMultiSelectUndo('ghost');
  const allGhosted = keys.every((k) => _multiSelectGhostedKeys.has(k));
  keys.forEach((k) => {
    const mesh = meshMap.get(k);
    if (!mesh || !mesh.visible || mesh.userData?.isGhostShellMesh) return;
    if (allGhosted) {
      _multiSelectGhostedKeys.delete(k);
      applyMeshVisualState(mesh);
    } else {
      _multiSelectGhostedKeys.add(k);
      setMeshState(mesh, 'ghost');
    }
  });
  updateMultiSelectUI();
  requestRender();
}

function fadeOthersSelectedGroup() {
  if (_multiSelectFadedActive) {
    _pushMultiSelectUndo('unfade_others');
    _multiSelectFadedActive = false;
    _multiSelectGhostedKeys.clear();
    meshMap.forEach((mesh) => {
      if (mesh.visible) applyMeshVisualState(mesh);
    });
    updateMultiSelectUI();
    requestRender();
    return;
  }
  if (selectedExploreKeys.size === 0) return;
  _pushMultiSelectUndo('fade_others');
  _multiSelectFadedActive = true;
  meshMap.forEach((mesh, key) => {
    if (!mesh.visible || hiddenKeys.has(key) || mesh.userData?.isGhostShellMesh) return;
    if (selectedExploreKeys.has(key)) {
      _multiSelectGhostedKeys.delete(key);
      applyMeshVisualState(mesh);
    } else {
      _multiSelectGhostedKeys.add(key);
      setMeshState(mesh, 'ghost');
    }
  });
  updateMultiSelectUI();
  requestRender();
}

function selectBilateralPair() {
  if (selectedExploreKeys.size === 0) return;
  const toAdd = [];
  selectedExploreKeys.forEach((k) => {
    if (/\.l$/i.test(k)) {
      const opp = k.replace(/\.l$/i, (m) => (m === '.L' ? '.R' : '.r'));
      if (meshMap.has(opp)) toAdd.push(opp);
    } else if (/\.r$/i.test(k)) {
      const opp = k.replace(/\.r$/i, (m) => (m === '.R' ? '.L' : '.l'));
      if (meshMap.has(opp)) toAdd.push(opp);
    } else if (/\bleft\b/i.test(k)) {
      const opp = k.replace(/\bleft\b/i, (m) => (m[0] === 'L' ? 'Right' : 'right'));
      if (meshMap.has(opp)) toAdd.push(opp);
    } else if (/\bright\b/i.test(k)) {
      const opp = k.replace(/\bright\b/i, (m) => (m[0] === 'R' ? 'Left' : 'left'));
      if (meshMap.has(opp)) toAdd.push(opp);
    }
  });
  toAdd.forEach((k) => {
    if (!hiddenKeys.has(k)) selectedExploreKeys.add(k);
  });
  refreshExploreHighlights();
  updateMultiSelectUI();
  requestRender();
}

function invertExploreSelection() {
  const next = new Set();
  meshMap.forEach((mesh, key) => {
    if (mesh.visible && !hiddenKeys.has(key) && !selectedExploreKeys.has(key)) {
      next.add(key);
    }
  });
  selectedExploreKeys.clear();
  next.forEach((k) => selectedExploreKeys.add(k));
  selectedExploreKey = next.size ? Array.from(next)[0] : null;
  refreshExploreHighlights();
  updateMultiSelectUI();
  renderExploreCard(selectedExploreKey);
  requestRender();
}

function toggleColorTagSelectedGroup() {
  if (selectedExploreKeys.size === 0) return;
  const keys = Array.from(selectedExploreKeys).filter((k) => meshMap.has(k));
  if (!keys.length) return;
  const allTagged = keys.every((k) => _multiSelectTaggedKeys.has(k));
  keys.forEach((k) => {
    const mesh = meshMap.get(k);
    if (!mesh || mesh.userData?.isGhostShellMesh) return;
    if (allTagged) {
      _multiSelectTaggedKeys.delete(k);
      releaseClonedMaterial(mesh);
      applyMeshVisualState(mesh);
    } else {
      _multiSelectTaggedKeys.set(k, true);
      applyMeshVisualState(mesh);
    }
  });
  updateMultiSelectUI();
  requestRender();
}

let _includeOiInQuiz = localStorage.getItem('anatomyQuizIncludeOI') === 'true';
let _includeInnervationInQuiz = localStorage.getItem('anatomyQuizIncludeInnervation') === 'true';

function _extractMetaField(e, field) {
  if (!e) return '';
  const lang = (typeof uiLang === 'string' && uiLang) ? uiLang : 'en';
  const parseOther = (otherArr, f) => {
    if (!Array.isArray(otherArr) || !otherArr.length) return '';
    const rx = new RegExp(`^${f}\\s*[:—–-]\\s*(.+)$`, 'i');
    for (let i = 0; i < otherArr.length; i++) {
      const line = otherArr[i];
      if (typeof line !== 'string') continue;
      const m = line.trim().match(rx);
      if (m && m[1] && m[1].trim()) return m[1].trim();
    }
    return '';
  };
  const isCleanForLang = (val) => {
    if (!val) return false;
    const s = String(val).trim();
    if (!s) return false;
    // Never leak Cyrillic into English/Arabic/Spanish quizzes
    if (lang !== 'ru' && /[\u0400-\u04FF]/.test(s)) return false;
    // Never leak Arabic into English/Russian/Spanish quizzes
    if (lang !== 'ar' && /[\u0600-\u06FF]/.test(s)) return false;
    return true;
  };

  if (lang === 'ru') {
    const v = e.muscleInfoRu?.[field] || parseOther(e.landmarksRu?.other, field);
    return isCleanForLang(v) ? String(v).trim() : '';
  }
  if (lang === 'ar') {
    const v = e.muscleInfoAr?.[field] || parseOther(e.landmarksAr?.other, field);
    return isCleanForLang(v) ? String(v).trim() : '';
  }
  if (lang === 'es') {
    const v = e.muscleInfoEs?.[field] || parseOther(e.landmarksEs?.other, field);
    return isCleanForLang(v) ? String(v).trim() : '';
  }
  // English, Both, or Latin: runtime Z-Anatomy loader stores parsed English fields on e.muscleInfo (and muscleInfoEn)
  // Never fall back to muscleInfoRu / muscleInfoAr / muscleInfoEs
  const fromEnObj = e.muscleInfo?.[field] || e.muscleInfoEn?.[field] || e[field] || e.meta?.[field] || e.info?.[field] || e.muscle?.[field] || e.details?.[field];
  if (isCleanForLang(fromEnObj)) return String(fromEnObj).trim();
  const fromOther = parseOther(e.landmarks?.other, field);
  if (isCleanForLang(fromOther)) return fromOther;
  return '';
}

let _quizHighlightTimeoutId = null;
let _quizMetaHighlightExpired = false;

function _clearQuizHighlightTimeout() {
  if (_quizHighlightTimeoutId) {
    clearTimeout(_quizHighlightTimeoutId);
    _quizHighlightTimeoutId = null;
  }
}

function _clearAllTransientHighlights() {
  _clearQuizHighlightTimeout();
  _quizMetaHighlightExpired = false;
  if (typeof _multiSelectTaggedKeys !== 'undefined' && _multiSelectTaggedKeys.size > 0) {
    const tagged = Array.from(_multiSelectTaggedKeys.keys());
    _multiSelectTaggedKeys.clear();
    tagged.forEach((k) => {
      const m = meshMap.get(k);
      if (m) {
        releaseClonedMaterial(m);
        applyMeshVisualState(m);
      }
    });
  }
  if (typeof pulseHighlightKeys !== 'undefined' && pulseHighlightKeys.size > 0) {
    const pulsed = Array.from(pulseHighlightKeys);
    pulseHighlightKeys.clear();
    pulsed.forEach((k) => {
      const m = meshMap.get(k);
      if (m) applyMeshVisualState(m);
    });
  }
}

function _getPoolKeyList(keys = null) {
  if (keys && (keys instanceof Set || Array.isArray(keys)) && (keys.size || keys.length)) {
    const out = [];
    for (const item of keys) {
      const k = typeof item === 'string' ? item : (item?.key || item?.name || '');
      if (k) out.push(k);
    }
    return out;
  }
  const items = typeof getQuizItemsForGenre === 'function' ? getQuizItemsForGenre(quizGenre) : [];
  if (items.length) {
    return Array.from(new Set(items.map((it) => it.key).filter(Boolean)));
  }
  return Array.from(meshMap.keys());
}

function _resolveEntryForQuizKey(rawKey) {
  if (!rawKey) return null;
  if (partsData[rawKey]) return partsData[rawKey];
  if (typeof resolveCanonicalPartsKey === 'function') {
    const canon = resolveCanonicalPartsKey(rawKey);
    if (canon && partsData[canon]) return partsData[canon];
  }
  const stripped = String(rawKey).replace(/\.(l|r|g)$/i, '').replace(/_\d+$/, '').trim();
  if (partsData[stripped]) return partsData[stripped];
  return null;
}

function _getActiveMetaCapabilities(keys = null) {
  const poolKeys = _getPoolKeyList(keys);
  let resolvedCount = 0;
  const hasBoneLandmarks = poolKeys.some((k) => {
    const e = _resolveEntryForQuizKey(k);
    if (e) resolvedCount++;
    return Boolean(e && getSystemIdForEntry(e) === 'bone');
  });
  const hasMuscleOi = poolKeys.some((k) => {
    const e = _resolveEntryForQuizKey(k);
    if (!e) return false;
    return Boolean(_extractMetaField(e, 'origin') || _extractMetaField(e, 'insertion'));
  });
  const hasInnervation = poolKeys.some((k) => {
    const e = _resolveEntryForQuizKey(k);
    if (!e) return false;
    return Boolean(_extractMetaField(e, 'innervation'));
  });
  if (typeof console !== 'undefined' && console.debug) {
    console.debug('[QuizMetaCaps]', {
      uiLang,
      poolCount: poolKeys.length,
      sampleKeys: poolKeys.slice(0, 6),
      resolvedCount,
      hasBoneLandmarks,
      hasMuscleOi,
      hasInnervation
    });
  }
  return { hasBoneLandmarks, hasMuscleOi, hasInnervation };
}

function updateMultiSelectQuizBanner() {
  const banner = document.getElementById('ms-selection-pool-banner');
  const label = document.getElementById('ms-selection-pool-label');
  const decksBox = document.getElementById('exam-decks-box');
  const genreHeader = document.getElementById('quiz-genre-header');
  const genreGrid = document.getElementById('genre-grid');
  const regionRow = document.querySelector('.quiz-region-row');
  const lmChk = document.getElementById('include-landmarks-checkbox');
  const lmWrap = lmChk ? lmChk.closest('label') : null;
  const oiWrap = document.getElementById('include-oi-wrap');
  const oiChk = document.getElementById('include-oi-checkbox');
  const innWrap = document.getElementById('include-innervation-wrap');
  const innChk = document.getElementById('include-innervation-checkbox');

  const count = (_multiSelectQuizKeys && _multiSelectQuizKeys.size > 0) ? _multiSelectQuizKeys.size : 0;
  const hasCustomPool = count > 0;

  if (banner) banner.classList.toggle('hidden', !hasCustomPool);
  if (label && hasCustomPool) {
    label.textContent = `Selection Pool: ${count} structure${count === 1 ? '' : 's'}`;
  }
  // Hide Region & Systems selector boxes when quizzing a Multi-Select group
  if (decksBox) decksBox.classList.toggle('hidden', hasCustomPool);
  if (genreHeader) genreHeader.classList.toggle('hidden', hasCustomPool);
  if (genreGrid) genreGrid.classList.toggle('hidden', hasCustomPool);
  if (regionRow) regionRow.classList.toggle('hidden', hasCustomPool);

  // Enable each checkbox using Array.prototype.some() over the active pool
  const caps = _getActiveMetaCapabilities(hasCustomPool ? _multiSelectQuizKeys : null);
  const loaded = meshMap.size > 0;
  if (lmWrap && lmChk) {
    const disableLm = loaded && !caps.hasBoneLandmarks;
    lmWrap.style.opacity = disableLm ? '0.48' : '';
    lmChk.disabled = disableLm;
    if (disableLm) lmChk.checked = false;
  }
  if (oiWrap) {
    oiWrap.classList.remove('hidden');
    const disableOi = loaded && !caps.hasMuscleOi;
    oiWrap.style.opacity = disableOi ? '0.48' : '';
    if (oiChk) {
      oiChk.disabled = disableOi;
      if (disableOi) {
        oiChk.checked = false;
        _includeOiInQuiz = false;
      } else {
        oiChk.checked = _includeOiInQuiz;
      }
    }
  }
  if (innWrap) {
    innWrap.classList.remove('hidden');
    const disableInn = loaded && !caps.hasInnervation;
    innWrap.style.opacity = disableInn ? '0.48' : '';
    if (innChk) {
      innChk.disabled = disableInn;
      if (disableInn) {
        innChk.checked = false;
        _includeInnervationInQuiz = false;
      } else {
        innChk.checked = _includeInnervationInQuiz;
      }
    }
  }
  if (typeof updateDedicatedQuizModeButtonsAvailability === 'function') {
    updateDedicatedQuizModeButtonsAvailability();
  }
}

function getDedicatedQuizModeCounts(keys = null) {
  const poolKeys = (keys && (keys instanceof Set || Array.isArray(keys)) && (keys.size || keys.length))
    ? _getPoolKeyList(keys)
    : Array.from(meshMap.keys());
  let boneLandmarks = 0;
  let neurovascular = 0;
  let articulations = 0;
  let muscleAttachments = 0;

  for (let i = 0; i < poolKeys.length; i++) {
    const k = poolKeys[i];
    const e = _resolveEntryForQuizKey(k);
    if (!e) continue;
    const sys = getSystemIdForEntry(e);
    if (sys === 'bone') {
      const pins = typeof getEffectiveBonePins === 'function' ? getEffectiveBonePins(k) : null;
      const flat = typeof getBoneLandmarksFlat === 'function' ? getBoneLandmarksFlat(k) : [];
      if (pins && flat.some((lm) => lm?.name && !/^Hierarchy:/i.test(lm.name) && pins[lm.name])) {
        boneLandmarks++;
      }
      let rawArts = [];
      if (uiLang === 'ru') rawArts = Array.isArray(e.articulationsRu) ? e.articulationsRu : [];
      else if (uiLang === 'ar') rawArts = Array.isArray(e.articulationsAr) ? e.articulationsAr : [];
      else rawArts = Array.isArray(e.landmarks?.articulations) ? e.landmarks.articulations : [];
      if (rawArts.some((s) => isTextCleanForQuizLang(s, uiLang))) {
        articulations++;
      }
    }
    if (classifyNeurovascularType(k, e)) {
      neurovascular++;
    }
    if (sys === 'muscle') {
      if (_extractMetaField(e, 'origin') || _extractMetaField(e, 'insertion') || _extractMetaField(e, 'innervation')) {
        muscleAttachments++;
      }
    }
  }
  return { boneLandmarks, neurovascular, articulations, muscleAttachments };
}

function updateDedicatedQuizModeButtonsAvailability() {
  const loaded = typeof meshMap !== 'undefined' && meshMap.size > 0;
  const hasCustomPool = typeof _multiSelectQuizKeys !== 'undefined' && _multiSelectQuizKeys && _multiSelectQuizKeys.size > 0;
  const counts = loaded ? getDedicatedQuizModeCounts(hasCustomPool ? _multiSelectQuizKeys : null) : null;
  const modeCountMap = counts ? {
    bone_landmarks: counts.boneLandmarks,
    neurovascular: counts.neurovascular,
    articulations: counts.articulations,
    muscle_attachments: counts.muscleAttachments
  } : null;

  document.querySelectorAll('.extra-quiz-mode-btn').forEach((btn) => {
    const m = btn.dataset.extraMode;
    btn.disabled = false;
    if (!modeCountMap || !(m in modeCountMap)) {
      btn.classList.remove('is-empty-pool');
      btn.removeAttribute('aria-disabled');
      return;
    }
    // Only grey out when a custom selection pool (or loaded scene) has 0 matching structures
    const empty = modeCountMap[m] === 0;
    btn.classList.toggle('is-empty-pool', empty);
    btn.setAttribute('aria-disabled', empty ? 'true' : 'false');
    if (empty) {
      btn.title = tUI('modeEmptyPool') || 'No matching structures for this mode in the current selection.';
    } else {
      btn.removeAttribute('title');
    }
  });
}

const _includeOiCheckbox = document.getElementById('include-oi-checkbox');
if (_includeOiCheckbox) {
  _includeOiCheckbox.checked = _includeOiInQuiz;
  _includeOiCheckbox.addEventListener('change', () => {
    _includeOiInQuiz = _includeOiCheckbox.checked;
    localStorage.setItem('anatomyQuizIncludeOI', String(_includeOiInQuiz));
  });
}
const _includeInnCheckbox = document.getElementById('include-innervation-checkbox');
if (_includeInnCheckbox) {
  _includeInnCheckbox.checked = _includeInnervationInQuiz;
  _includeInnCheckbox.addEventListener('change', () => {
    _includeInnervationInQuiz = _includeInnCheckbox.checked;
    localStorage.setItem('anatomyQuizIncludeInnervation', String(_includeInnervationInQuiz));
  });
}

const _msPoolClearBtn = document.getElementById('ms-selection-pool-clear-btn');
if (_msPoolClearBtn) {
  _msPoolClearBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    _multiSelectQuizKeys = null;
    updateMultiSelectQuizBanner();
  });
}

function quizSelectedGroup() {
  if (selectedExploreKeys.size === 0) return;
  const keys = Array.from(selectedExploreKeys).filter((k) => meshMap.has(k) && !hiddenKeys.has(k));
  if (!keys.length) return;
  // Cleanly end any lingering prior quiz session so the user never gets stuck starting a new Multi-Select quiz
  if (quizSessionActive) {
    endQuizSession();
    closeQuizSummaryModal();
  }
  _multiSelectQuizKeys = new Set(keys);
  updateMultiSelectQuizBanner();
  // Close Multi-Select bar and open the normal centered Quiz setup tab so the user picks the quiz type before starting
  setMultiSelectMode(false);
  const dockQuizBtn = document.getElementById('dock-quiz-btn');
  if (typeof openDockPopover === 'function') {
    if (_activeDockTarget === '#quiz-panel') {
      closeDockPopover();
    }
    openDockPopover('#quiz-panel', dockQuizBtn);
  }
}

function isolateSelectedGroup() {
  if (selectedExploreKeys.size === 0) return;
  _pushMultiSelectUndo('isolate');
  isolatedKey = null;
  isolatedKeys.clear();
  selectedExploreKeys.forEach((k) => {
    if (meshMap.has(k) && !hiddenKeys.has(k)) {
      isolatedKeys.add(k);
    }
  });
  if (isolatedKeys.size === 0) return;
  meshMap.forEach((mesh, key) => {
    mesh.visible = isolatedKeys.has(key);
  });
  focusCameraOnKeys(isolatedKeys);
  refreshExploreHighlights();
  rebuildPinsForSelectedBone();
  updateMultiSelectUI();
  renderExploreCard(selectedExploreKey);
}

function clearGroupIsolation() {
  _pushMultiSelectUndo('clear_isolate');
  isolatedKey = null;
  isolatedKeys.clear();
  meshMap.forEach((mesh, key) => {
    mesh.visible = !hiddenKeys.has(key);
  });
  resetCameraToOverview();
  refreshExploreHighlights();
  rebuildPinsForSelectedBone();
  updateMultiSelectUI();
  renderExploreCard(selectedExploreKey);
}

function clearExploreSelection({ exitMode = false } = {}) {
  if (typeof updateHoverTooltip === 'function') updateHoverTooltip(0, 0, null);
  selectedExploreKeys.clear();
  selectedExploreKey = null;
  selectedSubSurface = null;
  activeLandmarkName = null;
  editPinsMode = false;
  if (exitMode) multiSelectMode = false;
  clearActivePins();
  refreshExploreHighlights();
  updateMultiSelectUI();
  renderExploreCard(null);
}

if (multiSelectBtn) {
  multiSelectBtn.addEventListener('click', () => setMultiSelectMode());
}
if (dockMultiSelectBtn) {
  dockMultiSelectBtn.addEventListener('click', () => setMultiSelectMode());
}
if (fmsToggleBtn) {
  fmsToggleBtn.addEventListener('click', () => {
    const cur = typeof _fmsExpanded === 'boolean' ? _fmsExpanded : true;
    _fmsExpanded = !cur;
    _syncFloatingMultiSelectExpanded();
  });
}
if (fmsCloseBtn) {
  fmsCloseBtn.addEventListener('click', () => setMultiSelectMode(false));
}
if (fmsIsolateBtn) fmsIsolateBtn.addEventListener('click', isolateSelectedGroup);
if (fmsHideBtn) fmsHideBtn.addEventListener('click', hideSelectedGroup);
if (fmsGhostBtn) fmsGhostBtn.addEventListener('click', ghostSelectedGroup);
if (fmsClearBtn) fmsClearBtn.addEventListener('click', () => clearExploreSelection({ exitMode: false }));
if (fmsUndoBtn) fmsUndoBtn.addEventListener('click', undoMultiSelectAction);
if (fmsShowAllBtn) fmsShowAllBtn.addEventListener('click', restoreAllMultiSelectHidden);
if (fmsHdrShowAllBtn) fmsHdrShowAllBtn.addEventListener('click', restoreAllMultiSelectHidden);
if (frcUndoBtn) frcUndoBtn.addEventListener('click', undoMultiSelectAction);
if (frcShowAllBtn) frcShowAllBtn.addEventListener('click', restoreAllMultiSelectHidden);
if (fmsFadeOthersBtn) fmsFadeOthersBtn.addEventListener('click', fadeOthersSelectedGroup);
if (fmsBilateralBtn) fmsBilateralBtn.addEventListener('click', selectBilateralPair);
if (fmsInvertBtn) fmsInvertBtn.addEventListener('click', invertExploreSelection);
if (fmsQuizBtn) fmsQuizBtn.addEventListener('click', quizSelectedGroup);
if (fmsTagBtn) fmsTagBtn.addEventListener('click', toggleColorTagSelectedGroup);
if (isolateSelectedBtn) {
  isolateSelectedBtn.addEventListener('click', isolateSelectedGroup);
}
if (clearIsolateBtn) {
  clearIsolateBtn.addEventListener('click', clearGroupIsolation);
}
if (clearSelectionBtn) {
  clearSelectionBtn.addEventListener('click', () => clearExploreSelection());
}

// 8. Explore Mode: Isolate, Calibration, Raycasting & Info Card
function toggleFadeOthersSelected() {
  if (!selectedExploreKey || !meshMap.has(selectedExploreKey)) return;
  _budgetedContextLock = false;
  clearBudgetedContextWindow();
  if (typeof clearCourseTrace === 'function' && activeCourseTraceKey) {
    clearCourseTrace({ skipRefresh: true });
  }
  if (fadeOthersKey === selectedExploreKey) {
    fadeOthersKey = null;
  } else {
    isolatedKey = null;
    if (isolatedKeys.size > 0) isolatedKeys.clear();
    fadeOthersKey = selectedExploreKey;
  }
  refreshExploreHighlights();
  rebuildPinsForSelectedBone();
  updateMultiSelectUI();
  renderExploreCard(selectedExploreKey);
}

function toggleIsolateSelected() {
  if (!selectedExploreKey || !meshMap.has(selectedExploreKey)) return;
  _budgetedContextLock = false;
  clearBudgetedContextWindow();
  if (typeof clearCourseTrace === 'function' && activeCourseTraceKey) {
    clearCourseTrace({ skipRefresh: true });
  }
  fadeOthersKey = null;
  if (isolatedKeys.size > 0) {
    clearGroupIsolation();
    return;
  }
  if (isolatedKey === selectedExploreKey) {
    isolatedKey = null;
    resetCameraToOverview();
  } else {
    isolatedKey = selectedExploreKey;
    focusCameraOnBone(isolatedKey);
  }
  refreshExploreHighlights();
  rebuildPinsForSelectedBone();
  updateMultiSelectUI();
  renderExploreCard(selectedExploreKey);
}

function showAllAndResetExplore() {
  if (typeof controls !== 'undefined' && controls) controls.enabled = true;
  _budgetedContextLock = false;
  clearBudgetedContextWindow();
  isolatedKey = null;
  fadeOthersKey = null;
  if (typeof clearTempCourseOverlay === 'function') clearTempCourseOverlay();
  if (typeof clearSearchFocus === 'function' && searchFocusState) clearSearchFocus();
  if (typeof clearCourseTrace === 'function') clearCourseTrace({ skipRefresh: true });
  if (typeof clearActiveSurgicalRegion === 'function') clearActiveSurgicalRegion({ skipRefresh: true });
  if (isolatedKeys.size > 0) {
    isolatedKeys.clear();
  }
  if (globalSearchPrevRegions && globalSearchPrevRegions.size > 0 && typeof loadGLBHeadNeck === 'function') {
    const prev = Array.from(globalSearchPrevRegions);
    globalSearchPrevRegions = null;
    activeRegions.clear();
    prev.forEach((r) => activeRegions.add(r));
    if (typeof syncRegionButtons === 'function') syncRegionButtons();
    selectedExploreKey = null;
    selectedExploreKeys.clear();
    editPinsMode = false;
    hoveredKey = null;
    hoveredMesh = null;
    renderer.domElement.style.cursor = '';
    loadGLBHeadNeck().catch((err) => console.warn('Restore region after global search failed:', err));
    return;
  }
  meshMap.forEach((mesh) => applyMeshVisualState(mesh));
  editPinsMode = false;
  clearHover({ skipRender: true });
  renderer.domElement.style.cursor = '';
  resetCameraToOverview();
  refreshExploreHighlights();
  rebuildPinsForSelectedBone();
  updateMultiSelectUI();
  renderExploreCard(selectedExploreKey);
}

const floatingShowAllPill = document.getElementById('floating-show-all-pill');
const floatingRegionInfoPill = document.getElementById('floating-region-info-pill');
function updateFloatingShowAllPill() {
  try {
    const hasRegionOverlay = Boolean(activeSurgicalRegionId) || Boolean(abdomenGridActive);
    const isFocusActive = appMode === 'explore' && (Boolean(isolatedKey) || Boolean(fadeOthersKey) || Boolean(activeCourseTraceKey) || Boolean(tempCourseOverlayGroup) || isolatedKeys.size > 0 || hasRegionOverlay);
    if (floatingShowAllPill) {
      floatingShowAllPill.classList.toggle('hidden', !isFocusActive);
      floatingShowAllPill.textContent = tUI('showAllBtn');
    }
    if (floatingRegionInfoPill) {
      const hasRegionNotes = appMode === 'explore' && (
        Boolean(activeSurgicalRegionId) ||
        (Boolean(abdomenGridActive) && Boolean(activeAbdomenCellId))
      );
      const sheetHidden = !floatingInfoSheet || floatingInfoSheet.classList.contains('hidden');
      floatingRegionInfoPill.classList.toggle('hidden', !(hasRegionNotes && sheetHidden));
      floatingRegionInfoPill.textContent = uiLang === 'ru' ? 'ℹ Инфо' : uiLang === 'ar' ? 'ℹ معلومات' : 'ℹ Info';
    }
  } catch (err) {
    console.warn('updateFloatingShowAllPill failed:', err);
  }
}
try {
  if (floatingShowAllPill) {
    floatingShowAllPill.addEventListener('click', showAllAndResetExplore);
  }
  if (floatingRegionInfoPill) {
    floatingRegionInfoPill.addEventListener('click', () => {
      try {
        if (activeSurgicalRegionId && typeof getActiveSurgicalRegionObj === 'function' && typeof showRegionInfoInSheet === 'function') {
          const regionObj = getActiveSurgicalRegionObj();
          if (regionObj) {
            showRegionInfoInSheet(regionObj.name[uiLang] || regionObj.name.en, [
              { label: tUI('boundariesLabel'), text: regionObj.boundaries[uiLang] || regionObj.boundaries.en },
              { label: tUI('contentsLabel'), text: regionObj.contents[uiLang] || regionObj.contents.en },
              { label: tUI('spreadLabel'), text: regionObj.spread[uiLang] || regionObj.spread.en }
            ]);
            return;
          }
        }
        if (abdomenGridActive && activeAbdomenCellId && typeof ABDOMINAL_9_REGIONS !== 'undefined' && typeof showRegionInfoInSheet === 'function') {
          const cell = ABDOMINAL_9_REGIONS.find((c) => c.id === activeAbdomenCellId);
          if (cell) {
            const planesLabel = uiLang === 'ru' ? 'Плоскости и границы' : uiLang === 'ar' ? 'المستويات والحدود' : 'Anatomical Planes';
            const clinicalLabel = uiLang === 'ru' ? 'Клиническое значение' : uiLang === 'ar' ? 'الأهمية السريرية' : 'Clinical Relevance';
            showRegionInfoInSheet(cell.name[uiLang] || cell.name.en, [
              { label: planesLabel, text: cell.planes[uiLang] || cell.planes.en },
              { label: tUI('keyOrgansLabel'), text: cell.organs[uiLang] || cell.organs.en },
              { label: clinicalLabel, text: cell.clinical[uiLang] || cell.clinical.en }
            ]);
            return;
          }
        }
        if (typeof showFloatingInfoSheet === 'function') {
          showFloatingInfoSheet({ resetExpanded: false });
        }
      } catch (err) {
        console.warn('Failed to reopen region info sheet:', err);
      }
    });
  }
} catch (err) {
  console.warn('Floating pill init failed:', err);
}

try {
  const replayTourBtn = document.getElementById('replay-tour-btn');
  if (replayTourBtn) {
    replayTourBtn.addEventListener('click', () => {
      try {
        const themePanel = document.getElementById('theme-panel');
        const themeBtn = document.getElementById('theme-toggle-btn');
        if (themePanel && !themePanel.classList.contains('hidden')) {
          themePanel.classList.add('hidden');
          if (themeBtn) themeBtn.setAttribute('aria-expanded', 'false');
        }
        try {
          if (typeof WALKTHROUGH_SEEN_KEY !== 'undefined') {
            localStorage.removeItem(WALKTHROUGH_SEEN_KEY);
          }
        } catch {}
        if (typeof startWalkthrough === 'function') {
          startWalkthrough({ force: true });
        }
      } catch (err) {
        console.warn('Replay tour failed:', err);
      }
    });
  }
} catch (err) {
  console.warn('Replay tour init failed:', err);
}

const reportBugBtn = document.getElementById('report-bug-btn');
if (reportBugBtn) {
  reportBugBtn.addEventListener('click', () => {
    const regionLabel = Array.from(activeRegions).join(', ') || 'head_neck';
    const selLabel = selectedExploreKey ? (partsData[selectedExploreKey]?.answers?.en?.[0] || selectedExploreKey) : 'None';
    const deviceLabel = isMobileNarrow() ? `Mobile (${window.innerWidth}×${window.innerHeight})` : `Desktop (${window.innerWidth}×${window.innerHeight})`;
    const title = '[Bug] ';
    const body = [
      `**Context:** Region: \`${regionLabel}\` | Structure: \`${selLabel}\` | Language: \`${uiLang.toUpperCase()}\` | Device: \`${deviceLabel}\``,
      '',
      '**What happened:**',
      '',
      '**What you expected:**',
      '',
      '**Steps to reproduce:**',
      '1. '
    ].join('\n');
    const url = `${SUGGEST_EDIT_URL_BASE}?labels=bug&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  });
}

const suggestFeatureBtn = document.getElementById('suggest-feature-btn');
if (suggestFeatureBtn) {
  suggestFeatureBtn.addEventListener('click', () => {
    const title = '[Feature] ';
    const body = [
      '**Feature idea:**',
      '',
      '**How it would help your studying:**',
      ''
    ].join('\n');
    const url = `${SUGGEST_EDIT_URL_BASE}?labels=enhancement&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  });
}

window.addEventListener('resize', () => {
  const nowMobile = isMobileNarrow();
  if (nowMobile !== lastMobilePinScaleState) {
    lastMobilePinScaleState = nowMobile;
    if (appMode === 'explore' && selectedExploreKey) {
      rebuildPinsForSelectedBone();
    }
  }
}, { passive: true });

function clonePinRecord(val) {
  return val === undefined ? null : JSON.parse(JSON.stringify(val));
}

function captureEditSessionSnapshot(key) {
  if (!key) {
    editSessionSnapshot = null;
    return;
  }
  const pairKey = partsData[key]?.pair || null;
  const entries = {};
  entries[key] = clonePinRecord(savedPins[key]);
  if (pairKey) {
    entries[pairKey] = clonePinRecord(savedPins[pairKey]);
  }
  editSessionSnapshot = { key, pairKey, entries };
}

function cancelEditPins() {
  const snap = editSessionSnapshot;
  const targetKey = snap?.key || selectedExploreKey;
  if (snap?.entries) {
    Object.entries(snap.entries).forEach(([k, orig]) => {
      if (orig === null) {
        delete savedPins[k];
      } else {
        savedPins[k] = clonePinRecord(orig);
      }
    });
    localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(savedPins));
  }
  editSessionSnapshot = null;
  editPinsMode = false;
  rebuildPinsForSelectedBone();
  renderExploreCard(targetKey);
}

function toggleEditPins() {
  if (!selectedExploreKey) return;
  editPinsMode = !editPinsMode;
  if (editPinsMode) {
    captureEditSessionSnapshot(selectedExploreKey);
    if (pinDisplayMode === 'hide') {
      pinDisplayMode = 'labels';
      localStorage.setItem(PIN_MODE_STORAGE_KEY, pinDisplayMode);
    }
    const entry = partsData[selectedExploreKey];
    const isMuscle = getSystemIdForEntry(entry) === 'muscle';
    const flat = getBoneLandmarksFlat(selectedExploreKey);
    const pins = getEffectiveBonePins(selectedExploreKey);
    if (!activeLandmarkName || (!flat.some((l) => l.name === activeLandmarkName) && !pins[activeLandmarkName])) {
      const firstUnpinned = flat.find((l) => !pins[l.name]);
      activeLandmarkName = (firstUnpinned || flat[0])?.name || (isMuscle ? 'Origin' : null);
    }
    if (isMuscle && activeLandmarkName) {
      selectedMusclePinType = pins[activeLandmarkName]?.type || inferDefaultPinCategory(entry, activeLandmarkName, 'origin');
    }
    calibrationStatusMsg = activeLandmarkName
      ? `Click on the 3D surface to place "${activeLandmarkName}".`
      : 'Select a landmark, then click on the 3D surface.';
  } else {
    editSessionSnapshot = null;
  }
  rebuildPinsForSelectedBone();
  renderExploreCard(selectedExploreKey);
}

async function copyTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }
}

function formatCapitalized(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function setPointerFromEvent(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

function intersectUnclippedObjects(objects) {
  if (!objects || !objects.length) return [];
  const hits = raycaster.intersectObjects(objects, false);
  if (sliceAxis === 'off') return hits;
  return hits.filter((h) => slicePlane.distanceToPoint(h.point) >= 0);
}

const _raySphereTmp = new THREE.Sphere();
const _rayBoxTmp = new THREE.Box3();
const _rayHitPtTmp = new THREE.Vector3();
const _rayInvMatTmp = new THREE.Matrix4();
const _rayLocalTmp = new THREE.Ray();

function _isMeshRaycastEligible(m) {
  if (!m || !m.visible || !m.geometry) return false;
  const ud = m.userData;
  if (ud) {
    if (ud.isGhostShellMesh || ud.__isTempGhostGeo || ud.__isCourseAnchorDot || ud.nonInteractive) return false;
    if (ud.isFascia || ud.subtype === 'fascia') return false;
  }
  if (_budgetedGhostMat && m.material === _budgetedGhostMat) return false;
  if (hiddenByUserSet.has(m)) return false;
  const mName = m.name;
  if (mName) {
    if (hiddenKeys.has(mName)) return false;
    if (isWindowActive() && _budgetedContextActiveKeys.has(mName)) return false;
  }
  return true;
}

let _bvhModuleReady = false;
let _bvhAcceleratedRaycast = null;
let _bvhLoadStarted = false;
let _bvhIdleQueue = [];
let _bvhIdleScheduled = false;

async function initThreeMeshBvh() {
  if (_bvhLoadStarted) return _bvhModuleReady;
  _bvhLoadStarted = true;
  try {
    const mod = await import('https://unpkg.com/three-mesh-bvh@0.7.3/build/index.module.js');
    if (mod?.computeBoundsTree && mod?.disposeBoundsTree && mod?.acceleratedRaycast) {
      THREE.BufferGeometry.prototype.computeBoundsTree = mod.computeBoundsTree;
      THREE.BufferGeometry.prototype.disposeBoundsTree = mod.disposeBoundsTree;
      _bvhAcceleratedRaycast = mod.acceleratedRaycast;
      _bvhModuleReady = true;
      console.info('[BVH] three-mesh-bvh@0.7.3 loaded; lazy BVH raycasting enabled.');
      scheduleBvhIdleWarmup();
    }
  } catch (err) {
    console.warn('[BVH] Could not load three-mesh-bvh; falling back to vanilla THREE.Mesh.raycast.', err?.message || err);
  }
  return _bvhModuleReady;
}

function ensureMeshBvh(mesh) {
  if (!_bvhModuleReady || !mesh || !mesh.isMesh || !mesh.geometry) return false;
  const ud = mesh.userData;
  if (ud && (ud.isGhostShellMesh || ud.__isTempGhostGeo || ud.__isCourseAnchorDot || ud.nonInteractive || ud.isFascia || ud.subtype === 'fascia')) {
    return false;
  }
  const geom = mesh.geometry;
  if (!geom.attributes?.position || geom.attributes.position.count < 3) return false;
  if (!geom.boundsTree && typeof geom.computeBoundsTree === 'function') {
    try {
      geom.computeBoundsTree();
    } catch (_) {
      return false;
    }
  }
  if (geom.boundsTree && _bvhAcceleratedRaycast && mesh.raycast !== _bvhAcceleratedRaycast) {
    mesh.raycast = _bvhAcceleratedRaycast;
  }
  return Boolean(geom.boundsTree);
}

function scheduleBvhIdleWarmup() {
  if (!_bvhModuleReady || _bvhIdleScheduled || typeof meshMap === 'undefined' || !meshMap.size) return;
  if (!_bvhIdleQueue.length) {
    // Queue only pickable, non-ghost, non-helper meshes sorted largest-first for biggest ROI
    const pending = [];
    meshMap.forEach((m) => {
      if (!m || !m.geometry || m.geometry.boundsTree) return;
      if (!_isMeshRaycastEligible(m)) return;
      const g = m.geometry;
      const tris = g.index ? (g.index.count / 3) : ((g.attributes?.position?.count || 0) / 3);
      if (tris >= 400) pending.push({ mesh: m, tris });
    });
    pending.sort((a, b) => b.tris - a.tris);
    _bvhIdleQueue = pending.map((p) => p.mesh);
  }
  if (!_bvhIdleQueue.length) return;
  _bvhIdleScheduled = true;
  const runBatch = () => {
    _bvhIdleScheduled = false;
    const deadline = performance.now() + 6;
    let built = 0;
    while (_bvhIdleQueue.length > 0 && built < 4 && performance.now() < deadline) {
      const m = _bvhIdleQueue.shift();
      if (m && !m.geometry?.boundsTree && ensureMeshBvh(m)) built++;
    }
    if (_bvhIdleQueue.length > 0) {
      _bvhIdleScheduled = true;
      if (typeof requestIdleCallback === 'function') requestIdleCallback(runBatch, { timeout: 1200 });
      else setTimeout(runBatch, 80);
    }
  };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(runBatch, { timeout: 1200 });
  else setTimeout(runBatch, 80);
}

// Kick off non-blocking CDN import; falls back cleanly to vanilla THREE.Mesh.raycast if offline/blocked
initThreeMeshBvh();

let _lastHoverProf = null;
let _hoverPointerMoveCount = 0;

function raycastBoneHit(clientX, clientY, targetMeshes) {
  if (!targetMeshes || !targetMeshes.length) return null;
  const _rbT0 = performance.now();
  setPointerFromEvent(clientX, clientY);
  const ray = raycaster.ray;
  const rayOrigin = ray.origin;
  const hitsByNearDist = [];

  // 1. Pre-filter candidates using cheap world-space bounding sphere + local AABB ray intersection
  for (let i = 0; i < targetMeshes.length; i++) {
    const m = targetMeshes[i];
    if (!_isMeshRaycastEligible(m)) continue;
    const geom = m.geometry;
    if (!geom.boundingSphere) geom.computeBoundingSphere();
    if (geom.boundingSphere) {
      _raySphereTmp.copy(geom.boundingSphere).applyMatrix4(m.matrixWorld);
      if (!ray.intersectsSphere(_raySphereTmp)) continue;
    }
    let tNear = 0;
    if (!geom.boundingBox) geom.computeBoundingBox();
    if (geom.boundingBox) {
      _rayInvMatTmp.copy(m.matrixWorld).invert();
      _rayLocalTmp.copy(ray).applyMatrix4(_rayInvMatTmp);
      const boxHit = _rayLocalTmp.intersectBox(geom.boundingBox, _rayHitPtTmp);
      if (!boxHit) continue;
      boxHit.applyMatrix4(m.matrixWorld);
      tNear = rayOrigin.distanceToSquared(boxHit);
    }
    hitsByNearDist.push({ mesh: m, tNearSq: tNear });
  }

  if (!hitsByNearDist.length) {
    _lastHoverProf = {
      rawCandidates: targetMeshes.length,
      sphereAabbCandidates: 0,
      testedMeshes: 0,
      testedTriangles: 0,
      candidateTriangles: 0,
      bvhActive: false,
      rayMs: performance.now() - _rbT0
    };
    return null;
  }
  if (hitsByNearDist.length > 1) {
    hitsByNearDist.sort((a, b) => a.tNearSq - b.tNearSq);
  }

  let candidateTriangles = 0;
  for (let i = 0; i < hitsByNearDist.length; i++) {
    const g = hitsByNearDist[i].mesh.geometry;
    candidateTriangles += g.index ? (g.index.count / 3) : ((g.attributes?.position?.count || 0) / 3);
  }

  // 2. Hint-first check: test the previously hovered mesh first when it's in the hit set
  //    so raycaster.far shrinks immediately during continuous hover over the same structure.
  const prevFar = raycaster.far;
  const sliceActive = sliceAxis !== 'off';
  let bestHit = null;
  let bestDist = Infinity;
  let bestDistSq = Infinity;
  let testedMeshes = 0;
  let testedTriangles = 0;
  let hasBvh = false;
  const testCandidate = (mesh) => {
    testedMeshes++;
    const g = mesh.geometry;
    if (_bvhModuleReady && !g?.boundsTree) {
      ensureMeshBvh(mesh);
    }
    if (g?.boundsTree) {
      if (_bvhAcceleratedRaycast && mesh.raycast !== _bvhAcceleratedRaycast) {
        mesh.raycast = _bvhAcceleratedRaycast;
      }
      hasBvh = true;
    }
    testedTriangles += g.index ? (g.index.count / 3) : ((g.attributes?.position?.count || 0) / 3);
    const meshHits = raycaster.intersectObject(mesh, false);
    if (!meshHits.length) return;
    let hit = null;
    if (!sliceActive) {
      hit = meshHits[0];
    } else {
      for (let j = 0; j < meshHits.length; j++) {
        if (slicePlane.distanceToPoint(meshHits[j].point) >= 0) {
          hit = meshHits[j];
          break;
        }
      }
    }
    if (hit && hit.distance < bestDist) {
      bestHit = hit;
      bestDist = hit.distance;
      bestDistSq = bestDist * bestDist;
      raycaster.far = bestDist;
    }
  };
  try {
    let hintMesh = null;
    if (hoveredMesh && _isMeshRaycastEligible(hoveredMesh)) {
      for (let i = 0; i < hitsByNearDist.length; i++) {
        if (hitsByNearDist[i].mesh === hoveredMesh) {
          hintMesh = hoveredMesh;
          break;
        }
      }
    }
    if (hintMesh) testCandidate(hintMesh);
    for (let i = 0; i < hitsByNearDist.length; i++) {
      const entry = hitsByNearDist[i];
      if (entry.mesh === hintMesh) continue;
      if (bestHit && entry.tNearSq >= bestDistSq) break;
      testCandidate(entry.mesh);
    }
  } finally {
    raycaster.far = prevFar;
  }
  _lastHoverProf = {
    rawCandidates: targetMeshes.length,
    sphereAabbCandidates: hitsByNearDist.length,
    testedMeshes,
    testedTriangles: Math.round(testedTriangles),
    candidateTriangles: Math.round(candidateTriangles),
    bvhActive: hasBvh,
    rayMs: performance.now() - _rbT0
  };
  return bestHit;
}

function raycastExploreMesh(clientX, clientY) {
  if (isolatedKey && meshMap.has(isolatedKey)) {
    return raycastBoneHit(clientX, clientY, [meshMap.get(isolatedKey)]);
  }
  // When bones are ghosted (<=35% opacity), click through translucent bones onto deeper muscles/nerves/vessels first
  if (boneOpacity <= 0.35) {
    const softHit = raycastBoneHit(clientX, clientY, getVisibleSystemMeshes({ nonBoneOnly: true }));
    if (softHit) return softHit;
    return raycastBoneHit(clientX, clientY, getVisibleSystemMeshes({ boneOnly: true }));
  }
  return raycastBoneHit(clientX, clientY, getVisibleSystemMeshes());
}

function raycastPinHit(clientX, clientY) {
  if (pinDisplayMode === 'hide' || !activePinEntries.length) return null;
  setPointerFromEvent(clientX, clientY);
  const pinMeshes = activePinEntries.map((e) => e.mesh);
  const hits = intersectUnclippedObjects(pinMeshes);
  return hits.length > 0 ? hits[0].object.userData.landmarkName : null;
}

// Extracted to ./src/explore_card.js (zero circular imports, explicit context injection)
function renderExploreCard(key, options = {}) {
  return _renderExploreCardImpl(key, options, {
    exploreCard,
    exploreEmpty,
    partsData,
    meshMap,
    savedActions,
    layerVisibility,
    LANDMARK_CATEGORIES,
    PINS_STORAGE_KEY,
    SUGGEST_EDIT_URL_BASE,
    activeCourseTraceKey,
    langMode,
    uiLang,
    isolatedKey,
    selectedSubSurface,
    fadeOthersKey,
    editPinsMode,
    windowPulseTarget: _windowPulseTarget,
    pinDisplayMode,
    getShowNervesWhenIsolated: () => showNervesWhenIsolated,
    setShowNervesWhenIsolated: (v) => { showNervesWhenIsolated = v; },
    setSelectedExploreKey: (v) => { selectedExploreKey = v; },
    getSelectedMusclePinType: () => selectedMusclePinType,
    setSelectedMusclePinType: (v) => { selectedMusclePinType = v; },
    getActiveLandmarkName: () => activeLandmarkName,
    setActiveLandmarkName: (v) => { activeLandmarkName = v; },
    getCalibrationStatusMsg: () => calibrationStatusMsg,
    setCalibrationStatusMsg: (v) => { calibrationStatusMsg = v; },
    getMirrorToPair: () => mirrorToPair,
    setMirrorToPair: (v) => { mirrorToPair = v; },
    getActiveActionLabelEl: () => activeActionLabelEl,
    hideFloatingInfoSheet,
    showFloatingInfoSheet,
    onWalkthroughStructureSelected,
    clearCourseTrace,
    refreshExploreHighlights,
    getSystemIdForEntry,
    formatCapitalized,
    getDisplayName,
    getEffectiveBonePins,
    getCourseCranialNerveFamily,
    createBookmarkStarButton,
    resolveTtsLang,
    createSpeakButton,
    copyShareableViewLink,
    tUI,
    focusCameraOnBone,
    toggleFadeOthersSelected,
    toggleIsolateSelected,
    showAllAndResetExplore,
    toggleEditPins,
    stopHighlightPulse,
    isCourseTraceEligible,
    isWindowActive,
    toggleOpenWindowSelected,
    pulseHighlightMesh,
    toggleCourseTrace,
    setLayerVisibility,
    renderLayersPanel,
    setPinDisplayMode,
    getCourseLineageSteps,
    resolveLocalizedPartName,
    serializePinsForExport,
    copyTextToClipboard,
    savePinCoordinate,
    rebuildPinsForSelectedBone,
    inferDefaultPinCategory,
    selectLandmark,
    getEffectiveMuscleAction,
    saveMuscleAction,
    hasBilateralLandmarks,
    removePinCoordinate,
    getOppositeSideLandmarkName,
    clearBoneCustomPins,
    showToast,
    cancelEditPins,
    getLocalizedField,
    getLocalizedMuscleField,
    renderClinicalDetails,
    tLandmarkCategoryTitle,
    translateZAnatomyGroupAr,
    translateZAnatomyGroupRu,
    getCourseKeySide,
    getBoneLandmarksFlat,
    isPlaceholderPinName,
    formatPlacedPinName,
    onReRender: (k, opts) => renderExploreCard(k, opts)
  });
}

// 9. Keep Quiz Input Focused While Rotating / Zooming Canvas
function isSidebarFormControl(el) {
  if (!el || el === input || !sidebarEl.contains(el)) return false;
  return el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA';
}

function refocusQuizInputIfAppropriate() {
  if (appMode !== 'quiz') return;
  if (isSidebarFormControl(document.activeElement)) return;
  input.focus({ preventScroll: true });
}

renderer.domElement.addEventListener('mousedown', (e) => {
  if (appMode !== 'quiz') return;
  if (!isSidebarFormControl(document.activeElement)) {
    e.preventDefault();
  }
});

renderer.domElement.addEventListener('wheel', () => {
  if (appMode !== 'quiz') return;
  refocusQuizInputIfAppropriate();
}, { passive: true });

// Pointer Interactions (Hide Mode + Explore Mode + Quiz Find-on-Model + Quiz Input Refocus)
renderer.domElement.addEventListener('pointerdown', (e) => {
  activePointerIds.add(e.pointerId);
  if (activePointerIds.size > 1) {
    multiTouchGestureActive = true;
    pointerDownInfo = null;
    return;
  }
  if (appMode !== 'explore' && !hideMode && !(appMode === 'quiz' && quizInteractionMode === 'find')) return;
  pointerDownInfo = { x: e.clientX, y: e.clientY, button: e.button, pointerId: e.pointerId, pointerType: e.pointerType };
});

renderer.domElement.addEventListener('pointercancel', (e) => {
  activePointerIds.delete(e.pointerId);
  if (activePointerIds.size === 0) multiTouchGestureActive = false;
  if (pointerDownInfo && pointerDownInfo.pointerId === e.pointerId) {
    pointerDownInfo = null;
  }
});

let _hoverRafId = 0;
let _lastHoverRaycastMs = 0;
const _HOVER_THROTTLE_MS = 120;
let _pendingHoverX = 0;
let _pendingHoverY = 0;

function isSurgicalRegionGhostActive() {
  return Boolean(
    typeof activeSurgicalRegionId === 'string' &&
    activeSurgicalRegionId &&
    typeof surgicalViewMode === 'string' &&
    surgicalViewMode !== 'normal'
  );
}

function _applyHoverVisualStateChecked(mesh) {
  if (!mesh) return;
  const key = mesh.name || '';
  if (isSurgicalRegionGhostActive() && (!key || !isKeyPermittedByActiveRegion(key))) {
    return;
  }
  applyMeshVisualState(mesh);
}

function restoreMeshNonHoverState(key) {
  if (!key) return;
  const stripped = typeof stripBlenderSuffixes === 'function' ? stripBlenderSuffixes(key) : key;
  const mesh = meshMap.get(key) || (stripped !== key ? meshMap.get(stripped) : null);
  if (!mesh) return;
  if (isSurgicalRegionGhostActive() && !isKeyPermittedByActiveRegion(key)) {
    return;
  }
  _applyHoverVisualStateChecked(mesh);
}

function clearHover({ skipRender = false } = {}) {
  const prevMesh = hoveredMesh || (hoveredKey ? meshMap.get(hoveredKey) : null);
  const prevKey = prevMesh?.name || hoveredKey || '';
  hoveredKey = null;
  hoveredMesh = null;
  _lastHoverTipKey = null;
  if (prevMesh) {
    const blockedBySurgicalGhost = isSurgicalRegionGhostActive() && (!prevKey || !isKeyPermittedByActiveRegion(prevKey));
    if (!blockedBySurgicalGhost) {
      _applyHoverVisualStateChecked(prevMesh);
      if (!skipRender) requestRender();
    }
  }
}

function _getSurgicalRegionKeySide(k) {
  const entry = partsData[k];
  const raw = String(entry?.side || '').toLowerCase();
  if (raw === 'left' || raw === 'right') return raw;
  const s = String(k || '').toLowerCase();
  if (/\.(l|left)$/.test(s) || /\bleft\b/.test(s) || /\bsinist(er|ra|rum)\b/.test(s)) return 'left';
  if (/\.(r|right)$/.test(s) || /\bright\b/.test(s) || /\bdext(er|ra|rum)\b/.test(s)) return 'right';
  return 'midline';
}

function isKeyPermittedByActiveRegion(key) {
  if (!key) return false;
  if (!(typeof activeSurgicalRegionId === 'string' && activeSurgicalRegionId && activeSurgicalRegionKeys && activeSurgicalRegionKeys.size > 0)) {
    return true;
  }
  const rawKey = String(key);
  const stripped = typeof stripBlenderSuffixes === 'function' ? stripBlenderSuffixes(rawKey) : rawKey;
  const mesh = meshMap.get(rawKey) || (stripped !== rawKey ? meshMap.get(stripped) : null);
  if (!mesh || !mesh.visible || mesh.userData?.isGhostShellMesh) return false;
  if (hiddenByUserSet.has(mesh) || hiddenKeys.has(rawKey) || (mesh.name && hiddenKeys.has(mesh.name))) return false;
  if (_budgetedGhostMat && mesh.material === _budgetedGhostMat) return false;
  if (surgicalViewMode === 'normal') return true;

  // Build candidate keys covering raw, Blender-stripped, mesh name, and valid parent/mirror keys
  const candidates = new Set([rawKey]);
  if (stripped) candidates.add(stripped);
  if (mesh.name) {
    candidates.add(mesh.name);
    const meshStripped = typeof stripBlenderSuffixes === 'function' ? stripBlenderSuffixes(mesh.name) : mesh.name;
    if (meshStripped) candidates.add(meshStripped);
  }
  let parent = mesh.parent;
  while (parent && parent !== skullModels && parent !== skullRoot && parent !== scene) {
    if (parent.name && meshMap.has(parent.name)) {
      candidates.add(parent.name);
      const pStripped = typeof stripBlenderSuffixes === 'function' ? stripBlenderSuffixes(parent.name) : parent.name;
      if (pStripped) candidates.add(pStripped);
      break;
    }
    parent = parent.parent;
  }
  // Only expand pair/bilateral mirror keys when viewing both sides (or matching active region side)
  if (surgicalRegionSide === 'both') {
    for (const c of Array.from(candidates)) {
      const pairKey = partsData[c]?.pair;
      if (pairKey) candidates.add(pairKey);
    }
  } else {
    const meshSide = _getSurgicalRegionKeySide(mesh.name || rawKey);
    if (meshSide !== 'midline' && meshSide !== surgicalRegionSide) {
      // Strictly reject opposite-side mirror/bilateral meshes unless explicitly present in the active set
      const explicitHit = activeSurgicalRegionKeys.has(rawKey) ||
        (mesh.name && activeSurgicalRegionKeys.has(mesh.name)) ||
        Boolean(activeSurgicalRegionBoneKeys && (activeSurgicalRegionBoneKeys.has(rawKey) || (mesh.name && activeSurgicalRegionBoneKeys.has(mesh.name)))) ||
        Boolean(surgicalIsolateNerves && activeSurgicalNerveKeys && (activeSurgicalNerveKeys.has(rawKey) || (mesh.name && activeSurgicalNerveKeys.has(mesh.name)))) ||
        Boolean(surgicalIsolateVessels && activeSurgicalVesselKeys && (activeSurgicalVesselKeys.has(rawKey) || (mesh.name && activeSurgicalVesselKeys.has(mesh.name))));
      if (!explicitHit) return false;
    }
  }

  let isNerveKey = false;
  let isVesselKey = false;
  let isBone = false;
  let isPrimary = false;
  for (const c of candidates) {
    if (activeSurgicalNerveKeys && activeSurgicalNerveKeys.has(c)) isNerveKey = true;
    if (activeSurgicalVesselKeys && activeSurgicalVesselKeys.has(c)) isVesselKey = true;
    if (activeSurgicalRegionBoneKeys && activeSurgicalRegionBoneKeys.has(c)) isBone = true;
    if (activeSurgicalRegionKeys.has(c)) isPrimary = true;
  }
  if (!surgicalIsolateNerves && isNerveKey) return false;
  if (!surgicalIsolateVessels && isVesselKey) return false;
  return isBone || isPrimary || (surgicalIsolateNerves && isNerveKey) || (surgicalIsolateVessels && isVesselKey);
}

function setHoveredKey(nextKey) {
  const normalized = (nextKey && isKeyPermittedByActiveRegion(nextKey)) ? nextKey : null;
  const stripped = normalized && typeof stripBlenderSuffixes === 'function' ? stripBlenderSuffixes(normalized) : normalized;
  const nextMesh = normalized ? (meshMap.get(normalized) || (stripped !== normalized ? meshMap.get(stripped) : null) || null) : null;
  if (normalized === hoveredKey && nextMesh === hoveredMesh) return;
  const prevMesh = hoveredMesh || (hoveredKey ? meshMap.get(hoveredKey) : null);
  const prevKey = prevMesh?.name || hoveredKey || '';
  hoveredKey = normalized;
  hoveredMesh = nextMesh;
  if (prevMesh) {
    const blockedBySurgicalGhost = isSurgicalRegionGhostActive() && (!prevKey || !isKeyPermittedByActiveRegion(prevKey));
    if (!blockedBySurgicalGhost) {
      _applyHoverVisualStateChecked(prevMesh);
    }
  }
  if (hoveredMesh && hoveredMesh !== prevMesh) {
    _applyHoverVisualStateChecked(hoveredMesh);
  }
  requestRender();
}

let _lastHoverTipKey = null;
let _lastHoverPerfLogMs = 0;

function runHoverRaycast(clientX, clientY) {
  if (_isRunningHoverRaycast) return;
  if (_isOrbiting || _isPointerButtonDown) return;
  if (_camTransition || cameraLerpGoal || targetLerpGoal) return;
  if (appMode !== 'explore' && !hideMode) return;
  const now = performance.now();
  const adaptiveThrottle = meshMap.size > 1200 ? 200 : _HOVER_THROTTLE_MS;
  if (now - _lastHoverRaycastMs < adaptiveThrottle) return;

  // Skip redundant raycast when pointer pixel/NDC delta is negligible and camera matrix hasn't changed
  const camSig = getCameraMatrixSignature(camera);
  const movedPx = Math.hypot(clientX - _lastHoverRaycastX, clientY - _lastHoverRaycastY);
  const ndcDx = (clientX - _lastHoverRaycastX) * 2 / (_cachedVpW || window.innerWidth || 1);
  const ndcDy = (clientY - _lastHoverRaycastY) * 2 / (_cachedVpH || window.innerHeight || 1);
  if ((movedPx < 2 || Math.hypot(ndcDx, ndcDy) < 0.0025) && camSig === _lastHoverCamSig) return;

  _lastHoverRaycastMs = now;
  _lastHoverRaycastX = clientX;
  _lastHoverRaycastY = clientY;
  _lastHoverCamSig = camSig;
  _isRunningHoverRaycast = true;
  try {
    if (hideMode) {
      const candidates = getVisibleSystemMeshes();
      const hit = raycastBoneHit(clientX, clientY, candidates);
      const resolved = hit ? resolveAnatomicalTarget(hit.object) : { key: null };
      const hitKey = (resolved.key && !hiddenKeys.has(resolved.key) && isKeyPermittedByActiveRegion(resolved.key)) ? resolved.key : null;
      if (hitKey !== hoveredKey) {
        renderer.domElement.style.cursor = hitKey ? 'crosshair' : '';
        setHoveredKey(hitKey);
      }
      if (hitKey !== _lastHoverTipKey) {
        _lastHoverTipKey = hitKey;
        const hoverLabel = hitKey ? `Hide: ${formatCapitalized(getDisplayName(hitKey))}` : null;
        updateHoverTooltip(clientX, clientY, hoverLabel);
      } else if (hitKey && hoverTooltipEl && !hoverTooltipEl.classList.contains('hidden')) {
        hoverTooltipEl.style.left = `${Math.min(window.innerWidth - 180, clientX + 14)}px`;
        hoverTooltipEl.style.top = `${Math.max(12, clientY - 10)}px`;
      }
      return;
    }

    if (editPinsMode && selectedExploreKey && meshMap.has(selectedExploreKey)) {
      const hit = raycastBoneHit(clientX, clientY, [meshMap.get(selectedExploreKey)]);
      if (_lastHoverTipKey !== null) {
        _lastHoverTipKey = null;
        updateHoverTooltip(0, 0, null);
      }
      renderer.domElement.style.cursor = hit ? 'crosshair' : '';
      return;
    }

    // Hovering a 3D pin dot (shows tooltip in Dots Only mode and highlights the dot)
    const pinHit = raycastPinHit(clientX, clientY);
    if (pinHit !== hoveredPinName) {
      hoveredPinName = pinHit;
      updateActivePinVisuals();
    }
    if (pinHit) {
      if (pinDisplayMode !== 'labels') {
        const pinTipKey = `__pin__:${pinHit}`;
        if (_lastHoverTipKey !== pinTipKey) {
          _lastHoverTipKey = pinTipKey;
          const pinTip = getLocalizedLandmarkDisplayName(partsData[selectedExploreKey], pinHit);
          updateHoverTooltip(clientX, clientY, pinTip);
        }
      } else if (_lastHoverTipKey !== null) {
        _lastHoverTipKey = null;
        updateHoverTooltip(0, 0, null);
      }
      renderer.domElement.style.cursor = 'pointer';
      return;
    }

    // Hovering visible meshes across enabled system layers (strictly respecting active region filter)
    const _hpT0 = performance.now();
    const hit = raycastExploreMesh(clientX, clientY);
    const _hpTRay = performance.now();
    const resolved = hit ? resolveAnatomicalTarget(hit.object) : { key: null, subSurface: null };
    const hitKey = (resolved.key && isKeyPermittedByActiveRegion(resolved.key)) ? resolved.key : null;
    if (hitKey !== hoveredKey) {
      renderer.domElement.style.cursor = hitKey ? 'pointer' : '';
      setHoveredKey(hitKey);
    }
    const _hpTState = performance.now();
    const shouldSuppressTip = Boolean(hitKey && hitKey === selectedExploreKey);
    const nextTipKey = (hitKey && !shouldSuppressTip) ? hitKey : null;
    if (nextTipKey !== _lastHoverTipKey) {
      _lastHoverTipKey = nextTipKey;
      const hoverLabel = nextTipKey ? formatCapitalized(getDisplayName(nextTipKey)) : null;
      updateHoverTooltip(clientX, clientY, hoverLabel);
    } else if (nextTipKey && hoverTooltipEl && !hoverTooltipEl.classList.contains('hidden')) {
      hoverTooltipEl.style.left = `${Math.min(window.innerWidth - 180, clientX + 14)}px`;
      hoverTooltipEl.style.top = `${Math.max(12, clientY - 10)}px`;
    }
    const _hpTEnd = performance.now();
    if (_hpTEnd - _lastHoverPerfLogMs >= 500) {
      _lastHoverPerfLogMs = _hpTEnd;
      const hasGhost = Boolean(tempGhostBodyGroup && tempGhostBodyGroup.visible);
      const hasClip = Boolean(sliceAxis !== 'off' || (surgicalClippedMaterials && surgicalClippedMaterials.size > 0));
      const mode = hasGhost && hasClip ? 'ghost+clip' : hasGhost ? 'ghost' : hasClip ? 'clip' : 'normal';
      console.log('[HoverProf]', {
        mode,
        hit: hitKey || null,
        pointerMoves: _hoverPointerMoveCount,
        rawCandidates: _lastHoverProf?.rawCandidates ?? 0,
        sphereAabbCandidates: _lastHoverProf?.sphereAabbCandidates ?? 0,
        testedMeshes: _lastHoverProf?.testedMeshes ?? 0,
        testedTriangles: _lastHoverProf?.testedTriangles ?? 0,
        candidateTriangles: _lastHoverProf?.candidateTriangles ?? 0,
        bvhActive: Boolean(_lastHoverProf?.bvhActive),
        bvhLoaded: _bvhModuleReady,
        fallback: _lastHoverProf?.bvhActive ? 'none' : (_bvhModuleReady ? 'bvh-warming' : 'vanilla-Three.Mesh.raycast'),
        raycastMs: Number((_hpTRay - _hpT0).toFixed(2)),
        setHoveredKeyMs: Number((_hpTState - _hpTRay).toFixed(2)),
        tooltipMs: Number((_hpTEnd - _hpTState).toFixed(2))
      });
      _hoverPointerMoveCount = 0;
    }
  } finally {
    _isRunningHoverRaycast = false;
  }
}

renderer.domElement.addEventListener('pointermove', (e) => {
  // Always record latest pointer position so post-orbit settle restores hover immediately
  if (e.pointerType !== 'touch' && e.target === renderer.domElement) {
    _pointerInsideCanvas = true;
    _lastPointerClientX = e.clientX;
    _lastPointerClientY = e.clientY;
    _hoverPointerMoveCount++;
  }
  // Skip continuous hover raycasting on touch-only input, while actively orbiting/dragging, or over UI overlays
  if (e.pointerType === 'touch' || _isOrbiting || _isPointerButtonDown || e.target !== renderer.domElement) return;
  if (_camTransition || cameraLerpGoal || targetLerpGoal) return;
  if (appMode !== 'explore' && !hideMode) return;

  if (e.buttons !== 0) {
    if (_hoverRafId) {
      cancelAnimationFrame(_hoverRafId);
      _hoverRafId = 0;
    }
    if (hoveredKey || hoveredMesh || hoveredPinName) {
      clearHover();
      hoveredPinName = null;
      updateActivePinVisuals();
    }
    if (_lastHoverTipKey !== null) {
      _lastHoverTipKey = null;
      updateHoverTooltip(0, 0, null);
    }
    renderer.domElement.style.cursor = 'grabbing';
    return;
  }

  queueHoverRaycast(e.clientX, e.clientY);
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const wasMultiTouch = multiTouchGestureActive || activePointerIds.size > 1;
  activePointerIds.delete(e.pointerId);
  if (activePointerIds.size === 0) multiTouchGestureActive = false;

  const isTapForPointer = (down) => {
    if (wasMultiTouch || !down || down.pointerId !== e.pointerId) return false;
    if (e.pointerType === 'mouse' && (down.button !== 0 || e.button !== 0)) return false;
    return Math.hypot(e.clientX - down.x, e.clientY - down.y) <= TAP_DRAG_THRESHOLD_PX;
  };

  if (hideMode) {
    const down = pointerDownInfo;
    pointerDownInfo = null;
    if (isTapForPointer(down)) {
      const hit = raycastBoneHit(e.clientX, e.clientY, getVisibleSystemMeshes());
      if (hit) {
        const { key: resolvedKey } = resolveAnatomicalTarget(hit.object);
        if (resolvedKey) hideMeshByKey(resolvedKey);
      }
      if (appMode === 'quiz') {
        requestAnimationFrame(refocusQuizInputIfAppropriate);
      }
      return;
    }
    if (appMode === 'quiz') {
      requestAnimationFrame(refocusQuizInputIfAppropriate);
    }
    return;
  }

  if (appMode === 'quiz') {
    if (quizInteractionMode === 'find' && activeExtraQuizMode && currentExtraQuestion && !currentExtraQuestion._answered) {
      const down = pointerDownInfo;
      pointerDownInfo = null;
      if (isTapForPointer(down)) {
        const hit = raycastBoneHit(e.clientX, e.clientY, getVisibleSystemMeshes());
        if (hit) {
          const { key: clickedKey } = resolveAnatomicalTarget(hit.object);
          const qKey = currentExtraQuestion.key;
          const isBilateralMatch = Boolean(
            clickedKey &&
            qKey &&
            normalizeBilateralQuizKey(clickedKey) &&
            normalizeBilateralQuizKey(clickedKey) === normalizeBilateralQuizKey(qKey)
          );
          const isPairedTarget = Boolean(
            (qKey && partsData[qKey]?.pair && partsData[qKey].pair === clickedKey) ||
            isBilateralMatch
          );
          if (clickedKey === qKey || isPairedTarget) {
            selectedExploreKeys.clear();
            selectedExploreKeys.add(clickedKey);
            selectedExploreKey = clickedKey;
            const matchedMesh = meshMap.get(clickedKey);
            if (matchedMesh) applyMeshVisualState(matchedMesh);
            if (typeof currentExtraQuestion._resolveFindAnswer === 'function') {
              currentExtraQuestion._resolveFindAnswer(true);
            }
          } else {
            const extraFb = document.getElementById('extra-quiz-feedback');
            const clickedName = formatCapitalized(stripSideFromQuizText(getDisplayName(clickedKey) || clickedKey || 'that structure'));
            const msg = `That was ${clickedName} — keep looking!`;
            if (extraFb) extraFb.textContent = msg;
            if (feedback) {
              feedback.textContent = msg;
              feedback.className = 'wrong';
            }
            recordAttempt(qKey, false, qKey);
          }
        }
        return;
      }
      return;
    }
    if (quizInteractionMode === 'find' && targetItem && !isTransitioning && !isRevealed) {
      const down = pointerDownInfo;
      pointerDownInfo = null;
      if (isTapForPointer(down)) {
        const hit = raycastBoneHit(e.clientX, e.clientY, getVisibleSystemMeshes());
        if (hit) {
            const { key: clickedKey } = resolveAnatomicalTarget(hit.object);
            const isBilateralMatch = Boolean(
              clickedKey &&
              targetItem.key &&
              normalizeBilateralQuizKey(clickedKey) &&
              normalizeBilateralQuizKey(clickedKey) === normalizeBilateralQuizKey(targetItem.key)
            );
            const isPairedTarget = Boolean(
              (partsData[targetItem.key]?.pair && partsData[targetItem.key].pair === clickedKey) ||
              isBilateralMatch
            );
            if (targetItem.kind === 'organ') {
              if (clickedKey === targetItem.key || isPairedTarget) {
                selectedExploreKeys.clear();
                selectedExploreKeys.add(clickedKey);
                selectedExploreKey = clickedKey;
                const matchedMesh = meshMap.get(clickedKey);
                if (matchedMesh) applyMeshVisualState(matchedMesh);
                handleCorrect(`Correct! (${getDisplayNameForItem(targetItem)})`, 'correct', 700);
              } else {
                recordWrongGuess(targetItem);
                const clickedName = formatCapitalized(stripSideFromQuizText(getDisplayName(clickedKey) || clickedKey || 'that structure'));
                feedback.textContent = `That was ${clickedName} — keep looking!`;
                feedback.className = 'wrong';
              }
            } else if (targetItem.kind === 'pin') {
              const matchedKey = isPairedTarget ? clickedKey : targetItem.key;
              const targetMesh = meshMap.get(matchedKey);
              const pinRec = getEffectiveBonePins(matchedKey)[targetItem.pinName];
              let hitPin = false;
              if ((clickedKey === targetItem.key || isPairedTarget) && targetMesh && pinRec?.pos) {
                const pinWorld = targetMesh.localToWorld(new THREE.Vector3(...pinRec.pos));
                hitPin = hit.point.distanceTo(pinWorld) < 0.25;
              }
              if (hitPin) {
                handleCorrect(`${tUI('quizCorrectPrefix')} (${getDisplayNameForItem(targetItem)})`, 'correct', 700);
              } else {
                recordWrongGuess(targetItem);
                const clickedName = formatCapitalized(stripSideFromQuizText(getDisplayName(clickedKey) || clickedKey || 'that area'));
                const localizedPin = getLocalizedLandmarkName(targetItem.key, targetItem.pinName);
                feedback.textContent = (clickedKey === targetItem.key || isPairedTarget)
                  ? `Correct bone (${clickedName}), but click closer to ${localizedPin}!`
                  : `That was ${clickedName} — try again!`;
                feedback.className = 'wrong';
              }
            }
          }
          return;
      }
      return;
    }
    // Clicking onto the 3D canvas while a quiz is active (outside Find on Model)
    // minimizes the floating quiz card into the slim side tab without ending the quiz.
    const downQuizTap = pointerDownInfo;
    pointerDownInfo = null;
    if (quizSessionActive && isTapForPointer(downQuizTap)) {
      minimizeQuizPanel();
      return;
    }
    // Re-focus quiz input after drag/click on canvas (including touch/pen)
    requestAnimationFrame(refocusQuizInputIfAppropriate);
    return;
  }

  if (appMode !== 'explore') return;
  const down = pointerDownInfo;
  pointerDownInfo = null;
  if (!isTapForPointer(down)) {
    renderer.domElement.style.cursor = '';
    return;
  }

  // Calibration Mode: capture exact local (x, y, z) on the selected bone surface
  if (editPinsMode && selectedExploreKey && meshMap.has(selectedExploreKey)) {
    const boneMesh = meshMap.get(selectedExploreKey);
    const hit = raycastBoneHit(e.clientX, e.clientY, [boneMesh]);
    if (!hit) return;

    const selectEl = document.getElementById('pin-landmark-select');
    const targetLandmark = (selectEl && selectEl.value) || activeLandmarkName;
    if (!targetLandmark) return;

    const localPt = boneMesh.worldToLocal(hit.point.clone());
    const coords = [
      roundPinCoord(localPt.x),
      roundPinCoord(localPt.y),
      roundPinCoord(localPt.z)
    ];

    const entry = partsData[selectedExploreKey];
    const isMuscle = getSystemIdForEntry(entry) === 'muscle';
    const pinType = isMuscle ? selectedMusclePinType : null;

    activeLandmarkName = targetLandmark;
    savePinCoordinate(selectedExploreKey, targetLandmark, coords, pinType);

    const pairKey = entry?.pair;
    const oppositeSelfLandmark = !pairKey && mirrorToPair ? getOppositeSideLandmarkName(targetLandmark) : null;
    if (pairKey && mirrorToPair && partsData[pairKey] && meshMap.has(pairKey)) {
      const mirroredCoords = computeMirroredPinCoordinate(selectedExploreKey, pairKey, localPt);
      if (mirroredCoords) {
        savePinCoordinate(pairKey, targetLandmark, mirroredCoords, pinType);
        if (isMuscle && savedActions[selectedExploreKey]) {
          saveMuscleAction(pairKey, savedActions[selectedExploreKey]);
        }
        const pairName = formatCapitalized(partsData[pairKey].answers?.en?.[0] || pairKey);
        const typeTag = pinType ? ` (${pinType})` : '';
        calibrationStatusMsg = `Saved "${targetLandmark}"${typeTag}: [${coords.join(', ')}] & mirrored to ${pairName}: [${mirroredCoords.join(', ')}]`;
      } else {
        calibrationStatusMsg = `Saved "${targetLandmark}": [${coords.join(', ')}]`;
      }
    } else if (oppositeSelfLandmark) {
      const selfMirrored = computeSelfMirroredPinCoordinate(selectedExploreKey, localPt);
      if (selfMirrored) {
        savePinCoordinate(selectedExploreKey, oppositeSelfLandmark, selfMirrored, pinType);
        calibrationStatusMsg = `Saved "${targetLandmark}": [${coords.join(', ')}] & mirrored "${oppositeSelfLandmark}": [${selfMirrored.join(', ')}]`;
      } else {
        calibrationStatusMsg = `Saved "${targetLandmark}": [${coords.join(', ')}]`;
      }
    } else {
      const typeTag = pinType ? ` (${pinType})` : '';
      calibrationStatusMsg = `Saved "${targetLandmark}"${typeTag}: [${coords.join(', ')}]`;
    }

    rebuildPinsForSelectedBone();
    renderExploreCard(selectedExploreKey);
    return;
  }

  // Direct click on a 3D landmark pin dot
  const pinName = raycastPinHit(e.clientX, e.clientY);
  if (pinName) {
    selectLandmark(pinName, { scrollSidebar: true });
    return;
  }

  // When isolated or during an active innervation reveal, keep the state locked on background clicks
  if (isolatedKey || (typeof extraQuizInnervationRevealActive !== 'undefined' && extraQuizInnervationRevealActive)) return;

  const hit = raycastExploreMesh(e.clientX, e.clientY);
  const resolved = hit ? resolveAnatomicalTarget(hit.object) : { key: null, subSurface: null };
  const hitKey = resolved.key;
  const isMultiTap = multiSelectMode || e.ctrlKey || e.metaKey || e.shiftKey;

  if (isMultiTap) {
    if (hitKey) {
      if (selectedExploreKeys.has(hitKey)) {
        selectedExploreKeys.delete(hitKey);
        if (selectedExploreKey === hitKey) {
          const remaining = Array.from(selectedExploreKeys);
          selectedExploreKey = remaining.length > 0 ? remaining[remaining.length - 1] : null;
          activeLandmarkName = null;
          editPinsMode = false;
        }
      } else {
        selectedExploreKeys.add(hitKey);
        selectedExploreKey = hitKey;
        selectedSubSurface = resolved.subSurface;
        activeLandmarkName = null;
        editPinsMode = false;
      }
    }
    const safeHoverKey = (hitKey && isKeyPermittedByActiveRegion(hitKey)) ? hitKey : null;
    hoveredKey = safeHoverKey;
    hoveredMesh = safeHoverKey ? (meshMap.get(safeHoverKey) || null) : null;
    renderer.domElement.style.cursor = safeHoverKey ? 'pointer' : '';
    refreshExploreHighlights();
    rebuildPinsForSelectedBone();
    updateMultiSelectUI();
    renderExploreCard(selectedExploreKey);
  } else {
    selectExploreStructure(hitKey, { subSurface: resolved.subSurface });
  }
});

// 10. Language Mode Helpers (Quiz Mode)
function getAcceptedAnswers(key) {
  const entry = partsData[key];
  if (!entry) return [];
  const en = entry.answers?.en || [];
  const la = entry.answers?.la || [];
  if ((langMode === 'ar' || (langMode === 'both' && uiLang === 'ar')) && entry.nameAr) {
    const arUnsided = entry.nameAr
      .replace(/\s+\b(?:الأيمن|الأيسر|اليمنى|اليسرى|أيمن|أيسر|يمنى|يسرى)\b/g, '')
      .trim();
    return Array.from(new Set([entry.nameAr, arUnsided, ...la, ...en].filter(Boolean)));
  }
  if ((langMode === 'ru' || (langMode === 'both' && uiLang === 'ru')) && entry.nameRu) {
    const ruUnsided = entry.nameRu
      .replace(/\b(?:правая|левая|правое|левое|правой|левой)\b\s+/gi, '')
      .replace(/\s+\b(?:справа|слева)\b/gi, '')
      .trim();
    return Array.from(new Set([entry.nameRu, ruUnsided, ...la, ...en].filter(Boolean)));
  }
  if (langMode === 'en') return en;
  if (langMode === 'la') return la;
  return [...en, ...la];
}

// normalizeLookupKeyForL10n extracted to ./src/i18n.js

function resolveLocalizedPartName(key, entry, lang) {
  if (typeof lookupCanonicalTaName === 'function') {
    const canonicalHit = lookupCanonicalTaName(key, lang)
      || (entry?.answers?.en?.[0] ? lookupCanonicalTaName(entry.answers.en[0], lang) : '');
    if (canonicalHit) return canonicalHit;
  }
  const rawSource = entry?.answers?.en?.[0] || key || '';
  const cleaned = normalizeLookupKeyForL10n(rawSource);
  if (lang === 'ar') {
    if (entry?.nameAr) return entry.nameAr;
    if (entry?.name_ar) return entry.name_ar;
    if (entry?.ar) return entry.ar;
    if (entry?._resolvedAr) return entry._resolvedAr;
    const { base, side } = (typeof parseSideFromAncestorName === 'function')
      ? parseSideFromAncestorName(cleaned)
      : { base: cleaned, side: null };
    const keySide = !side && typeof getCourseKeySide === 'function'
      ? (() => { const s = getCourseKeySide(key); return s === 'left' || s === 'right' ? s : null; })()
      : side;
    const normBase = normalizeLookupKeyForL10n(base);
    let found = '';
    if (!found && typeof lookupLocalizedNameInPartsData === 'function') {
      found = lookupLocalizedNameInPartsData(normBase, keySide, 'ar');
    }
    if (!found && typeof translateZAnatomyGroupAr === 'function') {
      found = translateZAnatomyGroupAr(cleaned) || translateZAnatomyGroupAr(normBase);
      if (found && keySide && typeof applyArabicSidePrefix === 'function') {
        found = applyArabicSidePrefix(found, keySide);
      }
    }
    if (!found && typeof inferArabicNameFromEn === 'function') {
      found = inferArabicNameFromEn(normBase, keySide, entry?.system, entry?.subtype);
    }
    if (found && entry) entry._resolvedAr = found;
    return found || '';
  }
  if (lang === 'ru') {
    if (entry?.nameRu) return entry.nameRu;
    if (entry?.name_ru) return entry.name_ru;
    if (entry?.ru) return entry.ru;
    if (entry?._resolvedRu) return entry._resolvedRu;
    const { base, side } = (typeof parseSideFromAncestorName === 'function')
      ? parseSideFromAncestorName(cleaned)
      : { base: cleaned, side: null };
    const keySide = !side && typeof getCourseKeySide === 'function'
      ? (() => { const s = getCourseKeySide(key); return s === 'left' || s === 'right' ? s : null; })()
      : side;
    const normBase = normalizeLookupKeyForL10n(base);
    let found = '';
    if (!found && typeof lookupLocalizedNameInPartsData === 'function') {
      found = lookupLocalizedNameInPartsData(normBase, keySide, 'ru');
    }
    if (!found && typeof translateZAnatomyGroupRu === 'function') {
      found = translateZAnatomyGroupRu(cleaned) || translateZAnatomyGroupRu(normBase);
      if (found && keySide && typeof applyRussianSidePrefix === 'function') {
        found = applyRussianSidePrefix(found, keySide);
      }
    }
    if (!found && typeof inferRussianNameFromEn === 'function') {
      found = inferRussianNameFromEn(normBase, keySide);
    }
    if (found && entry) entry._resolvedRu = found;
    return found || '';
  }
  if (lang === 'es') {
    if (entry?.nameEs) return entry.nameEs;
    if (entry?.name_es) return entry.name_es;
    if (entry?.es) return entry.es;
    if (entry?.answers?.es?.[0]) return entry.answers.es[0];
    if (entry?._resolvedEs) return entry._resolvedEs;
    const { base, side } = (typeof parseSideFromAncestorName === 'function')
      ? parseSideFromAncestorName(cleaned)
      : { base: cleaned, side: null };
    const keySide = !side && typeof getCourseKeySide === 'function'
      ? (() => { const s = getCourseKeySide(key); return s === 'left' || s === 'right' ? s : null; })()
      : side;
    const normBase = normalizeLookupKeyForL10n(base);
    let found = '';
    if (!found && typeof lookupLocalizedNameInPartsData === 'function') {
      found = lookupLocalizedNameInPartsData(normBase, keySide, 'es');
    }
    if (!found && typeof inferSpanishNameFromEn === 'function') {
      found = inferSpanishNameFromEn(normBase, keySide);
    }
    if (found && entry) entry._resolvedEs = found;
    return found || '';
  }
  return '';
}

function getDisplayName(key) {
  const entry = partsData[key];
  const enPrimary = entry?.answers?.en?.[0] || key;
  const laPrimary = entry?.answers?.la?.[0] || enPrimary;
  if (langMode === 'ar') return resolveLocalizedPartName(key, entry, 'ar') || enPrimary;
  if (langMode === 'ru') return resolveLocalizedPartName(key, entry, 'ru') || enPrimary;
  if (langMode === 'es') return resolveLocalizedPartName(key, entry, 'es') || enPrimary;
  if (langMode === 'la') return laPrimary;
  if (langMode === 'en') return enPrimary;
  if (uiLang === 'ar') return resolveLocalizedPartName(key, entry, 'ar') || enPrimary;
  if (uiLang === 'ru') return resolveLocalizedPartName(key, entry, 'ru') || enPrimary;
  if (uiLang === 'es') return resolveLocalizedPartName(key, entry, 'es') || enPrimary;
  return enPrimary.toLowerCase() === laPrimary.toLowerCase()
    ? enPrimary
    : `${enPrimary} (${laPrimary})`;
}

function toggleFlaggedItem(key) {
  if (!key) return;
  if (flaggedItems[key]) {
    delete flaggedItems[key];
  } else {
    flaggedItems[key] = true;
  }
  localStorage.setItem(FLAGGED_ITEMS_STORAGE_KEY, JSON.stringify(flaggedItems));
  updateFlaggedUI();
}

function createBookmarkStarButton(key) {
  const btn = document.createElement('button');
  btn.type = 'button';
  const isFlagged = Boolean(flaggedItems[key]);
  btn.className = `star-btn${isFlagged ? ' active' : ''}`;
  btn.textContent = isFlagged ? '★' : '☆';
  btn.title = isFlagged ? 'Remove bookmark' : 'Bookmark for Flagged Only quiz deck';
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleFlaggedItem(key);
    const nowFlagged = Boolean(flaggedItems[key]);
    btn.classList.toggle('active', nowFlagged);
    btn.textContent = nowFlagged ? '★' : '☆';
    btn.title = nowFlagged ? 'Remove bookmark' : 'Bookmark for Flagged Only quiz deck';
  });
  return btn;
}

function renderClinicalDetails(clinicalText) {
  if (!clinicalText) return null;
  const details = document.createElement('details');
  details.className = 'clinical-details';
  const summary = document.createElement('summary');
  summary.textContent = tUI('clinicalRelevance');
  const body = document.createElement('div');
  body.className = 'clinical-body';
  body.textContent = clinicalText;
  details.appendChild(summary);
  details.appendChild(body);
  return details;
}

function updateFlaggedUI() {
  const count = Object.keys(flaggedItems).length;
  if (flaggedOnlyBtn) {
    flaggedOnlyBtn.textContent = `★ ${tUI('flaggedOnlyPrefix')} (${count})`;
    flaggedOnlyBtn.classList.toggle('active', flaggedOnlyMode);
  }
}

function applyLanguageUI() {
  if (typeof syncSliceLabelsCycleBtn === 'function') syncSliceLabelsCycleBtn();
  if (typeof _sliceLastSetKey !== 'undefined') {
    _sliceLastSetKey = '';
    if (typeof sliceAxis !== 'undefined' && sliceAxis !== 'off' && typeof updateSliceCalloutOverlay === 'function') {
      updateSliceCalloutOverlay(_sliceLastPlaneVal);
    }
    needsRender = true;
  }
  if (typeof updateFloatingShowAllPill === 'function') updateFloatingShowAllPill();
  try {
    if (typeof syncSurgicalRegionsBar === 'function') syncSurgicalRegionsBar();
  } catch (err) {
    console.warn('Regions bar lang sync skipped:', err);
  }
  if (typeof rebuildPinsForSelectedBone === 'function' && typeof appMode !== 'undefined' && appMode === 'explore' && selectedExploreKey) {
    rebuildPinsForSelectedBone();
  }
  const isRtl = uiLang === 'ar';
  document.body.dataset.uiLang = uiLang;
  const rtlContainers = [
    document.getElementById('sidebar'),
    document.getElementById('floating-info-sheet'),
    document.getElementById('quiz-summary-modal'),
    document.getElementById('hover-tooltip'),
    document.getElementById('intro-overlay')
  ];
  rtlContainers.forEach((el) => {
    if (!el) return;
    el.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
    el.setAttribute('lang', uiLang);
  });
  const viewportEl = document.getElementById('viewport');
  if (viewportEl) viewportEl.setAttribute('dir', 'ltr');

  langButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === langMode);
  });
  uiLangButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.uiLang === uiLang);
  });
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = tUI(key);
  });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    if (key) {
      el.innerHTML = tUI(key);
      el.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
    }
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', tUI(key));
  });
  if (langMode === 'ar' || (langMode === 'both' && uiLang === 'ar')) {
    input.placeholder = 'اكتب اسم البنية بالعربية أو اللاتينية...';
  } else if (langMode === 'ru' || (langMode === 'both' && uiLang === 'ru')) {
    input.placeholder = 'Введите название на русском или латыни...';
  } else if (langMode === 'es' || (langMode === 'both' && uiLang === 'es')) {
    input.placeholder = 'Escriba el nombre anatómico en español o latín...';
  } else if (langMode === 'en') {
    input.placeholder = 'Type English structure name...';
  } else if (langMode === 'la') {
    input.placeholder = 'Type Latin name (e.g. os frontale, nervus facialis)...';
  } else {
    input.placeholder = 'Type English or Latin structure name...';
  }
  updateReviewMissedUI();
  updateFlaggedUI();
  if (sidebarToggleBtn) {
    const collapsed = document.body.classList.contains('sidebar-collapsed');
    sidebarToggleBtn.textContent = `${collapsed ? '☰' : '✕'} ${tUI('controlsBtn')}`;
  }
  if (meshMap.size > 0) {
    buildSearchIndex();
    if (searchInputEl && searchInputEl.value.trim() && !searchResultsEl?.classList.contains('hidden')) {
      renderSearchResults(searchInputEl.value);
    }
    if (appMode === 'explore' && selectedExploreKey) {
      renderExploreCard(selectedExploreKey);
      if (typeof showFloatingInfoSheet === 'function') {
        showFloatingInfoSheet({ resetExpanded: false });
      }
    }
    if (appMode === 'quiz' && targetItem) {
      updateQuizPromptBadge(targetItem);
      if (quizInteractionMode === 'mc') {
        renderMultipleChoiceOptions(targetItem, getQuizItemsForGenre(quizGenre));
      }
      if (isRevealed) {
        renderQuizRevealedCard(targetItem);
      }
    }
  }
  renderLayersPanel();
  updateRegionButtonsUI();
  updateDissectionUI();
  if (floatingInfoToggleLabel) {
    floatingInfoToggleLabel.textContent = floatingInfoSheet?.classList.contains('expanded') ? tUI('tapToCollapse') : tUI('tapToExpand');
  }
  renderStatsSummary();
  if (typeof syncIntroOverlayUI === 'function') syncIntroOverlayUI();
  if (typeof renderExamDecksPanel === 'function') renderExamDecksPanel();
  if (typeof updateDueReviewUI === 'function') updateDueReviewUI();
}

uiLangButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const nextUi = btn.dataset.uiLang;
    if (!nextUi || nextUi === uiLang) return;
    uiLang = nextUi;
    localStorage.setItem(UI_LANG_STORAGE_KEY, uiLang);
    applyLanguageUI();
    if (appMode === 'quiz') input.focus({ preventScroll: true });
  });
});

langButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    langMode = btn.dataset.lang;
    localStorage.setItem(LANG_STORAGE_KEY, langMode);
    if (typeof refreshOpenFlowCharts === 'function') refreshOpenFlowCharts();
    applyLanguageUI();
    if (appMode === 'quiz') input.focus({ preventScroll: true });
  });
});

// 11. Missed-Bone Tracking (Spaced Repetition Lite)
function saveBoneStats() {
  localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(boneStats));
}

function recordAttempt(key, isCorrect, itemId = null) {
  if (!key) return;
  if (!boneStats[key]) {
    boneStats[key] = { correct: 0, incorrect: 0 };
  }
  if (isCorrect) {
    boneStats[key].correct++;
  } else {
    boneStats[key].incorrect++;
  }
  saveBoneStats();

  const trackId = itemId || targetItem?.id || key;
  recordWeakSpotResult(key, isCorrect);
  if (trackId) {
    if (isCorrect) {
      if (trackId in missedItems) {
        delete missedItems[trackId];
        localStorage.setItem(MISSED_ITEMS_STORAGE_KEY, JSON.stringify(missedItems));
      }
    } else {
      missedItems[trackId] = (missedItems[trackId] || 0) + 1;
      localStorage.setItem(MISSED_ITEMS_STORAGE_KEY, JSON.stringify(missedItems));
    }
  }
  updateReviewMissedUI();
  if (typeof recordSrsResult === 'function') {
    recordSrsResult(itemId || targetItem?.id || key, isCorrect);
  }
  renderLayersPanel();
  updateRegionButtonsUI();
  updateDissectionUI();
  if (floatingInfoToggleLabel) {
    floatingInfoToggleLabel.textContent = floatingInfoSheet?.classList.contains('expanded') ? tUI('tapToCollapse') : tUI('tapToExpand');
  }
  renderStatsSummary();
  if (typeof syncIntroOverlayUI === 'function') syncIntroOverlayUI();
  if (typeof renderExamDecksPanel === 'function') renderExamDecksPanel();
  if (typeof updateDueReviewUI === 'function') updateDueReviewUI();
}

function updateReviewMissedUI() {
  const count = Object.keys(missedItems).length;
  if (reviewMissedBtn) {
    reviewMissedBtn.textContent = `${tUI('reviewMissedPrefix')} (${count})`;
    reviewMissedBtn.classList.toggle('active', reviewMissedOnly);
  }
}

function applyQuizSubmodeUI() {
  submodeButtons.forEach((btn) => {
    btn.disabled = false;
    btn.style.opacity = '';
    btn.title = '';
    btn.classList.toggle('active', btn.dataset.submode === quizInteractionMode);
  });
  const isType = !activeExtraQuizMode && quizInteractionMode === 'type';
  const isMc = !activeExtraQuizMode && quizInteractionMode === 'mc';
  if (quizFormEl) quizFormEl.classList.toggle('hidden', !isType);
  if (submitBtnEl) submitBtnEl.classList.toggle('hidden', !isType);
  if (nextLetterBtn) nextLetterBtn.classList.toggle('hidden', !isType);
  if (mcOptionsEl) mcOptionsEl.classList.toggle('hidden', !isMc);
  if (typeof syncQuizToolButtonsUI === 'function') {
    syncQuizToolButtonsUI(getActiveQuizRules(activeExtraQuizMode ? null : targetItem));
  }
}

submodeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.submode;
    if (!mode) return;
    if (mode === quizInteractionMode && !activeExtraQuizMode) return;
    quizInteractionMode = mode;
    localStorage.setItem(QUIZ_SUBMODE_STORAGE_KEY, quizInteractionMode);
    applyQuizSubmodeUI();
    if (quizSessionActive && appMode === 'quiz') {
      feedback.textContent = '';
      feedback.className = '';
      if (activeExtraQuizMode) {
        renderExtraQuizQuestion();
      } else {
        pickNextTarget();
      }
    }
  });
});

if (reviewMissedBtn) {
  reviewMissedBtn.addEventListener('click', () => {
    reviewMissedOnly = !reviewMissedOnly;
    updateReviewMissedUI();
    if (quizSessionActive && appMode === 'quiz') {
      feedback.textContent = '';
      feedback.className = '';
      pickNextTarget();
    }
  });
}

if (flaggedOnlyBtn) {
  flaggedOnlyBtn.addEventListener('click', () => {
    flaggedOnlyMode = !flaggedOnlyMode;
    updateFlaggedUI();
    if (quizSessionActive && appMode === 'quiz') {
      feedback.textContent = '';
      feedback.className = '';
      pickNextTarget();
    }
  });
}

function getBoneWeight(key) {
  const stat = boneStats[key];
  if (!stat) return 1;
  return Math.min(8, Math.max(0.5, 1 + stat.incorrect * 1.5 - stat.correct * 0.5));
}

function renderStatsSummary() {
  const keys = Object.keys(partsData);
  let totalCorrect = 0;
  let totalIncorrect = 0;
  const missedBones = [];

  keys.forEach((key) => {
    const stat = boneStats[key];
    if (!stat) return;
    const c = stat.correct || 0;
    const m = stat.incorrect || 0;
    totalCorrect += c;
    totalIncorrect += m;
    if (m > 0) {
      missedBones.push({ key, missed: m, priority: m - c * 0.25 });
    }
  });

  const totalAttempts = totalCorrect + totalIncorrect;
  accuracyEl.textContent = totalAttempts > 0
    ? `${Math.round((totalCorrect / totalAttempts) * 100)}%`
    : '—';
  missedTotalEl.textContent = String(totalIncorrect);

  missedListEl.innerHTML = '';
  if (missedBones.length > 0) {
    missedBones.sort((a, b) => b.priority - a.priority || b.missed - a.missed);
    const topMissed = missedBones.slice(0, 3);

    const label = document.createElement('div');
    label.className = 'missed-label';
    label.textContent = 'Most missed:';
    missedListEl.appendChild(label);

    topMissed.forEach(({ key, missed }) => {
      const row = document.createElement('div');
      row.className = 'missed-item';

      const nameSpan = document.createElement('span');
      nameSpan.textContent = stripSideFromQuizText(getDisplayName(key));

      const countSpan = document.createElement('span');
      countSpan.className = 'missed-count';
      countSpan.textContent = `${missed}×`;

      row.appendChild(nameSpan);
      row.appendChild(countSpan);
      missedListEl.appendChild(row);
    });
  }
}

resetStatsBtn.addEventListener('click', () => {
  boneStats = {};
  missedItems = {};
  reviewMissedOnly = false;
  saveBoneStats();
  localStorage.setItem(MISSED_ITEMS_STORAGE_KEY, JSON.stringify(missedItems));
  updateReviewMissedUI();
  renderLayersPanel();
  updateRegionButtonsUI();
  updateDissectionUI();
  if (floatingInfoToggleLabel) {
    floatingInfoToggleLabel.textContent = floatingInfoSheet?.classList.contains('expanded') ? tUI('tapToCollapse') : tUI('tapToExpand');
  }
  renderStatsSummary();
  if (typeof syncIntroOverlayUI === 'function') syncIntroOverlayUI();
  if (typeof renderExamDecksPanel === 'function') renderExamDecksPanel();
  if (typeof updateDueReviewUI === 'function') updateDueReviewUI();
});

// 12. 3-Hint Shuffler
function shuffleIndices(n, avoidFirst = -1) {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (n > 1 && avoidFirst !== -1 && arr[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(Math.random() * (n - 1));
    [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
  }
  return arr;
}

function getHintsForTarget() {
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
  const catLabel = LANDMARK_CATEGORIES.find((c) => c.key === targetItem.category)?.title || 'Anatomical landmark';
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
  hintQueue = Array.from({ length: hints.length }, (_, i) => i);
  hintPos = 0;
  lastHintIdx = -1;
  revealedLetterCount = 0;
  hintText.textContent = '';
}

function showNextLetterHint() {
  if (appMode !== 'quiz' || !targetItem || quizInteractionMode !== 'type') return;
  const primary = targetItem.kind === 'pin'
    ? stripSideFromQuizText(String(targetItem.pinName || '').replace(/\s*\([^)]*\)/g, '').trim())
    : targetItem.kind === 'meta'
      ? String(targetItem.answerText || '').trim()
      : stripSideIfPaired(
      uiLang === 'ar' && partsData[targetItem.key]?.nameAr
        ? partsData[targetItem.key].nameAr
        : uiLang === 'ru' && partsData[targetItem.key]?.nameRu
          ? partsData[targetItem.key].nameRu
          : (langMode === 'la'
            ? (partsData[targetItem.key]?.answers?.la?.[0] || targetItem.key)
            : (partsData[targetItem.key]?.answers?.en?.[0] || targetItem.key)),
      targetItem.key
    );
  const lettersOnly = primary.replace(/[^a-zA-Zа-яА-ЯёЁ\u0621-\u064A]/g, '');
  if (!lettersOnly.length) return;

  revealedLetterCount = Math.min(lettersOnly.length, revealedLetterCount + 1);
  let shown = 0;
  const masked = primary.split('').map((ch) => {
    if (!/[a-zA-Zа-яА-ЯёЁ\u0621-\u064A]/.test(ch)) return ch === ' ' ? '  ' : ch;
    shown++;
    return shown <= revealedLetterCount ? ch : '_';
  }).join(' ');
  hintText.textContent = `Letters (${revealedLetterCount}/${lettersOnly.length}): ${masked}`;
  input.focus({ preventScroll: true });
}

function focusCameraOnWideRegionForKey(key) {
  const m = key ? meshMap.get(key) : null;
  if (!m) return;
  const box = new THREE.Box3().setFromObject(m);
  if (box.isEmpty()) return;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.08);
  const bodyCenter = (typeof sceneWorldBounds !== 'undefined' && !sceneWorldBounds.isEmpty())
    ? sceneWorldBounds.getCenter(new THREE.Vector3())
    : new THREE.Vector3(0, center.y, 0);
  const outDir = new THREE.Vector3(center.x - bodyCenter.x, 0, center.z - bodyCenter.z);
  if (outDir.lengthSq() < 0.0008) outDir.set(0, 0.14, 1);
  else {
    outDir.normalize();
    outDir.z += 0.35;
    outDir.normalize();
  }
  outDir.y = 0.14;
  outDir.normalize();
  // Wide distant regional framing (no tight zoom, no highlight/glow/pin)
  const wideDist = Math.max(1.85, Math.min(3.8, maxDim * 6.5));
  targetLerpGoal = center.clone();
  cameraLerpGoal = center.clone().addScaledVector(outDir, wideDist);
  _camTransition = null;
  requestRender();
}

function showNextHint() {
  if (appMode !== 'quiz' || !targetItem) return;
  const rules = getActiveQuizRules(targetItem);
  if (rules.hintBehavior === 'wideRegionOnly' && targetKey && meshMap.has(targetKey)) {
    focusCameraOnWideRegionForKey(targetKey);
  }
  const hints = getHintsForTarget();
  if (!hints.length) return;

  if (hintPos >= hintQueue.length) {
    hintQueue = shuffleIndices(hints.length, lastHintIdx);
    hintPos = 0;
  }

  const chosenIdx = hintQueue[hintPos];
  lastHintIdx = chosenIdx;
  hintPos++;

  hintText.textContent = `Hint ${hintPos}/${hints.length}: ${hints[chosenIdx]}`;
  input.focus({ preventScroll: true });
}

// 13. Fuzzy Matching (Levenshtein Distance)
function normalizeAnswer(str) {
  return normalizeSearchText(str).replace(/\s+/g, ' ').trim();
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

function maxAllowedTypos(candidate) {
  if (candidate.length <= 4) return 0;
  if (candidate.length <= 8) return 1;
  return 2;
}

function getAcceptedAnswersForItem(item) {
  if (!item) return [];
  if (item.kind === 'organ') return getAcceptedAnswers(item.key);
  const raw = item.pinName || '';
  const noParen = raw.replace(/\s*\([^)]*\)/g, '').trim();
  const variants = new Set([raw, noParen]);
  noParen.split(/\s*[&/]\s*/).forEach((part) => {
    const p = part.trim();
    if (p.length >= 3) variants.add(p);
  });
  const parenMatches = raw.match(/\(([^)]+)\)/g) || [];
  parenMatches.forEach((m) => {
    const inner = m.slice(1, -1).trim();
    if (inner.length >= 4 && !/^(right|left|right & left|2)$/i.test(inner)) {
      variants.add(inner);
    }
  });
  return Array.from(variants).filter(Boolean);
}

function stripSideFromQuizText(str) {
  if (!str) return '';
  return String(str)
    .replace(/\((?:right|left|right\s*(?:&|and)\s*left)\)/gi, '')
    .replace(/\b(?:left|right)\b\s*[-–—:]\s*/gi, '')
    .replace(/\b(?:left|right|l\.|r\.)\b/gi, '')
    .replace(/\b(?:dexter|dextra|dextrum|sinister|sinistra|sinistrum)\b/gi, '')
    .replace(/(?:^|[\s,(—–-])(?:левый|левая|левое|левые|левой|левого|левых|правый|правая|правое|правые|правой|правого|правых|слева|справа)(?=$|[\s,).;:])/gi, ' ')
    .replace(/(?:^|[\s,(—–-])(?:الأيمن|الأيسر|اليمنى|اليسرى|أيمن|أيسر|يمنى|يسرى)(?=$|[\s,).;:])/g, ' ')
    .replace(/\s*\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[,;:\s—–-]+|[,;:\s—–-]+$/g, '')
    .trim();
}

function normalizeLandmarkLookupKey(str) {
  return String(str || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[.,;:!?'"`]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const GENERIC_PIN_LABEL_TRANSLATIONS = {
  ru: {
    'proximal origin': 'Проксимальное начало',
    'distal course': 'Дистальный ход',
    'vessel trunk': 'Ствол сосуда',
    'proximal root / trunk': 'Проксимальный корешок / ствол',
    'distal course / branch': 'Дистальный ход / ветвь',
    'crown / occlusal surface': 'Коронка / жевательная поверхность',
    'root apex': 'Верхушка корня',
    'origin': 'Начало',
    'insertion': 'Прикрепление',
    'course': 'Ход',
    'termination': 'Окончание',
    'branches': 'Ветви'
  },
  ar: {
    'proximal origin': 'المنشأ القريب',
    'distal course': 'المسار البعيد',
    'vessel trunk': 'جذع الوعاء',
    'proximal root / trunk': 'الجذر / الجذع القريب',
    'distal course / branch': 'المسار / الفرع البعيد',
    'crown / occlusal surface': 'التاج / السطح الإطباقي',
    'root apex': 'قمة الجذر',
    'origin': 'المنشأ',
    'insertion': 'المرتكز',
    'course': 'المسار',
    'termination': 'النهاية',
    'branches': 'الفروع'
  }
};

function getLocalizedLandmarkDisplayName(entry, pinName) {
  if (!pinName) return '';
  if (uiLang !== 'ru' && uiLang !== 'ar') {
    return pinName;
  }
  const targetNorm = normalizeLandmarkLookupKey(pinName);
  const genericHit = GENERIC_PIN_LABEL_TRANSLATIONS[uiLang]?.[targetNorm];
  if (genericHit) return genericHit;
  if (!entry || !entry.landmarks) {
    return pinName;
  }
  const locMap = uiLang === 'ar' ? entry.landmarksAr : entry.landmarksRu;
  if (locMap) {
    for (const { key: catKey } of LANDMARK_CATEGORIES) {
      const enItems = entry.landmarks[catKey] || [];
      const locItems = locMap[catKey] || [];
      const idx = enItems.findIndex((it) => {
        const nm = typeof it === 'string' ? it : it.name;
        return nm === pinName || normalizeLandmarkLookupKey(nm) === targetNorm;
      });
      if (idx !== -1 && locItems[idx]) {
        return locItems[idx];
      }
    }
  }
  return pinName;
}

function getLocalizedLandmarkName(key, pinName) {
  const entry = partsData[key];
  if (!pinName) return '';
  return stripSideFromQuizText(getLocalizedLandmarkDisplayName(entry, pinName));
}

function stripSideIfPaired(str, key) {
  if (!str) return '';
  return stripSideFromQuizText(str);
}

function getDisplayNameForItem(item) {
  if (!item) return '';
  if (item.kind === 'organ') return stripSideFromQuizText(getDisplayName(item.key));
  const parentName = formatCapitalized(stripSideFromQuizText(getDisplayName(item.key)));
  const lmName = getLocalizedLandmarkName(item.key, item.pinName);
  return `${lmName} — ${parentName}`;
}

function isExactMatchForOtherBone(guess, currentItem) {
  return Object.keys(partsData).some((key) => {
    if (currentItem?.kind === 'organ' && key === currentItem.key) return false;
    return getAcceptedAnswers(key).map(normalizeAnswer).includes(guess);
  });
}

function clearQuizTargetPin() {
  if (quizTargetPinGroup && quizTargetPinParent) {
    quizTargetPinGroup.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose();
        obj.material?.dispose();
      }
    });
    quizTargetPinParent.remove(quizTargetPinGroup);
  }
  quizTargetPinGroup = null;
  quizTargetPinParent = null;
}

function restoreQuizVisualState() {
  clearQuizTargetPin();
  clearQuizGhost();
  requestRender();
}

function getQuizTypeKey(item) {
  if (!item) return 'bone';
  const sysId = item.system || 'bone';
  if (sysId === 'vessel') {
    const subtype = partsData[item.key]?.subtype;
    return subtype === 'vein' ? 'vein' : 'artery';
  }
  return QUIZ_TYPE_HIGHLIGHT[sysId] ? sysId : 'bone';
}

function _stripMetaPrefix(str) {
  return String(str || '').replace(/^(origin|insertion|innervation)\s*:\s*/i, '').trim();
}

function updateQuizPromptBadge(item) {
  const style = getQuizHighlightStyle(item);
  const typeKey = getQuizTypeKey(item);
  if (quizTypeBadgeEl) {
    if (!item) {
      quizTypeBadgeEl.classList.add('hidden');
    } else if (item.kind === 'meta') {
      const badgeLabel = item.metaField === 'origin'
        ? 'Origin'
        : (item.metaField === 'insertion' ? 'Insertion' : 'Innervation');
      quizTypeBadgeEl.textContent = badgeLabel;
      quizTypeBadgeEl.style.background = 'rgba(245,158,11,0.18)';
      quizTypeBadgeEl.style.borderColor = 'rgba(245,158,11,0.5)';
      quizTypeBadgeEl.style.color = '#fde68a';
      quizTypeBadgeEl.classList.remove('hidden');
    } else {
      const badgeText = item.kind === 'pin'
        ? tUI('quizBoneLandmarkBadge')
        : (tUI(`quizBadge_${typeKey}`) || style.label);
      quizTypeBadgeEl.textContent = badgeText;
      quizTypeBadgeEl.style.background = style.badgeBg;
      quizTypeBadgeEl.style.borderColor = style.badgeBorder;
      quizTypeBadgeEl.style.color = style.badgeText;
      quizTypeBadgeEl.classList.remove('hidden');
    }
  }
  if (quizPromptTextEl) {
    if (!item) {
      quizPromptTextEl.textContent = tUI('quizIdentifyFallback');
    } else if (item.kind === 'meta') {
      const muscleName = formatCapitalized(stripSideFromQuizText(getDisplayName(item.key)));
      if (item.metaField === 'origin') {
        quizPromptTextEl.textContent = `What is the origin of ${muscleName}?`;
      } else if (item.metaField === 'insertion') {
        quizPromptTextEl.textContent = `What is the insertion of ${muscleName}?`;
      } else {
        quizPromptTextEl.textContent = `What innervates ${muscleName}?`;
      }
    } else if (quizInteractionMode === 'find') {
      const parentName = formatCapitalized(stripSideFromQuizText(getDisplayName(item.key)));
      const targetName = item.kind === 'pin'
        ? `${getLocalizedLandmarkName(item.key, item.pinName)} (${parentName})`
        : parentName;
      quizPromptTextEl.textContent = `${tUI('quizClickOnPrefix')} ${targetName}`;
    } else {
      const promptKey = item.kind === 'pin' && style.pinPrompt
        ? `quizPrompt_${typeKey}_pin`
        : `quizPrompt_${typeKey}`;
      quizPromptTextEl.textContent = tUI(promptKey) || (item.kind === 'pin' && style.pinPrompt ? style.pinPrompt : style.prompt);
    }
  }
}

function renderMultipleChoiceOptions(item, pool) {
  if (!mcOptionsEl) return;
  mcOptionsEl.innerHTML = '';
  if (quizInteractionMode !== 'mc' || !item) return;

  // Dedicated MC option builder for Origin / Insertion / Innervation questions
  if (item.kind === 'meta' && item.metaField) {
    const correctText = _stripMetaPrefix(item.answerText || _extractMetaField(partsData[item.key], item.metaField));
    const used = new Set([correctText.toLowerCase()]);
    const distractors = [];
    // Pull plausible same-category, same-language distractors strictly from matching field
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
      const val = _stripMetaPrefix(_extractMetaField(partsData[candidateKeys[i]], item.metaField));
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
        if (isTransitioning || isRevealed) return;
        if (opt.isCorrect) {
          btn.classList.add('mc-correct');
          handleCorrect(`${tUI('quizCorrectPrefix')} (${correctText})`, 'correct', 650);
        } else {
          btn.classList.add('mc-wrong');
          btn.disabled = true;
          recordWrongGuess(item);
          feedback.textContent = tUI('quizTryAnother');
          feedback.className = 'wrong';
        }
      });
      mcOptionsEl.appendChild(btn);
    });
    return;
  }

  // Clean double-nested Latin parentheticals & laterality from parent bone names
  const cleanBoneParent = (s) => {
    let out = String(s || '')
      .replace(/^(left|right|l\.|r\.)\s+/i, '')
      .replace(/\s*\(\s*(l|r|left|right)\s*\)\s*$/i, '');
    if (uiLang !== 'la') {
      // Iteratively strip trailing parenthetical glosses (e.g. "(c2)", "(axis)", "(os frontale)")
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
  // Strict same-category distractors (never mix muscles with bones/vessels/nerves)
  const sameSystemPool = pool.filter((p) => p.id !== item.id && p.system === item.system);
  const allSameSystem = sameSystemPool.length >= 3
    ? sameSystemPool
    : getQuizItemsForGenre(item.system, { ignoreLayerVisibility: true }).filter((p) => p.id !== item.id && p.kind === item.kind);
  const source = allSameSystem.length > 0 ? allSameSystem : pool.filter((p) => p.id !== item.id);

  const distractors = [];
  const usedLabels = new Set([correct.plain.toLowerCase()]);
  const shuffled = [...source].sort(() => Math.random() - 0.5);
  for (let i = 0; i < shuffled.length && distractors.length < 3; i++) {
    const parts = getOptionParts(shuffled[i]);
    if (!usedLabels.has(parts.plain.toLowerCase())) {
      usedLabels.add(parts.plain.toLowerCase());
      distractors.push(parts);
    }
  }

  const options = [{ parts: correct, isCorrect: true }, ...distractors.map((p) => ({ parts: p, isCorrect: false }))]
    .sort(() => Math.random() - 0.5);

  options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mc-option-btn';
    if (opt.parts.parent) {
      const hasArabicPrimary = /[\u0600-\u06FF]/.test(opt.parts.primary);
      const primarySpan = document.createElement('span');
      if (uiLang === 'ar' && !hasArabicPrimary) primarySpan.setAttribute('dir', 'ltr');
      primarySpan.textContent = opt.parts.primary;
      btn.appendChild(primarySpan);
      btn.appendChild(document.createTextNode(` — ${opt.parts.parent}`));
    } else {
      const hasArabicPrimary = /[\u0600-\u06FF]/.test(opt.parts.primary);
      if (uiLang === 'ar' && !hasArabicPrimary) {
        const span = document.createElement('span');
        span.setAttribute('dir', 'ltr');
        span.textContent = opt.parts.primary;
        btn.appendChild(span);
      } else {
        btn.textContent = opt.parts.primary;
      }
    }
    btn.addEventListener('click', () => {
      if (isTransitioning || isRevealed) return;
      if (opt.isCorrect) {
        btn.classList.add('mc-correct');
        handleCorrect(`${tUI('quizCorrectPrefix')} (${getDisplayNameForItem(item)})`, 'correct', 650);
      } else {
        btn.classList.add('mc-wrong');
        btn.disabled = true;
        recordWrongGuess(item);
        feedback.textContent = tUI('quizTryAnother');
        feedback.className = 'wrong';
      }
    });
    mcOptionsEl.appendChild(btn);
  });
}

function applyQuizFocusAndIsolation(item) {
  restoreQuizVisualState();
  updateQuizPromptBadge(item);
  if (!item || !meshMap.has(item.key)) return;

  const style = getQuizHighlightStyle(item);
  const targetMesh = meshMap.get(item.key);
  const targetBox = getBoneWorldBox(targetMesh);
  const targetSize = targetBox.getSize(new THREE.Vector3());
  let focusPt = targetBox.getCenter(new THREE.Vector3());
  let focusDist = Math.max(1.15, Math.min(3.8, targetSize.length() * 1.45));

  // In Reverse ('Find on Model') mode, do NOT highlight or auto-zoom onto the target before the user clicks it!
  if (quizInteractionMode === 'find') {
    resetColors();
    return;
  }

  if (item.kind === 'pin') {
    const pins = getEffectiveBonePins(item.key);
    const pinRec = pins[item.pinName];
    if (pinRec?.pos) {
      targetMesh.updateWorldMatrix(true, false);
      focusPt = targetMesh.localToWorld(new THREE.Vector3(...pinRec.pos));
      focusDist = 1.25;

      // Render a crisp glowing pin marker on the target landmark without a text label
      const group = new THREE.Group();
      group.name = '__quiz_target_pin__';
      const isCompactQuizPin = isMobileNarrow() || IS_TOUCH_DEVICE;
      const isFullBodyQuiz = typeof INDIVIDUAL_REGIONS !== 'undefined' && INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r));
      const quizPinFactor = (isCompactQuizPin ? 0.55 : 1) * (isFullBodyQuiz ? (isCompactQuizPin ? 0.32 : 0.38) : 1);
      const localRadius = (0.032 * quizPinFactor) / skullScale;
      const geo = new THREE.SphereGeometry(localRadius * 0.27, 18, 18);
      const mat = new THREE.MeshStandardMaterial({
        color: style.color,
        emissive: style.color,
        emissiveIntensity: 0.95,
        roughness: 0.2,
        metalness: 0.1,
        depthTest: false,
        depthWrite: false
      });
      const dot = new THREE.Mesh(geo, mat);
      dot.position.set(...pinRec.pos);
      dot.renderOrder = 1001;
      group.add(dot);
      targetMesh.add(group);
      quizTargetPinGroup = group;
      quizTargetPinParent = targetMesh;
    }
  }

  // Compute clear viewing direction outward from the skull center through the target
  skullModels.updateMatrixWorld(true);
  const skullCenterWorld = skullModels.localToWorld(skullCenterInModels.clone());
  const viewDir = focusPt.clone().sub(skullCenterWorld);
  if (viewDir.lengthSq() < 0.002) {
    viewDir.set(0.25, 0.2, 1);
  }
  if (viewDir.y < -0.75 * viewDir.length()) {
    viewDir.z += 0.45 * viewDir.length();
  }
  viewDir.normalize();

  const plannedCamPos = focusPt.clone().addScaledVector(viewDir, focusDist);
  targetLerpGoal = focusPt.clone();
  cameraLerpGoal = plannedCamPos.clone();

  // Smart Ghosting: raycast a 5-ray bundle from planned camera position to target center
  // and only ghost meshes that actually obstruct the camera's line of sight
  const pairKey = item.kind === 'organ' ? partsData[item.key]?.pair : null;
  const obstructingKeys = new Set();
  const otherMeshes = [];
  meshMap.forEach((m, k) => {
    if (k === item.key || (pairKey && k === pairKey) || !m.visible || hiddenKeys.has(k)) return;
    const sys = getSystemIdForEntry(partsData[k]);
    if (!layerVisibility[sys]) return;
    otherMeshes.push(m);
  });

  const rightVec = new THREE.Vector3().crossVectors(viewDir, new THREE.Vector3(0, 1, 0));
  if (rightVec.lengthSq() < 0.001) rightVec.set(1, 0, 0);
  rightVec.normalize();
  const upVec = new THREE.Vector3().crossVectors(rightVec, viewDir).normalize();
  const bundleOffsets = [
    new THREE.Vector3(0, 0, 0),
    rightVec.clone().multiplyScalar(0.05),
    rightVec.clone().multiplyScalar(-0.05),
    upVec.clone().multiplyScalar(0.05),
    upVec.clone().multiplyScalar(-0.05)
  ];

  bundleOffsets.forEach((off) => {
    const aimPt = focusPt.clone().add(off);
    const rayDir = aimPt.clone().sub(plannedCamPos);
    const camDist = rayDir.length();
    if (camDist <= 0.05) return;
    rayDir.divideScalar(camDist);
    raycaster.set(plannedCamPos, rayDir);
    const hits = intersectUnclippedObjects(otherMeshes);
    hits.forEach((h) => {
      if (h.distance < camDist - 0.04) {
        obstructingKeys.add(h.object.name);
      }
    });
  });

  const isOuterBone = item.kind === 'organ' && item.system === 'bone' && OUTER_SUPERFICIAL_BONES.has(item.key);

  quizGhostKeys.clear();
  meshMap.forEach((m, k) => {
    if (k === item.key || (pairKey && k === pairKey)) return;
    const sys = getSystemIdForEntry(partsData[k]);
    if (isOuterBone) {
      // Keep the rest of the skull bones & teeth solid; only ghost superficial soft tissues obstructing the view
      if (sys !== 'bone' && sys !== 'teeth' && obstructingKeys.has(k)) {
        quizGhostKeys.add(k);
      }
    } else if (obstructingKeys.has(k)) {
      // Deep/internal structures: keep non-obstructing context solid and only ghost actual line-of-sight blockers
      quizGhostKeys.add(k);
    }
  });
  meshMap.forEach((m) => applyMeshVisualState(m));
  requestRender();
}

function renderQuizRevealedCard(item) {
  if (!quizRevealedCardEl || !item || !partsData[item.key]) return;
  const entry = partsData[item.key];
  const displayName = formatCapitalized(stripSideFromQuizText(getDisplayName(item.key)));
  const laName = formatCapitalized(stripSideFromQuizText(entry.answers?.la?.[0] || ''));

  quizRevealedCardEl.innerHTML = '';
  const header = document.createElement('div');
  header.className = 'explore-card-header';
  const titleRow = document.createElement('div');
  titleRow.className = 'explore-title-row';
  const enEl = document.createElement('div');
  enEl.className = 'explore-en';
  enEl.textContent = item.kind === 'pin'
    ? `${getLocalizedLandmarkName(item.key, item.pinName)} (${displayName})`
    : displayName;
  const rightCtrl = document.createElement('div');
  rightCtrl.style.display = 'flex';
  rightCtrl.style.alignItems = 'center';
  rightCtrl.style.gap = '6px';
  if (typeof createSpeakButton === 'function') {
    const speakText = item.kind === 'pin'
      ? `${getLocalizedLandmarkName(item.key, item.pinName)}, ${displayName}`
      : displayName;
    const speakBtn = createSpeakButton(() => speakText, resolveTtsLang(uiLang));
    if (speakBtn) rightCtrl.appendChild(speakBtn);
  }
  rightCtrl.appendChild(createBookmarkStarButton(item.key));
  const badge = document.createElement('span');
  badge.className = 'explore-fma ltr-isolate';
  badge.textContent = String(item.key).replace(/\.(l|r)$/i, '');
  rightCtrl.appendChild(badge);
  titleRow.appendChild(enEl);
  titleRow.appendChild(rightCtrl);
  header.appendChild(titleRow);
  if (laName) {
    const laEl = document.createElement('div');
    laEl.className = 'explore-la ltr-isolate';
    laEl.textContent = laName;
    header.appendChild(laEl);
  }
  quizRevealedCardEl.appendChild(header);

  const summaryText = getLocalizedField(entry, 'summary');
  if (summaryText) {
    const sum = document.createElement('p');
    sum.className = 'explore-summary';
    sum.textContent = summaryText;
    quizRevealedCardEl.appendChild(sum);
  }

  if (entry.system === 'muscle' && (entry.muscleInfo || entry.muscleInfoRu || entry.muscleInfoAr || entry.actionLabel)) {
    const infoCard = document.createElement('div');
    infoCard.className = 'muscle-info-card';
    const localizedActionFallback = uiLang === 'ar'
      ? (entry.actionLabelAr || entry.actionLabel)
      : uiLang === 'ru'
        ? (entry.actionLabelRu || entry.actionLabel)
        : entry.actionLabel;
    [
      { key: 'origin', label: tUI('originLabel'), val: getLocalizedMuscleField(entry, 'origin') },
      { key: 'insertion', label: tUI('insertionLabel'), val: getLocalizedMuscleField(entry, 'insertion') },
      { key: 'action', label: tUI('actionLabel'), val: getLocalizedMuscleField(entry, 'action') || localizedActionFallback },
      { key: 'innervation', label: tUI('innervationLabel'), val: getLocalizedMuscleField(entry, 'innervation') }
    ].forEach(({ key: fKey, label, val }) => {
      if (!val) return;
      const row = document.createElement('div');
      row.className = 'muscle-info-row';
      const lbl = document.createElement('span');
      lbl.className = `muscle-info-label ${fKey}`;
      lbl.textContent = label;
      const valSpan = document.createElement('span');
      valSpan.className = 'muscle-info-val';
      valSpan.textContent = val;
      row.appendChild(lbl);
      row.appendChild(valSpan);
      infoCard.appendChild(row);
    });
    if (infoCard.children.length > 0) quizRevealedCardEl.appendChild(infoCard);
  }
  const clinicalText = uiLang === 'ar'
    ? (entry.clinicalAr || entry.clinical)
    : uiLang === 'ru'
      ? (entry.clinicalRu || entry.clinical)
      : entry.clinical;
  const clinicalEl = renderClinicalDetails(clinicalText);
  if (clinicalEl) quizRevealedCardEl.appendChild(clinicalEl);
  quizRevealedCardEl.classList.remove('hidden');
}

function formatElapsedTime(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function updateQuizTimerDisplay() {
  if (!quizSessionActive || !quizTimerEl) return;
  sessionElapsedText = formatElapsedTime(Date.now() - sessionStartMs);
  quizTimerEl.textContent = sessionElapsedText;
}

function stopQuizTimer() {
  if (sessionTimerId) {
    clearInterval(sessionTimerId);
    sessionTimerId = null;
  }
}

function getSystemSvgIcon(system, colorHex) {
  const stroke = colorHex || '#cbd5e1';
  const icons = {
    bone: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z"/></svg>`,
    teeth: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3c-2.5 0-4 2-4 5 0 3 1.5 5 2 9 .3 2.5 1.5 4 2.5 4s1.5-2 2-4.5c.3-1.5 1.2-2.5 2.5-2.5s2.2 1 2.5 2.5c.5 2.5 1 4.5 2 4.5s2.2-1.5 2.5-4c.5-4 2-6 2-9 0-3-1.5-5-4-5-1.5 0-3 .8-5 .8S8.5 3 7 3Z"/></svg>`,
    muscle: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12c3-5 13-5 16 0-3 5-13 5-16 0Z"/><path d="M8 10.5c2.5 1 5.5 1 8 0"/><path d="M8 13.5c2.5-1 5.5-1 8 0"/></svg>`,
    nerve: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></svg>`,
    vessel: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-9"/><path d="M12 13c0-4-4-6-6-10"/><path d="M12 13c0-4 4-6 6-10"/><path d="M12 17c-2 0-4-1.5-5-3"/></svg>`,
    gland: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="14" r="4"/><circle cx="16" cy="11" r="3"/><circle cx="13" cy="6" r="2.5"/></svg>`,
    sense: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>`,
    digestive: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v4c0 2-4 3-4 7a5 5 0 0 0 5 5h3a4 4 0 0 0 4-4c0-3-3-4-3-7V3"/></svg>`,
    respiratory: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v7"/><path d="M12 10c-2 0-5 2-6 6-1 3 1 5 3 5h2v-7"/><path d="M12 10c2 0 5 2 6 6 1 3-1 5-3 5h-2v-7"/></svg>`,
    urinary: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5c-2.5 0-4 2-4 5s1.5 5 4 5c1.5 0 2-1 2-2.5S9 11 9 10s1-1.5 1-2.5S9.5 5 8 5Z"/><path d="M16 5c2.5 0 4 2 4 5s-1.5 5-4 5c-1.5 0-2-1-2-2.5s1-1.5 1-2.5-1-1.5-1-2.5S14.5 5 16 5Z"/><path d="M10 12v7"/><path d="M14 12v7"/></svg>`,
    reproductive: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="5"/><path d="M12 15v6"/><path d="M9 18h6"/></svg>`,
    endocrine: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10c-2-3-6-3-7 0-1 3 1 7 4 7 1.5 0 2.5-1 3-2 .5 1 1.5 2 3 2 3 0 5-4 4-7-1-3-5-3-7 0Z"/><path d="M12 4v16"/></svg>`,
    lymphatic: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 3v5"/><path d="M12 16v5"/><path d="M4.5 7.5 8.5 10"/><path d="M15.5 14l4 2.5"/></svg>`,
    cardiovascular: `<svg viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`
  };
  return icons[system] || icons.bone;
}

function logSessionItemStatus(item, legacyStatus, resultStatus) {
  if (!quizSessionActive || !item) return;
  const style = getQuizHighlightStyle(item);
  const colorHex = `#${style.color.toString(16).padStart(6, '0')}`;
  const sysId = item.system || getSystemIdForEntry(partsData[item.key]);
  const enName = item.kind === 'pin'
    ? `${getLocalizedLandmarkName(item.key, item.pinName)} — ${formatCapitalized(stripSideFromQuizText(getDisplayName(item.key)))}`
    : formatCapitalized(stripSideFromQuizText(getDisplayName(item.key)));
  const laName = item.kind === 'pin'
    ? ''
    : formatCapitalized(stripSideIfPaired(partsData[item.key]?.answers?.la?.[0] || '', item.key));
  const resolvedStatus = resultStatus || (legacyStatus === 'Correct' ? 'first-try' : 'skipped');

  const logEntry = { id: item.id, name: getDisplayNameForItem(item), colorHex, status: legacyStatus };
  const resultEntry = {
    id: item.id,
    key: item.key,
    name: enName,
    latinName: laName && laName.toLowerCase() !== enName.toLowerCase() ? laName : '',
    system: sysId,
    colorHex,
    status: resolvedStatus,
    attempts: currentQuestionAttempts
  };

  if (currentQuestionLoggedIdx >= 0 && currentQuestionLoggedIdx < sessionLog.length) {
    sessionLog[currentQuestionLoggedIdx] = logEntry;
    sessionResults[currentQuestionLoggedIdx] = resultEntry;
  } else {
    currentQuestionLoggedIdx = sessionLog.length;
    sessionLog.push(logEntry);
    sessionResults.push(resultEntry);
  }
}

function closeQuizSummaryModal() {
  if (quizSummaryModalEl) quizSummaryModalEl.classList.add('hidden');
  if (quizSummaryCardEl) quizSummaryCardEl.classList.add('hidden');
}

function renderSessionSummaryCard() {
  if (!quizSummaryModalEl || !quizSummaryModalStatsEl || !quizSummaryModalListEl || !quizSummaryModalFooterEl) return;
  const total = sessionResults.length;
  const firstTryCount = sessionResults.filter((e) => e.status === 'first-try').length;
  const missedOrSkippedCount = sessionResults.filter((e) => e.status !== 'first-try').length;
  const accuracyPct = total > 0 ? Math.round((firstTryCount / total) * 100) : 0;

  const titleEl = document.getElementById('quiz-summary-modal-title');
  if (titleEl) titleEl.textContent = tUI('summaryTitle');
  if (quizSummaryModalSubtitleEl) {
    if (uiLang === 'ar') {
      quizSummaryModalSubtitleEl.textContent = total > 0
        ? `البنى التي تمت مراجعتها: ${total} · من المحاولة الأولى: ${firstTryCount}/${total} (${accuracyPct}%)`
        : 'لم تتم مراجعة أي بنية بعد';
    } else if (uiLang === 'ru') {
      quizSummaryModalSubtitleEl.textContent = total > 0
        ? `Пройдено структур: ${total} · С 1-й попытки: ${firstTryCount}/${total} (${accuracyPct}%)`
        : 'Нет пройденных структур';
    } else {
      quizSummaryModalSubtitleEl.textContent = total > 0
        ? `${total} Part${total === 1 ? '' : 's'} Reviewed · ${firstTryCount}/${total} First-Try (${accuracyPct}%)`
        : 'No structures reviewed yet';
    }
  }

  const scoreDisplay = total > 0 ? `${firstTryCount} / ${total} (${accuracyPct}%)` : '0 / 0';
  quizSummaryModalStatsEl.innerHTML =
    `<div class="session-stat-pill">${tUI('reviewedLabel')}<strong>${total}</strong></div>` +
    `<div class="session-stat-pill">${tUI('firstTryLabel')}<strong>${scoreDisplay}</strong></div>` +
    `<div class="session-stat-pill">${tUI('mistakesLabel')}<strong>${wrongAttempts}</strong></div>` +
    `<div class="session-stat-pill">${tUI('timeLabel')}<strong>${sessionElapsedText}</strong></div>`;

  quizSummaryModalListEl.innerHTML = '';
  if (!sessionResults.length) {
    const empty = document.createElement('div');
    empty.className = 'explore-summary';
    empty.textContent = uiLang === 'ar'
      ? 'لم تتم تغطية أي بنى في هذه الجلسة.'
      : uiLang === 'ru'
        ? 'В этом тесте структуры не пройдены.'
        : 'No structures covered in this session.';
    quizSummaryModalListEl.appendChild(empty);
  } else {
    const statusLabels = {
      'first-try': tUI('statusFirstTry'),
      corrected: tUI('statusCorrected'),
      skipped: tUI('statusSkipped')
    };
    sessionResults.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'session-log-item';

      const dot = document.createElement('span');
      dot.className = `session-status-dot ${item.status}`;

      const textWrap = document.createElement('div');
      textWrap.className = 'session-log-text';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'session-log-name';
      nameSpan.textContent = item.name;
      textWrap.appendChild(nameSpan);
      if (item.latinName) {
        const laSpan = document.createElement('span');
        laSpan.className = 'session-log-latin';
        laSpan.textContent = item.latinName;
        textWrap.appendChild(laSpan);
      }

      const badge = document.createElement('span');
      badge.className = `session-status-badge ${item.status}`;
      badge.textContent = statusLabels[item.status] || 'Reviewed';

      const iconWrap = document.createElement('span');
      iconWrap.className = 'session-part-icon';
      iconWrap.title = SYSTEM_CONFIG[item.system]?.label || item.system;
      iconWrap.innerHTML = getSystemSvgIcon(item.system, item.colorHex);

      row.appendChild(dot);
      row.appendChild(textWrap);
      row.appendChild(badge);
      row.appendChild(iconWrap);
      quizSummaryModalListEl.appendChild(row);
    });
  }

  quizSummaryModalFooterEl.innerHTML = '';
  if (missedOrSkippedCount > 0) {
    const reviewBtn = document.createElement('button');
    reviewBtn.type = 'button';
    reviewBtn.style.background = 'rgba(251, 191, 36, 0.16)';
    reviewBtn.style.borderColor = 'rgba(251, 191, 36, 0.45)';
    reviewBtn.style.color = '#fbbf24';
    reviewBtn.textContent = `${tUI('reviewMissedPrefix')} (${missedOrSkippedCount})`;
    reviewBtn.addEventListener('click', () => {
      reviewMissedOnly = true;
      if (typeof updateReviewMissedUI === 'function') updateReviewMissedUI();
      closeQuizSummaryModal();
      startQuizSession();
    });
    quizSummaryModalFooterEl.appendChild(reviewBtn);
  }

  const newQuizBtn = document.createElement('button');
  newQuizBtn.type = 'button';
  newQuizBtn.id = 'summary-new-quiz-btn';
  newQuizBtn.style.background = 'var(--accent)';
  newQuizBtn.style.borderColor = 'var(--accent)';
  newQuizBtn.style.color = 'var(--accent-text)';
  newQuizBtn.textContent = tUI('startNewQuiz');
  newQuizBtn.addEventListener('click', () => {
    closeQuizSummaryModal();
    startQuizSession();
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.style.background = 'var(--bg-canvas)';
  closeBtn.style.color = 'var(--text-main)';
  closeBtn.textContent = tUI('closeBtn');
  closeBtn.addEventListener('click', closeQuizSummaryModal);

  quizSummaryModalFooterEl.appendChild(newQuizBtn);
  quizSummaryModalFooterEl.appendChild(closeBtn);
  quizSummaryModalEl.classList.remove('hidden');
}

if (quizSummaryCloseBtn) {
  quizSummaryCloseBtn.addEventListener('click', closeQuizSummaryModal);
}
if (quizSummaryModalEl) {
  quizSummaryModalEl.addEventListener('click', (e) => {
    if (e.target === quizSummaryModalEl) closeQuizSummaryModal();
  });
}
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && quizSummaryModalEl && !quizSummaryModalEl.classList.contains('hidden')) {
    closeQuizSummaryModal();
  }
});

let _quizSheetHostEl = null;
let _quizControlsHomeParent = null;
let _quizControlsHomeNextSibling = null;

let _quizSheetLastTimer = '';
let _quizSheetLastScore = '';
let _quizSheetLastStreak = '';

function syncQuizFloatingSheetMeta() {
  const timerEl = document.getElementById('quiz-sheet-timer');
  const scoreEl = document.getElementById('quiz-sheet-score');
  const streakEl2 = document.getElementById('quiz-sheet-streak');
  const hlBtn = document.getElementById('quiz-sheet-highlight-btn');
  const nextTimer = (quizTimerEl && quizTimerEl.textContent) || '00:00';
  const nextScore = `Score: ${score}`;
  const nextStreak = `Streak: ${streak}`;
  if (timerEl && nextTimer !== _quizSheetLastTimer) {
    _quizSheetLastTimer = nextTimer;
    timerEl.textContent = nextTimer;
  }
  if (scoreEl && nextScore !== _quizSheetLastScore) {
    _quizSheetLastScore = nextScore;
    scoreEl.textContent = nextScore;
  }
  if (streakEl2 && nextStreak !== _quizSheetLastStreak) {
    _quizSheetLastStreak = nextStreak;
    streakEl2.textContent = nextStreak;
  }
  if (hlBtn) hlBtn.dataset.key = targetKey || (typeof currentExtraQuestion !== 'undefined' ? currentExtraQuestion?.key : '') || '';
}

function mountQuizIntoFloatingSheet() {
  if (!floatingInfoSheet || !floatingInfoBody || !quizActiveControlsEl) return;
  if (!_quizControlsHomeParent) {
    _quizControlsHomeParent = quizActiveControlsEl.parentElement;
    _quizControlsHomeNextSibling = quizActiveControlsEl.nextSibling;
  }
  if (!_quizSheetHostEl) {
    const host = document.createElement('div');
    host.id = 'quiz-sheet-host';
    host.className = 'quiz-sheet-host';

    const topbar = document.createElement('div');
    topbar.className = 'quiz-sheet-topbar';

    const meta = document.createElement('div');
    meta.className = 'quiz-sheet-meta';
    meta.innerHTML = `<span id="quiz-sheet-timer">00:00</span><span id="quiz-sheet-score">Score: 0</span><span id="quiz-sheet-streak">Streak: 0</span>`;
    topbar.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'quiz-sheet-actions';

    const hideBtn = document.createElement('button');
    hideBtn.type = 'button';
    hideBtn.id = 'quiz-sheet-hide-btn';
    hideBtn.className = `quiz-sheet-hide-btn${hideMode ? ' active-hide' : ''}`;
    hideBtn.textContent = hideMode ? tUI('hideModeOn') : tUI('hideMode');
    hideBtn.setAttribute('aria-pressed', String(hideMode));
    hideBtn.addEventListener('click', () => toggleHideMode());
    actions.appendChild(hideBtn);

    const hlBtn = document.createElement('button');
    hlBtn.type = 'button';
    hlBtn.id = 'quiz-sheet-highlight-btn';
    hlBtn.className = 'quiz-sheet-tool-btn highlight-btn';
    hlBtn.textContent = uiLang === 'ru' ? 'Подсветка' : uiLang === 'ar' ? 'تمييز' : uiLang === 'es' ? 'Resaltar' : 'Highlight';
    hlBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (getActiveQuizRules(targetItem).showHighlightBtn === false) return;
      const activeKey = targetKey || currentExtraQuestion?.key || null;
      if (activeKey && meshMap.has(activeKey)) {
        hlBtn.dataset.key = activeKey;
        _clearQuizHighlightTimeout();
        _quizMetaHighlightExpired = false;
        pulseHighlightMesh(activeKey, targetItem?.kind === 'meta' ? 3000 : 4000);
        focusCameraOnMeshes([meshMap.get(activeKey)]);
        if (targetItem?.kind === 'meta') {
          const capturedKey = activeKey;
          const capturedId = targetItem.id;
          _quizHighlightTimeoutId = setTimeout(() => {
            _quizHighlightTimeoutId = null;
            if (!quizSessionActive || targetItem?.id !== capturedId) return;
            _quizMetaHighlightExpired = true;
            if (typeof pulseHighlightKeys !== 'undefined') pulseHighlightKeys.delete(capturedKey);
            const m = meshMap.get(capturedKey);
            if (m) {
              releaseClonedMaterial(m);
              applyMeshVisualState(m);
            }
            requestRender();
          }, 3000);
        }
      }
    });
    actions.appendChild(hlBtn);

    const winBtn = document.createElement('button');
    winBtn.type = 'button';
    winBtn.id = 'quiz-sheet-window-btn';
    winBtn.className = 'quiz-sheet-tool-btn open-window-btn';
    winBtn.textContent = uiLang === 'ru' ? 'Открыть окно' : uiLang === 'ar' ? 'فتح نافذة' : uiLang === 'es' ? 'Abrir ventana' : 'Open Window';
    winBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (getActiveQuizRules(targetItem).showOpenWindowBtn === false) return;
      const activeKey = targetKey || currentExtraQuestion?.key || null;
      if (activeKey && meshMap.has(activeKey)) {
        toggleOpenWindowForKey(activeKey);
        if (typeof requestRender === 'function') requestRender();
      }
    });
    actions.appendChild(winBtn);

    const endBtn = document.createElement('button');
    endBtn.type = 'button';
    endBtn.className = 'quiz-sheet-end-btn';
    endBtn.textContent = tUI('endQuiz') || 'End Quiz';
    endBtn.addEventListener('click', () => endQuizSession());
    actions.appendChild(endBtn);

    topbar.appendChild(actions);

    const restoreRow = document.createElement('div');
    restoreRow.id = 'quiz-sheet-restore-row';
    restoreRow.style.cssText = 'display:none;gap:5px;width:100%;margin-top:2px;';

    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.id = 'quiz-sheet-undo-btn';
    undoBtn.className = 'quiz-sheet-tool-btn';
    undoBtn.style.flex = '1';
    undoBtn.textContent = uiLang === 'ru' ? 'Отменить' : uiLang === 'ar' ? 'تراجع' : 'Undo Hide';
    undoBtn.addEventListener('click', () => undoLastHide());
    restoreRow.appendChild(undoBtn);

    const showAllBtn = document.createElement('button');
    showAllBtn.type = 'button';
    showAllBtn.id = 'quiz-sheet-show-all-btn';
    showAllBtn.className = 'quiz-sheet-tool-btn active';
    showAllBtn.style.flex = '1';
    showAllBtn.textContent = `Show (${hiddenByUserSet.size})`;
    showAllBtn.addEventListener('click', () => unhideAllMeshes({ keepContextWindow: true }));
    restoreRow.appendChild(showAllBtn);

    topbar.appendChild(restoreRow);

    const hideHint = document.createElement('div');
    hideHint.id = 'quiz-sheet-hide-hint';
    hideHint.style.cssText = 'display:none;width:100%;font-size:10.5px;font-weight:600;color:#fca5a5;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.35);border-radius:6px;padding:4px 8px;margin-top:4px;text-align:center;';
    hideHint.textContent = uiLang === 'ru'
      ? 'Режим скрытия активен — нажимайте на структуры, чтобы скрыть'
      : uiLang === 'ar'
        ? 'وضع الإخفاء نشط — انقر على البنى لإخفائها'
        : 'Hide Mode active — click structures to hide';
    topbar.appendChild(hideHint);

    const blmToggle = document.createElement('div');
    blmToggle.id = 'quiz-sheet-bone-lm-toggle';
    blmToggle.className = 'bone-lm-view-toggle hidden';
    blmToggle.setAttribute('role', 'group');
    blmToggle.setAttribute('aria-label', 'Bone landmarks view mode');
    blmToggle.innerHTML = `
      <button id="quiz-sheet-bone-lm-isolated-btn" type="button" class="bone-lm-view-btn" data-bone-lm-view="isolated">Isolated</button>
      <button id="quiz-sheet-bone-lm-body-btn" type="button" class="bone-lm-view-btn active" data-bone-lm-view="body">On the Body</button>
    `;
    blmToggle.querySelectorAll('.bone-lm-view-btn').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        setBoneLandmarkViewMode(b.dataset.boneLmView);
      });
    });
    topbar.appendChild(blmToggle);

    host.appendChild(topbar);
    _quizSheetHostEl = host;
  }
  syncBoneLandmarkViewToggleUI();
  syncQuizToolButtonsUI();
  if (exploreCard) exploreCard.classList.add('hidden');
  if (_quizSheetHostEl.parentElement !== floatingInfoBody) {
    floatingInfoBody.appendChild(_quizSheetHostEl);
  }
  if (quizActiveControlsEl.parentElement !== _quizSheetHostEl) {
    _quizSheetHostEl.appendChild(quizActiveControlsEl);
  }
  quizActiveControlsEl.classList.remove('hidden');
  floatingInfoSheet.style.display = '';
  floatingInfoSheet.classList.add('quiz-sheet-mode');
  floatingInfoSheet.classList.remove('hidden');
  const restoreTab = document.getElementById('quiz-floating-restore-tab');
  if (restoreTab) {
    restoreTab.classList.add('hidden');
    restoreTab.style.display = 'none';
  }
  setFloatingInfoExpanded(true);
  if (floatingInfoToggleLabel) {
    floatingInfoToggleLabel.textContent = tUI('tapToCollapse') || 'Tap to collapse';
  }
  syncQuizFloatingSheetMeta();
  updateDissectionUI();
}

let _extraQuizHomeParent = null;
let _extraQuizHomeNextSibling = null;

function mountExtraQuizIntoFloatingSheet() {
  const stage = document.getElementById('extra-quiz-stage');
  if (!floatingInfoSheet || !floatingInfoBody || !stage) return;
  if (!_extraQuizHomeParent) {
    _extraQuizHomeParent = stage.parentElement;
    _extraQuizHomeNextSibling = stage.nextSibling;
  }
  mountQuizIntoFloatingSheet();
  if (quizActiveControlsEl) quizActiveControlsEl.classList.add('hidden');
  if (_quizSheetHostEl && stage.parentElement !== _quizSheetHostEl) {
    _quizSheetHostEl.appendChild(stage);
  }
  stage.classList.remove('hidden');
  floatingInfoSheet.style.display = '';
  floatingInfoSheet.classList.add('quiz-sheet-mode');
  floatingInfoSheet.classList.remove('hidden');
  const restoreTab = document.getElementById('quiz-floating-restore-tab');
  if (restoreTab) {
    restoreTab.classList.add('hidden');
    restoreTab.style.display = 'none';
  }
  setFloatingInfoExpanded(true);
}

function unmountExtraQuizFromFloatingSheet() {
  const stage = document.getElementById('extra-quiz-stage');
  if (stage && _extraQuizHomeParent && stage.parentElement !== _extraQuizHomeParent) {
    if (_extraQuizHomeNextSibling && _extraQuizHomeNextSibling.parentElement === _extraQuizHomeParent) {
      _extraQuizHomeParent.insertBefore(stage, _extraQuizHomeNextSibling);
    } else {
      _extraQuizHomeParent.appendChild(stage);
    }
  }
  if (stage) stage.classList.add('hidden');
}

function unmountQuizFromFloatingSheet() {
  unmountExtraQuizFromFloatingSheet();
  if (quizActiveControlsEl && _quizControlsHomeParent && quizActiveControlsEl.parentElement !== _quizControlsHomeParent) {
    if (_quizControlsHomeNextSibling && _quizControlsHomeNextSibling.parentElement === _quizControlsHomeParent) {
      _quizControlsHomeParent.insertBefore(quizActiveControlsEl, _quizControlsHomeNextSibling);
    } else {
      _quizControlsHomeParent.appendChild(quizActiveControlsEl);
    }
  }
  if (_quizSheetHostEl && _quizSheetHostEl.parentElement) {
    _quizSheetHostEl.parentElement.removeChild(_quizSheetHostEl);
  }
  if (floatingInfoSheet) {
    floatingInfoSheet.classList.remove('quiz-sheet-mode');
    if (appMode !== 'explore' || !selectedExploreKey) {
      floatingInfoSheet.classList.add('hidden');
    }
  }
}

function startQuizSession() {
  if (transitionTimer) {
    clearTimeout(transitionTimer);
    transitionTimer = null;
    isTransitioning = false;
  }
  quizSessionActive = true;
  if (appMode !== 'quiz') setAppMode('quiz');
  sessionStartMs = Date.now();
  sessionElapsedText = '00:00';
  sessionLog = [];
  sessionResults = [];
  currentQuestionLoggedIdx = -1;
  currentQuestionAttempts = 0;
  closeQuizSummaryModal();
  score = 0;
  streak = 0;
  missedCurrentQuestion = false;
  wrongAttempts = 0;
  updateScoreDisplay();
  streakEl.textContent = '0';
  feedback.textContent = '';
  feedback.className = '';
  if (quizTimerEl) quizTimerEl.textContent = '00:00';
  stopQuizTimer();
  sessionTimerId = setInterval(() => {
    updateQuizTimerDisplay();
    syncQuizFloatingSheetMeta();
  }, 1000);

  if (startQuizBtn) startQuizBtn.classList.add('hidden');
  if (endQuizBtn) endQuizBtn.classList.remove('hidden');
  if (quizSummaryCardEl) quizSummaryCardEl.classList.add('hidden');
  if (quizActiveControlsEl) quizActiveControlsEl.classList.remove('hidden');

  mountQuizIntoFloatingSheet();
  if (typeof closeDockPopover === 'function') closeDockPopover();
  pickNextTarget();
}

function syncBoneLandmarkViewToggleUI() {
  const rules = getActiveQuizRules(targetItem);
  const showInSheet = Boolean(rules.showIsoBodyToggle);
  const showInSetup = _dedicatedSessionMode === 'bone_landmarks' || (typeof includeLandmarksInQuiz === 'boolean' && includeLandmarksInQuiz);
  const setupRow = document.getElementById('bone-lm-view-mode-row');
  const sheetRow = document.getElementById('quiz-sheet-bone-lm-toggle');
  if (setupRow) setupRow.classList.toggle('hidden', !showInSetup);
  if (sheetRow) sheetRow.classList.toggle('hidden', !showInSheet);
  document.querySelectorAll('[data-bone-lm-view]').forEach((b) => {
    b.classList.toggle('active', b.dataset.boneLmView === _boneLandmarkViewMode);
  });
}

function focusCameraOnLandmarkPin(item) {
  const targetMesh = item?.key ? meshMap.get(item.key) : null;
  if (!targetMesh) return false;
  const pins = typeof getEffectiveBonePins === 'function' ? getEffectiveBonePins(item.key) : null;
  const pinRec = (pins && item.pinName) ? pins[item.pinName] : null;
  if (!pinRec || !Array.isArray(pinRec.pos) || pinRec.pos.length < 3) {
    focusCameraOnMeshes([targetMesh]);
    return false;
  }
  targetMesh.updateWorldMatrix(true, false);
  const pinWorld = targetMesh.localToWorld(new THREE.Vector3(pinRec.pos[0], pinRec.pos[1], pinRec.pos[2]));
  const outDir = new THREE.Vector3();
  if (Array.isArray(pinRec.normal) && pinRec.normal.length >= 3) {
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(targetMesh.matrixWorld);
    outDir.set(pinRec.normal[0], pinRec.normal[1], pinRec.normal[2]).applyMatrix3(normalMatrix).normalize();
  } else {
    const bodyCenter = (typeof sceneWorldBounds !== 'undefined' && !sceneWorldBounds.isEmpty())
      ? sceneWorldBounds.getCenter(new THREE.Vector3())
      : new THREE.Vector3(0, pinWorld.y, 0);
    outDir.copy(pinWorld).sub(bodyCenter);
    if (outDir.lengthSq() < 0.0008) {
      outDir.set(0, 0.15, 1);
    } else {
      outDir.normalize();
      outDir.y = Math.max(-0.2, Math.min(0.45, outDir.y + 0.12));
      outDir.normalize();
    }
  }
  const tightDist = 0.52;
  targetLerpGoal = pinWorld.clone();
  cameraLerpGoal = pinWorld.clone().addScaledVector(outDir, tightDist);
  _camTransition = null;
  requestRender();
  return true;
}

function applyBoneLandmarkViewModeForTarget(item) {
  if (!item || !item.key || !meshMap.has(item.key)) return;
  if (quizInteractionMode === 'find') {
    fadeOthersKey = null;
    isolatedKey = null;
    clearQuizGhost();
    return;
  }
  if (_boneLandmarkViewMode === 'body') {
    // Keep surrounding anatomy visible, aim directly at landmark pin, then open/update the window idempotently
    fadeOthersKey = null;
    isolatedKey = null;
    selectedExploreKeys.clear();
    selectedExploreKeys.add(item.key);
    clearQuizGhost();
    if (typeof clearInnervationRevealLabels === 'function') clearInnervationRevealLabels();
    focusCameraOnLandmarkPin(item);
    ensureQuizWindowOpen(item.key);
  } else {
    // Isolated: hide all other meshes via centralized applyQuizGhost so only the target bone + its pin are visible
    if (typeof isWindowActive === 'function' && isWindowActive()) {
      closeContextWindow({ skipRender: true });
    }
    fadeOthersKey = null;
    isolatedKey = item.key;
    selectedExploreKeys.clear();
    selectedExploreKeys.add(item.key);
    applyQuizGhost([item.key], { hideNonTarget: true });
    focusCameraOnMeshes([meshMap.get(item.key)]);
  }
  if (typeof requestRender === 'function') requestRender();
}

function setBoneLandmarkViewMode(mode) {
  if (mode !== 'isolated' && mode !== 'body') return;
  _boneLandmarkViewMode = mode;
  syncBoneLandmarkViewToggleUI();
  if (quizSessionActive && targetItem && targetItem.key && (_dedicatedSessionMode === 'bone_landmarks' || targetItem.kind === 'pin')) {
    applyBoneLandmarkViewModeForTarget(targetItem);
  }
}

function minimizeQuizPanel() {
  if (!quizSessionActive || !floatingInfoSheet) return;
  floatingInfoSheet.classList.add('hidden');
  floatingInfoSheet.style.display = 'none';
  const tab = document.getElementById('quiz-floating-restore-tab');
  if (tab) {
    tab.textContent = `Resume Quiz · ${score}`;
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
  if (!quizSessionActive || !floatingInfoSheet) return;
  const tab = document.getElementById('quiz-floating-restore-tab');
  if (tab) {
    tab.classList.add('hidden');
    tab.style.display = 'none';
  }
  if (typeof closeDockPopover === 'function') closeDockPopover();
  floatingInfoSheet.style.display = '';
  floatingInfoSheet.classList.add('quiz-sheet-mode');
  floatingInfoSheet.classList.remove('hidden');
  setFloatingInfoExpanded(true);
  if (floatingInfoToggleLabel) {
    floatingInfoToggleLabel.textContent = tUI('tapToCollapse') || 'Tap to collapse';
  }
  syncQuizFloatingSheetMeta();
}

function endQuizSession() {
  if (transitionTimer) {
    clearTimeout(transitionTimer);
    transitionTimer = null;
    isTransitioning = false;
  }
  updateQuizTimerDisplay();
  stopQuizTimer();
  if (typeof stopHighlightPulse === 'function') stopHighlightPulse();
  if (typeof _clearAllTransientHighlights === 'function') _clearAllTransientHighlights();
  if (hideMode) {
    hideMode = false;
    renderer.domElement.style.cursor = '';
  }
  if (typeof resetQuizStageForNextQuestion === 'function') {
    resetQuizStageForNextQuestion({ glideAnterior: true });
  }
  quizSessionActive = false;
  if (typeof _multiSelectQuizKeys !== 'undefined') _multiSelectQuizKeys = null;
  if (typeof updateMultiSelectQuizBanner === 'function') updateMultiSelectQuizBanner();
  targetItem = null;
  targetKey = null;
  _dedicatedSessionMode = null;
  _boneLandmarkViewMode = 'body';
  syncBoneLandmarkViewToggleUI();
  selectedExploreKey = null;
  selectedExploreKeys.clear();
  if (typeof activeExtraQuizMode !== 'undefined' && activeExtraQuizMode) {
    activeExtraQuizMode = null;
    renderExtraQuizQuestion();
    applyQuizSubmodeUI();
  }
  document.querySelectorAll('.extra-quiz-mode-btn').forEach((b) => b.classList.remove('active'));

  if (startQuizBtn) startQuizBtn.classList.remove('hidden');
  if (endQuizBtn) endQuizBtn.classList.add('hidden');
  if (quizActiveControlsEl) quizActiveControlsEl.classList.add('hidden');
  unmountQuizFromFloatingSheet();
  if (exploreCard) exploreCard.classList.add('hidden');
  if (typeof hideFloatingInfoSheet === 'function') hideFloatingInfoSheet();
  // Immediately restore Explore Mode so hover, region highlights, and #floating-info-sheet work again
  if (appMode !== 'explore') setAppMode('explore');
  if (floatingInfoSheet) {
    floatingInfoSheet.classList.add('hidden');
    floatingInfoSheet.style.display = '';
  }
  const restoreTabEl = document.getElementById('quiz-floating-restore-tab');
  if (restoreTabEl) {
    restoreTabEl.classList.add('hidden');
    restoreTabEl.style.display = 'none';
  }
  const dockQuizBtn = document.getElementById('dock-quiz-btn');
  if (dockQuizBtn) {
    dockQuizBtn.classList.remove('active');
    dockQuizBtn.setAttribute('aria-pressed', 'false');
  }
  // Only show the Quiz Session Summary modal after at least 1 question has been completed
  if (sessionResults.length > 0) {
    renderSessionSummaryCard();
  } else {
    closeQuizSummaryModal();
  }
  requestAnimationFrame(() => {
    closeContextWindow({ skipRender: true });
    if (hiddenByUserSet.size > 0 || hiddenKeys.size > 0) unhideAllMeshes({ keepContextWindow: true });
    restoreQuizVisualState();
    resetCameraToOverview();
    updateDissectionUI();
  });
}

if (startQuizBtn) startQuizBtn.addEventListener('click', startQuizSession);
if (endQuizBtn) endQuizBtn.addEventListener('click', endQuizSession);

function revealAnswer() {
  if (appMode !== 'quiz' || !quizSessionActive || !targetItem || isTransitioning || isRevealed) return;
  isRevealed = true;
  streak = 0;
  streakEl.textContent = streak;
  recordAttempt(targetKey, false);
  logSessionItemStatus(targetItem, 'Revealed');
  updateScoreDisplay();

  feedback.textContent = `Revealed: ${getDisplayNameForItem(targetItem)}`;
  feedback.className = 'hint';

  const revealMesh = meshMap.get(targetKey);
  if (revealMesh) {
    applyMeshVisualState(revealMesh);
    selectedExploreKeys.clear();
    selectedExploreKeys.add(targetKey);
    if (quizInteractionMode === 'find') {
      focusCameraOnMeshes([revealMesh]);
    }
    selectedExploreKey = targetKey;
  }
  const revealPair = targetItem.kind === 'organ' ? partsData[targetItem.key]?.pair : null;
  if (revealPair && meshMap.has(revealPair)) applyMeshVisualState(meshMap.get(revealPair));
  requestRender();
  renderQuizRevealedCard(targetItem);

  // Smoothly center/focus camera onto the revealed structure
  if (revealMesh && typeof focusCameraOnBone === 'function') {
    focusCameraOnBone(targetKey);
  }
  // Open Window automatically if the revealed structure is deep/occluded from the camera
  if (revealMesh && !isWindowActive() && typeof toggleOpenWindowForKey === 'function') {
    try {
      const box = new THREE.Box3().setFromObject(revealMesh);
      const center = box.getCenter(new THREE.Vector3());
      const toTarget = center.clone().sub(camera.position);
      const targetDist = toTarget.length();
      if (targetDist > 0.001) {
        const rc = new THREE.Raycaster(camera.position, toTarget.normalize(), 0.01, targetDist - 0.005);
        const visibleOthers = [];
        meshMap.forEach((m, mk) => {
          if (mk !== targetKey && mk !== revealPair && m.visible) visibleOthers.push(m);
        });
        const occHits = rc.intersectObjects(visibleOthers, false);
        if (occHits.length > 0) {
          toggleOpenWindowForKey(targetKey);
        }
      }
    } catch {
      // ignore occlusion check errors
    }
  }

  if (revealBtn) revealBtn.disabled = true;
  if (nextQuestionBtn) nextQuestionBtn.classList.remove('hidden');
}

// 14. Quiz Logic
function pickNextTarget() {
  // Always turn Hide Mode back OFF and restore structures hidden for the previous question
  if (hideMode) toggleHideMode(false);
  if (typeof hiddenByUserSet !== 'undefined' && hiddenByUserSet.size > 0) {
    unhideAllMeshes({ keepContextWindow: true });
  }
  if (typeof stopHighlightPulse === 'function') stopHighlightPulse();
  if (typeof _clearAllTransientHighlights === 'function') _clearAllTransientHighlights();
  if (typeof resetQuizStageForNextQuestion === 'function') {
    resetQuizStageForNextQuestion({ glideAnterior: true });
  } else if (isWindowActive()) {
    closeContextWindow({ skipRender: true });
    glideToAnteriorRegionPreset();
  }
  restoreQuizVisualState();
  isRevealed = false;
  if (revealBtn) revealBtn.disabled = false;
  if (nextQuestionBtn) nextQuestionBtn.classList.add('hidden');
  if (quizRevealedCardEl) {
    quizRevealedCardEl.classList.add('hidden');
    quizRevealedCardEl.innerHTML = '';
  }

  let pool = getQuizItemsForGenre(quizGenre);
  if (_dedicatedSessionMode === 'bone_landmarks') {
    const bonePins = getQuizItemsForGenre('bone', { includeLandmarks: true, ignoreLayerVisibility: true })
      .filter((it) => it.kind === 'pin');
    if (typeof _multiSelectQuizKeys !== 'undefined' && _multiSelectQuizKeys && _multiSelectQuizKeys.size > 0) {
      pool = bonePins.filter((it) => _multiSelectQuizKeys.has(it.key));
    } else {
      pool = bonePins;
    }
  } else if (_dedicatedSessionMode === 'muscle_attachments') {
    const allowedKeys = (typeof _multiSelectQuizKeys !== 'undefined' && _multiSelectQuizKeys && _multiSelectQuizKeys.size > 0)
      ? Array.from(_multiSelectQuizKeys)
      : Array.from(meshMap.keys());
    const metaPool = [];
    const seenKeys = new Set();
    for (let i = 0; i < allowedKeys.length; i++) {
      const k = allowedKeys[i];
      if (!k || seenKeys.has(k)) continue;
      seenKeys.add(k);
      const e = _resolveEntryForQuizKey(k);
      if (!e || getSystemIdForEntry(e) !== 'muscle') continue;
      const originVal = _stripMetaPrefix(_extractMetaField(e, 'origin'));
      const insVal = _stripMetaPrefix(_extractMetaField(e, 'insertion'));
      const innVal = _stripMetaPrefix(_extractMetaField(e, 'innervation'));
      if (quizInteractionMode === 'find') {
        if ((originVal || insVal || innVal) && meshMap.has(k)) {
          metaPool.push({ id: k, kind: 'organ', key: k, system: 'muscle' });
        }
      } else {
        if (originVal) metaPool.push({ id: `${k}::origin`, kind: 'meta', metaField: 'origin', key: k, system: 'muscle', answerText: originVal });
        if (insVal) metaPool.push({ id: `${k}::insertion`, kind: 'meta', metaField: 'insertion', key: k, system: 'muscle', answerText: insVal });
        if (innVal) metaPool.push({ id: `${k}::innervation`, kind: 'meta', metaField: 'innervation', key: k, system: 'muscle', answerText: innVal });
      }
    }
    pool = metaPool;
  } else if (typeof _multiSelectQuizKeys !== 'undefined' && _multiSelectQuizKeys && _multiSelectQuizKeys.size > 0) {
    const selPool = getQuizItemsForGenre('all').filter((item) => _multiSelectQuizKeys.has(item.key));
    if (selPool.length > 0) pool = selPool;
  } else if (typeof activeExamDeckIds !== 'undefined' && activeExamDeckIds.size > 0) {
    pool = getCombinedExamDeckItems();
  }
  // Mix in Origin/Insertion and Innervation questions when enabled by the user (~45% chance per question)
  // Never mix meta/MCQ items into Find on Model mode
  let metaExtras = [];
  if (!_dedicatedSessionMode && quizInteractionMode !== 'find' && (_includeOiInQuiz || _includeInnervationInQuiz)) {
    const seenKeys = new Set();
    for (let i = 0; i < pool.length; i++) {
      const k = pool[i]?.key;
      if (!k || seenKeys.has(k)) continue;
      seenKeys.add(k);
      const e = partsData[k];
      if (!e) continue;
      const sys = getSystemIdForEntry(e);
      if (_includeOiInQuiz && sys === 'muscle') {
        const originVal = _stripMetaPrefix(_extractMetaField(e, 'origin'));
        const insVal = _stripMetaPrefix(_extractMetaField(e, 'insertion'));
        if (originVal) metaExtras.push({ id: `${k}::origin`, kind: 'meta', metaField: 'origin', key: k, system: sys, answerText: originVal });
        if (insVal) metaExtras.push({ id: `${k}::insertion`, kind: 'meta', metaField: 'insertion', key: k, system: sys, answerText: insVal });
      }
      if (_includeInnervationInQuiz) {
        const innVal = _stripMetaPrefix(_extractMetaField(e, 'innervation'));
        if (innVal) metaExtras.push({ id: `${k}::innervation`, kind: 'meta', metaField: 'innervation', key: k, system: sys, answerText: innVal });
      }
    }
  }
  if (metaExtras.length > 0 && Math.random() < 0.45) {
    const metaCandidates = metaExtras.length > 1 && targetItem
      ? metaExtras.filter((it) => it.id !== targetItem.id)
      : metaExtras;
    pool = metaCandidates;
  } else if (metaExtras.length > 0 && !pool.length) {
    pool = metaExtras;
  }
  if (quizInteractionMode === 'find') {
    pool = pool.filter((item) => item && item.kind !== 'meta');
  }
  if (reviewMissedOnly) {
    pool = pool.filter((item) => Boolean(missedItems[item.id]));
  }
  if (flaggedOnlyMode) {
    pool = pool.filter((item) => Boolean(flaggedItems[item.key] || flaggedItems[item.id]));
  }
  if (typeof dueReviewOnlyMode === 'boolean' && dueReviewOnlyMode) {
    pool = pool.filter((item) => isSrsItemDue(item.id));
  }
  // Auto-populate default quiz pool from active/visible region meshes on fresh load
  // when no explicit review-filter mode is active and the selected genre happens to be empty
  if (!pool.length && !reviewMissedOnly && !flaggedOnlyMode && !(typeof dueReviewOnlyMode === 'boolean' && dueReviewOnlyMode)) {
    pool = getQuizItemsForGenre('all');
  }
  updateQuizGenreUI();

  if (!pool.length) {
    targetItem = null;
    targetKey = null;
    isTransitioning = false;
    updateQuizPromptBadge(null);
    if (mcOptionsEl) mcOptionsEl.innerHTML = '';
    resetHintsForTarget();
    if (appMode === 'quiz' && meshMap.size > 0) {
      feedback.textContent = flaggedOnlyMode
        ? 'No ★ flagged structures match this genre yet — bookmark structures in Explore Mode or after revealing!'
        : reviewMissedOnly
          ? 'No missed items left to review in this genre!'
          : 'Enable at least one layer or genre to continue quizzing.';
      feedback.className = reviewMissedOnly && !flaggedOnlyMode ? 'correct' : 'wrong';
    }
    return;
  }

  const candidates = pool.length > 1 && targetItem
    ? pool.filter((item) => item.id !== targetItem.id)
    : pool;
  const weights = candidates.map((item) => getBoneWeight(item.key));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  let r = Math.random() * totalWeight;
  let next = candidates[candidates.length - 1];
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      next = candidates[i];
      break;
    }
  }

  targetItem = next;
  targetKey = next.key;
  currentQuestionLoggedIdx = -1;
  currentQuestionAttempts = 0;
  missedCurrentQuestion = false;
  isTransitioning = false;

  if (appMode === 'quiz') {
    const activeRules = getActiveQuizRules(targetItem);
    syncBoneLandmarkViewToggleUI();
    syncQuizToolButtonsUI(activeRules);
    applyQuizFocusAndIsolation(targetItem);
    if (targetKey && meshMap.has(targetKey)) {
      if (activeRules.showIsoBodyToggle) {
        applyBoneLandmarkViewModeForTarget(targetItem);
      } else {
        if (activeRules.ghostMode === 'ghostboy' && _dedicatedSessionMode === 'muscle_attachments') {
          applyQuizGhost([targetKey]);
        }
        if (activeRules.autoFocusOnLoad) {
          focusCameraOnMeshes([meshMap.get(targetKey)]);
        }
        if (activeRules.autoOpenWindow) {
          ensureQuizWindowOpen(targetKey);
        }
      }
      // Pulse highlight rule driven by QUIZ_MODE_RULES (e.g. 'pulse3s' for O/I/Innervation)
      if (activeRules.highlightBehavior === 'pulse3s') {
        _clearQuizHighlightTimeout();
        _quizMetaHighlightExpired = false;
        pulseHighlightMesh(targetKey, 3000);
        const capturedKey = targetKey;
        const capturedPair = partsData[capturedKey]?.pair || null;
        const capturedId = targetItem.id;
        _quizHighlightTimeoutId = setTimeout(() => {
          _quizHighlightTimeoutId = null;
          if (!quizSessionActive || targetItem?.id !== capturedId) return;
          _quizMetaHighlightExpired = true;
          [capturedKey, capturedPair].filter(Boolean).forEach((k) => {
            if (typeof pulseHighlightKeys !== 'undefined') pulseHighlightKeys.delete(k);
            const m = meshMap.get(k);
            if (m) {
              releaseClonedMaterial(m);
              applyMeshVisualState(m);
            }
          });
          requestRender();
        }, 3000);
      }
    }
    renderMultipleChoiceOptions(targetItem, getQuizItemsForGenre(quizGenre));
  }

  resetHintsForTarget();
  input.value = '';
  if (appMode === 'quiz' && quizInteractionMode === 'type') input.focus({ preventScroll: true });
}

function updateScoreDisplay() {
  const answered = sessionLog.length;
  if (answered === 0) {
    scoreEl.textContent = '0';
    syncQuizFloatingSheetMeta();
    return;
  }
  const pct = Math.round((score / answered) * 100);
  const missLabel = wrongAttempts === 1 ? '1 miss' : `${wrongAttempts} misses`;
  scoreEl.textContent = `${score} / ${answered} (${pct}%) · ${missLabel}`;
  syncQuizFloatingSheetMeta();
}

function recordWrongGuess(item = targetItem) {
  currentQuestionAttempts++;
  missedCurrentQuestion = true;
  wrongAttempts++;
  streak = 0;
  streakEl.textContent = streak;
  recordAttempt(targetKey, false, item?.id);
  logSessionItemStatus(item, 'Missed', 'skipped');
  updateScoreDisplay();
}

function handleCorrect(message, cssClass, delayMs) {
  isTransitioning = true;
  currentQuestionAttempts++;
  if (!missedCurrentQuestion) {
    score++;
    streak++;
    if (streak > best) {
      best = streak;
      localStorage.setItem('skull_best_streak', best);
      bestEl.textContent = best;
    }
    recordAttempt(targetKey, true);
    logSessionItemStatus(targetItem, 'Correct', 'first-try');
  } else {
    logSessionItemStatus(targetItem, 'Missed', 'corrected');
  }
  updateScoreDisplay();
  streakEl.textContent = streak;

  feedback.textContent = message;
  feedback.className = cssClass;
  if (targetItem?.kind === 'organ') {
    const correctMesh = meshMap.get(targetKey);
    if (correctMesh) applyMeshVisualState(correctMesh);
    const pairKey = partsData[targetItem.key]?.pair;
    if (pairKey && meshMap.has(pairKey)) applyMeshVisualState(meshMap.get(pairKey));
    requestRender();
  }

  transitionTimer = setTimeout(() => {
    transitionTimer = null;
    pickNextTarget();
  }, delayMs);
}

function checkAnswer() {
  if (appMode !== 'quiz' || !targetItem || isTransitioning || isRevealed) return;
  const guess = normalizeAnswer(input.value);
  if (!guess) {
    input.focus({ preventScroll: true });
    return;
  }

  const rawAccepted = getAcceptedAnswersForItem(targetItem);
  const normalizedAccepted = rawAccepted.map(normalizeAnswer);

  if (normalizedAccepted.includes(guess)) {
    handleCorrect(`${tUI('quizCorrectPrefix')} (${getDisplayNameForItem(targetItem)})`, 'correct', 650);
    return;
  }

  if (!isExactMatchForOtherBone(guess, targetItem)) {
    let bestDist = Infinity;
    let bestSpelling = null;

    for (let i = 0; i < normalizedAccepted.length; i++) {
      const candidate = normalizedAccepted[i];
      const maxDist = maxAllowedTypos(candidate);
      if (maxDist === 0 || Math.abs(guess.length - candidate.length) > maxDist) continue;
      const dist = levenshtein(guess, candidate);
      if (dist > 0 && dist <= maxDist && dist < bestDist) {
        bestDist = dist;
        bestSpelling = rawAccepted[i];
      }
    }

    if (bestSpelling) {
      handleCorrect(`Close enough! Exact spelling: ${stripSideFromQuizText(bestSpelling)}`, 'close', 1150);
      return;
    }
  }

  recordWrongGuess(targetItem);
  feedback.textContent = 'Not quite — try again or use a hint.';
  feedback.className = 'wrong';
  input.focus({ preventScroll: true });
}

document.getElementById('quiz-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (isRevealed) {
    feedback.textContent = '';
    feedback.className = '';
    pickNextTarget();
    return;
  }
  checkAnswer();
});
document.getElementById('submit-btn').addEventListener('click', checkAnswer);
document.getElementById('hint-btn').addEventListener('click', showNextHint);
if (nextLetterBtn) nextLetterBtn.addEventListener('click', showNextLetterHint);
if (revealBtn) revealBtn.addEventListener('click', revealAnswer);
if (nextQuestionBtn) {
  nextQuestionBtn.addEventListener('click', () => {
    feedback.textContent = '';
    feedback.className = '';
    pickNextTarget();
  });
}
document.getElementById('skip-btn').addEventListener('click', () => {
  if (appMode !== 'quiz' || !quizSessionActive || !targetItem || isTransitioning) return;
  recordAttempt(targetKey, false);
  logSessionItemStatus(targetItem, 'Missed');
  updateScoreDisplay();
  feedback.textContent = `Skipped — that was ${getDisplayNameForItem(targetItem)}.`;
  feedback.className = '';
  streak = 0;
  streakEl.textContent = streak;
  pickNextTarget();
});

// 15. Responsive Device Layout, Resize, Collapsible Sidebar & Animation Loop
let uiLayoutPreference = localStorage.getItem(UI_LAYOUT_STORAGE_KEY) || 'auto';
if (!['auto', 'phone', 'tablet', 'desktop'].includes(uiLayoutPreference)) {
  uiLayoutPreference = 'auto';
}
let activeDeviceLayout = 'desktop';

function detectDeviceLayout() {
  const w = window.innerWidth;
  if (w <= 768) return 'phone';
  if (w <= 1024) return 'tablet';
  return 'desktop';
}

function resolveActiveLayout(pref = uiLayoutPreference) {
  return pref === 'auto' ? detectDeviceLayout() : pref;
}

function setFloatingInfoExpanded(expanded) {
  if (!floatingInfoSheet) return;
  // Never allow an active quiz card to collapse into an empty stub box —
  // redirect any collapse call straight to minimizeQuizPanel().
  if (!expanded && quizSessionActive && floatingInfoSheet.classList.contains('quiz-sheet-mode')) {
    minimizeQuizPanel();
    return;
  }
  floatingInfoSheet.classList.toggle('expanded', expanded);
  if (floatingInfoToggle) {
    floatingInfoToggle.setAttribute('aria-expanded', String(expanded));
  }
  if (floatingInfoToggleLabel) {
    const lbl = expanded ? (tUI('tapToCollapse') || 'Tap to collapse') : (tUI('tapToExpand') || 'Tap to expand');
    floatingInfoToggleLabel.textContent = lbl;
  }
  if (typeof scheduleCourseTraceOverlaySync === 'function') scheduleCourseTraceOverlaySync();
}

let preferredInfoSheetExpanded = localStorage.getItem('anatomy_info_sheet_expanded') === 'true';

function showFloatingInfoSheet({ resetExpanded = false } = {}) {
  if (!floatingInfoSheet) return;
  if (quizSessionActive && floatingInfoSheet.classList.contains('quiz-sheet-mode')) {
    floatingInfoSheet.classList.remove('hidden');
    return;
  }
  if (appMode !== 'explore') {
    floatingInfoSheet.classList.add('hidden');
    return;
  }
  setFloatingInfoExpanded(preferredInfoSheetExpanded);
  floatingInfoSheet.classList.remove('hidden');
  if (typeof updateFloatingShowAllPill === 'function') updateFloatingShowAllPill();
  if (typeof scheduleCourseTraceOverlaySync === 'function') scheduleCourseTraceOverlaySync();
}

function hideFloatingInfoSheet({ force = false } = {}) {
  if (!floatingInfoSheet) return;
  // Never hide the active Quiz card during canvas/explore interaction while a quiz is running
  if (!force && quizSessionActive && floatingInfoSheet.classList.contains('quiz-sheet-mode')) {
    return;
  }
  floatingInfoSheet.classList.add('hidden');
  setFloatingInfoExpanded(false);
  if (typeof activeCourseTraceKey !== 'undefined' && activeCourseTraceKey && typeof clearCourseTrace === 'function') {
    clearCourseTrace({ skipRefresh: true });
  }
  if (typeof clearTempCourseOverlay === 'function') clearTempCourseOverlay();
  if (typeof searchFocusState !== 'undefined' && searchFocusState && typeof clearSearchFocus === 'function') {
    clearSearchFocus();
  } else if (typeof refreshExploreHighlights === 'function') {
    refreshExploreHighlights();
  }
  if (typeof updateFloatingShowAllPill === 'function') updateFloatingShowAllPill();
}

function mountExploreCardForLayout(layout) {
  if (!exploreCard || !explorePanel) return;
  if (floatingInfoBody) {
    if (exploreCard.parentElement !== floatingInfoBody) {
      floatingInfoBody.appendChild(exploreCard);
    }
    if (appMode === 'explore' && !exploreCard.classList.contains('hidden')) {
      showFloatingInfoSheet({ resetExpanded: false });
    } else {
      hideFloatingInfoSheet();
    }
  } else if (exploreCard.parentElement !== explorePanel) {
    explorePanel.appendChild(exploreCard);
  }
}

function applyLayoutMode(pref = uiLayoutPreference, { persist = true } = {}) {
  if (!['auto', 'phone', 'tablet', 'desktop'].includes(pref)) pref = 'auto';
  uiLayoutPreference = pref;
  if (persist) {
    localStorage.setItem(UI_LAYOUT_STORAGE_KEY, uiLayoutPreference);
  }
  activeDeviceLayout = resolveActiveLayout(uiLayoutPreference);
  document.body.dataset.layout = activeDeviceLayout;

  layoutButtons.forEach((btn) => {
    const isActive = btn.dataset.layoutChoice === uiLayoutPreference;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });

  mountExploreCardForLayout(activeDeviceLayout);
  resizeViewport();
}

layoutButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const choice = btn.dataset.layoutChoice;
    if (!choice) return;
    applyLayoutMode(choice, { persist: true });
  });
});

if (floatingInfoToggle) {
  floatingInfoToggle.addEventListener('click', () => {
    if (!floatingInfoSheet) return;
    // During an active quiz, collapsing shrinks cleanly into the slim floating side tab
    // (never leaving a blank stub box behind).
    if (quizSessionActive && floatingInfoSheet.classList.contains('quiz-sheet-mode')) {
      minimizeQuizPanel();
      return;
    }
    const nextExpanded = !floatingInfoSheet.classList.contains('expanded');
    preferredInfoSheetExpanded = nextExpanded;
    try {
      localStorage.setItem('anatomy_info_sheet_expanded', String(nextExpanded));
    } catch {
      // ignore quota errors
    }
    setFloatingInfoExpanded(nextExpanded);
  });
}

if (floatingInfoClose) {
  floatingInfoClose.addEventListener('click', () => {
    if (quizSessionActive) {
      endQuizSession();
      return;
    }
    hideFloatingInfoSheet();
  });
}

let _lastPinCamDist = -1;
function updatePinScales(force = false) {
  if (!activePinEntries || !activePinEntries.length) return;
  const dist = camera.position.distanceTo(controls.target);
  if (!force && Math.abs(dist - _lastPinCamDist) < 0.08) return;
  _lastPinCamDist = dist;
  const isCompact = isMobileNarrow() || IS_TOUCH_DEVICE;
  const refDist = isCompact ? 4.2 : 3.6;
  const s = isCompact
    ? Math.max(0.45, Math.min(0.95, dist / refDist))
    : Math.max(0.55, Math.min(1.15, dist / refDist));
  for (let i = 0; i < activePinEntries.length; i++) {
    const m = activePinEntries[i]?.mesh;
    if (m) m.scale.setScalar(s);
  }
}

function resizeViewport() {
  const w = Math.max(1, viewport.clientWidth);
  const h = Math.max(1, viewport.clientHeight);
  _cachedVpW = w;
  _cachedVpH = h;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, (IS_TOUCH_DEVICE || window.innerWidth <= 1024) ? 1.5 : 2));
  renderer.setSize(w, h);
  updatePinScales(true);
  if (typeof abdomenGridActive === 'boolean' && abdomenGridActive && typeof updateAbdomenGridProjection === 'function') {
    if (abdomenGridOverlayEl) abdomenGridOverlayEl._lastProjKey = null;
    updateAbdomenGridProjection();
  }
  if (typeof scheduleCourseTraceOverlaySync === 'function') scheduleCourseTraceOverlaySync();
  requestRender();
}

function setSidebarCollapsed(collapsed) {
  // Right sidebar is retired permanently; keep collapsed class active
  document.body.classList.add('sidebar-collapsed');
  if (typeof scheduleCourseTraceOverlaySync === 'function') scheduleCourseTraceOverlaySync();
}

applyLayoutMode(uiLayoutPreference, { persist: false });

if (sidebarToggleBtn) {
  sidebarToggleBtn.addEventListener('click', () => {
    setSidebarCollapsed(!document.body.classList.contains('sidebar-collapsed'));
  });
  // Start with the Controls drawer collapsed so 85-90% of the 3D canvas stays open
  setSidebarCollapsed(true);
}

// Top-right quick theme toggle pill
const hudThemeQuickBtn = document.getElementById('hud-theme-quick-btn');
if (hudThemeQuickBtn) {
  hudThemeQuickBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    setAppearanceMode(currentAppearanceMode === 'light' ? 'dark' : 'light');
  });
}

// Top-left compact region switcher dropdown
const hudRegionWrapEl = document.getElementById('hud-region-wrap');
const hudRegionTriggerBtn = document.getElementById('hud-region-trigger');
const hudRegionMenuEl = document.getElementById('hud-region-menu');
function closeHudRegionMenu() {
  if (hudRegionMenuEl) hudRegionMenuEl.classList.add('hidden');
  if (hudRegionTriggerBtn) hudRegionTriggerBtn.setAttribute('aria-expanded', 'false');
}
if (hudRegionTriggerBtn && hudRegionMenuEl) {
  hudRegionTriggerBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const willOpen = hudRegionMenuEl.classList.contains('hidden');
    if (willOpen && typeof closeDockPopover === 'function') closeDockPopover();
    hudRegionMenuEl.classList.toggle('hidden', !willOpen);
    hudRegionTriggerBtn.setAttribute('aria-expanded', String(willOpen));
  });
  hudRegionMenuEl.querySelectorAll('[data-hud-region]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const rk = btn.dataset.hudRegion;
      if (rk && typeof toggleRegion === 'function') toggleRegion(rk);
      closeHudRegionMenu();
    });
  });
  document.addEventListener('click', (ev) => {
    if (hudRegionWrapEl && !hudRegionWrapEl.contains(ev.target)) {
      closeHudRegionMenu();
    }
  });
}

// Centered Floating Bottom Dock + Portal Popover Controller
const mobileControlsPillsEl = document.getElementById('mobile-controls-pills');
const mobilePillButtons = Array.from(document.querySelectorAll('.mobile-pill-btn'));
const sidebarPanelEl = document.getElementById('sidebar');
const dockPopoverEl = document.getElementById('dock-popover');
const dockPopoverTitleEl = document.getElementById('dock-popover-title');
const dockPopoverBodyEl = document.getElementById('dock-popover-body');
const dockPopoverCloseBtn = document.getElementById('dock-popover-close');

const DOCK_SECTION_MAP = {
  '#layers-box': ['#layers-box'],
  '#dissection-box': ['#dissection-box'],
  '#systems-box': ['#systems-box'],
  '#view-tools-box': ['#view-tools-box'],
  '.search-box': ['.search-box'],
  '#quiz-panel': ['#quiz-panel'],
  '.mode-toggle': ['.mode-toggle', '.layout-switcher-box', '#header-lang-group', '.sidebar-header .header-actions']
};
const _dockSectionHomes = new Map();
const _dockHostedEls = [];
let _activeDockTarget = null;

function _saveDockHome(el) {
  if (!el || _dockSectionHomes.has(el) || !el.parentElement) return;
  const anchor = document.createComment('dock-home');
  el.parentElement.insertBefore(anchor, el);
  _dockSectionHomes.set(el, anchor);
}

function closeDockPopover() {
  while (_dockHostedEls.length > 0) {
    const el = _dockHostedEls.pop();
    const anchor = _dockSectionHomes.get(el);
    if (anchor && anchor.parentElement) {
      anchor.parentElement.insertBefore(el, anchor.nextSibling);
    } else if (sidebarPanelEl) {
      sidebarPanelEl.appendChild(el);
    }
  }
  if (dockPopoverEl) dockPopoverEl.classList.add('hidden');
  mobilePillButtons.forEach((b) => b.classList.remove('active'));
  _activeDockTarget = null;
  if (typeof scheduleCourseTraceOverlaySync === 'function') scheduleCourseTraceOverlaySync();
}

function openDockPopover(targetSel, triggerBtn) {
  if (!dockPopoverEl || !dockPopoverBodyEl || !targetSel) return;
  // Always dismiss any stale summary modal before opening the Quiz tab
  if (targetSel === '#quiz-panel') {
    closeQuizSummaryModal();
    if (quizSessionActive) {
      // Never end or reset the active quiz when clicking QUIZ MODE in the bottom menu —
      // always restore/focus the active floating quiz card to the exact same question & score!
      restoreQuizPanel();
      return;
    }
  }
  if (_activeDockTarget === targetSel) {
    closeDockPopover();
    return;
  }
  closeDockPopover();
  closeHudRegionMenu();
  if (!document.body.classList.contains('sidebar-collapsed')) {
    setSidebarCollapsed(true);
  }
  const selectors = DOCK_SECTION_MAP[targetSel] || [targetSel];
  selectors.forEach((sel) => {
    const el = document.querySelector(sel);
    if (!el) return;
    _saveDockHome(el);
    dockPopoverBodyEl.appendChild(el);
    _dockHostedEls.push(el);
  });
  if (!_dockHostedEls.length) return;
  const titleKey = triggerBtn?.dataset?.dockTitleI18n;
  if (dockPopoverTitleEl) {
    dockPopoverTitleEl.textContent = (titleKey ? tUI(titleKey) : null) || triggerBtn?.textContent?.trim() || 'Tools';
  }
  dockPopoverEl.classList.remove('hidden');
  mobilePillButtons.forEach((b) => b.classList.toggle('active', b === triggerBtn));
  _activeDockTarget = targetSel;
  // Opening Quiz setup keeps Explore hover/click alive until the user actually clicks Start Quiz
  if (targetSel === '#quiz-panel') {
    const qp = document.getElementById('quiz-panel');
    if (qp) qp.classList.remove('hidden');
    if (typeof updateMultiSelectQuizBanner === 'function') updateMultiSelectQuizBanner();
  }
  if (targetSel === '.search-box' && searchInputEl) {
    requestAnimationFrame(() => searchInputEl.focus({ preventScroll: true }));
  }
  if (typeof scheduleCourseTraceOverlaySync === 'function') scheduleCourseTraceOverlaySync();
}

if (dockPopoverCloseBtn) {
  dockPopoverCloseBtn.addEventListener('click', () => closeDockPopover());
}

if (mobileControlsPillsEl) {
  mobilePillButtons.forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const sel = btn.getAttribute('data-slide-target');
      openDockPopover(sel, btn);
    });
  });
}

renderer.domElement.addEventListener('pointerdown', () => {
  closeHudRegionMenu();
  // Never dismiss an active quiz panel when orbiting, zooming, or tapping the 3D canvas
  if (_activeDockTarget && !hideMode && !(quizSessionActive && _activeDockTarget === '#quiz-panel')) {
    closeDockPopover();
  }
}, { passive: true });

window.addEventListener('resize', () => {
  if (uiLayoutPreference === 'auto') {
    applyLayoutMode('auto', { persist: false });
  } else {
    resizeViewport();
  }
});

const _pinLeaderSvgEl = document.getElementById('pin-leader-svg');
const _pinCalloutLayerEl = document.getElementById('pin-callout-layer');

// Extracted to ./src/labels.js (zero circular imports, module-level scratch Vector3/Box3 reuse)
function updatePinCalloutLayout() {
  _updatePinCalloutLayoutImpl({
    pinLeaderSvgEl: _pinLeaderSvgEl,
    pinCalloutLayerEl: _pinCalloutLayerEl,
    activePinGroup,
    activeCourseTraceKey,
    pinDisplayMode,
    cachedVpW: _cachedVpW,
    cachedVpH: _cachedVpH,
    activePinEntries,
    activeActionLabelEl,
    activeActionLabelParent,
    activePinParent,
    viewport,
    camera
  });
}

function animate() {
  requestAnimationFrame(animate);

  let lerping = false;
  if (_camTransition) {
    const t = Math.min(1, (performance.now() - _camTransition.startMs) / Math.max(1, _camTransition.durationMs));
    const ease = 1 - Math.pow(1 - t, 3);
    controls.target.lerpVectors(_camTransition.startTarget, _camTransition.endTarget, ease);
    camera.position.lerpVectors(_camTransition.startPos, _camTransition.endPos, ease);
    lerping = true;
    if (t >= 1) {
      _camTransition = null;
      targetLerpGoal = null;
      cameraLerpGoal = null;
    }
  } else {
    if (targetLerpGoal) {
      lerping = true;
      controls.target.lerp(targetLerpGoal, 0.14);
      if (controls.target.distanceTo(targetLerpGoal) < 0.002) {
        controls.target.copy(targetLerpGoal);
        targetLerpGoal = null;
      }
    }

    if (cameraLerpGoal) {
      lerping = true;
      camera.position.lerp(cameraLerpGoal, 0.12);
      if (camera.position.distanceTo(cameraLerpGoal) < 0.005) {
        camera.position.copy(cameraLerpGoal);
        cameraLerpGoal = null;
      }
    }
  }

  controls.update();

  // Demand-based rendering: skip GPU render + DOM callout pass when camera and scene are idle
  // (keep animating smoothly while Course Trace step-through pulse is active)
  const coursePulseActive = Boolean(activeCourseTraceKey && isCourseTraceStepActive());
  const cvsFlowActive = isFullBodyCvsFlowActive();
  const camMoved =
    camera.position.distanceToSquared(_prevAnimCamPos) > 1e-8 ||
    controls.target.distanceToSquared(_prevAnimTarget) > 1e-8;
  if (!needsRender && !lerping && !camMoved && !coursePulseActive && !cvsFlowActive) {
    return;
  }
  needsRender = false;
  _prevAnimCamPos.copy(camera.position);
  _prevAnimTarget.copy(controls.target);

  const frameStartMs = performance.now();
  if (cvsFlowActive) {
    updateFullBodyCvsFlow(frameStartMs * 0.001);
  } else if (coursePulseActive) {
    updateCourseTraceFlowPulse(frameStartMs * 0.001, meshMap);
  }
  updatePinScales(false);
  renderer.render(scene, camera);

  // Fade & defer non-essential DOM/SVG/callout syncs during active camera transitions or user orbit,
  // prioritizing camera + mesh draw calls, and run ONE clean layout pass when settled.
  const isActivelyOrbiting = Boolean(_isOrbiting || _isPointerButtonDown);
  const deferOverlays = lerping || isActivelyOrbiting;
  const wasDeferringOverlays = Boolean(animate._wasDeferringOverlays);
  animate._wasDeferringOverlays = deferOverlays;
  const justSettled = wasDeferringOverlays && !deferOverlays;
  const overlayOpacity = deferOverlays ? '0.22' : '1';
  if (_pinCalloutLayerEl && _pinCalloutLayerEl._lastOp !== overlayOpacity) {
    _pinCalloutLayerEl.style.opacity = overlayOpacity;
    _pinCalloutLayerEl._lastOp = overlayOpacity;
  }
  if (_pinLeaderSvgEl && _pinLeaderSvgEl._lastOp !== overlayOpacity) {
    _pinLeaderSvgEl.style.opacity = overlayOpacity;
    _pinLeaderSvgEl._lastOp = overlayOpacity;
  }
  const courseOverlayEl = getCourseOverlayEl();
  const courseOpacity = isCourseTraceStepActive() ? '1' : (lerping && !isActivelyOrbiting ? '1' : overlayOpacity);
  if (courseOverlayEl && courseOverlayEl._lastOp !== courseOpacity) {
    courseOverlayEl.style.opacity = courseOpacity;
    courseOverlayEl._lastOp = courseOpacity;
  }

  if (!deferOverlays || justSettled) {
    if (!_isScrubbingSlice) {
      updatePinCalloutLayout();
      if (typeof window !== 'undefined' && window.__abdomenGridReady && typeof updateAbdomenGridProjection === 'function') {
        updateAbdomenGridProjection();
      }
      if (activeCourseTraceKey && typeof syncCourseTraceOverlay === 'function') {
        syncCourseTraceOverlay();
      }
    }
    if (sliceAxis !== 'off' && _sliceMeshBounds.length) {
      const minV = sceneWorldBounds.min[sliceAxis];
      const maxV = sceneWorldBounds.max[sliceAxis];
      updateSliceCalloutOverlay(minV + (maxV - minV) * (slicePercent / 100));
    }
  }
  const dt = performance.now() - frameStartMs;
  const _hasGhostNow = Boolean(tempGhostBodyGroup && tempGhostBodyGroup.visible);
  const _hasClipNow = Boolean(
    sliceAxis !== 'off' ||
    (surgicalClippedMaterials && surgicalClippedMaterials.size > 0)
  );
  const _perfMode = _hasGhostNow && _hasClipNow ? 'ghost+clip' : _hasGhostNow ? 'ghost' : _hasClipNow ? 'clip' : 'normal';
  if (_perfMode !== animate._lastLoggedPerfMode && (frameStartMs - _lastPerfLogMs >= 1000 || !animate._lastLoggedPerfMode)) {
    animate._lastLoggedPerfMode = _perfMode;
    _lastPerfLogMs = frameStartMs;
    const renderState = _inspectVisibleRenderState();
    console.log('[Perf]', {
      mode: _perfMode,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      programs: renderer.info.programs ? renderer.info.programs.length : 0,
      uniqueMaterials: renderState.uniqueMaterials,
      shadowAutoUpdate: renderer.shadowMap.autoUpdate,
      frameMs: Math.round(dt * 100) / 100
    });
    if (renderState.uniqueMaterials > 64 && !animate._loggedMatSprawlModes?.has(_perfMode)) {
      if (!animate._loggedMatSprawlModes) animate._loggedMatSprawlModes = new Set();
      animate._loggedMatSprawlModes.add(_perfMode);
      console.warn('[MaterialSprawl]', { mode: _perfMode, uniqueMaterials: renderState.uniqueMaterials, topMaterials: renderState.topMaterials });
    }
  }
}
animate();

// Init
const SKIP_INTRO_STORAGE_KEY = 'skipIntro';
const introOverlayEl = document.getElementById('intro-overlay');
const introLangBtns = Array.from(document.querySelectorAll('.intro-lang-btn'));
const introModeBtns = Array.from(document.querySelectorAll('.intro-mode-btn'));
const introRegionBtns = Array.from(document.querySelectorAll('.intro-region-btn'));
const introProgressTextEl = document.getElementById('intro-progress-text');
const introProgressPctEl = document.getElementById('intro-progress-pct');
const introProgressFillEl = document.getElementById('intro-progress-fill');
const introCtaBtn = document.getElementById('intro-cta-btn');
const introSkipCheckbox = document.getElementById('intro-skip-checkbox');
const reopenIntroBtn = document.getElementById('reopen-intro-btn');

let introSelectedMode = 'explore';
const introSelectedRegions = new Set(['head_neck']);
let introFullBodySelected = false;
let introLoadPct = 0;
let introModelReady = false;
let introPendingEnter = false;
let introProgressStatusOverride = null;

function syncIntroOverlayUI() {
  if (!introOverlayEl) return;
  introOverlayEl.setAttribute('dir', uiLang === 'ar' ? 'rtl' : 'ltr');
  introOverlayEl.setAttribute('lang', uiLang);
  syncIntroThemeToggleBtn();
  introLangBtns.forEach((b) => b.classList.toggle('active', b.dataset.introLang === uiLang));
  introModeBtns.forEach((b) => b.classList.toggle('active', b.dataset.introMode === introSelectedMode));
  introRegionBtns.forEach((b) => {
    const r = b.dataset.introRegion;
    const isActive = r === 'full_body'
      ? introFullBodySelected
      : (!introFullBodySelected && introSelectedRegions.has(r));
    b.classList.toggle('active', isActive);
    b.setAttribute('aria-pressed', String(isActive));
  });
  if (introProgressTextEl) {
    introProgressTextEl.textContent = introModelReady
      ? tUI('introReady')
      : (introProgressStatusOverride || tUI('introLoading'));
  }
  if (introProgressPctEl) introProgressPctEl.textContent = `${introLoadPct}%`;
  if (introProgressFillEl) introProgressFillEl.style.width = `${Math.max(0, introLoadPct)}%`;
  if (introCtaBtn) {
    introCtaBtn.classList.toggle('ready', introModelReady);
    if (introPendingEnter && !introModelReady) {
      introCtaBtn.textContent = tUI('introEnteringWhenReady');
    } else {
      introCtaBtn.textContent = introSelectedMode === 'quiz' ? tUI('introStartQuiz') : tUI('introEnterAtlas');
    }
  }
}

function showIntroOverlay() {
  if (!introOverlayEl) return;
  introPendingEnter = false;
  if (introSkipCheckbox) {
    introSkipCheckbox.checked = localStorage.getItem(SKIP_INTRO_STORAGE_KEY) === 'true';
  }
  syncIntroOverlayUI();
  introOverlayEl.classList.remove('is-hidden');
}

function finalizeIntroEntry() {
  if (!introOverlayEl) return;
  introPendingEnter = false;
  if (introSkipCheckbox) {
    localStorage.setItem(SKIP_INTRO_STORAGE_KEY, introSkipCheckbox.checked ? 'true' : 'false');
  }
  if (introSelectedMode === 'quiz') {
    const quizDockBtn = document.getElementById('dock-quiz-btn');
    if (typeof openDockPopover === 'function') {
      openDockPopover('#quiz-panel', quizDockBtn);
    }
  } else if (appMode !== 'explore') {
    setAppMode('explore');
  }
  const desiredSet = introFullBodySelected
    ? new Set(INDIVIDUAL_REGIONS)
    : new Set(introSelectedRegions.size > 0 ? introSelectedRegions : ['head_neck']);
  const isSameSelection = desiredSet.size === activeRegions.size && Array.from(desiredSet).every((r) => activeRegions.has(r));
  introOverlayEl.classList.add('is-hidden');
  if (loadingOverlayEl) loadingOverlayEl.classList.add('hidden');
  if (!isSameSelection && !isRegionLoading) {
    activeRegions.clear();
    desiredSet.forEach((r) => activeRegions.add(r));
    updateRegionButtonsUI();
    clearLoadedRegionScene();
    loadGLBHeadNeck();
  } else if (
    typeof startWalkthrough === 'function' &&
    (!wtOverlayEl || wtOverlayEl.classList.contains('hidden')) &&
    localStorage.getItem('anatomyAtlasWalkthroughSeen') !== 'true'
  ) {
    if (wtAutoStartTimer) clearTimeout(wtAutoStartTimer);
    wtAutoStartTimer = setTimeout(() => {
      wtAutoStartTimer = null;
      if (wtOverlayEl && wtOverlayEl.classList.contains('hidden')) {
        startWalkthrough();
      }
    }, 450);
  }
}

function resetIntroLoadProgress(statusText = null) {
  introLoadPct = 0;
  introModelReady = false;
  introProgressStatusOverride = statusText;
  if (introProgressFillEl) {
    introProgressFillEl.style.transition = 'none';
    introProgressFillEl.style.width = '0%';
    void introProgressFillEl.offsetWidth;
    introProgressFillEl.style.transition = 'width 0.28s ease-out';
  }
  if (loadingBarFillEl) {
    loadingBarFillEl.style.transition = 'none';
    loadingBarFillEl.style.width = '0%';
    void loadingBarFillEl.offsetWidth;
    loadingBarFillEl.style.transition = 'width 0.28s ease-out';
  }
  syncIntroOverlayUI();
}

let _shaderPrewarmScheduled = false;
function scheduleClipShaderPrewarm() {
  if (_shaderPrewarmScheduled) return;
  _shaderPrewarmScheduled = true;
  const run = () => {
    try {
      if (typeof renderer === 'undefined' || !renderer || typeof renderer.compile !== 'function') return;
      if (typeof sliceAxis !== 'undefined' && sliceAxis !== 'off') return;
      if (!scene || !camera) return;
      const prevPlanes = renderer.clippingPlanes;
      const prevLocal = renderer.localClippingEnabled;
      renderer.localClippingEnabled = true;
      renderer.clippingPlanes = [slicePlane];
      renderer.compile(scene, camera);
      renderer.clippingPlanes = prevPlanes;
      renderer.localClippingEnabled = prevLocal;
      if (typeof console !== 'undefined' && console.debug) {
        console.debug('[Perf:Prewarm] Clip shader variants compiled off hot path.', {
          programs: renderer.info.programs ? renderer.info.programs.length : 0
        });
      }
    } catch (_) {
      // Non-fatal; Three.js compiles lazily if prewarm fails.
    }
  };
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(run, { timeout: 2500 });
  } else {
    setTimeout(run, 1200);
  }
}

function updateIntroLoadProgress(pct, isReady = false) {
  introLoadPct = Math.max(introLoadPct, Math.min(100, Math.round(pct)));

  if (isReady) {
    introLoadPct = 100;
    introModelReady = true;
    introProgressStatusOverride = null;
    scheduleClipShaderPrewarm();
    if (typeof window !== 'undefined' && window.location?.hash) {
      const parsed = parseStateSnapshot(window.location.hash);
      if (parsed) {
        setTimeout(() => applyViewerSnapshot(parsed), 250);
      }
    }
  }
  syncIntroOverlayUI();
  if (introModelReady && introPendingEnter) {
    finalizeIntroEntry();
  }
  if (
    isReady &&
    typeof startWalkthrough === 'function' &&
    (!introOverlayEl || introOverlayEl.classList.contains('is-hidden')) &&
    (!wtOverlayEl || wtOverlayEl.classList.contains('hidden')) &&
    localStorage.getItem('anatomyAtlasWalkthroughSeen') !== 'true'
  ) {
    if (wtAutoStartTimer) clearTimeout(wtAutoStartTimer);
    wtAutoStartTimer = setTimeout(() => {
      wtAutoStartTimer = null;
      if (wtOverlayEl && wtOverlayEl.classList.contains('hidden')) {
        startWalkthrough();
      }
    }, 450);
  }
}

if (introOverlayEl) {
  document.querySelectorAll('[data-intro-theme-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setAppearanceMode(btn.dataset.introThemeMode, { persist: true });
    });
  });
  document.querySelectorAll('[data-accent-scheme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setAccentScheme(btn.dataset.accentScheme, { persist: true });
    });
  });
  introLangBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = btn.dataset.introLang;
      if (!nextLang || !UI_STRINGS[nextLang]) return;
      uiLang = nextLang;
      localStorage.setItem(UI_LANG_STORAGE_KEY, uiLang);
      applyLanguageUI();
      syncIntroOverlayUI();
    });
  });
  introModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.introMode;
      if (!nextMode) return;
      introSelectedMode = nextMode;
      syncIntroOverlayUI();
    });
  });
  introRegionBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextRegion = btn.dataset.introRegion;
      if (!nextRegion) return;
      if (nextRegion === 'full_body') {
        const wasAlreadyFull = introFullBodySelected && INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r));
        introFullBodySelected = true;
        introSelectedRegions.clear();
        if (!wasAlreadyFull) {
          resetIntroLoadProgress('Loading Full Body...');
          INDIVIDUAL_REGIONS.forEach((r) => activeRegions.add(r));
          updateRegionButtonsUI();
          clearLoadedRegionScene();
          loadGLBHeadNeck();
        } else {
          syncIntroOverlayUI();
        }
        return;
      } else if (introFullBodySelected) {
        introFullBodySelected = false;
        introSelectedRegions.clear();
        introSelectedRegions.add(nextRegion);
      } else if (introSelectedRegions.has(nextRegion)) {
        if (introSelectedRegions.size > 1) {
          introSelectedRegions.delete(nextRegion);
        }
      } else {
        introSelectedRegions.add(nextRegion);
      }
      syncIntroOverlayUI();
    });
  });
  const introSecondaryBtn = document.getElementById('intro-secondary-cta-btn');
  if (introSecondaryBtn) {
    introSecondaryBtn.addEventListener('click', () => {
      introSelectedMode = 'explore';
      if (introModelReady) {
        finalizeIntroEntry();
      } else {
        introPendingEnter = true;
        syncIntroOverlayUI();
      }
    });
  }
  const introRegionsCardBtn = document.getElementById('intro-regions-card-btn');
  const introRegionsDrawerEl = document.getElementById('intro-regions-drawer');
  if (introRegionsCardBtn && introRegionsDrawerEl) {
    introRegionsCardBtn.addEventListener('click', () => {
      introRegionsCardBtn.classList.toggle('active');
      introRegionsDrawerEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }
  if (introCtaBtn) {
    introCtaBtn.addEventListener('click', () => {
      if (introModelReady) {
        finalizeIntroEntry();
      } else {
        introPendingEnter = true;
        syncIntroOverlayUI();
      }
    });
  }
  if (reopenIntroBtn) {
    reopenIntroBtn.addEventListener('click', () => {
      try {
        const themePanel = document.getElementById('theme-panel');
        const themeBtn = document.getElementById('theme-toggle-btn');
        if (themePanel && !themePanel.classList.contains('hidden')) {
          themePanel.classList.add('hidden');
          if (themeBtn) themeBtn.setAttribute('aria-expanded', 'false');
        }
      } catch {}
      showIntroOverlay();
    });
  }
  if (localStorage.getItem(SKIP_INTRO_STORAGE_KEY) !== 'true') {
    showIntroOverlay();
  }
}

// --- 15b. First-time Interactive Walkthrough ---
const WALKTHROUGH_SEEN_KEY = 'anatomyAtlasWalkthroughSeen';
const wtOverlayEl = document.getElementById('walkthrough-overlay');
const wtSpotlightEl = document.getElementById('walkthrough-spotlight');
const wtCardEl = document.getElementById('walkthrough-card');
const wtStepEl = document.getElementById('walkthrough-step');
const wtTitleEl = document.getElementById('walkthrough-title');
const wtBodyEl = document.getElementById('walkthrough-body');
const wtSkipBtn = document.getElementById('walkthrough-skip');
const wtBackBtn = document.getElementById('walkthrough-back');
const wtNextBtn = document.getElementById('walkthrough-next');
let wtStepIdx = 0;
let isTransitioningTourStep = false;
let wtAutoStartTimer = null;

function wtSelectSampleStructure() {
  try {
    let targetKey = null;
    meshMap.forEach((_, key) => {
      if (targetKey) return;
      const en0 = (partsData[key]?.answers?.en?.[0] || key).toLowerCase();
      if (en0 === 'mandible') targetKey = key;
    });
    if (!targetKey) {
      meshMap.forEach((_, key) => {
        if (targetKey) return;
        const en0 = (partsData[key]?.answers?.en?.[0] || key).toLowerCase();
        if (/\bmasseter\b/.test(en0)) targetKey = key;
      });
    }
    if (!targetKey) return;
    selectedExploreKey = targetKey;
    if (typeof selectedExploreKeys !== 'undefined') {
      selectedExploreKeys.clear();
      selectedExploreKeys.add(targetKey);
    }
    if (typeof rebuildPinsForSelectedBone === 'function') rebuildPinsForSelectedBone();
    if (typeof renderExploreCard === 'function') renderExploreCard(targetKey);
    if (typeof refreshExploreHighlights === 'function') refreshExploreHighlights();
    if (typeof showFloatingInfoSheet === 'function') showFloatingInfoSheet({ resetExpanded: true });
  } catch (err) {
    console.warn('wtSelectSampleStructure failed:', err);
  }
}

function wtEnsureRegion(regionName) {
  try {
    if (activeRegions && activeRegions.size === 1 && activeRegions.has(regionName)) return;
    const btn = document.querySelector(`.region-btn[data-region="${regionName}"]`);
    if (btn) btn.click();
  } catch (err) {
    console.warn('wtEnsureRegion failed:', err);
  }
}

function wtActivateParotidDemo() {
  try {
    wtEnsureRegion('head_neck');
    surgicalRegionsExpanded = true;
    if (typeof syncSurgicalRegionsBar === 'function') syncSurgicalRegionsBar();
    const parotid = (SURGICAL_REGIONS?.head_neck || []).find((r) => r.id === 'parotid');
    if (parotid && typeof activateSurgicalRegion === 'function') {
      activateSurgicalRegion(parotid);
    }
  } catch (err) {
    console.warn('wtActivateParotidDemo failed:', err);
  }
}

function wtCloseThemePanel() {
  try {
    const themePanel = document.getElementById('theme-panel');
    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themePanel && !themePanel.classList.contains('hidden')) {
      themePanel.classList.add('hidden');
      if (themeBtn) themeBtn.setAttribute('aria-expanded', 'false');
    }
  } catch {}
}

const WALKTHROUGH_STEPS = [
  {
    target: null,
    dockBottom: true,
    onEnter: () => {
      wtCloseThemePanel();
      if (typeof showAllAndResetExplore === 'function') showAllAndResetExplore();
    },
    title: { en: 'Navigate the 3D Model', ru: 'Навигация по 3D-модели', ar: 'التنقل في النموذج ثلاثي الأبعاد' },
    body: {
      en: 'The scene is live and unlocked—drag to orbit, pinch or scroll to zoom, and pan freely right now.',
      ru: 'Сцена активна и свободна: вращайте модель перетаскиванием, масштабируйте щипком или колесом мыши.',
      ar: 'المشهد حي ومفتوح الآن: اسحب للتدوير، واقرص أو مرّر للتكبير، وحرّك النموذج بحرية.'
    }
  },
  {
    target: '#header-lang-group',
    openSidebar: true,
    onEnter: () => wtCloseThemePanel(),
    title: { en: 'Language Switcher (EN / RU / AR)', ru: 'Переключатель языка (EN / RU / AR)', ar: 'مبدّل اللغة (EN / RU / AR)' },
    body: {
      en: 'Switch the entire UI, structure names, landmarks, and surgical notes between English, Russian, and Arabic on the fly.',
      ru: 'Переключайте интерфейс, названия структур, ориентиры и хирургические заметки между EN, RU и AR на лету.',
      ar: 'بدّل كامل الواجهة وأسماء التراكيب والمعالم والملاحظات الجراحية بين الإنجليزية والروسية والعربية فوراً.'
    }
  },
  {
    target: '.menu-theme-row',
    fallbackTarget: '#theme-toggle-btn',
    openSidebar: true,
    onEnter: () => {},
    title: { en: 'Theme & Accent Color', ru: 'Тема и акцентный цвет', ar: 'المظهر ولون التمييز' },
    body: {
      en: 'Pick Light or Dark mode and choose your accent color—your look saves automatically across sessions.',
      ru: 'Выберите светлую или тёмную тему и акцентный цвет — настройки сохраняются автоматически.',
      ar: 'اختر الوضع الفاتح أو الداكن وحدّد لون التمييز المفضل لديك مع الحفظ التلقائي عبر الجلسات.'
    }
  },
  {
    target: '#region-filter-row',
    openSidebar: true,
    onEnter: () => wtCloseThemePanel(),
    title: { en: 'Body Regions', ru: 'Области тела', ar: 'مناطق الجسم' },
    body: {
      en: 'Jump between Head & Neck, Torso, Upper Limb, Lower Limb, and Full Body at any time.',
      ru: 'Переключайтесь между Головой и шеей, Туловищем, Верхней/Нижней конечностью и Всем телом.',
      ar: 'انتقل في أي وقت بين الرأس والعنق، والجذع، والطرف العلوي، والطرف السفلي، والجسم الكامل.'
    }
  },
  {
    target: '#layers-box',
    openSidebar: true,
    onEnter: () => wtCloseThemePanel(),
    title: { en: 'Anatomy Layers', ru: 'Анатомические слои', ar: 'الطبقات التشريحية' },
    body: {
      en: 'Toggle Bones, Muscles, Vessels, Nerves, Teeth, and organs live to build the exact view you need.',
      ru: 'Включайте и отключайте кости, мышцы, сосуды, нервы, зубы и органы в реальном времени.',
      ar: 'أظهر أو أخفِ العظام والعضلات والأوعية والأعصاب والأسنان والأعضاء مباشرةً لبناء مشهدك.'
    }
  },
  {
    target: '#explore-card .explore-card-header',
    fallbackTarget: '#viewport',
    mode: 'explore',
    dockBottom: false,
    onEnter: () => {
      wtEnsureRegion('head_neck');
      wtSelectSampleStructure();
    },
    title: { en: 'Tap Any Structure & 3D Landmarks', ru: 'Выбор структур и 3D-ориентиры', ar: 'اضغط على أي تركيب والمعالم ثلاثية الأبعاد' },
    body: {
      en: 'We selected a sample structure for you—inspect its 3D landmark callouts and the live info sheet.',
      ru: 'Мы выбрали структуру для примера — изучите её 3D-ориентиры и открывшуюся карточку.',
      ar: 'لقد حدّدنا تركيباً نموذجياً لك — استعرض معالمه ثلاثية الأبعاد ولوحة المعلومات المباشرة.'
    }
  },
  {
    target: '#floating-info-toggle',
    fallbackTarget: '#floating-info-sheet',
    mode: 'explore',
    onEnter: () => {
      if (typeof showFloatingInfoSheet === 'function') showFloatingInfoSheet({ resetExpanded: false });
    },
    title: { en: 'Info Sheet Controls', ru: 'Управление карточкой', ar: 'عناصر تحكم لوحة المعلومات' },
    body: {
      en: 'Tap the sheet handle to expand or collapse localized names, Latin terminology, and clinical notes.',
      ru: 'Нажимайте на заголовок карточки, чтобы раскрывать или сворачивать латинские термины и клинические заметки.',
      ar: 'اضغط على مقبض اللوحة لتوسيع أو طي الأسماء والمصطلحات اللاتينية والملاحظات السريرية.'
    }
  },
  {
    target: '#surgical-regions-pills',
    fallbackTarget: '#surgical-regions-toggle',
    openSidebar: true,
    mode: 'explore',
    onEnter: () => wtActivateParotidDemo(),
    title: { en: 'Surgical Regions & Spaces', ru: 'Хирургические области и пространства', ar: 'المناطق والأحياز الجراحية' },
    body: {
      en: 'Parotid Region is now active: primary muscles keep their original colors while bony walls turn semi-transparent.',
      ru: 'Открыта околоушная область: основные мышцы сохраняют цвет, а костные стенки становятся полупрозрачными.',
      ar: 'تم تفعيل المنطقة النكفية: تحتفظ العضلات بألوانها الأصلية بينما تصبح الجدران العظمية شبه شفافة.'
    }
  },
  {
    target: '.surgical-side-toggle',
    fallbackTarget: '#surgical-regions-bar',
    openSidebar: true,
    mode: 'explore',
    onEnter: () => {
      if (!activeSurgicalRegionId) wtActivateParotidDemo();
    },
    title: { en: 'Side Filter (R | L | Both)', ru: 'Фильтр стороны (П | Л | Обе)', ar: 'مرشّح الجانب (ي | ش | كلاهما)' },
    body: {
      en: 'Isolate one clean side for bilateral spaces (Parotid, Buccal, Infratemporal) or toggle Both to compare.',
      ru: 'Изолируйте одну сторону для парных пространств (околоушное, щёчное, подвисочное) или включите Обе.',
      ar: 'اعزل جانباً واحداً للأحياز الثنائية (النكفية، الشدقية، تحت الصدغية) أو فعّل كلاهما للمقارنة.'
    }
  },
  {
    target: null,
    mode: 'explore',
    dockBottom: true,
    onEnter: () => {
      if (!activeSurgicalRegionId) wtActivateParotidDemo();
      if (typeof cameraLerpGoal !== 'undefined' && typeof camera !== 'undefined' && activeSurgicalRegionKeys?.size > 0) {
        if (typeof focusCameraOnKeys === 'function') focusCameraOnKeys(activeSurgicalRegionKeys);
      }
    },
    title: { en: '3D Depth & Topography Outlines', ru: '3D-глубина и контуры топографии', ar: 'العمق ثلاثي الأبعاد والحدود الطبوغرافية' },
    body: {
      en: 'Orbit around the active region to inspect its smooth superficial contour, deep floor loop, and connecting depth ribs.',
      ru: 'Повращайте камеру вокруг области, чтобы увидеть поверхностный контур, глубокое дно и рёбра глубины.',
      ar: 'أدر الكاميرا حول المنطقة النشطة لرؤية المحيط السطحي وحدّ القاع العميق وأضلاع العمق الرابطة.'
    }
  },
  {
    target: '.search-box',
    openSidebar: true,
    mode: 'explore',
    title: { en: 'Smart Cross-Region Search', ru: 'Умный поиск по областям', ar: 'البحث الذكي عبر المناطق' },
    body: {
      en: 'Search any structure across the whole body — unloaded regions load automatically and open the full info card (English + Latin title, audio, favorites, Center / Fade Others / Isolate / Trace Course / Edit Pins, landmark pins, and description).',
      ru: 'Ищите любую структуру во всём теле — недостающие области загрузятся автоматически и откроется полная карточка (англ. и лат., озвучка, избранное, кнопки управления, ориентиры и описание).',
      ar: 'ابحث عن أي بنية في كامل الجسم — تُحمّل المناطق غير المفتوحة تلقائياً وتُفتح البطاقة الكاملة (الاسم الإنجليزي واللاتيني، النطق، المفضلة، أزرار التحكم، المعالم والوصف).'
    }
  },
  {
    target: '.trace-course-btn',
    fallbackTarget: '.explore-actions',
    openSidebar: true,
    dockAboveSheet: true,
    mode: 'explore',
    onEnter: () => {
      if (typeof meshMap === 'undefined' || !meshMap.size) return;
      const preferred = [];
      const fallback = [];
      const mainCnTrunkRx = /\b(olfactory nerve|optic nerve|oculomotor nerve|trochlear nerve|trigeminal nerve|abducen[ts] nerve|facial nerve|vestibulocochlear nerve|glossopharyngeal nerve|vagus nerve|accessory nerve|hypoglossal nerve|sensory root of trigeminal|motor root of trigeminal|cranial nerve\s*(i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii)|cn\s*(i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii))\b/i;
      const peripheralBranchRx = /\b(branch|ramus|buccal|zygomatic|marginal mandibular|infraorbital|supraorbital|supratrochlear|occipital|auricular|alveolar|lingual|mental|mylohyoid|lacrimal|nasociliary|palatine|temporal|chorda tympani|petrosal|laryngeal)\b/i;
      meshMap.forEach((_, k) => {
        if (typeof isCourseTraceEligible === 'function' && isCourseTraceEligible(k) && partsData[k]) {
          const entry = partsData[k];
          const nm = `${entry.answers?.en?.[0] || k} ${entry.answers?.la?.[0] || ''}`.toLowerCase();
          // Skip main CN trunks (they trigger Tier A __ghost_shell_merged__); keep peripheral branches, arteries & veins
          if (mainCnTrunkRx.test(nm) && !peripheralBranchRx.test(nm)) return;
          const inVesselMap = Array.isArray(VESSEL_PARENT_MAP) && VESSEL_PARENT_MAP.some((n) => n.parents && n.parents.length > 0 && n.rx.test(nm));
          if (inVesselMap || peripheralBranchRx.test(nm)) preferred.push(k);
          else fallback.push(k);
        }
      });
      const pool = preferred.length ? preferred : fallback;
      if (!pool.length) return;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      // Clear any lingering surgical region filter (e.g., Parotid Region from earlier walkthrough steps),
      // isolate, fadeOthers, clip planes, or course trace so the FULL head stays visible
      if (typeof clearActiveSurgicalRegion === 'function') clearActiveSurgicalRegion({ skipRefresh: true });
      if (typeof clearCourseTrace === 'function' && activeCourseTraceKey) clearCourseTrace({ skipRefresh: true });
      if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
      isolatedKey = null;
      fadeOthersKey = null;
      isolatedKeys.clear();
      searchFocusState = null;

      if (typeof selectExploreStructure === 'function') {
        selectExploreStructure(picked);
      } else {
        selectedExploreKey = picked;
        selectedExploreKeys.clear();
        selectedExploreKeys.add(picked);
        refreshExploreHighlights();
        rebuildPinsForSelectedBone();
        renderExploreCard(picked);
      }
      // Suppress Tier A (__ghost_shell_merged__) on Step 12 before Trace Course is clicked:
      // keep normal HD meshes visible and ghost ONLY direct camera-ray blockers via Tier B
      if (typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup) {
        tempGhostBodyGroup.traverse((c) => {
          if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = false;
        });
      }
      meshMap.forEach((mesh, key) => {
        mesh.visible = !hiddenKeys.has(key);
        if (key === picked) setMeshState(mesh, 'highlight');
      });

      // Synchronously frame camera on the picked structure in the open viewport area
      // BEFORE casting the 9-ray line-of-sight occlusion window
      const targetMesh = meshMap.get(picked);
      if (targetMesh && typeof camera !== 'undefined' && typeof controls !== 'undefined') {
        const box = new THREE.Box3().setFromObject(targetMesh);
        if (!box.isEmpty()) {
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z, 0.08);
          const dist = Math.max(1.2, Math.min(4.2, maxDim * 3.4 * 1.8));
          const viewDir = camera.position.clone().sub(controls.target);
          if (viewDir.lengthSq() < 1e-4) viewDir.set(0.25, 0.12, 1);
          viewDir.normalize();
          const up = new THREE.Vector3(0, 1, 0);
          const right = new THREE.Vector3().crossVectors(up, viewDir).normalize();
          // Frame centered-slightly-low so the cutout sits in the open viewport below the top-center popover
          const offsetTarget = center.clone()
            .addScaledVector(up, -maxDim * 0.20)
            .addScaledVector(right, -maxDim * 0.10);
          targetLerpGoal = null;
          cameraLerpGoal = null;
          controls.target.copy(offsetTarget);
          camera.position.copy(offsetTarget).addScaledVector(viewDir, dist);
          controls.update();
        }
      }
      _budgetedContextKeySig = '';
      _budgetedContextLock = true;
      applyBudgetedContextWindow([picked]);
    },
    onLeave: () => {
      _budgetedContextLock = false;
      clearBudgetedContextWindow();
    },
    title: { en: 'Vessel & Nerve Course Tracing (N / V / A)', ru: 'Трассировка нервов и сосудов (N / V / A)', ar: 'تتبّع مسار الأعصاب والأوعية (N / V / A)' },
    dockBottom: true,
    body: {
      en: 'Trace cranial nerves (including isolated V1/V2/V3 divisions), arteries, and veins (including genicular veins and parent-child trees) against the lightweight single-mesh ghost silhouette on desktop, tablet, and mobile.',
      ru: 'Отслеживайте черепные нервы (включая V1/V2/V3), артерии и вены (включая крупные вены и иерархии) на фоне лёгкого единого силуэта на ПК, планшете и телефоне.',
      ar: 'تتبّع الأعصاب القحفية (بما فيها فروع V1/V2/V3) والشرايين والأوردة (بما فيها أوردة الركبة والتسلسلات) على خلفية ظلّية خفيفة عالية الأداء على الحاسوب والجهاز اللوحي والهاتف.'
    }
  },
  {
    target: '#view-tools-box',
    fallbackTarget: '.slice-axis-row',
    openSidebar: true,
    mode: 'explore',
    onEnter: () => {
      _budgetedContextLock = false;
      clearBudgetedContextWindow();
      if (typeof refreshExploreHighlights === 'function') refreshExploreHighlights();
    },
    title: { en: 'Interactive Cross-Section Slices', ru: 'Интерактивные срезы', ar: 'المقاطع العرضية التفاعلية' },
    body: {
      en: 'Auto CT-style camera orientation (Sagittal X, Axial Y, Coronal Z), layer-colored SVG leader-line labels with hover highlighting, and the cycling Labels: All / Simplified / Off pill for full detail, high-yield review, or self-quizzing.',
      ru: 'Автоматическая КТ-ориентация камеры (сагиттальный X, аксиальный Y, коронарный Z), цветные подписи с подсветкой при наведении и кнопка Labels: All / Simplified / Off.',
      ar: 'توجيه تلقائي للكاميرا بأسلوب الأشعة المقطعية (X سهمي، Y محوري، Z إكليلي)، تسميات ملوّنة حسب الطبقة تبرز عند التمرير، وزر Labels: All / Simplified / Off الدوري.'
    }
  },
  {
    target: '.floating-top-pills',
    fallbackTarget: '#floating-show-all-pill',
    mode: 'explore',
    dockBottom: true,
    onEnter: () => {
      if (typeof hideFloatingInfoSheet === 'function') hideFloatingInfoSheet();
      if (typeof updateFloatingShowAllPill === 'function') updateFloatingShowAllPill();
    },
    title: { en: 'Info Pill, Show All & Replay Tour', ru: '«Инфо», «Показать все» и тур', ar: 'زر المعلومات و«إظهار الكل» وإعادة الجولة' },
    body: {
      en: 'Tap Info anytime to reopen notes without losing your selection, Show All to reset—or Replay Tour inside the Menu alongside Search.',
      ru: 'Нажмите «Инфо» для возврата заметок, «Показать все» для сброса или «Пройти тур» в меню рядом с поиском.',
      ar: 'اضغط «معلومات» لإعادة فتح الملاحظات أو «إظهار الكل» لإعادة الضبط، أو «إعادة الجولة» في القائمة بجانب البحث.'
    }
  }
];

function getWalkthroughTarget(step) {
  if (!step || !step.target) return null;
  try {
    const primary = document.querySelector(step.target);
    if (primary && !primary.classList.contains('hidden')) {
      const r = primary.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return primary;
    }
    if (step.fallbackTarget) {
      const fb = document.querySelector(step.fallbackTarget);
      if (fb && !fb.classList.contains('hidden')) {
        const r = fb.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return fb;
      }
    }
  } catch {}
  return null;
}

let wtScrollSettleTimer = null;
let wtRaf1 = null;
let wtRaf2 = null;

function applyWalkthroughRect(targetEl) {
  if (!targetEl || !wtSpotlightEl || !wtCardEl) return false;
  const pad = 6;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const r = targetEl.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return false;

  const clampedLeft = Math.max(4, Math.min(vw - 12, r.left - pad));
  const clampedTop = Math.max(4, Math.min(vh - 12, r.top - pad));
  const clampedRight = Math.max(clampedLeft + 8, Math.min(vw - 4, r.right + pad));
  const clampedBottom = Math.max(clampedTop + 8, Math.min(vh - 4, r.bottom + pad));

  wtSpotlightEl.style.display = 'block';
  wtSpotlightEl.style.top = `${clampedTop}px`;
  wtSpotlightEl.style.left = `${clampedLeft}px`;
  wtSpotlightEl.style.width = `${clampedRight - clampedLeft}px`;
  wtSpotlightEl.style.height = `${clampedBottom - clampedTop}px`;

  const cardW = Math.min(vw <= 768 ? 310 : 320, vw - 20);
  const cardH = wtCardEl.offsetHeight || 160;
  let left = clampedLeft;
  let top = clampedBottom + 14;
  const stepNow = (typeof WALKTHROUGH_STEPS !== 'undefined' && WALKTHROUGH_STEPS[wtStepIdx]) ? WALKTHROUGH_STEPS[wtStepIdx] : null;
  if (stepNow?.dockAboveSheet) {
    // Anchor cleanly at top-center edge away from the head cutout and bottom info card
    top = 12;
    left = Math.max(10, Math.min(vw - cardW - 10, (vw - cardW) / 2));
  } else if (vw >= 780 && clampedRight + 16 + cardW <= vw - 12) {
    left = clampedRight + 16;
    top = Math.min(Math.max(12, clampedTop), vh - cardH - 12);
  } else if (vw >= 780 && clampedLeft - 16 - cardW >= 12) {
    left = clampedLeft - 16 - cardW;
    top = Math.min(Math.max(12, clampedTop), vh - cardH - 12);
  } else if (top + cardH > vh - 12) {
    top = Math.max(12, clampedTop - cardH - 14);
  }
  wtCardEl.style.maxWidth = `${cardW}px`;
  left = Math.max(10, Math.min(vw - cardW - 10, left));
  top = Math.max(12, Math.min(vh - cardH - 12, top));
  wtCardEl.style.bottom = 'auto';
  wtCardEl.style.left = `${left}px`;
  wtCardEl.style.top = `${top}px`;
  return true;
}

function scheduleWalkthroughReMeasure(targetEl) {
  if (wtRaf1) cancelAnimationFrame(wtRaf1);
  if (wtRaf2) cancelAnimationFrame(wtRaf2);
  if (wtScrollSettleTimer) {
    clearTimeout(wtScrollSettleTimer);
    wtScrollSettleTimer = null;
  }
  wtRaf1 = requestAnimationFrame(() => {
    wtRaf2 = requestAnimationFrame(() => {
      if (!wtOverlayEl || wtOverlayEl.classList.contains('hidden')) return;
      if (!applyWalkthroughRect(targetEl) && wtSpotlightEl) {
        wtSpotlightEl.style.display = 'none';
      }
      wtScrollSettleTimer = setTimeout(() => {
        if (!wtOverlayEl.classList.contains('hidden')) {
          if (!applyWalkthroughRect(targetEl) && wtSpotlightEl) {
            wtSpotlightEl.style.display = 'none';
          }
        }
      }, 280);
    });
  });
}

function positionWalkthroughStep() {
  try {
    if (!wtOverlayEl || wtOverlayEl.classList.contains('hidden')) return;
    const step = WALKTHROUGH_STEPS[wtStepIdx];
    if (!step) return;
    const targetEl = getWalkthroughTarget(step);
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (wtScrollSettleTimer) {
      clearTimeout(wtScrollSettleTimer);
      wtScrollSettleTimer = null;
    }

    if (targetEl && !step.dockBottom) {
      try { targetEl.scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'center' }); } catch {}
      if (applyWalkthroughRect(targetEl)) {
        scheduleWalkthroughReMeasure(targetEl);
        return;
      }
    }
    if (targetEl && step.dockBottom) {
      const r = targetEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && wtSpotlightEl) {
        const pad = 6;
        wtSpotlightEl.style.display = 'block';
        wtSpotlightEl.style.top = `${Math.max(4, r.top - pad)}px`;
        wtSpotlightEl.style.left = `${Math.max(4, r.left - pad)}px`;
        wtSpotlightEl.style.width = `${Math.min(vw - 8, r.width + pad * 2)}px`;
        wtSpotlightEl.style.height = `${Math.min(vh - 8, r.height + pad * 2)}px`;
      } else if (wtSpotlightEl) {
        wtSpotlightEl.style.display = 'none';
      }
    } else if (wtSpotlightEl) {
      wtSpotlightEl.style.display = 'none';
    }
    const cardW = Math.min(vw <= 768 ? 310 : 320, vw - 20);
    const cardH = wtCardEl ? (wtCardEl.offsetHeight || 160) : 160;
    if (wtCardEl) {
      wtCardEl.style.maxWidth = `${cardW}px`;
      let targetTop = Math.max(12, vh - cardH - 18);
      if (step.dockAboveSheet) {
        const sheetEl = document.getElementById('floating-info-sheet');
        if (sheetEl && !sheetEl.classList.contains('hidden')) {
          const sr = sheetEl.getBoundingClientRect();
          if (sr.top > 80 && sr.height > 20) {
            targetTop = Math.max(12, Math.min(targetTop, sr.top - cardH - 12));
          }
        }
      }
      wtCardEl.style.left = `${Math.max(10, Math.min(vw - cardW - 10, (vw - cardW) / 2))}px`;
      wtCardEl.style.top = `${targetTop}px`;
    }
  } catch (err) {
    console.warn('positionWalkthroughStep failed:', err);
  }
}

window.addEventListener('resize', () => {
  if (wtOverlayEl && !wtOverlayEl.classList.contains('hidden')) {
    positionWalkthroughStep();
  }
}, { passive: true });
window.addEventListener('scroll', () => {
  if (wtOverlayEl && !wtOverlayEl.classList.contains('hidden')) {
    const targetEl = getWalkthroughTarget(WALKTHROUGH_STEPS[wtStepIdx]);
    if (targetEl) applyWalkthroughRect(targetEl);
    else if (wtSpotlightEl) wtSpotlightEl.style.display = 'none';
  }
}, { passive: true, capture: true });
document.addEventListener('transitionend', () => {
  if (wtOverlayEl && !wtOverlayEl.classList.contains('hidden')) {
    const targetEl = getWalkthroughTarget(WALKTHROUGH_STEPS[wtStepIdx]);
    if (targetEl) applyWalkthroughRect(targetEl);
    else if (wtSpotlightEl) wtSpotlightEl.style.display = 'none';
  }
}, { passive: true });

function renderWalkthroughStep() {
  if (isTransitioningTourStep) return;
  isTransitioningTourStep = true;
  try {
    if (!wtOverlayEl || !wtCardEl) return;
    const step = WALKTHROUGH_STEPS[wtStepIdx];
    if (!step) return;
    const isRtl = uiLang === 'ar';
    wtCardEl.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
    wtCardEl.setAttribute('lang', uiLang);
    if (step.openSidebar) {
      if (typeof setSidebarCollapsed === 'function') setSidebarCollapsed(false);
      else document.body.classList.remove('sidebar-collapsed');
    }
    if (step.mode && typeof setAppMode === 'function' && appMode !== step.mode) {
      setAppMode(step.mode);
    }
    if (typeof step.onEnter === 'function') {
      try { step.onEnter(); } catch (err) { console.warn('Walkthrough step onEnter failed:', wtStepIdx + 1, err); }
    }
    if (wtStepEl) {
      wtStepEl.textContent = tUI('wtStepOf')
        .replace('{cur}', String(wtStepIdx + 1))
        .replace('{total}', String(WALKTHROUGH_STEPS.length));
    }
    if (wtTitleEl) wtTitleEl.textContent = step.title[uiLang] || step.title.en;
    if (wtBodyEl) wtBodyEl.textContent = step.body[uiLang] || step.body.en;
    if (wtSkipBtn) wtSkipBtn.textContent = tUI('wtSkip');
    if (wtBackBtn) {
      wtBackBtn.textContent = tUI('wtBack');
      wtBackBtn.disabled = wtStepIdx === 0;
      wtBackBtn.style.opacity = wtStepIdx === 0 ? '0.4' : '1';
    }
    if (wtNextBtn) {
      wtNextBtn.textContent = wtStepIdx === WALKTHROUGH_STEPS.length - 1 ? tUI('wtDone') : tUI('wtNext');
    }
    requestAnimationFrame(() => requestAnimationFrame(positionWalkthroughStep));
  } catch (err) {
    console.warn('renderWalkthroughStep failed:', err);
  } finally {
    isTransitioningTourStep = false;
  }
}

function onWalkthroughStructureSelected() {
  // Intentionally no-op during the 12-step live tour so auto-selection never re-enters or jumps steps.
}

function closeWalkthrough() {
  try {
    if (wtAutoStartTimer) {
      clearTimeout(wtAutoStartTimer);
      wtAutoStartTimer = null;
    }
    isTransitioningTourStep = false;
    if (!wtOverlayEl) return;
    wtOverlayEl.classList.add('hidden');
    if (wtSpotlightEl) wtSpotlightEl.style.display = 'none';
    wtCloseThemePanel();
    if (typeof showAllAndResetExplore === 'function') {
      showAllAndResetExplore();
    }
    try { localStorage.setItem(WALKTHROUGH_SEEN_KEY, 'true'); } catch {}
  } catch (err) {
    console.warn('closeWalkthrough failed:', err);
  }
}

function startWalkthrough({ force = false } = {}) {
  try {
    if (!wtOverlayEl) return;
    if (wtAutoStartTimer) {
      clearTimeout(wtAutoStartTimer);
      wtAutoStartTimer = null;
    }
    if (!force && !wtOverlayEl.classList.contains('hidden')) return;
    wtStepIdx = 0;
    wtOverlayEl.classList.remove('hidden');
    renderWalkthroughStep();
  } catch (err) {
    console.warn('startWalkthrough failed:', err);
  }
}

try {
  if (wtOverlayEl) {
    if (wtSkipBtn) wtSkipBtn.addEventListener('click', closeWalkthrough);
    if (wtBackBtn) {
      wtBackBtn.addEventListener('click', () => {
        if (wtStepIdx > 0) {
          wtStepIdx -= 1;
          renderWalkthroughStep();
        }
      });
    }
    if (wtNextBtn) {
      wtNextBtn.addEventListener('click', () => {
        if (wtStepIdx < WALKTHROUGH_STEPS.length - 1) {
          wtStepIdx += 1;
          renderWalkthroughStep();
        } else {
          closeWalkthrough();
        }
      });
    }
    window.addEventListener('resize', positionWalkthroughStep);
  }
} catch (err) {
  console.warn('Walkthrough init failed:', err);
}

// --- 16. Exam Decks, Leitner SRS, Audio Pronunciation & Shareable View Links ---
const SRS_STORAGE_KEY = 'anatomy_srs_progress';
const SRS_INTERVALS_MS = {
  1: 10 * 60 * 1000,         // 10 min
  2: 24 * 60 * 60 * 1000,    // 1 day
  3: 3 * 24 * 60 * 60 * 1000,// 3 days
  4: 7 * 24 * 60 * 60 * 1000 // 7 days
};
let srsProgress = {};
try {
  const saved = JSON.parse(localStorage.getItem(SRS_STORAGE_KEY) || '{}');
  if (saved && typeof saved === 'object') srsProgress = saved;
} catch {
  srsProgress = {};
}

const activeExamDeckIds = new Set();
let dueReviewOnlyMode = false;
const examDecksGridEl = document.getElementById('exam-decks-grid');
const clearDeckBtnEl = document.getElementById('clear-deck-btn');
const dueReviewBtnEl = document.getElementById('due-review-btn');
const toastBannerEl = document.getElementById('toast-banner');

function getSrsBaseKey(rawKey) {
  if (!rawKey) return '';
  const str = String(rawKey);
  return stripSideFromQuizText(str.replace(/\.(l|r)$/i, '')).toLowerCase() || str.toLowerCase();
}

function recordSrsResult(rawKey, isCorrect) {
  const baseKey = getSrsBaseKey(rawKey);
  if (!baseKey) return;
  const now = Date.now();
  const prev = srsProgress[baseKey] || { box: 1, nextReview: 0 };
  if (isCorrect) {
    const nextBox = Math.min(4, (prev.box || 1) + 1);
    srsProgress[baseKey] = { box: nextBox, nextReview: now + (SRS_INTERVALS_MS[nextBox] || SRS_INTERVALS_MS[1]) };
  } else {
    srsProgress[baseKey] = { box: 1, nextReview: now };
  }
  localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(srsProgress));
  updateDueReviewUI();
}

function isSrsItemDue(rawKey) {
  const baseKey = getSrsBaseKey(rawKey);
  if (!baseKey) return false;
  const rec = srsProgress[baseKey];
  return Boolean(rec && rec.nextReview <= Date.now());
}

function getDueReviewCount() {
  const now = Date.now();
  return Object.values(srsProgress).filter((r) => r && r.nextReview <= now).length;
}

function updateDueReviewUI() {
  if (!dueReviewBtnEl) return;
  const count = getDueReviewCount();
  dueReviewBtnEl.textContent = `${tUI('dueReviewPrefix')} (${count})`;
  dueReviewBtnEl.classList.toggle('active', dueReviewOnlyMode);
}

if (dueReviewBtnEl) {
  dueReviewBtnEl.addEventListener('click', () => {
    dueReviewOnlyMode = !dueReviewOnlyMode;
    updateDueReviewUI();
    if (quizSessionActive && appMode === 'quiz') {
      feedback.textContent = '';
      feedback.className = '';
      pickNextTarget();
    }
  });
}

function isEntryInRegion(key, regionId) {
  const entry = partsData[key];
  if (!entry) return false;
  if (entry.region === regionId) return true;
  return Array.isArray(entry.regions) && entry.regions.includes(regionId);
}

const EXAM_DECKS = [
  // Head & Neck (4)
  {
    id: 'skull_bones',
    region: 'head_neck',
    labelKey: 'deckSkullBones',
    match: (item) => item.kind === 'organ' && item.system === 'bone' && isEntryInRegion(item.key, 'head_neck')
  },
  {
    id: 'cranial_foramina',
    region: 'head_neck',
    labelKey: 'deckCranialForamina',
    match: (item) => {
      if (!isEntryInRegion(item.key, 'head_neck')) return false;
      if (item.kind === 'pin') {
        return /\b(foramen|foramina|canal|fissure|meatus|opening)\b/i.test(item.pinName || '');
      }
      return item.system === 'nerve';
    }
  },
  {
    id: 'mastication',
    region: 'head_neck',
    labelKey: 'deckMastication',
    match: (item) => {
      if (item.kind !== 'organ' || item.system !== 'muscle') return false;
      const en = (partsData[item.key]?.answers?.en || []).join(' ');
      return /\b(masseter|temporalis|medial pterygoid|lateral pterygoid)\b/i.test(en);
    }
  },
  {
    id: 'neck_larynx',
    region: 'head_neck',
    labelKey: 'deckNeckLarynx',
    match: (item) => {
      if (item.kind !== 'organ' || !isEntryInRegion(item.key, 'head_neck')) return false;
      const en = (partsData[item.key]?.answers?.en || []).join(' ');
      return /\b(sternocleidomastoid|platysma|scalene|omohyoid|sternohyoid|sternothyroid|thyrohyoid|mylohyoid|geniohyoid|stylohyoid|digastric|pharynx|pharyngeal|larynx|laryngeal|cricoid|arytenoid|epiglottis|thyroid|hyoid|cricothyroid|corniculate)\b/i.test(en);
    }
  },
  // Torso (4)
  {
    id: 'back_shoulder',
    region: 'torso',
    labelKey: 'deckBackShoulder',
    match: (item) => {
      if (item.kind !== 'organ' || item.system !== 'muscle') return false;
      const en = (partsData[item.key]?.answers?.en || []).join(' ');
      return /\b(trapezius|latissimus|rhomboid|levator scapulae|supraspinatus|infraspinatus|teres|subscapularis|deltoid|serratus|erector spinae|iliocostalis|longissimus|spinalis|multifidus|splenius)\b/i.test(en);
    }
  },
  {
    id: 'thoracic_cage',
    region: 'torso',
    labelKey: 'deckThoracicCage',
    match: (item) => {
      if (item.kind !== 'organ' || !isEntryInRegion(item.key, 'torso')) return false;
      const en = (partsData[item.key]?.answers?.en || []).join(' ');
      return /\b(rib|sternum|manubrium|xiphoid|costal|intercostal|diaphragm|pectoralis|transversus thoracis)\b/i.test(en);
    }
  },
  {
    id: 'thoracic_organs',
    region: 'torso',
    labelKey: 'deckThoracicOrgans',
    match: (item) => {
      if (item.kind !== 'organ' || !isEntryInRegion(item.key, 'torso')) return false;
      const en = (partsData[item.key]?.answers?.en || []).join(' ');
      return /\b(heart|atrium|ventricle|pericard|lung|bronch|trachea|aorta|vena cava|pulmonary|azygos|brachiocephalic|thoracic duct|esophag|oesophag|thymus)\b/i.test(en);
    }
  },
  {
    id: 'abdomen_pelvis',
    region: 'torso',
    labelKey: 'deckAbdomenPelvis',
    match: (item) => {
      if (item.kind !== 'organ' || !isEntryInRegion(item.key, 'torso')) return false;
      const en = (partsData[item.key]?.answers?.en || []).join(' ');
      return /\b(liver|hepat|stomach|gastr|intestin|colon|duoden|jejun|ileum|cecum|rectum|pancrea|spleen|kidney|renal|ureter|bladder|vesic|prostat|uter|ovar|pelv|sacr|coccy|ilium|ischium|pubis|rectus abdominis|oblique|transversus abdominis|psoas|quadratus lumborum)\b/i.test(en);
    }
  },
  // Upper Limb (2)
  {
    id: 'upper_limb_bones',
    region: 'upper_limb',
    labelKey: 'deckUpperLimbBones',
    match: (item) => item.kind === 'organ' && item.system === 'bone' && isEntryInRegion(item.key, 'upper_limb')
  },
  {
    id: 'arm_forearm_muscles',
    region: 'upper_limb',
    labelKey: 'deckArmForearmMuscles',
    match: (item) => item.kind === 'organ' && item.system === 'muscle' && isEntryInRegion(item.key, 'upper_limb')
  },
  // Lower Limb (2)
  {
    id: 'lower_limb_bones',
    region: 'lower_limb',
    labelKey: 'deckLowerLimbBones',
    match: (item) => item.kind === 'organ' && item.system === 'bone' && isEntryInRegion(item.key, 'lower_limb')
  },
  {
    id: 'thigh_leg_muscles',
    region: 'lower_limb',
    labelKey: 'deckThighLegMuscles',
    match: (item) => item.kind === 'organ' && item.system === 'muscle' && isEntryInRegion(item.key, 'lower_limb')
  }
];

function getExamDeckItems(deckId) {
  const deck = EXAM_DECKS.find((d) => d.id === deckId);
  if (!deck) return [];
  const all = getQuizItemsForGenre('all', { ignoreLayerVisibility: true, includeLandmarks: true });
  return all.filter(deck.match);
}

function getCombinedExamDeckItems() {
  const seen = new Set();
  const combined = [];
  const all = getQuizItemsForGenre('all', { ignoreLayerVisibility: true, includeLandmarks: true });
  EXAM_DECKS.forEach((deck) => {
    if (!activeExamDeckIds.has(deck.id)) return;
    all.forEach((item) => {
      if (deck.match(item) && !seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    });
  });
  return combined;
}

function renderExamDecksPanel() {
  if (!examDecksGridEl) return;
  const visibleDecks = EXAM_DECKS.filter((d) => activeRegions.has(d.region));
  // Prune any selected deck whose region is no longer active
  Array.from(activeExamDeckIds).forEach((id) => {
    const deck = EXAM_DECKS.find((d) => d.id === id);
    if (!deck || !activeRegions.has(deck.region)) activeExamDeckIds.delete(id);
  });
  if (clearDeckBtnEl) {
    clearDeckBtnEl.classList.toggle('hidden', activeExamDeckIds.size === 0);
  }
  examDecksGridEl.innerHTML = '';
  visibleDecks.forEach((deck) => {
    const count = getExamDeckItems(deck.id).length;
    const isActive = activeExamDeckIds.has(deck.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `exam-deck-btn${isActive ? ' active' : ''}`;
    btn.setAttribute('aria-pressed', String(isActive));
    const labelSpan = document.createElement('span');
    labelSpan.textContent = tUI(deck.labelKey);
    const countSpan = document.createElement('span');
    countSpan.className = 'exam-deck-count';
    countSpan.textContent = String(count);
    btn.appendChild(labelSpan);
    btn.appendChild(countSpan);
    btn.addEventListener('click', () => {
      if (activeExamDeckIds.has(deck.id)) {
        activeExamDeckIds.delete(deck.id);
      } else {
        activeExamDeckIds.add(deck.id);
      }
      if (appMode !== 'quiz') setAppMode('quiz');
      if (activeExamDeckIds.size > 0 && !quizSessionActive && typeof startQuizSession === 'function') {
        startQuizSession();
      } else if (quizSessionActive) {
        pickNextTarget();
      }
      renderExamDecksPanel();
    });
    examDecksGridEl.appendChild(btn);
  });
}

if (clearDeckBtnEl) {
  clearDeckBtnEl.addEventListener('click', () => {
    activeExamDeckIds.clear();
    renderExamDecksPanel();
    if (quizSessionActive && appMode === 'quiz') {
      pickNextTarget();
    }
  });
}

function resolveTtsLang(lang) {
  const l = String(lang || 'en').toLowerCase();
  if (l === 'es') return 'es-ES';
  if (l === 'ru') return 'ru-RU';
  if (l === 'ar') return 'ar-SA';
  if (l === 'la') return 'la';
  return 'en-US';
}

function createSpeakButton(getTextFn, langCode) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'speak-btn';
  btn.textContent = '🔊';
  btn.title = tUI('speakTitle');
  btn.setAttribute('aria-label', tUI('speakTitle'));
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const text = typeof getTextFn === 'function' ? getTextFn() : '';
    if (!text) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const targetLang = langCode || 'en-US';
      const prefix = targetLang.split('-')[0].toLowerCase();
      const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
      let matchedVoice =
        voices.find((v) => v.lang && v.lang.toLowerCase() === targetLang.toLowerCase()) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
      let effectiveLang = matchedVoice ? matchedVoice.lang : targetLang;
      // Graceful fallback for Latin when the browser lacks a Latin voice
      if (prefix === 'la' && !matchedVoice) {
        matchedVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
        effectiveLang = matchedVoice ? matchedVoice.lang : 'en-US';
      }
      if (voices.length > 0 && !matchedVoice) {
        const missingMsg = prefix === 'ar'
          ? 'لا يوجد صوت عربي مثبت على هذا الجهاز'
          : prefix === 'ru'
            ? 'На этом устройстве не установлен голос для этого языка'
            : prefix === 'es'
              ? 'No hay ninguna voz en español instalada en este dispositivo'
              : 'No voice installed for this language on this device';
        showToast(missingMsg);
        return;
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = effectiveLang;
      if (matchedVoice) utter.voice = matchedVoice;
      utter.rate = 0.95;
      synth.speak(utter);
    } catch {
      // Ignore speech synthesis errors on restricted devices
    }
  });
  return btn;
}

let toastTimer = null;
function showToast(msg) {
  if (!toastBannerEl) return;
  toastBannerEl.textContent = msg;
  toastBannerEl.classList.add('visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastBannerEl.classList.remove('visible');
  }, 2200);
}

function copyShareableViewLink() {
  const params = new URLSearchParams();
  params.set('lang', uiLang);
  params.set('region', Array.from(activeRegions).join(','));
  if (selectedExploreKey) params.set('part', selectedExploreKey);
  if (camera && controls) {
    const camVals = [
      camera.position.x, camera.position.y, camera.position.z,
      controls.target.x, controls.target.y, controls.target.z
    ].map((v) => v.toFixed(3));
    params.set('cam', camVals.join(','));
  }
  if (sliceAxis && sliceAxis !== 'off') {
    const sliceSliderEl = document.getElementById('slice-slider');
    const pct = sliceSliderEl ? sliceSliderEl.value : '50';
    params.set('slice', `${sliceAxis},${pct},${typeof sliceFlip !== 'undefined' ? sliceFlip : 1}`);
  }
  const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  const done = () => showToast(tUI('linkCopiedToast'));
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(shareUrl).then(done).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
      done();
    });
  } else {
    const ta = document.createElement('textarea');
    ta.value = shareUrl;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch {}
    document.body.removeChild(ta);
    done();
  }
}

async function applyInitialUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const hasParams = params.has('part') || params.has('region') || params.has('cam') || params.has('slice') || params.has('lang');
  if (!hasParams) return;

  if (introOverlayEl) introOverlayEl.classList.add('is-hidden');

  const urlLang = params.get('lang');
  if (urlLang && UI_STRINGS[urlLang]) {
    uiLang = urlLang;
    localStorage.setItem(UI_LANG_STORAGE_KEY, uiLang);
    applyLanguageUI();
  }

  const urlRegions = params.get('region');
  if (urlRegions) {
    const requested = urlRegions.split(',').map((s) => s.trim()).filter((r) => INDIVIDUAL_REGIONS.includes(r));
    if (requested.length > 0) {
      const same = requested.length === activeRegions.size && requested.every((r) => activeRegions.has(r));
      if (!same && !isRegionLoading) {
        activeRegions.clear();
        requested.forEach((r) => activeRegions.add(r));
        updateRegionButtonsUI();
        clearLoadedRegionScene();
        await loadGLBHeadNeck();
      }
    }
  }

  const urlSlice = params.get('slice');
  if (urlSlice) {
    const [axis, valStr] = urlSlice.split(',');
    if (['x', 'y', 'z'].includes(axis)) {
      const axisBtn = sliceAxisButtons.find((b) => b.dataset.axis === axis);
      if (axisBtn) axisBtn.click();
      const sliceSliderEl = document.getElementById('slice-slider');
      if (sliceSliderEl && valStr) {
        sliceSliderEl.value = valStr;
        sliceSliderEl.dispatchEvent(new Event('input'));
      }
    }
  }

  const urlPart = params.get('part');
  if (urlPart && partsData[urlPart]) {
    setAppMode('explore');
    selectedExploreKey = urlPart;
    renderExploreCard(urlPart);
    refreshExploreHighlights();
  }

  const urlCam = params.get('cam');
  if (urlCam) {
    const nums = urlCam.split(',').map(Number);
    if (nums.length === 6 && nums.every((n) => Number.isFinite(n))) {
      camera.position.set(nums[0], nums[1], nums[2]);
      controls.target.set(nums[3], nums[4], nums[5]);
      controls.update();
    }
  }
}

// Guarded startup: run non-critical UI init safely so GLB loading is never blocked
function runStartupInit() {
  const safe = (label, fn) => {
    try { fn(); } catch (err) { console.warn(`Startup step "${label}" failed:`, err); }
  };
  safe('theme', () => applyTheme(currentTheme, { persist: false }));
  safe('language', () => applyLanguageUI());
  safe('regions', () => updateRegionButtonsUI());
  safe('boneOpacity', () => applyBoneOpacityUI());
  safe('quizSubmode', () => applyQuizSubmodeUI());
  safe('reviewMissed', () => updateReviewMissedUI());
  safe('flagged', () => updateFlaggedUI());
  safe('dueReview', () => updateDueReviewUI());
  safe('layers', () => renderLayersPanel());

  Promise.all([
    fetch('./ta_index.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch('./data/ui_strings.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch('./data/group_labels.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch('./data/surgical_regions.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch('./parts.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
  ])
    .then(([taIdx, uiData, grpData, surgData, legacyData]) => {
      if (taIdx && typeof setCanonicalTaIndex === 'function') {
        setCanonicalTaIndex(taIdx);
        canonicalTaRawIndex = taIdx;
      }
      if (uiData && typeof uiData === 'object') {
        Object.assign(UI_STRINGS, uiData);
        safe('language', () => applyLanguageUI());
      }
      if (grpData && typeof grpData === 'object') {
        if (grpData.ru) Z_ANATOMY_GROUP_RU = grpData.ru;
        if (grpData.ar) Z_ANATOMY_GROUP_AR = grpData.ar;
      }
      if (surgData && typeof surgData === 'object') {
        if (surgData.surgicalRegions) SURGICAL_REGIONS = reviveSerializedRegexes(surgData.surgicalRegions);
        if (surgData.abdominal9Regions) ABDOMINAL_9_REGIONS = reviveSerializedRegexes(surgData.abdominal9Regions);
      }
      legacyReferenceIndex = buildLegacyReferenceIndex(legacyData);
      // Pre-apply URL region before the initial GLB load so deep links don't load head_neck twice
      try {
        const preParams = new URLSearchParams(window.location.search);
        const preRegion = preParams.get('region');
        if (preRegion && typeof INDIVIDUAL_REGIONS !== 'undefined') {
          const valid = new Set([...INDIVIDUAL_REGIONS, 'full_body']);
          const req = preRegion === 'full_body'
            ? [...INDIVIDUAL_REGIONS]
            : preRegion.split(',').map((s) => s.trim()).filter((s) => valid.has(s));
          if (req.length > 0 && !(req.length === activeRegions.size && req.every((r) => activeRegions.has(r)))) {
            activeRegions.clear();
            req.forEach((r) => activeRegions.add(r));
            updateRegionButtonsUI();
          }
        }
      } catch (_) {}
      return loadGLBHeadNeck();
    })
    .then(() => {
      if (typeof applyInitialUrlParams === 'function') applyInitialUrlParams();
      if (typeof renderExamDecksPanel === 'function') renderExamDecksPanel();
      if (typeof updateDueReviewUI === 'function') updateDueReviewUI();
    })
    .catch((err) => {
      console.error('Failed to initialize head & neck model:', err);
      loadingStatusEl.textContent = 'Failed to load head & neck model.';
      loadingStatusEl.classList.remove('hidden');
      loadingStatusEl.classList.add('wrong');
    });
}

// --- Conditional Surgical / Fascial Spaces & 9 Abdominal Regions ---
let SURGICAL_REGIONS = {};
function reviveSerializedRegexes(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (typeof obj.__re === 'string') return new RegExp(obj.__re, obj.flags || 'i');
  if (Array.isArray(obj)) return obj.map(reviveSerializedRegexes);
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[k] = reviveSerializedRegexes(v);
  return out;
}

const ABDOMEN_WALL_REGEX = /\b(rectus abdominis|external abdominal oblique|internal abdominal oblique|transversus abdominis|xiphoid process|seventh rib|eighth rib|ninth rib|tenth rib|eleventh rib|twelfth rib|costal cartilage of (seventh|eighth|ninth|tenth) rib)\b/i;

let ABDOMINAL_9_REGIONS = {};

var surgicalRegionsExpanded = false;
var activeSurgicalRegionId = null;
var activeSurgicalRegionKeys = new Set();
var activeSurgicalRegionBoneKeys = new Set();
var activeSurgicalNerveKeys = new Set();
var activeSurgicalVesselKeys = new Set();
var surgicalViewMode = 'fade'; // 'fade' | 'isolate' | 'normal'
var surgicalIsolateNerves = true;
var surgicalIsolateVessels = true;
var surgicalRegionSide = 'both';
var surgicalRegionSideUserSet = false;
var activeSurgicalRegionHasSides = false;
var surgicalRegionOutlineGroup = null;
try {
  if (typeof THREE !== 'undefined' && typeof scene !== 'undefined' && scene) {
    surgicalRegionOutlineGroup = new THREE.Group();
    surgicalRegionOutlineGroup.name = 'surgicalRegionOutlineGroup';
    scene.add(surgicalRegionOutlineGroup);
  }
} catch (err) {
  console.warn('Could not initialize surgicalRegionOutlineGroup:', err);
}

function getSurgicalAccentHex() {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    if (raw) return new THREE.Color(raw).getHex();
  } catch (_) {}
  return 0x38bdf8;
}

function clearSurgicalRegionOutline() {
  if (!surgicalRegionOutlineGroup) return;
  const disposeObj = (obj) => {
    if (!obj) return;
    if (obj.children && obj.children.length > 0) {
      while (obj.children.length > 0) {
        const c = obj.children[0];
        obj.remove(c);
        disposeObj(c);
      }
    }
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m?.dispose?.());
      else obj.material?.dispose?.();
    }
  };
  disposeObj(surgicalRegionOutlineGroup);
}

function clearSurgicalOutlineIfPrimaryHidden() {
  if (!activeSurgicalRegionId || !activeSurgicalRegionKeys || activeSurgicalRegionKeys.size === 0) return;
  let anyPrimaryVisible = false;
  let anyRegionMeshVisible = false;
  activeSurgicalRegionKeys.forEach((key) => {
    const mesh = meshMap.get(key);
    if (!mesh || hiddenKeys.has(key)) return;
    const sysId = getSystemIdForEntry(partsData[key]);
    if (sysId && layerVisibility && !layerVisibility[sysId]) return;
    anyRegionMeshVisible = true;
    if (!activeSurgicalRegionBoneKeys || !activeSurgicalRegionBoneKeys.has(key)) {
      anyPrimaryVisible = true;
    }
  });
  if (!anyPrimaryVisible && !anyRegionMeshVisible) {
    clearActiveSurgicalRegion({ skipRefresh: true });
    if (typeof hideFloatingInfoSheet === 'function') hideFloatingInfoSheet();
  } else if (!anyPrimaryVisible) {
    clearSurgicalRegionOutline();
  }
}

function createSurgicalOutlineLoop(points, { dashed = false, showVertices = false, opacity = 0.95 } = {}) {
  if (!points || points.length < 3) return null;
  const accent = getSurgicalAccentHex();
  const group = new THREE.Group();
  const geom = new THREE.BufferGeometry().setFromPoints(points);
  const mat = dashed
    ? new THREE.LineDashedMaterial({
        color: accent,
        dashSize: 0.012,
        gapSize: 0.007,
        transparent: true,
        opacity,
        depthTest: false,
        depthWrite: false
      })
    : new THREE.LineBasicMaterial({
        color: accent,
        transparent: true,
        opacity,
        depthTest: false,
        depthWrite: false
      });
  const loop = new THREE.LineLoop(geom, mat);
  if (dashed) loop.computeLineDistances();
  loop.renderOrder = 10;
  group.add(loop);

  if (showVertices) {
    const dotGeom = new THREE.BufferGeometry().setFromPoints(points);
    const dotMat = new THREE.PointsMaterial({
      color: accent,
      size: 6,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.98,
      depthTest: false,
      depthWrite: false
    });
    const dots = new THREE.Points(dotGeom, dotMat);
    dots.renderOrder = 11;
    group.add(dots);
  }
  return group;
}

function getRegionMeshBox(regex, side = 'both') {
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  meshMap.forEach((mesh, key) => {
    const en0 = partsData[key]?.answers?.en?.[0] || key;
    if (!regex.test(key) && !regex.test(en0)) return;
    if (!matchesSurgicalSide(en0, key, side)) return;
    tmp.setFromObject(mesh);
    if (!tmp.isEmpty()) box.union(tmp);
  });
  return box.isEmpty() ? null : box;
}

function getRegionClosestVertex(regex, side, targetPt, minY = -Infinity, maxY = Infinity) {
  const meshes = [];
  meshMap.forEach((mesh, key) => {
    const en0 = partsData[key]?.answers?.en?.[0] || key;
    if (!regex.test(key) && !regex.test(en0)) return;
    if (!matchesSurgicalSide(en0, key, side)) return;
    meshes.push(mesh);
  });
  if (meshes.length === 0) return null;
  const verts = [];
  const budget = Math.max(80, Math.floor(800 / meshes.length));
  meshes.forEach((m) => sampleMeshWorldVertices(m, budget, verts));
  let best = null;
  let bestDistSq = Infinity;
  for (let i = 0; i < verts.length; i++) {
    const v = verts[i];
    if (v.y < minY || v.y > maxY) continue;
    const d2 = v.distanceToSquared(targetPt);
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = v;
    }
  }
  return best ? best.clone() : null;
}

// Region outline builders imported from ./src/region_outlines.js
const _getOutlineCtx = () => ({ meshMap, partsData, matchesSurgicalSide, activeSurgicalRegionKeys, activeSurgicalRegionBoneKeys });

function createSurgicalDepthVolume(outerPts, deepPts, { ribCount = 10, ribbonOpacity = 0.09, ribOpacity = 0.28 } = {}) {
  if (!outerPts || !deepPts || outerPts.length < 4 || deepPts.length !== outerPts.length) return null;
  const accent = getSurgicalAccentHex();
  const group = new THREE.Group();
  const n = outerPts.length;

  // Soft translucent connecting ribbon between superficial & deep contours
  const positions = [];
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const o0 = outerPts[i];
    const o1 = outerPts[next];
    const d0 = deepPts[i];
    const d1 = deepPts[next];
    positions.push(
      o0.x, o0.y, o0.z,
      d0.x, d0.y, d0.z,
      o1.x, o1.y, o1.z,
      o1.x, o1.y, o1.z,
      d0.x, d0.y, d0.z,
      d1.x, d1.y, d1.z
    );
  }
  const ribGeom = new THREE.BufferGeometry();
  ribGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const ribMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: ribbonOpacity,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false
  });
  const ribbonMesh = new THREE.Mesh(ribGeom, ribMat);
  ribbonMesh.renderOrder = 8;
  group.add(ribbonMesh);

  // Subtle connecting depth ribs
  const ribSegPts = [];
  const step = Math.max(1, Math.floor(n / ribCount));
  for (let i = 0; i < n; i += step) {
    ribSegPts.push(outerPts[i], deepPts[i]);
  }
  const segGeom = new THREE.BufferGeometry().setFromPoints(ribSegPts);
  const segMat = new THREE.LineBasicMaterial({
    color: accent,
    transparent: true,
    opacity: ribOpacity,
    depthTest: false,
    depthWrite: false
  });
  const ribs = new THREE.LineSegments(segGeom, segMat);
  ribs.renderOrder = 9;
  group.add(ribs);

  return group;
}

function buildSurgicalRegionOutline(regionObj, side) {
  try {
    clearSurgicalRegionOutline();
    if (!regionObj || !surgicalRegionOutlineGroup || typeof scene === 'undefined' || !scene) return;
    const sidesToDraw = (side === 'both' && activeSurgicalRegionHasSides) ? ['right', 'left'] : [side];
    sidesToDraw.forEach((s) => {
      const explicitPts = buildExplicitRegionOutlinePoints(regionObj.id, s, _getOutlineCtx());
      if (explicitPts) {
        const loop = createSurgicalOutlineLoop(explicitPts, { dashed: false, showVertices: true, opacity: 0.96 });
        if (loop) surgicalRegionOutlineGroup.add(loop);
      } else {
        const contour = buildAutoRegionOutlinePoints(regionObj, s, _getOutlineCtx());
        if (contour && contour.outerPts && contour.deepPts) {
          const vol = createSurgicalDepthVolume(contour.outerPts, contour.deepPts, { ribCount: 10, ribbonOpacity: 0.09, ribOpacity: 0.28 });
          if (vol) surgicalRegionOutlineGroup.add(vol);
          const deepLoop = createSurgicalOutlineLoop(contour.deepPts, { dashed: true, showVertices: false, opacity: 0.50 });
          if (deepLoop) surgicalRegionOutlineGroup.add(deepLoop);
          const outerLoop = createSurgicalOutlineLoop(contour.outerPts, { dashed: false, showVertices: false, opacity: 0.92 });
          if (outerLoop) surgicalRegionOutlineGroup.add(outerLoop);
        }
      }
    });
  } catch (err) {
    console.warn('Surgical region outline failed for', regionObj?.id, err);
  }
}
var abdomenGridActive = false;
var activeAbdomenCellId = null;
var activeAbdomenOrganKeys = new Set();
var activeAbdomenWallKeys = new Set();
var abdomenGridBounds = null;
var abdomenClipPlane = (typeof THREE !== 'undefined') ? new THREE.Plane(new THREE.Vector3(0, 0, -1), 10) : null;
var abdomenSlicePct = 42;
var abdomenSliceRange = null;
var abdomenClippedMeshes = new Set();
const _abdCornerVec = new THREE.Vector3();
const _abdCenterVec = new THREE.Vector3();
const _abdCamDirVec = new THREE.Vector3();
if (typeof window !== 'undefined') window.__abdomenGridReady = true;

// Shared pool of single-plane clipped material variants keyed by original material
// (prevents 800+ per-mesh clones and shader recompiles in abdomen/clip mode)
const _singlePlaneClipMatPool = new Map();

function _getPooledSinglePlaneClippedMaterial(origMat, plane) {
  if (!origMat || typeof origMat.clone !== 'function') return origMat;
  let pooled = _singlePlaneClipMatPool.get(origMat);
  if (!pooled) {
    pooled = origMat.clone();
    pooled.userData = { ...(pooled.userData || {}), __isSinglePlaneClipPoolMat: true, __isSharedBaseMat: false };
    pooled.clippingPlanes = [plane];
    pooled.needsUpdate = true;
    _singlePlaneClipMatPool.set(origMat, pooled);
  } else {
    const same = Array.isArray(pooled.clippingPlanes) && pooled.clippingPlanes.length === 1 && pooled.clippingPlanes[0] === plane;
    if (!same) {
      pooled.clippingPlanes = [plane];
    }
  }
  return pooled;
}

function setMeshClippingPlane(rootObj, plane) {
  if (!rootObj) return;
  const applyTo = (m) => {
    if (!m.material) return;
    if (!m.userData) m.userData = {};
    if (plane) {
      if (!m.userData.__origBeforeSingleClip) {
        m.userData.__origBeforeSingleClip = m.material;
      }
      const orig = m.userData.__origBeforeSingleClip;
      m.material = Array.isArray(orig)
        ? orig.map((mat) => _getPooledSinglePlaneClippedMaterial(mat, plane))
        : _getPooledSinglePlaneClippedMaterial(orig, plane);
    } else {
      if (m.userData.__origBeforeSingleClip) {
        m.material = m.userData.__origBeforeSingleClip;
        delete m.userData.__origBeforeSingleClip;
      } else {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          if (mat && !mat.userData?.__isSinglePlaneClipPoolMat && mat.clippingPlanes && mat.clippingPlanes.length > 0) {
            mat.clippingPlanes = [];
            mat.needsUpdate = true;
          }
        });
      }
      applyMeshVisualState(m);
    }
  };
  if (rootObj.isMesh) applyTo(rootObj);
  else if (typeof rootObj.traverse === 'function') {
    rootObj.traverse((c) => { if (c.isMesh) applyTo(c); });
  }
}

function clearAbdomenClippingPlanes() {
  abdomenClippedMeshes.forEach((mesh) => setMeshClippingPlane(mesh, null));
  abdomenClippedMeshes.clear();
}

function computeAbdomenSliceRange() {
  const wallBox = new THREE.Box3();
  const organBox = new THREE.Box3();
  const tmp = new THREE.Box3();
  const organRx = /\b(liver|gallbladder|stomach|spleen|pancreas|kidney|ascending colon|transverse colon|descending colon|sigmoid colon|jejunum|duodenum|urinary bladder|abdominal aorta)\b/i;
  meshMap.forEach((mesh, key) => {
    const en0 = partsData[key]?.answers?.en?.[0] || key;
    if (ABDOMEN_WALL_REGEX.test(key) || ABDOMEN_WALL_REGEX.test(en0)) {
      tmp.setFromObject(mesh);
      if (!tmp.isEmpty()) wallBox.union(tmp);
    } else if (organRx.test(key) || organRx.test(en0)) {
      tmp.setFromObject(mesh);
      if (!tmp.isEmpty()) organBox.union(tmp);
    }
  });
  if (wallBox.isEmpty()) return null;
  const maxZ = wallBox.max.z + 0.015;
  const minZ = !organBox.isEmpty() ? Math.min(wallBox.min.z, organBox.min.z) + 0.01 : wallBox.min.z;
  return { maxZ, minZ };
}

function applyAbdomenSlicePct(pct) {
  abdomenSlicePct = Math.max(0, Math.min(100, Number(pct) || 0));
  if (!abdomenClipPlane) return;
  if (!abdomenSliceRange) abdomenSliceRange = computeAbdomenSliceRange();
  if (!abdomenSliceRange) return;
  const t = abdomenSlicePct / 100;
  // Normal is (0, 0, -1): z <= constant is kept, z > constant (anterior) is clipped
  abdomenClipPlane.constant = abdomenSliceRange.maxZ - t * (abdomenSliceRange.maxZ - abdomenSliceRange.minZ);
  clearAbdomenClippingPlanes();
  if (abdomenGridActive && activeAbdomenCellId && abdomenSlicePct > 0) {
    activeAbdomenWallKeys.forEach((key) => {
      const mesh = meshMap.get(key);
      if (mesh) {
        setMeshClippingPlane(mesh, abdomenClipPlane);
        abdomenClippedMeshes.add(mesh);
      }
    });
  }
}

const surgicalRegionsBarEl = document.getElementById('surgical-regions-bar');
const surgicalRegionsToggleBtn = document.getElementById('surgical-regions-toggle');
const surgicalRegionsPillsEl = document.getElementById('surgical-regions-pills');
const surgicalRegionsHeaderRowEl = surgicalRegionsBarEl?.querySelector('.surgical-regions-header-row') || null;
const abdomenGridOverlayEl = document.getElementById('abdomen-grid-overlay');

function getActiveSurgicalRegionObj() {
  if (!activeSurgicalRegionId) return null;
  const grp = getActiveSurgicalRegionGroup();
  if (grp === 'full_body') {
    const keys = ['head_neck', 'torso', 'upper_limb', 'lower_limb'];
    for (let i = 0; i < keys.length; i++) {
      const found = (SURGICAL_REGIONS[keys[i]] || []).find((r) => r.id === activeSurgicalRegionId);
      if (found) return found;
    }
    return null;
  }
  return (SURGICAL_REGIONS[grp] || []).find((r) => r.id === activeSurgicalRegionId) || null;
}

function matchesSurgicalSide(en0, key, side) {
  if (!side || side === 'both') return true;
  const label = `${en0} ${key}`.toLowerCase();
  const hasLeft = /\bleft\b/.test(label);
  const hasRight = /\bright\b/.test(label);
  if (hasLeft && !hasRight) return side === 'left';
  if (hasRight && !hasLeft) return side === 'right';
  return true;
}

function isSurgicalRegionBoneMatch(regionObj, mesh, key, en0) {
  if (regionObj.bones) {
    return regionObj.bones.test(key) || regionObj.bones.test(en0);
  }
  return mesh?.userData?.system === 'bone' || getSystemIdForEntry(partsData[key]) === 'bone';
}

function buildSurgicalClipPlanesFromBox(box) {
  if (!box || box.isEmpty() || typeof THREE === 'undefined') return [];
  return [
    new THREE.Plane(new THREE.Vector3(1, 0, 0), -box.min.x),
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), box.max.x),
    new THREE.Plane(new THREE.Vector3(0, 1, 0), -box.min.y),
    new THREE.Plane(new THREE.Vector3(0, -1, 0), box.max.y),
    new THREE.Plane(new THREE.Vector3(0, 0, 1), -box.min.z),
    new THREE.Plane(new THREE.Vector3(0, 0, -1), box.max.z)
  ];
}

// Shared pool of clipped material variants keyed by original material to avoid per-mesh clones in ghost+clip mode
const _surgicalClipMatPool = new Map();

function _getPooledClippedMaterial(origMat) {
  if (!origMat || typeof origMat.clone !== 'function') return origMat;
  let pooled = _surgicalClipMatPool.get(origMat);
  if (!pooled) {
    pooled = origMat.clone();
    pooled.clipIntersection = false;
    pooled.userData = { ...(pooled.userData || {}), __isSurgicalClipPoolMat: true };
    pooled.clippingPlanes = surgicalClipPlanes;
    pooled.needsUpdate = true;
    _surgicalClipMatPool.set(origMat, pooled);
  } else if (pooled.clippingPlanes !== surgicalClipPlanes) {
    pooled.clippingPlanes = surgicalClipPlanes;
    pooled.clipIntersection = false;
  }
  return pooled;
}

function clearSurgicalClipPlanes() {
  if (!surgicalClippedMaterials || typeof surgicalClippedMaterials.forEach !== 'function') return;
  try {
    surgicalClippedMaterials.forEach((origMat, mesh) => {
      try {
        if (!mesh) return;
        const curMat = mesh.material;
        mesh.material = origMat;
        if (mesh.userData) {
          mesh.userData.isClonedMat = !(!Array.isArray(origMat) && origMat?.userData?.__isSharedBaseMat);
        }
        if (Array.isArray(curMat)) {
          curMat.forEach((m) => {
            if (m && !m.userData?.__isSharedBaseMat && !m.userData?.__isSurgicalClipPoolMat && (!Array.isArray(origMat) || !origMat.includes(m))) m?.dispose?.();
          });
        } else if (curMat && curMat !== origMat && !curMat.userData?.__isSharedBaseMat && !curMat.userData?.__isSurgicalClipPoolMat) {
          curMat.dispose?.();
        }
      } catch (err) {
        console.warn('clearSurgicalClipPlanes mesh skip:', err);
      }
    });
  } finally {
    surgicalClippedMaterials.clear();
    invalidateShadowMap();
  }
}

function applySurgicalClipPlanes() {
  if (!surgicalClippedMaterials) return;
  if (typeof tempCourseOverlayGroup !== 'undefined' && tempCourseOverlayGroup) return;
  if (typeof activeCourseTraceKey !== 'undefined' && activeCourseTraceKey && activeCourseTraceKeys && activeCourseTraceKeys.size > 0) return;
  if (typeof abdomenGridActive === 'boolean' && abdomenGridActive) return;
  if (typeof sliceAxis !== 'undefined' && sliceAxis !== 'off') return;
  if (!activeSurgicalRegionId || !Array.isArray(surgicalClipPlanes) || surgicalClipPlanes.length !== 6) return;
  if (surgicalViewMode !== 'isolate' && surgicalViewMode !== 'fade') return;
  if (!surgicalIsolateNerves && !surgicalIsolateVessels) return;
  invalidateShadowMap();

  const applyClipToMesh = (mesh) => {
    try {
      if (!mesh || !mesh.isMesh || !mesh.material) return;
      if (!surgicalClippedMaterials.has(mesh)) {
        surgicalClippedMaterials.set(mesh, mesh.material);
      }
      const orig = surgicalClippedMaterials.get(mesh);
      mesh.material = Array.isArray(orig)
        ? orig.map(_getPooledClippedMaterial)
        : _getPooledClippedMaterial(orig);
    } catch (err) {
      console.warn('applySurgicalClipPlanes mesh skip:', err);
    }
  };

  const keysToClip = new Set();
  if (surgicalIsolateNerves && activeSurgicalNerveKeys) {
    activeSurgicalNerveKeys.forEach((k) => keysToClip.add(k));
  }
  if (surgicalIsolateVessels && activeSurgicalVesselKeys) {
    activeSurgicalVesselKeys.forEach((k) => keysToClip.add(k));
  }
  keysToClip.forEach((key) => {
    if (activeSurgicalRegionBoneKeys && activeSurgicalRegionBoneKeys.has(key)) return;
    if (hiddenKeys.has(key)) return;
    const mesh = meshMap.get(key);
    if (!mesh || !mesh.visible) return;
    if (mesh.isMesh) applyClipToMesh(mesh);
    else if (typeof mesh.traverse === 'function') {
      mesh.traverse((child) => { if (child.isMesh) applyClipToMesh(child); });
    }
  });
}

function getSurgicalSideLabels() {
  if (uiLang === 'ru') return [['right', 'П'], ['left', 'Л'], ['both', 'Обе']];
  if (uiLang === 'ar') return [['right', 'ي'], ['left', 'ش'], ['both', 'كلاهما']];
  return [['right', 'R'], ['left', 'L'], ['both', 'Both']];
}

function syncSurgicalSideToggleButtons() {
  document.querySelectorAll('.surgical-side-toggle .surgical-side-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.side === surgicalRegionSide);
  });
}

function createSurgicalSideToggleEl(extraClass = '') {
  const sideWrap = document.createElement('div');
  sideWrap.className = extraClass ? `surgical-side-toggle ${extraClass}` : 'surgical-side-toggle';
  sideWrap.setAttribute('role', 'group');
  sideWrap.setAttribute('aria-label', 'Side filter');
  getSurgicalSideLabels().forEach(([val, lbl]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.side = val;
    b.className = `surgical-side-btn${surgicalRegionSide === val ? ' active' : ''}`;
    b.textContent = lbl;
    b.addEventListener('click', () => setSurgicalRegionSide(val));
    sideWrap.appendChild(b);
  });
  return sideWrap;
}

function isMeshInRegionBounds(mesh, regionBounds, side = 'both') {
  if (!mesh || !regionBounds || regionBounds.isEmpty()) return false;
  const key = mesh.name || '';
  const en0 = partsData[key]?.answers?.en?.[0] || key;
  if (!matchesSurgicalSide(en0, key, side)) return false;
  const meshBox = new THREE.Box3().setFromObject(mesh);
  if (meshBox.isEmpty()) return false;
  const center = meshBox.getCenter(new THREE.Vector3());
  if (regionBounds.containsPoint(center)) return true;
  if (!regionBounds.intersectsBox(meshBox)) return false;
  // Require meaningful overlap so long full-body nerves/vessels whose center is outside
  // the active region don't light up just because an AABB corner grazes the box
  const inter = meshBox.clone().intersect(regionBounds);
  const meshSize = meshBox.getSize(new THREE.Vector3());
  const regionSize = regionBounds.getSize(new THREE.Vector3());
  const meshVol = Math.max(meshSize.x * meshSize.y * meshSize.z, 1e-9);
  const interSize = inter.getSize(new THREE.Vector3());
  const interVol = Math.max(interSize.x * interSize.y * interSize.z, 0);
  const maxDim = Math.max(meshSize.x, meshSize.y, meshSize.z);
  const regionMaxDim = Math.max(regionSize.x, regionSize.y, regionSize.z, 1e-4);
  if (maxDim <= regionMaxDim * 1.15) return true;
  return (interVol / meshVol) >= 0.2;
}

function rebuildActiveSurgicalRegionSets(regionObj) {
  activeSurgicalRegionKeys.clear();
  activeSurgicalRegionBoneKeys.clear();
  activeSurgicalNerveKeys.clear();
  activeSurgicalVesselKeys.clear();
  activeSurgicalRegionHasSides = false;
  if (!regionObj) return;
  let sawLeft = false;
  let sawRight = false;
  const primaryBox = new THREE.Box3();
  const fullBox = new THREE.Box3();
  const tmpBox = new THREE.Box3();
  meshMap.forEach((mesh, key) => {
    const en0 = partsData[key]?.answers?.en?.[0] || key;
    const testRx = (rx, str) => (rx instanceof RegExp ? rx.test(str) : (typeof rx === 'string' && rx ? new RegExp(rx, 'i').test(str) : false));
    const isPrimary = regionObj.primary
      ? (testRx(regionObj.primary, key) || testRx(regionObj.primary, en0))
      : false;
    const isBone = regionObj.bones
      ? (regionObj.bones.test(key) || regionObj.bones.test(en0))
      : false;
    const matched = (regionObj.primary || regionObj.bones)
      ? (isPrimary || isBone)
      : (regionObj.match.test(key) || regionObj.match.test(en0));
    if (!matched) return;
    if (regionObj.exclude && (regionObj.exclude.test(key) || regionObj.exclude.test(en0))) return;
    const label = `${en0} ${key}`.toLowerCase();
    if (/\bleft\b/.test(label)) sawLeft = true;
    if (/\bright\b/.test(label)) sawRight = true;
    if (!matchesSurgicalSide(en0, key, surgicalRegionSide)) return;
    activeSurgicalRegionKeys.add(key);
    const treatedAsBone = isBone || (!isPrimary && isSurgicalRegionBoneMatch(regionObj, mesh, key, en0));
    if (treatedAsBone) {
      activeSurgicalRegionBoneKeys.add(key);
    }
    tmpBox.setFromObject(mesh);
    if (!tmpBox.isEmpty()) {
      fullBox.union(tmpBox);
      if (!treatedAsBone) primaryBox.union(tmpBox);
    }
  });
  activeSurgicalRegionHasSides = sawLeft && sawRight;

  // Compute clamped 3D region bounds padded by ~8% so wall-hugging nerves/vessels aren't dropped
  let baseBox = !primaryBox.isEmpty() ? primaryBox : fullBox;
  // Tightly clamp parotid compartment box to parotid gland + masseter + posterior belly of digastric
  // (never let full SCM down to clavicle or cranial vault vessels expand the box)
  if (regionObj.id === 'parotid') {
    const tightBox = new THREE.Box3();
    const bGland = getRegionMeshBox(/\bparotid gland\b/i, surgicalRegionSide);
    const bMass = getRegionMeshBox(/\bmasseter\b/i, surgicalRegionSide);
    const bDig = getRegionMeshBox(/posterior belly of (left|right) digastric/i, surgicalRegionSide);
    if (bGland) tightBox.union(bGland);
    if (bMass) tightBox.union(bMass);
    if (bDig) tightBox.union(bDig);
    if (!tightBox.isEmpty()) baseBox = tightBox;
  }
  const regionSize = !baseBox.isEmpty() ? baseBox.getSize(new THREE.Vector3()) : null;
  const paddedRegionBox = !baseBox.isEmpty()
    ? baseBox.clone().expandByVector(new THREE.Vector3(
        Math.max(regionSize.x * 0.08, 0.006),
        Math.max(regionSize.y * 0.08, 0.006),
        Math.max(regionSize.z * 0.08, 0.006)
      ))
    : null;
  // Build 6 slightly looser clipping planes (~12% pad) for natural entering/exiting nerve/vessel stubs
  activeSurgicalClipBox = !baseBox.isEmpty()
    ? baseBox.clone().expandByVector(new THREE.Vector3(
        Math.max(regionSize.x * 0.12, 0.012),
        Math.max(regionSize.y * 0.12, 0.012),
        Math.max(regionSize.z * 0.12, 0.012)
      ))
    : null;
  surgicalClipPlanes = buildSurgicalClipPlanesFromBox(activeSurgicalClipBox);

  // Identify nerves and vessels strictly scoped to the active region
  const nerveRx = /\bnerve\b/i;
  const vesselRx = /\b(artery|arteries|vein|veins|sinus|trunk|aorta|vena cava)\b/i;
  meshMap.forEach((mesh, key) => {
    const en0 = partsData[key]?.answers?.en?.[0] || key;
    if (!matchesSurgicalSide(en0, key, surgicalRegionSide)) return;
    const sys = getSystemIdForEntry(partsData[key]);
    const isNerve = sys === 'nerve' || nerveRx.test(en0);
    const isVessel = sys === 'vessel' || sys === 'artery' || sys === 'vein' || vesselRx.test(en0);
    if (!isNerve && !isVessel) return;

    const explicitNerve = regionObj.nerves
      ? (regionObj.nerves.test(key) || regionObj.nerves.test(en0))
      : false;
    const explicitVessel = regionObj.vessels
      ? (regionObj.vessels.test(key) || regionObj.vessels.test(en0))
      : false;
    const inRegionPrimary = activeSurgicalRegionKeys.has(key);
    const inBounds = paddedRegionBox ? isMeshInRegionBounds(mesh, paddedRegionBox, surgicalRegionSide) : false;

    if (isNerve && (explicitNerve || inRegionPrimary || inBounds)) {
      activeSurgicalNerveKeys.add(key);
    }
    if (isVessel && (explicitVessel || inRegionPrimary || inBounds)) {
      activeSurgicalVesselKeys.add(key);
    }
  });
}

function setSurgicalRegionSide(nextSide) {
  surgicalRegionSide = nextSide;
  surgicalRegionSideUserSet = true;
  const regionObj = getActiveSurgicalRegionObj();
  if (!regionObj) return;
  if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
  rebuildActiveSurgicalRegionSets(regionObj);
  buildSurgicalRegionOutline(regionObj, surgicalRegionSide);
  refreshExploreHighlights();
  if (activeSurgicalRegionKeys.size > 0) focusCameraOnKeys(activeSurgicalRegionKeys);
  syncSurgicalRegionsBar();
  syncSurgicalSideToggleButtons();
}

function getActiveSurgicalRegionGroup() {
  if (typeof INDIVIDUAL_REGIONS !== 'undefined' && INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r))) {
    return 'full_body';
  }
  if (activeRegions.size !== 1) return null;
  if (activeRegions.has('head_neck')) return 'head_neck';
  if (activeRegions.has('torso')) return 'torso';
  if (activeRegions.has('upper_limb')) return 'upper_limb';
  if (activeRegions.has('lower_limb')) return 'lower_limb';
  return null;
}

// Parent-tree maps & indexes imported from ./src/parent_trees.js
function normalizeAnatomyName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\.(l|r)$/i, '')
    .replace(/(\))[lr]$/i, '$1')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(left|right|sinister|sinistra|sinistrum|dexter|dextra|dextrum)\b/g, ' ')
    .replace(/[\u2010-\u2015_-]+/g, ' ')
    .replace(/[/,]+/g, ' ')
    .replace(/\b(supra|infra|sub|retro|hemi|intra|extra|inter|pre|post|peri|brachio|auriculo|pterygo|spheno|naso|fronto|maxillo|mandibulo)\s+(orbital|orbitalis|trochlear|trochlearis|clavian|clavia|mandibular|mandibularis|cephalic|cephalica|azygos|cranial|costal|auricular|palatine|temporal|labial|alveolar|mental|nasal|ciliary|thyroid|lingual|pharyngeal)\b/g, '$1$2')
    .replace(/\bsvc\b/g, 'superior vena cava')
    .replace(/\bivc\b/g, 'inferior vena cava')
    .replace(/\bijv\b/g, 'internal jugular vein')
    .replace(/\bejv\b/g, 'external jugular vein')
    .replace(/\bcca\b/g, 'common carotid artery')
    .replace(/\bica\b/g, 'internal carotid artery')
    .replace(/\beca\b/g, 'external carotid artery')
    .replace(/\b(venae|vena|veins)\b/g, 'vein')
    .replace(/\b(arteriae|arteria|arteries)\b/g, 'artery')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveRecursiveHierarchyKeys(key, mapArr, nodeById, childrenById, side, filterFn) {
  const out = new Set();
  const entry = partsData[key];
  const en0 = entry?.answers?.en?.[0] || key;
  const la0 = entry?.answers?.la?.[0] || '';
  const txt = normalizeAnatomyName(`${en0} ${la0} ${key}`);
  const seedNodes = mapArr.filter((n) => n.rx.test(txt));
  if (seedNodes.length === 0) return out;

  const nodeIds = new Set();
  const upQ = seedNodes.map((n) => n.id);
  const upSeen = new Set(upQ);
  while (upQ.length > 0) {
    const id = upQ.shift();
    nodeIds.add(id);
    const node = nodeById.get(id);
    if (!node) continue;
    const plist = typeof node.parents === 'function' ? node.parents(side) : (node.parents || []);
    plist.forEach((pid) => {
      if (!upSeen.has(pid)) {
        upSeen.add(pid);
        upQ.push(pid);
      }
    });
  }
  const downQ = seedNodes.map((n) => n.id);
  const downSeen = new Set(downQ);
  while (downQ.length > 0) {
    const id = downQ.shift();
    nodeIds.add(id);
    (childrenById.get(id) || []).forEach((cid) => {
      if (!downSeen.has(cid)) {
        downSeen.add(cid);
        downQ.push(cid);
      }
    });
  }

  const activeNodes = Array.from(nodeIds).map((id) => nodeById.get(id)).filter(Boolean);
  const checkCandidate = (k) => {
    if (k === key) return;
    if (filterFn && !filterFn(k)) return;
    const kEntry = partsData[k];
    const kEn = kEntry?.answers?.en?.[0] || k;
    const kLa = kEntry?.answers?.la?.[0] || '';
    const kTxt = normalizeAnatomyName(`${kEn} ${kLa} ${k}`);
    const kSide = getCourseKeySide(k);
    for (let i = 0; i < activeNodes.length; i++) {
      const node = activeNodes[i];
      if (!node.rx.test(kTxt)) continue;
      if (!node.midline && side !== 'both' && kSide !== 'both' && kSide !== side) continue;
      out.add(k);
      break;
    }
  };
  meshMap.forEach((_, k) => checkCandidate(k));
  if (typeof tempGhostMeshByKey !== 'undefined' && tempGhostMeshByKey.size > 0) {
    tempGhostMeshByKey.forEach((_, k) => {
      if (!meshMap.has(k)) checkCandidate(k);
    });
  }
  return out;
}

const COURSE_NON_VASCULAR_SINUS_RX = /\b(paranasal|frontal sinus|maxillary sinus|sphenoidal sinus|ethmoidal|mastoid|tarsal sinus)\b/i;
const COURSE_VESSEL_NAME_RX = /\b(artery|arteries|vein|veins|trunk|aorta|aortic|vena cava|venous sinus|dural sinus|sinus|plexus)\b/i;
const COURSE_STOP_WORDS = new Set([
  'left', 'right', 'anterior', 'posterior', 'superior', 'inferior', 'medial', 'lateral',
  'internal', 'external', 'superficial', 'deep', 'proximal', 'distal', 'ascending',
  'descending', 'transverse', 'middle', 'common', 'proper', 'main', 'branch', 'branches',
  'segment', 'segmental', 'part', 'division', 'trunk', 'artery', 'arteries', 'vein',
  'veins', 'nerve', 'nerves', 'root', 'roots', 'plexus', 'sinus', 'arch', 'node',
  'nodes', 'for', 'the', 'and', 'with', 'from', 'into', 'thoracic', 'abdominal', 'cervical'
]);
const COURSE_QUALIFIERS = ['internal', 'external', 'common', 'superficial', 'deep'];

function getCourseKeySide(key) {
  const k = String(key || '').toLowerCase();
  if (k.endsWith('.l')) return 'left';
  if (k.endsWith('.r')) return 'right';
  const entry = partsData[key];
  const en0 = (entry?.answers?.en?.[0] || '').toLowerCase();
  const la0 = (entry?.answers?.la?.[0] || '').toLowerCase();
  const txt = `${en0} ${la0}`;
  const hasL = /\b(left|sinister|sinistra|sinistrum)\b/.test(txt);
  const hasR = /\b(right|dexter|dextra|dextrum)\b/.test(txt);
  if (hasL && !hasR) return 'left';
  if (hasR && !hasL) return 'right';
  if (typeof parseRawGlbSideAndName === 'function') {
    const parsed = parseRawGlbSideAndName(key);
    if (parsed.isLeft) return 'left';
    if (parsed.isRight) return 'right';
  }
  return 'both';
}

function getCoursePeripheralNerveMatch(key) {
  const entry = partsData[key];
  const en0 = entry?.answers?.en?.[0] || key;
  const la0 = entry?.answers?.la?.[0] || '';
  const sys = entry ? getSystemIdForEntry(entry) : '';
  const label = `${en0} ${la0} ${key}`;
  if (entry && sys !== 'nerve') return null;
  if (!entry && !/\b(nerve|nervus|nervi|plexus|ramus|rami|radix|branch|branches)\b/i.test(label)) return null;
  const norm = normalizeAnatomyName(label);
  return NERVE_PARENT_MAP.find((n) => !n.cn && n.rx.test(norm)) || null;
}

function getCourseCranialNerveFamily(key) {
  const entry = partsData[key];
  const en0 = entry?.answers?.en?.[0] || key;
  const la0 = entry?.answers?.la?.[0] || '';
  const label = `${en0} ${la0} ${key}`;
  const sys = getSystemIdForEntry(entry);
  if (sys !== 'nerve' && !/\b(nerve|nervus|ganglion|radix|ramus|rami|optic\s+(chiasm|tract)|cn\s*(i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii|\d+))\b/i.test(label)) {
    return null;
  }
  return CRANIAL_NERVE_FAMILIES.find((fam) => fam.rx.test(label)) || null;
}

function isCourseVesselStructure(key) {
  const entry = partsData[key];
  const en0 = entry?.answers?.en?.[0] || key;
  const norm = normalizeAnatomyName(en0);
  const normKey = normalizeAnatomyName(key);
  if (COURSE_NON_VASCULAR_SINUS_RX.test(en0) || COURSE_NON_VASCULAR_SINUS_RX.test(key)) return false;
  if (entry) {
    const sys = getSystemIdForEntry(entry);
    if (sys === 'vessel' || sys === 'artery' || sys === 'vein') return true;
    if (sys === 'nerve' || sys === 'bone' || sys === 'muscle') return false;
  } else if (typeof tempGhostMeshByKey !== 'undefined' && tempGhostMeshByKey.has(key)) {
    const gm = tempGhostMeshByKey.get(key)?.[0];
    const gSys = gm?.userData?.system;
    if (gSys === 'vessel' || gSys === 'artery' || gSys === 'vein' || gSys === 'cardiovascular') return true;
    if (gSys === 'nerve' || gSys === 'bone' || gSys === 'muscle') return false;
  }
  return COURSE_VESSEL_NAME_RX.test(norm) || COURSE_VESSEL_NAME_RX.test(normKey);
}

function isCourseTraceEligible(key) {
  if (!key || !meshMap.has(key)) return false;
  return Boolean(getCourseCranialNerveFamily(key))
    || Boolean(getCoursePeripheralNerveMatch(key))
    || isCourseVesselStructure(key);
}

function getVesselKind(label) {
  const l = normalizeAnatomyName(label);
  if (/\b(vein|veins|vena|venae|vena cava|venous|venosum|venosa|venous network|rete venosum|venous arch|venous sinus|dural sinus|venous plexus)\b/.test(l)) return 'vein';
  if (/\bsinus\b/.test(l) && !/\b(paranasal|frontal|maxillary|sphenoidal|ethmoidal|mastoid|tarsal)\b/.test(l)) return 'vein';
  if (/\b(artery|arteries|arteria|aorta|aortic|truncus)\b/.test(l)) return 'artery';
  return 'other';
}

function getSpecificStemTokens(label) {
  const cleaned = String(label || '')
    .toLowerCase()
    .replace(/\.(l|r)$/i, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (!cleaned) return [];
  return cleaned
    .split(/\s+/)
    .filter((tok) => tok.length >= 4 && !COURSE_STOP_WORDS.has(tok));
}

function getCourseTraceKeys(key) {
  const result = new Set();
  if (!key || !meshMap.has(key)) return result;
  result.add(key);

  const side = getCourseKeySide(key);
  const en0 = partsData[key]?.answers?.en?.[0] || key;
  const label = `${en0} ${key}`.toLowerCase();

  // 1. Cranial Nerves (CN I–XII): unified recursive NERVE_PARENT_MAP resolver + dedicated foramen landmark
  const cnFam = getCourseCranialNerveFamily(key);
  if (cnFam) {
    // Strictly isolate V1 / V2 / V3 divisions before falling back to full CN V (V1 + V2 + V3)
    if (cnFam.id === 'cn5' && typeof TRIGEMINAL_PATHWAYS !== 'undefined' && Array.isArray(TRIGEMINAL_PATHWAYS)) {
      const normLabel = normalizeAnatomyName(`${en0} ${partsData[key]?.answers?.la?.[0] || ''} ${key}`);
      const V1_RX = /\b(ophthalmic|v1|frontal|supraorbital|supratrochlear|lacrimal|nasociliary|ciliary|ethmoidal|infratrochlear|dorsal nasal)\b/i;
      const V2_RX = /\b(maxillary|v2|infraorbital|zygomatic|superior alveolar|palatine|nasopalatine|sphenopalatine|pharyngeal|pterygopalatine)\b/i;
      const V3_RX = /\b(mandibular|v3|inferior alveolar|mental|lingual|buccal|auriculotemporal|mylohyoid|masseteric|deep temporal|pterygoid|incisive|masticatory)\b/i;

      let pw = null;
      let divForamenRx = cnFam.foramenMeshRx;
      if (V1_RX.test(normLabel)) {
        pw = TRIGEMINAL_PATHWAYS.find((p) => p.id === 'pathway::v1');
        divForamenRx = /\bsuperior orbital fissure\b/i;
      } else if (V2_RX.test(normLabel)) {
        pw = TRIGEMINAL_PATHWAYS.find((p) => p.id === 'pathway::v2');
        divForamenRx = /\bforamen rotundum\b/i;
      } else if (V3_RX.test(normLabel)) {
        pw = TRIGEMINAL_PATHWAYS.find((p) => p.id === 'pathway::v3');
        divForamenRx = /\bforamen ovale\b/i;
      } else {
        pw = TRIGEMINAL_PATHWAYS.find((p) => p.id === 'pathway::cn5');
      }

      if (pw && typeof resolvePathwaySideKeys === 'function') {
        resolvePathwaySideKeys(pw.nerveBases, side).forEach((k) => result.add(k));
        // Also pick up any division-specific nerve meshes exported separately in meshMap
        const divRx = pw.id === 'pathway::v1' ? V1_RX : pw.id === 'pathway::v2' ? V2_RX : pw.id === 'pathway::v3' ? V3_RX : null;
        if (divRx) {
          meshMap.forEach((_, k) => {
            const kEntry = partsData[k];
            if (getSystemIdForEntry(kEntry) !== 'nerve') return;
            const kSide = getCourseKeySide(k);
            if (side !== 'both' && kSide !== 'both' && kSide !== side) return;
            const kNorm = normalizeAnatomyName(`${kEntry?.answers?.en?.[0] || k} ${kEntry?.answers?.la?.[0] || ''} ${k}`);
            if (divRx.test(kNorm)) result.add(k);
          });
        }
        if (divForamenRx) {
          meshMap.forEach((_, k) => {
            const kEn = partsData[k]?.answers?.en?.[0] || k;
            const kSide = getCourseKeySide(k);
            if (side !== 'both' && kSide !== 'both' && kSide !== side) return;
            if (divForamenRx.test(kEn) || divForamenRx.test(k)) result.add(k);
          });
        }
        return result;
      }
    }

    const nerveKeys = resolveRecursiveHierarchyKeys(
      key,
      NERVE_PARENT_MAP,
      NERVE_NODE_BY_ID,
      NERVE_CHILDREN_BY_ID,
      side,
      (k) => {
        const s = getSystemIdForEntry(partsData[k]);
        return s === 'nerve' || /\b(nerve|nervus|ganglion|nucleus|chiasm|tract|radix|ramus)\b/i.test(`${partsData[k]?.answers?.en?.[0] || k} ${k}`);
      }
    );
    nerveKeys.forEach((k) => result.add(k));

    if (cnFam.foramenMeshRx) {
      meshMap.forEach((mesh, k) => {
        const kEn = partsData[k]?.answers?.en?.[0] || k;
        const kSide = getCourseKeySide(k);
        if (side !== 'both' && kSide !== 'both' && kSide !== side) return;
        if (cnFam.foramenMeshRx.test(kEn) || cnFam.foramenMeshRx.test(k)) result.add(k);
      });
    }
    return result;
  }

  // 1b. Peripheral / Lower-Limb & Lumbosacral / Lumbar Plexus Nerves
  const periphNerveNode = getCoursePeripheralNerveMatch(key);
  if (periphNerveNode) {
    const periphKeys = resolveRecursiveHierarchyKeys(
      key,
      NERVE_PARENT_MAP.filter((n) => !n.cn),
      NERVE_NODE_BY_ID,
      NERVE_CHILDREN_BY_ID,
      side,
      (k) => {
        const kEntry = partsData[k];
        if (kEntry) return getSystemIdForEntry(kEntry) === 'nerve';
        if (typeof tempGhostMeshByKey !== 'undefined' && tempGhostMeshByKey.has(k)) {
          const gSys = tempGhostMeshByKey.get(k)?.[0]?.userData?.system;
          if (gSys === 'bone' || gSys === 'muscle' || gSys === 'vessel' || gSys === 'artery' || gSys === 'vein') return false;
          if (gSys === 'nerve') return true;
        }
        return /\b(nerve|nervus|nervi|plexus|ramus|rami|radix|trunk|branch|branches|division)\b/i.test(k);
      }
    );
    periphKeys.forEach((k) => result.add(k));
    return result;
  }

  // 2. Arteries & Veins: recursive upstream (to heart chambers / aorta / SVC / IVC) + downstream (to terminal branches)
  if (isCourseVesselStructure(key)) {
    const kind = getVesselKind(en0);
    const heartChamberRx = /\b(left ventricle|right ventricle|left atrium|right atrium|ventriculus sinister|ventriculus dexter|atrium sinistrum|atrium dextrum)\b/i;
    const vesselKeys = resolveRecursiveHierarchyKeys(
      key,
      VESSEL_PARENT_MAP.filter((n) => kind === 'other' || n.kind === kind),
      VESSEL_NODE_BY_ID,
      VESSEL_CHILDREN_BY_ID,
      side,
      (k) => {
        const kEn = partsData[k]?.answers?.en?.[0] || k;
        if (heartChamberRx.test(normalizeAnatomyName(`${kEn} ${k}`))) return true;
        if (!isCourseVesselStructure(k)) return false;
        const kKind = getVesselKind(kEn);
        return kind === 'other' || kKind === 'other' || kKind === kind;
      }
    );
    if (vesselKeys.size > 0) {
      vesselKeys.forEach((k) => result.add(k));
      return result;
    }

    // Fallback: strict specific-stem match for vessels outside VESSEL_PARENT_MAP
    const stemTokens = getSpecificStemTokens(en0);
    if (stemTokens.length === 0) return result;
    const activeQualifiers = COURSE_QUALIFIERS.filter((q) => new RegExp(`\\b${q}\\b`, 'i').test(en0));

    meshMap.forEach((mesh, k) => {
      if (k === key) return;
      const kSide = getCourseKeySide(k);
      if (side !== 'both' && kSide !== 'both' && kSide !== side) return;
      if (!isCourseVesselStructure(k)) return;
      const kEn = partsData[k]?.answers?.en?.[0] || k;
      const kKind = getVesselKind(kEn);
      if (kind !== 'other' && kKind !== 'other' && kKind !== kind) return;

      const kLower = kEn.toLowerCase();
      if (activeQualifiers.includes('internal') && /\bexternal\b/.test(kLower)) return;
      if (activeQualifiers.includes('external') && /\binternal\b/.test(kLower)) return;

      const kTokens = new Set(getSpecificStemTokens(kEn));
      if (stemTokens.every((tok) => kTokens.has(tok))) {
        result.add(k);
      }
    });
  }

  return result;
}

function getCourseTraceTargetKeys(key) {
  const targets = new Set();
  if (!key || !meshMap.has(key)) return targets;
  const cnFam = getCourseCranialNerveFamily(key);
  if (!cnFam || !cnFam.targetMuscleRx) return targets;
  const side = getCourseKeySide(key);
  meshMap.forEach((mesh, k) => {
    const entry = partsData[k];
    if (getSystemIdForEntry(entry) !== 'muscle') return;
    const kSide = getCourseKeySide(k);
    if (side !== 'both' && kSide !== 'both' && kSide !== side) return;
    const en0 = entry?.answers?.en?.[0] || k;
    const la0 = entry?.answers?.la?.[0] || '';
    const txt = `${en0} ${la0} ${k}`;
    if (cnFam.targetMuscleRx.test(txt)) targets.add(k);
  });
  return targets;
}

// --- Course Trace Furcation Overlay (Dots + Non-Overlapping Leader Lines + Clickable Labels) ---

function humanizeCourseNodeId(id) {
  const s = String(id || '')
    .replace(/^(?:n_ll_|n_ul_|n_cn\d+_|n_|v_|a_)/, '')
    .replace(/_/g, ' ')
    .trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const COURSE_NODE_DISPLAY_LABELS = {
  v_ra: 'Right atrium',
  v_svc: 'Superior vena cava (SVC)',
  v_ivc: 'Inferior vena cava (IVC)',
  a_lv: 'Left ventricle',
  a_asc: 'Ascending aorta',
  a_arch: 'Arch of aorta',
  a_desc_th: 'Descending thoracic aorta',
  a_desc_abd: 'Abdominal aorta',
  n_ll_lumbar_plexus: 'Lumbar plexus',
  n_ll_sacral_plexus: 'Sacral plexus',
  n_ul_brachial_plexus: 'Brachial plexus',
  n_ll_common_fibular: 'Common fibular nerve',
  n_ll_sup_fibular: 'Superficial fibular nerve',
  n_ll_deep_fibular: 'Deep fibular nerve',
  n_ll_med_sural_cut: 'Medial sural cutaneous nerve',
  n_ll_lat_sural_cut: 'Lateral sural cutaneous nerve',
  n_ll_sural_comm: 'Sural communicating branch',
  n_ll_med_plantar: 'Medial plantar nerve',
  n_ll_lat_plantar: 'Lateral plantar nerve',
  n_ll_med_crural_saph: 'Medial crural cutaneous branches',
  n_ll_infrapatellar: 'Infrapatellar branch',
  n_ll_saphenous: 'Saphenous nerve',
  n_ll_femoral: 'Femoral nerve',
  n_ll_obturator: 'Obturator nerve',
  n_ll_lfcn: 'Lateral femoral cutaneous nerve',
  n_ll_pfcn: 'Posterior femoral cutaneous nerve',
  n_ll_sup_gluteal: 'Superior gluteal nerve',
  n_ll_inf_gluteal: 'Inferior gluteal nerve',
  n_ll_sciatic: 'Sciatic nerve',
  n_ll_tibial: 'Tibial nerve',
  n_ll_sural: 'Sural nerve',
  n_ll_genitofemoral: 'Genitofemoral nerve',
  n_ll_ilioinguinal: 'Ilioinguinal nerve',
  n_ll_iliohypogastric: 'Iliohypogastric nerve'
};

function getCourseLineageSteps(key) {
  if (!key || !partsData[key]) return [];
  const entry = partsData[key];
  const en0 = entry.answers?.en?.[0] || key;
  const la0 = entry.answers?.la?.[0] || '';
  const norm = normalizeAnatomyName(`${en0} ${la0} ${key}`);
  const side = (typeof getCourseKeySide === 'function') ? getCourseKeySide(key) : 'both';

  const cnFam = (typeof getCourseCranialNerveFamily === 'function') ? getCourseCranialNerveFamily(key) : null;
  const periphNode = (!cnFam && typeof getCoursePeripheralNerveMatch === 'function') ? getCoursePeripheralNerveMatch(key) : null;
  const isVessel = !cnFam && !periphNode && (typeof isCourseVesselStructure === 'function' && isCourseVesselStructure(key));
  if (!cnFam && !periphNode && !isVessel) return [];

  const isNerve = Boolean(cnFam || periphNode);
  const vesselKind = isVessel ? getVesselKind(en0) : 'other';
  const color = isNerve ? '#facc15' : (vesselKind === 'vein' ? '#3b82f6' : '#ef4444');

  const mapArr = isNerve
    ? (cnFam ? NERVE_PARENT_MAP.filter((n) => n.cn) : NERVE_PARENT_MAP.filter((n) => !n.cn))
    : VESSEL_PARENT_MAP.filter((n) => vesselKind === 'other' || n.kind === vesselKind);
  const nodeById = isNerve ? NERVE_NODE_BY_ID : VESSEL_NODE_BY_ID;

  const seed = mapArr.find((n) => n.rx.test(norm));
  if (!seed && !cnFam) return [];

  const findLoadedKeyForNode = (node) => {
    if (!node || typeof meshMap === 'undefined') return null;
    for (const [k] of meshMap) {
      if (k === key) continue;
      const kSide = getCourseKeySide(k);
      if (!node.midline && side !== 'both' && kSide !== 'both' && kSide !== side) continue;
      const ke = partsData[k];
      const kNorm = normalizeAnatomyName(`${ke?.answers?.en?.[0] || k} ${ke?.answers?.la?.[0] || ''} ${k}`);
      if (node.rx.test(kNorm)) return k;
    }
    return null;
  };

  const steps = [{
    label: formatCapitalized(getDisplayName(key) || en0),
    key,
    isSelected: true,
    isOrigin: false,
    color
  }];

  const visited = new Set();
  let cur = seed;
  if (cur) visited.add(cur.id);
  let guard = 0;
  while (cur && guard < 12) {
    guard++;
    const plist = typeof cur.parents === 'function' ? cur.parents(side) : (cur.parents || []);
    if (!plist.length) break;
    const nextId = plist.find((pid) => !visited.has(pid));
    if (!nextId) break;
    visited.add(nextId);
    const nextNode = nodeById.get(nextId);
    if (!nextNode) break;
    const loadedKey = findLoadedKeyForNode(nextNode);
    const activeL10nLang = (langMode === 'ar' || (langMode === 'both' && uiLang === 'ar'))
      ? 'ar'
      : ((langMode === 'ru' || (langMode === 'both' && uiLang === 'ru')) ? 'ru' : '');
    const rawStepEn = COURSE_NODE_DISPLAY_LABELS[nextId] || humanizeCourseNodeId(nextId);
    let label = '';
    if (loadedKey && typeof getDisplayName === 'function') {
      const disp = getDisplayName(loadedKey);
      label = disp ? (activeL10nLang ? disp : formatCapitalized(disp)) : '';
    }
    if (!label && activeL10nLang && typeof resolveLocalizedPartName === 'function') {
      label = resolveLocalizedPartName(rawStepEn, { answers: { en: [rawStepEn] } }, activeL10nLang);
    }
    if (!label) label = rawStepEn;
    if (steps[steps.length - 1].label.toLowerCase() !== label.toLowerCase()) {
      steps.push({ label, key: loadedKey, isSelected: false, isOrigin: false, color });
    }
    cur = nextNode;
  }

  // Append clean origin / root / skull base foramen endpoint
  if (cnFam && cnFam.foramen?.en) {
    const fKey = cnFam.foramen.en.toLowerCase().trim();
    const fOv = COURSE_TRACE_LABEL_OVERRIDES[fKey];
    const fLabel = (langMode === 'ar' || (langMode === 'both' && uiLang === 'ar'))
      ? (cnFam.foramen.ar || fOv?.ar || cnFam.foramen.en)
      : ((langMode === 'ru' || (langMode === 'both' && uiLang === 'ru'))
        ? (cnFam.foramen.ru || fOv?.ru || cnFam.foramen.en)
        : cnFam.foramen.en);
    if (!steps.some((s) => s.label.toLowerCase() === fLabel.toLowerCase())) {
      steps.push({ label: fLabel, key: null, isSelected: false, isOrigin: true, color });
    }
  } else if (periphNode) {
    const rootMeta = getPeripheralRootOriginMeta(key);
    if (rootMeta) {
      const idx = steps.findIndex((s) => s.label.toLowerCase() === rootMeta.name.toLowerCase());
      const fullOrigin = `${rootMeta.name} (${rootMeta.roots})`;
      if (idx >= 0) {
        steps[idx].label = fullOrigin;
        steps[idx].isOrigin = true;
      } else {
        steps.push({ label: fullOrigin, key: null, isSelected: false, isOrigin: true, color });
      }
    }
  }

  if (steps.length > 1) {
    steps[steps.length - 1].isOrigin = true;
  }
  return steps;
}

function getPeripheralRootOriginMeta(key) {
  const norm = normalizeAnatomyName(`${partsData[key]?.answers?.en?.[0] || key} ${partsData[key]?.answers?.la?.[0] || ''} ${key}`);
  // Lumbar plexus (specific root levels per branch)
  if (/\b(ilio\s*hypogastric|iliohypogastricus)\b/i.test(norm)) return { name: 'Lumbar plexus', roots: 'T12–L1', rx: /lumbar\s+plexus|plexus\s+lumbalis/i };
  if (/\b(ilio\s*inguinal|ilioinguinalis)\b/i.test(norm)) return { name: 'Lumbar plexus', roots: 'L1', rx: /lumbar\s+plexus|plexus\s+lumbalis/i };
  if (/\b(genitofemoral|genitofemoralis)\b/i.test(norm)) return { name: 'Lumbar plexus', roots: 'L1–L2', rx: /lumbar\s+plexus|plexus\s+lumbalis/i };
  if (/\b(lateral\s+femoral\s+cutaneous|lateral\s+cutaneous\s+nerve\s+of\s+thigh|cutaneus\s+femoris\s+lateralis)\b/i.test(norm)) return { name: 'Lumbar plexus', roots: 'L2–L3', rx: /lumbar\s+plexus|plexus\s+lumbalis/i };
  if (/\b(femoral|saphen|infrapatellar|crural|obturator)/i.test(norm)) return { name: 'Lumbar plexus', roots: 'L2–L4', rx: /lumbar\s+plexus|plexus\s+lumbalis/i };
  // Sacral plexus
  if (/\b(superior\s+gluteal|gluteus\s+superior)\b/i.test(norm)) return { name: 'Sacral plexus', roots: 'L4–S1', rx: /sacral\s+plexus|lumbosacral|plexus\s+sacralis/i };
  if (/\b(inferior\s+gluteal|gluteus\s+inferior)\b/i.test(norm)) return { name: 'Sacral plexus', roots: 'L5–S2', rx: /sacral\s+plexus|lumbosacral|plexus\s+sacralis/i };
  if (/\b(posterior\s+femoral\s+cutaneous|posterior\s+cutaneous\s+nerve\s+of\s+thigh|cutaneus\s+femoris\s+posterior)\b/i.test(norm)) return { name: 'Sacral plexus', roots: 'S1–S3', rx: /sacral\s+plexus|lumbosacral|plexus\s+sacralis/i };
  if (/\b(pudendal|pudendus)\b/i.test(norm)) return { name: 'Sacral plexus', roots: 'S2–S4', rx: /sacral\s+plexus|lumbosacral|plexus\s+sacralis/i };
  if (/\b(common\s+(fibular|peroneal)|fibularis\s+communis|superficial\s+(fibular|peroneal)|deep\s+(fibular|peroneal)|fibularis\s+(superficialis|profundus)|sural\s+communicating|lateral\s+sural)\b/i.test(norm)) return { name: 'Sacral plexus', roots: 'L4–S2', rx: /sacral\s+plexus|lumbosacral|plexus\s+sacralis/i };
  if (/\b(sciatic|ischiadicus|tibial|tibialis|sural|plantar|calcaneal|piriformis|quadratus\s+femoris)\b/i.test(norm)) return { name: 'Sacral plexus', roots: 'L4–S3', rx: /sacral\s+plexus|lumbosacral|plexus\s+sacralis/i };
  // Brachial plexus
  if (/\b(axillary|axillaris)\b/i.test(norm)) return { name: 'Brachial plexus', roots: 'C5–C6', rx: /brachial\s+plexus|plexus\s+brachialis/i };
  if (/\b(musculocutaneous|musculocutaneus|lateral\s+antebrachial\s+cutaneous)\b/i.test(norm)) return { name: 'Brachial plexus', roots: 'C5–C7', rx: /brachial\s+plexus|plexus\s+brachialis/i };
  if (/\b(ulnar|ulnaris)\b/i.test(norm)) return { name: 'Brachial plexus', roots: 'C8–T1', rx: /brachial\s+plexus|plexus\s+brachialis/i };
  if (/\b(median|medianus|anterior\s+interosseous|radial|radialis|posterior\s+interosseous|brachial\s+plexus)\b/i.test(norm)) return { name: 'Brachial plexus', roots: 'C5–T1', rx: /brachial\s+plexus|plexus\s+brachialis/i };
  return null;
}

// Extracted to ./src/course_trace.js (zero circular imports, module-level scratch Vector3/Box3 reuse)
function buildCourseTraceOverlayItems(selectedKey, matchedMeshes, isNerveTrace, vesselKind) {
  return _buildCourseTraceOverlayItemsImpl(selectedKey, matchedMeshes, isNerveTrace, vesselKind, {
    scene,
    partsData,
    langMode,
    uiLang,
    getCourseKeySide,
    getCourseCranialNerveFamily,
    getPeripheralRootOriginMeta,
    getDisplayName,
    stripOverlayLatinSuffix,
    formatCapitalized,
    normalizeAnatomyName
  });
}

function scheduleCourseTraceOverlaySync() {
  _scheduleCourseTraceOverlaySyncImpl(() => activeCourseTraceKey, syncCourseTraceOverlay);
}

function syncCourseTraceOverlay() {
  _syncCourseTraceOverlayImpl({
    activeCourseTraceKey,
    camera,
    viewport,
    sidebarEl,
    floatingInfoSheet,
    exploreCard,
    floatingShowAllPill,
    cachedVpW: _cachedVpW,
    cachedVpH: _cachedVpH,
    langMode,
    uiLang,
    meshMap,
    hiddenKeys,
    sliceAxis,
    slicePlane,
    onScheduleSync: scheduleCourseTraceOverlaySync,
    onChipSelect: (rawKey) => {
      let targetKey = meshMap.has(rawKey) ? rawKey : null;
      if (!targetKey) {
        const low = rawKey.toLowerCase().trim();
        for (const mk of meshMap.keys()) {
          if (mk.toLowerCase().trim() === low) {
            targetKey = mk;
            break;
          }
        }
      }
      if (!targetKey && typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup) {
        const low = rawKey.toLowerCase().trim();
        let foundGhost = null;
        tempGhostBodyGroup.traverse((c) => {
          if (foundGhost || !c?.isMesh || !c.name) return;
          if (c.name.toLowerCase().trim() === low) foundGhost = c;
        });
        if (foundGhost) {
          targetKey = foundGhost.name;
          if (!partsData[targetKey]) {
            const cleanName = targetKey.replace(/\.(l|r|g)$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
            partsData[targetKey] = {
              answers: { en: [cleanName] },
              description: `${cleanName} — major vascular trunk traced from the thoracic/cardiovascular course tree.`,
              category: 'vessel'
            };
          }
        }
      }
      if (!targetKey) return;
      if (appMode !== 'explore') setAppMode('explore');
      selectedExploreKeys.clear();
      selectedExploreKeys.add(targetKey);
      selectedExploreKey = targetKey;
      // Populate and show #floating-info-sheet only — preserve active Trace Course & ghost-body state
      renderExploreCard(targetKey, { preserveCourseTrace: true });
      showFloatingInfoSheet();
    }
  });
}

function clearCourseTrace({ skipRefresh = false } = {}) {
  hideCourseTraceOverlay();
  hideCourseTraceFlowTab();
  // Keep __ghost_shell_merged__ mounted & untouched when a surgical region filter is still active
  if (!(typeof activeSurgicalRegionId === 'string' && activeSurgicalRegionId && surgicalViewMode === 'fade')) {
    clearTempGhostBody();
  }
  activeCourseTraceKey = null;
  activeCourseTraceKeys.clear();
  if (activeCourseTraceTargetKeys) activeCourseTraceTargetKeys.clear();
  if (courseTracePrevGroupVis && typeof systemGroups !== 'undefined') {
    Object.entries(courseTracePrevGroupVis).forEach(([sysId, wasVis]) => {
      if (systemGroups[sysId]) systemGroups[sysId].visible = wasVis;
      if (typeof layerVisibility !== 'undefined') layerVisibility[sysId] = wasVis;
    });
    courseTracePrevGroupVis = null;
  }
  if (!skipRefresh) {
    refreshExploreHighlights();
    if (typeof rebuildPinsForSelectedBone === 'function') rebuildPinsForSelectedBone();
    updateFloatingShowAllPill();
  }
}

let _wholeBodyCourseCandidatesLoaded = false;
let _wholeBodyCourseCandidatesPromise = null;

// Lazy-loads full-res traceable vessel/nerve/heart-chamber candidates from whole_body_draco.glb
// ONLY when traceFullCourse() is actually invoked (keeps ghost silhouettes fast & low-memory).
async function ensureWholeBodyCourseCandidates(group) {
  if (!group || _wholeBodyCourseCandidatesLoaded) return;
  const isFullBodyActive = typeof INDIVIDUAL_REGIONS !== 'undefined' && INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r));
  if (isFullBodyActive) return;
  if (_wholeBodyCourseCandidatesPromise) return _wholeBodyCourseCandidatesPromise;

  _wholeBodyCourseCandidatesPromise = (async () => {
    const gltf = cachedWholeBodyGltf || (typeof loadWholeBodyGLBOnce === 'function' ? await loadWholeBodyGLBOnce('Full Body') : null);
    if (!gltf?.scene) return;
    let ghostMat = null;
    group.traverse((c) => {
      if (!ghostMat && c.isMesh && c.userData?.ghostBaseMat) ghostMat = c.userData.ghostBaseMat;
    });
    const gltfJson = gltf.parser?.json || {};
    const gltfNodes = gltfJson.nodes || [];
    const gltfMeshes = gltfJson.meshes || [];
    const gltfMaterials = gltfJson.materials || [];
    const parentNodeIndex = new Map();
    gltfNodes.forEach((n, idx) => {
      if (Array.isArray(n.children)) {
        n.children.forEach((childIdx) => parentNodeIndex.set(childIdx, idx));
      }
    });
    const getAncestors = (nodeIdx) => {
      const chain = [];
      let cur = nodeIdx;
      while (parentNodeIndex.has(cur)) {
        cur = parentNodeIndex.get(cur);
        if (gltfNodes[cur]?.name) chain.push(gltfNodes[cur].name);
      }
      return chain;
    };
    const sceneObjects = new Set();
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => sceneObjects.add(o));
    const nodeObjects = gltf.parser && gltfNodes.length > 0
      ? await Promise.all(gltfNodes.map((_, i) => gltf.parser.getDependency('node', i).catch(() => null)))
      : [];
    const nodeObjectSet = new Set(nodeObjects.filter(Boolean));
    const TRACEABLE_SYSTEMS = new Set(['vessel', 'artery', 'vein', 'cardiovascular', 'nerve']);
    const HEART_CHAMBER_RX = /\b(left ventricle|right ventricle|left atrium|right atrium|ventriculus sinister|ventriculus dexter|atrium sinistrum|atrium dextrum)\b/i;

    const savedRegions = Array.from(activeRegions);
    if (typeof INDIVIDUAL_REGIONS !== 'undefined') {
      INDIVIDUAL_REGIONS.forEach((r) => activeRegions.add(r));
    }
    try {
      nodeObjects.forEach((obj, nodeIdx) => {
        if (!obj || !sceneObjects.has(obj)) return;
        const nodeDef = gltfNodes[nodeIdx];
        if (!nodeDef || nodeDef.mesh === undefined) return;
        const rawName = (nodeDef.name || obj.name || `Structure_${nodeIdx}`).trim();
        if (meshMap.has(rawName)) return;
        const ancestors = getAncestors(nodeIdx);
        const meshDef = gltfMeshes[nodeDef.mesh];
        const prims = meshDef?.primitives || [];
        const materialNames = prims.map((p) => (p.material !== undefined ? (gltfMaterials[p.material]?.name || 'NONE') : 'NONE'));
        const primitiveModes = prims.map((p) => (p.mode !== undefined ? p.mode : 4));
        const decision = classifyZAnatomyNode(rawName, ancestors, materialNames, primitiveModes);
        if (!decision || !decision.keep) return;
        const isTraceable = TRACEABLE_SYSTEMS.has(decision.system) || HEART_CHAMBER_RX.test(rawName);
        if (!isTraceable) return;

        const primMeshes = obj.isMesh
          ? [obj]
          : obj.children.filter((c) => c.isMesh && !nodeObjectSet.has(c));
        primMeshes.forEach((primMesh) => {
          if (!primMesh || !primMesh.geometry || isBlenderHelperMesh(primMesh)) return;
          const clone = new THREE.Mesh(primMesh.geometry, ghostMat || primMesh.material);
          clone.name = rawName;
          clone.userData = { system: decision.system, isTempCourseCandidate: true, ghostBaseMat: ghostMat || primMesh.material };
          clone.castShadow = false;
          clone.receiveShadow = false;
          clone.frustumCulled = true;
          clone.applyMatrix4(primMesh.matrixWorld);
          clone.updateMatrix();
          clone.matrixAutoUpdate = false;
          clone.renderOrder = 15;
          clone.visible = false;
          group.add(clone);
          if (!tempGhostMeshByKey.has(rawName)) tempGhostMeshByKey.set(rawName, []);
          tempGhostMeshByKey.get(rawName).push(clone);
        });
      });
      _wholeBodyCourseCandidatesLoaded = true;
      group.updateMatrixWorld(true);
    } finally {
      activeRegions.clear();
      savedRegions.forEach((r) => activeRegions.add(r));
    }
  })().finally(() => {
    _wholeBodyCourseCandidatesPromise = null;
  });
  return _wholeBodyCourseCandidatesPromise;
}

async function traceFullCourse(meshOrKey) {
  _budgetedContextLock = false;
  clearBudgetedContextWindow();
  const key = typeof meshOrKey === 'string' ? meshOrKey : (meshOrKey?.name || null);
  if (!key || !meshMap.has(key)) return;
  if (activeCourseTraceKey === key) {
    clearCourseTrace({ skipRefresh: false });
    renderExploreCard(key);
    return;
  }
  // Turn off competing single-mesh isolate/fade/search window without touching active surgical region state
  // (so clearing Trace Course restores any active surgical region and its clipping planes cleanly)
  isolatedKey = null;
  fadeOthersKey = null;
  isolatedKeys.clear();
  if (typeof searchFocusState !== 'undefined') searchFocusState = null;
  activeCourseTraceKey = key;

  // Record original parent group visibility so Show All restores the exact prior state
  if (!courseTracePrevGroupVis && typeof systemGroups !== 'undefined') {
    courseTracePrevGroupVis = {};
    Object.keys(systemGroups).forEach((sysId) => {
      if (systemGroups[sysId] && !systemGroups[sysId].visible) {
        courseTracePrevGroupVis[sysId] = false;
      }
    });
  }

  // Ensure the full-body ghost shell and lazy cross-region course candidates are loaded
  // (without switching the active UI region pill) so torso trunks are available to getCourseTraceKeys()
  const ghostGroup = await ensureTempGhostBody();
  if (ghostGroup) await ensureWholeBodyCourseCandidates(ghostGroup);
  if (activeCourseTraceKey !== key) return;

  activeCourseTraceKeys = getCourseTraceKeys(key);
  activeCourseTraceTargetKeys = getCourseTraceTargetKeys(key);

  const isNerveTrace = Boolean(
    (typeof getCourseCranialNerveFamily === 'function' && getCourseCranialNerveFamily(key))
    || (typeof getCoursePeripheralNerveMatch === 'function' && getCoursePeripheralNerveMatch(key))
  );
  const vesselKind = !isNerveTrace ? getVesselKind(partsData[key]?.answers?.en?.[0] || key) : 'other';
  const selectedSide = getCourseKeySide(key);
  const isSameSideOrMidline = (candName) => {
    if (!candName) return false;
    if (selectedSide === 'both') return true;
    const candSide = getCourseKeySide(candName);
    return candSide === 'both' || candSide === selectedSide;
  };
  const normalizedChain = new Set(Array.from(activeCourseTraceKeys).filter(isSameSideOrMidline).map((k) => normalizeAnatomyName(k)));
  const chainKeys = Array.from(activeCourseTraceKeys).filter(isSameSideOrMidline);

  // Match chainKeys against BOTH meshMap AND tempGhostBodyGroup meshes
  const matchedMeshes = [];
  const courseGhostMat = new THREE.MeshStandardMaterial({
    color: isNerveTrace ? 0xfacc15 : (vesselKind === 'vein' ? 0x3b82f6 : 0xef4444),
    emissive: isNerveTrace ? 0xd97706 : (vesselKind === 'vein' ? 0x1d4ed8 : 0xb91c1c),
    emissiveIntensity: 0.42,
    roughness: 0.35,
    metalness: 0.05,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    side: THREE.DoubleSide,
    clippingPlanes: []
  });
  courseGhostMat.userData = { __isTempGhostMat: true };

  // Force parent chains visible on all whitelisted anatomical meshes (never filteredOut helpers/labels/planes)
  // Keep lightweight ghost_body.glb shell visible; show full-res whole_body_draco.glb candidate meshes ONLY when matched
  let ghostedCount = 0;
  let promotedGhostCount = 0;
  if (ghostGroup) {
    for (let p = ghostGroup; p; p = p.parent) p.visible = true;
    ghostGroup.traverse((c) => {
      if (!c.isMesh) return;
      if (c.userData?.isGhostShellMesh) {
        c.visible = true;
        c.renderOrder = 1;
        ghostedCount++;
        return;
      }
      const cNorm = normalizeAnatomyName(c.name || '');
      const inCourse = Boolean(c.name && isSameSideOrMidline(c.name) && (activeCourseTraceKeys.has(c.name) || (cNorm && normalizedChain.has(cNorm))));
      if (inCourse) {
        c.material = courseGhostMat;
        c.renderOrder = 15;
        c.visible = true;
        for (let p = c; p; p = p.parent) p.visible = true;
        matchedMeshes.push(c);
        promotedGhostCount++;
      } else {
        if (c.userData?.ghostBaseMat && c.material !== c.userData.ghostBaseMat) {
          c.material = c.userData.ghostBaseMat;
        }
        c.visible = false; // keep untraced full-res torso meshes hidden (0 draw calls)
      }
    });
  }
  if (promotedGhostCount === 0) {
    courseGhostMat.dispose?.();
  }

  const hasLightGhostShell = Boolean(
    ghostGroup &&
    ghostGroup.children.some((c) => c.userData?.isGhostShellMesh)
  );
  meshMap.forEach((mesh, k) => {
    const kNorm = normalizeAnatomyName(k);
    const inCourse = isSameSideOrMidline(k) && (activeCourseTraceKeys.has(k) || (kNorm && normalizedChain.has(kNorm)));
    if (inCourse) {
      for (let p = mesh; p; p = p.parent) p.visible = true;
      matchedMeshes.push(mesh);
    } else if (activeCourseTraceTargetKeys.has(k)) {
      for (let p = mesh; p; p = p.parent) p.visible = true;
    } else if (hasLightGhostShell) {
      mesh.visible = false;
    } else if (!hiddenKeys.has(k)) {
      for (let p = mesh; p; p = p.parent) p.visible = true;
      ghostedCount++;
    }
  });
  if (ghostGroup && hasLightGhostShell) {
    for (let p = ghostGroup; p; p = p.parent) p.visible = true;
  }

  refreshExploreHighlights();
  // Explicitly lock ALL matched course meshes to vibrant opaque / depthWrite: true / DoubleSide / unclipped
  matchedMeshes.forEach((m) => {
    if (!m?.material) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((mat) => {
      if (!mat) return;
      const hadClips = Array.isArray(mat.clippingPlanes) && mat.clippingPlanes.length > 0;
      const shaderChanged = mat.transparent !== false || mat.depthWrite !== true || mat.side !== THREE.DoubleSide || hadClips;
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.depthWrite = true;
      mat.side = THREE.DoubleSide;
      if (hadClips) mat.clippingPlanes = [];
      if (shaderChanged) mat.needsUpdate = true;
    });
  });

  buildCourseTraceOverlayItems(key, matchedMeshes, isNerveTrace, vesselKind);
  const _ctEl = getCourseOverlayEl();
  if (_ctEl) {
    _ctEl._lastLayoutSig = '';
    _ctEl.style.opacity = '1';
    _ctEl._lastOp = '1';
  }
  syncCourseTraceOverlay();
  renderCourseTraceFlowPanel();
  if (typeof rebuildPinsForSelectedBone === 'function') rebuildPinsForSelectedBone();
  if (typeof updatePinCalloutLayout === 'function') updatePinCalloutLayout();
  // Frame camera strictly on the traced nerve/vessel chain itself so large target muscles
  // (e.g., sternocleidomastoid / trapezius) never hijack the zoom framing
  if (activeCourseTraceKeys.size > 0 && typeof focusCameraOnKeys === 'function') {
    focusCameraOnKeys(activeCourseTraceKeys);
  }
  updateFloatingShowAllPill();
  renderExploreCard(key);
}

function toggleCourseTrace(key) {
  traceFullCourse(key);
}

function showRegionInfoInSheet(title, sections) {
  if (!exploreCard || !exploreEmpty) return;
  exploreEmpty.classList.add('hidden');
  exploreCard.classList.remove('hidden');
  exploreCard.dataset.currentKey = '__surgical_region__';
  exploreCard.innerHTML = '';
  const header = document.createElement('div');
  header.className = 'explore-card-header';
  const titleEl = document.createElement('div');
  titleEl.className = 'explore-en';
  titleEl.textContent = title;
  header.appendChild(titleEl);
  exploreCard.appendChild(header);

  // View controls for active surgical regions: Isolate (+ Nerves/Vessels checkboxes) & Fade Others
  if (activeSurgicalRegionId) {
    const ctrlRow = document.createElement('div');
    ctrlRow.className = 'region-view-controls';
    const isolateLabel = uiLang === 'ru' ? 'Изолировать' : uiLang === 'ar' ? 'عزل' : 'Isolate';
    const fadeLabel = uiLang === 'ru' ? 'Затемнить' : uiLang === 'ar' ? 'تبهيت الباقي' : 'Fade Others';
    const nervesLabel = uiLang === 'ru' ? 'Нервы' : uiLang === 'ar' ? 'الأعصاب' : 'Nerves';
    const vesselsLabel = uiLang === 'ru' ? 'Сосуды' : uiLang === 'ar' ? 'الأوعية' : 'Vessels';

    const isoBtn = document.createElement('button');
    isoBtn.type = 'button';
    isoBtn.className = `region-ctrl-pill${surgicalViewMode === 'isolate' ? ' active' : ''}`;
    isoBtn.textContent = isolateLabel;

    const fadeBtn = document.createElement('button');
    fadeBtn.type = 'button';
    fadeBtn.className = `region-ctrl-pill${surgicalViewMode === 'fade' ? ' active' : ''}`;
    fadeBtn.textContent = fadeLabel;

    const syncCtrlState = () => {
      isoBtn.classList.toggle('active', surgicalViewMode === 'isolate');
      fadeBtn.classList.toggle('active', surgicalViewMode === 'fade');
    };

    isoBtn.addEventListener('click', () => {
      try {
        surgicalViewMode = surgicalViewMode === 'isolate' ? 'normal' : 'isolate';
        syncCtrlState();
        refreshExploreHighlights();
        needsRender = true;
        if (typeof requestRender === 'function') requestRender();
      } catch (err) { console.warn('Isolate region toggle failed:', err); }
    });

    fadeBtn.addEventListener('click', () => {
      try {
        surgicalViewMode = surgicalViewMode === 'fade' ? 'normal' : 'fade';
        syncCtrlState();
        refreshExploreHighlights();
        needsRender = true;
        if (typeof requestRender === 'function') requestRender();
      } catch (err) { console.warn('Fade others toggle failed:', err); }
    });

    const checksWrap = document.createElement('div');
    checksWrap.className = 'region-ctrl-checks';

    const makeChk = (lblText, initial, onToggle) => {
      const lbl = document.createElement('label');
      lbl.className = 'region-ctrl-check';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = Boolean(initial);
      chk.addEventListener('change', () => {
        try {
          onToggle(chk.checked);
          refreshExploreHighlights();
          needsRender = true;
          if (typeof requestRender === 'function') requestRender();
        } catch (err) { console.warn('Region layer toggle failed:', err); }
      });
      lbl.appendChild(chk);
      lbl.appendChild(document.createTextNode(lblText));
      return lbl;
    };

    checksWrap.appendChild(makeChk(nervesLabel, surgicalIsolateNerves, (v) => { surgicalIsolateNerves = v; }));
    checksWrap.appendChild(makeChk(vesselsLabel, surgicalIsolateVessels, (v) => { surgicalIsolateVessels = v; }));

    ctrlRow.appendChild(isoBtn);
    ctrlRow.appendChild(checksWrap);
    ctrlRow.appendChild(fadeBtn);
    if (activeSurgicalRegionHasSides) {
      ctrlRow.appendChild(createSurgicalSideToggleEl('region-sheet-side-toggle'));
    }
    exploreCard.appendChild(ctrlRow);
  }

  sections.forEach(({ label, text }) => {
    const sec = document.createElement('div');
    sec.className = 'region-info-section';
    const lbl = document.createElement('span');
    lbl.className = 'region-info-label';
    lbl.textContent = label;
    sec.appendChild(lbl);

    const raw = String(text || '').trim();
    const labelLower = String(label || '').toLowerCase();
    let items = [];
    if (raw.includes(' · ')) {
      items = raw.split(/\s*·\s*/);
    } else if (/spread|phlegmon|infection|распростр|انتشار/.test(labelLower) && raw.includes(';')) {
      items = raw.split(/\s*;\s*/);
    } else if (raw.includes(';')) {
      items = raw.split(/\s*;\s*/);
    } else if (/content|organ|содерж|محتو|أعضاء/.test(labelLower) && raw.includes(',')) {
      items = raw.split(/\s*,\s*/);
    }
    items = items.map((s) => s.trim()).filter(Boolean);

    if (items.length >= 2) {
      const ul = document.createElement('ul');
      ul.className = 'region-info-list';
      items.forEach((itemText) => {
        const li = document.createElement('li');
        // Bold directional/short prefix before colon (e.g. "Sup: zygomatic arch")
        const colonMatch = itemText.match(/^([A-Za-zА-Яа-яЁё\u0600-\u06FF\s/.-]{1,22}:)\s*(.+)$/);
        if (colonMatch) {
          const strong = document.createElement('strong');
          strong.textContent = colonMatch[1] + ' ';
          li.appendChild(strong);
          li.appendChild(document.createTextNode(colonMatch[2]));
        } else {
          li.textContent = itemText;
        }
        ul.appendChild(li);
      });
      sec.appendChild(ul);
    } else {
      const p = document.createElement('p');
      p.style.margin = '0';
      p.textContent = raw;
      sec.appendChild(p);
    }
    exploreCard.appendChild(sec);
  });
  if (typeof showFloatingInfoSheet === 'function') {
    showFloatingInfoSheet({ resetExpanded: true });
  }
}

function clearActiveSurgicalRegion({ skipRefresh = false } = {}) {
  try {
    activeSurgicalRegionId = null;
    activeSurgicalRegionKeys.clear();
    activeSurgicalRegionBoneKeys.clear();
    activeSurgicalNerveKeys.clear();
    activeSurgicalVesselKeys.clear();
    surgicalViewMode = 'fade';
    surgicalIsolateNerves = true;
    surgicalIsolateVessels = true;
    activeSurgicalRegionHasSides = false;
    clearSurgicalRegionOutline();
    clearSurgicalClipPlanes();
    activeSurgicalClipBox = null;
    surgicalClipPlanes = [];
    surgicalRegionSide = 'both';
    surgicalRegionSideUserSet = false;
    if (!activeCourseTraceKey && typeof clearTempGhostBody === 'function') {
      clearTempGhostBody();
    }
    abdomenGridActive = false;
    activeAbdomenCellId = null;
    activeAbdomenOrganKeys.clear();
    activeAbdomenWallKeys.clear();
    abdomenGridBounds = null;
    abdomenSliceRange = null;
    clearAbdomenClippingPlanes();
    if (abdomenGridOverlayEl) abdomenGridOverlayEl.classList.add('hidden');
    if (surgicalRegionsPillsEl) {
      surgicalRegionsPillsEl.querySelectorAll('.surgical-region-pill').forEach((b) => b.classList.remove('active'));
    }
    if (!skipRefresh) {
      refreshExploreHighlights();
      if (typeof rebuildPinsForSelectedBone === 'function') rebuildPinsForSelectedBone();
      updateFloatingShowAllPill();
    }
    syncSurgicalRegionsBar();
  } finally {
    if (typeof controls !== 'undefined' && controls) controls.enabled = true;
    needsRender = true;
    if (typeof requestRender === 'function') requestRender();
  }
}

function activateSurgicalRegion(regionObj) {
  if (!regionObj) return;
  clearSurgicalClipPlanes();
  abdomenGridActive = false;
  activeAbdomenCellId = null;
  clearAbdomenClippingPlanes();
  if (abdomenGridOverlayEl) abdomenGridOverlayEl.classList.add('hidden');
  activeSurgicalRegionId = regionObj.id;
  if (!surgicalRegionSideUserSet) {
    surgicalRegionSide = regionObj.defaultSide || 'both';
  }
  isolatedKey = null;
  fadeOthersKey = null;
  isolatedKeys.clear();
  if (typeof ensureTempGhostBody === 'function') {
    ensureTempGhostBody().then((gg) => {
      if (gg && activeSurgicalRegionId === regionObj.id) {
        refreshExploreHighlights();
      }
    }).catch(() => {});
  }
  if (regionObj.id === 'pleural') {
    // Ensure respiratory layer (lungs, pleura, bronchi, trachea) is visible when active
    if (typeof layerVisibility !== 'undefined' && typeof systemGroups !== 'undefined') {
      if (!layerVisibility.respiratory && typeof setLayerVisibility === 'function') {
        setLayerVisibility('respiratory', true);
      }
      if (systemGroups.respiratory) {
        layerVisibility.respiratory = true;
        systemGroups.respiratory.visible = true;
      }
    }
  }
  if (regionObj.id === 'mediastinal') {
    // Ensure heart/great vessels (cardiovascular/vessel) and trachea (respiratory) layers are visible
    if (typeof layerVisibility !== 'undefined' && typeof systemGroups !== 'undefined') {
      if (!layerVisibility.vessel && typeof setLayerVisibility === 'function') {
        setLayerVisibility('vessel', true);
      }
      if (systemGroups.cardiovascular) {
        layerVisibility.cardiovascular = true;
        systemGroups.cardiovascular.visible = true;
      }
      if (!layerVisibility.respiratory && typeof setLayerVisibility === 'function') {
        setLayerVisibility('respiratory', true);
      }
    }
  }
  try {
    rebuildActiveSurgicalRegionSets(regionObj);
    buildSurgicalRegionOutline(regionObj, surgicalRegionSide);
    if (typeof hideSliceOverlay === 'function') hideSliceOverlay();
    refreshExploreHighlights();
    if (activeSurgicalRegionKeys.size > 0) focusCameraOnKeys(activeSurgicalRegionKeys);
    showRegionInfoInSheet(regionObj.name[uiLang] || regionObj.name.en, [
      { label: tUI('boundariesLabel'), text: regionObj.boundaries[uiLang] || regionObj.boundaries.en },
      { label: tUI('contentsLabel'), text: regionObj.contents[uiLang] || regionObj.contents.en },
      { label: tUI('spreadLabel'), text: regionObj.spread[uiLang] || regionObj.spread.en }
    ]);
    syncSurgicalRegionsBar();
    updateFloatingShowAllPill();
  } catch (err) {
    console.warn('activateSurgicalRegion error:', err);
  } finally {
    if (typeof controls !== 'undefined' && controls) controls.enabled = true;
    needsRender = true;
    if (typeof requestRender === 'function') requestRender();
  }
}

function computeAbdomenGridBounds() {
  const rectusBox = new THREE.Box3();
  const wallBox = new THREE.Box3();
  const tmpBox = new THREE.Box3();
  meshMap.forEach((mesh, key) => {
    const en0 = (partsData[key]?.answers?.en?.[0] || key).toLowerCase();
    if (/rectus abdominis|xiphoid process/.test(en0)) {
      tmpBox.setFromObject(mesh);
      if (!tmpBox.isEmpty()) rectusBox.union(tmpBox);
    }
    if (ABDOMEN_WALL_REGEX.test(en0)) {
      tmpBox.setFromObject(mesh);
      if (!tmpBox.isEmpty()) wallBox.union(tmpBox);
    }
  });
  const baseBox = !rectusBox.isEmpty() ? rectusBox : wallBox;
  if (baseBox.isEmpty()) return null;
  const fullBox = !wallBox.isEmpty() ? wallBox : baseBox;
  const cx = (fullBox.min.x + fullBox.max.x) * 0.5;
  const halfW = Math.max((fullBox.max.x - fullBox.min.x) * 0.36, (baseBox.max.x - baseBox.min.x) * 0.62);
  return {
    minX: cx - halfW,
    maxX: cx + halfW,
    minY: baseBox.min.y,
    maxY: baseBox.max.y,
    frontZ: Math.max(baseBox.max.z, fullBox.max.z)
  };
}

function updateAbdomenGridProjection() {
  if (!abdomenGridActive || !abdomenGridOverlayEl) return;
  if (!abdomenGridBounds) abdomenGridBounds = computeAbdomenGridBounds();
  if (!abdomenGridBounds) return;
  const { minX, maxX, minY, maxY, frontZ } = abdomenGridBounds;
  _abdCenterVec.set((minX + maxX) * 0.5, (minY + maxY) * 0.5, frontZ);
  _abdCamDirVec.subVectors(camera.position, _abdCenterVec).normalize();
  const facing = _abdCamDirVec.z; // +Z is anterior
  if (facing <= 0.12) {
    abdomenGridOverlayEl.style.opacity = '0';
    abdomenGridOverlayEl.style.pointerEvents = 'none';
    return;
  }
  const w = Math.max(1, (typeof viewport !== 'undefined' && viewport && viewport.clientWidth) || _cachedVpW || window.innerWidth);
  const h = Math.max(1, (typeof viewport !== 'undefined' && viewport && viewport.clientHeight) || _cachedVpH || window.innerHeight);
  if (w < 10 || h < 10) return;
  const aspect = w / h;
  if (Math.abs(camera.aspect - aspect) > 0.01) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }

  let sMinX = Infinity;
  let sMaxX = -Infinity;
  let sMinY = Infinity;
  let sMaxY = -Infinity;
  for (let i = 0; i < 4; i++) {
    _abdCornerVec.set((i & 1) ? maxX : minX, (i & 2) ? minY : maxY, frontZ).project(camera);
    const sx = (_abdCornerVec.x * 0.5 + 0.5) * w;
    const sy = (-_abdCornerVec.y * 0.5 + 0.5) * h;
    if (sx < sMinX) sMinX = sx;
    if (sx > sMaxX) sMaxX = sx;
    if (sy < sMinY) sMinY = sy;
    if (sy > sMaxY) sMaxY = sy;
  }
  const boxW = Math.max(96, sMaxX - sMinX);
  const boxH = Math.max(88, sMaxY - sMinY);
  const cx = (sMinX + sMaxX) * 0.5;
  const cy = (sMinY + sMaxY) * 0.5;
  const fade = facing >= 0.35 ? 1 : (facing - 0.12) / 0.23;
  const nextKey = `${(cx - boxW * 0.5).toFixed(1)},${(cy - boxH * 0.5).toFixed(1)},${boxW.toFixed(1)},${boxH.toFixed(1)},${fade.toFixed(2)}`;
  if (abdomenGridOverlayEl._lastProjKey !== nextKey) {
    abdomenGridOverlayEl._lastProjKey = nextKey;
    abdomenGridOverlayEl.style.left = `${(cx - boxW * 0.5).toFixed(1)}px`;
    abdomenGridOverlayEl.style.top = `${(cy - boxH * 0.5).toFixed(1)}px`;
    abdomenGridOverlayEl.style.width = `${boxW.toFixed(1)}px`;
    abdomenGridOverlayEl.style.height = `${boxH.toFixed(1)}px`;
    abdomenGridOverlayEl.style.opacity = fade.toFixed(2);
    abdomenGridOverlayEl.style.pointerEvents = fade > 0.25 ? 'auto' : 'none';
  }
}

function activateAbdomenRegion(cell) {
  if (!cell) return;
  activeAbdomenCellId = cell.id;
  activeAbdomenOrganKeys.clear();
  activeAbdomenWallKeys.clear();
  isolatedKey = null;
  fadeOthersKey = null;
  isolatedKeys.clear();
  if (typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup) {
    tempGhostBodyGroup.traverse((c) => {
      if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = false;
    });
  }
  activeSurgicalRegionId = null;
  activeSurgicalRegionKeys.clear();
  activeSurgicalRegionBoneKeys.clear();
  meshMap.forEach((mesh, key) => {
    const en0 = partsData[key]?.answers?.en?.[0] || key;
    if (cell.match && (cell.match.test(key) || cell.match.test(en0))) {
      activeAbdomenOrganKeys.add(key);
    } else if (ABDOMEN_WALL_REGEX.test(key) || ABDOMEN_WALL_REGEX.test(en0)) {
      activeAbdomenWallKeys.add(key);
    }
  });
  refreshExploreHighlights();
  if (abdomenSlicePct < 10) abdomenSlicePct = 42;
  applyAbdomenSlicePct(abdomenSlicePct);
  syncSurgicalRegionsBar();
  const planesLabel = uiLang === 'ru' ? 'Плоскости и границы' : uiLang === 'ar' ? 'المستويات والحدود' : 'Anatomical Planes';
  const clinicalLabel = uiLang === 'ru' ? 'Клиническое значение' : uiLang === 'ar' ? 'الأهمية السريرية' : 'Clinical Relevance';
  showRegionInfoInSheet(cell.name[uiLang] || cell.name.en, [
    { label: planesLabel, text: cell.planes[uiLang] || cell.planes.en },
    { label: tUI('keyOrgansLabel'), text: cell.organs[uiLang] || cell.organs.en },
    { label: clinicalLabel, text: cell.clinical[uiLang] || cell.clinical.en }
  ]);
}

function renderAbdomenGridOverlay() {
  if (!abdomenGridOverlayEl) return;
  abdomenGridOverlayEl.innerHTML = '';
  ABDOMINAL_9_REGIONS.forEach((cell) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `abdomen-cell${activeAbdomenCellId === cell.id ? ' active' : ''}`;
    btn.textContent = cell.name[uiLang] || cell.name.en;
    btn.addEventListener('click', () => {
      abdomenGridOverlayEl.querySelectorAll('.abdomen-cell').forEach((c) => c.classList.remove('active'));
      btn.classList.add('active');
      activateAbdomenRegion(cell);
    });
    abdomenGridOverlayEl.appendChild(btn);
  });
  updateAbdomenGridProjection();
}

function toggleAbdomenGrid() {
  activeSurgicalRegionId = null;
  activeSurgicalRegionKeys.clear();
  activeSurgicalRegionBoneKeys.clear();
  clearSurgicalRegionOutline();
  activeAbdomenOrganKeys.clear();
  activeAbdomenWallKeys.clear();
  abdomenGridBounds = null;
  abdomenSliceRange = null;
  clearAbdomenClippingPlanes();
  abdomenGridActive = !abdomenGridActive;
  if (abdomenGridActive) {
    if (!activeCourseTraceKey && typeof clearTempGhostBody === 'function') {
      clearTempGhostBody();
    } else if (typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup) {
      tempGhostBodyGroup.traverse((c) => {
        if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = false;
      });
    }
    if (abdomenGridOverlayEl) abdomenGridOverlayEl._lastProjKey = null;
    renderAbdomenGridOverlay();
    if (abdomenGridOverlayEl) abdomenGridOverlayEl.classList.remove('hidden');
    if (typeof applyCameraPreset === 'function') applyCameraPreset('anterior');
    updateAbdomenGridProjection();
  } else {
    activeAbdomenCellId = null;
    if (abdomenGridOverlayEl) abdomenGridOverlayEl.classList.add('hidden');
    refreshExploreHighlights();
  }
  syncSurgicalRegionsBar();
  updateFloatingShowAllPill();
}

function syncSurgicalRegionsBar() {
  if (!surgicalRegionsBarEl || !surgicalRegionsToggleBtn || !surgicalRegionsPillsEl) return;
  const grp = getActiveSurgicalRegionGroup();
  if (!grp) {
    if (activeSurgicalRegionId || abdomenGridActive || (surgicalRegionOutlineGroup && surgicalRegionOutlineGroup.children.length > 0)) {
      activeSurgicalRegionId = null;
      activeSurgicalRegionKeys.clear();
      activeSurgicalRegionBoneKeys.clear();
      activeSurgicalRegionHasSides = false;
      abdomenGridActive = false;
      activeAbdomenCellId = null;
      activeAbdomenOrganKeys.clear();
      activeAbdomenWallKeys.clear();
      abdomenGridBounds = null;
      abdomenSliceRange = null;
      clearSurgicalRegionOutline();
      clearAbdomenClippingPlanes();
      if (typeof hideFloatingInfoSheet === 'function') hideFloatingInfoSheet();
      if (typeof updateFloatingShowAllPill === 'function') updateFloatingShowAllPill();
    }
    surgicalRegionsBarEl.classList.add('hidden');
    surgicalRegionsExpanded = false;
    surgicalRegionsPillsEl.classList.add('hidden');
    if (abdomenGridOverlayEl) abdomenGridOverlayEl.classList.add('hidden');
    return;
  }
  surgicalRegionsBarEl.classList.remove('hidden');
  surgicalRegionsToggleBtn.textContent = tUI('surgicalRegionsBtn');
  surgicalRegionsToggleBtn.classList.toggle('active', surgicalRegionsExpanded);
  surgicalRegionsToggleBtn.setAttribute('aria-expanded', String(surgicalRegionsExpanded));
  if (surgicalRegionsHeaderRowEl) {
    const existingSide = surgicalRegionsHeaderRowEl.querySelector('.surgical-side-toggle');
    if (existingSide) existingSide.remove();
    if (activeSurgicalRegionId && activeSurgicalRegionHasSides) {
      surgicalRegionsHeaderRowEl.appendChild(createSurgicalSideToggleEl());
    }
  }
  surgicalRegionsPillsEl.classList.toggle('hidden', !surgicalRegionsExpanded);
  surgicalRegionsPillsEl.innerHTML = '';
  const addRegionPills = (groupKey) => {
    (SURGICAL_REGIONS[groupKey] || []).forEach((r) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `surgical-region-pill${activeSurgicalRegionId === r.id ? ' active' : ''}`;
      pill.textContent = r.name[uiLang] || r.name.en;
      pill.addEventListener('click', () => {
        if (activeSurgicalRegionId === r.id) clearActiveSurgicalRegion();
        else activateSurgicalRegion(r);
      });
      surgicalRegionsPillsEl.appendChild(pill);
    });
  };
  if (grp === 'full_body') {
    const groupOrder = [
      ['head_neck', { en: 'Head & Neck', ru: 'Голова и шея', ar: 'الرأس والعنق' }],
      ['torso', { en: 'Torso', ru: 'Туловище', ar: 'الجذع' }],
      ['upper_limb', { en: 'Upper Limb', ru: 'Верхн. конеч.', ar: 'الطرف العلوي' }],
      ['lower_limb', { en: 'Lower Limb', ru: 'Нижн. конеч.', ar: 'الطرف السفلي' }]
    ];
    groupOrder.forEach(([gk, labels]) => {
      const gl = document.createElement('span');
      gl.className = 'surgical-group-label';
      gl.textContent = labels[uiLang] || labels.en;
      surgicalRegionsPillsEl.appendChild(gl);
      addRegionPills(gk);
      if (gk === 'torso') {
        const abdBtn = document.createElement('button');
        abdBtn.type = 'button';
        abdBtn.className = `surgical-region-pill${abdomenGridActive ? ' active' : ''}`;
        abdBtn.textContent = tUI('abdomenGridBtn');
        abdBtn.addEventListener('click', toggleAbdomenGrid);
        surgicalRegionsPillsEl.appendChild(abdBtn);
      }
    });
  } else {
    addRegionPills(grp);
    if (grp === 'torso') {
      const abdBtn = document.createElement('button');
      abdBtn.type = 'button';
      abdBtn.className = `surgical-region-pill${abdomenGridActive ? ' active' : ''}`;
      abdBtn.textContent = tUI('abdomenGridBtn');
      abdBtn.addEventListener('click', toggleAbdomenGrid);
      surgicalRegionsPillsEl.appendChild(abdBtn);
    }
  }
  const existingSlice = surgicalRegionsBarEl.querySelector('.abdomen-slice-row');
  if (existingSlice) existingSlice.remove();
  if ((grp === 'torso' || grp === 'full_body') && abdomenGridActive) {
    const sliceRow = document.createElement('div');
    sliceRow.className = 'abdomen-slice-row';
    const lbl = document.createElement('label');
    lbl.textContent = uiLang === 'ru' ? 'Срез' : uiLang === 'ar' ? 'مقطع' : 'Slice';
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.step = '1';
    slider.value = String(abdomenSlicePct);
    const presets = uiLang === 'ru'
      ? [[0, 'Стенка'], [42, 'Срез'], [85, 'Глубоко']]
      : uiLang === 'ar'
        ? [[0, 'الجدار'], [42, 'كشف'], [85, 'عميق']]
        : [[0, 'Wall'], [42, 'Peel'], [85, 'Deep']];
    const presetBtns = [];
    const syncPresetActive = (val) => {
      presetBtns.forEach(([pv, pb]) => {
        pb.classList.toggle('active', Math.abs(val - pv) <= 12);
      });
    };
    slider.addEventListener('input', () => {
      const v = Number(slider.value);
      applyAbdomenSlicePct(v);
      syncPresetActive(v);
    });
    sliceRow.appendChild(lbl);
    sliceRow.appendChild(slider);
    presets.forEach(([pv, plbl]) => {
      const pb = document.createElement('button');
      pb.type = 'button';
      pb.className = 'abdomen-slice-preset';
      pb.textContent = plbl;
      pb.addEventListener('click', () => {
        slider.value = String(pv);
        applyAbdomenSlicePct(pv);
        syncPresetActive(pv);
      });
      presetBtns.push([pv, pb]);
      sliceRow.appendChild(pb);
    });
    syncPresetActive(abdomenSlicePct);
    surgicalRegionsBarEl.appendChild(sliceRow);
  }
  if (abdomenGridActive) renderAbdomenGridOverlay();
}

if (surgicalRegionsToggleBtn) {
  surgicalRegionsToggleBtn.addEventListener('click', () => {
    surgicalRegionsExpanded = !surgicalRegionsExpanded;
    syncSurgicalRegionsBar();
  });
}
runStartupInit();


// ---------------------------------------------------------------------------
// Extended Quiz Modes: Language Bridge, Course Hierarchy, Muscle & Clinical,
// and Weak Spots (Spaced-Repetition Review backed by localStorage)
// ---------------------------------------------------------------------------
let canonicalTaRawIndex = null;
let weakSpotsMap = loadWeakSpotsMap();
let currentExtraQuestion = null;

function saveWeakSpots() {
  saveWeakSpotsMap(weakSpotsMap);
}

function getWeakSpotCount() {
  return Object.keys(weakSpotsMap || {}).length;
}

function updateWeakSpotsBadge() {
  const badge = document.getElementById('weak-spots-count-badge');
  if (badge) badge.textContent = String(getWeakSpotCount());
}

function recordWeakSpotResult(key, isCorrect) {
  if (!key) return;
  if (!weakSpotsMap || typeof weakSpotsMap !== 'object') weakSpotsMap = {};
  const { cleared } = applyWeakSpotOutcome(weakSpotsMap, key, isCorrect);
  if (cleared) showToast(tUI('weakSpotsClearedToast'));
  saveWeakSpots();
  // Wire floating quiz restore tab so clicking it brings back the exact active question
  const quizRestoreTab = document.getElementById('quiz-floating-restore-tab');
  if (quizRestoreTab) {
    quizRestoreTab.addEventListener('click', (e) => {
      e.stopPropagation();
      restoreQuizPanel();
    });
  }

  updateWeakSpotsBadge();
}

function getLocalizedLabelForExtra(key, lang) {
  const entry = partsData[key];
  if (lang === 'en') return entry?.answers?.en?.[0] || key;
  if (lang === 'la') return entry?.answers?.la?.[0] || key;
  return resolveLocalizedPartName(key, entry, lang) || entry?.answers?.en?.[0] || key;
}

function findInnervatingNerveKeys(innervText, targetKey) {
  if (!innervText) return [];
  // Strip parenthetical spinal-level / CN tags such as (C1–C3), (CN VII), (CN V3)
  const txt = String(innervText)
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b(branch|branches|division|divisions|root|roots|of|the|and)\b/g, ' ')
    .replace(/[&/.,;:+\-–—]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!txt) return [];

  const targetSide = typeof getCourseKeySide === 'function' ? getCourseKeySide(targetKey) : 'both';
  const matches = [];

  meshMap.forEach((_, k) => {
    const entry = partsData[k];
    if (!entry || entry.system !== 'nerve') return;
    const rawKeyClean = String(k).replace(/\.(l|r|g)$/i, '').replace(/\([^)]*\)/g, ' ').toLowerCase().replace(/\s+/g, ' ').trim();
    const en0 = String(entry.answers?.en?.[0] || k).toLowerCase().replace(/^(left|right)\s+/i, '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    const la0 = String(entry.answers?.la?.[0] || '').toLowerCase().replace(/\b(sinister|sinistra|sinistrum|dexter|dextra|dextrum)\b/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    const aliases = [rawKeyClean, en0, la0, ...(entry.answers?.en || []).map((a) => String(a || '').toLowerCase().replace(/^(left|right)\s+/i, '').replace(/\([^)]*\)/g, ' ').trim())].filter((a) => a && a.length >= 4);

    let sc = 0;
    for (const al of aliases) {
      if (txt.includes(al)) {
        sc = Math.max(sc, al.length + 12);
      } else if (al.includes(txt) && txt.length >= 6) {
        sc = Math.max(sc, txt.length + 6);
      }
    }
    // Special alias boost for ansa cervicalis roots (e.g., "Ansa cervicalis (C1–C3)")
    if (sc === 0 && /ansa\s+cervicalis/.test(txt) && /ansa\s+cervicalis/.test(rawKeyClean)) {
      sc = 22;
    }
    if (sc === 0) return;

    const nSide = typeof getCourseKeySide === 'function' ? getCourseKeySide(k) : 'both';
    if (targetSide === 'left' && nSide === 'left') sc += 30;
    else if (targetSide === 'right' && nSide === 'right') sc += 30;
    else if ((targetSide === 'left' && nSide === 'right') || (targetSide === 'right' && nSide === 'left')) return;

    matches.push({ key: k, score: sc });
  });

  matches.sort((a, b) => b.score - a.score);
  return Array.from(new Set(matches.map((m) => m.key))).slice(0, 4);
}

function findInnervatingNerveKey(innervText, targetKey) {
  const keys = findInnervatingNerveKeys(innervText, targetKey);
  return keys.length ? keys[0] : null;
}

const extraLineageRevealKeys = new Set();
let extraQuizInnervationRevealActive = false;
let _innRevealOverlayEl = null;
let _innRevealEntries = [];
let _innRevealRaf = 0;

function clearInnervationRevealLabels() {
  if (_innRevealRaf) {
    cancelAnimationFrame(_innRevealRaf);
    _innRevealRaf = 0;
  }
  _innRevealEntries = [];
  if (_innRevealOverlayEl) {
    _innRevealOverlayEl.remove();
    _innRevealOverlayEl = null;
  }
}

function showInnervationRevealLabels(keySpecs) {
  clearInnervationRevealLabels();
  const valid = (keySpecs || []).filter((s) => s && s.key && meshMap && meshMap.has(s.key));
  if (!valid.length || typeof viewport === 'undefined' || !viewport) return;

  const wrap = document.createElement('div');
  wrap.id = 'inn-reveal-label-layer';
  wrap.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:26;overflow:hidden;';
  viewport.appendChild(wrap);
  _innRevealOverlayEl = wrap;

  const vTmp = new THREE.Vector3();
  const box = new THREE.Box3();
  _innRevealEntries = valid.map((spec) => {
    const mesh = meshMap.get(spec.key);
    box.setFromObject(mesh);
    const boxCenter = box.getCenter(new THREE.Vector3());
    // Always snap onto a real surface vertex on the mesh (never hollow interior / bounding-box center)
    const anchor = getClosestMeshSurfacePoint(mesh, boxCenter);

    const dot = document.createElement('span');
    dot.className = 'course-trace-dot';
    dot.style.cssText = `position:absolute;width:9px;height:9px;border-radius:999px;background:${spec.color};border:1.5px solid #0f172a;transform:translate(-50%,-50%);box-shadow:0 0 8px rgba(0,0,0,0.7);`;
    wrap.appendChild(dot);

    const pill = document.createElement('div');
    pill.style.cssText = `position:absolute;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap;color:#f8fafc;background:rgba(15,23,42,0.88);border:1px solid ${spec.color};box-shadow:0 2px 8px rgba(0,0,0,0.45);transform:translate(-50%,-135%);`;
    pill.setAttribute('dir', 'auto');
    pill.textContent = spec.label || getLocalizedLabelForExtra(spec.key, uiLang);
    wrap.appendChild(pill);

    return { key: spec.key, anchor, dot, pill };
  });

  let lastCamSig = '';
  let lastSizeSig = '';
  const tick = () => {
    if (!_innRevealOverlayEl) return;
    const rect = viewport.getBoundingClientRect();
    const w = rect.width || window.innerWidth;
    const h = rect.height || window.innerHeight;
    const camSig = typeof getCameraMatrixSignature === 'function' ? getCameraMatrixSignature(camera) : '';
    const sizeSig = `${w.toFixed(0)}x${h.toFixed(0)}`;
    if (camSig !== lastCamSig || sizeSig !== lastSizeSig) {
      lastCamSig = camSig;
      lastSizeSig = sizeSig;
      for (const item of _innRevealEntries) {
        const liveMesh = meshMap.get(item.key);
        if (!liveMesh || !liveMesh.visible) {
          item.dot.style.display = 'none';
          item.pill.style.display = 'none';
          continue;
        }
        vTmp.copy(item.anchor).project(camera);
        const inFront = vTmp.z >= -1 && vTmp.z <= 1;
        const sx = (vTmp.x * 0.5 + 0.5) * w;
        const sy = (-vTmp.y * 0.5 + 0.5) * h;
        const disp = inFront && sx >= 0 && sx <= w && sy >= 0 && sy <= h ? '' : 'none';
        item.dot.style.display = disp;
        item.pill.style.display = disp;
        if (!disp) {
          item.dot.style.left = `${sx.toFixed(1)}px`;
          item.dot.style.top = `${sy.toFixed(1)}px`;
          item.pill.style.left = `${Math.max(70, Math.min(w - 70, sx)).toFixed(1)}px`;
          item.pill.style.top = `${Math.max(36, Math.min(h - 24, sy)).toFixed(1)}px`;
        }
      }
    }
    _innRevealRaf = requestAnimationFrame(tick);
  };
  _innRevealRaf = requestAnimationFrame(tick);
}

// canonicalizeInnervationTokens & innervationJaccard imported from ./src/course_trace.js
function clearExtraQuizRevealHighlight() {
  extraQuizInnervationRevealActive = false;
  fadeOthersKey = null;
  isolatedKey = null;
  selectedExploreKeys.clear();
  extraLineageRevealKeys.clear();
  clearInnervationRevealLabels();
  if (typeof refreshExploreHighlights === 'function') refreshExploreHighlights();
}

function focusCameraOnKeysCombined(keys) {
  const validMeshes = (keys || []).map((k) => meshMap?.get(k)).filter(Boolean);
  if (!validMeshes.length) return;
  if (validMeshes.length === 1) {
    if (typeof focusCameraOnBone === 'function') focusCameraOnBone(validMeshes[0].name || keys[0]);
    return;
  }
  try {
    const box = new THREE.Box3();
    validMeshes.forEach((m) => box.expandByObject(m));
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.08);
    const fov = (camera.fov * Math.PI) / 180;
    // Generous pullback so tiny branches stay framed cleanly in the upper visible viewport (above bottom quiz sheet)
    const dist = Math.max(0.55, (maxDim / (2 * Math.tan(fov / 2))) * 2.05);
    const dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 1e-6) dir.set(0, 0.15, 1);
    dir.normalize();
    const biasedCenter = center.clone();
    biasedCenter.y -= Math.min(0.18, maxDim * 0.22 + 0.04);
    controls.target.copy(biasedCenter);
    camera.position.copy(biasedCenter).addScaledVector(dir, dist);
    controls.update();
    needsRender = true;
  } catch {
    if (typeof focusCameraOnBone === 'function') focusCameraOnBone(keys[0]);
  }
}

function highlightMeshForExtraReveal(key, extraKeys = [], useGhostIsolate = false, lineageKeys = [], showLabels = true) {
  const primaryList = Array.from(new Set([key, ...(Array.isArray(extraKeys) ? extraKeys : [])].filter((k) => k && meshMap && meshMap.has(k))));
  const validLineage = Array.from(new Set((Array.isArray(lineageKeys) ? lineageKeys : []).filter((k) => k && meshMap && meshMap.has(k) && !primaryList.includes(k))));
  if (!primaryList.length) return;
  try {
    extraLineageRevealKeys.clear();
    clearInnervationRevealLabels();
    if (useGhostIsolate) {
      extraQuizInnervationRevealActive = true;
      isolatedKey = null;
      fadeOthersKey = primaryList[0];
      selectedExploreKeys.clear();
      primaryList.forEach((k) => selectedExploreKeys.add(k));
      validLineage.forEach((k) => extraLineageRevealKeys.add(k));
      selectedExploreKey = primaryList[0];
      if (typeof applyQuizGhost === 'function') {
        applyQuizGhost([...primaryList, ...validLineage]);
      } else if (typeof requestLightGhostShell === 'function') {
        requestLightGhostShell();
      }
      if (typeof refreshExploreHighlights === 'function') refreshExploreHighlights();
      focusCameraOnKeysCombined([...primaryList, ...validLineage]);

      if (showLabels) {
        // Minimal localized pill + dot labels for supplying branch, target muscle, and parent trunk
        const specs = [];
        const nerveKeyLabel = primaryList.find((k) => partsData[k]?.system === 'nerve') || primaryList[0];
        const muscleKeyLabel = primaryList.find((k) => partsData[k]?.system === 'muscle') || (primaryList[1] !== nerveKeyLabel ? primaryList[1] : null);
        if (nerveKeyLabel) {
          specs.push({ key: nerveKeyLabel, color: '#eab308', label: getLocalizedLabelForExtra(nerveKeyLabel, uiLang) });
        }
        if (muscleKeyLabel && muscleKeyLabel !== nerveKeyLabel) {
          specs.push({ key: muscleKeyLabel, color: '#e11d48', label: getLocalizedLabelForExtra(muscleKeyLabel, uiLang) });
        }
        if (validLineage[0]) {
          specs.push({ key: validLineage[0], color: '#94a3b8', label: getLocalizedLabelForExtra(validLineage[0], uiLang) });
        }
        showInnervationRevealLabels(specs);
      }
    } else {
      extraQuizInnervationRevealActive = false;
      isolatedKey = null;
      fadeOthersKey = null;
      selectedExploreKeys.clear();
      primaryList.forEach((k) => selectedExploreKeys.add(k));
      selectedExploreKey = primaryList[0];
      if (typeof refreshExploreHighlights === 'function') refreshExploreHighlights();
      if (typeof focusCameraOnMeshes === 'function' && meshMap.has(primaryList[0])) {
        focusCameraOnMeshes([meshMap.get(primaryList[0])]);
      } else if (typeof focusCameraOnBone === 'function') {
        focusCameraOnBone(primaryList[0]);
      }
    }
  } catch {
    // ignore camera/highlight edge cases
  }
}

function buildLanguageBridgeQuestion(fromLang, toLang, restrictKeys = null) {
  const srcIndex = canonicalTaRawIndex || {};
  const fromSlot = TA_SLOT_BY_LANG[fromLang] ?? 3;
  const toSlot = TA_SLOT_BY_LANG[toLang] ?? 0;

  let candidates = [];
  if (Array.isArray(restrictKeys) && restrictKeys.length > 0) {
    candidates = restrictKeys.filter((k) => Array.isArray(srcIndex[k]) && srcIndex[k][fromSlot] && srcIndex[k][toSlot]);
  }
  if (!candidates.length) {
    const loadedKeys = Array.from(meshMap.keys()).filter((k) => {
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

  const targetKey = candidates[Math.floor(Math.random() * candidates.length)];
  const targetTup = srcIndex[targetKey];
  const promptTerm = targetTup[fromSlot];
  const correctLabel = targetTup[toSlot];

  const pool = shuffleQuizArray(candidates.filter((k) => k !== targetKey && srcIndex[k][toSlot] !== correctLabel));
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
    key: targetKey,
    prompt: `${tpl} ${promptTerm}`,
    correctLabel,
    options: shuffleQuizArray([correctLabel, ...distractors]),
    chainText: ''
  };
}

function resetQuizStageForNextQuestion({ glideAnterior = true, preserveContextWindow = false } = {}) {
  if (typeof stopHighlightPulse === 'function') stopHighlightPulse();
  if (typeof _clearAllTransientHighlights === 'function') _clearAllTransientHighlights();
  extraQuizInnervationRevealActive = false;
  extraLineageRevealKeys.clear();
  clearInnervationRevealLabels();
  fadeOthersKey = null;
  isolatedKey = null;
  selectedExploreKey = null;
  selectedExploreKeys.clear();
  if (!preserveContextWindow && typeof isWindowActive === 'function' && isWindowActive()) {
    closeContextWindow({ skipRender: true });
  }
  if (typeof refreshExploreHighlights === 'function') refreshExploreHighlights();
  if (glideAnterior && typeof glideToAnteriorRegionPreset === 'function') {
    glideToAnteriorRegionPreset();
  }
}

// Extracted to ./src/quiz.js (zero circular imports, explicit context injection)
function buildHierarchyQuestion() {
  return _buildHierarchyQuestionImpl({
    meshMap,
    partsData,
    uiLang,
    getCourseLineageSteps,
    getLocalizedLabelForExtra,
    resolveLocalizedPartName,
    tUI
  });
}

function buildMuscleClinicalQuestion() {
  return _buildMuscleClinicalQuestionImpl({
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
  });
}

function buildNeurovascularQuestion() {
  return _buildNeurovascularQuestionImpl({
    meshMap,
    partsData,
    uiLang,
    restrictKeys: (typeof _multiSelectQuizKeys !== 'undefined' && _multiSelectQuizKeys && _multiSelectQuizKeys.size > 0)
      ? _multiSelectQuizKeys
      : null,
    getCourseLineageSteps,
    getLocalizedLabelForExtra,
    resolveLocalizedPartName,
    tUI
  });
}

function buildArticulationQuestion() {
  return _buildArticulationQuestionImpl({
    meshMap,
    partsData,
    uiLang,
    restrictKeys: (typeof _multiSelectQuizKeys !== 'undefined' && _multiSelectQuizKeys && _multiSelectQuizKeys.size > 0)
      ? _multiSelectQuizKeys
      : null,
    getLocalizedLabelForExtra,
    tUI
  });
}

function renderExtraQuizQuestion() {
  if (typeof syncQuizToolButtonsUI === 'function') {
    syncQuizToolButtonsUI(getActiveQuizRules(activeExtraQuizMode ? null : targetItem));
  }
  _renderExtraQuizQuestionImpl({
    activeExtraQuizMode,
    quizInteractionMode,
    hasMeshForKey: (k) => Boolean(k && meshMap.has(k)),
    uiLang,
    weakSpotsMap,
    tUI,
    buildLanguageBridgeQuestion,
    buildHierarchyQuestion,
    buildMuscleClinicalQuestion,
    buildNeurovascularQuestion,
    buildArticulationQuestion,
    setCurrentExtraQuestion: (q) => {
      currentExtraQuestion = q;
    },
    ensureQuizWindowOpen,
    onAnswerOutcome: (q, isRight) => {
      if (isRight) {
        score++;
        streak++;
        if (streak > best) {
          best = streak;
          localStorage.setItem('skull_best_streak', String(best));
        }
      } else {
        wrongAttempts++;
        streak = 0;
      }
      if (streakEl) streakEl.textContent = String(streak);
      if (bestEl) bestEl.textContent = String(best);
      sessionLog.push({ id: q.key, name: q.correctLabel, status: isRight ? 'Correct' : 'Missed' });
      recordAttempt(q.key, isRight, q.key);
      updateScoreDisplay();
      renderStatsSummary();
    },
    highlightMeshForExtraReveal
  });
}

(function wireExtraQuizModes() {
  const modeBtns = Array.from(document.querySelectorAll('.extra-quiz-mode-btn'));
  const toSel = document.getElementById('lb-to-lang');
  const fromSel = document.getElementById('lb-from-lang');
  const nextBtn = document.getElementById('extra-quiz-next-btn');
  const exitBtn = document.getElementById('extra-quiz-exit-btn');

  if (toSel && ['en', 'es', 'ru', 'ar', 'la'].includes(uiLang)) {
    toSel.value = uiLang === 'la' ? 'en' : uiLang;
  }

  const startExtraTimer = () => {
    quizSessionActive = true;
    sessionStartMs = Date.now();
    sessionElapsedText = '00:00';
    if (quizTimerEl) quizTimerEl.textContent = '00:00';
    stopQuizTimer();
    sessionTimerId = setInterval(() => {
      updateQuizTimerDisplay();
      syncQuizFloatingSheetMeta();
    }, 1000);
    if (startQuizBtn) startQuizBtn.classList.add('hidden');
    if (endQuizBtn) endQuizBtn.classList.remove('hidden');
  };

  const stopExtraTimer = () => {
    stopQuizTimer();
    if (quizTimerEl) quizTimerEl.textContent = '00:00';
    if (startQuizBtn) startQuizBtn.classList.remove('hidden');
    if (endQuizBtn) endQuizBtn.classList.add('hidden');
  };

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.extraMode;
      if (btn.classList.contains('is-empty-pool') || btn.getAttribute('aria-disabled') === 'true') {
        const msg = tUI('modeEmptyPool') || 'No matching structures for this mode in the current selection.';
        const extraFb = document.getElementById('extra-quiz-feedback');
        if (extraFb) extraFb.textContent = msg;
        if (feedback) {
          feedback.textContent = msg;
          feedback.className = 'wrong';
        }
        return;
      }
      // Dedicated session modes (run through standard Start/Pick/End Quiz flow)
      if (m === 'bone_landmarks' || m === 'muscle_attachments') {
        activeExtraQuizMode = null;
        renderExtraQuizQuestion();
        _dedicatedSessionMode = _dedicatedSessionMode === m ? null : m;
        modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.extraMode === _dedicatedSessionMode));
        syncBoneLandmarkViewToggleUI();
        if (_dedicatedSessionMode) {
          applyQuizSubmodeUI();
          startQuizSession();
        } else {
          endQuizSession();
        }
        return;
      }
      // Dedicated extra-stage modes (mounted inside the floating quiz tab so the 3D model stays clear)
      _dedicatedSessionMode = null;
      syncBoneLandmarkViewToggleUI();
      activeExtraQuizMode = activeExtraQuizMode === m ? null : m;
      modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.extraMode === activeExtraQuizMode));
      applyQuizSubmodeUI();
      if (activeExtraQuizMode) {
        if (appMode !== 'quiz') setAppMode('quiz');
        startExtraTimer();
        mountExtraQuizIntoFloatingSheet();
        if (typeof closeDockPopover === 'function') closeDockPopover();
        renderExtraQuizQuestion();
      } else {
        resetQuizStageForNextQuestion({ glideAnterior: true });
        stopExtraTimer();
        unmountQuizFromFloatingSheet();
        renderExtraQuizQuestion();
      }
    });
  });

  fromSel?.addEventListener('change', () => {
    if (activeExtraQuizMode === 'lang_bridge') renderExtraQuizQuestion();
  });
  toSel?.addEventListener('change', () => {
    if (activeExtraQuizMode === 'lang_bridge') renderExtraQuizQuestion();
  });
  nextBtn?.addEventListener('click', () => {
    const rules = getActiveQuizRules(null);
    const keepWin = Boolean(rules.preserveWindowOnNext);
    resetQuizStageForNextQuestion({ glideAnterior: !keepWin, preserveContextWindow: keepWin });
    renderExtraQuizQuestion();
  });
  exitBtn?.addEventListener('click', () => {
    endQuizSession();
  });

  // Wire Quiz Setup Bone Landmarks View Mode toggle (Isolated / On the Body)
  document.querySelectorAll('#bone-lm-view-mode-row .bone-lm-view-btn').forEach((b) => {
    b.addEventListener('click', () => setBoneLandmarkViewMode(b.dataset.boneLmView));
  });

  // Wire floating quiz restore tab so clicking it brings back the exact active question
  const quizRestoreTab = document.getElementById('quiz-floating-restore-tab');
  if (quizRestoreTab) {
    quizRestoreTab.addEventListener('click', (e) => {
      e.stopPropagation();
      restoreQuizPanel();
    });
  }

  updateWeakSpotsBadge();
  updateDedicatedQuizModeButtonsAvailability();
  syncBoneLandmarkViewToggleUI();
})();
