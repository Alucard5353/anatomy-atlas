import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
function syncSliceLabelsCycleBtn() {
  if (!sliceLabelsCycleBtn) return;
  sliceLabelsCycleBtn.dataset.labelMode = sliceLabelsMode;
  const label = SLICE_LABEL_TEXT[sliceLabelsMode] || 'Labels: Simplified';
  const txtEl = sliceLabelsCycleBtn.querySelector('.slice-mode-txt');
  if (txtEl) txtEl.textContent = label;
  else sliceLabelsCycleBtn.textContent = label;
  sliceLabelsCycleBtn.setAttribute('aria-label', `Cross-section ${label}`);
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
    color: 0x9e2a2b,       // rich deep anatomical crimson
    roughness: 0.4,
    metalness: 0.05,
    clearcoat: 0.15,
    clearcoatRoughness: 0.35,
    sheen: 0.25,
    sheenRoughness: 0.6,
    sheenColor: 0xd96b6b,
    swatch: '#9e2a2b'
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
    bgCanvas: '#0f172a',
    bgSidebar: '#1e293b',
    textMain: '#f1f5f9',
    accent: '#0284c7',
    highlightBone: '#38bdf8'
  },
  'high-contrast': {
    bgCanvas: '#000000',
    bgSidebar: '#121212',
    textMain: '#ffffff',
    accent: '#eab308',
    highlightBone: '#facc15'
  },
  'slate': {
    bgCanvas: '#18181b',
    bgSidebar: '#27272a',
    textMain: '#f4f4f5',
    accent: '#6366f1',
    highlightBone: '#818cf8'
  },
  'light': {
    bgCanvas: '#f1f5f9',
    bgSidebar: '#ffffff',
    textMain: '#0f172a',
    accent: '#0284c7',
    highlightBone: '#0284c7'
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
scene.background = new THREE.Color(THEME_PRESETS['dark-blue'].bgCanvas);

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

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(_cachedVpW, _cachedVpH);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_TOUCH_DEVICE ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
viewport.appendChild(renderer.domElement);
window.__debugRenderInfo = () => ({
  calls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  geometries: renderer.info.memory.geometries
});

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
let needsRender = true;
function requestRender() {
  needsRender = true;
}
const _prevAnimCamPos = new THREE.Vector3();
const _prevAnimTarget = new THREE.Vector3();
let _lastPerfFrameMs = 0;
let _lastPerfLogMs = 0;
const cancelCameraLerp = () => {
  cameraLerpGoal = null;
  targetLerpGoal = null;
  needsRender = true;
};
let _isOrbiting = false;
controls.addEventListener('change', requestRender);
controls.addEventListener('start', () => {
  _isOrbiting = true;
  cancelCameraLerp();
});
controls.addEventListener('end', () => {
  _isOrbiting = false;
});
renderer.domElement.addEventListener('pointerdown', cancelCameraLerp, { passive: true });
renderer.domElement.addEventListener('wheel', cancelCameraLerp, { passive: true });
renderer.domElement.addEventListener('touchstart', cancelCameraLerp, { passive: true });

// Studio + Grazing Cranial-Fossa Lighting with Soft Self-Shadows for Sphenoid Foramina & Relief Contrast
const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x060911, 0.46);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
keyLight.position.set(4.5, 5.2, 6.2);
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

// Grazing overhead light raking obliquely across the middle cranial fossa & skull base (foramen rotundum, ovale, spinosum)
const fossaLight = new THREE.DirectionalLight(0xfffbeb, 1.22);
fossaLight.position.set(1.3, 6.2, 1.1);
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

const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.42);
fillLight.position.set(-5, -2.5, 4);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.95);
rimLight.position.set(-3.5, 3.5, -6);
scene.add(rimLight);

const backRightRim = new THREE.DirectionalLight(0x93c5fd, 0.45);
backRightRim.position.set(4, -1.5, -5.5);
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
if (!['en', 'la', 'both', 'ru', 'ar'].includes(langMode)) langMode = 'both';
let uiLang = localStorage.getItem(UI_LANG_STORAGE_KEY) || 'en';
if (!['en', 'ru', 'ar'].includes(uiLang)) uiLang = 'en';

const UI_STRINGS = {
  en: {
    themeBtn: 'Theme',
    modeQuiz: 'Quiz Mode',
    modeExplore: 'Explore Mode',
    uiLayout: 'UI Layout',
    layoutAuto: 'Auto',
    layoutPhone: 'Phone',
    layoutTablet: 'Tablet',
    layoutDesktop: 'Desktop',
    searchPlaceholder: 'Search organs or pins (e.g. ovale, masseter) [/]',
    resetView: 'Reset View',
    layers: 'Layers',
    regionHeadNeck: 'Head & Neck',
    regionTorso: 'Torso',
    regionUpperLimb: 'Upper Limb',
    regionLowerLimb: 'Lower Limb',
    regionFullBody: 'Full Body',
    bonesLabel: 'Bones',
    ghost: 'Ghost',
    hideMode: 'Hide Mode (H)',
    undo: 'Undo',
    unhideAll: 'Unhide All',
    startQuiz: 'Start Quiz',
    endQuiz: 'End Quiz',
    quizGenre: 'Quiz Genre',
    genreAll: 'All',
    genreBone: 'Bones',
    genreTeeth: 'Teeth',
    genreMuscle: 'Muscles',
    genreNerve: 'Nerves',
    genreVessel: 'Vessels',
    genreGland: 'Glands',
    genreSense: 'Sensory',
    ofRegion: 'of region:',
    includeLandmarks: 'Include Landmarks (processes, foramina, canals)',
    scoreLabel: 'Score:',
    streakLabel: 'Streak:',
    bestLabel: 'Best:',
    submodeType: 'Type Answer',
    submodeMc: 'Multiple Choice',
    submodeFind: 'Find on Model',
    identifyPrompt: 'Identify the highlighted structure. Drag to rotate, scroll to zoom.',
    checkBtn: 'Check',
    hintBtn: 'Hint',
    nextLetterBtn: 'Hint: Next Letter',
    revealBtn: 'Reveal Answer',
    skipBtn: 'Skip',
    nextQuestionBtn: 'Next Question →',
    progressLabel: 'Progress',
    resetBtn: 'Reset',
    accuracyLabel: 'Accuracy:',
    missedLabel: 'Missed:',
    multiSelect: 'Multi-Select',
    isolateSelected: 'Isolate Selected',
    clearIsolate: 'Show All / Clear Isolate',
    clearSelection: 'Clear Selection',
    exploreEmpty: 'Click any structure on the 3D model to inspect its anatomy, isolate it, or place 3D landmark pins. Drag to rotate, scroll to zoom.',
    originLabel: 'Origin',
    insertionLabel: 'Insertion',
    actionLabel: 'Action',
    innervationLabel: 'Innervation',
    summaryTitle: 'Quiz Session Summary',
    reviewedLabel: 'Reviewed',
    firstTryLabel: 'First-Try',
    mistakesLabel: 'Mistakes',
    timeLabel: 'Time',
    statusFirstTry: 'First-Try',
    statusCorrected: 'After Mistake',
    statusSkipped: 'Skipped',
    startNewQuiz: 'Start New Quiz',
    closeBtn: 'Close',
    isolateBtn: 'Isolate',
    centerBtn: 'Center',
    fadeOthersBtn: 'Fade Others',
    isolatedBtn: 'Isolated ✓',
    showAllBtn: 'Show All',
    editPinsBtn: 'Edit Pins',
    exportJsonBtn: 'Export JSON',
    cancelEditBtn: 'Cancel',
    replayTourBtn: '🧭 Replay Tour',
    reportBugBtn: 'Report a Bug',
    suggestFeatureBtn: 'Suggest a Feature',
    themeDarkLabel: 'Dark',
    themeLightLabel: 'Light',
    introThemeLabel: 'Theme & Colors',
    surgicalRegionsBtn: 'Regions',
    abdomenGridBtn: '9 Abdominal Regions',
    boundariesLabel: 'Boundaries',
    contentsLabel: 'Contents',
    spreadLabel: 'Spread of Infection / Phlegmon',
    keyOrgansLabel: 'Key Underlying Organs',
    copiedJsonToast: 'Copied JSON!',
    suggestEditBtn: 'Suggest Edit',
    editingBtn: 'Editing ✓',
    clearBtn: 'Clear',
    crossSectionViews: 'Cross-Section & Views',
    resetR: 'Reset (R)',
    axisOff: 'Off',
    axisX: 'Sagittal X',
    axisY: 'Axial Y',
    axisZ: 'Coronal Z',
    sliceLabel: 'Slice',
    flipBtn: 'Flip',
    explodeLabel: 'Explode',
    viewAnterior: 'Anterior',
    viewPosterior: 'Posterior',
    viewLateral: 'Lateral',
    viewSuperior: 'Superior',
    viewInferior: 'Inferior',
    tapToExpand: 'Tap to expand',
    tapToCollapse: 'Tap to collapse',
    landmarkPinsLabel: 'Landmark Pins',
    placedSuffix: 'placed',
    pinModeHide: 'Hide',
    pinModeDots: 'Dots Only',
    pinModeLabels: 'Dots + Names',
    pullDirection: 'Pull Direction',
    parentGroupPrefix: 'Parent group / trunk:',
    hierarchyPrefix: 'Hierarchy:',
    systemsAllRegions: 'Systems (All Regions)',
    hideModeOn: 'Hide Mode: ON',
    hiddenPrefix: 'Hidden:',
    loadedSuffix: 'loaded',
    activeSuffix: 'active',
    catProcesses: 'Processes',
    catForamina: 'Foramina & Canals',
    catOther: 'Tuberosities, Fossae & Sutures',
    placedMusclePins: 'Placed Muscle Pins',
    clinicalRelevance: 'Clinical Relevance',
    articulationsTitle: 'Articulations',
    pinBadge3d: '3D pin',
    sys_bone: 'Bones',
    sys_teeth: 'Teeth',
    sys_muscle: 'Muscles',
    sys_nerve: 'Nerves',
    sys_vessel: 'Vessels',
    sys_gland: 'Glands',
    sys_sense: 'Sensory',
    sys_digestive: 'Digestive',
    sys_respiratory: 'Respiratory',
    sys_urinary: 'Urinary',
    sys_reproductive: 'Reproductive',
    sys_endocrine: 'Endocrine',
    sys_lymphatic: 'Lymphatic',
    sys_cardiovascular: 'Cardiovascular',
    reviewMissedPrefix: 'Review Missed',
    flaggedOnlyPrefix: 'Flagged Only',
    controlsBtn: 'Controls',
    pillLayers: 'Layers',
    pillHide: 'Hide',
    pillSystems: 'Systems',
    pillSection: 'Views',
    pillSearch: 'Search',
    pillMenu: 'Menu',
    introTitle: 'Anatomy Atlas 3D',
    introSubtitle: 'Interactive multilingual 3D human anatomy atlas and recall quiz.',
    introModeLabel: 'Mode',
    introRegionLabel: 'Starting Region',
    introLoading: 'Loading 3D model…',
    introReady: '3D model ready!',
    attributionCredit: '3D models powered by <a href="https://www.z-anatomy.com/" target="_blank" rel="noopener noreferrer">Z-Anatomy</a> &amp; <a href="https://lifesciencedb.jp/bp3d/" target="_blank" rel="noopener noreferrer">BodyParts3D</a> (CC BY-SA)',
    introEnterAtlas: 'Enter Atlas',
    introStartQuiz: 'Start Quiz',
    introEnteringWhenReady: 'Entering when ready…',
    introDontShowAgain: "Don't show again",
    introReopenBtn: 'Intro',
    headerUiLabel: 'UI',
    headerLabelsLabel: 'Labels',
    wtStepOf: 'Step {cur} of {total}',
    wtSkip: 'Skip',
    wtBack: 'Back',
    wtNext: 'Next',
    wtDone: 'Got it!',
    wtSelectPrompt: 'Select any body part on the 3D model to inspect it.',
    wt1Title: 'Languages & Anatomical Labels',
    wt1Body: 'Switch the interface language (UI: EN | RU | عربي) and anatomical label terminology (Both | EN | LA | RU | AR) anytime from the header.',
    wt2Title: 'Regions & System Layers',
    wt2Body: 'Filter regions (Head & Neck, Torso, Upper/Lower Limb, Full Body) and toggle layers like Bones, Teeth, Muscles, Nerves, Vessels, Glands, or Sensory.',
    wt3Title: 'Ghost & Hide Mode',
    wt3Body: 'Use the bone opacity slider, Ghost button, or Hide Mode (H) with Undo and Unhide All to peel back outer layers and inspect deeper anatomy.',
    wt4Title: 'Quick Search (/)',
    wt4Body: 'Press / or tap the search bar to jump straight to any bone, muscle, vessel, organ, or landmark pin.',
    wt5Title: 'Explore Mode & Info Card',
    wt5Body: 'Inspect localized EN/LA/RU/AR names and tap the speaker icon for audio pronunciation right inside the Info card.',
    wt6Title: 'Origin, Insertion & Action Pins',
    wt6Body: 'Use Hide / Dots Only / Dots + Names to inspect color-coded 3D pins (red = origin, blue = insertion, yellow = action) and Edit Pins.',
    wt7Title: 'Shareable Copy Link & Isolation',
    wt7Body: 'Use Copy Link to share an exact 3D view with classmates, or Isolate and Show All to focus on a single structure.',
    wt8Title: 'Quiz Mode & Exam Decks',
    wt8Body: 'Test yourself in Quiz Mode with region-aware preset exam decks; Right/Left laterality is automatically stripped in quiz prompts and options.',
    wt9Title: 'Spaced Repetition (SRS) & Review',
    wt9Body: 'Use Due for Review, Review Missed, and Flagged Only — your due and mastered cards are saved automatically on this device.',
    quizIdentifyFallback: 'Identify the highlighted structure.',
    quizClickOnPrefix: 'Click on:',
    quizCorrectPrefix: 'Correct!',
    quizTryAnother: 'Not quite — try another choice.',
    quizBoneLandmarkBadge: 'Bone Landmark',
    quizBadge_bone: 'Bone',
    quizBadge_muscle: 'Muscle',
    quizBadge_nerve: 'Nerve',
    quizBadge_artery: 'Artery',
    quizBadge_vein: 'Vein',
    quizBadge_teeth: 'Tooth',
    quizBadge_gland: 'Gland',
    quizBadge_sense: 'Sensory',
    quizPrompt_bone: 'Which bone is highlighted?',
    quizPrompt_bone_pin: 'Which bone landmark is highlighted?',
    quizPrompt_muscle: 'Which muscle is highlighted?',
    quizPrompt_nerve: 'Which nerve is highlighted?',
    quizPrompt_artery: 'Which artery is highlighted?',
    quizPrompt_vein: 'Which vein is highlighted?',
    quizPrompt_teeth: 'Which tooth is highlighted?',
    quizPrompt_gland: 'Which gland is highlighted?',
    quizPrompt_sense: 'Which sensory / brain structure is highlighted?',
    examDecksTitle: 'Exam Decks',
    clearDeckBtn: '× Clear Decks',
    deckSkullBones: 'Skull Bones',
    deckCranialForamina: 'Cranial Foramina & Nerves',
    deckMastication: 'Mastication Muscles',
    deckNeckLarynx: 'Neck & Larynx',
    deckBackShoulder: 'Back & Shoulder',
    deckThoracicCage: 'Thoracic Cage',
    deckThoracicOrgans: 'Thoracic Organs & Vessels',
    deckAbdomenPelvis: 'Abdomen & Pelvis',
    deckUpperLimbBones: 'Upper Limb Bones',
    deckArmForearmMuscles: 'Arm & Forearm Muscles',
    deckLowerLimbBones: 'Lower Limb Bones',
    deckThighLegMuscles: 'Thigh & Leg Muscles',
    dueReviewPrefix: 'Due for Review',
    copyLinkBtn: 'Copy Link',
    linkCopiedToast: 'Link copied!',
    speakTitle: 'Pronounce'
  },
  ru: {
    themeBtn: 'Тема',
    modeQuiz: 'Режим теста',
    modeExplore: 'Обзор 3D',
    uiLayout: 'Макет',
    layoutAuto: 'Авто',
    layoutPhone: 'Телефон',
    layoutTablet: 'Планшет',
    layoutDesktop: 'ПК',
    searchPlaceholder: 'Поиск органов или ориентиров (напр. жевательная) [/]',
    resetView: 'Сброс вида',
    layers: 'Слои',
    regionHeadNeck: 'Голова и шея',
    regionTorso: 'Туловище',
    regionUpperLimb: 'Верхняя конечность',
    regionLowerLimb: 'Нижняя конечность',
    regionFullBody: 'Всё тело',
    bonesLabel: 'Кости',
    ghost: 'Прозрачность',
    hideMode: 'Скрытие (H)',
    undo: 'Отменить',
    unhideAll: 'Показать все',
    startQuiz: 'Начать тест',
    endQuiz: 'Завершить',
    quizGenre: 'Раздел теста',
    genreAll: 'Все',
    genreBone: 'Кости',
    genreTeeth: 'Зубы',
    genreMuscle: 'Мышцы',
    genreNerve: 'Нервы',
    genreVessel: 'Сосуды',
    genreGland: 'Железы',
    genreSense: 'Органы чувств',
    ofRegion: 'регион:',
    includeLandmarks: 'Включить ориентиры (отростки, отверстия, каналы)',
    scoreLabel: 'Счёт:',
    streakLabel: 'Серия:',
    bestLabel: 'Рекорд:',
    submodeType: 'Ввод ответа',
    submodeMc: 'Выбор варианта',
    submodeFind: 'Найти на модели',
    identifyPrompt: 'Назовите выделенную структуру. Вращайте и масштабируйте модель.',
    checkBtn: 'Проверить',
    hintBtn: 'Подсказка',
    nextLetterBtn: 'Открыть букву',
    revealBtn: 'Показать ответ',
    skipBtn: 'Пропустить',
    nextQuestionBtn: 'Следующий вопрос →',
    progressLabel: 'Прогресс',
    resetBtn: 'Сбросить',
    accuracyLabel: 'Точность:',
    missedLabel: 'Ошибки:',
    multiSelect: 'Мультивыбор',
    isolateSelected: 'Изолировать выбранные',
    clearIsolate: 'Показать все / Сброс',
    clearSelection: 'Снять выделение',
    exploreEmpty: 'Нажмите на любую структуру на 3D-модели, чтобы изучить её анатомию, изолировать или просмотреть ориентиры.',
    originLabel: 'Начало',
    insertionLabel: 'Прикрепление',
    clinicalRelevance: 'Клиническое значение',
    actionLabel: 'Функция',
    innervationLabel: 'Иннервация',
    summaryTitle: 'Итоги теста',
    reviewedLabel: 'Пройдено',
    firstTryLabel: 'С 1-й попытки',
    mistakesLabel: 'Ошибки',
    timeLabel: 'Время',
    statusFirstTry: 'С 1-й попытки',
    statusCorrected: 'После ошибки',
    statusSkipped: 'Пропущено',
    startNewQuiz: 'Новый тест',
    closeBtn: 'Закрыть',
    isolateBtn: 'Изолировать',
    centerBtn: 'Центр',
    fadeOthersBtn: 'Приглушить остальные',
    isolatedBtn: 'Изолировано ✓',
    showAllBtn: 'Показать все',
    editPinsBtn: 'Метки',
    exportJsonBtn: 'Экспорт JSON',
    cancelEditBtn: 'Отмена',
    replayTourBtn: '🧭 Пройти тур',
    reportBugBtn: 'Сообщить об ошибке',
    suggestFeatureBtn: 'Предложить идею',
    themeDarkLabel: 'Тёмная',
    themeLightLabel: 'Светлая',
    introThemeLabel: 'Тема и цвета',
    surgicalRegionsBtn: 'Области',
    abdomenGridBtn: '9 областей живота',
    boundariesLabel: 'Границы',
    contentsLabel: 'Содержимое',
    spreadLabel: 'Пути распространения инфекции / флегмоны',
    keyOrgansLabel: 'Основные подлежащие органы',
    copiedJsonToast: 'JSON скопирован!',
    suggestEditBtn: 'Предложить правку',
    editingBtn: 'Редактор ✓',
    clearBtn: 'Очистить',
    crossSectionViews: 'Срезы и виды',
    resetR: 'Сброс (R)',
    axisOff: 'Выкл',
    axisX: 'Сагиттальный X',
    axisY: 'Аксиальный Y',
    axisZ: 'Корональный Z',
    sliceLabel: 'Срез',
    flipBtn: 'Инверсия',
    explodeLabel: 'Разнесение',
    viewAnterior: 'Спереди',
    viewPosterior: 'Сзади',
    viewLateral: 'Сбоку',
    viewSuperior: 'Сверху',
    viewInferior: 'Снизу',
    tapToExpand: 'Нажмите, чтобы развернуть',
    tapToCollapse: 'Нажмите, чтобы свернуть',
    landmarkPinsLabel: 'Метки',
    placedSuffix: 'добавлено',
    pinModeHide: 'Скрыть',
    pinModeDots: 'Только точки',
    pinModeLabels: 'Точки + названия',
    pullDirection: 'Направление тяги',
    parentGroupPrefix: 'Родительская группа:',
    hierarchyPrefix: 'Иерархия:',
    systemsAllRegions: 'Системы (все регионы)',
    hideModeOn: 'Скрытие: ВКЛ',
    hiddenPrefix: 'Скрыто:',
    loadedSuffix: 'загружено',
    activeSuffix: 'активно',
    catProcesses: 'Отростки',
    catForamina: 'Отверстия и каналы',
    catOther: 'Бугры, ямки и швы',
    placedMusclePins: 'Точки крепления',
    articulationsTitle: 'Сочленения',
    pinBadge3d: '3D-метка',
    sys_bone: 'Кости',
    sys_teeth: 'Зубы',
    sys_muscle: 'Мышцы',
    sys_nerve: 'Нервы',
    sys_vessel: 'Сосуды',
    sys_gland: 'Железы',
    sys_sense: 'Органы чувств',
    sys_digestive: 'Пищеварительная',
    sys_respiratory: 'Дыхательная',
    sys_urinary: 'Мочевыделительная',
    sys_reproductive: 'Репродуктивная',
    sys_endocrine: 'Эндокринная',
    sys_lymphatic: 'Лимфатическая',
    sys_cardiovascular: 'Сердечно-сосудистая',
    reviewMissedPrefix: 'Повтор ошибок',
    flaggedOnlyPrefix: 'Избранное',
    controlsBtn: 'Панель',
    pillLayers: 'Слои',
    pillHide: 'Скрыть',
    pillSystems: 'Системы',
    pillSection: 'Виды',
    pillSearch: 'Поиск',
    pillMenu: 'Меню',
    introTitle: 'Анатомический атлас 3D',
    introSubtitle: 'Интерактивный многоязычный 3D-атлас анатомии человека и тренажёр.',
    introModeLabel: 'Режим',
    introRegionLabel: 'Начальная область',
    introLoading: 'Загрузка 3D-модели…',
    introReady: '3D-модель готова!',
    attributionCredit: '3D-модели: <a href="https://www.z-anatomy.com/" target="_blank" rel="noopener noreferrer">Z-Anatomy</a> и <a href="https://lifesciencedb.jp/bp3d/" target="_blank" rel="noopener noreferrer">BodyParts3D</a> (CC BY-SA)',
    introEnterAtlas: 'Открыть атлас',
    introStartQuiz: 'Начать тест',
    introEnteringWhenReady: 'Вход после загрузки…',
    introDontShowAgain: 'Больше не показывать',
    introReopenBtn: 'Интро',
    headerUiLabel: 'ЯЗЫК',
    headerLabelsLabel: 'НАЗВ.',
    wtStepOf: 'Шаг {cur} из {total}',
    wtSkip: 'Пропустить',
    wtBack: 'Назад',
    wtNext: 'Далее',
    wtDone: 'Понятно!',
    wtSelectPrompt: 'Нажмите на любую часть тела на 3D-модели, чтобы изучить её.',
    wt1Title: 'Язык и анатомические названия',
    wt1Body: 'Переключайте язык интерфейса (ЯЗЫК: EN | RU | عربي) и формат названий (Both | EN | LA | RU | AR) прямо в шапке.',
    wt2Title: 'Регионы и слои систем',
    wt2Body: 'Фильтруйте регионы тела и включайте/выключайте слои (Кости, Зубы, Мышцы, Нервы, Сосуды, Железы, Органы чувств).',
    wt3Title: 'Прозрачность и режим скрытия',
    wt3Body: 'Используйте ползунок прозрачности, кнопку «Прозрачность», а также «Скрытие (H)», «Отменить» и «Показать все», чтобы видеть глубокие структуры.',
    wt4Title: 'Быстрый поиск (/)',
    wt4Body: 'Нажмите / или строку поиска, чтобы мгновенно перейти к любой кости, мышце, сосуду, органу или ориентиру.',
    wt5Title: 'Режим изучения и карточка',
    wt5Body: 'Смотрите названия на EN/LA/RU/AR и нажимайте кнопку озвучки для произношения прямо в карточке информации.',
    wt6Title: 'Начало, прикрепление и функция',
    wt6Body: 'Переключайте «Скрыть / Точки / Точки + названия» для цветных 3D-меток (красный = начало, синий = прикрепление, жёлтый = функция) и Edit Pins.',
    wt7Title: 'Ссылка Copy Link и изоляция',
    wt7Body: 'Делитесь точной 3D-сценой с одногруппниками через Copy Link или фокусируйтесь на одной структуре с помощью «Изолировать» и «Показать все».',
    wt8Title: 'Викторина и экзаменационные наборы',
    wt8Body: 'Тренируйтесь в режиме викторины по наборам для активного региона; сторона (правый/левый) автоматически скрывается в вопросах и вариантах.',
    wt9Title: 'Интервальное повторение (SRS)',
    wt9Body: 'Используйте «К повторению», «Ошибки» и «Избранное» — прогресс и изученные карточки сохраняются автоматически на вашем устройстве.',
    quizIdentifyFallback: 'Определите выделенную структуру.',
    quizClickOnPrefix: 'Нажмите на:',
    quizCorrectPrefix: 'Верно!',
    quizTryAnother: 'Не совсем — попробуйте другой вариант.',
    quizBoneLandmarkBadge: 'Костный ориентир',
    quizBadge_bone: 'Кость',
    quizBadge_muscle: 'Мышца',
    quizBadge_nerve: 'Нерв',
    quizBadge_artery: 'Артерия',
    quizBadge_vein: 'Вена',
    quizBadge_teeth: 'Зуб',
    quizBadge_gland: 'Железа',
    quizBadge_sense: 'Орган чувств',
    quizPrompt_bone: 'Какая кость выделена?',
    quizPrompt_bone_pin: 'Какой костный ориентир выделен?',
    quizPrompt_muscle: 'Какая мышца выделена?',
    quizPrompt_nerve: 'Какой нерв выделен?',
    quizPrompt_artery: 'Какая артерия выделена?',
    quizPrompt_vein: 'Какая вена выделена?',
    quizPrompt_teeth: 'Какой зуб выделен?',
    quizPrompt_gland: 'Какая железа выделена?',
    quizPrompt_sense: 'Какая структура органа чувств выделена?',
    examDecksTitle: 'Экзаменационные колоды',
    clearDeckBtn: '× Сбросить колоды',
    deckSkullBones: 'Кости черепа',
    deckCranialForamina: 'Отверстия и нервы черепа',
    deckMastication: 'Жевательные мышцы',
    deckNeckLarynx: 'Шея и гортань',
    deckBackShoulder: 'Спина и плечо',
    deckThoracicCage: 'Грудная клетка',
    deckThoracicOrgans: 'Органы и сосуды груди',
    deckAbdomenPelvis: 'Живот и таз',
    deckUpperLimbBones: 'Кости верхней конечности',
    deckArmForearmMuscles: 'Мышцы плеча и предплечья',
    deckLowerLimbBones: 'Кости нижней конечности',
    deckThighLegMuscles: 'Мышцы бедра и голени',
    dueReviewPrefix: 'Пора повторить',
    copyLinkBtn: 'Ссылка',
    linkCopiedToast: 'Ссылка скопирована!',
    speakTitle: 'Произнести'
  },
  ar: {
    themeBtn: 'المظهر',
    modeQuiz: 'وضع الاختبار',
    modeExplore: 'الاستكشاف ثلاثي الأبعاد',
    uiLayout: 'تخطيط الواجهة',
    layoutAuto: 'تلقائي',
    layoutPhone: 'هاتف',
    layoutTablet: 'جهاز لوحي',
    layoutDesktop: 'سطح المكتب',
    searchPlaceholder: 'ابحث عن عضو أو معلم تشريحي [/]',
    resetView: 'إعادة ضبط العرض',
    layers: 'الطبقات',
    regionHeadNeck: 'الرأس والعنق',
    regionTorso: 'الجذع',
    regionUpperLimb: 'الطرف العلوي',
    regionLowerLimb: 'الطرف السفلي',
    regionFullBody: 'كامل الجسم',
    bonesLabel: 'العظام',
    ghost: 'شفافية',
    hideMode: 'وضع الإخفاء (H)',
    undo: 'تراجع',
    unhideAll: 'إظهار الكل',
    startQuiz: 'بدء الاختبار',
    endQuiz: 'إنهاء الاختبار',
    quizGenre: 'فئة الاختبار',
    genreAll: 'الكل',
    genreBone: 'العظام',
    genreTeeth: 'الأسنان',
    genreMuscle: 'العضلات',
    genreNerve: 'الأعصاب',
    genreVessel: 'الأوعية الدموية',
    genreGland: 'الغدد',
    genreSense: 'أعضاء الحس',
    ofRegion: 'في المنطقة:',
    includeLandmarks: 'تضمين المعالم التشريحية (النواتئ، الثقوب، القنوات)',
    scoreLabel: 'النتيجة:',
    streakLabel: 'التتابع:',
    bestLabel: 'الأفضل:',
    submodeType: 'كتابة الإجابة',
    submodeMc: 'اختيار من متعدد',
    submodeFind: 'تحديد على المجسم',
    identifyPrompt: 'حدّد البنية المظلّلة. اسحب للتدوير ومرّر للتكبير.',
    checkBtn: 'تحقق',
    hintBtn: 'تلميح',
    nextLetterBtn: 'تلميح: الحرف التالي',
    revealBtn: 'إظهار الإجابة',
    skipBtn: 'تخطي',
    nextQuestionBtn: 'السؤال التالي ←',
    progressLabel: 'التقدّم',
    resetBtn: 'إعادة ضبط',
    accuracyLabel: 'الدقة:',
    missedLabel: 'الأخطاء:',
    multiSelect: 'تحديد متعدد',
    isolateSelected: 'عزل المحدد',
    clearIsolate: 'إظهار الكل / إلغاء العزل',
    clearSelection: 'مسح التحديد',
    exploreEmpty: 'انقر على أي بنية في المجسم ثلاثي الأبعاد لاستعراض تشريحها أو عزلها أو عرض معالمها.',
    originLabel: 'المنشأ',
    insertionLabel: 'المرتكز',
    actionLabel: 'الوظيفة / الحركة',
    innervationLabel: 'التعصيب',
    summaryTitle: 'ملخص جلسة الاختبار',
    reviewedLabel: 'تمت مراجعتها',
    firstTryLabel: 'من المحاولة الأولى',
    mistakesLabel: 'الأخطاء',
    timeLabel: 'الوقت',
    statusFirstTry: 'من المحاولة الأولى',
    statusCorrected: 'بعد خطأ',
    statusSkipped: 'تم التخطي',
    startNewQuiz: 'بدء اختبار جديد',
    closeBtn: 'إغلاق',
    isolateBtn: 'عزل',
    centerBtn: 'توسيط',
    fadeOthersBtn: 'إبهات الباقي',
    isolatedBtn: 'معزول ✓',
    showAllBtn: 'إظهار الكل',
    editPinsBtn: 'تعديل العلامات',
    exportJsonBtn: 'تصدير JSON',
    cancelEditBtn: 'إلغاء',
    replayTourBtn: '🧭 إعادة الجولة',
    reportBugBtn: 'الإبلاغ عن خطأ',
    suggestFeatureBtn: 'اقتراح ميزة',
    themeDarkLabel: 'داكن',
    themeLightLabel: 'فاتح',
    introThemeLabel: 'المظهر والألوان',
    surgicalRegionsBtn: 'المناطق',
    abdomenGridBtn: 'مناطق البطن التسع',
    boundariesLabel: 'الحدود',
    contentsLabel: 'المحتويات',
    spreadLabel: 'انتشار العدوى / البلغمون',
    keyOrgansLabel: 'الأعضاء الأساسية الكامنة',
    copiedJsonToast: 'تم نسخ JSON!',
    suggestEditBtn: 'اقتراح تعديل',
    editingBtn: 'قيد التعديل ✓',
    clearBtn: 'مسح',
    crossSectionViews: 'المقاطع والزوايا',
    resetR: 'إعادة ضبط (R)',
    axisOff: 'إيقاف',
    axisX: 'سهمي X',
    axisY: 'محوري Y',
    axisZ: 'إكليلي Z',
    sliceLabel: 'المقطع',
    flipBtn: 'عكس',
    explodeLabel: 'تفكيك',
    viewAnterior: 'أمامي',
    viewPosterior: 'خلفي',
    viewLateral: 'جانبي',
    viewSuperior: 'علوي',
    viewInferior: 'سفلي',
    tapToExpand: 'اضغط للتوسيع',
    tapToCollapse: 'اضغط للطي',
    landmarkPinsLabel: 'علامات المعالم',
    placedSuffix: 'موضوعة',
    pinModeHide: 'إخفاء',
    pinModeDots: 'نقاط فقط',
    pinModeLabels: 'نقاط + أسماء',
    pullDirection: 'اتجاه الشد',
    parentGroupPrefix: 'المجموعة الأم / الجذع:',
    hierarchyPrefix: 'التصنيف الهرمي:',
    systemsAllRegions: 'الأجهزة (جميع المناطق)',
    hideModeOn: 'وضع الإخفاء: مفعّل',
    hiddenPrefix: 'مخفي:',
    loadedSuffix: 'محمّل',
    activeSuffix: 'نشط',
    catProcesses: 'النواتئ والحدبات',
    catForamina: 'الثقوب والقنوات',
    catOther: 'الأحدوبات والحفر والدروز',
    placedMusclePins: 'علامات العضلة الموضوعة',
    clinicalRelevance: 'الأهمية السريرية',
    articulationsTitle: 'المفاصل والتمفصلات',
    pinBadge3d: 'علامة ثلاثية الأبعاد',
    sys_bone: 'العظام',
    sys_teeth: 'الأسنان',
    sys_muscle: 'العضلات',
    sys_nerve: 'الأعصاب',
    sys_vessel: 'الأوعية الدموية',
    sys_gland: 'الغدد',
    sys_sense: 'أعضاء الحس',
    sys_digestive: 'الجهاز الهضمي',
    sys_respiratory: 'الجهاز التنفسي',
    sys_urinary: 'الجهاز البولي',
    sys_reproductive: 'الجهاز التناسلي',
    sys_endocrine: 'جهاز الغدد الصماء',
    sys_lymphatic: 'الجهاز اللمفاوي',
    sys_cardiovascular: 'الجهاز القلبي الوعائي',
    reviewMissedPrefix: 'مراجعة الأخطاء',
    flaggedOnlyPrefix: 'المفضّلة فقط',
    controlsBtn: 'التحكم',
    pillLayers: 'الطبقات',
    pillHide: 'إخفاء',
    pillSystems: 'الأجهزة',
    pillSection: 'المقاطع',
    pillSearch: 'بحث',
    pillMenu: 'القائمة',
    introTitle: 'أطلس التشريح ثلاثي الأبعاد',
    introSubtitle: 'أطلس تشريح بشري تفاعلي متعدد اللغات واختبارات تفاعلية ثلاثية الأبعاد.',
    introModeLabel: 'الوضع',
    introRegionLabel: 'المنطقة الابتدائية',
    introLoading: 'جارٍ تحميل المجسم ثلاثي الأبعاد…',
    introReady: 'المجسم جاهز!',
    attributionCredit: 'النماذج ثلاثية الأبعاد بدعم من <a href="https://www.z-anatomy.com/" target="_blank" rel="noopener noreferrer">Z-Anatomy</a> و <a href="https://lifesciencedb.jp/bp3d/" target="_blank" rel="noopener noreferrer">BodyParts3D</a> (CC BY-SA)',
    introEnterAtlas: 'دخول الأطلس',
    introStartQuiz: 'بدء الاختبار',
    introEnteringWhenReady: 'جارٍ الدخول عند اكتمال التحميل…',
    introDontShowAgain: 'عدم الإظهار مجدداً',
    introReopenBtn: 'مقدمة',
    headerUiLabel: 'الواجهة',
    headerLabelsLabel: 'الأسماء',
    wtStepOf: 'خطوة {cur} من {total}',
    wtSkip: 'تخطي',
    wtBack: 'السابق',
    wtNext: 'التالي',
    wtDone: 'فهمت!',
    wtSelectPrompt: 'اختر أي جزء من النموذج ثلاثي الأبعاد لاستكشافه.',
    wt1Title: 'لغة الواجهة والأسماء التشريحية',
    wt1Body: 'بدّل لغة الواجهة (EN | RU | عربي) وتنسيق الأسماء التشريحية (Both | EN | LA | RU | AR) في أي وقت من الشريط العلوي.',
    wt2Title: 'المناطق وطبقات الأجهزة',
    wt2Body: 'اختر مناطق الجسم وشغّل أو أخفِ الطبقات (العظام، الأسنان، العضلات، الأعصاب، الأوعية، الغدد، الحواس).',
    wt3Title: 'الشفافية ووضع الإخفاء',
    wt3Body: 'استخدم شريط الشفافية أو زر الشفافية أو وضع الإخفاء (H) مع التراجع وإظهار الكل لكشف البنى العميقة.',
    wt4Title: 'البحث السريع (/)',
    wt4Body: 'اضغط / أو انقر على شريط البحث للانتقال مباشرة إلى أي عظم أو عضلة أو وعاء أو معلم تشريحي.',
    wt5Title: 'وضع الاستكشاف وبطاقة المعلومات',
    wt5Body: 'اعرض الأسماء بلغات EN/LA/RU/AR واستخدم زر الصوت لسماع النطق داخل بطاقة المعلومات.',
    wt6Title: 'دبابيس المنشأ والمرتكز والوظيفة',
    wt6Body: 'بدّل بين إخفاء / نقاط فقط / نقاط + أسماء لعرض الدبابيس الملونة (أحمر = منشأ، أزرق = مرتكز، أصفر = وظيفة) وتعديلها.',
    wt7Title: 'رابط المشاركة والعزل',
    wt7Body: 'استخدم نسخ الرابط لمشاركة المنظر ثلاثي الأبعاد مع زملائك، أو العزل وإظهار الكل للتركيز على بنية واحدة.',
    wt8Title: 'وضع الاختبار ومجموعات الامتحان',
    wt8Body: 'اختبر نفسك بمجموعات جاهزة حسب المنطقة؛ تُحذف الجهة (يمين/يسار) تلقائياً في الأسئلة والخيارات.',
    wt9Title: 'التكرار المتباعد (SRS) والمراجعة',
    wt9Body: 'استخدم أزرار المستحق للمراجعة والأخطاء والمعلّمة بنجمة — يُحفظ تقدمك تلقائياً على جهازك.',
    quizIdentifyFallback: 'حدّد البنية المظلّلة.',
    quizClickOnPrefix: 'انقر على:',
    quizCorrectPrefix: 'إجابة صحيحة!',
    quizTryAnother: 'ليست هذه — جرّب خياراً آخر.',
    quizBoneLandmarkBadge: 'معلم عظمي',
    quizBadge_bone: 'عظم',
    quizBadge_muscle: 'عضلة',
    quizBadge_nerve: 'عصب',
    quizBadge_artery: 'شريان',
    quizBadge_vein: 'وريد',
    quizBadge_teeth: 'سن',
    quizBadge_gland: 'غدة',
    quizBadge_sense: 'عضو حسي',
    quizPrompt_bone: 'ما هو العظم المحدد؟',
    quizPrompt_bone_pin: 'ما هو المعلم العظمي المحدد؟',
    quizPrompt_muscle: 'ما هي العضلة المحددة؟',
    quizPrompt_nerve: 'ما هو العصب المحدد؟',
    quizPrompt_artery: 'ما هو الشريان المحدد؟',
    quizPrompt_vein: 'ما هو الوريد المحدد؟',
    quizPrompt_teeth: 'ما هي السن المحددة؟',
    quizPrompt_gland: 'ما هي الغدة المحددة؟',
    quizPrompt_sense: 'ما هي البنية الحسية المحددة؟',
    examDecksTitle: 'مجموعات الامتحان',
    clearDeckBtn: '× مسح المجموعات',
    deckSkullBones: 'عظام الجمجمة',
    deckCranialForamina: 'الثقوب والأعصاب القحفية',
    deckMastication: 'عضلات المضغ',
    deckNeckLarynx: 'العنق والحنجرة',
    deckBackShoulder: 'الظهر والكتف',
    deckThoracicCage: 'القفص الصدري',
    deckThoracicOrgans: 'أعضاء وأوعية الصدر',
    deckAbdomenPelvis: 'البطن والحوض',
    deckUpperLimbBones: 'عظام الطرف العلوي',
    deckArmForearmMuscles: 'عضلات الذراع والساعد',
    deckLowerLimbBones: 'عظام الطرف السفلي',
    deckThighLegMuscles: 'عضلات الفخذ والساق',
    dueReviewPrefix: 'مستحقة للمراجعة',
    copyLinkBtn: 'نسخ الرابط',
    linkCopiedToast: 'تم نسخ الرابط!',
    speakTitle: 'نطق الاسم'
  }
};

function tUI(key) {
  return UI_STRINGS[uiLang]?.[key] || UI_STRINGS.en[key] || key;
}

function tSystemLabel(sysId) {
  return tUI(`sys_${sysId}`) || SYSTEM_CONFIG[sysId]?.label || sysId;
}

function tLandmarkCategoryTitle(catKey, fallbackTitle) {
  if (catKey === 'processes') return tUI('catProcesses');
  if (catKey === 'foramina') return tUI('catForamina');
  if (catKey === 'other') return tUI('catOther');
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
  return entry.muscleInfo?.[fieldKey] || '';
}

let boneStats = loadJSONStorage(STATS_STORAGE_KEY, {});
let missedItems = loadJSONStorage(MISSED_ITEMS_STORAGE_KEY, {});
let flaggedItems = loadJSONStorage(FLAGGED_ITEMS_STORAGE_KEY, {});
let quizInteractionMode = localStorage.getItem(QUIZ_SUBMODE_STORAGE_KEY) || 'type'; // 'type' | 'mc' | 'find'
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
const hiddenMeshStack = [];
let searchFocusState = null; // { targetKey, isPinFocus, neighborKeys: Set, tempUnhidden: Set }
let searchIndex = [];
var globalSearchPrevRegions = null;
// Hoisted above applyLayoutMode()/refreshExploreHighlights() so startup never hits undefined Maps/Sets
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

function clearTempGhostBody() {
  tempGhostMeshByKey.clear();
  if (!tempGhostBodyGroup) return;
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

    // Single shared unlit MeshBasicMaterial applied to the merged ./models/ghost_body.glb mesh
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

    // 1. Load, filter out non-anatomy helpers/planes/label plates, and merge ./models/ghost_body.glb into 1 draw call
    console.time('[Perf:Ghost] load');
    let ghostGltf = null;
    try {
      ghostGltf = await loadGhostBodyGLBOnce();
    } catch (err) {
      console.warn('Could not load ./models/ghost_body.glb:', err);
    }
    console.timeEnd('[Perf:Ghost] load');
    await yieldFrame();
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

    // 2. When NOT in Full Body, register full-res traceable vessel/nerve/heart-chamber meshes from whole_body_draco.glb
    //    as hidden candidates (visible = false, ZERO draw calls) so traceFullCourse() can promote
    //    ONLY the matched chainKeys meshes outside the active region (e.g. SVC, IVC, aorta, heart chambers)
    const gltf = !isFullBodyActive
      ? (cachedWholeBodyGltf || (typeof loadWholeBodyGLBOnce === 'function' ? await loadWholeBodyGLBOnce('Full Body') : null))
      : null;
    if (gltf?.scene) {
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
          const decision = typeof classifyZAnatomyNode === 'function'
            ? classifyZAnatomyNode(rawName, ancestors, materialNames, primitiveModes)
            : null;
          if (!decision || !decision.keep) return;
          const isTraceable = TRACEABLE_SYSTEMS.has(decision.system) || HEART_CHAMBER_RX.test(rawName);
          if (!isTraceable) return;

          const primMeshes = obj.isMesh
            ? [obj]
            : obj.children.filter((c) => c.isMesh && !nodeObjectSet.has(c));
          primMeshes.forEach((primMesh) => {
            if (!primMesh || !primMesh.geometry || isBlenderHelperMesh(primMesh)) return;
            const clone = new THREE.Mesh(primMesh.geometry, ghostMat);
            clone.name = rawName;
            clone.userData = { system: decision.system, isTempCourseCandidate: true, ghostBaseMat: ghostMat };
            clone.castShadow = false;
            clone.receiveShadow = false;
            clone.frustumCulled = true;
            clone.applyMatrix4(primMesh.matrixWorld);
            clone.updateMatrix();
            clone.matrixAutoUpdate = false;
            clone.renderOrder = 15;
            clone.visible = false; // stays hidden unless matched in chainKeys
            group.add(clone);
            if (!tempGhostMeshByKey.has(rawName)) tempGhostMeshByKey.set(rawName, []);
            tempGhostMeshByKey.get(rawName).push(clone);
          });
        });
      } finally {
        activeRegions.clear();
        savedRegions.forEach((r) => activeRegions.add(r));
      }
    }

    if (group.children.length === 0) {
      ghostMat.dispose?.();
      return null;
    }
    skullModels.add(group);
    for (let p = group; p; p = p.parent) p.visible = true;
    group.matrixAutoUpdate = false;
    group.updateMatrix();
    group.updateMatrixWorld(true);
    tempGhostBodyGroup = group;
    requestRender();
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
  ocean: { accent: '#0284c7', highlightBone: '#38bdf8', lightHighlight: '#0284c7' },
  amber: { accent: '#d97706', highlightBone: '#f59e0b', lightHighlight: '#b45309' },
  indigo: { accent: '#6366f1', highlightBone: '#818cf8', lightHighlight: '#4f46e5' }
};
let currentAppearanceMode = localStorage.getItem(APPEARANCE_MODE_STORAGE_KEY) || 'dark';
if (currentAppearanceMode !== 'light' && currentAppearanceMode !== 'dark') currentAppearanceMode = 'dark';
let currentAccentScheme = localStorage.getItem(ACCENT_SCHEME_STORAGE_KEY) || 'ocean';
if (!ACCENT_SCHEMES[currentAccentScheme]) currentAccentScheme = 'ocean';

function composeThemeFromModeAndScheme(mode = currentAppearanceMode, scheme = currentAccentScheme) {
  const base = mode === 'light' ? THEME_PRESETS['light'] : THEME_PRESETS['dark-blue'];
  const acc = ACCENT_SCHEMES[scheme] || ACCENT_SCHEMES.ocean;
  return {
    ...base,
    accent: acc.accent,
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

  rootStyle.setProperty('--bg-canvas', currentTheme.bgCanvas);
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

  // Update 3D scene background & highlight palette live
  scene.background = new THREE.Color(currentTheme.bgCanvas);
  const hlColor = new THREE.Color(currentTheme.highlightBone);
  highlightColorHex = hlColor.getHex();
  highlightEmissiveHex = hlColor.clone().multiplyScalar(0.55).getHex();
  hoverColorHex = hlColor.clone().lerp(new THREE.Color(0xffffff), 0.55).getHex();
  rimLight.color.copy(new THREE.Color(0x7dd3fc).lerp(hlColor, 0.3));

  // Refresh active 3D highlights immediately
  if (meshMap.size > 0) {
    if (appMode === 'explore') {
      refreshExploreHighlights();
      // If fadeOthersKey is active while picking a landmark, keep the single-mesh ghost shell active
  if (typeof fadeOthersKey === 'string' && fadeOthersKey && typeof requestLightGhostShell === 'function') {
    requestLightGhostShell();
  }

  updateActivePinVisuals();
    } else if (targetKey && meshMap.has(targetKey) && !isTransitioning) {
      setMeshState(meshMap.get(targetKey), 'highlight');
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
        meshes.push(m);
      });
    }
  });
  return meshes;
}

function updateDissectionUI() {
  const windowHiddenCount = (typeof _budgetedContextLock === 'boolean' && _budgetedContextLock && typeof _budgetedContextActiveKeys !== 'undefined')
    ? _budgetedContextActiveKeys.size
    : 0;
  const count = hiddenKeys.size + windowHiddenCount;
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
  const sheetHideBtn = document.getElementById('quiz-sheet-hide-btn');
  if (sheetHideBtn) {
    sheetHideBtn.classList.toggle('active-hide', hideMode);
    sheetHideBtn.textContent = hideMode ? tUI('hideModeOn') : tUI('hideMode');
    sheetHideBtn.setAttribute('aria-pressed', String(hideMode));
  }
  const sheetRestoreRow = document.getElementById('quiz-sheet-restore-row');
  const sheetShowAllBtn = document.getElementById('quiz-sheet-show-all-btn');
  const sheetUndoBtn = document.getElementById('quiz-sheet-undo-btn');
  if (sheetRestoreRow) {
    const manualHidden = hiddenKeys.size;
    sheetRestoreRow.style.display = manualHidden > 0 ? 'flex' : 'none';
    if (sheetShowAllBtn) {
      sheetShowAllBtn.textContent = uiLang === 'ru'
        ? `Показать (${manualHidden})`
        : uiLang === 'ar'
          ? `إظهار (${manualHidden})`
          : `Show (${manualHidden})`;
    }
    if (sheetUndoBtn) {
      sheetUndoBtn.disabled = hiddenMeshStack.length === 0;
    }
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
  const sheetHideBtn = document.getElementById('quiz-sheet-hide-btn');
  if (sheetHideBtn) {
    sheetHideBtn.classList.toggle('active-hide', hideMode);
    sheetHideBtn.textContent = hideMode ? tUI('hideModeOn') : tUI('hideMode');
    sheetHideBtn.setAttribute('aria-pressed', String(hideMode));
  }
  if (!hideMode && appMode === 'quiz') {
    // Restore exact pre-hover snapshot on the single previously hovered mesh
    const prev = hoveredKey;
    hoveredKey = null;
    if (prev && prev !== targetKey && meshMap.has(prev)) {
      restoreMeshNonHoverState(prev);
      requestRender();
    }
  }
}

function hideMeshByKey(key) {
  if (!key || !meshMap.has(key) || hiddenKeys.has(key)) return;
  const mesh = meshMap.get(key);
  hiddenKeys.add(key);
  hiddenMeshStack.push(key);
  mesh.visible = false;
  requestRender();

  if (hoveredKey === key) hoveredKey = null;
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
    if (mesh) mesh.visible = true;
    break;
  }
  if (appMode === 'explore') {
    refreshExploreHighlights();
    rebuildPinsForSelectedBone();
  } else if (!targetKey && getEligibleQuizKeys().length > 0) {
    pickNextTarget();
  }
  updateDissectionUI();
}

function unhideAllMeshes() {
  const hasWindowHidden = typeof _budgetedContextLock === 'boolean' && _budgetedContextLock && typeof _budgetedContextActiveKeys !== 'undefined' && _budgetedContextActiveKeys.size > 0;
  if (hiddenKeys.size === 0 && !hasWindowHidden) return;
  if (typeof _budgetedContextLock === 'boolean') _budgetedContextLock = false;
  if (typeof clearBudgetedContextWindow === 'function') clearBudgetedContextWindow();
  hiddenKeys.clear();
  hiddenMeshStack.length = 0;
  meshMap.forEach((mesh, key) => {
    mesh.visible = isolatedKeys.size > 0 ? isolatedKeys.has(key) : true;
  });
  if (appMode === 'explore') {
    refreshExploreHighlights();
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
      refreshExploreHighlights();
    } else {
      resetColors();
      if (targetKey && meshMap.has(targetKey)) {
        setMeshState(meshMap.get(targetKey), isTransitioning ? 'correct' : 'highlight');
      }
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
  if (!text) {
    hoverTooltipEl.classList.add('hidden');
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

function inferLatinName(baseName, side, system, subtype) {
  const lower = baseName.toLowerCase();
  const sideMasc = side === 'left' ? ' sinister' : side === 'right' ? ' dexter' : '';
  const sideFem = side === 'left' ? ' sinistra' : side === 'right' ? ' dextra' : '';
  const sideNeut = side === 'left' ? ' sinistrum' : side === 'right' ? ' dextrum' : '';

  const exactMap = {
    'frontal bone': 'os frontale',
    'occipital bone': 'os occipitale',
    'sphenoid bone': 'os sphenoidale',
    'ethmoid bone': 'os ethmoidale',
    'vomer': 'vomer',
    'mandible': 'mandibula',
    'hyoid bone': 'os hyoideum',
    'parietal bone': `os parietale${sideNeut}`,
    'temporal bone': `os temporale${sideNeut}`,
    'maxilla': `maxilla${sideFem}`,
    'zygomatic bone': `os zygomaticum${sideNeut}`,
    'palatine bone': `os palatinum${sideNeut}`,
    'nasal bone': `os nasale${sideNeut}`,
    'lacrimal bone': `os lacrimale${sideNeut}`,
    'inferior nasal concha bone': `concha nasalis inferior${sideFem}`,
    'malleus': `malleus${sideMasc}`,
    'incus': `incus${sideFem}`,
    'stapes': `stapes${sideMasc}`,
    'atlas (c1)': 'atlas (vertebra cervicalis I)',
    'axis (c2)': 'axis (vertebra cervicalis II)',
    'thyroid cartilage': 'cartilago thyroidea',
    'cricoid cartilage': 'cartilago cricoidea',
    'arytenoid cartilage': `cartilago arytenoidea${sideFem}`,
    'corniculate cartilage': `cartilago corniculata${sideFem}`,
    'epiglottis': 'epiglottis',
    'nasal septal cartilage': 'cartilago septi nasi',
    'lateral process of nasal septal cartilage': `processus lateralis cartilaginis septi nasi${sideMasc}`,
    'major alar cartilage': `cartilago alaris major${sideFem}`,
    'falx cerebri': 'falx cerebri',
    'tentorium cerebelli': `tentorium cerebelli${sideNeut}`,
    'nasopharynx': 'nasopharynx',
    'oropharynx': 'oropharynx',
    'laryngopharynx': 'laryngopharynx',
    'mucosa of nasal cavity': 'tunica mucosa cavitatis nasi',
    'gingiva': 'gingiva',
    'soft palate': 'palatum molle',
    'tongue': 'lingua',
    'uvula of palate': 'uvula palatina',
    'palatine tonsil': `tonsilla palatina${sideFem}`,
    'iliocostalis colli muscle': 'musculus iliocostalis cervicis',
    'thyroid gland': 'glandula thyroidea',
    'parotid gland': `glandula parotidea${sideFem}`,
    'accessory parotid gland': `glandula parotidea accessoria${sideFem}`,
    'parotid duct': `ductus parotideus${sideMasc}`,
    'submandibular gland': `glandula submandibularis${sideFem}`,
    'submandibular duct': `ductus submandibularis${sideMasc}`,
    'sublingual gland': `glandula sublingualis${sideFem}`,
    'lacrimal gland': `glandula lacrimalis${sideFem}`,
    'superior parathyroid gland': `glandula parathyroidea superior${sideFem}`,
    'inferior parathyroid gland': `glandula parathyroidea inferior${sideFem}`,
    'olfactory nerve (i)': `nervus olfactorius${sideMasc}`,
    'optic nerve (ii)': `nervus opticus${sideMasc}`,
    'oculomotor nerve (iii)': `nervus oculomotorius${sideMasc}`,
    'trochlear nerve (iv)': `nervus trochlearis${sideMasc}`,
    'trigeminal nerve (v)': `nervus trigeminus${sideMasc}`,
    'abducens nerve (vi)': `nervus abducens${sideMasc}`,
    'facial nerve (vii)': `nervus facialis${sideMasc}`,
    'vestibulocochlear nerve (viii)': `nervus vestibulocochlearis${sideMasc}`,
    'glossopharyngeal nerve (ix)': `nervus glossopharyngeus${sideMasc}`,
    'vagus nerve (x)': `nervus vagus${sideMasc}`,
    'accessory nerve (xi)': `nervus accessorius${sideMasc}`,
    'hypoglossal nerve (xii)': `nervus hypoglossus${sideMasc}`
  };
  if (exactMap[lower]) return [exactMap[lower]];

  const cVertMatch = lower.match(/^vertebra c([3-7])$/);
  if (cVertMatch) {
    const romans = { '3': 'III', '4': 'IV', '5': 'V', '6': 'VI', '7': 'VII' };
    return [`vertebra cervicalis ${romans[cVertMatch[1]]}`];
  }

  if (system === 'teeth') {
    const arch = lower.includes('upper') ? 'maxillaris' : 'mandibularis';
    let kind = 'dens';
    if (lower.includes('medial incisor') || lower.includes('central incisor')) kind = 'dens incisivus medialis';
    else if (lower.includes('lateral incisor')) kind = 'dens incisivus lateralis';
    else if (lower.includes('canine')) kind = 'dens caninus';
    else if (lower.includes('first premolar')) kind = 'dens premolaris primus';
    else if (lower.includes('second premolar')) kind = 'dens premolaris secundus';
    else if (lower.includes('first molar')) kind = 'dens molaris primus';
    else if (lower.includes('second molar')) kind = 'dens molaris secundus';
    return [`${kind} ${arch}${sideMasc}`];
  }

  if (system === 'vessel') {
    if (lower.includes('sinus')) {
      const core = lower.replace(/\bsinus\b/i, '').trim();
      return [`sinus ${core}${sideMasc}`.replace(/\s+/g, ' ').trim()];
    }
    if (subtype === 'vein') {
      const core = lower.replace(/\bveins?\b/i, '').trim();
      return [`vena ${core}${sideFem}`.replace(/\s+/g, ' ').trim()];
    }
    const core = lower.replace(/\barter(y|ies)\b/i, '').trim();
    return [`arteria ${core}${sideFem}`.replace(/\s+/g, ' ').trim()];
  }

  if (system === 'nerve') {
    const core = lower.replace(/\bnerves?\b/i, '').replace(/\([ivx]+\)/i, '').trim();
    return [`nervus ${core}${sideMasc}`.replace(/\s+/g, ' ').trim()];
  }

  if (system === 'muscle') {
    if (lower.includes('aponeurosis')) return [`galea aponeurotica${sideFem}`];
    if (lower.includes('tendon') || lower.includes('ring') || lower.includes('trochlea')) {
      return [lower];
    }
    const core = lower.replace(/\bmuscles?\b/i, '').replace(/\bbucinator\b/i, 'buccinator').trim();
    return [`musculus ${core}${sideMasc}`.replace(/\s+/g, ' ').trim()];
  }

  if (system === 'gland') {
    const core = lower.replace(/\bglands?\b/i, '').trim();
    return [`glandula ${core}${sideFem}`.replace(/\s+/g, ' ').trim()];
  }

  if (system === 'sense') {
    const senseLat = {
      'cornea': `cornea${sideFem}`,
      'sclera': `sclera${sideFem}`,
      'iris': `iris${sideFem}`,
      'lens': `lens${sideFem}`,
      'retina': `retina${sideFem}`,
      'choroid': `choroidea${sideFem}`,
      'optic disc': `discus nervi optici${sideMasc}`,
      'conjunctiva': `tunica conjunctiva${sideFem}`,
      'vitreous body': `corpus vitreum${sideNeut}`,
      'aqueous humor': `humor aquosus${sideMasc}`,
      'aqueous humour': `humor aquosus${sideMasc}`,
      'anterior chamber of eyeball': `camera anterior bulbi${sideFem}`,
      'posterior chamber of eyeball': `camera posterior bulbi${sideFem}`,
      'anterior segment of eyeball': `segmentum anterius bulbi${sideNeut}`,
      'posterior segment of eyeball': `segmentum posterius bulbi${sideNeut}`,
      'ciliary body': `corpus ciliare${sideNeut}`,
      'ciliary body-curve': `corpus ciliare${sideNeut}`,
      'suspensory ligament of eyeball': `zonula ciliaris${sideFem}`,
      'eyeball': `bulbus oculi${sideMasc}`,
      'tympanic membrane': `membrana tympani${sideFem}`,
      'cochlea': `cochlea${sideFem}`,
      'vestibule': `vestibulum${sideNeut}`,
      'anterior semicircular canal': `canalis semicircularis anterior${sideMasc}`,
      'posterior semicircular canal': `canalis semicircularis posterior${sideMasc}`,
      'lateral semicircular canal': `canalis semicircularis lateralis${sideMasc}`,
      'auricle': `auricula${sideFem}`,
      'concha of auricle': `concha auriculae${sideFem}`,
      'lobule of auricle': `lobulus auriculae${sideMasc}`,
      'apex of auricle': `apex auriculae${sideMasc}`,
      'anterior notch of auricle': `incisura anterior auris${sideFem}`,
      'lacrimal gland': `glandula lacrimalis${sideFem}`,
      'lacrimal sac': `saccus lacrimalis${sideMasc}`,
      'lacrimal canaliculus': `canaliculus lacrimalis${sideMasc}`,
      'ampulla of lacrimal canaliculus': `ampulla canaliculi lacrimalis${sideFem}`,
      'nasolacrimal duct': `ductus nasolacrimalis${sideMasc}`
    };
    if (senseLat[lower]) return [senseLat[lower]];
    return [lower];
  }

  if (system === 'lymphatic') {
    const lymphLat = {
      'lateral common iliac nodes': 'nodi lymphatici iliaci communes laterales',
      'medial common iliac nodes': 'nodi lymphatici iliaci communes mediales',
      'intermediate common iliac nodes': 'nodi lymphatici iliaci communes intermedii',
      'subclavian trunk': 'truncus subclavius',
      'jugular trunk': 'truncus jugularis',
      'common iliac nodes': 'nodi lymphatici iliaci communes',
      'external iliac nodes': 'nodi lymphatici iliaci externi',
      'internal iliac nodes': 'nodi lymphatici iliaci interni',
      'spleen': 'splen (lien)',
      'thymus': 'thymus',
      'palatine tonsil': `tonsilla palatina${sideFem}`
    };
    if (lymphLat[lower]) return [lymphLat[lower]];
    if (/\bnodes\b/.test(lower)) {
      const adjLat = {
        lateral: 'laterales', medial: 'mediales', anterior: 'anteriores', posterior: 'posteriores',
        superior: 'superiores', inferior: 'inferiores', deep: 'profundi', superficial: 'superficiales',
        common: 'communes', external: 'externi', internal: 'interni', intermediate: 'intermedii',
        iliac: 'iliaci', cervical: 'cervicales', axillary: 'axillares', inguinal: 'inguinales',
        lumbar: 'lumbales', mesenteric: 'mesenterici', parotid: 'parotidei', facial: 'faciales',
        popliteal: 'poplitei', thoracic: 'thoracici', pelvic: 'pelvici', abdominal: 'abdominales'
      };
      const mods = lower.replace(/\blymph\b|\bnodes\b/g, '').trim().split(/\s+/).filter(Boolean);
      const latMods = [];
      for (const m of mods) {
        if (adjLat[m]) latMods.push(adjLat[m]);
        else { latMods.length = 0; break; }
      }
      if (latMods.length) return [`nodi lymphatici ${latMods.reverse().join(' ')}`];
      return [lower];
    }
    return [lower];
  }

  if (system === 'bone') {
    if (
      subtype === 'cartilage' ||
      /\b(of|cartilage|process|falx|tentorium|dura|leaflet|ligament|membrane)\b/i.test(lower) ||
      lower.split(/\s+/).length > 2
    ) {
      return [lower];
    }
    return [`os ${lower.replace(/\bbones?\b/i, '').trim()}${sideNeut}`.replace(/\s+/g, ' ').trim()];
  }

  return [lower];
}

function cleanGroupLabel(ancName) {
  return (ancName || '')
    .replace(/\.(g|l|r)$/i, '')
    .replace(/^\(|\)$/g, '')
    .trim();
}

function applyRussianSidePrefix(ruName, side) {
  if (!ruName || !side) return ruName;
  if (/(?:^|[\s,(—–-])(левый|левая|левое|левой|левого|слева|правый|правая|правое|правой|правого|справа)(?:$|[\s,).;:])/i.test(ruName)) {
    return ruName;
  }
  const core = ruName.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
  const firstWord = core.split(/\s+/)[0] || '';
  let gender = 'm';
  if (
    /(ая|яя)$/.test(firstWord) ||
    /\b(мышца|кость|артерия|вена|железа|сумка|связка|фасция|мембрана|перепонка|перегородка|головка|часть|пластинка|доля|пазуха|капсула|оболочка|борозда|ямка|вырезка|щель|дуга|ветвь|ость|линия|поверхность|граница|челюсть|раковина|лопатка|ключица|роговица|склера|радужка|сетчатка|конъюнктива|улитка|камера|ампула|зонула)\b/i.test(core)
  ) {
    gender = 'f';
  } else if (
    /(ое|ее)$/.test(firstWord) ||
    /\b(сухожилие|брюшко|кольцо|отверстие|тело|основание|ушко|крыло|колено|влагалище|сплетение|ядро|вещество|волокно|соединение|сочленение|пространство)\b/i.test(core)
  ) {
    gender = 'n';
  }
  const prefix = side === 'left'
    ? (gender === 'f' ? 'левая' : gender === 'n' ? 'левое' : 'левый')
    : (gender === 'f' ? 'правая' : gender === 'n' ? 'правое' : 'правый');
  return `${prefix} ${ruName.charAt(0).toLowerCase()}${ruName.slice(1)}`;
}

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

function inferArabicNameFromEn(displayBase, side, system, subtype) {
  const clean = String(displayBase || '').replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
  if (!clean) return '';

  const exactMap = {
    'facial vein': 'الوريد الوجهي',
    'facial artery': 'الشريان الوجهي',
    'angular vein': 'الوريد الزاوي',
    'angular artery': 'الشريان الزاوي',
    'lingual vein': 'الوريد اللساني',
    'lingual artery': 'الشريان اللساني',
    'maxillary vein': 'الوريد الفكي العلوي',
    'maxillary artery': 'الشريان الفكي العلوي',
    'retromandibular vein': 'الوريد خلف الفك السفلي',
    'superficial temporal vein': 'الوريد الصدغي السطحي',
    'superficial temporal artery': 'الشريان الصدغي السطحي',
    'external jugular vein': 'الوريد الوداجي الظاهر',
    'internal jugular vein': 'الوريد الوداجي الباطن',
    'anterior jugular vein': 'الوريد الوداجي الأمامي',
    'common carotid artery': 'الشريان السباتي المشترك',
    'external carotid artery': 'الشريان السباتي الظاهر',
    'internal carotid artery': 'الشريان السباتي الباطن',
    'vertebral artery': 'الشريان الفقري',
    'vertebral vein': 'الوريد الفقري',
    'subclavian artery': 'الشريان تحت الترقوة',
    'subclavian vein': 'الوريد تحت الترقوة',
    'brachiocephalic vein': 'الوريد العضدي الرأسي',
    'brachiocephalic trunk': 'الجذع العضدي الرأسي',
    'common iliac artery': 'الشريان الحرقفي المشترك',
    'common iliac vein': 'الوريد الحرقفي المشترك',
    'external iliac artery': 'الشريان الحرقفي الظاهر',
    'external iliac vein': 'الوريد الحرقفي الظاهر',
    'internal iliac artery': 'الشريان الحرقفي الباطن',
    'internal iliac vein': 'الوريد الحرقفي الباطن',
    'cornea': 'القرنية',
    'sclera': 'الصلبة',
    'iris': 'القزحية',
    'lens': 'العدسة',
    'retina': 'الشبكية',
    'choroid': 'المشيمية',
    'optic disc': 'قرص العصب البصري',
    'conjunctiva': 'الملتحمة',
    'vitreous body': 'الجسم الزجاجي',
    'aqueous humor': 'الخلط المائي',
    'aqueous humour': 'الخلط المائي',
    'anterior chamber of eyeball': 'الحجرة الأمامية لمقلة العين',
    'posterior chamber of eyeball': 'الحجرة الخلفية لمقلة العين',
    'anterior segment of eyeball': 'القسم الأمامي لمقلة العين',
    'posterior segment of eyeball': 'القسم الخلفي لمقلة العين',
    'ciliary body': 'الجسم الهدبي',
    'ciliary body-curve': 'الجسم الهدبي',
    'suspensory ligament of eyeball': 'الرباط المعلق لمقلة العين',
    'eyeball': 'مقلة العين',
    'pupil': 'الحدقة',
    'macula': 'اللطخة الصفراء',
    'tympanic membrane': 'غشاء الطبل',
    'cochlea': 'القوقعة',
    'vestibule': 'الدهليز',
    'anterior semicircular canal': 'القناة نصف الدائرية الأمامية',
    'posterior semicircular canal': 'القناة نصف الدائرية الخلفية',
    'lateral semicircular canal': 'القناة نصف الدائرية الوحشية',
    'auricle': 'صيوان الأذن',
    'concha of auricle': 'محارة الصيوان',
    'lobule of auricle': 'شحمة الأذن',
    'apex of auricle': 'قمة الصيوان',
    'anterior notch of auricle': 'الثلمة الأمامية للصيوان',
    'lacrimal gland': 'الغدة الدمعية',
    'lacrimal sac': 'كيس الدمع',
    'lacrimal canaliculus': 'القنية الدمعية',
    'ampulla of lacrimal canaliculus': 'مجل القنية الدمعية',
    'nasolacrimal duct': 'القناة الأنفية الدمعية',
    'lateral common iliac nodes': 'العقد اللمفاوية الحرقفية المشتركة الوحشية',
    'medial common iliac nodes': 'العقد اللمفاوية الحرقفية المشتركة الإنسية',
    'intermediate common iliac nodes': 'العقد اللمفاوية الحرقفية المشتركة المتوسطة',
    'superior thyroid artery': 'الشريان الدرقي العلوي',
    'superior thyroid vein': 'الوريد الدرقي العلوي',
    'middle thyroid vein': 'الوريد الدرقي الأوسط',
    'inferior thyroid artery': 'الشريان الدرقي السفلي',
    'inferior thyroid vein': 'الوريد الدرقي السفلي',
    'occipital artery': 'الشريان القذالي',
    'occipital vein': 'الوريد القذالي',
    'posterior auricular artery': 'الشريان الأذني الخلفي',
    'posterior auricular vein': 'الوريد الأذني الخلفي',
    'ascending pharyngeal artery': 'الشريان البلعومي الصاعد',
    'infraorbital artery': 'الشريان تحت الحجاج',
    'infraorbital vein': 'الوريد تحت الحجاج',
    'supraorbital artery': 'الشريان فوق الحجاج',
    'supraorbital vein': 'الوريد فوق الحجاج',
    'supratrochlear artery': 'الشريان فوق البكرة',
    'supratrochlear vein': 'الوريد فوق البكرة',
    'ophthalmic artery': 'الشريان العيني',
    'superior ophthalmic vein': 'الوريد العيني العلوي',
    'inferior ophthalmic vein': 'الوريد العيني السفلي',
    'middle meningeal artery': 'الشريان السحائي الأوسط',
    'inferior alveolar artery': 'الشريان السنخي السفلي',
    'inferior alveolar vein': 'الوريد السنخي السفلي',
    'inferior alveolar nerve': 'العصب السنخي السفلي',
    'mental artery': 'الشريان الذقني',
    'mental vein': 'الوريد الذقني',
    'mental nerve': 'العصب الذقني',
    'lingual nerve': 'العصب اللساني',
    'infraorbital nerve': 'العصب تحت الحجاج',
    'supraorbital nerve': 'العصب فوق الحجاج',
    'supratrochlear nerve': 'العصب فوق البكرة',
    'buccal nerve': 'العصب الشدقي',
    'buccal artery': 'الشريان الشدقي',
    'auriculotemporal nerve': 'العصب الأذني الصدغي',
    'greater occipital nerve': 'العصب القذالي الكبير',
    'lesser occipital nerve': 'العصب القذالي الصغير',
    'greater auricular nerve': 'العصب الأذني الكبير',
    'transverse cervical nerve': 'العصب العنقي المستعرض',
    'facial nerve': 'العصب الوجهي',
    'trigeminal nerve': 'العصب ثلاثي التوائم',
    'ophthalmic nerve': 'العصب العيني',
    'maxillary nerve': 'العصب الفكي العلوي',
    'mandibular nerve': 'العصب الفكي السفلي',
    'vagus nerve': 'العصب المبهم',
    'hypoglossal nerve': 'العصب تحت اللسان',
    'accessory nerve': 'العصب الإضافي',
    'glossopharyngeal nerve': 'العصب اللساني البلعومي',
    'transverse sinus': 'الجيب المستعرض',
    'sigmoid sinus': 'الجيب السيني',
    'superior sagittal sinus': 'الجيب السهمي العلوي',
    'inferior sagittal sinus': 'الجيب السهمي السفلي',
    'straight sinus': 'الجيب المستقيم',
    'cavernous sinus': 'الجيب الكهفي',
    'superior labial artery': 'الشريان الشفوي العلوي',
    'inferior labial artery': 'الشريان الشفوي السفلي',
    'superior labial vein': 'الوريد الشفوي العلوي',
    'inferior labial vein': 'الوريد الشفوي السفلي',
    'deep facial vein': 'الوريد الوجهي العميق',
    'submental artery': 'الشريان تحت الذقن',
    'submental vein': 'الوريد تحت الذقن',
    'transverse facial artery': 'الشريان الوجهي المستعرض',
    'transverse facial vein': 'الوريد الوجهي المستعرض',
    'anterior cerebral artery': 'الشريان المخي الأمامي',
    'middle cerebral artery': 'الشريان المخي الأوسط',
    'posterior cerebral artery': 'الشريان المخي الخلفي',
    'basilar artery': 'الشريان القاعدي',
    'nasal septal cartilage': 'غضروف الحاجز الأنفي',
    'lateral process of nasal septal cartilage': 'الناتئ الوحشي لغضروف الحاجز الأنفي',
    'major alar cartilage': 'الغضروف الجناحي الكبير',
    'falx cerebri': 'منجل المخ',
    'tentorium cerebelli': side ? (side === 'left' ? 'خيمة المخيخ اليسرى' : 'خيمة المخيخ اليمنى') : 'خيمة المخيخ',
    'nasopharynx': 'البلعوم الأنفي',
    'oropharynx': 'البلعوم الفموي',
    'laryngopharynx': 'البلعوم الحنجري',
    'mucosa of nasal cavity': 'مخاطية جوف الأنف',
    'gingiva': 'اللثة',
    'soft palate': 'الحنك الرخو',
    'tongue': 'اللسان',
    'uvula of palate': 'لهاة الحنك',
    'palatine tonsil': 'اللوزة الحنكية',
    'iliocostalis colli muscle': 'العضلة الحرقفية الضلعية الرقبية'
  };

  const baseExact = exactMap[clean];
  if (baseExact) return side ? applyArabicSidePrefix(baseExact, side) : baseExact;

  const nounMatch = clean.match(/^(.+?)\s+(artery|vein|nerve|sinus|branch|branches|duct|gland|muscle|bone|ligament|cartilage|plexus|ganglion|node|nodes)$/);
  if (!nounMatch) return '';

  const modPart = nounMatch[1].trim();
  const noun = nounMatch[2];
  const nounDict = {
    artery: ['الشريان', false],
    vein: ['الوريد', false],
    nerve: ['العصب', false],
    sinus: ['الجيب', false],
    branch: ['الفرع', false],
    branches: ['الفروع', true],
    duct: ['القناة', true],
    gland: ['الغدة', true],
    muscle: ['العضلة', true],
    bone: ['العظم', false],
    ligament: ['الرباط', false],
    cartilage: ['الغضروف', false],
    plexus: ['الضفيرة', true],
    ganglion: ['العقدة', true],
    node: ['العقدة اللمفاوية', true],
    nodes: ['العقد اللمفاوية', true]
  };
  const [nounAr, isFem] = nounDict[noun] || ['', false];
  const adjDict = {
    anterior: ['الأمامي', 'الأمامية'],
    posterior: ['الخلفي', 'الخلفية'],
    superior: ['العلوي', 'العليا'],
    inferior: ['السفلي', 'السفلى'],
    medial: ['الإنسي', 'الإنسية'],
    lateral: ['الوحشي', 'الوحشية'],
    internal: ['الباطن', 'الباطنة'],
    external: ['الظاهر', 'الظاهرة'],
    superficial: ['السطحي', 'السطحية'],
    deep: ['العميق', 'العميقة'],
    common: ['المشترك', 'المشتركة'],
    proper: ['المخصوص', 'المخصوصة'],
    middle: ['الأوسط', 'الوسطى'],
    transverse: ['المستعرض', 'المستعرضة'],
    ascending: ['الصاعد', 'الصاعدة'],
    descending: ['النازل', 'النازلة'],
    greater: ['الكبير', 'الكبيرة'],
    lesser: ['الصغير', 'الصغيرة'],
    long: ['الطويل', 'الطويلة'],
    short: ['القصير', 'القصيرة'],
    facial: ['الوجهي', 'الوجهية'],
    lingual: ['اللساني', 'اللسانية'],
    labial: ['الشفوي', 'الشفوية'],
    nasal: ['الأنفي', 'الأنفية'],
    buccal: ['الشدقي', 'الشدقية'],
    mental: ['الذقني', 'الذقنية'],
    angular: ['الزاوي', 'الزاوية'],
    maxillary: ['الفكي العلوي', 'الفكية العلوية'],
    mandibular: ['الفكي السفلي', 'الفكية السفلية'],
    temporal: ['الصدغي', 'الصدغية'],
    occipital: ['القذالي', 'القذالية'],
    frontal: ['الجبهي', 'الجبهية'],
    parietal: ['الجداري', 'الجدارية'],
    auricular: ['الأذني', 'الأذنية'],
    jugular: ['الوداجي', 'الوداجية'],
    carotid: ['السباتي', 'السباتية'],
    thyroid: ['الدرقي', 'الدرقية'],
    pharyngeal: ['البلعومي', 'البلعومية'],
    laryngeal: ['الحنجري', 'الحنجرية'],
    cervical: ['العنقي', 'العنقية'],
    vertebral: ['الفقري', 'الفقرية'],
    ophthalmic: ['العيني', 'العينية'],
    orbital: ['الحجاجي', 'الحجاجية'],
    infraorbital: ['تحت الحجاج', 'تحت الحجاج'],
    supraorbital: ['فوق الحجاج', 'فوق الحجاج'],
    supratrochlear: ['فوق البكرة', 'فوق البكرة'],
    submental: ['تحت الذقن', 'تحت الذقن'],
    submandibular: ['تحت الفك', 'تحت الفك'],
    sublingual: ['تحت اللسان', 'تحت اللسان'],
    subclavian: ['تحت الترقوة', 'تحت الترقوة'],
    meningeal: ['السحائي', 'السحائية'],
    cerebral: ['المخي', 'المخية'],
    cerebellar: ['المخيخي', 'المخيخية'],
    palatine: ['الحنكي', 'الحنكية'],
    alveolar: ['السنخي', 'السنخية'],
    retromandibular: ['خلف الفك السفلي', 'خلف الفك السفلي'],
    zygomatic: ['الوجني', 'الوجنية'],
    lacrimal: ['الدمعي', 'الدمعية'],
    ethmoidal: ['الغربالي', 'الغربالية'],
    sphenoidal: ['الوتدي', 'الوتدية'],
    sphenopalatine: ['الوتدي الحنكي', 'الوتدية الحنكية'],
    parotid: ['النكفي', 'النكفية'],
    mastoid: ['الخشائي', 'الخشائية'],
    styloid: ['الإبري', 'الإبرية'],
    pterygoid: ['الجناحي', 'الجناحية'],
    thoracic: ['الصدري', 'الصدرية'],
    brachial: ['العضدي', 'العضدية'],
    radial: ['الكعبري', 'الكعبرية'],
    ulnar: ['الزندي', 'الزندية'],
    femoral: ['الفخذي', 'الفخذية'],
    tibial: ['الظنبوبي', 'الظنبوبية'],
    fibular: ['الشظوي', 'الشظوية'],
    popliteal: ['المأبضي', 'المأبضية'],
    axillary: ['الإبطي', 'الإبطية'],
    iliac: ['الحرقفي', 'الحرقفية'],
    renal: ['الكلوي', 'الكلوية'],
    hepatic: ['الكبدي', 'الكبدية'],
    splenic: ['الطحالي', 'الطحالية'],
    gastric: ['المعدي', 'المعدية'],
    coronary: ['التاجي', 'التاجية'],
    pulmonary: ['الرئوي', 'الرئوية'],
    sagittal: ['السهمي', 'السهمية'],
    sigmoid: ['السيني', 'السينية'],
    cavernous: ['الكهفي', 'الكهفية']
  };
  const words = modPart.split(/\s+/);
  const translated = [];
  for (const w of words) {
    const entry = adjDict[w];
    if (!entry) return '';
    translated.push(isFem ? entry[1] : entry[0]);
  }
  const composed = `${nounAr} ${translated.reverse().join(' ')}`.trim();
  return side ? applyArabicSidePrefix(composed, side) : composed;
}

function inferRussianNameFromEn(displayBase, side) {
  const clean = String(displayBase || '').replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
  const exactRu = {
    'facial vein': 'лицевая вена',
    'facial artery': 'лицевая артерия',
    'angular vein': 'угловая вена',
    'angular artery': 'угловая артерия',
    'lingual vein': 'язычная вена',
    'lingual artery': 'язычная артерия',
    'maxillary vein': 'верхнечелюстная вена',
    'maxillary artery': 'верхнечелюстная артерия',
    'retromandibular vein': 'зачелюстная вена',
    'superficial temporal vein': 'поверхностная височная вена',
    'superficial temporal artery': 'поверхностная височная артерия',
    'external jugular vein': 'наружная ярёмная вена',
    'internal jugular vein': 'внутренняя ярёмная вена',
    'anterior jugular vein': 'передняя ярёмная вена',
    'common carotid artery': 'общая сонная артерия',
    'external carotid artery': 'наружная сонная артерия',
    'internal carotid artery': 'внутренняя сонная артерия',
    'deep facial vein': 'глубокая вена лица',
    'transverse facial vein': 'поперечная вена лица',
    'transverse facial artery': 'поперечная артерия лица',
    'superior labial vein': 'верхняя губная вена',
    'inferior labial vein': 'нижняя губная вена',
    'superior labial artery': 'верхняя губная артерия',
    'inferior labial artery': 'нижняя губная артерия',
    'submental vein': 'подподбородочная вена',
    'submental artery': 'подподбородочная артерия',
    'infraorbital vein': 'подглазничная вена',
    'infraorbital artery': 'подглазничная артерия',
    'supraorbital vein': 'надглазничная вена',
    'supraorbital artery': 'надглазничная артерия',
    'supratrochlear vein': 'надблоковая вена',
    'supratrochlear artery': 'надблоковая артерия',
    'occipital vein': 'затылочная вена',
    'occipital artery': 'затылочная артерия',
    'posterior auricular vein': 'задняя ушная вена',
    'posterior auricular artery': 'задняя ушная артерия',
    'subclavian vein': 'подключичная вена',
    'subclavian artery': 'подключичная артерия',
    'brachiocephalic vein': 'плечеголовная вена',
    'brachiocephalic trunk': 'плечеголовной ствол',
    'vertebral vein': 'позвоночная вена',
    'vertebral artery': 'позвоночная артерия',
    'common iliac vein': 'общая подвздошная вена',
    'common iliac artery': 'общая подвздошная артерия',
    'external iliac vein': 'наружная подвздошная вена',
    'external iliac artery': 'наружная подвздошная артерия',
    'internal iliac vein': 'внутренняя подвздошная вена',
    'internal iliac artery': 'внутренняя подвздошная артерия',
    'superior vena cava': 'верхняя полая вена',
    'inferior vena cava': 'нижняя полая вена',
    'cornea': 'роговица',
    'sclera': 'склера',
    'iris': 'радужка',
    'lens': 'хрусталик',
    'retina': 'сетчатка',
    'choroid': 'сосудистая оболочка глаза',
    'optic disc': 'диск зрительного нерва',
    'conjunctiva': 'конъюнктива',
    'vitreous body': 'стекловидное тело',
    'aqueous humor': 'водянистая влага',
    'aqueous humour': 'водянистая влага',
    'anterior chamber of eyeball': 'передняя камера глазного яблока',
    'posterior chamber of eyeball': 'задняя камера глазного яблока',
    'anterior segment of eyeball': 'передний сегмент глазного яблока',
    'posterior segment of eyeball': 'задний сегмент глазного яблока',
    'ciliary body': 'ресничное тело',
    'ciliary body-curve': 'ресничное тело',
    'suspensory ligament of eyeball': 'подвешивающая связка глазного яблока',
    'eyeball': 'глазное яблоко',
    'pupil': 'зрачок',
    'macula': 'жёлтое пятно',
    'tympanic membrane': 'барабанная перепонка',
    'cochlea': 'улитка',
    'vestibule': 'преддверие',
    'anterior semicircular canal': 'передний полукружный канал',
    'posterior semicircular canal': 'задний полукружный канал',
    'lateral semicircular canal': 'латеральный полукружный канал',
    'auricle': 'ушная раковина',
    'concha of auricle': 'раковина уха',
    'lobule of auricle': 'мочка уха',
    'apex of auricle': 'верхушка ушной раковины',
    'anterior notch of auricle': 'передняя вырезка ушной раковины',
    'lacrimal gland': 'слёзная железа',
    'lacrimal sac': 'слёзный мешок',
    'lacrimal canaliculus': 'слёзный каналец',
    'ampulla of lacrimal canaliculus': 'ампула слёзного канальца',
    'nasolacrimal duct': 'носослёзный проток',
    'lateral common iliac nodes': 'латеральные общие подвздошные лимфоузлы',
    'medial common iliac nodes': 'медиальные общие подвздошные лимфоузлы',
    'intermediate common iliac nodes': 'промежуточные общие подвздошные лимфоузлы',
    'nasal septal cartilage': 'хрящ перегородки носа',
    'lateral process of nasal septal cartilage': 'латеральный отросток хряща перегородки носа',
    'major alar cartilage': 'большой хрящ крыла носа',
    'falx cerebri': 'серп большого мозга',
    'tentorium cerebelli': 'намёт мозжечка',
    'nasopharynx': 'носоглотка',
    'oropharynx': 'ротоглотка',
    'laryngopharynx': 'гортаноглотка',
    'mucosa of nasal cavity': 'слизистая оболочка полости носа',
    'gingiva': 'десна',
    'soft palate': 'мягкое нёбо',
    'tongue': 'язык',
    'uvula of palate': 'нёбный язычок',
    'palatine tonsil': 'нёбная миндалина',
    'iliocostalis colli muscle': 'подвздошно-рёберная мышца шеи'
  };
  const base = exactRu[clean];
  if (!base) return '';
  return side ? applyRussianSidePrefix(base, side) : base;
}

const Z_ANATOMY_GROUP_RU = {
  'Abdominal lymph nodes': 'Брюшные лимфатические узлы',
  'Abdominal part of muscular system': 'Брюшной отдел мышечной системы',
  'Abdominopelvic cavity': 'Брюшно-тазовая полость',
  'Accessory ligaments': 'Добавочные связки',
  'Accessory visual structures': 'Вспомогательные структуры глаза',
  'Acromioclavicular joint': 'Акромиально-ключичный сустав',
  'Adductor hallucis': 'Мышца, приводящая большой палец стопы',
  'Amphiarthrosis': 'Полусустав (амфиартроз)',
  'Ankle joint': 'Голеностопный сустав',
  'Antebrachial region': 'Область предплечья',
  'Anterior cervical nodes': 'Передние шейные лимфоузлы',
  'Anterior compartment of arm': 'Переднее ложе плеча',
  'Anterior compartment of forearm': 'Переднее ложе предплечья',
  'Anterior compartment of leg': 'Переднее ложе голени',
  'Anterior compartment of thigh': 'Переднее ложе бедра',
  'Anterior funiculus': 'Передний канатик',
  'Anterior horn of spinal cord': 'Передний рог спинного мозга',
  'Anterior rami of lumbar nerves': 'Передние ветви поясничных нервов',
  'Anterior region of neck': 'Передняя область шеи',
  'Anterior region of thigh': 'Передняя область бедра',
  'Anterior region of thorax': 'Передняя область груди',
  'Anterior tarsal tendon sheaths': 'Передние синовиальные влагалища предплюсны',
  'Anterior teeth': 'Передние зубы',
  'Anterolateral fasciculus': 'Переднелатеральный пучок',
  'Aorta': 'Аорта',
  'Aortic bifurcation': 'Бифуркация аорты',
  'Aortic valve': 'Клапан аорты',
  'Appendicular skeleton': 'Добавочный скелет',
  'Arachnoid': 'Паутинная оболочка',
  'Arteries of heart': 'Артерии сердца',
  'Arteries of spinal cord': 'Артерии спинного мозга',
  'Articular capsule': 'Суставная капсула',
  'Articular cavity': 'Суставная полость',
  'Articular fibrocartilage': 'Суставной волокнистый хрящ',
  'Articular recess': 'Суставной карман',
  'Auditory ossicles': 'Слуховые косточки',
  'Auricular region': 'Ушная область',
  'Autonomic division of peripheral nervous system': 'Вегетативная часть периферической нервной системы',
  'Axial skeleton': 'Осевой скелет',
  'Axillary nodes': 'Подмышечные лимфатические узлы',
  'Ball and socket joint': 'Шаровидный сустав',
  'Basal forebrain': 'Базальный передний мозг',
  'Basilar part of pons': 'Базилярная часть моста',
  'Biceps brachii muscle': 'Двуглавая мышца плеча',
  'Bicondylar joint': 'Мыщелковый сустав',
  'Bones of cranium': 'Кости черепа',
  'Bones of foot': 'Кости стопы',
  'Bones of free part of lower limb': 'Кости свободной части нижней конечности',
  'Bones of free part of upper limb': 'Кости свободной части верхней конечности',
  'Bones of hand': 'Кости кисти',
  'Bones of lower limb': 'Кости нижней конечности',
  'Bones of pectoral girdle': 'Кости плечевого пояса',
  'Bones of pelvic girdle': 'Кости тазового пояса',
  'Bones of thorax': 'Кости грудной клетки',
  'Bones of upper limb': 'Кости верхней конечности',
  'Bones of vertebral column': 'Кости позвоночного столба',
  'Bony pelvis': 'Костный таз',
  'Brachial plexus': 'Плечевое сплетение',
  'Brachial region': 'Область плеча',
  'Brain': 'Головной мозг',
  'Brainstem': 'Ствол головного мозга',
  'Branches of anterior part of lumbar plexus': 'Ветви передней части поясничного сплетения',
  'Branches of hepatic portal vein': 'Ветви воротной вены печени',
  'Branches of lateral cord of brachial plexus': 'Ветви латерального пучка плечевого сплетения',
  'Branches of medial cord of brachial plexus': 'Ветви медиального пучка плечевого сплетения',
  'Branches of posterior cord of brachial plexus': 'Ветви заднего пучка плечевого сплетения',
  'Branches of posterior part of lumbar plexus': 'Ветви задней части поясничного сплетения',
  'Bronchi': 'Бронхи',
  'Bursae of head': 'Синовиальные сумки головы',
  'Bursae of lower limb': 'Синовиальные сумки нижней конечности',
  'Bursae of upper limb': 'Синовиальные сумки верхней конечности',
  'Cardiac veins': 'Вены сердца',
  'Carpal bones': 'Кости запястья',
  'Carpal region': 'Область запястья',
  'Carpal tendon sheaths': 'Синовиальные влагалища запястья',
  'Carpometacarpal joints': 'Запястно-пястные суставы',
  'Cartilages of ear': 'Хрящи уха',
  'Cartilaginous joints': 'Хрящевые соединения',
  'Cartilaginous joints of pelvic girdle': 'Хрящевые соединения тазового пояса',
  'Cartilaginous joints of sternum': 'Хрящевые соединения грудины',
  'Cartilaginous joints of thorax': 'Хрящевые соединения грудной клетки',
  'Cartilaginous joints of vertebral column': 'Хрящевые соединения позвоночного столба',
  'Cavity of bony thorax': 'Полость грудной клетки',
  'Central mesencephalic structures': 'Центральные структуры среднего мозга',
  'Central nervous system': 'Центральная нервная система',
  'Central structures of spinal cord': 'Центральные структуры спинного мозга',
  'Cerebellar peduncles': 'Ножки мозжечка',
  'Cerebellum': 'Мозжечок',
  'Cerebral arterial circle': 'Артериальный круг большого мозга (Виллизиев круг)',
  'Cerebral hemisphere': 'Полушарие головного мозга',
  'Cerebral peduncle': 'Ножка мозга',
  'Cerebrum': 'Большой мозг',
  'Cervical bursae': 'Шейные синовиальные сумки',
  'Cervical fasciae': 'Фасции шеи',
  'Cervical nerves': 'Шейные нервы',
  'Cervical part of muscular system': 'Шейный отдел мышечной системы',
  'Cervical plexus': 'Шейное сплетение',
  'Cervical vertebrae': 'Шейные позвонки',
  'Colon': 'Ободочная кишка',
  'Commissural fibres of telencephalon': 'Комиссуральные волокна конечного мозга',
  'Common iliac nodes': 'Общие подвздошные лимфоузлы',
  'Complex joint': 'Сложный сустав',
  'Confluence of sinuses': 'Сток синусов',
  'Corpus striatum': 'Полосатое тело',
  'Costal arch': 'Рёберная дуга',
  'Costal cartilages': 'Рёберные хрящи',
  'Costochondral joints': 'Рёберно-хрящевые суставы',
  'Costotransverse joint': 'Рёберно-поперечный сустав',
  'Costovertebral joints': 'Рёберно-позвоночные суставы',
  'Cranial dura': 'Твёрдая мозговая оболочка черепа',
  'Cranial fibrous joints': 'Фиброзные соединения черепа',
  'Cranial nerves': 'Черепные нервы',
  'Cranial part of muscular system': 'Краниальный отдел мышечной системы',
  'Cranial pia': 'Мягкая мозговая оболочка черепа',
  'Cranial syndesmoses': 'Синдесмозы черепа',
  'Cranial veins': 'Вены черепа',
  'Craniosacral part of autonomic division': 'Краниосакральный (парасимпатический) отдел ВНС',
  'Cranium': 'Череп',
  'Crico-arytenoid joint': 'Перстнечерпаловидный сустав',
  'Cricothyroid joint': 'Перстнещитовидный сустав',
  'Cubital region': 'Локтевая область',
  'Cylindrical joints': 'Цилиндрические суставы',
  'Deep anterior cervical nodes': 'Глубокие передние шейные лимфоузлы',
  'Deep gluteal muscles': 'Глубокие ягодичные мышцы',
  'Deep inguinal nodes': 'Глубокие паховые лимфоузлы',
  'Deep parotid nodes': 'Глубокие околоушные лимфоузлы',
  'Deep part of anterior compartment of forearm': 'Глубокий слой переднего ложа предплечья',
  'Deep part of posterior compartment of forearm': 'Глубокий слой заднего ложа предплечья',
  'Deep part of posterior compartment of leg': 'Глубокий слой заднего ложа голени',
  'Deltoid muscle': 'Дельтовидная мышца',
  'Denticulate suture': 'Зубчатый шов',
  'Diarthrosis': 'Диартроз (синовиальный сустав)',
  'Diencephalon': 'Промежуточный мозг',
  'Digastric muscle': 'Двубрюшная мышца',
  'Digestive canal': 'Пищеварительный канал',
  'Digestive system': 'Пищеварительная система',
  'Distal radio-ulnar joint': 'Дистальный лучелоктевой сустав',
  'Dorsal carpal tendon sheaths': 'Тыльные синовиальные влагалища запястья',
  'Dorsal part of muscular system': 'Дорсальный отдел мышечной системы',
  'Dorsal striatum': 'Дорсальный стриатум',
  'Dura': 'Твёрдая мозговая оболочка',
  'Dural venous sinuses': 'Венозные синусы твёрдой мозговой оболочки',
  'Ear': 'Ухо',
  'Elbow joint': 'Локтевой сустав',
  'Ellipsoid joint': 'Эллипсоидный сустав',
  'Endo-abdominal fascia': 'Внутрибрюшная фасция',
  'Endocrine glands': 'Эндокринные железы',
  'Epaxial muscles': 'Эпаксиальные мышцы',
  'Ependyma': 'Эпендима',
  'Epicranius muscle': 'Надчерепная мышца',
  'Erector spinae': 'Мышца, выпрямляющая позвоночник',
  'External ear': 'Наружное ухо',
  'External iliac nodes': 'Наружные подвздошные лимфоузлы',
  'Extracranial bones of head': 'Внечерепные кости головы',
  'Extrahepatic bile ducts': 'Внепечёночные жёлчные протоки',
  'Extra-ocular muscles': 'Глазодвигательные мышцы',
  'Extrinsic auricular muscles': 'Наружные ушные мышцы',
  'Eye': 'Глаз',
  'Eyeball': 'Глазное яблоко',
  'Facial bones': 'Лицевые кости',
  'Facial muscles': 'Мимические мышцы',
  'Facial nodes': 'Лицевые лимфоузлы',
  'False ribs': 'Ложные рёбра',
  'Fasciae': 'Фасции',
  'Fasciae of abdomen': 'Фасции живота',
  'Fasciae of head': 'Фасции головы',
  'Fasciae of lower limb': 'Фасции нижней конечности',
  'Fasciae of thorax': 'Фасции груди',
  'Fasciae of upper limb': 'Фасции верхней конечности',
  'Fauces': 'Зев',
  'Femoral region': 'Бедренная область',
  'Fibro-elastic membrane of larynx': 'Фиброзно-эластическая мембрана гортани',
  'Fibrous joints': 'Фиброзные соединения',
  'Fibrous joints of free lower limb': 'Фиброзные соединения свободной нижней конечности',
  'Fibrous joints of free upper limb': 'Фиброзные соединения свободной верхней конечности',
  'Fibrous joints of larynx': 'Фиброзные соединения гортани',
  'Fibrous joints of pectoral girdle': 'Фиброзные соединения плечевого пояса',
  'Fibrous joints of pelvic girdle': 'Фиброзные соединения тазового пояса',
  'Fibrous joints of thorax': 'Фиброзные соединения грудной клетки',
  'Fibrous joints of vertebral column': 'Фиброзные соединения позвоночного столба',
  'Fibular tarsal tendon sheaths': 'Малоберцовые синовиальные влагалища предплюсны',
  'Flexor hallucis brevis': 'Короткий сгибатель большого пальца стопы',
  'Floating ribs': 'Колеблющиеся рёбра',
  'Frontal lobe': 'Лобная доля',
  'Ganglia': 'Ганглии (нервные узлы)',
  'General terms': 'Общие термины',
  'Genital systems': 'Половые системы',
  'Glenohumeral joint': 'Плечевой сустав',
  'Gluteal nodes': 'Ягодичные лимфоузлы',
  'Gluteal region': 'Ягодичная область',
  'Gomphosis': 'Вколачивание (гомфоз)',
  'Greater pelvis': 'Большой таз',
  'Grey matter': 'Серое вещество',
  'Grey matter of pontine tegmentum': 'Серое вещество покрышки моста',
  'Grey matter of spinal cord': 'Серое вещество спинного мозга',
  'Grey matter of tegmentum of midbrain': 'Серое вещество покрышки среднего мозга',
  'Hairs': 'Волосы',
  'Heart': 'Сердце',
  'Hepatic nodes': 'Печёночные лимфоузлы',
  'Hepatic portal vein': 'Воротная вена печени',
  'Hip joint': 'Тазобедренный сустав',
  'Humeroradial joint': 'Плечелучевой сустав',
  'Humero-ulnar joint': 'Плечелоктевой сустав',
  'Hypaxial muscles of back': 'Гипаксиальные мышцы спины',
  'Hypophysis': 'Гипофиз',
  'Iliocostalis muscles': 'Подвздошно-рёберные мышцы',
  'Iliopsoas muscle': 'Подвздошно-поясничная мышца',
  'Inferior deep lateral cervical nodes': 'Нижние глубокие латеральные шейные лимфоузлы',
  'Inferior lobar artery of left lung': 'Нижняя долевая артерия левого лёгкого',
  'Inferior mesenteric nodes': 'Нижние брыжеечные лимфоузлы',
  'Inferior thoracic aperture': 'Нижняя апертура грудной клетки',
  'Infraclavicular part of brachial plexus': 'Подключичная часть плечевого сплетения',
  'Infrahyoid muscles': 'Подподъязычные мышцы',
  'Infrahyoid nodes': 'Подподъязычные лимфоузлы',
  'Infrahyoid region': 'Подподъязычная область',
  'Infrasternal angle': 'Подгрудинный угол',
  'Inguinal nodes': 'Паховые лимфоузлы',
  'Insula': 'Островок',
  'Intercarpal joints': 'Межзапястные суставы',
  'Interchondral joints': 'Межхрящевые суставы',
  'Intercostal space': 'Межреберье',
  'Interlobar sulci': 'Междолевые борозды',
  'Intermediate zone of spinal cord': 'Промежуточная зона спинного мозга',
  'Intermetacarpal joints': 'Межпястные суставы',
  'Intermetatarsal joints': 'Межплюсневые суставы',
  'Internal ear': 'Внутреннее ухо',
  'Internal iliac nodes': 'Внутренние подвздошные лимфоузлы',
  'Interosseous ligament': 'Межкостная связка',
  'Interosseous membrane': 'Межкостная мембрана',
  'Interphalangeal joints of foot': 'Межфаланговые суставы стопы',
  'Interphalangeal joints of hand': 'Межфаланговые суставы кисти',
  'Interspinales muscles': 'Межостистые мышцы',
  'Intertarsal joints': 'Межпредплюсневые суставы',
  'Intertransversarii muscles': 'Межпоперечные мышцы',
  'Intervertebral symphysis': 'Межпозвоночный симфиз',
  'Intrinsic auricular muscles': 'Собственные ушные мышцы',
  'Joint of head of rib': 'Сустав головки ребра',
  'Joints': 'Суставы и соединения',
  'Joints of auditory ossicles': 'Суставы слуховых косточек',
  'Joints of foot': 'Суставы стопы',
  'Joints of free lower limb': 'Суставы свободной нижней конечности',
  'Joints of free upper limb': 'Суставы свободной верхней конечности',
  'Joints of hand': 'Суставы кисти',
  'Joints of lower limb': 'Суставы нижней конечности',
  'Joints of pectoral girdle': 'Суставы плечевого пояса',
  'Joints of pelvic girdle': 'Суставы тазового пояса',
  'Joints of skull': 'Соединения черепа',
  'Joints of upper limb': 'Суставы верхней конечности',
  'Joints of vertebral column': 'Соединения позвоночного столба',
  'Knee joint': 'Коленный сустав',
  'Knee region': 'Область колена',
  'Lacrimal apparatus': 'Слёзный аппарат',
  'Large intestine': 'Толстая кишка',
  'Laryngeal cartilages': 'Хрящи гортани',
  'Laryngeal joints': 'Суставы гортани',
  'Laryngeal muscles': 'Мышцы гортани',
  'Larynx': 'Гортань',
  'Lateral atlanto-axial joint': 'Латеральный атлантоосевой сустав',
  'Lateral cervical nodes': 'Латеральные шейные лимфоузлы',
  'Lateral collateral ligament of ankle': 'Латеральная коллатеральная связка голеностопного сустава',
  'Lateral compartment of leg': 'Латеральное ложе голени',
  'Lateral funiculus': 'Латеральный канатик',
  'Lateral region of neck': 'Латеральная область шеи',
  'Left atrioventricular valve': 'Левый предсердно-желудочковый (митральный) клапан',
  'Left lumbar nodes': 'Левые поясничные лимфоузлы',
  'Left lung': 'Левое лёгкое',
  'Leg region': 'Область голени',
  'Leptomeninges': 'Мягкие мозговые оболочки (лептоменинкс)',
  'Lesser pelvis': 'Малый таз',
  'Levator ani': 'Мышца, поднимающая задний проход',
  'Levatores costarum': 'Мышцы, поднимающие рёбра',
  'Ligaments of epiglottis': 'Связки надгортанника',
  'Limbic lobe': 'Лимбическая доля',
  'Limbous suture': 'Чешуйчатый (лимбовый) шов',
  'Linea terminalis': 'Пограничная линия таза',
  'Longissimus muscles': 'Длиннейшие мышцы',
  'Longitudinal planes': 'Продольные плоскости',
  'Lumbar nerves': 'Поясничные нервы',
  'Lumbar plexus': 'Поясничное сплетение',
  'Lumbar vertebrae': 'Поясничные позвонки',
  'Lumbosacral plexus': 'Пояснично-крестцовое сплетение',
  'Lumbosacral symphysis': 'Пояснично-крестцовый симфиз',
  'Lungs': 'Лёгкие',
  'Lymph nodes': 'Лимфатические узлы',
  'Lymph nodes of head': 'Лимфатические узлы головы',
  'Lymph nodes of lower limb': 'Лимфатические узлы нижней конечности',
  'Lymph nodes of neck': 'Лимфатические узлы шеи',
  'Lymph nodes of upper limb': 'Лимфатические узлы верхней конечности',
  'Lymphoid organs': 'Лимфоидные органы',
  'Major salivary glands': 'Крупные слюнные железы',
  'Male external genitalia': 'Наружные мужские половые органы',
  'Male genital system': 'Мужская половая система',
  'Male internal genitalia': 'Внутренние мужские половые органы',
  'Mandibular nerve': 'Нижнечелюстной нерв',
  'Masticatory muscles': 'Жевательные мышцы',
  'Medial collateral ligament of ankle': 'Медиальная (дельтовидная) связка голеностопного сустава',
  'Medial compartment of thigh': 'Медиальное ложе бедра',
  'Median atlanto-axial joint': 'Срединный атлантоосевой сустав',
  'Mediastinal lymph nodes': 'Лимфатические узлы средостения',
  'Meninges': 'Мозговые оболочки',
  'Metacarpal bones': 'Пястные кости',
  'Metacarpophalangeal joints': 'Пястно-фаланговые суставы',
  'Metatarsal bones': 'Плюсневые кости',
  'Metatarsophalangeal joints': 'Плюснефаланговые суставы',
  'Midbrain': 'Средний мозг',
  'Middle ear': 'Среднее ухо',
  'Mouth': 'Полость рта',
  'Movements': 'Движения',
  'Multifidus muscles': 'Многораздельные мышцы',
  'Muscles': 'Мышцы',
  'Muscles of abdomen': 'Мышцы живота',
  'Muscles of auditory ossicles': 'Мышцы слуховых косточек',
  'Muscles of back': 'Мышцы спины',
  'Muscles of foot': 'Мышцы стопы',
  'Muscles of hand': 'Мышцы кисти',
  'Muscles of head': 'Мышцы головы',
  'Muscles of lower limb': 'Мышцы нижней конечности',
  'Muscles of neck': 'Мышцы шеи',
  'Muscles of pelvis': 'Мышцы таза',
  'Muscles of soft palate': 'Мышцы мягкого нёба',
  'Muscles of thorax': 'Мышцы груди',
  'Muscles of tongue': 'Мышцы языка',
  'Muscles of upper limb': 'Мышцы верхней конечности',
  'Muscular system of lower limb': 'Мышечная система нижней конечности',
  'Muscular system of upper limb': 'Мышечная система верхней конечности',
  'Nasal cartilages': 'Хрящи носа',
  'Neurocranium': 'Мозговой череп',
  'Nose': 'Нос',
  'Occipital lobe': 'Затылочная доля',
  'Oculomotor complex': 'Глазодвигательный комплекс',
  'Orbital veins': 'Вены глазницы',
  'Palate': 'Нёбо',
  'Palmar carpal tendon sheaths': 'Ладонные синовиальные влагалища запястья',
  'Pancreatic nodes': 'Панкреатические лимфоузлы',
  'Pancreaticoduodenal nodes': 'Панкреатодуоденальные лимфоузлы',
  'Paranasal sinuses': 'Околоносовые пазухи',
  'Parathyroid glands': 'Околощитовидные железы',
  'Paravesical nodes': 'Околопузырные лимфоузлы',
  'Parietal abdominal lymph nodes': 'Париетальные брюшные лимфоузлы',
  'Parietal lobe': 'Теменная доля',
  'Parietal pelvic lymph nodes': 'Париетальные тазовые лимфоузлы',
  'Parietal thoracic lymph nodes': 'Париетальные грудные лимфоузлы',
  'Pectoral girdle': 'Плечевой пояс',
  'Pectoralis major muscle': 'Большая грудная мышца',
  'Pelvic cavity': 'Полость таза',
  'Pelvic diaphragm': 'Диафрагма таза',
  'Pelvic girdle': 'Тазовый пояс',
  'Pelvic inlet': 'Вход в малый таз',
  'Pelvic lymph nodes': 'Тазовые лимфатические узлы',
  'Pelvic outlet': 'Выход из малого таза',
  'Pelvic part of muscular system': 'Тазовый отдел мышечной системы',
  'Penis': 'Половой член',
  'Perineal muscles': 'Мышцы промежности',
  'Peritoneal cavity': 'Брюшинная полость',
  'Peritoneal structures': 'Брюшинные структуры',
  'Peritoneum': 'Брюшина',
  'Phalanges of foot': 'Фаланги стопы',
  'Phalanges of hand': 'Фаланги кисти',
  'Pharyngeal lymphoid ring': 'Глоточное лимфоидное кольцо',
  'Pharyngeal muscles': 'Мышцы глотки',
  'Pharynx': 'Глотка',
  'Pia': 'Мягкая мозговая оболочка',
  'Plane joint': 'Плоский сустав',
  'Plane suture': 'Плоский шов',
  'Popliteal nodes': 'Подколенные лимфоузлы',
  'Posterior compartment of arm': 'Заднее ложе плеча',
  'Posterior compartment of forearm': 'Заднее ложе предплечья',
  'Posterior compartment of leg': 'Заднее ложе голени',
  'Posterior compartment of thigh': 'Заднее ложе бедра',
  'Posterior funiculus': 'Задний канатик',
  'Posterior horn of spinal cord': 'Задний рог спинного мозга',
  'Posterior rami of lumbar nerves': 'Задние ветви поясничных нервов',
  'Posterior region of ankle': 'Задняя область голеностопного сустава',
  'Posterior region of knee': 'Задняя область колена (подколенная)',
  'Posterior teeth': 'Задние зубы',
  'Primary lymphoid organs': 'Первичные лимфоидные органы',
  'Projection fibres of telencephalon': 'Проекционные волокна конечного мозга',
  'Proximal radio-ulnar joint': 'Проксимальный лучелоктевой сустав',
  'Pubic arch': 'Лобковая дуга',
  'Pulmonary arteries': 'Лёгочные артерии',
  'Pulmonary lymph nodes': 'Лёгочные лимфатические узлы',
  'Pulmonary valve': 'Клапан лёгочного ствола',
  'Pulmonary veins': 'Лёгочные вены',
  'Pyloric nodes': 'Пилорические лимфоузлы',
  'Radiocarpal joint': 'Лучезапястный сустав',
  'Radio-ulnar syndesmoses': 'Лучелоктевой синдесмоз',
  'Reference lines': 'Опорные линии',
  'Reference planes': 'Опорные плоскости',
  'Regions of abdomen': 'Области живота',
  'Regions of back': 'Области спины',
  'Regions of digits of foot': 'Области пальцев стопы',
  'Regions of digits of hand': 'Области пальцев кисти',
  'Regions of epicranium': 'Области свода черепа',
  'Regions of face': 'Области лица',
  'Regions of foot': 'Области стопы',
  'Regions of hand': 'Области кисти',
  'Regions of head': 'Области головы',
  'Regions of human body': 'Области тела человека',
  'Regions of lower limb': 'Области нижней конечности',
  'Regions of neck': 'Области шеи',
  'Regions of perineum': 'Области промежности',
  'Regions of thorax': 'Области грудной клетки',
  'Regions of upper limb': 'Области верхней конечности',
  'Respiratory system': 'Дыхательная система',
  'Reticular formation': 'Ретикулярная формация',
  'Ribs': 'Рёбра',
  'Right atrioventricular valve': 'Правый предсердно-желудочковый (трёхстворчатый) клапан',
  'Right lumbar nodes': 'Правые поясничные лимфоузлы',
  'Right lung': 'Правое лёгкое',
  'Root of aorta': 'Корень аорты',
  'Root of pulmonary trunk': 'Корень лёгочного ствола',
  'Roots of nerves': 'Корешки нервов',
  'Rotator cuff muscles': 'Мышцы вращательной манжеты плеча',
  'Rotatores': 'Мышцы-вращатели',
  'Sacral plexus': 'Крестцовое сплетение',
  'Sacrococcygeal joint': 'Крестцово-копчиковый сустав',
  'Sacro-iliac joint': 'Крестцово-подвздошный сустав',
  'Saddle joint': 'Седловидный сустав',
  'Sagittal planes': 'Сагиттальные плоскости',
  'Salivary glands': 'Слюнные железы',
  'Scapulohumeral muscles': 'Плечелопаточные мышцы',
  'Schindylesis': 'Схиндилез',
  'Secondary lymphoid organs': 'Вторичные лимфоидные органы',
  'Semispinalis muscles': 'Полуостистые мышцы',
  'Sense organs': 'Органы чувств',
  'Serrate suture': 'Зубчатый шов',
  'Simple joint': 'Простой сустав',
  'Skeleton of free lower limb': 'Скелет свободной нижней конечности',
  'Skeleton of free upper limb': 'Скелет свободной верхней конечности',
  'Skeleton of lower limbs': 'Скелет нижних конечностей',
  'Skeleton of upper limbs': 'Скелет верхних конечностей',
  'Small intestine': 'Тонкая кишка',
  'Spinal cord': 'Спинной мозг',
  'Spinal nerves': 'Спинномозговые нервы',
  'Spinalis muscles': 'Остистые мышцы',
  'Spinotransversales muscles': 'Остисто-поперечные мышцы',
  'Splenius muscles': 'Ременные мышцы',
  'Sternochondral joints': 'Грудино-рёберные суставы',
  'Sternochondral synchondrosis of first rib': 'Грудино-рёберный синхондроз первого ребра',
  'Sternoclavicular joint': 'Грудино-ключичный сустав',
  'Sternocleidomastoid region': 'Грудино-ключично-сосцевидная область',
  'Sternum': 'Грудина',
  'Suboccipital muscles': 'Подзатылочные мышцы',
  'Subpubic angle': 'Подлобковый угол',
  'Superficial gluteal muscles': 'Поверхностные ягодичные мышцы',
  'Superficial inguinal nodes': 'Поверхностные паховые лимфоузлы',
  'Superficial muscles of head': 'Поверхностные мышцы головы',
  'Superficial part of anterior compartment of forearm': 'Поверхностный слой переднего ложа предплечья',
  'Superficial part of posterior compartment of forearm': 'Поверхностный слой заднего ложа предплечья',
  'Superficial part of posterior compartment of leg': 'Поверхностный слой заднего ложа голени',
  'Superior deep lateral nodes': 'Верхние глубокие латеральные лимфоузлы',
  'Superior lobar artery of left lung': 'Верхняя долевая артерия левого лёгкого',
  'Superior mesenteric nodes': 'Верхние брыжеечные лимфоузлы',
  'Superior thoracic aperture': 'Верхняя апертура грудной клетки',
  'Superior tibiofibular joint': 'Проксимальный межберцовый сустав',
  'Supraclavicular branches of brachial plexus': 'Надключичные ветви плечевого сплетения',
  'Supraclavicular part of brachial plexus': 'Надключичная часть плечевого сплетения',
  'Suprahyoid muscles': 'Надподъязычные мышцы',
  'Suprahyoid region': 'Надподъязычная область',
  'Sutures': 'Швы черепа',
  'Symphysis': 'Симфиз',
  'Synarthrosis': 'Синартроз',
  'Synchondroses': 'Синхондрозы',
  'Syndesmoses': 'Синдесмозы',
  'Synostosis': 'Синостоз',
  'Synovial bursae': 'Синовиальные сумки',
  'Synovial joint': 'Синовиальный сустав',
  'Synovial joints of free lower limb': 'Синовиальные суставы свободной нижней конечности',
  'Synovial joints of free upper limb': 'Синовиальные суставы свободной верхней конечности',
  'Synovial joints of larynx': 'Синовиальные суставы гортани',
  'Synovial joints of pectoral girdle': 'Синовиальные суставы плечевого пояса',
  'Synovial joints of pelvic girdle': 'Синовиальные суставы тазового пояса',
  'Synovial joints of thorax': 'Синовиальные суставы грудной клетки',
  'Synovial joints of vertebral column': 'Синовиальные суставы позвоночного столба',
  'Taeniae coli': 'Ленты ободочной кишки',
  'Talocrural region': 'Голеностопная область',
  'Tarsal bones': 'Кости предплюсны',
  'Tarsometatarsal joints': 'Предплюсне-плюсневые суставы',
  'Tectum of midbrain': 'Крыша среднего мозга',
  'Teeth': 'Зубы',
  'Tegmentum of midbrain': 'Покрышка среднего мозга',
  'Tegmentum of pons': 'Покрышка моста',
  'Telencephalon': 'Конечный мозг',
  'Temporal lobe': 'Височная доля',
  'Temporomandibular joint': 'Височно-нижнечелюстной сустав',
  'Tendon sheaths': 'Синовиальные влагалища сухожилий',
  'Tendon sheaths of digits of hand': 'Синовиальные влагалища пальцев кисти',
  'Tendon sheaths of lower limb': 'Синовиальные влагалища нижней конечности',
  'Tendon sheaths of toes': 'Синовиальные влагалища пальцев стопы',
  'Tendon sheaths of upper limb': 'Синовиальные влагалища верхней конечности',
  'Thoracic cavity': 'Грудная полость',
  'Thoracic joints': 'Суставы грудной клетки',
  'Thoracic lymph nodes': 'Грудные лимфатические узлы',
  'Thoracic nerves': 'Грудные нервы',
  'Thoracic part of muscular system': 'Грудной отдел мышечной системы',
  'Thoracic skeleton': 'Скелет грудной клетки',
  'Thoracic vertebrae': 'Грудные позвонки',
  'Thoracolumbar fascia': 'Грудопоясничная фасция',
  'Thoracolumbar part of autonomic division': 'Тораколюмбальный (симпатический) отдел ВНС',
  'Thymus': 'Тимус (вилочковая железа)',
  'Thyrohyoid membrane': 'Щитоподъязычная мембрана',
  'Tibial tarsal tendon sheaths': 'Большеберцовые синовиальные влагалища предплюсны',
  'Tibiofibular syndesmosis': 'Межберцовый синдесмоз',
  'Tracheobronchial tree': 'Трахеобронхиальное дерево',
  'Transversospinal muscles': 'Поперечно-остистые мышцы',
  'Trapezius muscle': 'Трапециевидная мышца',
  'Tributaries of hepatic portal vein': 'Притоки воротной вены печени',
  'Triceps brachii muscle': 'Трёхглавая мышца плеча',
  'True ribs': 'Истинные рёбра',
  'Uncovertebral joints': 'Унковертебральные суставы',
  'Union of brachiocephalic veins': 'Слияние плечеголовных вен',
  'Urinary system': 'Мочевыделительная система',
  'Valvular complex of heart': 'Клапанный аппарат сердца',
  'Vertebral column': 'Позвоночный столб',
  'Visceral abdominal lymph nodes': 'Висцеральные брюшные лимфоузлы',
  'Visceral fasciae of abdominopelvic cavity': 'Висцеральные фасции брюшно-тазовой полости',
  'Visceral part of autonomic division': 'Висцеральная часть вегетативной нервной системы',
  'Visceral pelvic lymph nodes': 'Висцеральные тазовые лимфоузлы',
  'Viscerocranium': 'Лицевой череп',
  'Walls of lateral ventricle': 'Стенки бокового желудочка',
  'White matter': 'Белое вещество',
  'White matter of diencephalon': 'Белое вещество промежуточного мозга',
  'White matter of spinal cord': 'Белое вещество спинного мозга',
  'Zygapophysial joints': 'Дугоотростчатые (фасеточные) суставы'
};

const Z_ANATOMY_GROUP_AR = {
  'Abdominal lymph nodes': 'العقد اللمفاوية البطنية',
  'Abdominal part of muscular system': 'الجزء البطني للجهاز العضلي',
  'Abdominopelvic cavity': 'التجويف البطني الحوضي',
  'Accessory ligaments': 'الأربطة الإضافية',
  'Accessory visual structures': 'البنى البصرية الملحقة',
  'Acromioclavicular joint': 'المفصل الأخرمي الترقوي',
  'Adductor hallucis': 'العضلة المقرّبة لإبهام القدم',
  'Amphiarthrosis': 'المفصل نصف المتحرك (أمفيارثروس)',
  'Ankle joint': 'مفصل الكاحل',
  'Antebrachial region': 'منطقة الساعد',
  'Anterior cervical nodes': 'العقد العنقية الأمامية',
  'Anterior compartment of arm': 'الحجرة الأمامية للعضد',
  'Anterior compartment of forearm': 'الحجرة الأمامية للساعد',
  'Anterior compartment of leg': 'الحجرة الأمامية للساق',
  'Anterior compartment of thigh': 'الحجرة الأمامية للفخذ',
  'Anterior funiculus': 'الحبل الأمامي',
  'Anterior horn of spinal cord': 'القرن الأمامي للنخاع الشوكي',
  'Anterior rami of lumbar nerves': 'الفروع الأمامية للأعصاب القطنية',
  'Anterior region of neck': 'المنطقة الأمامية للعنق',
  'Anterior region of thigh': 'المنطقة الأمامية للفخذ',
  'Anterior region of thorax': 'المنطقة الأمامية للصدر',
  'Anterior tarsal tendon sheaths': 'أغماد أوتار الكاحل الأمامية',
  'Anterior teeth': 'الأسنان الأمامية',
  'Anterolateral fasciculus': 'الحزمة الأمامية الوحشية',
  'Aorta': 'الأبهر',
  'Aortic bifurcation': 'تفرّع الأبهر',
  'Aortic valve': 'الصمام الأبهري',
  'Appendicular skeleton': 'الهيكل الطرفي',
  'Arachnoid': 'الأم العنكبوتية',
  'Arteries of heart': 'شرايين القلب',
  'Arteries of spinal cord': 'شرايين النخاع الشوكي',
  'Articular capsule': 'المحفظة المفصلية',
  'Articular cavity': 'التجويف المفصلي',
  'Articular fibrocartilage': 'الغضروف الليفي المفصلي',
  'Articular recess': 'الردب المفصلي',
  'Auditory ossicles': 'عظيمات السمع',
  'Auricular region': 'منطقة الأذن',
  'Autonomic division of peripheral nervous system': 'القسم الذاتي للجهاز العصبي المحيطي',
  'Axial skeleton': 'الهيكل المحوري',
  'Axillary nodes': 'العقد اللمفاوية الإبطية',
  'Ball and socket joint': 'المفصل الكروي الحقي',
  'Basal forebrain': 'الدماغ الأمامي القاعدي',
  'Basilar part of pons': 'الجزء القاعدي للجسر',
  'Biceps brachii muscle': 'العضلة ذات الرأسين العضدية',
  'Bicondylar joint': 'المفصل ثنائي اللقمة',
  'Bones of cranium': 'عظام القحف',
  'Bones of foot': 'عظام القدم',
  'Bones of free part of lower limb': 'عظام الجزء الحر للطرف السفلي',
  'Bones of free part of upper limb': 'عظام الجزء الحر للطرف العلوي',
  'Bones of hand': 'عظام اليد',
  'Bones of lower limb': 'عظام الطرف السفلي',
  'Bones of pectoral girdle': 'عظام الحزام الكتفي',
  'Bones of pelvic girdle': 'عظام الحزام الحوضي',
  'Bones of thorax': 'عظام الصدر',
  'Bones of upper limb': 'عظام الطرف العلوي',
  'Bones of vertebral column': 'عظام العمود الفقري',
  'Bony pelvis': 'الحوض العظمي',
  'Brachial plexus': 'الضفيرة العضدية',
  'Brachial region': 'منطقة العضد',
  'Brain': 'الدماغ',
  'Brainstem': 'جذع الدماغ',
  'Branches of anterior part of lumbar plexus': 'فروع الجزء الأمامي للضفيرة القطنية',
  'Branches of hepatic portal vein': 'فروع الوريد البابي الكبدي',
  'Branches of lateral cord of brachial plexus': 'فروع الحبل الوحشي للضفيرة العضدية',
  'Branches of medial cord of brachial plexus': 'فروع الحبل الإنسي للضفيرة العضدية',
  'Branches of posterior cord of brachial plexus': 'فروع الحبل الخلفي للضفيرة العضدية',
  'Branches of posterior part of lumbar plexus': 'فروع الجزء الخلفي للضفيرة القطنية',
  'Bronchi': 'القصبات الهوائية',
  'Bursae of head': 'أجربة الرأس',
  'Bursae of lower limb': 'أجربة الطرف السفلي',
  'Bursae of upper limb': 'أجربة الطرف العلوي',
  'Cardiac veins': 'أوردة القلب',
  'Carpal bones': 'عظام الرسغ',
  'Carpal region': 'منطقة الرسغ',
  'Carpal tendon sheaths': 'أغماد أوتار الرسغ',
  'Carpometacarpal joints': 'المفاصل الرسغية السنعية',
  'Cartilages of ear': 'غضاريف الأذن',
  'Cartilaginous joints': 'المفاصل الغضروفية',
  'Cartilaginous joints of pelvic girdle': 'المفاصل الغضروفية للحزام الحوضي',
  'Cartilaginous joints of sternum': 'المفاصل الغضروفية للقص',
  'Cartilaginous joints of thorax': 'المفاصل الغضروفية للصدر',
  'Cartilaginous joints of vertebral column': 'المفاصل الغضروفية للعمود الفقري',
  'Cavity of bony thorax': 'تجويف القفص الصدري',
  'Central mesencephalic structures': 'البنى المركزية للدماغ المتوسط',
  'Central nervous system': 'الجهاز العصبي المركزي',
  'Central structures of spinal cord': 'البنى المركزية للنخاع الشوكي',
  'Cerebellar peduncles': 'سويقات المخيخ',
  'Cerebellum': 'المخيخ',
  'Cerebral arterial circle': 'الدائرة الشريانية الدماغية (دائرة ويليس)',
  'Cerebral hemisphere': 'نصف الكرة المخية',
  'Cerebral peduncle': 'السويقة المخية',
  'Cerebrum': 'المخ',
  'Cervical bursae': 'الأجربة العنقية',
  'Cervical fasciae': 'لفافات العنق',
  'Cervical nerves': 'الأعصاب العنقية',
  'Cervical part of muscular system': 'الجزء العنقي للجهاز العضلي',
  'Cervical plexus': 'الضفيرة العنقية',
  'Cervical vertebrae': 'الفقرات العنقية',
  'Colon': 'القولون',
  'Commissural fibres of telencephalon': 'الألياف الصوارية للمخ',
  'Common iliac nodes': 'العقد الحرقفية المشتركة',
  'Complex joint': 'المفصل المركب',
  'Confluence of sinuses': 'ملتقى الجيوب',
  'Corpus striatum': 'الجسم المخطط',
  'Costal arch': 'القوس الضلعية',
  'Costal cartilages': 'الغضاريف الضلعية',
  'Costochondral joints': 'المفاصل الضلعية الغضروفية',
  'Costotransverse joint': 'المفصل الضلعي المعترض',
  'Costovertebral joints': 'المفاصل الضلعية الفقرية',
  'Cranial dura': 'الأم الجافية القحفية',
  'Cranial fibrous joints': 'المفاصل الليفية القحفية',
  'Cranial nerves': 'الأعصاب القحفية',
  'Cranial part of muscular system': 'الجزء القحفي للجهاز العضلي',
  'Cranial pia': 'الأم الحنون القحفية',
  'Cranial syndesmoses': 'المرتبطات الليفية القحفية',
  'Cranial veins': 'أوردة القحف',
  'Craniosacral part of autonomic division': 'القسم القحفي العجزي للجهاز الذاتي',
  'Cranium': 'القحف',
  'Crico-arytenoid joint': 'المفصل الحلقي الطرجهالي',
  'Cricothyroid joint': 'المفصل الحلقي الدرقي',
  'Cubital nodes': 'العقد المرفقية',
  'Cubital region': 'المنطقة المرفقية',
  'Cylindrical joints': 'المفاصل الأسطوانية',
  'Deep anterior cervical nodes': 'العقد العنقية الأمامية العميقة',
  'Deep gluteal muscles': 'العضلات الألوية العميقة',
  'Deep inguinal nodes': 'العقد الأربية العميقة',
  'Deep parotid nodes': 'العقد النكفية العميقة',
  'Deep part of anterior compartment of forearm': 'الجزء العميق من الحجرة الأمامية للساعد',
  'Deep part of posterior compartment of forearm': 'الجزء العميق من الحجرة الخلفية للساعد',
  'Deep part of posterior compartment of leg': 'الجزء العميق من الحجرة الخلفية للساق',
  'Deltoid muscle': 'العضلة الدالية',
  'Denticulate suture': 'الدرز المسنن',
  'Diarthrosis': 'المفصل المتحرك (الزليلي)',
  'Diencephalon': 'الدماغ البيني',
  'Digastric muscle': 'العضلة ذات البطنين',
  'Digestive canal': 'القناة الهضمية',
  'Digestive system': 'الجهاز الهضمي',
  'Distal radio-ulnar joint': 'المفصل الكعبري الزندي البعيد',
  'Dorsal carpal tendon sheaths': 'أغماد أوتار الرسغ الظهرية',
  'Dorsal part of muscular system': 'الجزء الظهري للجهاز العضلي',
  'Dorsal striatum': 'الجسم المخطط الظهري',
  'Dura': 'الأم الجافية',
  'Dural venous sinuses': 'الجيوب الوريدية الجافية',
  'Ear': 'الأذن',
  'Elbow joint': 'مفصل المرفق',
  'Ellipsoid joint': 'المفصل الإهليلجي',
  'Endo-abdominal fascia': 'اللفافة داخل البطن',
  'Endocrine glands': 'الغدد الصماء',
  'Epaxial muscles': 'العضلات فوق المحورية',
  'Ependyma': 'البطانة العصبية',
  'Epicranius muscle': 'العضلة فوق القحف',
  'Erector spinae': 'العضلة ناصبة الفقار',
  'External ear': 'الأذن الخارجية',
  'External iliac nodes': 'العقد الحرقفية الظاهرة',
  'Extracranial bones of head': 'عظام الرأس خارج القحف',
  'Extrahepatic bile ducts': 'القنوات الصفراوية خارج الكبد',
  'Extra-ocular muscles': 'العضلات خارج المقلة',
  'Extrinsic auricular muscles': 'عضلات الأذن الخارجية',
  'Eye': 'العين',
  'Eyeball': 'مقلة العين',
  'Facial bones': 'عظام الوجه',
  'Facial muscles': 'العضلات الوجهية التعبيرية',
  'Facial nodes': 'العقد الوجهية',
  'False ribs': 'الأضلاع الكاذبة',
  'Fasciae': 'اللفافات',
  'Fasciae of abdomen': 'لفافات البطن',
  'Fasciae of head': 'لفافات الرأس',
  'Fasciae of lower limb': 'لفافات الطرف السفلي',
  'Fasciae of thorax': 'لفافات الصدر',
  'Fasciae of upper limb': 'لفافات الطرف العلوي',
  'Fauces': 'الحلق',
  'Femoral region': 'منطقة الفخذ',
  'Fibro-elastic membrane of larynx': 'الغشاء الليفي المرن للحنجرة',
  'Fibrous joints': 'المفاصل الليفية',
  'Fibrous joints of free lower limb': 'المفاصل الليفية للطرف السفلي الحر',
  'Fibrous joints of free upper limb': 'المفاصل الليفية للطرف العلوي الحر',
  'Fibrous joints of larynx': 'المفاصل الليفية للحنجرة',
  'Fibrous joints of pectoral girdle': 'المفاصل الليفية للحزام الكتفي',
  'Fibrous joints of pelvic girdle': 'المفاصل الليفية للحزام الحوضي',
  'Fibrous joints of thorax': 'المفاصل الليفية للصدر',
  'Fibrous joints of vertebral column': 'المفاصل الليفية للعمود الفقري',
  'Fibular tarsal tendon sheaths': 'أغماد أوتار الشظية عند الكاحل',
  'Flexor hallucis brevis': 'العضلة قابضة إبهام القدم القصيرة',
  'Floating ribs': 'الأضلاع السائبة',
  'Frontal lobe': 'الفص الجبهي',
  'Ganglia': 'العقد العصبية',
  'General terms': 'مصطلحات عامة',
  'Genital systems': 'الأجهزة التناسلية',
  'Glenohumeral joint': 'المفصل الحقاني العضدي',
  'Gluteal nodes': 'العقد الألوية',
  'Gluteal region': 'المنطقة الألوية',
  'Gomphosis': 'المفصل الوتدي (الغومفوس)',
  'Greater pelvis': 'الحوض الكبير',
  'Grey matter': 'المادة الرمادية',
  'Grey matter of pontine tegmentum': 'المادة الرمادية لسقف الجسر',
  'Grey matter of spinal cord': 'المادة الرمادية للنخاع الشوكي',
  'Grey matter of tegmentum of midbrain': 'المادة الرمادية لسقف الدماغ المتوسط',
  'Hairs': 'الشعر',
  'Heart': 'القلب',
  'Hepatic nodes': 'العقد الكبدية',
  'Hepatic portal vein': 'الوريد البابي الكبدي',
  'Hip joint': 'مفصل الورك',
  'Humeroradial joint': 'المفصل العضدي الكعبري',
  'Humero-ulnar joint': 'المفصل العضدي الزندي',
  'Hypaxial muscles of back': 'العضلات تحت المحورية للظهر',
  'Hypophysis': 'الغدة النخامية',
  'Iliocostalis muscles': 'العضلات الحرقفية الضلعية',
  'Iliopsoas muscle': 'العضلة الحرقفية القطنية',
  'Inferior deep lateral cervical nodes': 'العقد العنقية الوحشية العميقة السفلية',
  'Inferior lobar artery of left lung': 'الشريان الفصي السفلي للرئة اليسرى',
  'Inferior mesenteric nodes': 'العقد المساريقية السفلية',
  'Inferior thoracic aperture': 'الفتحة الصدرية السفلية',
  'Infraclavicular part of brachial plexus': 'الجزء تحت الترقوة للضفيرة العضدية',
  'Infrahyoid muscles': 'العضلات تحت اللامية',
  'Infrahyoid nodes': 'العقد تحت اللامية',
  'Infrahyoid region': 'المنطقة تحت اللامية',
  'Infrasternal angle': 'الزاوية تحت القص',
  'Inguinal nodes': 'العقد الأربية',
  'Insula': 'الفص الجزيري',
  'Intercarpal joints': 'المفاصل بين الرسغية',
  'Interchondral joints': 'المفاصل بين الغضاريف',
  'Intercostal space': 'الورب',
  'Interlobar sulci': 'الأثلام بين الفصوص',
  'Intermediate zone of spinal cord': 'المنطقة المتوسطة للنخاع الشوكي',
  'Intermetacarpal joints': 'المفاصل بين السنعية',
  'Intermetatarsal joints': 'المفاصل بين المشطية',
  'Internal ear': 'الأذن الداخلية',
  'Internal iliac nodes': 'العقد الحرقفية الباطنة',
  'Interosseous ligament': 'الرباط بين العظمين',
  'Interosseous membrane': 'الغشاء بين العظمين',
  'Interphalangeal joints of foot': 'المفاصل بين السلاميات للقدم',
  'Interphalangeal joints of hand': 'المفاصل بين السلاميات لليد',
  'Interspinales muscles': 'العضلات بين الأشواك',
  'Intertarsal joints': 'المفاصل بين الرصغية',
  'Intertransversarii muscles': 'العضلات بين النواتئ المعترضة',
  'Intervertebral symphysis': 'الارتفاق بين الفقرات',
  'Intrinsic auricular muscles': 'عضلات الأذن الداخلية (الذاتية)',
  'Joint of head of rib': 'مفصل رأس الضلع',
  'Joints': 'المفاصل',
  'Joints of auditory ossicles': 'مفاصل عظيمات السمع',
  'Joints of foot': 'مفاصل القدم',
  'Joints of free lower limb': 'مفاصل الطرف السفلي الحر',
  'Joints of free upper limb': 'مفاصل الطرف العلوي الحر',
  'Joints of hand': 'مفاصل اليد',
  'Joints of lower limb': 'مفاصل الطرف السفلي',
  'Joints of pectoral girdle': 'مفاصل الحزام الكتفي',
  'Joints of pelvic girdle': 'مفاصل الحزام الحوضي',
  'Joints of skull': 'مفاصل الجمجمة',
  'Joints of upper limb': 'مفاصل الطرف العلوي',
  'Joints of vertebral column': 'مفاصل العمود الفقري',
  'Knee joint': 'مفصل الركبة',
  'Knee region': 'منطقة الركبة',
  'Lacrimal apparatus': 'الجهاز الدمعي',
  'Large intestine': 'الأمعاء الغليظة',
  'Laryngeal cartilages': 'غضاريف الحنجرة',
  'Laryngeal joints': 'مفاصل الحنجرة',
  'Laryngeal muscles': 'عضلات الحنجرة',
  'Larynx': 'الحنجرة',
  'Lateral atlanto-axial joint': 'المفصل الفهقي المحوري الوحشي',
  'Lateral cervical nodes': 'العقد العنقية الوحشية',
  'Lateral collateral ligament of ankle': 'الرباط الجانبي الوحشي للكاحل',
  'Lateral compartment of leg': 'الحجرة الوحشية للساق',
  'Lateral funiculus': 'الحبل الوحشي',
  'Lateral region of neck': 'المنطقة الوحشية للعنق',
  'Left atrioventricular valve': 'الصمام الأذيني البطيني الأيسر (التاجي)',
  'Left lumbar nodes': 'العقد القطنية اليسرى',
  'Left lung': 'الرئة اليسرى',
  'Leg region': 'منطقة الساق',
  'Leptomeninges': 'السحايا الرقيقة',
  'Lesser pelvis': 'الحوض الصغير',
  'Levator ani': 'العضلة رافعة الشرج',
  'Levatores costarum': 'العضلات رافعات الأضلاع',
  'Ligaments of epiglottis': 'أربطة لسان المزمار',
  'Limbic lobe': 'الفص الحوفي',
  'Limbous suture': 'الدرز الحرفي',
  'Linea terminalis': 'الخط الانتهائي',
  'Longissimus muscles': 'العضلات الطولى',
  'Longitudinal planes': 'المستويات الطولانية',
  'Lumbar nerves': 'الأعصاب القطنية',
  'Lumbar plexus': 'الضفيرة القطنية',
  'Lumbar vertebrae': 'الفقرات القطنية',
  'Lumbosacral plexus': 'الضفيرة القطنية العجزية',
  'Lumbosacral symphysis': 'الارتفاق القطني العجزي',
  'Lungs': 'الرئتان',
  'Lymph nodes': 'العقد اللمفاوية',
  'Lymph nodes of head': 'العقد اللمفاوية للرأس',
  'Lymph nodes of lower limb': 'العقد اللمفاوية للطرف السفلي',
  'Lymph nodes of neck': 'العقد اللمفاوية للعنق',
  'Lymph nodes of upper limb': 'العقد اللمفاوية للطرف العلوي',
  'Lymphoid organs': 'الأعضاء اللمفاوية',
  'Major salivary glands': 'الغدد اللعابية الكبرى',
  'Male external genitalia': 'الأعضاء التناسلية الذكرية الخارجية',
  'Male genital system': 'الجهاز التناسلي الذكري',
  'Male internal genitalia': 'الأعضاء التناسلية الذكرية الداخلية',
  'Mandibular nerve': 'العصب الفكي السفلي',
  'Masticatory muscles': 'عضلات المضغ',
  'Medial collateral ligament of ankle': 'الرباط الجانبي الإنسي للكاحل',
  'Medial compartment of thigh': 'الحجرة الإنسية للفخذ',
  'Median atlanto-axial joint': 'المفصل الفهقي المحوري الناصف',
  'Mediastinal lymph nodes': 'العقد اللمفاوية المنصفية',
  'Meninges': 'السحايا',
  'Metacarpal bones': 'عظام سنع اليد',
  'Metacarpophalangeal joints': 'المفاصل السنعية السلامية',
  'Metatarsal bones': 'عظام مشط القدم',
  'Metatarsophalangeal joints': 'المفاصل المشطية السلامية',
  'Midbrain': 'الدماغ المتوسط',
  'Middle ear': 'الأذن الوسطى',
  'Mouth': 'تجويف الفم',
  'Movements': 'الحركات',
  'Multifidus muscles': 'العضلات متعددة الفلوح',
  'Muscles': 'العضلات',
  'Muscles of abdomen': 'عضلات البطن',
  'Muscles of auditory ossicles': 'عضلات عظيمات السمع',
  'Muscles of back': 'عضلات الظهر',
  'Muscles of foot': 'عضلات القدم',
  'Muscles of hand': 'عضلات اليد',
  'Muscles of head': 'عضلات الرأس',
  'Muscles of lower limb': 'عضلات الطرف السفلي',
  'Muscles of neck': 'عضلات العنق',
  'Muscles of pelvis': 'عضلات الحوض',
  'Muscles of soft palate': 'عضلات الحنك الرخو',
  'Muscles of thorax': 'عضلات الصدر',
  'Muscles of tongue': 'عضلات اللسان',
  'Muscles of upper limb': 'عضلات الطرف العلوي',
  'Muscular system of lower limb': 'الجهاز العضلي للطرف السفلي',
  'Muscular system of upper limb': 'الجهاز العضلي للطرف العلوي',
  'Nasal cartilages': 'غضاريف الأنف',
  'Neurocranium': 'القحف العصبي',
  'Nose': 'الأنف',
  'Occipital lobe': 'الفص القذالي',
  'Oculomotor complex': 'المركب المحرك للعين',
  'Orbital veins': 'أوردة الحجاج',
  'Palate': 'الحنك',
  'Palmar carpal tendon sheaths': 'أغماد أوتار الرسغ الراحية',
  'Pancreatic nodes': 'العقد البنكرياسية',
  'Pancreaticoduodenal nodes': 'العقد البنكرياسية الإثناعشرية',
  'Paranasal sinuses': 'الجيوب المجاورة للأنف',
  'Parathyroid glands': 'الغدد جارات الدرق',
  'Paravesical nodes': 'العقد حول المثانة',
  'Parietal abdominal lymph nodes': 'العقد اللمفاوية البطنية الجدارية',
  'Parietal lobe': 'الفص الجداري',
  'Parietal pelvic lymph nodes': 'العقد اللمفاوية الحوضية الجدارية',
  'Parietal thoracic lymph nodes': 'العقد اللمفاوية الصدرية الجدارية',
  'Pectoral girdle': 'الحزام الكتفي',
  'Pectoralis major muscle': 'العضلة الصدرية الكبرى',
  'Pelvic cavity': 'تجويف الحوض',
  'Pelvic diaphragm': 'الحجاب الحوضي',
  'Pelvic girdle': 'الحزام الحوضي',
  'Pelvic inlet': 'مدخل الحوض',
  'Pelvic lymph nodes': 'العقد اللمفاوية الحوضية',
  'Pelvic outlet': 'مخرج الحوض',
  'Pelvic part of muscular system': 'الجزء الحوضي للجهاز العضلي',
  'Penis': 'القضيب',
  'Perineal muscles': 'عضلات العجان',
  'Peritoneal cavity': 'التجويف الصفاقي',
  'Peritoneal structures': 'البنى الصفاقية',
  'Peritoneum': 'الصفاق',
  'Phalanges of foot': 'سلاميات القدم',
  'Phalanges of hand': 'سلاميات اليد',
  'Pharyngeal lymphoid ring': 'الحلقة اللمفاوية البلعومية',
  'Pharyngeal muscles': 'عضلات البلعوم',
  'Pharynx': 'البلعوم',
  'Pia': 'الأم الحنون',
  'Plane joint': 'المفصل المسطح',
  'Plane suture': 'الدرز المسطح',
  'Popliteal nodes': 'العقد المأبضية',
  'Posterior compartment of arm': 'الحجرة الخلفية للعضد',
  'Posterior compartment of forearm': 'الحجرة الخلفية للساعد',
  'Posterior compartment of leg': 'الحجرة الخلفية للساق',
  'Posterior compartment of thigh': 'الحجرة الخلفية للفخذ',
  'Posterior funiculus': 'الحبل الخلفي',
  'Posterior horn of spinal cord': 'القرن الخلفي للنخاع الشوكي',
  'Posterior rami of lumbar nerves': 'الفروع الخلفية للأعصاب القطنية',
  'Posterior region of ankle': 'المنطقة الخلفية للكاحل',
  'Posterior region of knee': 'المنطقة الخلفية للركبة',
  'Posterior teeth': 'الأسنان الخلفية',
  'Primary lymphoid organs': 'الأعضاء اللمفاوية الأولية',
  'Projection fibres of telencephalon': 'الألياف الإسقاطية للمخ',
  'Proximal radio-ulnar joint': 'المفصل الكعبري الزندي القريب',
  'Pubic arch': 'القوس العانية',
  'Pulmonary arteries': 'الشرايين الرئوية',
  'Pulmonary lymph nodes': 'العقد اللمفاوية الرئوية',
  'Pulmonary valve': 'الصمام الرئوي',
  'Pulmonary veins': 'الأوردة الرئوية',
  'Pyloric nodes': 'العقد البوابية',
  'Radiocarpal joint': 'المفصل الكعبري الرسغي',
  'Radio-ulnar syndesmoses': 'المرتبط الليفي الكعبري الزندي',
  'Reference lines': 'الخطوط المرجعية',
  'Reference planes': 'المستويات المرجعية',
  'Regions of abdomen': 'مناطق البطن',
  'Regions of back': 'مناطق الظهر',
  'Regions of digits of foot': 'مناطق أصابع القدم',
  'Regions of digits of hand': 'مناطق أصابع اليد',
  'Regions of epicranium': 'مناطق قبة القحف',
  'Regions of face': 'مناطق الوجه',
  'Regions of foot': 'مناطق القدم',
  'Regions of hand': 'مناطق اليد',
  'Regions of head': 'مناطق الرأس',
  'Regions of human body': 'مناطق جسم الإنسان',
  'Regions of lower limb': 'مناطق الطرف السفلي',
  'Regions of neck': 'مناطق العنق',
  'Regions of perineum': 'مناطق العجان',
  'Regions of thorax': 'مناطق الصدر',
  'Regions of upper limb': 'مناطق الطرف العلوي',
  'Respiratory system': 'الجهاز التنفسي',
  'Reticular formation': 'التكوين الشبكي',
  'Ribs': 'الأضلاع',
  'Right atrioventricular valve': 'الصمام الأذيني البطيني الأيمن (مثلث الشرف)',
  'Right lumbar nodes': 'العقد القطنية اليمنى',
  'Right lung': 'الرئة اليمنى',
  'Root of aorta': 'جذر الأبهر',
  'Root of pulmonary trunk': 'جذر الجذع الرئوي',
  'Roots of nerves': 'جذور الأعصاب',
  'Rotator cuff muscles': 'عضلات الكفة المدورة',
  'Rotatores': 'العضلات المدورة',
  'Sacral plexus': 'الضفيرة العجزية',
  'Sacrococcygeal joint': 'المفصل العجزي العصعصي',
  'Sacro-iliac joint': 'المفصل العجزي الحرقفي',
  'Saddle joint': 'المفصل السرجي',
  'Sagittal planes': 'المستويات السهمية',
  'Salivary glands': 'الغدد اللعابية',
  'Scapulohumeral muscles': 'العضلات الكتفية العضدية',
  'Schindylesis': 'المفصل الشقي',
  'Secondary lymphoid organs': 'الأعضاء اللمفاوية الثانوية',
  'Semispinalis muscles': 'العضلات نصف الشوكية',
  'Sense organs': 'أعضاء الحس',
  'Serrate suture': 'الدرز المنشاري',
  'Simple joint': 'المفصل البسيط',
  'Skeleton of free lower limb': 'هيكل الطرف السفلي الحر',
  'Skeleton of free upper limb': 'هيكل الطرف العلوي الحر',
  'Skeleton of lower limbs': 'هيكل الطرفين السفليين',
  'Skeleton of upper limbs': 'هيكل الطرفين العلويين',
  'Small intestine': 'الأمعاء الدقيقة',
  'Spinal cord': 'النخاع الشوكي',
  'Spinal nerves': 'الأعصاب الشوكية',
  'Spinalis muscles': 'العضلات الشوكية',
  'Spinotransversales muscles': 'العضلات الشوكية المعترضة',
  'Splenius muscles': 'العضلات الطحالية',
  'Sternochondral joints': 'المفاصل القصية الضلعية',
  'Sternochondral synchondrosis of first rib': 'الالتحام الغضروفي القصي الضلعي الأول',
  'Sternoclavicular joint': 'المفصل القصي الترقوي',
  'Sternocleidomastoid region': 'المنطقة القصية الترقوية الخشائية',
  'Sternum': 'القص',
  'Suboccipital muscles': 'العضلات تحت القذالية',
  'Subpubic angle': 'الزاوية تحت العانة',
  'Superficial gluteal muscles': 'العضلات الألوية السطحية',
  'Superficial inguinal nodes': 'العقد الأربية السطحية',
  'Superficial muscles of head': 'عضلات الرأس السطحية',
  'Superficial part of anterior compartment of forearm': 'الجزء السطحي من الحجرة الأمامية للساعد',
  'Superficial part of posterior compartment of forearm': 'الجزء السطحي من الحجرة الخلفية للساعد',
  'Superficial part of posterior compartment of leg': 'الجزء السطحي من الحجرة الخلفية للساق',
  'Superior deep lateral nodes': 'العقد الوحشية العميقة العلوية',
  'Superior lobar artery of left lung': 'الشريان الفصي العلوي للرئة اليسرى',
  'Superior mesenteric nodes': 'العقد المساريقية العلوية',
  'Superior thoracic aperture': 'الفتحة الصدرية العلوية',
  'Superior tibiofibular joint': 'المفصل الظنبوبي الشظوي العلوي',
  'Supraclavicular branches of brachial plexus': 'الفروع فوق الترقوة للضفيرة العضدية',
  'Supraclavicular part of brachial plexus': 'الجزء فوق الترقوة للضفيرة العضدية',
  'Suprahyoid muscles': 'العضلات فوق اللامية',
  'Suprahyoid region': 'المنطقة فوق اللامية',
  'Sutures': 'الدروز',
  'Symphysis': 'الارتفاق',
  'Synarthrosis': 'المفصل غير المتحرك',
  'Synchondroses': 'المفاصل الغضروفية الأولية',
  'Syndesmoses': 'المرتبطات الليفية',
  'Synostosis': 'الالتحام العظمي',
  'Synovial bursae': 'الأجربة الزليلية',
  'Synovial joint': 'المفصل الزليلي',
  'Synovial joints of free lower limb': 'المفاصل الزليلية للطرف السفلي الحر',
  'Synovial joints of free upper limb': 'المفاصل الزليلية للطرف العلوي الحر',
  'Synovial joints of larynx': 'المفاصل الزليلية للحنجرة',
  'Synovial joints of pectoral girdle': 'المفاصل الزليلية للحزام الكتفي',
  'Synovial joints of pelvic girdle': 'المفاصل الزليلية للحزام الحوضي',
  'Synovial joints of thorax': 'المفاصل الزليلية للصدر',
  'Synovial joints of vertebral column': 'المفاصل الزليلية للعمود الفقري',
  'Taeniae coli': 'أشرطة القولون',
  'Talocrural region': 'منطقة الكاحل',
  'Tarsal bones': 'عظام رسغ القدم',
  'Tarsometatarsal joints': 'المفاصل الرصغية المشطية',
  'Tectum of midbrain': 'سقف الدماغ المتوسط (الرباعي)',
  'Teeth': 'الأسنان',
  'Tegmentum of midbrain': 'سقيفة الدماغ المتوسط',
  'Tegmentum of pons': 'سقيفة الجسر',
  'Telencephalon': 'الدماغ الانتهائي',
  'Temporal lobe': 'الفص الصدغي',
  'Temporomandibular joint': 'المفصل الصدغي الفكي',
  'Tendon sheaths': 'أغماد الأوتار',
  'Tendon sheaths of digits of hand': 'أغماد أوتار أصابع اليد',
  'Tendon sheaths of lower limb': 'أغماد أوتار الطرف السفلي',
  'Tendon sheaths of toes': 'أغماد أوتار أصابع القدم',
  'Tendon sheaths of upper limb': 'أغماد أوتار الطرف العلوي',
  'Thoracic cavity': 'التجويف الصدري',
  'Thoracic joints': 'مفاصل الصدر',
  'Thoracic lymph nodes': 'العقد اللمفاوية الصدرية',
  'Thoracic nerves': 'الأعصاب الصدرية',
  'Thoracic part of muscular system': 'الجزء الصدري للجهاز العضلي',
  'Thoracic skeleton': 'الهيكل الصدري',
  'Thoracic vertebrae': 'الفقرات الصدرية',
  'Thoracolumbar fascia': 'اللفافة الصدرية القطنية',
  'Thoracolumbar part of autonomic division': 'القسم الصدري القطني للجهاز الذاتي',
  'Thymus': 'الغدة الزعترية',
  'Thyrohyoid membrane': 'الغشاء الدرقي اللامي',
  'Tibial tarsal tendon sheaths': 'أغماد أوتار الظنبوب عند الكاحل',
  'Tibiofibular syndesmosis': 'المرتبط الليفي الظنبوبي الشظوي',
  'Tracheobronchial tree': 'الشجرة الرغامية القصبية',
  'Transversospinal muscles': 'العضلات المستعرضة الشوكية',
  'Trapezius muscle': 'العضلة شبه المنحرفة',
  'Tributaries of hepatic portal vein': 'روافد الوريد البابي الكبدي',
  'Triceps brachii muscle': 'العضلة ثلاثية الرؤوس العضدية',
  'True ribs': 'الأضلاع الحقيقية',
  'Uncovertebral joints': 'المفاصل العقفية الفقرية',
  'Union of brachiocephalic veins': 'التقاء الوريدين العضديين الرأسيين',
  'Urinary system': 'الجهاز البولي',
  'Valvular complex of heart': 'المركب الصمامي للقلب',
  'Vertebral column': 'العمود الفقري',
  'Visceral abdominal lymph nodes': 'العقد اللمفاوية البطنية الحشوية',
  'Visceral fasciae of abdominopelvic cavity': 'اللفافات الحشوية للتجويف البطني الحوضي',
  'Visceral part of autonomic division': 'الجزء الحشوي للجهاز الذاتي',
  'Visceral pelvic lymph nodes': 'العقد اللمفاوية الحوضية الحشوية',
  'Viscerocranium': 'القحف الحشوي (الوجهي)',
  'Walls of lateral ventricle': 'جدران البطين الجانبي',
  'White matter': 'المادة البيضاء',
  'White matter of diencephalon': 'المادة البيضاء للدماغ البيني',
  'White matter of spinal cord': 'المادة البيضاء للنخاع الشوكي',
  'Zygapophysial joints': 'المفاصل بين النواتئ المفصلية'
};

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

function lookupLocalizedNameInPartsData(base, side, lang) {
  if (typeof partsData !== 'object' || !partsData) return '';
  const target = base.toLowerCase();
  const field = lang === 'ar' ? 'nameAr' : 'nameRu';
  for (const [k, v] of Object.entries(partsData)) {
    if (!v || !v[field]) continue;
    const kBase = k.replace(/\.(l|r|g)$/i, '').toLowerCase();
    const enMatch = Array.isArray(v.answers?.en) && v.answers.en.some((a) => a.toLowerCase() === target);
    if (kBase === target || enMatch) {
      const val = v[field];
      if (!side) return val;
      return lang === 'ar' ? applyArabicSidePrefix(val, side) : applyRussianSidePrefix(val, side);
    }
  }
  return '';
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

function buildZAnatomyEntry(rawName, classification, ancestors, allKeptKeySet, geoBox = null) {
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
  const candidateLookups = [
    normalizeLookupKey(primaryEn),
    side ? normalizeLookupKey(`${side} ${displayBase}`) : '',
    normalizeLookupKey(displayBase),
    normalizeLookupKey(displayBase.replace(/\s*\([IVX0-9]+\)/i, '')),
    normalizeLookupKey(displayBase.replace(/\s+(bone|muscle|tooth)$/i, ''))
  ];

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
  const immediateParent = meaningfulAncestors[0] || SYSTEM_CONFIG[system].label;
  const broaderGroup = meaningfulAncestors[1] || meaningfulAncestors[0] || SYSTEM_CONFIG[system].label;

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
        : `${SYSTEM_CONFIG[system].label.toLowerCase().replace(/s$/, '')} structure`;
    const regionText = (REGION_LABELS[classification.region || 'head_neck'] || 'anatomical').toLowerCase();
    summary = `${sideWord} ${regionText} ${typeLabel} grouped under ${immediateParent}${broaderGroup !== immediateParent ? ` (${broaderGroup})` : ''}.`;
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
    if (muscleInfo) entry.muscleInfo = muscleInfo;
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

function classifyZAnatomyNode(rawName, ancestors, materialNames, primitiveModes) {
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

  const isUpperLimb = !isExplicitLowerLimb && (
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

function bakePrimitiveGeometryToScene(primMesh) {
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

function flipTriangleWinding(geo) {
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
function mirrorGeometryAcrossMidline(srcGeo, midX) {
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

function getOppositeSideName(rawName) {
  const dot = rawName.match(/^(.*?\.+)([lr])$/);
  if (dot) return `${dot[1]}${dot[2] === 'l' ? 'r' : 'l'}`;
  if (/^Left\s+/i.test(rawName)) return rawName.replace(/^Left\s+/i, 'Right ');
  if (/^Right\s+/i.test(rawName)) return rawName.replace(/^Right\s+/i, 'Left ');
  return null;
}

function snapTargetToMeshVertex(mesh, targetVec) {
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

function generateZAnatomyPinsForMesh(key, mesh, entry, midX) {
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
    const s = snapTargetToMeshVertex(mesh, pt);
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
    const pProx = snapTargetToMeshVertex(mesh, fracPt(0.50, 0.88, 0.55));
    const pDist = snapTargetToMeshVertex(mesh, fracPt(0.50, 0.12, 0.65));
    if (pProx.distanceTo(pDist) * 1000 < 0.8) {
      const altProx = snapTargetToMeshVertex(mesh, new THREE.Vector3(bb.max.x, bb.max.y, bb.max.z));
      const altDist = snapTargetToMeshVertex(mesh, new THREE.Vector3(bb.min.x, bb.min.y, bb.min.z));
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
      let cur = snapTargetToMeshVertex(mesh, pt);
      const offsets = [
        [0.004, 0, 0], [-0.004, 0, 0], [0, 0.004, 0], [0, -0.004, 0],
        [0, 0, 0.004], [0, 0, -0.004], [0.006, 0.004, 0], [-0.006, -0.004, 0.004]
      ];
      for (let k = 0; k < offsets.length; k++) {
        if (!placedPts.some((p) => p.distanceTo(cur) * 1000 < 1.0)) break;
        cur = snapTargetToMeshVertex(mesh, pt.clone().add(new THREE.Vector3(...offsets[k])));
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
          const leftSnap = snapTargetToMeshVertex(mesh, mirroredTarget);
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
  console.info('[Pin Audit Report]', report);
}

function clearLoadedRegionScene() {
  clearActivePins();
  if (typeof clearQuizTargetPin === 'function') clearQuizTargetPin();
  if (quizSessionActive && typeof endQuizSession === 'function') endQuizSession();
  hoveredKey = null;
  selectedExploreKey = null;
  selectedExploreKeys.clear();
  isolatedKey = null;
  isolatedKeys.clear();
  targetKey = null;
  if (typeof updateMultiSelectUI === 'function') updateMultiSelectUI();
  if (searchInputEl) searchInputEl.value = '';
  searchFocusState = null;
  hiddenKeys.clear();
  hiddenMeshStack.length = 0;

  ALL_SYSTEM_ORDER.forEach((sysId) => {
    const grp = systemGroups[sysId];
    if (!grp) return;
    while (grp.children.length > 0) {
      const child = grp.children[0];
      grp.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => m?.dispose?.());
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

function loadWholeBodyGLBOnce(regionLabel) {
  if (cachedWholeBodyGltf) return Promise.resolve(cachedWholeBodyGltf);
  if (wholeBodyLoadPromise) return wholeBodyLoadPromise;

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  if (typeof dracoLoader.preload === 'function') dracoLoader.preload();
  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);

  wholeBodyLoadPromise = new Promise((resolve, reject) => {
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
        wholeBodyLoadPromise = null;
        reject(err);
      }
    );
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
    loadingStatusEl.textContent = 'Failed to load ./models/whole_body_draco.glb.';
    loadingStatusEl.classList.add('wrong');
    if (loadingOverlayEl) loadingOverlayEl.classList.add('hidden');
    isRegionLoading = false;
    renderLayersPanel();
    return;
  }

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

  // Resolve each glTF node index to its exact Object3D. Z-Anatomy instances every right-side structure as a
  // negatively-scaled copy of the left mesh; GLTFLoader clones of shared meshes share ONE association record,
  // so association-based node lookup silently drops one side. getDependency('node', i) returns the cached object.
  const sceneObjects = new Set();
  gltf.scene.traverse((o) => sceneObjects.add(o));
  const nodeObjects = await Promise.all(
    gltfNodes.map((_, i) => gltf.parser.getDependency('node', i).catch(() => null))
  );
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

  const _sharedBaseMaterials = new Map();
  const getSharedBaseMaterial = (sysId, cfg, baseColor) => {
    const poolKey = `${sysId}|${baseColor}`;
    const existing = _sharedBaseMaterials.get(poolKey);
    if (existing) return existing;
    const matOptions = {
      color: baseColor,
      roughness: cfg.roughness,
      metalness: cfg.metalness,
      clearcoat: cfg.clearcoat ?? 0,
      clearcoatRoughness: cfg.clearcoatRoughness ?? 0.4,
      flatShading: false,
      side: THREE.DoubleSide
    };
    if (cfg.sheen) {
      matOptions.sheen = cfg.sheen;
      matOptions.sheenRoughness = cfg.sheenRoughness;
      matOptions.sheenColor = new THREE.Color(cfg.sheenColor);
    }
    const mat = new THREE.MeshPhysicalMaterial(matOptions);
    mat.userData.__isSharedBaseMat = true;
    _sharedBaseMaterials.set(poolKey, mat);
    return mat;
  };

  const createLayerMesh = (key, entry, geometry) => {
    const sysId = getSystemIdForEntry(entry);
    const cfg = SYSTEM_CONFIG[sysId];
    const baseColor = getBaseColorForEntry(entry, key);
    const sharedMat = getSharedBaseMaterial(sysId, cfg, baseColor);

    const mesh = new THREE.Mesh(geometry, sharedMat);
    mesh.name = key;
    mesh.userData.system = sysId;
    mesh.userData.systems = Array.isArray(entry.systems) && entry.systems.length > 0 ? entry.systems : [sysId];
    mesh.userData.subtype = entry.subtype || null;
    mesh.userData.baseColor = baseColor;
    mesh.userData.baseMaterial = sharedMat;
    mesh.userData.isClonedMat = false;
    mesh.castShadow = sysId === 'bone' || sysId === 'teeth';
    mesh.receiveShadow = true;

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
  resetCameraToOverview({ immediate: true });

  // Defer heavy indexing & pin audit until after the first rendered frame
  const runDeferredPostLoad = () => {
    try {
      runPinAudit(midX);
      buildSearchIndex();
      // One-time parent-tree coverage audit across loaded Nerves, Arteries, and Veins
      if (!window.__parentTreeAuditLogged && typeof NERVE_PARENT_MAP !== 'undefined' && typeof VESSEL_PARENT_MAP !== 'undefined') {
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

  setStageProgress(100, `${regionLabel} ready`);
  await yieldFrame();
  loadingStatusEl.classList.add('hidden');
  if (loadingBarFillEl) loadingBarFillEl.style.width = '100%';
  if (loadingOverlayEl) loadingOverlayEl.classList.add('hidden');
  if (typeof updateIntroLoadProgress === 'function') updateIntroLoadProgress(100, true);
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
  resetCameraToOverview({ immediate: true });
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

function setMeshState(mesh, state, customStyle = null) {
  if (!mesh) return;
  let mat = mesh.material;
  if (!mat) return;
  // Never mutate shared translucent ghost material (MeshBasicMaterial has no .emissive)
  if ((typeof _budgetedGhostMat !== 'undefined' && mat === _budgetedGhostMat) || !mat.emissive) return;

  // Fast return to pooled shared base material (zero material clones & zero shader recompiles!)
  const isPureBase =
    state === 'base' &&
    mesh.userData?.subtype !== 'eye-cornea' &&
    !(mesh.userData?.system === 'bone' && boneOpacity < 0.99);
  if (isPureBase && mesh.userData?.baseMaterial) {
    if (mesh.userData.isClonedMat) {
      const oldClone = mesh.material;
      mesh.material = mesh.userData.baseMaterial;
      mesh.userData.isClonedMat = false;
      if (oldClone && !oldClone.userData?.__isSharedBaseMat && typeof oldClone.dispose === 'function') {
        oldClone.dispose();
      }
    }
    return;
  }

  // Lazily clone from the shared base material ONLY while a mesh is actively modified
  if (mesh.userData?.baseMaterial && (!mesh.userData.isClonedMat || mat.userData?.__isSharedBaseMat)) {
    mat = mesh.userData.baseMaterial.clone();
    mat.userData.__isSharedBaseMat = false;
    mesh.material = mat;
    mesh.userData.isClonedMat = true;
  }

  if (state === 'ghost' || state === 'quiz-ghost') {
    const nextOpacity = state === 'quiz-ghost' ? 0.13 : ((isolatedKey && boneOpacity < 0.99) ? 0.03 : 0.08);
    const changed = !mat.transparent || mat.depthWrite !== false;
    mat.color.setHex(GHOST_COLOR);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
    mat.transparent = true;
    mat.opacity = nextOpacity;
    mat.depthWrite = false;
    if (changed) mat.needsUpdate = true;
    return;
  }

  const baseHex = mesh.userData?.baseColor ?? BASE_COLOR;

  if (state === 'semi' || state === 'origin-semi' || state === 'region-bone' || state === 'abdomen-wall') {
    const changed = !mat.transparent || mat.depthWrite !== false;
    mat.color.setHex(baseHex);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
    mat.transparent = true;
    mat.opacity = state === 'origin-semi'
      ? 0.52
      : state === 'region-bone'
        ? 0.50
        : state === 'abdomen-wall'
          ? 0.25
          : 0.30;
    mat.depthWrite = false;
    if (changed) mat.needsUpdate = true;
    return;
  }

  if (state === 'target-soft') {
    const changed = !mat.transparent || mat.depthWrite !== false;
    mat.color.setHex(0xe11d48);
    mat.emissive.setHex(0x881337);
    mat.emissiveIntensity = 0.16;
    mat.transparent = true;
    mat.opacity = 0.24;
    mat.depthWrite = false;
    if (changed) mat.needsUpdate = true;
    return;
  }

  if (state === 'pathway-highlight') {
    const changed = mat.transparent || mat.depthWrite !== true;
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
  if (state === 'isolated' && mesh.userData?.system === 'bone' && boneOpacity < 0.99) {
    const nextDepthWrite = boneOpacity >= 0.85;
    const changed = !mat.transparent || mat.depthWrite !== nextDepthWrite;
    mat.color.setHex(baseHex);
    mat.emissive.setHex(highlightEmissiveHex);
    mat.emissiveIntensity = 0.14;
    mat.transparent = true;
    mat.opacity = boneOpacity;
    mat.depthWrite = nextDepthWrite;
    if (changed) mat.needsUpdate = true;
    return;
  }

  if (state === 'base' && mesh.userData?.subtype === 'eye-cornea') {
    const changed = !mat.transparent || mat.depthWrite !== false;
    mat.color.setHex(baseHex);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
    mat.transparent = true;
    mat.opacity = 0.35;
    mat.depthWrite = false;
    if (changed) mat.needsUpdate = true;
    return;
  }

  if (state === 'base' && mesh.userData?.system === 'bone' && boneOpacity < 0.99) {
    const nextDepthWrite = boneOpacity >= 0.85;
    const changed = !mat.transparent || mat.depthWrite !== nextDepthWrite;
    mat.color.setHex(baseHex);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
    mat.transparent = true;
    mat.opacity = boneOpacity;
    mat.depthWrite = nextDepthWrite;
    if (changed) mat.needsUpdate = true;
    return;
  }

  if (mat.transparent || mat.opacity < 1 || !mat.depthWrite) {
    const shaderChanged = mat.transparent || !mat.depthWrite;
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
  targetLerpGoal = center.clone();
  cameraLerpGoal = center.clone().addScaledVector(viewDir, idealDist);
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
  targetLerpGoal = center.clone();
  cameraLerpGoal = center.clone().addScaledVector(viewDir, idealDist);
}

function resetCameraToOverview({ immediate = false } = {}) {
  if (meshMap.size === 0) {
    targetLerpGoal = DEFAULT_TARGET.clone();
    cameraLerpGoal = DEFAULT_CAMERA_POS.clone();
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
    targetLerpGoal = center;
    cameraLerpGoal = center.clone().addScaledVector(dir, dist);
  }
  if (immediate) {
    controls.target.copy(targetLerpGoal);
    camera.position.copy(cameraLerpGoal);
    targetLerpGoal = null;
    cameraLerpGoal = null;
    controls.update();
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
const _slicePoolItems = [];
let _sliceSvgEl = null;
const _sliceProjVec = new THREE.Vector3();
const _sliceTmpBox = new THREE.Box3();
const _sliceTmpCenter = new THREE.Vector3();
const _sliceBboxCorner = new THREE.Vector3();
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

function formatSliceLabelName(key) {
  const entry = partsData[key];
  const rawEn = entry?.answers?.en?.[0] || key;
  const cleaned = String(rawEn || '')
    .replace(/\.(l|r)$/i, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return formatCapitalized(cleaned || key);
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

function buildSliceMeshBoundsCache() {
  _sliceMeshBounds = [];
  skullRoot.updateMatrixWorld(true);
  meshMap.forEach((mesh, key) => {
    if (!mesh || !mesh.visible || hiddenKeys.has(key)) return;
    _sliceTmpBox.setFromObject(mesh);
    if (_sliceTmpBox.isEmpty()) return;
    _sliceTmpBox.getCenter(_sliceTmpCenter);
    const entry = partsData[key];
    const sys = mesh.userData?.system || getSystemIdForEntry(entry) || 'other';
    const label = formatSliceLabelName(key);
    _sliceMeshBounds.push({
      key,
      name: label,
      sys,
      color: getSliceCategoryColor(sys, key, mesh),
      prio: SLICE_PRIORITY[sys] || 20,
      minX: _sliceTmpBox.min.x, maxX: _sliceTmpBox.max.x,
      minY: _sliceTmpBox.min.y, maxY: _sliceTmpBox.max.y,
      minZ: _sliceTmpBox.min.z, maxZ: _sliceTmpBox.max.z,
      cx: _sliceTmpCenter.x, cy: _sliceTmpCenter.y, cz: _sliceTmpCenter.z
    });
  });
}

function hideSliceOverlay() {
  if (_sliceOverlayEl) _sliceOverlayEl.style.display = 'none';
  _sliceLastSetKey = '';
}

function syncSliceLeaderLines(planeVal) {
  if (!_sliceOverlayEl || !_sliceSvgEl) return;
  const overlayRect = _sliceOverlayEl.getBoundingClientRect();
  const vpW = overlayRect.width || _cachedVpW || viewport.clientWidth || window.innerWidth;
  const vpH = overlayRect.height || _cachedVpH || viewport.clientHeight || window.innerHeight;
  const leftRect = _sliceLeftColEl ? _sliceLeftColEl.getBoundingClientRect() : null;
  const rightRect = _sliceRightColEl ? _sliceRightColEl.getBoundingClientRect() : null;

  for (let i = 0; i < _slicePoolItems.length; i++) {
    const pool = _slicePoolItems[i];
    if (i >= _sliceActiveItems.length) {
      pool.dot.style.display = 'none';
      pool.line.style.display = 'none';
      continue;
    }
    const it = _sliceActiveItems[i];
    const px = sliceAxis === 'x' ? planeVal : it.cx;
    const py = sliceAxis === 'y' ? planeVal : it.cy;
    const pz = sliceAxis === 'z' ? planeVal : it.cz;
    _sliceProjVec.set(px, py, pz).project(camera);
    const inFront = _sliceProjVec.z >= -1 && _sliceProjVec.z <= 1;
    const dotX = (_sliceProjVec.x * 0.5 + 0.5) * vpW;
    const dotY = (-_sliceProjVec.y * 0.5 + 0.5) * vpH;

    const pillRect = pool.pill.getBoundingClientRect();
    const colRect = it.side === 'left' ? leftRect : rightRect;
    const pillVisible = colRect && pillRect.bottom > colRect.top + 2 && pillRect.top < colRect.bottom - 2;

    if (!inFront || !pillVisible || dotX < 0 || dotX > vpW || dotY < 0 || dotY > vpH) {
      pool.dot.style.display = 'none';
      pool.line.style.display = 'none';
      continue;
    }

    const edgeX = it.side === 'left'
      ? (pillRect.right - overlayRect.left)
      : (pillRect.left - overlayRect.left);
    const pillMidY = (pillRect.top + pillRect.bottom) * 0.5 - overlayRect.top;

    pool.dot.style.display = 'block';
    pool.dot.style.background = it.color;
    pool.dot.style.transform = `translate3d(${(dotX - 3.5).toFixed(1)}px, ${(dotY - 3.5).toFixed(1)}px, 0)`;

    pool.line.style.display = 'inline';
    pool.line.setAttribute('stroke', it.color);
    pool.line.setAttribute('x1', dotX.toFixed(1));
    pool.line.setAttribute('y1', dotY.toFixed(1));
    pool.line.setAttribute('x2', edgeX.toFixed(1));
    pool.line.setAttribute('y2', pillMidY.toFixed(1));
  }
}

function updateSliceCalloutOverlay(planeVal) {
  if (sliceAxis === 'off' || !_sliceMeshBounds.length || sliceLabelsMode === 'off') {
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
    const isLeft = sliceAxis === 'x' ? (b.cz >= midZ) : (b.cx <= midX);
    const dx = Math.max(0.001, b.maxX - b.minX);
    const dy = Math.max(0.001, b.maxY - b.minY);
    const dz = Math.max(0.001, b.maxZ - b.minZ);
    const vol = dx * dy * dz;
    const item = {
      key: b.key,
      name: b.name,
      sys: b.sys,
      color: b.color,
      prio: b.prio || 20,
      vol,
      cx: b.cx,
      cy: b.cy,
      cz: b.cz,
      side: isLeft ? 'left' : 'right',
      sortVal: sliceAxis === 'y' ? -b.cz : -b.cy
    };
    if (isLeft) leftCol.push(item);
    else rightCol.push(item);
  }

  // In Simplified mode, keep only ~8 major / high-yield structures per side (prioritized by class + mesh volume,
  // excluding tiny terminal twigs, minor lymph nodes, and small unnamed/sub-branch pieces)
  const filterSimplifiedCol = (col) => {
    const MAX_SIMPLE = 8;
    const skipRx = /\b(lymph node|node|twig|branch of|tributary|septum|trabecul|gingiv|frenulum|ligament of|sheath|bursa|tendon of|sulcus|gyrus|fissure|papill)\b/i;
    const major = col.filter((it) => !skipRx.test(it.name) && it.sys !== 'lymphatic' && it.sys !== 'teeth');
    const pool = major.length >= 4 ? major : col;
    const ranked = pool.slice().sort((a, b) => {
      const scoreA = a.prio + Math.min(45, Math.log10(a.vol * 1e6 + 1) * 12);
      const scoreB = b.prio + Math.min(45, Math.log10(b.vol * 1e6 + 1) * 12);
      return scoreB - scoreA;
    });
    return ranked.slice(0, MAX_SIMPLE);
  };

  const finalLeft = sliceLabelsMode === 'simplified' ? filterSimplifiedCol(leftCol) : leftCol;
  const finalRight = sliceLabelsMode === 'simplified' ? filterSimplifiedCol(rightCol) : rightCol;

  const cmp = (a, b) => (a.sortVal - b.sortVal) || a.name.localeCompare(b.name);
  finalLeft.sort(cmp);
  finalRight.sort(cmp);

  const allItems = finalLeft.concat(finalRight);
  const nextSetKey = `${sliceAxis}|${sliceLabelsMode}|${allItems.map((it) => `${it.side[0]}:${it.key}`).join(',')}`;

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
      const setPoolHover = (active) => {
        line.classList.toggle('is-hover-active', active);
        dot.classList.toggle('is-hover-active', active);
        pill.classList.toggle('is-hover-active', active);
        overlay.classList.toggle('has-hover', active);
        if (active && _sliceSvgEl) _sliceSvgEl.appendChild(line); // bring hovered line to front
      };
      pill.addEventListener('pointerenter', () => setPoolHover(true));
      pill.addEventListener('pointerleave', () => setPoolHover(false));
      dot.addEventListener('pointerenter', () => setPoolHover(true));
      dot.addEventListener('pointerleave', () => setPoolHover(false));
      pill.addEventListener('click', (e) => {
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
        pool.pill.style.display = 'block';
        pool.pill.style.borderColor = it.color;
        if (pool.pill.textContent !== it.name) pool.pill.textContent = it.name;
        const targetCol = it.side === 'left' ? _sliceLeftColEl : _sliceRightColEl;
        if (targetCol) targetCol.appendChild(pool.pill);
      } else {
        pool.pill.style.display = 'none';
        pool.dot.style.display = 'none';
        pool.line.style.display = 'none';
      }
    }
  }

  syncSliceLeaderLines(planeVal);
}

function orientCameraForSliceAxis(axis) {
  if (typeof camera === 'undefined' || typeof controls === 'undefined' || typeof sceneWorldBounds === 'undefined') return;
  if (!axis || axis === 'off') {
    camera.up.set(0, 1, 0);
    return;
  }
  const box = (typeof meshMap !== 'undefined' && meshMap.size > 0 && typeof getActiveRegionsWorldBounds === 'function')
    ? getActiveRegionsWorldBounds()
    : sceneWorldBounds;
  if (!box || box.isEmpty()) return;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const minV = sceneWorldBounds.min[axis];
  const maxV = sceneWorldBounds.max[axis];
  const cutPos = minV + (maxV - minV) * ((typeof slicePercent === 'number' ? slicePercent : 50) / 100);
  const flip = typeof sliceFlip === 'number' ? sliceFlip : 1;

  const vFov = THREE.MathUtils.degToRad(camera.fov || 45) * 0.5;
  const hFov = Math.atan(Math.tan(vFov) * (camera.aspect || 1));

  // Frame the two in-plane axes perpendicular to the cut plane
  let spanH = size.x;
  let spanV = size.y;
  const target = center.clone();
  const dir = new THREE.Vector3(0, 0, 1);

  if (axis === 'y') {
    // Axial (Y cut): anterior (+Z) at top of screen, camera perpendicular to cut face
    spanH = size.x;
    spanV = size.z;
    target.y = cutPos;
    dir.set(0, flip, 0);
    camera.up.set(0, 0, 1);
  } else if (axis === 'z') {
    // Coronal (Z cut): straight anterior-to-posterior view perpendicular to cut face
    spanH = size.x;
    spanV = size.y;
    target.z = cutPos;
    dir.set(0, 0, flip);
    camera.up.set(0, 1, 0);
  } else if (axis === 'x') {
    // Sagittal (X cut): straight lateral view perpendicular to cut face
    spanH = size.z;
    spanV = size.y;
    target.x = cutPos;
    dir.set(flip, 0, 0);
    camera.up.set(0, 1, 0);
  }

  const distV = (Math.max(spanV, 0.15) * 0.5) / Math.tan(vFov);
  const distH = (Math.max(spanH, 0.15) * 0.5) / Math.tan(hFov);
  const dist = Math.max(distV, distH, 0.65) * 1.25;

  targetLerpGoal = target;
  cameraLerpGoal = target.clone().addScaledVector(dir, dist);
  if (typeof requestRender === 'function') requestRender();
}

function updateSlicePlane({ fromSlider = false } = {}) {
  const axisChanged = sliceAxis !== _prevSliceAxis;
  const turningOn = sliceAxis !== 'off' && _prevSliceAxis === 'off';
  const turningOff = sliceAxis === 'off' && _prevSliceAxis !== 'off';
  _prevSliceAxis = sliceAxis;

  if (sliceAxis === 'off') {
    renderer.clippingPlanes = [];
    if (sliceSliderRow) sliceSliderRow.classList.add('hidden');
    hideSliceOverlay();
    if (turningOff) {
      camera.up.set(0, 1, 0);
      meshMap.forEach((m) => {
        if (m?.material && !Array.isArray(m.material)) m.material.needsUpdate = true;
      });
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
    renderer.clippingPlanes = [slicePlane];

    // Mark materials needsUpdate & build mesh bounds cache ONLY once on enable/axis change (never during slider drag)
    if (turningOn) {
      meshMap.forEach((m) => {
        if (m?.material && !Array.isArray(m.material)) m.material.needsUpdate = true;
      });
    }
    if (!fromSlider && (turningOn || axisChanged || !_sliceMeshBounds.length)) {
      buildSliceMeshBoundsCache();
    }
    if (!fromSlider && (turningOn || axisChanged)) {
      orientCameraForSliceAxis(sliceAxis);
    }
    updateSliceCalloutOverlay(pos);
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
}

sliceAxisButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    sliceAxis = btn.dataset.axis || 'off';
    updateSlicePlane({ fromSlider: false });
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
  });

  if (adjustCamera) {
    if (explodeT === 0) {
      resetCameraToOverview();
    } else if (inPhase1) {
      targetLerpGoal = DEFAULT_TARGET.clone();
      cameraLerpGoal = new THREE.Vector3(0, 0.2, 5.2 + 2.0 * phase1U);
    } else {
      const radialCamZ = 7.2;
      const gridCamZ = Math.max(radialCamZ, explodeGridMaxExtent * 1.15);
      targetLerpGoal = DEFAULT_TARGET.clone();
      cameraLerpGoal = new THREE.Vector3(0, 0.1, radialCamZ + (gridCamZ - radialCamZ) * phase2U);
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

function computeSelfMirroredPinCoordinate(key, sourceLocalPt) {
  const mesh = meshMap.get(key);
  if (!mesh) return null;
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox;
  const midX = (box.min.x + box.max.x) / 2;
  const mirroredLocal = new THREE.Vector3(2 * midX - sourceLocalPt.x, sourceLocalPt.y, sourceLocalPt.z);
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
  const worldPt = sourceMesh.localToWorld(sourceLocalPt.clone());
  const skullPt = skullModels.worldToLocal(worldPt);
  const mirroredSkullPt = new THREE.Vector3(2 * midlineX - skullPt.x, skullPt.y, skullPt.z);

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
    const isAlwaysOnTopPin = isMuscle || category === 'origin' || category === 'insertion' || isChainOverridePin;
    const mobilePinScale = isCompactPinViewport ? 0.55 : 1;
    const geo = new THREE.SphereGeometry(localRadius * 0.4 * mobilePinScale, 16, 16);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.1,
      transparent: isAlwaysOnTopPin,
      opacity: 1,
      depthTest: !isAlwaysOnTopPin,
      depthWrite: !isAlwaysOnTopPin
    });

    const dot = new THREE.Mesh(geo, mat);
    dot.position.set(coords[0], coords[1], coords[2]);
    dot.userData = { landmarkName: name, category, baseLocalRadius: localRadius * 0.4 * mobilePinScale };
    if (isAlwaysOnTopPin) {
      dot.renderOrder = 1000;
    }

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
    const hideLabel = pinDisplayMode === 'dots' && !isActive && !isHovered;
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
      const cnFam = (typeof CRANIAL_NERVE_MAP !== 'undefined' && Array.isArray(CRANIAL_NERVE_MAP))
        ? CRANIAL_NERVE_MAP.find((f) => f.rx.test(strippedKey) || f.rx.test(rawKey))
        : (typeof getCourseCranialNerveFamily === 'function' ? getCourseCranialNerveFamily(rawKey) : null);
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
      console.log(`[FasciaAudit] ${fasciaAuditRows.length} non-helper fascia/aponeurosis/retinaculum meshes found:`, fasciaAuditRows);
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
  hoveredKey = hitKey;
  renderer.domElement.style.cursor = hitKey ? 'pointer' : '';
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
    console.log('[Search->Tap]', { query: pathway.title, meshName: primaryMesh?.name, found: Boolean(primaryMesh) });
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
  const cnFam = (typeof CRANIAL_NERVE_MAP !== 'undefined' && item.cnRoman)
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
    ghostGroup.visible &&
    ghostGroup.children.some((c) => c.userData?.isGhostShellMesh)
  );
  meshMap.forEach((mesh, key) => {
    if (hasLightGhostShell) {
      mesh.visible = false;
    } else {
      mesh.visible = !hiddenKeys.has(key);
      setMeshState(mesh, 'ghost');
    }
  });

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
  console.log('[Search->Tap]', { query: rawKey, meshName: cardKey, found: Boolean(cardKey && meshMap.get(cardKey)), hasPartsData: Boolean(cardKey && partsData[cardKey]) });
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
  console.log('[SearchSelect]', item.title || item.key, resolvedItemKey, Boolean(meshMap.get(resolvedItemKey)));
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

  console.log('[Search->Tap]', { query: item.title || item.key, meshName: targetMesh?.name, found: Boolean(targetMesh) });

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
        meshMap.get(k).visible = false;
      }
    });
  }
  searchFocusState = null;
  resetCameraToOverview();
  if (appMode === 'explore') {
    refreshExploreHighlights();
    rebuildPinsForSelectedBone();
  } else {
    resetColors();
    if (targetKey && meshMap.has(targetKey)) {
      setMeshState(meshMap.get(targetKey), isTransitioning ? 'correct' : 'highlight');
    }
  }
}

if (searchInputEl) {
  searchInputEl.addEventListener('input', () => {
    renderSearchResults(searchInputEl.value);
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
let _budgetedGhostMat = null;
const _budgetedContextMeshes = new Map(); // mesh -> original material
let _budgetedContextKeySig = '';
let _budgetedContextActiveKeys = new Set();
let _budgetedContextLock = false;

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
let _windowPulseTarget = null; // { key, mesh, origColorHex, origEmissiveHex, origEmissiveIntensity }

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
    const { key: pKey, mesh, origColorHex, origEmissiveHex, origEmissiveIntensity } = _windowPulseTarget;
    const mat = mesh?.material;
    if (mat && (typeof _budgetedGhostMat === 'undefined' || mat !== _budgetedGhostMat)) {
      if (mat.color && origColorHex !== null) {
        mat.color.setHex(origColorHex);
      }
      if (mat.emissive && origEmissiveHex !== null) {
        mat.emissive.setHex(origEmissiveHex);
        mat.emissiveIntensity = origEmissiveIntensity;
      }
      // Never drop an active Open Window mesh back to translucent when the pulse finishes
      if (typeof _budgetedContextLock === 'boolean' && _budgetedContextLock && _budgetedContextActiveKeys.has(pKey)) {
        mat.transparent = false;
        mat.opacity = 1.0;
        mat.depthWrite = true;
      }
    }
    _windowPulseTarget = null;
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
  let mat = mesh?.material;
  if (!mesh || !mat) return;
  if (typeof _budgetedGhostMat !== 'undefined' && mat === _budgetedGhostMat) return;
  if (!mat.emissive) return;
  // Lazily clone from shared base material so pulsing one mesh never glows sibling meshes
  if (mesh.userData?.baseMaterial && (!mesh.userData.isClonedMat || mat.userData?.__isSharedBaseMat)) {
    mat = mesh.userData.baseMaterial.clone();
    mat.userData.__isSharedBaseMat = false;
    mesh.material = mat;
    mesh.userData.isClonedMat = true;
  }
  const origColorHex = mat.color ? mat.color.getHex() : null;
  const origEmissiveHex = mat.emissive.getHex();
  const origEmissiveIntensity = Number.isFinite(mat.emissiveIntensity) ? mat.emissiveIntensity : 0;
  _windowPulseTarget = { key: meshKey, mesh, origColorHex, origEmissiveHex, origEmissiveIntensity };
  syncHighlightButtonUI();
  const startMs = performance.now();
  const dur = Math.max(250, Number(durationMs) || 4000);
  const tick = (now) => {
    const elapsed = now - startMs;
    const isQuiz = typeof appMode !== 'undefined' && appMode === 'quiz' && typeof quizSessionActive !== 'undefined' && quizSessionActive;
    const activeKey = isQuiz
      ? (typeof targetKey !== 'undefined' ? targetKey : null)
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

function clearBudgetedContextWindow() {
  stopOpenWindowPulse();
  if (_budgetedContextMeshes.size === 0) {
    _budgetedContextActiveKeys.clear();
    _budgetedContextKeySig = '';
    if (typeof syncOpenWindowButtonUI === 'function') syncOpenWindowButtonUI();
    return;
  }
  _budgetedContextMeshes.forEach((rec, mesh) => {
    if (!mesh) return;
    if (rec.wasHiddenByWindow && (!mesh.name || !hiddenKeys.has(mesh.name))) mesh.visible = true;
    mesh.renderOrder = rec.renderOrder;
  });
  _budgetedContextMeshes.clear();
  _budgetedContextActiveKeys.clear();
  _budgetedContextKeySig = '';
  if (typeof syncOpenWindowButtonUI === 'function') syncOpenWindowButtonUI();
  if (typeof updateDissectionUI === 'function') updateDissectionUI();
}

function syncOpenWindowButtonUI() {
  const btns = document.querySelectorAll('.open-window-btn');
  const isActive = Boolean(_budgetedContextLock && _budgetedContextActiveKeys.size > 0);
  const label = uiLang === 'ru'
    ? (isActive ? 'Закрыть окно' : 'Открыть окно')
    : uiLang === 'ar'
      ? (isActive ? 'إغلاق النافذة' : 'فتح نافذة')
      : (isActive ? 'Close Window' : 'Open Window');
  btns.forEach((btn) => {
    btn.classList.toggle('active', isActive);
    btn.textContent = label;
    btn.setAttribute('aria-pressed', String(isActive));
  });
}

function toggleOpenWindowForKey(winKey) {
  if (!winKey || !meshMap.has(winKey)) return;
  const isActive = Boolean(_budgetedContextLock && _budgetedContextActiveKeys.size > 0);
  if (isActive) {
    _budgetedContextLock = false;
    clearBudgetedContextWindow();
    if (appMode === 'explore') {
      refreshExploreHighlights();
    } else if (targetKey && meshMap.has(targetKey)) {
      setMeshState(meshMap.get(targetKey), isTransitioning ? 'correct' : 'highlight');
      requestRender();
    }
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
    // Hide direct camera-ray blockers cleanly for a 100% unobstructed cutout window
    mesh.visible = false;
    const k = keyByMesh.get(mesh) || mesh.name || '';
    if (k) {
      _budgetedContextActiveKeys.add(k);
      hiddenNames.push(k);
    }
  }

  // Raise target renderOrder so it renders crisply inside the cutout window
  for (let i = 0; i < targetMeshes.length; i++) {
    const tm = targetMeshes[i];
    if (tm && tm.isMesh) {
      if (!_budgetedContextMeshes.has(tm)) {
        _budgetedContextMeshes.set(tm, { wasHiddenByWindow: false, renderOrder: tm.renderOrder });
      }
      tm.renderOrder = 10;
    }
  }

  console.log('[ContextWindow:Raycast]', {
    targets: keyArr,
    raysCast: offsets.length,
    blockerCount: sortedBlockers.length,
    hiddenNames
  });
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

function refreshExploreHighlights() {
  requestRender();
  if (typeof updateFloatingShowAllPill === 'function') updateFloatingShowAllPill();
  if (isolatedKeys.size > 0) {
    meshMap.forEach((mesh, key) => {
      if (!isolatedKeys.has(key)) return;
      if (selectedExploreKeys.has(key) || key === selectedExploreKey) {
        setMeshState(mesh, 'highlight');
      } else if (key === hoveredKey) {
        setMeshState(mesh, 'hover');
      } else {
        setMeshState(mesh, 'isolated');
      }
    });
    return;
  }

  if (isolatedKey && meshMap.has(isolatedKey)) {
    const isolatedSys = getSystemIdForEntry(partsData[isolatedKey]);
    const showGhostedContext = boneOpacity < 0.99;
    meshMap.forEach((mesh, key) => {
      if (key === isolatedKey) {
        mesh.visible = true;
        setMeshState(mesh, 'isolated');
      } else if (
        isolatedSys === 'bone' &&
        showNervesWhenIsolated &&
        layerVisibility.nerve &&
        mesh.userData?.system === 'nerve'
      ) {
        mesh.visible = !hiddenKeys.has(key);
        setMeshState(mesh, key === hoveredKey ? 'hover' : 'base');
      } else if (showGhostedContext) {
        // Route background ghosting strictly through single-draw-call __ghost_shell_merged__
        requestLightGhostShell();
        mesh.visible = false;
      } else {
        // Hide non-isolated meshes instead of ghosting thousands of transparent meshes
        mesh.visible = false;
      }
    });
    return;
  }

  if (fadeOthersKey && meshMap.has(fadeOthersKey)) {
    // Tier A: pure __ghost_shell_merged__ (no HD neighbor ghosting)
    clearBudgetedContextWindow();
    requestLightGhostShell();
    meshMap.forEach((mesh, key) => {
      if (key === fadeOthersKey) {
        mesh.visible = !hiddenKeys.has(key);
        setMeshState(mesh, 'isolated');
      } else {
        mesh.visible = false;
      }
    });
    return;
  }

  // Never let __ghost_shell_merged__ cover the anterior abdomen when the 9-region grid is active (desktop & touch)
  if (typeof abdomenGridActive === 'boolean' && abdomenGridActive && typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup) {
    tempGhostBodyGroup.traverse((c) => {
      if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = false;
    });
  }

  if (typeof abdomenGridActive === 'boolean' && abdomenGridActive && activeAbdomenCellId && activeAbdomenOrganKeys && activeAbdomenWallKeys && (activeAbdomenOrganKeys.size > 0 || activeAbdomenWallKeys.size > 0)) {
    meshMap.forEach((mesh, key) => {
      mesh.visible = !hiddenKeys.has(key);
      if (activeAbdomenOrganKeys.has(key)) {
        setMeshState(mesh, key === hoveredKey ? 'hover' : 'isolated');
      } else if (activeAbdomenWallKeys.has(key)) {
        setMeshState(mesh, key === hoveredKey ? 'hover' : 'abdomen-wall');
      } else {
        setMeshState(mesh, 'ghost');
      }
    });
    return;
  }

  // Use single-draw-call __ghost_shell_merged__ whenever a cross-region course overlay is active
  if (typeof tempCourseOverlayGroup !== 'undefined' && tempCourseOverlayGroup && tempCourseOverlayGroup.children.length > 0) {
    if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
    const hasLightOverlayGhost = Boolean(
      typeof tempGhostBodyGroup !== 'undefined' &&
      tempGhostBodyGroup &&
      tempGhostBodyGroup.visible &&
      tempGhostBodyGroup.children.some((c) => c.userData?.isGhostShellMesh)
    );
    meshMap.forEach((mesh, key) => {
      if (hasLightOverlayGhost) {
        mesh.visible = false;
      } else {
        mesh.visible = !hiddenKeys.has(key);
        setMeshState(mesh, 'ghost');
      }
    });
    return;
  }

  if (activeCourseTraceKey && activeCourseTraceKeys && activeCourseTraceKeys.size > 0) {
    if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
    // Tier A: pure __ghost_shell_merged__ (no HD neighbor ghosting)
    clearBudgetedContextWindow();
    const isNerveTrace = Boolean(typeof getCourseCranialNerveFamily === 'function' && getCourseCranialNerveFamily(activeCourseTraceKey));
    const hasLightGhostShell = Boolean(
      tempGhostBodyGroup &&
      tempGhostBodyGroup.visible &&
      tempGhostBodyGroup.children.some((c) => c.userData?.isGhostShellMesh)
    );
    meshMap.forEach((mesh, key) => {
      if (activeCourseTraceKeys.has(key)) {
        mesh.visible = true;
        // Exempt traced chain meshes from any clipping planes
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (m && Array.isArray(m.clippingPlanes) && m.clippingPlanes.length > 0) {
              m.clippingPlanes = [];
              m.needsUpdate = true;
            }
          });
        }
        if (key === hoveredKey) setMeshState(mesh, 'hover');
        else setMeshState(mesh, isNerveTrace ? 'pathway-highlight' : 'isolated');
      } else if (activeCourseTraceTargetKeys && activeCourseTraceTargetKeys.has(key)) {
        mesh.visible = true;
        setMeshState(mesh, key === hoveredKey ? 'hover' : 'target-soft');
      } else if (hasLightGhostShell) {
        // Lightweight ghost_body.glb replaces all high-res non-course ghost meshes (huge FPS/draw-call win)
        mesh.visible = false;
      } else {
        mesh.visible = !hiddenKeys.has(key);
        setMeshState(mesh, 'ghost');
      }
    });
    return;
  }

  if (activeSurgicalRegionKeys && activeSurgicalRegionId && activeSurgicalRegionKeys.size > 0) {
    if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
    if (surgicalViewMode === 'normal') {
      meshMap.forEach((mesh, key) => {
        mesh.visible = !hiddenKeys.has(key);
        if (activeSurgicalRegionBoneKeys && activeSurgicalRegionBoneKeys.has(key)) {
          setMeshState(mesh, key === hoveredKey ? 'hover' : 'base');
        } else if (activeSurgicalRegionKeys.has(key)) {
          setMeshState(mesh, key === hoveredKey ? 'hover' : 'isolated');
        } else {
          setMeshState(mesh, key === hoveredKey ? 'hover' : 'base');
        }
      });
      return;
    }
    if (surgicalViewMode === 'isolate') {
      meshMap.forEach((mesh, key) => {
        const isBone = activeSurgicalRegionBoneKeys && activeSurgicalRegionBoneKeys.has(key);
        const isPrimary = activeSurgicalRegionKeys.has(key);
        const isNerveKey = activeSurgicalNerveKeys && activeSurgicalNerveKeys.has(key);
        const isVesselKey = activeSurgicalVesselKeys && activeSurgicalVesselKeys.has(key);
        const isPassNerve = surgicalIsolateNerves && isNerveKey;
        const isPassVessel = surgicalIsolateVessels && isVesselKey;
        const blockedByLayerCheck = (!surgicalIsolateNerves && isNerveKey) || (!surgicalIsolateVessels && isVesselKey);
        if (hiddenKeys.has(key)) {
          mesh.visible = false;
          return;
        }
        if (isPassNerve || isPassVessel) {
          mesh.visible = true;
          setMeshState(mesh, key === hoveredKey ? 'hover' : 'base');
        } else if (isBone) {
          mesh.visible = true;
          setMeshState(mesh, key === hoveredKey ? 'hover' : 'region-bone');
        } else if (isPrimary && !blockedByLayerCheck) {
          mesh.visible = true;
          setMeshState(mesh, key === hoveredKey ? 'hover' : 'isolated');
        } else {
          mesh.visible = false;
        }
      });
      if (typeof applySurgicalClipPlanes === 'function') applySurgicalClipPlanes();
      return;
    }
    // Default / 'fade' mode: reuse single-draw-call merged ghost_body.glb when mounted
    const hasLightRegionGhost = Boolean(
      tempGhostBodyGroup &&
      tempGhostBodyGroup.visible &&
      tempGhostBodyGroup.children.some((c) => c.userData?.isGhostShellMesh)
    );
    meshMap.forEach((mesh, key) => {
      const isBone = activeSurgicalRegionBoneKeys && activeSurgicalRegionBoneKeys.has(key);
      const isPrimary = activeSurgicalRegionKeys.has(key);
      const isNerveKey = activeSurgicalNerveKeys && activeSurgicalNerveKeys.has(key);
      const isVesselKey = activeSurgicalVesselKeys && activeSurgicalVesselKeys.has(key);
      const isPassNerve = surgicalIsolateNerves && isNerveKey;
      const isPassVessel = surgicalIsolateVessels && isVesselKey;
      const blockedByLayerCheck = (!surgicalIsolateNerves && isNerveKey) || (!surgicalIsolateVessels && isVesselKey);
      if (hiddenKeys.has(key)) {
        mesh.visible = false;
        return;
      }
      if (isPassNerve || isPassVessel) {
        mesh.visible = true;
        setMeshState(mesh, key === hoveredKey ? 'hover' : 'base');
      } else if (isBone) {
        mesh.visible = true;
        setMeshState(mesh, key === hoveredKey ? 'hover' : 'region-bone');
      } else if (isPrimary && !blockedByLayerCheck) {
        mesh.visible = true;
        setMeshState(mesh, key === hoveredKey ? 'hover' : 'isolated');
      } else if (hasLightRegionGhost) {
        mesh.visible = false;
      } else {
        // Keep __ghost_shell_merged__ active while a Head/Neck region filter is selected;
        // never fall back to HD per-mesh ghosting when clicking empty canvas background
        requestLightGhostShell();
        mesh.visible = false;
      }
    });
    if (typeof applySurgicalClipPlanes === 'function') applySurgicalClipPlanes();
    return;
  }

  if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();

  if (searchFocusState?.kind === 'pathway') {
    requestLightGhostShell();
    meshMap.forEach((mesh, key) => {
      if (searchFocusState.nerveKeys.has(key)) {
        mesh.visible = true;
        setMeshState(mesh, 'pathway-highlight');
      } else if (searchFocusState.originKeys.has(key)) {
        mesh.visible = true;
        setMeshState(mesh, 'origin-semi');
      } else if (searchFocusState.contextBoneKeys.has(key)) {
        mesh.visible = true;
        setMeshState(mesh, 'semi');
      } else {
        mesh.visible = false;
      }
    });
    return;
  }

  if (searchFocusState && meshMap.has(searchFocusState.targetKey)) {
    const isCnTarget = Boolean(
      typeof getCourseCranialNerveFamily === 'function' &&
      getCourseCranialNerveFamily(searchFocusState.targetKey)
    );
    if (isCnTarget) {
      // Tier A: Cranial nerve search uses pure whole-body lightweight __ghost_shell_merged__
      clearBudgetedContextWindow();
      requestLightGhostShell();
      meshMap.forEach((mesh, key) => {
        if (key === searchFocusState.targetKey) {
          mesh.visible = true;
          setMeshState(mesh, searchFocusState.isPinFocus ? 'isolated' : 'highlight');
        } else if (searchFocusState.neighborKeys && searchFocusState.neighborKeys.has(key)) {
          mesh.visible = true;
          setMeshState(mesh, key === hoveredKey ? 'hover' : 'base');
        } else {
          mesh.visible = false;
        }
      });
    } else {
      // Tier B: Deep non-CN search keeps rest of body normal/opaque and hides only direct raycast blockers
      const ctxSet = applyBudgetedContextWindow([searchFocusState.targetKey]);
      meshMap.forEach((mesh, key) => {
        if (key === searchFocusState.targetKey) {
          mesh.visible = true;
          setMeshState(mesh, searchFocusState.isPinFocus ? 'isolated' : 'highlight');
        } else if (ctxSet.has(key)) {
          mesh.visible = false;
        } else {
          mesh.visible = !hiddenKeys.has(key);
        }
      });
    }
    return;
  }

  // Restore any local budgeted context materials when leaving ghost/fade/trace/search modes
  // (never clear while _budgetedContextLock is active from Step 12, so hover doesn't slam the window shut)
  if (!_budgetedContextLock) {
    clearBudgetedContextWindow();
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

  // Hide __ghost_shell_merged__ only when leaving ALL ghost/fade/trace/search/region modes
  if (typeof tempGhostBodyGroup !== 'undefined' && tempGhostBodyGroup && !fadeOthersKey && !isolatedKey && !searchFocusState && !activeCourseTraceKey && !activeSurgicalRegionId && !(typeof tempCourseOverlayGroup !== 'undefined' && tempCourseOverlayGroup && tempCourseOverlayGroup.children.length > 0)) {
    tempGhostBodyGroup.traverse((c) => {
      if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = false;
    });
  } else {
    ensureRegionGhostVisible();
  }

  // Restore exact visibility state when leaving Isolate mode (protect active cutout window blockers)
  meshMap.forEach((mesh, key) => {
    if (_budgetedContextLock && _budgetedContextActiveKeys.has(key)) {
      if (mesh.visible) mesh.visible = false;
      return;
    }
    const shouldBeVisible = !hiddenKeys.has(key);
    if (mesh.visible !== shouldBeVisible) mesh.visible = shouldBeVisible;
  });
  resetColors();
  if (hoveredKey && hoveredKey !== selectedExploreKey && !selectedExploreKeys.has(hoveredKey) && meshMap.has(hoveredKey)) {
    setMeshState(meshMap.get(hoveredKey), 'hover');
  }
  selectedExploreKeys.forEach((key) => {
    if (meshMap.has(key)) {
      setMeshState(meshMap.get(key), 'highlight');
    }
  });
  if (selectedExploreKey && !selectedExploreKeys.has(selectedExploreKey) && meshMap.has(selectedExploreKey)) {
    setMeshState(meshMap.get(selectedExploreKey), 'highlight');
  }
}

function setAppMode(mode) {
  if (mode === appMode) return;
  appMode = mode;

  modeButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === appMode);
  });

  if (appMode === 'explore') {
    if (transitionTimer) {
      clearTimeout(transitionTimer);
      transitionTimer = null;
      isTransitioning = false;
    }
    if (quizSessionActive) {
      stopQuizTimer();
      quizSessionActive = false;
      if (startQuizBtn) startQuizBtn.classList.remove('hidden');
      if (endQuizBtn) endQuizBtn.classList.add('hidden');
      if (quizActiveControlsEl) quizActiveControlsEl.classList.add('hidden');
    }
    restoreQuizVisualState();

    quizPanel.classList.add('hidden');
    explorePanel.classList.remove('hidden');
    hoveredKey = null;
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
      meshMap.forEach((mesh, key) => {
        mesh.visible = !hiddenKeys.has(key);
      });
    }
    editPinsMode = false;
    hoveredKey = null;
    clearActivePins();
    if (searchFocusState) clearSearchFocus();
    if (typeof hideFloatingInfoSheet === 'function') hideFloatingInfoSheet();
    if (typeof updateMultiSelectUI === 'function') updateMultiSelectUI();

    explorePanel.classList.add('hidden');
    quizPanel.classList.remove('hidden');
    renderer.domElement.style.cursor = '';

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

function updateMultiSelectUI() {
  const selCount = selectedExploreKeys.size;
  if (multiSelectBtn) {
    multiSelectBtn.classList.toggle('active', multiSelectMode);
    multiSelectBtn.setAttribute('aria-pressed', String(multiSelectMode));
    multiSelectBtn.textContent = multiSelectMode ? 'Multi-Select: ON' : 'Multi-Select';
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
}

function setMultiSelectMode(forceState) {
  multiSelectMode = typeof forceState === 'boolean' ? forceState : !multiSelectMode;
  if (multiSelectMode && hideMode) {
    toggleHideMode(false);
  }
  updateMultiSelectUI();
}

function isolateSelectedGroup() {
  if (selectedExploreKeys.size === 0) return;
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

function clearExploreSelection() {
  selectedExploreKeys.clear();
  selectedExploreKey = null;
  selectedSubSurface = null;
  activeLandmarkName = null;
  editPinsMode = false;
  clearActivePins();
  refreshExploreHighlights();
  updateMultiSelectUI();
  renderExploreCard(null);
}

if (multiSelectBtn) {
  multiSelectBtn.addEventListener('click', () => setMultiSelectMode());
}
if (isolateSelectedBtn) {
  isolateSelectedBtn.addEventListener('click', isolateSelectedGroup);
}
if (clearIsolateBtn) {
  clearIsolateBtn.addEventListener('click', clearGroupIsolation);
}
if (clearSelectionBtn) {
  clearSelectionBtn.addEventListener('click', clearExploreSelection);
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
    renderer.domElement.style.cursor = '';
    loadGLBHeadNeck().catch((err) => console.warn('Restore region after global search failed:', err));
    return;
  }
  meshMap.forEach((mesh, key) => {
    mesh.visible = !hiddenKeys.has(key);
  });
  editPinsMode = false;
  hoveredKey = null;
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
  const hits = raycaster.intersectObjects(objects, false);
  if (sliceAxis === 'off') return hits;
  return hits.filter((h) => slicePlane.distanceToPoint(h.point) >= 0);
}

function raycastBoneHit(clientX, clientY, targetMeshes) {
  if (!targetMeshes.length) return null;
  setPointerFromEvent(clientX, clientY);
  const hits = intersectUnclippedObjects(targetMeshes);
  return hits.length > 0 ? hits[0] : null;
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

function renderExploreCard(key) {
  if (!key || !partsData[key]) {
    exploreCard.classList.add('hidden');
    exploreCard.innerHTML = '';
    exploreEmpty.classList.remove('hidden');
    if (typeof hideFloatingInfoSheet === 'function') hideFloatingInfoSheet();
    return;
  }

  const isNewKey = exploreCard.dataset.currentKey !== key;
  if (isNewKey && activeCourseTraceKey && activeCourseTraceKey !== key) {
    clearCourseTrace({ skipRefresh: true });
    refreshExploreHighlights();
  }
  exploreCard.dataset.currentKey = key;

  const entry = partsData[key];
  const isMuscle = getSystemIdForEntry(entry) === 'muscle';
  const enName = formatCapitalized(entry.answers?.en?.[0] || key);
  const laName = formatCapitalized(entry.answers?.la?.[0] || '');
  const primaryTitle = formatCapitalized(getDisplayName(key));
  const secondaryTitle = (langMode === 'ru' || langMode === 'ar' || (langMode === 'both' && (uiLang === 'ru' || uiLang === 'ar')))
    ? laName
    : (langMode === 'la' ? enName : laName);
  const landmarks = entry.landmarks || {};
  const pins = getEffectiveBonePins(key);
  const pinCount = Object.keys(pins).length;
  const isIsolated = isolatedKey === key;

  exploreEmpty.classList.add('hidden');
  exploreCard.classList.remove('hidden');
  exploreCard.innerHTML = '';
  if (typeof showFloatingInfoSheet === 'function') {
    showFloatingInfoSheet({ resetExpanded: isNewKey });
  }
  if (typeof onWalkthroughStructureSelected === 'function') {
    onWalkthroughStructureSelected();
  }

  // Header
  const header = document.createElement('div');
  header.className = 'explore-card-header';

  const titleRow = document.createElement('div');
  titleRow.className = 'explore-title-row';

  const enEl = document.createElement('div');
  enEl.className = 'explore-en';
  if (langMode === 'ar' || (langMode === 'both' && uiLang === 'ar')) enEl.dir = 'rtl';
  else if (langMode === 'ru' || langMode === 'en' || langMode === 'la') enEl.dir = 'ltr';
  const cnCardFam = typeof getCourseCranialNerveFamily === 'function' ? getCourseCranialNerveFamily(key) : null;
  enEl.textContent = (cnCardFam && !new RegExp(`\\b${cnCardFam.roman.replace(/\s+/g, '\\s*')}\\b`, 'i').test(primaryTitle))
    ? `${cnCardFam.roman} — ${primaryTitle}`
    : primaryTitle;

  const rightHeaderControls = document.createElement('div');
  rightHeaderControls.style.display = 'flex';
  rightHeaderControls.style.alignItems = 'center';
  rightHeaderControls.style.gap = '6px';

  const starBtn = createBookmarkStarButton(key);
  const speakLang = (langMode === 'ar' || (langMode === 'both' && uiLang === 'ar'))
    ? 'ar-SA'
    : (langMode === 'ru' || (langMode === 'both' && uiLang === 'ru'))
      ? 'ru-RU'
      : 'en-US';
  const speakBtn = typeof createSpeakButton === 'function'
    ? createSpeakButton(() => primaryTitle, speakLang)
    : null;
  const fmaEl = document.createElement('span');
  fmaEl.className = 'explore-fma';
  fmaEl.textContent = String(key).replace(/\.(l|r)$/i, '');

  if (speakBtn) rightHeaderControls.appendChild(speakBtn);
  rightHeaderControls.appendChild(starBtn);
  if (typeof copyShareableViewLink === 'function') {
    const copyLinkBtn = document.createElement('button');
    copyLinkBtn.type = 'button';
    copyLinkBtn.className = 'star-btn copy-link-header-btn';
    copyLinkBtn.title = tUI('copyLinkBtn');
    copyLinkBtn.setAttribute('aria-label', tUI('copyLinkBtn'));
    copyLinkBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
    copyLinkBtn.style.display = 'inline-flex';
    copyLinkBtn.style.alignItems = 'center';
    copyLinkBtn.style.justifyContent = 'center';
    copyLinkBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyShareableViewLink();
    });
    rightHeaderControls.appendChild(copyLinkBtn);
  }
  rightHeaderControls.appendChild(fmaEl);
  titleRow.appendChild(enEl);
  titleRow.appendChild(rightHeaderControls);
  header.appendChild(titleRow);

  if (secondaryTitle && (langMode === 'both' || secondaryTitle.toLowerCase() !== primaryTitle.toLowerCase())) {
    const laEl = document.createElement('div');
    laEl.className = 'explore-la';
    laEl.textContent = secondaryTitle;
    header.appendChild(laEl);
  }
  if (cnCardFam && cnCardFam.foramen && cnCardFam.target) {
    const ftEl = document.createElement('div');
    ftEl.className = 'explore-subsurface';
    const ftLabel = uiLang === 'ru' ? 'Отверстие → Цель' : uiLang === 'ar' ? 'الثقبة ← الهدف' : 'Exit Foramen → Target';
    const ftForamen = cnCardFam.foramen[uiLang] || cnCardFam.foramen.en;
    const ftTarget = cnCardFam.target[uiLang] || cnCardFam.target.en;
    ftEl.textContent = `${ftLabel}: ${ftForamen} → ${ftTarget}`;
    header.appendChild(ftEl);
  }
  if (selectedSubSurface) {
    const subEl = document.createElement('div');
    subEl.className = 'explore-subsurface';
    subEl.textContent = `Surface: ${selectedSubSurface}`;
    header.appendChild(subEl);
  }
  exploreCard.appendChild(header);

  // Action Toolbar: Center | Fade Others | Isolate | Show All | Edit Pins | Copy Link
  const actions = document.createElement('div');
  actions.className = 'explore-actions';

  const centerBtn = document.createElement('button');
  centerBtn.type = 'button';
  centerBtn.className = 'action-btn';
  centerBtn.textContent = tUI('centerBtn');
  centerBtn.addEventListener('click', () => focusCameraOnBone(key));

  const isFaded = fadeOthersKey === key;
  const fadeOthersBtn = document.createElement('button');
  fadeOthersBtn.type = 'button';
  fadeOthersBtn.className = `action-btn${isFaded ? ' active' : ''}`;
  fadeOthersBtn.textContent = tUI('fadeOthersBtn');
  fadeOthersBtn.addEventListener('click', toggleFadeOthersSelected);

  const isolateBtn = document.createElement('button');
  isolateBtn.type = 'button';
  isolateBtn.className = `action-btn${isIsolated ? ' active' : ''}`;
  isolateBtn.textContent = isIsolated ? tUI('isolatedBtn') : tUI('isolateBtn');
  isolateBtn.addEventListener('click', toggleIsolateSelected);

  const showAllBtn = document.createElement('button');
  showAllBtn.type = 'button';
  showAllBtn.className = 'action-btn';
  showAllBtn.textContent = tUI('showAllBtn');
  showAllBtn.title = 'Show all bones and reset camera';
  showAllBtn.addEventListener('click', showAllAndResetExplore);

  const editPinsBtn = document.createElement('button');
  editPinsBtn.type = 'button';
  editPinsBtn.className = `action-btn${editPinsMode ? ' active-edit' : ''}`;
  editPinsBtn.textContent = editPinsMode ? tUI('editingBtn') : tUI('editPinsBtn');
  editPinsBtn.addEventListener('click', toggleEditPins);

  if (_windowPulseTarget && _windowPulseTarget.key !== key) {
    stopHighlightPulse();
  }
  const hasTrace = typeof isCourseTraceEligible === 'function' && isCourseTraceEligible(key);
  const isWindowOpen = Boolean(_budgetedContextLock && _budgetedContextActiveKeys.size > 0);
  const openWindowBtn = document.createElement('button');
  openWindowBtn.type = 'button';
  openWindowBtn.className = `action-btn open-window-btn${isWindowOpen ? ' active' : ''}`;
  openWindowBtn.textContent = uiLang === 'ru'
    ? (isWindowOpen ? 'Закрыть окно' : 'Открыть окно')
    : uiLang === 'ar'
      ? (isWindowOpen ? 'إغلاق النافذة' : 'فتح نافذة')
      : (isWindowOpen ? 'Close Window' : 'Open Window');
  openWindowBtn.setAttribute('aria-pressed', String(isWindowOpen));
  openWindowBtn.addEventListener('click', toggleOpenWindowSelected);

  const isHighlighting = Boolean(_windowPulseTarget && _windowPulseTarget.key === key);
  const highlightBtn = document.createElement('button');
  highlightBtn.type = 'button';
  highlightBtn.dataset.key = key;
  highlightBtn.className = `action-btn highlight-btn${isHighlighting ? ' active' : ''}`;
  highlightBtn.textContent = uiLang === 'ru'
    ? 'Подсветка'
    : uiLang === 'ar'
      ? 'تمييز'
      : 'Highlight';
  highlightBtn.setAttribute('aria-pressed', String(isHighlighting));
  highlightBtn.addEventListener('click', () => pulseHighlightMesh(key, 4000));

  // Row 1 (3 cols): Center · Open Window · Highlight
  actions.appendChild(centerBtn);
  actions.appendChild(openWindowBtn);
  actions.appendChild(highlightBtn);
  // Row 2 (3 cols): Fade Others · Isolate · Show All
  actions.appendChild(fadeOthersBtn);
  actions.appendChild(isolateBtn);
  actions.appendChild(showAllBtn);
  // Row 3: Trace Course + Edit Pins (2 balanced cols when eligible) or Edit Pins (full-width)
  if (hasTrace) {
    const isTracing = activeCourseTraceKey === key;
    const traceBtn = document.createElement('button');
    traceBtn.type = 'button';
    traceBtn.className = `action-btn trace-course-btn half-span${isTracing ? ' active' : ''}`;
    traceBtn.textContent = uiLang === 'ru'
      ? (isTracing ? 'Ход показан' : 'Проследить ход')
      : uiLang === 'ar'
        ? (isTracing ? 'المسار ظاهر' : 'تتبع المسار')
        : (isTracing ? 'Tracing Course' : 'Trace Course');
    traceBtn.addEventListener('click', () => toggleCourseTrace(key));
    editPinsBtn.classList.add('half-span');
    actions.appendChild(traceBtn);
  } else {
    editPinsBtn.classList.add('full-span');
  }
  actions.appendChild(editPinsBtn);
  exploreCard.appendChild(actions);

  // Co-isolate Nerves toggle when a bone is isolated (so cranial nerves remain solid alongside sphenoid/skull base)
  if (isIsolated && getSystemIdForEntry(entry) === 'bone') {
    const coRow = document.createElement('label');
    coRow.className = 'mirror-toggle';

    const coCheck = document.createElement('input');
    coCheck.type = 'checkbox';
    coCheck.checked = showNervesWhenIsolated && Boolean(layerVisibility.nerve);
    coCheck.addEventListener('change', () => {
      showNervesWhenIsolated = coCheck.checked;
      if (showNervesWhenIsolated && !layerVisibility.nerve) {
        setLayerVisibility('nerve', true);
        renderLayersPanel();
      }
      refreshExploreHighlights();
    });

    const coText = document.createElement('span');
    coText.textContent = 'Keep Nerves visible while isolated (use Bones slider above to ghost)';
    coRow.appendChild(coCheck);
    coRow.appendChild(coText);
    exploreCard.appendChild(coRow);
  }

  // 3-State Landmark Pins Control: Hide | Dots Only | Dots + Names
  const pinModeWrap = document.createElement('div');
  pinModeWrap.className = 'pin-mode-wrap';

  const pinModeLabel = document.createElement('div');
  pinModeLabel.className = 'pin-mode-label';
  pinModeLabel.innerHTML = `<span>${tUI('landmarkPinsLabel')}</span><span>${pinCount} ${tUI('placedSuffix')}</span>`;
  pinModeWrap.appendChild(pinModeLabel);

  const pinModeToggle = document.createElement('div');
  pinModeToggle.className = 'pin-mode-toggle';
  pinModeToggle.setAttribute('role', 'group');
  pinModeToggle.setAttribute('aria-label', 'Landmark pin display mode');

  [
    { id: 'hide', label: tUI('pinModeHide') },
    { id: 'dots', label: tUI('pinModeDots') },
    { id: 'labels', label: tUI('pinModeLabels') }
  ].forEach(({ id, label }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pin-mode-btn${pinDisplayMode === id ? ' active' : ''}`;
    btn.textContent = label;
    btn.addEventListener('click', () => setPinDisplayMode(id));
    pinModeToggle.appendChild(btn);
  });

  pinModeWrap.appendChild(pinModeToggle);
  exploreCard.appendChild(pinModeWrap);

  // Compact plain-text Course Lineage block (nerves, arteries, veins only)
  if (typeof getCourseLineageSteps === 'function') {
    const courseSteps = getCourseLineageSteps(key);
    if (Array.isArray(courseSteps) && courseSteps.length > 1) {
      const courseWrap = document.createElement('div');
      courseWrap.className = 'course-lineage-box';
      courseWrap.style.cssText = 'margin:10px 0;padding:8px 10px;border-radius:8px;background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.22);font-size:0.78rem;line-height:1.45;color:var(--text-muted, #cbd5e1);';

      const courseLbl = document.createElement('div');
      courseLbl.style.cssText = 'font-size:0.68rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:4px;';
      courseLbl.style.color = courseSteps[0].color || '#38bdf8';
      courseLbl.textContent = uiLang === 'ru' ? 'ХОД / ЦЕПОЧКА' : uiLang === 'ar' ? 'المسار' : 'COURSE';
      courseWrap.appendChild(courseLbl);

      const flowEl = document.createElement('div');
      flowEl.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:3px 4px;';
      courseSteps.forEach((step, idx) => {
        if (idx > 0) {
          const arrow = document.createElement('span');
          arrow.textContent = '→';
          arrow.style.cssText = 'opacity:0.55;font-weight:600;';
          flowEl.appendChild(arrow);
        }
        const canJump = Boolean(!step.isSelected && step.key && meshMap.has(step.key));
        const nodeEl = document.createElement(canJump ? 'button' : 'span');
        if (canJump) {
          nodeEl.type = 'button';
          nodeEl.style.cssText = 'background:none;border:none;padding:0;margin:0;color:inherit;font:inherit;cursor:pointer;text-decoration:underline;text-decoration-color:rgba(148,163,184,0.45);text-underline-offset:2px;';
          nodeEl.addEventListener('click', () => {
            selectedExploreKey = step.key;
            renderExploreCard(step.key);
            refreshExploreHighlights();
            focusCameraOnBone(step.key);
          });
        } else if (step.isSelected) {
          nodeEl.style.cssText = `font-weight:700;color:${step.color || '#f8fafc'};`;
        } else if (step.isOrigin) {
          nodeEl.style.cssText = 'font-weight:600;color:#e2e8f0;';
        }
        nodeEl.textContent = step.label;
        flowEl.appendChild(nodeEl);
      });
      courseWrap.appendChild(flowEl);
      exploreCard.appendChild(courseWrap);
    }
  }

  // Muscle Color Key Legend (Origin = Red, Insertion = Blue, Action = Gold Arrow)
  if (isMuscle) {
    const legend = document.createElement('div');
    legend.className = 'muscle-legend';
    legend.innerHTML =
      `<span class="legend-item"><span class="legend-dot origin"></span>${tUI('originLabel')}</span>` +
      `<span class="legend-item"><span class="legend-dot insertion"></span>${tUI('insertionLabel')}</span>` +
      `<span class="legend-item"><span class="legend-arrow">➔</span>${tUI('pullDirection')}</span>`;
    exploreCard.appendChild(legend);
  }

  // Pin Calibration Box (when Edit Pins mode is active)
  if (editPinsMode) {
    const calBox = document.createElement('div');
    calBox.className = 'calibration-box';

    const calHeader = document.createElement('div');
    calHeader.className = 'calibration-header';

    const calTitle = document.createElement('span');
    calTitle.className = 'calibration-title';
    calTitle.textContent = 'Pin Calibration';

    const copyGroup = document.createElement('div');
    copyGroup.className = 'calibration-copy-group';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'mini-btn accent';
    const pairKey = entry.pair && partsData[entry.pair] ? entry.pair : null;
    copyBtn.textContent = pairKey ? 'Copy Pair JSON' : 'Copy JSON';
    copyBtn.addEventListener('click', async () => {
      const currentPins = serializePinsForExport(key);
      const customAction = savedActions[key];
      let snippet;
      if (pairKey) {
        const pairPins = serializePinsForExport(pairKey);
        const payload = {
          [key]: { landmarkPins: currentPins, ...(customAction ? { actionLabel: customAction } : {}) },
          [pairKey]: { landmarkPins: pairPins, ...(savedActions[pairKey] ? { actionLabel: savedActions[pairKey] } : {}) }
        };
        snippet = JSON.stringify(payload, null, 2);
      } else {
        snippet = `"landmarkPins": ${JSON.stringify(currentPins, null, 2)}`;
        if (customAction) {
          snippet += `,\n"actionLabel": ${JSON.stringify(customAction)}`;
        }
      }
      const ok = await copyTextToClipboard(snippet);
      const prevLabel = pairKey ? 'Copy Pair JSON' : 'Copy JSON';
      copyBtn.textContent = ok ? 'Copied!' : 'Copy failed';
      setTimeout(() => { copyBtn.textContent = prevLabel; }, 1400);
    });
    copyGroup.appendChild(copyBtn);

    const copyAllBtn = document.createElement('button');
    copyAllBtn.type = 'button';
    copyAllBtn.className = 'mini-btn';
    copyAllBtn.textContent = 'Copy All';
    copyAllBtn.title = 'Copy pins for all calibrated structures';
    copyAllBtn.addEventListener('click', async () => {
      const allPins = {};
      Object.keys(partsData).forEach((k) => {
        const bp = serializePinsForExport(k);
        if (Object.keys(bp).length > 0) allPins[k] = bp;
      });
      const ok = await copyTextToClipboard(JSON.stringify(allPins, null, 2));
      copyAllBtn.textContent = ok ? 'Copied!' : 'Failed';
      setTimeout(() => { copyAllBtn.textContent = 'Copy All'; }, 1400);
    });
    copyGroup.appendChild(copyAllBtn);

    calHeader.appendChild(calTitle);
    calHeader.appendChild(copyGroup);
    calBox.appendChild(calHeader);

    // Muscle-specific Pin Type selector (Origin / Insertion / Other)
    if (isMuscle) {
      const typeToggle = document.createElement('div');
      typeToggle.className = 'pin-type-toggle';
      typeToggle.setAttribute('role', 'group');
      typeToggle.setAttribute('aria-label', 'Muscle pin type');

      [
        { id: 'origin', label: 'Origin', dotClass: 'origin' },
        { id: 'insertion', label: 'Insertion', dotClass: 'insertion' },
        { id: 'other', label: 'Other', dotClass: '' }
      ].forEach(({ id, label, dotClass }) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pin-type-btn${selectedMusclePinType === id ? ` active-${id}` : ''}`;
        if (dotClass) {
          const d = document.createElement('span');
          d.className = `legend-dot ${dotClass}`;
          btn.appendChild(d);
        }
        btn.appendChild(document.createTextNode(label));
        btn.addEventListener('click', () => {
          selectedMusclePinType = id;
          if (activeLandmarkName && pins[activeLandmarkName]) {
            savePinCoordinate(key, activeLandmarkName, pins[activeLandmarkName].pos, id);
            if (pairKey && mirrorToPair) {
              const pairPins = getEffectiveBonePins(pairKey);
              if (pairPins[activeLandmarkName]) {
                savePinCoordinate(pairKey, activeLandmarkName, pairPins[activeLandmarkName].pos, id);
              }
            }
            rebuildPinsForSelectedBone();
          }
          renderExploreCard(key);
        });
        typeToggle.appendChild(btn);
      });
      calBox.appendChild(typeToggle);
    }

    const selectEl = document.createElement('select');
    selectEl.id = 'pin-landmark-select';
    selectEl.className = 'calibration-select';

    const listedNames = new Set();
    LANDMARK_CATEGORIES.forEach(({ key: catKey, title }) => {
      const items = landmarks[catKey] || [];
      if (!items.length) return;
      const groupEl = document.createElement('optgroup');
      groupEl.label = title;
      items.forEach((item) => {
        const name = typeof item === 'string' ? item : item.name;
        listedNames.add(name);
        const opt = document.createElement('option');
        opt.value = name;
        const pinRec = pins[name];
        const tag = pinRec ? (pinRec.type === 'origin' ? '[O] ' : pinRec.type === 'insertion' ? '[I] ' : '✓ ') : '○ ';
        opt.textContent = `${tag}${name}`;
        if (name === activeLandmarkName) opt.selected = true;
        groupEl.appendChild(opt);
      });
      selectEl.appendChild(groupEl);
    });

    // Include custom multi-origin / multi-insertion slots for muscles
    if (isMuscle) {
      const customNames = Object.keys(pins).filter((n) => !listedNames.has(n));
      const muscleGroup = document.createElement('optgroup');
      muscleGroup.label = 'Custom Muscle Pins';
      const defaultCustom = ['Origin 1', 'Origin 2', 'Insertion 1', 'Insertion 2'];
      const mergedCustom = Array.from(new Set([...customNames, ...defaultCustom]));
      mergedCustom.forEach((name) => {
        const opt = document.createElement('option');
        opt.value = name;
        const pinRec = pins[name];
        const tag = pinRec ? (pinRec.type === 'origin' ? '[O] ' : pinRec.type === 'insertion' ? '[I] ' : '✓ ') : '+ ';
        opt.textContent = `${tag}${name}`;
        if (name === activeLandmarkName) opt.selected = true;
        muscleGroup.appendChild(opt);
      });
      selectEl.appendChild(muscleGroup);
    }

    selectEl.addEventListener('change', () => {
      activeLandmarkName = selectEl.value;
      if (isMuscle) {
        selectedMusclePinType = pins[activeLandmarkName]?.type || inferDefaultPinCategory(entry, activeLandmarkName, selectedMusclePinType);
      }
      calibrationStatusMsg = `Click on the 3D surface to place "${activeLandmarkName}".`;
      selectLandmark(activeLandmarkName);
      renderExploreCard(key);
    });
    calBox.appendChild(selectEl);

    // Optional Action Direction Note input for muscles
    if (isMuscle) {
      const actionInput = document.createElement('input');
      actionInput.type = 'text';
      actionInput.id = 'muscle-action-input';
      actionInput.className = 'calibration-input';
      actionInput.placeholder = 'Action arrow label (e.g., Elevates mandible)';
      actionInput.value = getEffectiveMuscleAction(key);
      actionInput.addEventListener('input', () => {
        saveMuscleAction(key, actionInput.value);
        if (pairKey && mirrorToPair) {
          saveMuscleAction(pairKey, actionInput.value);
        }
        if (activeActionLabelEl) {
          activeActionLabelEl.textContent = getEffectiveMuscleAction(key);
        }
      });
      calBox.appendChild(actionInput);
    }

    const canSelfMirror = !pairKey && hasBilateralLandmarks(key);
    if (pairKey || canSelfMirror) {
      const mirrorLabel = document.createElement('label');
      mirrorLabel.className = 'mirror-toggle';

      const mirrorCheckbox = document.createElement('input');
      mirrorCheckbox.type = 'checkbox';
      mirrorCheckbox.id = 'mirror-pair-checkbox';
      mirrorCheckbox.checked = mirrorToPair;
      mirrorCheckbox.addEventListener('change', () => {
        mirrorToPair = mirrorCheckbox.checked;
      });

      const mirrorText = document.createElement('span');
      if (pairKey) {
        const pairEn = formatCapitalized(partsData[pairKey].answers?.en?.[0] || pairKey);
        mirrorText.textContent = `Mirror to Pair (${pairEn})`;
      } else {
        mirrorText.textContent = 'Auto-mirror Left ↔ Right across midline';
      }

      mirrorLabel.appendChild(mirrorCheckbox);
      mirrorLabel.appendChild(mirrorText);
      calBox.appendChild(mirrorLabel);
    }

    const statusEl = document.createElement('div');
    statusEl.id = 'calibration-status';
    statusEl.className = 'calibration-status';
    statusEl.textContent = calibrationStatusMsg;
    calBox.appendChild(statusEl);

    const calFooter = document.createElement('div');
    calFooter.className = 'calibration-footer';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'mini-btn danger';
    removeBtn.textContent = 'Remove Pin';
    removeBtn.addEventListener('click', () => {
      if (!activeLandmarkName) return;
      removePinCoordinate(key, activeLandmarkName);
      const oppositeLandmark = !pairKey && mirrorToPair ? getOppositeSideLandmarkName(activeLandmarkName) : null;
      if (pairKey && mirrorToPair) {
        removePinCoordinate(pairKey, activeLandmarkName);
        calibrationStatusMsg = `Removed "${activeLandmarkName}" on both sides.`;
      } else if (oppositeLandmark) {
        removePinCoordinate(key, oppositeLandmark);
        calibrationStatusMsg = `Removed "${activeLandmarkName}" and "${oppositeLandmark}".`;
      } else {
        calibrationStatusMsg = `Removed pin for "${activeLandmarkName}".`;
      }
      rebuildPinsForSelectedBone();
      renderExploreCard(key);
    });

    const clearBoneBtn = document.createElement('button');
    clearBoneBtn.type = 'button';
    clearBoneBtn.className = 'mini-btn danger';
    clearBoneBtn.textContent = 'Clear Bone';
    clearBoneBtn.addEventListener('click', () => {
      clearBoneCustomPins(key);
      calibrationStatusMsg = 'Cleared saved pins for this bone.';
      rebuildPinsForSelectedBone();
      renderExploreCard(key);
    });

    const exportJsonBtn = document.createElement('button');
    exportJsonBtn.type = 'button';
    exportJsonBtn.className = 'mini-btn accent';
    exportJsonBtn.textContent = tUI('exportJsonBtn');
    exportJsonBtn.addEventListener('click', async () => {
      const payload = {};
      let stored = {};
      try {
        stored = JSON.parse(localStorage.getItem(PINS_STORAGE_KEY) || '{}') || {};
      } catch {
        stored = {};
      }
      Object.entries(stored).forEach(([k, pins]) => {
        if (pins && typeof pins === 'object' && Object.keys(pins).length > 0) {
          payload[k] = { landmarkPins: pins };
        }
      });
      if (key) {
        const activePins = serializePinsForExport(key);
        if (Object.keys(activePins).length > 0) {
          payload[key] = {
            landmarkPins: activePins,
            ...(savedActions[key] ? { actionLabel: savedActions[key] } : {})
          };
        }
      }
      const jsonText = JSON.stringify(payload, null, 2);
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(jsonText);
          copied = true;
        }
      } catch {
        copied = false;
      }
      if (copied) {
        showToast(tUI('copiedJsonToast'));
        const prev = exportJsonBtn.textContent;
        exportJsonBtn.textContent = tUI('copiedJsonToast');
        setTimeout(() => { exportJsonBtn.textContent = prev; }, 1400);
      } else {
        const blob = new Blob([jsonText], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'pin-overrides.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast(tUI('exportJsonBtn'));
      }
    });

    const suggestEditBtn = document.createElement('button');
    suggestEditBtn.type = 'button';
    suggestEditBtn.className = 'mini-btn';
    suggestEditBtn.textContent = tUI('suggestEditBtn');
    suggestEditBtn.addEventListener('click', () => {
      const enName = entry?.answers?.en?.[0] || key;
      const laName = entry?.answers?.la?.[0] || '';
      const activePins = serializePinsForExport(key);
      const pinJson = JSON.stringify(
        {
          [key]: {
            landmarkPins: activePins,
            ...(savedActions[key] ? { actionLabel: savedActions[key] } : {})
          }
        },
        null,
        2
      );
      const title = `[Pin Edit] ${enName}${activeLandmarkName ? ` — ${activeLandmarkName}` : ''}`;
      const body = [
        `**Structure (EN):** ${enName}`,
        laName ? `**Structure (Latin):** ${laName}` : '',
        `**Selected Pin:** ${activeLandmarkName || 'General / All pins'}`,
        '',
        '**Edited JSON Coordinates:**',
        '```json',
        pinJson,
        '```',
        '',
        'Reason for edit / note: ...'
      ].filter(Boolean).join('\n');
      const url = `${SUGGEST_EDIT_URL_BASE}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    });

    const cancelEditBtn = document.createElement('button');
    cancelEditBtn.type = 'button';
    cancelEditBtn.className = 'mini-btn';
    cancelEditBtn.textContent = tUI('cancelEditBtn');
    cancelEditBtn.addEventListener('click', cancelEditPins);

    calFooter.appendChild(exportJsonBtn);
    calFooter.appendChild(suggestEditBtn);
    calFooter.appendChild(removeBtn);
    calFooter.appendChild(clearBoneBtn);
    calFooter.appendChild(cancelEditBtn);
    calBox.appendChild(calFooter);

    exploreCard.appendChild(calBox);
  }

  // Overview / Function
  const localizedSummary = getLocalizedField(entry, 'summary');
  if (localizedSummary) {
    const summaryEl = document.createElement('p');
    summaryEl.className = 'explore-summary';
    summaryEl.textContent = localizedSummary;
    exploreCard.appendChild(summaryEl);
  }

  // Structured Muscle Info Card (Origin, Insertion, Action, Innervation)
  if (isMuscle && (entry.muscleInfo || entry.muscleInfoRu || entry.muscleInfoAr || entry.actionLabel)) {
    const infoCard = document.createElement('div');
    infoCard.className = 'muscle-info-card';
    const localizedActionFallback = uiLang === 'ar'
      ? (entry.actionLabelAr || entry.actionLabel)
      : uiLang === 'ru'
        ? (entry.actionLabelRu || entry.actionLabel)
        : entry.actionLabel;
    const fields = [
      { key: 'origin', label: tUI('originLabel'), val: getLocalizedMuscleField(entry, 'origin') },
      { key: 'insertion', label: tUI('insertionLabel'), val: getLocalizedMuscleField(entry, 'insertion') },
      { key: 'action', label: tUI('actionLabel'), val: getLocalizedMuscleField(entry, 'action') || localizedActionFallback },
      { key: 'innervation', label: tUI('innervationLabel'), val: getLocalizedMuscleField(entry, 'innervation') }
    ];
    fields.forEach(({ key: fKey, label, val }) => {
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
    if (infoCard.children.length > 0) {
      exploreCard.appendChild(infoCard);
    }
  }

  // Collapsible Clinical / Surgical Notes
  const clinicalText = uiLang === 'ar'
    ? (entry.clinicalAr || entry.clinical)
    : uiLang === 'ru'
      ? (entry.clinicalRu || entry.clinical)
      : entry.clinical;
  const clinicalEl = renderClinicalDetails(clinicalText);
  if (clinicalEl) {
    exploreCard.appendChild(clinicalEl);
  }

  // Grouped Landmarks
  const groupsContainer = document.createElement('div');
  groupsContainer.className = 'landmark-groups';

  LANDMARK_CATEGORIES.forEach(({ key: catKey, title }) => {
    const items = landmarks[catKey];
    if (!items || !items.length) return;
    const locItems = uiLang === 'ar'
      ? (entry.landmarksAr?.[catKey] || [])
      : uiLang === 'ru'
        ? (entry.landmarksRu?.[catKey] || [])
        : [];
    const section = document.createElement('div');

    const titleEl = document.createElement('div');
    titleEl.className = 'landmark-group-title';
    const swatch = document.createElement('span');
    swatch.className = `cat-swatch cat-${catKey}`;
    titleEl.appendChild(swatch);
    titleEl.appendChild(document.createTextNode(tLandmarkCategoryTitle(catKey, title)));
    section.appendChild(titleEl);

    const ul = document.createElement('ul');
    ul.className = 'landmark-list';
    items.forEach((item, idx) => {
      const name = typeof item === 'string' ? item : item.name;
      let displayLm = ((uiLang === 'ar' || uiLang === 'ru') && locItems[idx]) ? locItems[idx] : name;
      if (uiLang === 'ar' || uiLang === 'ru') {
        const parentMatch = displayLm.match(/^(?:Parent group \/ trunk|Parent group|المجموعة الأم \/ الجذع|المجموعة الأم|Родительская группа)\s*:\s*(.+)$/i);
        const hierMatch = displayLm.match(/^(?:Hierarchy|التصنيف الهرمي|Иерархия)\s*:\s*(.+)$/i);
        if (parentMatch) {
          const val = parentMatch[1].trim();
          const tr = uiLang === 'ar' ? translateZAnatomyGroupAr(val) : translateZAnatomyGroupRu(val);
          displayLm = `${tUI('parentGroupPrefix')} ${tr || val}`;
        } else if (hierMatch) {
          const val = hierMatch[1].trim();
          const tr = uiLang === 'ar' ? translateZAnatomyGroupAr(val) : translateZAnatomyGroupRu(val);
          displayLm = `${tUI('hierarchyPrefix')} ${tr || val}`;
        }
      }
      const pinRec = pins[name];
      const hasPin = Boolean(pinRec);
      const displayCat = pinRec?.type || inferDefaultPinCategory(entry, name, catKey);

      const li = document.createElement('li');
      li.className = `landmark-item${name === activeLandmarkName ? ' active' : ''}`;
      li.dataset.landmark = name;

      const dot = document.createElement('span');
      dot.className = `lm-dot cat-${displayCat}${hasPin ? ' pinned' : ''}`;

      const textSpan = document.createElement('span');
      textSpan.className = 'lm-text';
      textSpan.textContent = displayLm;

      li.appendChild(dot);
      li.appendChild(textSpan);

      if (hasPin) {
        const badge = document.createElement('span');
        badge.className = 'lm-badge';
        badge.textContent = displayCat === 'origin' ? tUI('originLabel') : displayCat === 'insertion' ? tUI('insertionLabel') : tUI('pinBadge3d');
        li.appendChild(badge);
      }

      li.addEventListener('click', () => {
        if (isMuscle) {
          selectedMusclePinType = displayCat;
        }
        if (editPinsMode) {
          calibrationStatusMsg = `Click on the 3D surface to place "${name}".`;
          selectLandmark(name);
          renderExploreCard(key);
        } else {
          selectLandmark(name);
        }
      });

      ul.appendChild(li);
    });
    section.appendChild(ul);
    groupsContainer.appendChild(section);
  });

  // Also display any custom placed muscle pins (e.g., Origin 1 / Insertion 1) in the sidebar list
  if (isMuscle) {
    const listedSet = new Set(getBoneLandmarksFlat(key).map((l) => l.name));
    const customPlaced = Object.entries(pins).filter(([name]) => !listedSet.has(name) && (editPinsMode || !isPlaceholderPinName(name)));
    if (customPlaced.length > 0) {
      const section = document.createElement('div');
      const titleEl = document.createElement('div');
      titleEl.className = 'landmark-group-title';
      titleEl.textContent = tUI('placedMusclePins');
      section.appendChild(titleEl);

      const ul = document.createElement('ul');
      ul.className = 'landmark-list';
      customPlaced.forEach(([name, rec]) => {
        const li = document.createElement('li');
        li.className = `landmark-item${name === activeLandmarkName ? ' active' : ''}`;
        li.dataset.landmark = name;

        const dot = document.createElement('span');
        dot.className = `lm-dot cat-${rec.type} pinned`;

        const textSpan = document.createElement('span');
        textSpan.className = 'lm-text';
        textSpan.textContent = formatPlacedPinName(name, rec, entry);

        const badge = document.createElement('span');
        badge.className = 'lm-badge';
        badge.textContent = rec.type === 'origin' ? tUI('originLabel') : rec.type === 'insertion' ? tUI('insertionLabel') : tUI('pinBadge3d');

        li.appendChild(dot);
        li.appendChild(textSpan);
        li.appendChild(badge);
        li.addEventListener('click', () => {
          selectedMusclePinType = rec.type;
          if (editPinsMode) {
            calibrationStatusMsg = `Click on the 3D surface to move "${name}".`;
            selectLandmark(name);
            renderExploreCard(key);
          } else {
            selectLandmark(name);
          }
        });
        ul.appendChild(li);
      });
      section.appendChild(ul);
      groupsContainer.appendChild(section);
    }
  }

  if (landmarks.articulations && landmarks.articulations.length) {
    const section = document.createElement('div');
    const locArts = uiLang === 'ar'
      ? (entry.articulationsAr || entry.landmarksAr?.articulations || [])
      : uiLang === 'ru'
        ? (entry.articulationsRu || entry.landmarksRu?.articulations || [])
        : [];

    const titleEl = document.createElement('div');
    titleEl.className = 'landmark-group-title';
    titleEl.textContent = tUI('articulationsTitle');
    section.appendChild(titleEl);

    const tags = document.createElement('div');
    tags.className = 'articulation-tags';
    landmarks.articulations.forEach((bone, idx) => {
      const tag = document.createElement('span');
      tag.className = 'articulation-tag';
      tag.textContent = ((uiLang === 'ar' || uiLang === 'ru') && locArts[idx]) ? locArts[idx] : bone;
      tags.appendChild(tag);
    });
    section.appendChild(tags);
    groupsContainer.appendChild(section);
  }

  exploreCard.appendChild(groupsContainer);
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
const _HOVER_THROTTLE_MS = 50;
let _pendingHoverX = 0;
let _pendingHoverY = 0;
const _hoverSavedSnapshots = new Map(); // key -> exact pre-hover material state

function _savePreHoverSnapshot(key, mesh) {
  if (!key || !mesh || !mesh.material || _hoverSavedSnapshots.has(key)) return;
  const mat = mesh.material;
  _hoverSavedSnapshots.set(key, {
    mesh,
    wasClonedMat: Boolean(mesh.userData?.isClonedMat),
    origMat: mat,
    colorHex: mat.color ? mat.color.getHex() : null,
    emissiveHex: mat.emissive ? mat.emissive.getHex() : null,
    emissiveIntensity: Number.isFinite(mat.emissiveIntensity) ? mat.emissiveIntensity : 0,
    transparent: Boolean(mat.transparent),
    opacity: Number.isFinite(mat.opacity) ? mat.opacity : 1,
    depthWrite: Boolean(mat.depthWrite)
  });
}

function _restorePreHoverSnapshot(key) {
  const snap = _hoverSavedSnapshots.get(key);
  if (!snap) return false;
  _hoverSavedSnapshots.delete(key);
  const { mesh, wasClonedMat, origMat, colorHex, emissiveHex, emissiveIntensity, transparent, opacity, depthWrite } = snap;
  if (!mesh || !mesh.visible) return true;
  if (typeof _windowPulseTarget !== 'undefined' && _windowPulseTarget && _windowPulseTarget.key === key) return true;
  if (!wasClonedMat && origMat) {
    // Mesh was on shared base material before hover: return it cleanly without touching shared material
    if (mesh.userData?.isClonedMat && mesh.material && mesh.material !== origMat && !mesh.material.userData?.__isSharedBaseMat) {
      mesh.material.dispose?.();
    }
    mesh.material = origMat;
    if (mesh.userData) mesh.userData.isClonedMat = false;
    return true;
  }
  const mat = mesh.material;
  if (!mat) return true;
  const shaderChanged = mat.transparent !== transparent || mat.depthWrite !== depthWrite;
  if (mat.color && colorHex !== null) mat.color.setHex(colorHex);
  if (mat.emissive && emissiveHex !== null) {
    mat.emissive.setHex(emissiveHex);
    mat.emissiveIntensity = emissiveIntensity;
  }
  mat.transparent = transparent;
  mat.opacity = opacity;
  mat.depthWrite = depthWrite;
  if (shaderChanged) mat.needsUpdate = true;
  return true;
}

function restoreMeshNonHoverState(key) {
  if (!key || !meshMap.has(key)) return;
  const mesh = meshMap.get(key);
  if (!mesh || !mesh.visible || mesh.userData?.isGhostShellMesh) {
    _hoverSavedSnapshots.delete(key);
    return;
  }
  if (typeof _budgetedGhostMat !== 'undefined' && mesh.material === _budgetedGhostMat) {
    _hoverSavedSnapshots.delete(key);
    return;
  }
  // Never overwrite a mesh that is currently pulsing via pulseHighlightMesh()
  if (typeof _windowPulseTarget !== 'undefined' && _windowPulseTarget && _windowPulseTarget.key === key) {
    _hoverSavedSnapshots.delete(key);
    return;
  }
  // Restore exact pre-hover snapshot first (preserves Open Window, quiz-ghost, Hide Mode & faded states identically)
  if (_restorePreHoverSnapshot(key)) return;
  // Never revert an active Open Window target/kept mesh to translucent on mouse-out
  if (typeof _budgetedContextLock === 'boolean' && _budgetedContextLock && _budgetedContextActiveKeys.has(key)) {
    const isWinFocus = selectedExploreKeys.has(key) || key === selectedExploreKey || (appMode === 'quiz' && key === targetKey);
    setMeshState(mesh, isWinFocus ? 'highlight' : 'isolated');
    if (mesh.material) {
      mesh.material.transparent = false;
      mesh.material.opacity = 1.0;
      mesh.material.depthWrite = true;
    }
    return;
  }
  if (selectedExploreKeys.has(key) || key === selectedExploreKey) {
    setMeshState(mesh, 'highlight');
  } else if (activeCourseTraceKeys && activeCourseTraceKeys.has(key)) {
    const isNerveTrace = Boolean(
      (typeof getCourseCranialNerveFamily === 'function' && getCourseCranialNerveFamily(activeCourseTraceKey))
      || (typeof getCoursePeripheralNerveMatch === 'function' && getCoursePeripheralNerveMatch(activeCourseTraceKey))
    );
    setMeshState(mesh, isNerveTrace ? 'pathway-highlight' : 'isolated');
  } else if (activeCourseTraceTargetKeys && activeCourseTraceTargetKeys.has(key)) {
    setMeshState(mesh, 'target-soft');
  } else if (activeSurgicalRegionId && activeSurgicalRegionKeys && activeSurgicalRegionKeys.size > 0) {
    if (activeSurgicalRegionBoneKeys && activeSurgicalRegionBoneKeys.has(key)) {
      setMeshState(mesh, surgicalViewMode === 'normal' ? 'base' : 'region-bone');
    } else if (activeSurgicalRegionKeys.has(key)) {
      setMeshState(mesh, 'isolated');
    } else {
      setMeshState(mesh, 'base');
    }
  } else if (key === isolatedKey || isolatedKeys.has(key) || key === fadeOthersKey) {
    setMeshState(mesh, 'isolated');
  } else if (typeof abdomenGridActive === 'boolean' && abdomenGridActive && activeAbdomenCellId) {
    if (activeAbdomenOrganKeys.has(key)) setMeshState(mesh, 'isolated');
    else if (activeAbdomenWallKeys.has(key)) setMeshState(mesh, 'abdomen-wall');
    else setMeshState(mesh, 'base');
  } else {
    setMeshState(mesh, 'base');
  }
}

function updateHoverHighlight(prevKey, nextKey) {
  if (prevKey === nextKey) return;
  if (prevKey) restoreMeshNonHoverState(prevKey);
  if (nextKey && meshMap.has(nextKey)) {
    if (typeof _windowPulseTarget !== 'undefined' && _windowPulseTarget && _windowPulseTarget.key === nextKey) return;
    if (typeof _budgetedContextLock === 'boolean' && _budgetedContextLock && _budgetedContextActiveKeys.has(nextKey)) return;
    const nextMesh = meshMap.get(nextKey);
    if (nextMesh && nextMesh.visible && !nextMesh.userData?.isGhostShellMesh &&
        (typeof _budgetedGhostMat === 'undefined' || nextMesh.material !== _budgetedGhostMat)) {
      _savePreHoverSnapshot(nextKey, nextMesh);
      setMeshState(nextMesh, 'hover');
    }
  }
  requestRender();
}

function runHoverRaycast(clientX, clientY) {
  if (_isOrbiting) return;
  if (appMode !== 'explore' && !hideMode) return;
  const now = performance.now();
  if (now - _lastHoverRaycastMs < _HOVER_THROTTLE_MS) return;
  _lastHoverRaycastMs = now;

  if (hideMode) {
    const candidates = getVisibleSystemMeshes().filter((m) => (
      m && m.visible &&
      !m.userData?.isGhostShellMesh &&
      (typeof _budgetedGhostMat === 'undefined' || m.material !== _budgetedGhostMat) &&
      (!m.name || !hiddenKeys.has(m.name)) &&
      !(typeof _budgetedContextLock === 'boolean' && _budgetedContextLock && m.name && _budgetedContextActiveKeys.has(m.name))
    ));
    const hit = raycastBoneHit(clientX, clientY, candidates);
    const resolved = hit ? resolveAnatomicalTarget(hit.object) : { key: null };
    const hitKey = (resolved.key && !hiddenKeys.has(resolved.key)) ? resolved.key : null;
    renderer.domElement.style.cursor = hitKey ? 'crosshair' : '';
    const hoverLabel = hitKey ? `Hide: ${formatCapitalized(getDisplayName(hitKey))}` : null;
    updateHoverTooltip(clientX, clientY, hoverLabel);
    if (hitKey !== hoveredKey) {
      const prevKey = hoveredKey;
      hoveredKey = hitKey;
      if (appMode === 'explore') {
        updateHoverHighlight(prevKey, hitKey);
      } else {
        if (prevKey && prevKey !== targetKey) restoreMeshNonHoverState(prevKey);
        if (hoveredKey && hoveredKey !== targetKey && meshMap.has(hoveredKey)) {
          const hMesh = meshMap.get(hoveredKey);
          const isPulse = typeof _windowPulseTarget !== 'undefined' && _windowPulseTarget && _windowPulseTarget.key === hoveredKey;
          const isWindowGhost = typeof _budgetedGhostMat !== 'undefined' && hMesh?.material === _budgetedGhostMat;
          const isWindowHidden = typeof _budgetedContextLock === 'boolean' && _budgetedContextLock && _budgetedContextActiveKeys.has(hoveredKey);
          if (hMesh && hMesh.visible && !isPulse && !isWindowGhost && !isWindowHidden && !hMesh.userData?.isGhostShellMesh) {
            _savePreHoverSnapshot(hoveredKey, hMesh);
            setMeshState(hMesh, 'hover');
          }
        }
        requestRender();
      }
    }
    return;
  }

  if (editPinsMode && selectedExploreKey && meshMap.has(selectedExploreKey)) {
    const hit = raycastBoneHit(clientX, clientY, [meshMap.get(selectedExploreKey)]);
    updateHoverTooltip(0, 0, null);
    renderer.domElement.style.cursor = hit ? 'crosshair' : '';
    return;
  }

  // Hovering a 3D pin dot (shows tooltip in Dots Only mode and highlights the dot)
  const pinHit = raycastPinHit(clientX, clientY);
  if (pinHit !== hoveredPinName) {
    hoveredPinName = pinHit;
    // If fadeOthersKey is active while picking a landmark, keep the single-mesh ghost shell active
  if (typeof fadeOthersKey === 'string' && fadeOthersKey && typeof requestLightGhostShell === 'function') {
    requestLightGhostShell();
  }

  updateActivePinVisuals();
  }
  if (pinHit) {
    if (pinDisplayMode !== 'labels') {
      const pinTip = getLocalizedLandmarkDisplayName(partsData[selectedExploreKey], pinHit);
      updateHoverTooltip(clientX, clientY, pinTip);
    } else {
      updateHoverTooltip(0, 0, null);
    }
    renderer.domElement.style.cursor = 'pointer';
    return;
  }

  // Hovering visible meshes across enabled system layers (click-through when bones are ghosted)
  const hit = raycastExploreMesh(clientX, clientY);
  const resolved = hit ? resolveAnatomicalTarget(hit.object) : { key: null, subSurface: null };
  const hitKey = resolved.key;
  renderer.domElement.style.cursor = hitKey ? 'pointer' : '';
  const shouldSuppressTip = Boolean(hitKey && hitKey === selectedExploreKey);
  const hoverLabel = (hitKey && !shouldSuppressTip) ? formatCapitalized(getDisplayName(hitKey)) : null;
  updateHoverTooltip(clientX, clientY, hoverLabel);

  if (hitKey !== hoveredKey) {
    const prevKey = hoveredKey;
    hoveredKey = hitKey;
    updateHoverHighlight(prevKey, hitKey);
  }
}

renderer.domElement.addEventListener('pointermove', (e) => {
  // Skip continuous hover raycasting on touch-only input or while orbiting
  if (e.pointerType === 'touch' || _isOrbiting) return;
  if (appMode !== 'explore' && !hideMode) return;

  if (e.buttons !== 0) {
    if (_hoverRafId) {
      cancelAnimationFrame(_hoverRafId);
      _hoverRafId = 0;
    }
    if (hoveredKey || hoveredPinName) {
      const prevKey = hoveredKey;
      hoveredKey = null;
      hoveredPinName = null;
      if (appMode === 'explore') updateHoverHighlight(prevKey, null);
      // If fadeOthersKey is active while picking a landmark, keep the single-mesh ghost shell active
  if (typeof fadeOthersKey === 'string' && fadeOthersKey && typeof requestLightGhostShell === 'function') {
    requestLightGhostShell();
  }

  updateActivePinVisuals();
    }
    updateHoverTooltip(0, 0, null);
    renderer.domElement.style.cursor = 'grabbing';
    return;
  }

  _pendingHoverX = e.clientX;
  _pendingHoverY = e.clientY;
  if (!_hoverRafId) {
    _hoverRafId = requestAnimationFrame(() => {
      _hoverRafId = 0;
      runHoverRaycast(_pendingHoverX, _pendingHoverY);
    });
  }
});

renderer.domElement.addEventListener('pointerleave', () => {
  if (_hoverRafId) {
    cancelAnimationFrame(_hoverRafId);
    _hoverRafId = 0;
  }
  updateHoverTooltip(0, 0, null);
  if (appMode !== 'explore' && !hideMode) return;
  pointerDownInfo = null;
  if (hoveredKey || hoveredPinName) {
    const prevKey = hoveredKey;
    hoveredKey = null;
    hoveredPinName = null;
    // Restore only the single previously hovered mesh instead of traversing the entire scene
    if (prevKey && prevKey !== targetKey) restoreMeshNonHoverState(prevKey);
    updateActivePinVisuals();
  }
  renderer.domElement.style.cursor = '';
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
    if (quizInteractionMode === 'find' && targetItem && !isTransitioning && !isRevealed) {
      const down = pointerDownInfo;
      pointerDownInfo = null;
      if (isTapForPointer(down)) {
        const hit = raycastBoneHit(e.clientX, e.clientY, getVisibleSystemMeshes());
        if (hit) {
            const { key: clickedKey } = resolveAnatomicalTarget(hit.object);
            const isPairedTarget = Boolean(partsData[targetItem.key]?.pair && partsData[targetItem.key].pair === clickedKey);
            if (targetItem.kind === 'organ') {
              if (clickedKey === targetItem.key || isPairedTarget) {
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

  // When isolated, keep the isolated bone selected on background clicks
  if (isolatedKey) return;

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
    hoveredKey = hitKey;
    renderer.domElement.style.cursor = hitKey ? 'pointer' : '';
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

function getDisplayName(key) {
  const entry = partsData[key];
  if (!entry) return key;
  const enPrimary = entry.answers?.en?.[0] || key;
  const laPrimary = entry.answers?.la?.[0] || enPrimary;
  if (langMode === 'ar') return entry.nameAr || enPrimary;
  if (langMode === 'ru') return entry.nameRu || enPrimary;
  if (langMode === 'la') return laPrimary;
  if (langMode === 'en') return enPrimary;
  if (uiLang === 'ar') return entry.nameAr || enPrimary;
  if (uiLang === 'ru') return entry.nameRu || enPrimary;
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
    btn.classList.toggle('active', btn.dataset.submode === quizInteractionMode);
  });
  const isType = quizInteractionMode === 'type';
  const isMc = quizInteractionMode === 'mc';
  if (quizFormEl) quizFormEl.classList.toggle('hidden', !isType);
  if (submitBtnEl) submitBtnEl.classList.toggle('hidden', !isType);
  if (nextLetterBtn) nextLetterBtn.classList.toggle('hidden', !isType);
  if (mcOptionsEl) mcOptionsEl.classList.toggle('hidden', !isMc);
}

submodeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.submode;
    if (!mode || mode === quizInteractionMode) return;
    quizInteractionMode = mode;
    localStorage.setItem(QUIZ_SUBMODE_STORAGE_KEY, quizInteractionMode);
    applyQuizSubmodeUI();
    if (quizSessionActive && appMode === 'quiz') {
      feedback.textContent = '';
      feedback.className = '';
      pickNextTarget();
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
  if (typeof recordSrsResult === 'function') {
    recordSrsResult(itemId || targetItem?.id || key, isCorrect);
  }
  renderLayersPanel();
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
  const parentEn = formatCapitalized(stripSideFromQuizText(partsData[targetItem.key]?.answers?.en?.[0] || targetItem.key));
  const catLabel = LANDMARK_CATEGORIES.find((c) => c.key === targetItem.category)?.title || 'Anatomical landmark';
  const cleanName = stripSideFromQuizText(targetItem.pinName.replace(/\s*\([^)]*\)/g, '').trim());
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
    ? stripSideFromQuizText(targetItem.pinName.replace(/\s*\([^)]*\)/g, '').trim())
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

function showNextHint() {
  if (appMode !== 'quiz' || !targetItem) return;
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
  quizTempHiddenKeys.forEach((k) => {
    if (!hiddenKeys.has(k) && meshMap.has(k)) {
      meshMap.get(k).visible = true;
    }
  });
  quizTempHiddenKeys.clear();
  resetColors();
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

function updateQuizPromptBadge(item) {
  const style = getQuizHighlightStyle(item);
  const typeKey = getQuizTypeKey(item);
  if (quizTypeBadgeEl) {
    if (!item) {
      quizTypeBadgeEl.classList.add('hidden');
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

  const getOptionParts = (it) => {
    const parentName = formatCapitalized(stripSideFromQuizText(getDisplayName(it.key)));
    if (it.kind === 'pin') {
      const lmName = getLocalizedLandmarkName(it.key, it.pinName);
      return { primary: lmName, parent: parentName, plain: `${lmName} (${parentName})` };
    }
    return { primary: parentName, parent: '', plain: parentName };
  };

  const correct = getOptionParts(item);
  const sameSystemPool = pool.filter((p) => p.id !== item.id && p.system === item.system);
  const fallbackPool = pool.filter((p) => p.id !== item.id);
  const source = sameSystemPool.length >= 3 ? sameSystemPool : fallbackPool;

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
      btn.appendChild(document.createTextNode(` (${opt.parts.parent})`));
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

  meshMap.forEach((m, k) => {
    if (k === item.key || (pairKey && k === pairKey)) {
      setMeshState(m, item.kind === 'pin' ? 'isolated' : 'quiz-highlight', style);
      return;
    }
    const sys = getSystemIdForEntry(partsData[k]);
    if (isOuterBone) {
      // Keep the rest of the skull bones & teeth solid; only ghost superficial soft tissues obstructing the view
      if (sys !== 'bone' && sys !== 'teeth' && obstructingKeys.has(k)) {
        setMeshState(m, 'quiz-ghost');
      } else {
        setMeshState(m, 'base');
      }
    } else {
      // Deep/internal structures: keep non-obstructing context solid and only ghost actual line-of-sight blockers
      if (obstructingKeys.has(k)) {
        setMeshState(m, 'quiz-ghost');
      } else {
        setMeshState(m, 'base');
      }
    }
  });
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
    const speakBtn = createSpeakButton(() => speakText, uiLang === 'ar' ? 'ar-SA' : uiLang === 'ru' ? 'ru-RU' : 'en-US');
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
  if (hlBtn) hlBtn.dataset.key = targetKey || '';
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
    hlBtn.textContent = uiLang === 'ru' ? 'Подсветка' : uiLang === 'ar' ? 'تمييز' : 'Highlight';
    hlBtn.addEventListener('click', () => {
      if (targetKey && meshMap.has(targetKey)) {
        hlBtn.dataset.key = targetKey;
        pulseHighlightMesh(targetKey, 4000);
      }
    });
    actions.appendChild(hlBtn);

    const winBtn = document.createElement('button');
    winBtn.type = 'button';
    winBtn.id = 'quiz-sheet-window-btn';
    winBtn.className = 'quiz-sheet-tool-btn open-window-btn';
    winBtn.textContent = uiLang === 'ru' ? 'Открыть окно' : uiLang === 'ar' ? 'فتح نافذة' : 'Open Window';
    winBtn.addEventListener('click', () => {
      if (targetKey && meshMap.has(targetKey)) {
        toggleOpenWindowForKey(targetKey);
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
    showAllBtn.textContent = `Show (${hiddenKeys.size})`;
    showAllBtn.addEventListener('click', () => unhideAllMeshes());
    restoreRow.appendChild(showAllBtn);

    topbar.appendChild(restoreRow);
    host.appendChild(topbar);
    _quizSheetHostEl = host;
  }
  if (exploreCard) exploreCard.classList.add('hidden');
  if (_quizSheetHostEl.parentElement !== floatingInfoBody) {
    floatingInfoBody.appendChild(_quizSheetHostEl);
  }
  if (quizActiveControlsEl.parentElement !== _quizSheetHostEl) {
    _quizSheetHostEl.appendChild(quizActiveControlsEl);
  }
  quizActiveControlsEl.classList.remove('hidden');
  floatingInfoSheet.classList.add('quiz-sheet-mode');
  floatingInfoSheet.classList.remove('hidden');
  setFloatingInfoExpanded(false);
  syncQuizFloatingSheetMeta();
  updateDissectionUI();
}

function unmountQuizFromFloatingSheet() {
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
    if (appMode !== 'explore') {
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
  pickNextTarget();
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
  if (hideMode) {
    hideMode = false;
    renderer.domElement.style.cursor = '';
  }
  quizSessionActive = false;
  targetItem = null;
  targetKey = null;

  if (startQuizBtn) startQuizBtn.classList.remove('hidden');
  if (endQuizBtn) endQuizBtn.classList.add('hidden');
  if (quizActiveControlsEl) quizActiveControlsEl.classList.add('hidden');
  unmountQuizFromFloatingSheet();
  // Show the Quiz Session Summary modal instantaneously, then defer heavy scene/hide restore by 1 frame
  renderSessionSummaryCard();
  requestAnimationFrame(() => {
    if (typeof _budgetedContextLock === 'boolean') _budgetedContextLock = false;
    if (typeof clearBudgetedContextWindow === 'function') clearBudgetedContextWindow();
    if (hiddenKeys.size > 0 && typeof unhideAllMeshes === 'function') unhideAllMeshes();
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

  const style = getQuizHighlightStyle(targetItem);
  setMeshState(meshMap.get(targetKey), targetItem.kind === 'pin' ? 'isolated' : 'quiz-highlight', style);
  renderQuizRevealedCard(targetItem);

  if (revealBtn) revealBtn.disabled = true;
  if (nextQuestionBtn) nextQuestionBtn.classList.remove('hidden');
}

// 14. Quiz Logic
function pickNextTarget() {
  if (typeof stopHighlightPulse === 'function') stopHighlightPulse();
  if (typeof _budgetedContextLock === 'boolean' && _budgetedContextLock) {
    _budgetedContextLock = false;
    if (typeof clearBudgetedContextWindow === 'function') clearBudgetedContextWindow();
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
  if (typeof activeExamDeckIds !== 'undefined' && activeExamDeckIds.size > 0) {
    pool = getCombinedExamDeckItems();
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
    applyQuizFocusAndIsolation(targetItem);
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
    if (typeof syncQuizFloatingSheetMeta === 'function') syncQuizFloatingSheetMeta();
    return;
  }
  const pct = Math.round((score / answered) * 100);
  const missLabel = wrongAttempts === 1 ? '1 miss' : `${wrongAttempts} misses`;
  scoreEl.textContent = `${score} / ${answered} (${pct}%) · ${missLabel}`;
  if (typeof syncQuizFloatingSheetMeta === 'function') syncQuizFloatingSheetMeta();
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
    setMeshState(meshMap.get(targetKey), 'correct');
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
  floatingInfoSheet.classList.toggle('expanded', expanded);
  if (floatingInfoToggle) {
    floatingInfoToggle.setAttribute('aria-expanded', String(expanded));
  }
  if (floatingInfoToggleLabel) {
    floatingInfoToggleLabel.textContent = expanded ? tUI('tapToCollapse') : tUI('tapToExpand');
  }
}

function showFloatingInfoSheet({ resetExpanded = false } = {}) {
  if (!floatingInfoSheet) return;
  if (appMode !== 'explore') {
    floatingInfoSheet.classList.add('hidden');
    return;
  }
  if (resetExpanded) {
    setFloatingInfoExpanded(false);
  }
  floatingInfoSheet.classList.remove('hidden');
  if (typeof updateFloatingShowAllPill === 'function') updateFloatingShowAllPill();
}

function hideFloatingInfoSheet() {
  if (!floatingInfoSheet) return;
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
    setFloatingInfoExpanded(!floatingInfoSheet.classList.contains('expanded'));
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
    ? Math.max(0.22, Math.min(0.65, dist / refDist))
    : Math.max(0.30, Math.min(0.80, dist / refDist));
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_TOUCH_DEVICE ? 1.5 : 2));
  renderer.setSize(w, h);
  updatePinScales(true);
  if (typeof abdomenGridActive === 'boolean' && abdomenGridActive && typeof updateAbdomenGridProjection === 'function') {
    if (abdomenGridOverlayEl) abdomenGridOverlayEl._lastProjKey = null;
    updateAbdomenGridProjection();
  }
  requestRender();
}

function setSidebarCollapsed(collapsed) {
  document.body.classList.toggle('sidebar-collapsed', collapsed);
  if (sidebarToggleBtn) {
    sidebarToggleBtn.textContent = `${collapsed ? '☰' : '✕'} ${tUI('controlsBtn')}`;
    sidebarToggleBtn.setAttribute('aria-expanded', String(!collapsed));
  }
  resizeViewport();
}

applyLayoutMode(uiLayoutPreference, { persist: false });

if (sidebarToggleBtn) {
  sidebarToggleBtn.addEventListener('click', () => {
    setSidebarCollapsed(!document.body.classList.contains('sidebar-collapsed'));
  });
  if (activeDeviceLayout === 'phone' || (activeDeviceLayout === 'tablet' && window.innerHeight >= window.innerWidth)) {
    setSidebarCollapsed(true);
  }
}

// Mobile swipeable top controls pill navigation
const mobileControlsPillsEl = document.getElementById('mobile-controls-pills');
const mobilePillButtons = Array.from(document.querySelectorAll('.mobile-pill-btn'));
const sidebarPanelEl = document.getElementById('sidebar');

function updateActiveMobilePill() {
  if (!sidebarPanelEl || mobilePillButtons.length === 0 || activeDeviceLayout !== 'phone') return;
  const containerRect = sidebarPanelEl.getBoundingClientRect();
  const center = containerRect.left + containerRect.width / 2;
  let closestBtn = null;
  let closestDist = Infinity;
  mobilePillButtons.forEach((btn) => {
    const sel = btn.getAttribute('data-slide-target');
    const target = sel ? sidebarPanelEl.querySelector(sel) : null;
    if (!target || target.classList.contains('hidden')) return;
    const rect = target.getBoundingClientRect();
    const targetCenter = rect.left + rect.width / 2;
    const dist = Math.abs(targetCenter - center);
    if (dist < closestDist) {
      closestDist = dist;
      closestBtn = btn;
    }
  });
  if (closestBtn) {
    mobilePillButtons.forEach((b) => b.classList.toggle('active', b === closestBtn));
  }
}

if (mobileControlsPillsEl && sidebarPanelEl) {
  mobilePillButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const sel = btn.getAttribute('data-slide-target');
      const target = sel ? sidebarPanelEl.querySelector(sel) : null;
      if (!target) return;
      mobilePillButtons.forEach((b) => b.classList.toggle('active', b === btn));
      target.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
  });

  let pillRafPending = false;
  sidebarPanelEl.addEventListener('scroll', () => {
    if (pillRafPending || activeDeviceLayout !== 'phone') return;
    pillRafPending = true;
    requestAnimationFrame(() => {
      pillRafPending = false;
      updateActiveMobilePill();
    });
  }, { passive: true });
}

window.addEventListener('resize', () => {
  if (uiLayoutPreference === 'auto') {
    applyLayoutMode('auto', { persist: false });
  } else {
    resizeViewport();
  }
});

const _calloutWorldVec = new THREE.Vector3();
const _calloutBoxCorner = new THREE.Vector3();
const _calloutWorldBox = new THREE.Box3();
const _calloutItems = [];
const _calloutLeftCol = [];
const _calloutRightCol = [];
const _calloutSvgLines = [];
const _pinLeaderSvgEl = document.getElementById('pin-leader-svg');
const _pinCalloutLayerEl = document.getElementById('pin-callout-layer');
const CALLOUT_LEADER_COLORS = {
  origin: 'rgba(239, 68, 68, 0.58)',
  insertion: 'rgba(59, 130, 246, 0.58)',
  action: 'rgba(250, 204, 21, 0.62)',
  processes: 'rgba(52, 211, 153, 0.55)',
  foramina: 'rgba(251, 113, 133, 0.55)',
  other: 'rgba(251, 191, 36, 0.55)'
};

function updatePinCalloutLayout() {
  const svg = _pinLeaderSvgEl;
  const layer = _pinCalloutLayerEl;
  if (!svg || !layer) return;

  const shouldShow = Boolean(activePinGroup && activePinGroup.visible && pinDisplayMode === 'labels');
  if (!shouldShow) {
    if (svg._lastMarkup !== '') {
      svg.innerHTML = '';
      svg._lastMarkup = '';
    }
    if (layer._lastVis !== 'hidden') {
      layer.style.visibility = 'hidden';
      layer._lastVis = 'hidden';
    }
    return;
  }
  if (layer._lastVis !== 'visible') {
    layer.style.visibility = 'visible';
    layer._lastVis = 'visible';
  }

  const vpW = _cachedVpW || window.innerWidth;
  const vpH = _cachedVpH || window.innerHeight;
  const offMargin = 60;

  // Read cached element dimensions before any style writes to avoid per-frame layout thrashing
  const measureLabel = (el, fallbackW, fallbackH) => {
    const txt = el.textContent;
    if (!el._cachedW || !el._cachedH || el._cachedTxt !== txt) {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && h > 0) {
        el._cachedW = w;
        el._cachedH = h;
        el._cachedTxt = txt;
      }
    }
    return { w: el._cachedW || fallbackW, h: el._cachedH || fallbackH };
  };

  _calloutItems.length = 0;
  let idxCounter = 0;
  for (let i = 0; i < activePinEntries.length; i++) {
    const entry = activePinEntries[i];
    const el = entry.labelEl;
    if (!el || el.classList.contains('dots-only-hidden')) continue;
    entry.mesh.getWorldPosition(_calloutWorldVec);
    _calloutWorldVec.project(camera);
    const dotX = (_calloutWorldVec.x * 0.5 + 0.5) * vpW;
    const dotY = (-_calloutWorldVec.y * 0.5 + 0.5) * vpH;
    const inView = _calloutWorldVec.z <= 1 && _calloutWorldVec.z >= -1 &&
      dotX >= -offMargin && dotX <= vpW + offMargin &&
      dotY >= -offMargin && dotY <= vpH + offMargin;
    if (!inView) {
      if (el._lastVis !== 'hidden') {
        el.style.visibility = 'hidden';
        el._lastVis = 'hidden';
      }
      continue;
    }
    const sz = measureLabel(el, 120, 24);
    _calloutItems.push({
      el,
      idx: idxCounter++,
      category: entry.category || 'other',
      dotX,
      dotY,
      w: sz.w,
      h: sz.h
    });
  }

  if (activeActionLabelEl && activeActionLabelParent && !activeActionLabelEl.classList.contains('dots-only-hidden')) {
    activeActionLabelParent.getWorldPosition(_calloutWorldVec);
    _calloutWorldVec.project(camera);
    const dotX = (_calloutWorldVec.x * 0.5 + 0.5) * vpW;
    const dotY = (-_calloutWorldVec.y * 0.5 + 0.5) * vpH;
    const inView = _calloutWorldVec.z <= 1 && _calloutWorldVec.z >= -1 &&
      dotX >= -offMargin && dotX <= vpW + offMargin &&
      dotY >= -offMargin && dotY <= vpH + offMargin;
    if (!inView) {
      if (activeActionLabelEl._lastVis !== 'hidden') {
        activeActionLabelEl.style.visibility = 'hidden';
        activeActionLabelEl._lastVis = 'hidden';
      }
    } else {
      const sz = measureLabel(activeActionLabelEl, 140, 28);
      _calloutItems.push({
        el: activeActionLabelEl,
        idx: idxCounter++,
        category: 'action',
        dotX,
        dotY,
        w: sz.w,
        h: sz.h
      });
    }
  }

  if (!_calloutItems.length) {
    if (svg._lastMarkup !== '') {
      svg.innerHTML = '';
      svg._lastMarkup = '';
    }
    return;
  }

  for (let i = 0; i < _calloutItems.length; i++) {
    const el = _calloutItems[i].el;
    if (el._lastVis !== 'visible') {
      el.style.visibility = 'visible';
      el._lastVis = 'visible';
    }
  }

  // Compute 2D screen-space bounding box of selected mesh (no per-frame array allocations)
  let minX = Infinity;
  let maxX = -Infinity;
  if (activePinParent) {
    _calloutWorldBox.setFromObject(activePinParent);
    if (!_calloutWorldBox.isEmpty()) {
      const bMin = _calloutWorldBox.min;
      const bMax = _calloutWorldBox.max;
      for (let ix = 0; ix < 2; ix++) {
        const cx = ix === 0 ? bMin.x : bMax.x;
        for (let iy = 0; iy < 2; iy++) {
          const cy = iy === 0 ? bMin.y : bMax.y;
          for (let iz = 0; iz < 2; iz++) {
            _calloutBoxCorner.set(cx, cy, iz === 0 ? bMin.z : bMax.z).project(camera);
            if (_calloutBoxCorner.z <= 1 && _calloutBoxCorner.z >= -1) {
              const sx = (_calloutBoxCorner.x * 0.5 + 0.5) * vpW;
              if (sx < minX) minX = sx;
              if (sx > maxX) maxX = sx;
            }
          }
        }
      }
    }
  }
  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) {
    for (let i = 0; i < _calloutItems.length; i++) {
      const dx = _calloutItems[i].dotX;
      if (dx < minX) minX = dx;
      if (dx > maxX) maxX = dx;
    }
  }
  const centerX = (minX + maxX) * 0.5;
  const isMobileCallout = vpW <= 768;
  const hysteresis = 28;
  const margin = isMobileCallout ? 4 : 12;
  const boneGap = isMobileCallout ? 12 : 28;
  const rowGap = isMobileCallout ? 4 : 6;

  // Assign each label to left/right column with ±28px hysteresis
  _calloutLeftCol.length = 0;
  _calloutRightCol.length = 0;
  for (let i = 0; i < _calloutItems.length; i++) {
    const it = _calloutItems[i];
    const prevSide = it.el._calloutSide;
    let side = prevSide;
    if (!side) {
      side = it.dotX < centerX ? 'left' : 'right';
    } else if (side === 'left' && it.dotX > centerX + hysteresis) {
      side = 'right';
    } else if (side === 'right' && it.dotX < centerX - hysteresis) {
      side = 'left';
    }
    it.el._calloutSide = side;
    it.side = side;
    if (side === 'left') _calloutLeftCol.push(it);
    else _calloutRightCol.push(it);
  }

  const layoutColumn = (col, side) => {
    const len = col.length;
    if (!len) return;
    col.sort((a, b) => (a.dotY - b.dotY) || (a.idx - b.idx));

    for (let i = 0; i < len; i++) {
      col[i].targetY = col[i].dotY - col[i].h * 0.5;
    }
    for (let i = 1; i < len; i++) {
      const prev = col[i - 1];
      const cur = col[i];
      if (cur.targetY < prev.targetY + prev.h + rowGap) {
        cur.targetY = prev.targetY + prev.h + rowGap;
      }
    }
    const last = col[len - 1];
    if (last.targetY + last.h > vpH - margin) {
      const shift = (last.targetY + last.h) - (vpH - margin);
      for (let i = 0; i < len; i++) col[i].targetY -= shift;
    }
    if (col[0].targetY < margin) {
      const shift = margin - col[0].targetY;
      for (let i = 0; i < len; i++) col[i].targetY += shift;
    }

    for (let i = 0; i < len; i++) {
      const it = col[i];
      if (isMobileCallout) {
        it.targetX = side === 'left' ? margin : Math.max(margin, vpW - it.w - margin);
      } else if (side === 'left') {
        it.targetX = Math.max(margin, minX - it.w - boneGap);
      } else {
        it.targetX = Math.min(vpW - it.w - margin, maxX + boneGap);
      }
      if (it.el._curX === undefined || it.el._curY === undefined) {
        it.el._curX = it.targetX;
        it.el._curY = it.targetY;
      } else {
        it.el._curX += (it.targetX - it.el._curX) * 0.25;
        it.el._curY += (it.targetY - it.el._curY) * 0.25;
      }
      const leftStr = `${it.el._curX.toFixed(1)}px`;
      const topStr = `${it.el._curY.toFixed(1)}px`;
      if (it.el._lastLeft !== leftStr) {
        it.el.style.left = leftStr;
        it.el._lastLeft = leftStr;
      }
      if (it.el._lastTop !== topStr) {
        it.el.style.top = topStr;
        it.el._lastTop = topStr;
      }
    }
  };

  layoutColumn(_calloutLeftCol, 'left');
  layoutColumn(_calloutRightCol, 'right');

  // Update thin SVG leader lines only when coordinates actually changed
  _calloutSvgLines.length = 0;
  for (let i = 0; i < _calloutItems.length; i++) {
    const it = _calloutItems[i];
    const edgeX = it.side === 'left' ? it.el._curX + it.w : it.el._curX;
    const edgeY = it.el._curY + it.h * 0.5;
    const color = CALLOUT_LEADER_COLORS[it.category] || CALLOUT_LEADER_COLORS.other;
    _calloutSvgLines.push(
      `<line x1="${edgeX.toFixed(1)}" y1="${edgeY.toFixed(1)}" x2="${it.dotX.toFixed(1)}" y2="${it.dotY.toFixed(1)}" stroke="${color}" stroke-width="1" stroke-linecap="round" />`
    );
  }
  const nextMarkup = _calloutSvgLines.join('');
  if (svg._lastMarkup !== nextMarkup) {
    svg.innerHTML = nextMarkup;
    svg._lastMarkup = nextMarkup;
  }
}

function animate() {
  requestAnimationFrame(animate);

  let lerping = false;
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

  controls.update();

  // Demand-based rendering: skip GPU render + DOM callout pass when camera and scene are idle
  const camMoved =
    camera.position.distanceToSquared(_prevAnimCamPos) > 1e-8 ||
    controls.target.distanceToSquared(_prevAnimTarget) > 1e-8;
  if (!needsRender && !lerping && !camMoved) {
    return;
  }
  needsRender = false;
  _prevAnimCamPos.copy(camera.position);
  _prevAnimTarget.copy(controls.target);

  const frameStartMs = performance.now();
  updatePinScales(false);
  renderer.render(scene, camera);
  if (!_isScrubbingSlice) {
    updatePinCalloutLayout();
  }
  if (sliceAxis !== 'off' && _sliceMeshBounds.length) {
    const minV = sceneWorldBounds.min[sliceAxis];
    const maxV = sceneWorldBounds.max[sliceAxis];
    updateSliceCalloutOverlay(minV + (maxV - minV) * (slicePercent / 100));
  }
  if (typeof window !== 'undefined' && window.__abdomenGridReady && typeof updateAbdomenGridProjection === 'function') {
    updateAbdomenGridProjection();
  }
  if (activeCourseTraceKey && typeof syncCourseTraceOverlay === 'function') {
    syncCourseTraceOverlay();
  }
  const dt = performance.now() - frameStartMs;
  if (tempGhostBodyGroup && frameStartMs - _lastPerfLogMs >= 1000) {
    _lastPerfLogMs = frameStartMs;
    console.log('[Perf]', {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      frameMs: Math.round(dt * 100) / 100
    });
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
  if (introSelectedMode !== appMode) {
    setAppMode(introSelectedMode);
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

function updateIntroLoadProgress(pct, isReady = false) {
  introLoadPct = Math.max(introLoadPct, Math.min(100, Math.round(pct)));
  if (isReady) {
    introLoadPct = 100;
    introModelReady = true;
    introProgressStatusOverride = null;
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
      if (typeof startWalkthrough === 'function') {
        startWalkthrough({ force: true });
      } else {
        showIntroOverlay();
      }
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
    body: {
      en: 'Trace cranial nerves (including isolated V1/V2/V3 divisions), arteries, and veins (including genicular veins and parent-child trees) against the lightweight single-mesh ghost silhouette on desktop, tablet, and mobile.',
      ru: 'Отслеживайте черепные нервы (включая V1/V2/V3), артерии и вены (включая коленные вены и иерархии) на фоне лёгкого единого силуэта на ПК, планшете и телефоне.',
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
      document.body.classList.remove('sidebar-collapsed');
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
      const matchedVoice =
        voices.find((v) => v.lang && v.lang.toLowerCase() === targetLang.toLowerCase()) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
      if (voices.length > 0 && !matchedVoice) {
        const missingMsg = prefix === 'ar'
          ? 'لا يوجد صوت عربي مثبت على هذا الجهاز'
          : prefix === 'ru'
            ? 'На этом устройстве не установлен голос для этого языка'
            : 'No voice installed for this language on this device';
        showToast(missingMsg);
        return;
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = matchedVoice ? matchedVoice.lang : targetLang;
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

  fetch('./parts.json')
    .then((res) => (res.ok ? res.json() : {}))
    .catch(() => ({}))
    .then((legacyData) => {
      legacyReferenceIndex = buildLegacyReferenceIndex(legacyData);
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
const SURGICAL_REGIONS = {
  head_neck: [
    {
      id: 'parotid',
      name: { en: 'Parotid Region', ru: 'Околоушная область', ar: 'المنطقة النكفية' },
      defaultSide: 'right',
      primary: /\b(parotid gland|accessory parotid gland|parotid duct|superficial parotid nodes|deep parotid nodes|pre-auricular nodes|masseter|stylohyoid|styloglossus)\b|posterior belly of (left|right) digastric/i,
      bones: /\b(mandible|temporal bone|zygomatic bone)\b/i,
      nerves: /\b(facial nerve|auriculotemporal)\b/i,
      vessels: /\b(external carotid artery|retromandibular vein)\b/i,
      match: /\b(parotid gland|accessory parotid gland|parotid duct|superficial parotid nodes|deep parotid nodes|pre-auricular nodes|masseter|stylohyoid|styloglossus|mandible|temporal bone|zygomatic bone)\b|posterior belly of (left|right) digastric/i,
      boundaries: {
        en: 'Sup: zygomatic arch · Inf: angle of mandible & upper border of SCM (imaginary line from angle of mandible to mastoid process) · Ant: anterior border of masseter (with mandibular ramus deeply) · Post: external ear / EAC & anterior border of SCM · Med (deep): styloid process & muscles, carotid sheath, lateral pharyngeal wall / parapharyngeal space · Lat (superficial): skin, superficial fascia & parotid fascia',
        ru: 'Сверху: скуловая дуга · Снизу: угол н/ч и верхний край ГКСМ (условная линия от угла н/ч к сосцевидному отростку) · Спереди: передний край жевательной мышцы (глубоко — ветвь н/ч) · Сзади: наружное ухо / НСП и передний край ГКСМ · Медиально (глубоко): шиловидный отросток и его мышцы, сонное влагалище, боковая стенка глотки / окологлоточное пространство · Латерально (поверхностно): кожа, поверхностная фасция и околоушная фасция',
        ar: 'علوياً: القوس الوجنية · سفلياً: زاوية الفك السفلي والحافة العلوية للقصية الترقوية الخشائية (الخط الوهمي من زاوية الفك إلى الخشاء) · أماماً: الحافة الأمامية للماضغة (ورأد الفك السفلي في العمق) · خلفاً: الأذن الخارجية / الصماخ السمعي الظاهر والحافة الأمامية للقصية الترقوية الخشائية · إنسياً (عميقاً): الناتئ الإبري وعضلاته، الغمد السباتي، الجدار البلعومي الوحشي / الحيز حول البلعوم · وحشياً (سطحياً): الجلد، اللفافة السطحية واللفافة النكفية'
      },
      contents: {
        en: 'Parotid gland, facial nerve (CN VII), retromandibular vein, external carotid artery, parotid lymph nodes',
        ru: 'Околоушная железа, лицевой нерв (VII), занижнечелюстная вена, наружная сонная артерия, лимфоузлы',
        ar: 'الغدة النكفية، العصب الوجهي (VII)، الوريد خلف الفك السفلي، الشريان السباتي الظاهر، العقد اللمفاوية'
      },
      spread: {
        en: 'Communicates medially with the parapharyngeal space; inferiorly toward the carotid sheath and submandibular region.',
        ru: 'Сообщается медиально с окологлоточным пространством; книзу — с сонным влагалищем и поднижнечелюстной областью.',
        ar: 'يتصل إنسياً بالحيز حول البلعوم؛ وسفلياً نحو الغمد السباتي والمنطقة تحت الفك السفلي.'
      }
    },
    {
      id: 'buccal',
      name: { en: 'Buccal Region', ru: 'Щёчная область', ar: 'المنطقة الشدقية' },
      defaultSide: 'right',
      match: /\b(buccinator|bucinator|masseter|zygomaticus major|zygomaticus minor|depressor anguli oris|parotid duct|maxilla|mandible)\b/i,
      boundaries: {
        en: 'Ant: angle of mouth & orbicularis oris/risorius · Post: anterior border of masseter & pterygomandibular space · Sup: zygomatic process of maxilla & zygomaticus muscles · Inf: inferior border of mandible & depressor anguli oris · Med (deep): buccinator & buccopharyngeal fascia · Lat (superficial): skin, superficial fascia & platysma',
        ru: 'Спереди: угол рта и круговая мышца рта / мышца смеха · Сзади: передний край жевательной мышцы и крылочелюстное пространство · Сверху: скуловой отросток в/ч и скуловые мышцы · Снизу: нижний край н/ч и мышца, опускающая угол рта · Медиально (глубоко): щёчная мышца и щёчно-глоточная фасция · Латерально (поверхностно): кожа, поверхностная фасция и платизма',
        ar: 'أماماً: زاوية الفم والدويرية الفموية / الضحكية · خلفاً: الحافة الأمامية للماضغة والحيز الجناحي الفكي · علوياً: الناتئ الوجني للفك العلوي والعضلتان الوجنيتان · سفلياً: الحافة السفلية للفك السفلي وخافضة زاوية الفم · إنسياً (عميقاً): المبوّقة واللفافة الشدقية البلعومية · وحشياً (سطحياً): الجلد واللفافة السطحية والجلدية العنقية'
      },
      contents: {
        en: 'Buccal fat pad, parotid (Stensen) duct, facial artery & vein, buccal nerve/vessels',
        ru: 'Жировое тело щеки (Биша), проток околоушной железы, лицевые артерия и вена',
        ar: 'الوسادة الشحمية الشدقية، قناة الغدة النكفية، الشريان والوريد الوجهيان'
      },
      spread: {
        en: 'Spreads posteriorly to masticator/pterygomandibular spaces, superiorly to infraorbital/temporal spaces, and inferiorly to submandibular space.',
        ru: 'Распространяется кзади в жевательное/крылочелюстное, кверху — в подглазничное и височное, книзу — в поднижнечелюстное пространства.',
        ar: 'ينتشر خلفياً إلى الحيز الماضغي والجناحي الفكي، وعلوياً إلى الحيز تحت الحجاج والصدغي، وسفلياً إلى الحيز تحت الفك السفلي.'
      }
    },
    {
      id: 'temporal',
      name: { en: 'Temporal Region', ru: 'Височная область', ar: 'المنطقة الصدغية' },
      defaultSide: 'right',
      match: /\b(temporalis|temporal bone|zygomatic bone|sphenoid)\b/i,
      boundaries: {
        en: 'Sup/Post: superior temporal line · Ant: zygomatic bone (frontal process) · Inf: zygomatic arch (continuous with infratemporal space) · Med (deep): temporal bone, greater wing of sphenoid, frontal & parietal bones (pterion) · Lat (superficial): temporalis fascia, superficial temporal fascia & skin',
        ru: 'Сверху/сзади: верхняя височная линия · Спереди: лобный отросток скуловой кости · Снизу: скуловая дуга (переходит в подвисочное пространство) · Медиально (глубоко): височная, клиновидная (большое крыло), лобная и теменная кости (птерион) · Латерально (поверхностно): височная фасция и кожа',
        ar: 'علوياً/خلفاً: الخط الصدغي العلوي · أماماً: الناتئ الجبهي للعظم الوجني · سفلياً: القوس الوجنية (يتصل بالحيز تحت الصدغي) · إنسياً (عميقاً): العظم الصدغي والجناح الكبير للوتدي والجبهي والجداري (الجنيح) · وحشياً (سطحياً): اللفافة الصدغية والجلد'
      },
      contents: {
        en: 'Temporalis muscle, deep temporal arteries & nerves, superficial temporal vessels (superficial layer)',
        ru: 'Височная мышца, глубокие височные сосуды и нервы',
        ar: 'العضلة الصدغية، الشرايين والأعصاب الصدغية العميقة'
      },
      spread: {
        en: 'Direct continuity inferiorly with the infratemporal and submasseteric/masticator spaces.',
        ru: 'Прямо сообщается книзу с подвисочным и жевательным пространствами.',
        ar: 'اتصال مباشر سفلياً مع الحيز تحت الصدغي والحيز الماضغي.'
      }
    },
    {
      id: 'infratemporal',
      name: { en: 'Infratemporal Space', ru: 'Подвисочное пространство', ar: 'الحيز تحت الصدغي' },
      defaultSide: 'right',
      primary: /\b(lateral pterygoid|medial pterygoid|maxillary artery|mandibular nerve)\b/i,
      bones: /\b(mandible|maxilla|sphenoid|temporal bone|zygomatic bone)\b/i,
      match: /\b(lateral pterygoid|medial pterygoid|maxillary artery|mandibular nerve|mandible|maxilla|sphenoid|temporal bone|zygomatic bone)\b/i,
      boundaries: {
        en: 'Ant: posterior surface of maxilla · Post: tympanic plate, styloid process & carotid sheath · Sup: greater wing of sphenoid & squamous temporal bone · Inf: medial pterygoid insertion on mandible · Med: lateral pterygoid plate & pharynx · Lat: mandibular ramus & zygomatic arch',
        ru: 'Спереди: бугор верхней челюсти · Сзади: барабанная часть, шиловидный отросток и сонное влагалище · Сверху: большое крыло клиновидной и чешуя височной кости · Снизу: место прикрепления медиальной крыловидной мышцы · Медиально: латеральная пластинка крыловидного отростка и глотка · Латерально: ветвь н/ч и скуловая дуга',
        ar: 'أماماً: الوجه الخلفي للفك العلوي · خلفاً: الصفيحة الطبلية والناتئ الإبري والغمد السباتي · علوياً: الجناح الكبير للوتدي والصدغي الصدفي · سفلياً: مرتكز الجناحية الإنسية على الفك السفلي · إنسياً: الصفيحة الجناحية الوحشية والبلعوم · وحشياً: رأد الفك السفلي والقوس الوجنية'
      },
      contents: {
        en: 'Pterygoid muscles, maxillary artery, pterygoid venous plexus, mandibular nerve (V3)',
        ru: 'Крыловидные мышцы, верхнечелюстная артерия, крыловидное венозное сплетение, V3',
        ar: 'العضلتان الجناحيتان، الشريان الفكي العلوي، الضفيرة الوريدية الجناحية، العصب V3'
      },
      spread: {
        en: 'Can reach cavernous sinus via pterygoid plexus (emissary veins), orbit via inferior orbital fissure, or temporal/parapharyngeal spaces.',
        ru: 'Риск тромбоза пещеристого синуса через сплетение; связь с глазницей, височным и окологлоточным пространствами.',
        ar: 'قد يمتد للجيب الكهفي عبر الضفيرة الوريدية، أو للحجاج، أو للحيزين الصدغي وحول البلعوم.'
      }
    },
    {
      id: 'submandibular',
      name: { en: 'Submandibular Space', ru: 'Поднижнечелюстное пространство', ar: 'الحيز تحت الفك السفلي' },
      defaultSide: 'right',
      match: /\b(submandibular gland|submandibular duct|submandibular nodes|mylohyoid|hyoglossus|digastric|stylohyoid|hyoid bone|mandible)\b/i,
      boundaries: {
        en: 'Ant: anterior belly of digastric · Post: posterior belly of digastric & stylohyoid · Sup: mylohyoid · Inf: investing deep cervical fascia, platysma & skin · Med: mylohyoid & hyoglossus · Lat: medial surface of mandibular body, platysma & skin',
        ru: 'Спереди: переднее брюшко двубрюшной · Сзади: заднее брюшко двубрюшной и шилоподъязычная · Сверху: челюстно-подъязычная мышца · Снизу: поверхностный листок фасции шеи, платизма и кожа · Медиально: челюстно-подъязычная и подъязычно-язычная мышцы · Латерально: внутренняя поверхность тела н/ч, платизма и кожа',
        ar: 'أماماً: البطن الأمامي لذات البطنين · خلفاً: البطن الخلفي لذات البطنين والإبرية اللامية · علوياً: الضرسية اللامية · سفلياً: الطبقة المغلفة للفافة العنقية العميقة والجلدية العنقية والجلد · إنسياً: الضرسية اللامية واللامية اللسانية · وحشياً: السطح الإنسي لجسم الفك السفلي والجلد'
      },
      contents: {
        en: 'Submandibular gland & lymph nodes, facial artery & vein, marginal mandibular & hypoglossal nerves',
        ru: 'Поднижнечелюстная железа и лимфоузлы, лицевые сосуды, подъязычный нерв (XII)',
        ar: 'الغدة تحت الفك السفلي والعقد اللمفاوية، الأوعية الوجهية، العصب تحت اللسان (XII)'
      },
      spread: {
        en: 'Communicates posteriorly around mylohyoid with sublingual space (Ludwig’s angina), submental, and parapharyngeal spaces.',
        ru: 'Сообщается с подъязычным (флегмона Людвига), подподбородочным и окологлоточным пространствами.',
        ar: 'يتصل بالحيز تحت اللسان (خناق لودفيغ) وتحت الذقن وحول البلعوم.'
      }
    },
    {
      id: 'sublingual',
      name: { en: 'Sublingual Space', ru: 'Подъязычное пространство', ar: 'الحيز تحت اللسان' },
      defaultSide: 'right',
      match: /\b(sublingual gland|submandibular duct|mylohyoid|genioglossus|geniohyoid|mandible)\b/i,
      boundaries: {
        en: 'Sup: oral mucosa of floor of mouth · Inf: mylohyoid · Ant/Lat: inner surface of mandible · Post: open around posterior border of mylohyoid (to submandibular & parapharyngeal spaces) · Med: genioglossus & geniohyoid',
        ru: 'Сверху: слизистая дна рта · Снизу: челюстно-подъязычная · Спереди/латерально: внутренняя поверхность н/ч · Сзади: открыто у заднего края челюстно-подъязычной (связь с поднижнечелюстным и окологлоточным пространствами) · Медиально: подбородочно-язычная и подбородочно-подъязычная',
        ar: 'علوياً: مخاطية قاع الفم · سفلياً: الضرسية اللامية · أماماً/وحشياً: السطح الإنسي للفك السفلي · خلفاً: مفتوح حول الحافة الخلفية للضرسية اللامية (نحو الحيز تحت الفك وحول البلعوم) · إنسياً: الذقنية اللسانية والذقنية اللامية'
      },
      contents: {
        en: 'Sublingual gland, Wharton’s duct, lingual nerve, sublingual vessels, hypoglossal nerve (XII)',
        ru: 'Подъязычная железа, вартонов проток, язычный и подъязычный нервы',
        ar: 'الغدة تحت اللسان، قناة وارتون، العصب اللساني والعصب تحت اللسان'
      },
      spread: {
        en: 'Freely communicates across midline and posteriorly with submandibular space (elevates tongue — airway risk).',
        ru: 'Сообщается с противоположной стороной и поднижнечелюстным пространством (риск асфиксии).',
        ar: 'يتصل عبر الخط الناصف وبالحيز تحت الفك السفلي مما قد يرفع اللسان ويهدد مجرى الهواء.'
      }
    },
    {
      id: 'submental',
      name: { en: 'Submental Space', ru: 'Подподбородочное пространство', ar: 'الحيز تحت الذقن' },
      match: /\b(submental nodes|mylohyoid|hyoid bone|mandible)\b|anterior belly of (left|right) digastric/i,
      boundaries: {
        en: 'Ant: mandibular symphysis · Post: body of hyoid bone · Sup: mylohyoid · Inf: investing deep cervical fascia, platysma & skin · Lat: anterior bellies of digastric · Med: unpaired midline space',
        ru: 'Спереди: симфиз н/ч · Сзади: тело подъязычной кости · Сверху: челюстно-подъязычная · Снизу: поверхностный листок фасции шеи, платизма и кожа · Латерально: передние брюшки двубрюшных мышц · Медиально: непарное срединное пространство',
        ar: 'أماماً: ارتفاق الفك السفلي · خلفاً: جسم العظم اللامي · علوياً: الضرسية اللامية · سفلياً: الطبقة المغلفة للفافة العنقية العميقة والجلدية العنقية والجلد · وحشياً: البطنان الأماميان لذات البطنين · إنسياً: حيز مفرد على الخط الناصف'
      },
      contents: {
        en: 'Submental lymph nodes, anterior jugular vein tributaries',
        ru: 'Подподбородочные лимфоузлы, притоки передней ярёмной вены',
        ar: 'العقد اللمفاوية تحت الذقن، روافد الوريد الوداجي الأمامي'
      },
      spread: {
        en: 'Spreads bilaterally to submandibular spaces and inferiorly toward anterior neck/pretracheal space.',
        ru: 'Распространяется в оба поднижнечелюстных пространства и книзу на переднюю область шеи.',
        ar: 'ينتشر ثنائياً إلى الحيزين تحت الفك السفلي وسفلياً نحو مقدم العنق.'
      }
    },
    {
      id: 'pterygomandibular',
      name: { en: 'Pterygomandibular Space', ru: 'Крылочелюстное пространство', ar: 'الحيز الجناحي الفكي' },
      defaultSide: 'right',
      match: /\b(medial pterygoid|lateral pterygoid|parotid gland|buccinator|mandible|superior pharyngeal constrictor)\b/i,
      boundaries: {
        en: 'Ant: pterygomandibular raphe / buccinator · Post: parotid gland · Sup: lateral pterygoid · Inf: inferior border of mandible (medial pterygoid insertion) · Med: medial pterygoid & superior pharyngeal constrictor · Lat: medial surface of mandibular ramus',
        ru: 'Спереди: крыловидно-челюстной шов / щёчная мышца · Сзади: околоушная железа · Сверху: латеральная крыловидная · Снизу: нижний край н/ч (прикрепление медиальной крыловидной) · Медиально: медиальная крыловидная мышца и верхний констриктор глотки · Латерально: внутренняя поверхность ветви н/ч',
        ar: 'أماماً: الرفاء الجناحي الفكي / المبوّقة · خلفاً: الغدة النكفية · علوياً: الجناحية الوحشية · سفلياً: الحافة السفلية للفك السفلي (مرتكز الجناحية الإنسية) · إنسياً: الجناحية الإنسية ومضيقة البلعوم العلوية · وحشياً: السطح الإنسي لرأد الفك السفلي'
      },
      contents: {
        en: 'Inferior alveolar nerve & vessels, lingual nerve, sphenomandibular ligament',
        ru: 'Нижний альвеолярный нерв и сосуды, язычный нерв, клиновидно-нижнечелюстная связка',
        ar: 'العصب والأوعية السنخية السفلية، العصب اللساني، الرباط الوتدي الفكي'
      },
      spread: {
        en: 'Classic site of IAN block infection; spreads to parapharyngeal, infratemporal, and submandibular spaces (trismus).',
        ru: 'Ключевая зона мандибулярной анестезии; распространяется в окологлоточное, подвисочное и поднижнечелюстное пространства (тризм).',
        ar: 'موقع حقن العصب السنخي السفلي؛ ينتشر للحيز حول البلعوم وتحت الصدغي وتحت الفك (ضزز).'
      }
    }
  ],
  torso: [
    {
      id: 'pleural',
      name: { en: 'Pleural / Lungs', ru: 'Плевральная / Лёгкие', ar: 'الجنبية / الرئتان' },
      match: /\b(lung|pleura|pleural|trachea)\b|\bbronch/i,
      boundaries: {
        en: 'Lat/Ant/Post: ribs & intercostal muscles · Sup: apex above 1st rib (cervical pleura) · Inf: diaphragm · Med: mediastinum',
        ru: 'Латерально/спереди/сзади: рёбра и межрёберные мышцы · Сверху: купол выше I ребра · Снизу: диафрагма · Медиально: средостение',
        ar: 'وحشياً/أماماً/خلفاً: الأضلاع والعضلات الوربية · علوياً: القمة فوق الضلع الأول · سفلياً: الحجاب الحاجز · إنسياً: المنصف'
      },
      contents: {
        en: 'Left and right lungs, main/lobar bronchi, pleural cavities, pulmonary vessels',
        ru: 'Правое и левое лёгкие, бронхи, плевральные полости, лёгочные сосуды',
        ar: 'الرئتان اليمنى واليسرى، القصبات، التجويفان الجنبيان، الأوعية الرئوية'
      },
      spread: {
        en: 'Effusions or pneumothorax occupy the pleural recess; infections may involve adjacent pericardium or mediastinum.',
        ru: 'Выпот или пневмоторакс скапливаются в плевральных синусах; возможно вовлечение перикарда и средостения.',
        ar: 'تتجمع الانصبابات أو الاسترواح في الردب الجنبي وقد تمتد إلى التامور أو المنصف.'
      }
    },
    {
      id: 'mediastinal',
      name: { en: 'Mediastinum / Heart', ru: 'Средостение / Сердце', ar: 'المنصف / القلب' },
      match: /\b(heart|atrium|ventricle|ascending aorta|aortic arch|arch of aorta|thoracic aorta|pulmonary trunk|superior vena cava|pericard|coronary|great cardiac vein|middle cardiac vein|vertebra t\d+|trachea|oesophag|esophag)\b|inferior vena cava \(thoracic part\)/i,
      exclude: /\b(sternum|manubrium|xiphoid|sterni)\b/i,
      boundaries: {
        en: 'Ant: sternum · Post: thoracic vertebrae (T1–T12) · Lat: pleural sacs · Inf: diaphragm · Sup: thoracic inlet',
        ru: 'Спереди: грудина · Сзади: грудные позвонки (T1–T12) · Латерально: плевра · Снизу: диафрагма · Сверху: верхняя апертура груди',
        ar: 'أماماً: القص · خلفاً: الفقرات الصدرية (T1–T12) · وحشياً: الجنبة · سفلياً: الحجاب الحاجز · علوياً: مدخل الصدر'
      },
      contents: {
        en: 'Heart & pericardium, great vessels, trachea, esophagus, thymus, thoracic duct, vagus & phrenic nerves',
        ru: 'Сердце и перикард, крупные сосуды, трахея, пищевод, тимус, блуждающий и диафрагмальный нервы',
        ar: 'القلب والتامور، الأوعية الكبرى، الرغامى، المريء، الغدة الزعترية، العصب المبهم والحجابي'
      },
      spread: {
        en: 'Communicates superiorly with deep neck spaces (retropharyngeal / carotid sheath) — descending necrotizing mediastinitis risk.',
        ru: 'Сообщается кверху с глубокими пространствами шеи (риск нисходящего медиастинита).',
        ar: 'يتصل علوياً بأحياز العنق العميقة مع خطر التهاب المنصف النازل.'
      }
    }
  ],
  upper_limb: [
    {
      id: 'axilla',
      name: { en: 'Axilla', ru: 'Подмышечная ямка', ar: 'الإبط' },
      match: /\b(pectoralis major|pectoralis minor|latissimus dorsi|teres major|subscapularis|serratus anterior|long thoracic nerve|axillary)\b/i,
      boundaries: {
        en: 'Apex: cervicoaxillary canal (1st rib, clavicle, scapula) · Base: axillary fascia & skin · Ant: pectoralis major & minor · Post: subscapularis, teres major & latissimus dorsi · Med: serratus anterior & upper ribs · Lat: intertubercular sulcus of humerus',
        ru: 'Верхушка: I ребро, ключица, лопатка · Основание: подмышечная фасция и кожа · Спереди: большая и малая грудные мышцы · Сзади: подлопаточная, большая круглая и широчайшая мышца спины · Медиально: передняя зубчатая мышца и верхние рёбра · Латерально: межбугорковая борозда плеча',
        ar: 'القمة: الضلع الأول والترقوة ولوح الكتف · القاعدة: اللفافة الإبطية والجلد · أماماً: الصدريتان الكبرى والصغرى · خلفاً: تحت الكتف والمدورة الكبرى والعريضة الظهرية · إنسياً: المنشارية الأمامية والأضلاع العلوية · وحشياً: التلم بين الحديبتين للعضد'
      },
      contents: {
        en: 'Axillary artery & vein, brachial plexus cords/branches, axillary lymph nodes, axillary fat',
        ru: 'Подмышечные артерия и вена, пучки плечевого сплетения, подмышечные лимфоузлы, клетчатка',
        ar: 'الشريان والوريد الإبطيان، حبال الضفيرة العضدية وفروعها، العقد اللمفاوية الإبطية'
      },
      spread: {
        en: 'Clinical: axillary lymph node dissection (breast cancer staging), risk of long thoracic nerve (winged scapula) & thoracodorsal nerve injury; communicates with neck & arm.',
        ru: 'Клиника: лимфодиссекция при раке молочной железы; риск повреждения длинного грудного нерва (крыловидная лопатка); связь с шеей и плечом.',
        ar: 'سريرياً: تجريف العقد الإبطية؛ خطر أذية العصب الصدري الطويل (لوح الكتف المجنح)؛ يتصل بالعنق والعضد.'
      }
    },
    {
      id: 'cubital',
      name: { en: 'Cubital Fossa', ru: 'Локтевая ямка', ar: 'الحفرة المرفقية' },
      match: /\b(pronator teres|brachioradialis|brachialis|biceps brachii|supinator)\b|^(median nerve|brachial artery|radial nerve)$/i,
      boundaries: {
        en: 'Med: pronator teres · Lat: brachioradialis · Sup: interepicondylar line · Floor: brachialis & supinator · Roof: bicipital aponeurosis & median cubital vein',
        ru: 'Медиально: круглый пронатор · Латерально: плечелучевая мышца · Сверху: линия между надмыщелками · Дно: плечевая и супинатор · Крыша: апоневроз бицепса',
        ar: 'إنسياً: الكابة المدورة · وحشياً: العضدية الكعبرية · علوياً: الخط بين اللقيمتين · القاع: العضدية والباسطة للاستلقاء · السقف: صفاق ذات الرأسين'
      },
      contents: {
        en: 'TAN (Medial→Lateral): Median nerve, Brachial artery, Biceps tendon; plus radial nerve under brachioradialis',
        ru: 'Медиально→латерально: срединный нерв, плечевая артерия, сухожилие бицепса; лучевой нерв латеральнее',
        ar: 'من الإنسي إلى الوحشي: العصب الناصف، الشريان العضدي، وتر ذات الرأسين؛ والعصب الكعبري وحشياً'
      },
      spread: {
        en: 'Clinical: venipuncture site (median cubital vein), BP auscultation (brachial artery), supracondylar humerus fracture risk (Volkmann ischemic contracture).',
        ru: 'Клиника: венепункция, измерение АД, надмыщелковые переломы плеча (риск контрактуры Фолькманна).',
        ar: 'سريرياً: سحب الدم الوريدي، قياس ضغط الدم، كسور فوق لقمتي العضد (خطر تقفع فولكمان).'
      }
    },
    {
      id: 'arm_ant',
      name: { en: 'Anterior Arm', ru: 'Переднее ложе плеча', ar: 'الحجرة الأمامية للعضد' },
      match: /\b(biceps brachii|brachialis|coracobrachialis|musculocutaneous)\b|^brachial artery$/i,
      boundaries: {
        en: 'Enclosed by brachial fascia & medial/lateral intermuscular septa; anterior to humerus',
        ru: 'Ограничено фасцией плеча и межмышечными перегородками; кпереди от плечевой кости',
        ar: 'محصورة بلفافة العضد والحاجزين بين العضلات الإنسي والوحشي؛ أمام عظم العضد'
      },
      contents: {
        en: 'Biceps brachii, brachialis, coracobrachialis · Musculocutaneous nerve · Brachial artery & veins',
        ru: 'Двуглавая, плечевая, клювовидно-плечевая мышцы · мышечно-кожный нерв · плечевая артерия',
        ar: 'ذات الرأسين العضدية، العضدية، الغرابية العضدية · العصب العضلي الجلدي · الشريان العضدي'
      },
      spread: {
        en: 'Clinical: elbow flexors/supinators; biceps tendon rupture ("Popeye" sign); musculocutaneous nerve injury weakens flexion/supination.',
        ru: 'Клиника: сгибатели предплечья; разрыв длинной головки бицепса; поражение мышечно-кожного нерва.',
        ar: 'سريرياً: قابضات المرفق؛ تمزق وتر ذات الرأسين؛ أذية العصب العضلي الجلدي.'
      }
    },
    {
      id: 'arm_post',
      name: { en: 'Posterior Arm', ru: 'Заднее ложе плеча', ar: 'الحجرة الخلفية للعضد' },
      match: /\b(triceps brachii|anconeus|profunda brachii|deep brachial)\b|^(radial nerve|muscular branches of radial nerve)$/i,
      boundaries: {
        en: 'Posterior to humerus & intermuscular septa inside brachial fascia',
        ru: 'Кзади от плечевой кости и межмышечных перегородок в фасции плеча',
        ar: 'خلف عظم العضد والحاجزين بين العضلات ضمن لفافة العضد'
      },
      contents: {
        en: 'Triceps brachii, anconeus · Radial nerve & deep brachial artery (radial groove)',
        ru: 'Трёхглавая мышца плеча, локтевая мышца · лучевой нерв и глубокая артерия плеча',
        ar: 'ثلاثية الرؤوس العضدية، المرفقية · العصب الكعبري والشريان العضدي العميق'
      },
      spread: {
        en: 'Clinical: midshaft humeral fracture risks radial nerve in the spiral groove → wrist drop.',
        ru: 'Клиника: перелом диафиза плеча грозит повреждением лучевого нерва («свисающая кисть»).',
        ar: 'سريرياً: كسر جسم العضد يهدد العصب الكعبري في التلم الكعبري ← هبوط الرسغ.'
      }
    },
    {
      id: 'forearm_ant',
      name: { en: 'Anterior Forearm', ru: 'Переднее ложе предплечья', ar: 'الحجرة الأمامية للساعد' },
      match: /\b(pronator|flexor carpi|palmaris longus|flexor digitorum superficialis|flexor digitorum profundus|flexor pollicis longus|ulnar nerve|median nerve|anterior interosseous)\b|^(radial artery|ulnar artery)$/i,
      boundaries: {
        en: 'Anterior to radius, ulna & interosseous membrane; divided into superficial, intermediate, and deep layers',
        ru: 'Кпереди от лучевой, локтевой костей и межкостной мембраны (поверхностный, средний и глубокий слои)',
        ar: 'أمام الكعبرة والزند والغشاء بين العظمين (طبقات سطحية ومتوسطة وعميقة)'
      },
      contents: {
        en: 'Wrist/digit flexors & pronators · Median nerve (mostly) & ulnar nerve (FCU, medial FDP) · Radial & ulnar arteries',
        ru: 'Сгибатели и пронаторы · срединный и локтевой нервы · лучевая и локтевая артерии',
        ar: 'القابضات والكابّات · العصب الناصف والزندي · الشريانان الكعبري والزندي'
      },
      spread: {
        en: 'Clinical: high risk of acute compartment syndrome (flexor/volar fasciotomy) and Volkmann ischemic contracture after trauma.',
        ru: 'Клиника: высокий риск компартмент-синдрома (ладонная фасциотомия) и контрактуры Фолькманна.',
        ar: 'سريرياً: خطر مرتفع لمتلازمة الحجرة (بضع اللفافة الأمامية) وتقفع فولكمان بعد الرضوض.'
      }
    },
    {
      id: 'forearm_post',
      name: { en: 'Posterior Forearm', ru: 'Заднее ложе предплечья', ar: 'الحجرة الخلفية للساعد' },
      match: /\b(brachioradialis|extensor carpi|extensor digitorum(?! (brevis|longus))|extensor digiti minimi|extensor indicis|extensor pollicis|abductor pollicis longus|supinator|posterior interosseous)\b/i,
      boundaries: {
        en: 'Posterior to radius, ulna & interosseous membrane inside antebrachial fascia',
        ru: 'Кзади от костей предплечья и межкостной мембраны',
        ar: 'خلف الكعبرة والزند والغشاء بين العظمين ضمن لفافة الساعد'
      },
      contents: {
        en: 'Wrist/digit extensors & supinator · Posterior interosseous nerve (deep radial branch) & artery',
        ru: 'Разгибатели и супинатор · задний межкостный нерв (ветвь лучевого) и артерия',
        ar: 'الباسطات والاستلقائية · العصب والشريان بين العظمين الخلفيان'
      },
      spread: {
        en: 'Clinical: lateral epicondylitis ("tennis elbow") at common extensor origin; PIN palsy causes finger drop without wrist drop.',
        ru: 'Клиника: латеральный эпикондилит («локоть теннисиста»); поражение заднего межкостного нерва.',
        ar: 'سريرياً: التهاب اللقيمة الوحشية («مرفق التنس»)؛ أذية العصب بين العظمين الخلفي تسبب هبوط الأصابع.'
      }
    },
    {
      id: 'carpal_tunnel',
      name: { en: 'Carpal Tunnel', ru: 'Запястный канал', ar: 'النفق الرسغي' },
      match: /\b(scaphoid|lunate|triquetrum|pisiform|trapezium|trapezoid|capitate|hamate|flexor retinaculum|flexor digitorum (superficialis|profundus)|flexor pollicis longus)\b|^median nerve$/i,
      boundaries: {
        en: 'Floor/Sides: carpal bones (scaphoid/trapezium radially; pisiform/hamate ulnarly) · Roof: flexor retinaculum (transverse carpal ligament)',
        ru: 'Дно/стенки: кости запястья · Крыша: удерживатель сгибателей (поперечная связка запястья)',
        ar: 'القاع/الجدران: عظام الرسغ · السقف: قيد القابضات (الرباط الرسغي المستعرض)'
      },
      contents: {
        en: 'Median nerve + 9 flexor tendons (4 FDS, 4 FDP, 1 FPL)',
        ru: 'Срединный нерв и 9 сухожилий сгибателей (4 FDS, 4 FDP, 1 FPL)',
        ar: 'العصب الناصف و9 أوتار قابضة (4 سطحية، 4 عميقة، 1 طويلة للإبهام)'
      },
      spread: {
        en: 'Clinical: carpal tunnel syndrome compresses median nerve → paresthesia of palmar thumb–index–middle & radial ring finger; palmar cutaneous branch spared.',
        ru: 'Клиника: синдром запястного канала (онемение I–III и лучевой стороны IV пальцев; ладонная ветвь сохранена).',
        ar: 'سريرياً: متلازمة النفق الرسغي (خدر الإبهام والسبابة والوسطى ونصف البنصر؛ سلامة الفرع الجلدي الراحي).'
      }
    },
    {
      id: 'snuffbox',
      name: { en: 'Anatomical Snuffbox', ru: 'Анатомическая табакерка', ar: 'مسعط المشرحين' },
      match: /\b(abductor pollicis longus|extensor pollicis brevis|extensor pollicis longus|scaphoid|trapezium)\b|^radial artery$/i,
      boundaries: {
        en: 'Lat/Radial: APL & EPB tendons · Med/Ulnar: EPL tendon · Floor: scaphoid & trapezium',
        ru: 'Латерально: APL и EPB · Медиально: EPL · Дно: ладьевидная и кость-трапеция',
        ar: 'وحشياً: أوتار APL وEPB · إنسياً: وتر EPL · القاع: العظم الزورقي والمربعي'
      },
      contents: {
        en: 'Radial artery (pulse), superficial branch of radial nerve, cephalic vein',
        ru: 'Лучевая артерия, поверхностная ветвь лучевого нерва, головная вена',
        ar: 'الشريان الكعبري، الفرع السطحي للعصب الكعبري، الوريد الرأسي'
      },
      spread: {
        en: 'Clinical: snuffbox tenderness after FOOSH suggests scaphoid fracture (high risk of avascular necrosis of proximal pole).',
        ru: 'Клиника: болезненность после падения на кисть — подозрение на перелом ладьевидной кости (риск асептического некроза).',
        ar: 'سريرياً: الألم بالجس بعد السقوط على اليد يوحي بكسر الزورقي (خطر النخر اللاوعائي للقطب القريب).'
      }
    }
  ],
  lower_limb: [
    {
      id: 'femoral_triangle',
      name: { en: 'Femoral Triangle', ru: 'Бедренный треугольник', ar: 'المثلث الفخذي' },
      match: /\b(inguinal ligament|sartorius|adductor longus|pectineus|iliacus muscle|psoas major|femoral artery|femoral vein|femoral nerve)\b/i,
      boundaries: {
        en: 'Sup: inguinal ligament · Lat: sartorius (medial border) · Med: adductor longus (medial border) · Floor: iliopsoas & pectineus',
        ru: 'Сверху: паховая связка · Латерально: портняжная мышца · Медиально: длинная приводящая · Дно: подвздошно-поясничная и гребенчатая',
        ar: 'علوياً: الرباط الأربي · وحشياً: الخياطية · إنسياً: المقرّبة الطويلة · القاع: الحرقفية القطنية والعانية'
      },
      contents: {
        en: 'NAVEL (Lateral→Medial): Femoral Nerve, Artery, Vein, Empty space (canal), Lymphatics (Cloquet’s node)',
        ru: 'Латерально→медиально: бедренный нерв, артерия, вена, бедренный канал и лимфоузлы',
        ar: 'من الوحشي للإنسي: العصب الفخذي، الشريان الفخذي، الوريد الفخذي، القناة الفخذية، العقد اللمفاوية'
      },
      spread: {
        en: 'Clinical: femoral pulse/catheterization landmark; femoral hernias protrude medial to the femoral vein.',
        ru: 'Клиника: доступ для катетеризации бедренных сосудов; бедренные грыжи выходят медиальнее вены.',
        ar: 'سريرياً: معلم لجس النبض والقثطرة الفخذية؛ الفتوق الفخذية تبرز إنسياً من الوريد الفخذي.'
      }
    },
    {
      id: 'adductor_canal',
      name: { en: 'Adductor Canal (Hunter’s)', ru: 'Приводящий канал (Гунтеров)', ar: 'القناة المقرّبة (هانتر)' },
      match: /\b(vastus medialis|adductor longus|adductor magnus|sartorius|femoral artery|femoral vein|saphenous nerve)\b/i,
      boundaries: {
        en: 'Ant-Lat: vastus medialis · Post: adductor longus & magnus · Roof (Med): sartorius & subsartorial fascia · Extends: femoral triangle apex → adductor hiatus',
        ru: 'Спереди-латерально: медиальная широкая мышца · Сзади: длинная и большая приводящие · Крыша (медиально): портняжная мышца · От вершины бедренного треугольника до приводящей щели',
        ar: 'أمامياً وحشياً: المتسعة الإنسية · خلفاً: المقرّبة الطويلة والكبرى · السقف (إنسياً): الخياطية · تمتد من قمة المثلث الفخذي إلى الفرجة المقرّبة'
      },
      contents: {
        en: 'Femoral artery & vein, saphenous nerve, nerve to vastus medialis',
        ru: 'Бедренные артерия и вена, подкожный нерв, нерв к медиальной широкой мышце',
        ar: 'الشريان والوريد الفخذيان، العصب الصافن، عصب المتسعة الإنسية'
      },
      spread: {
        en: 'Clinical: site of adductor canal nerve block (saphenous nerve — preserves quadriceps strength); femoral artery compression/atherosclerosis.',
        ru: 'Клиника: блокада приводящего канала (подкожный нерв без слабости квадрицепса); стеноз бедренной артерии.',
        ar: 'سريرياً: إحصار القناة المقرّبة (العصب الصافن دون إضعاف مربّعة الرؤوس)؛ تضيق الشريان الفخذي.'
      }
    },
    {
      id: 'gluteal',
      name: { en: 'Gluteal Region', ru: 'Ягодичная область', ar: 'المنطقة الألوية' },
      match: /\b(gluteus maximus|gluteus medius|gluteus minimus|piriformis|superior gemellus|inferior gemellus|obturator internus|quadratus femoris|sciatic nerve|superior gluteal|inferior gluteal)\b/i,
      boundaries: {
        en: 'Sup: iliac crest · Inf: gluteal fold (ischial tuberosity level) · Med: sacrum / intergluteal cleft · Lat: tensor fasciae latae / greater trochanter',
        ru: 'Сверху: гребень подвздошной кости · Снизу: ягодичная складка (уровень седалищного бугра) · Медиально: крестец · Латерально: большой вертел',
        ar: 'علوياً: العرف الحرقفي · سفلياً: الثنية الألوية (مستوى الأحدوبة الإسكية) · إنسياً: العجز · وحشياً: المدور الكبير'
      },
      contents: {
        en: 'Gluteus maximus/medius/minimus, piriformis, gemelli, obturator internus, quadratus femoris · Sciatic nerve · Sup./inf. gluteal vessels & nerves',
        ru: 'Ягодичные мышцы, грушевидная, близнецовые, внутренняя запирательная, квадратная мышца бедра · седалищный нерв · ягодичные сосуды и нервы',
        ar: 'الألويات الكبرى والمتوسطة والصغرى، الكمثرية، التوأميتان، السادة الباطنة، المربعة الفخذية · العصب الوركي · الأوعية والأعصاب الألوية'
      },
      spread: {
        en: 'Clinical: IM injections strictly in upper-outer quadrant to protect sciatic nerve; superior gluteal nerve injury → Trendelenburg gait.',
        ru: 'Клиника: в/м инъекции только в верхне-наружный квадрант (защита седалищного нерва); симптом Тренделенбурга.',
        ar: 'سريرياً: الحقن العضلي في الربع العلوي الوحشي فقط لحماية العصب الوركي؛ مشية ترندلنبرغ عند أذية الألوي العلوي.'
      }
    },
    {
      id: 'popliteal',
      name: { en: 'Popliteal Fossa', ru: 'Подколенная ямка', ar: 'الحفرة المأبضية' },
      match: /\b(biceps femoris|semitendinosus|semimembranosus|gastrocnemius|plantaris|popliteus|popliteal|tibial nerve|common fibular nerve|small saphenous vein)\b/i,
      boundaries: {
        en: 'Sup-Lat: biceps femoris · Sup-Med: semitendinosus & semimembranosus · Inf: medial & lateral heads of gastrocnemius',
        ru: 'Сверху-латерально: бицепс бедра · Сверху-медиально: полусухожильная и полуперепончатая · Снизу: головки икроножной',
        ar: 'علوياً وحشياً: ذات الرأسين الفخذية · علوياً إنسياً: نصف الوترية ونصف الغشائية · سفلياً: رأسا عضلة الساق'
      },
      contents: {
        en: 'Popliteal artery & vein (deepest), tibial nerve, common fibular nerve, small saphenous vein, popliteal lymph nodes',
        ru: 'Подколенная артерия и вена, большеберцовый и общий малоберцовый нервы, лимфоузлы',
        ar: 'الشريان والوريد المأبضيان (الأعمق)، العصب الظنبوبي، الشظوي المشترك، العقد المأبضية'
      },
      spread: {
        en: 'Clinical: Baker’s cyst, popliteal artery aneurysm, knee dislocation arterial injury risk.',
        ru: 'Клиника: киста Бейкера, аневризма подколенной артерии, риск травмы сосудов при вывихе колена.',
        ar: 'سريرياً: كيسة بيكر، أم دم الشريان المأبضي، خطر أذية الشريان عند خلع الركبة.'
      }
    },
    {
      id: 'thigh_ant',
      name: { en: 'Anterior Thigh', ru: 'Переднее ложе бедра', ar: 'الحجرة الأمامية للفخذ' },
      match: /\b(rectus femoris|vastus lateralis|vastus medialis|vastus intermedius|sartorius|iliacus muscle|psoas major|pectineus|femoral nerve|femoral artery|femoral vein)\b/i,
      boundaries: {
        en: 'Enclosed by fascia lata & lateral/medial intermuscular septa; anterior to femur',
        ru: 'Ограничено широкой фасцией бедра и межмышечными перегородками; кпереди от бедренной кости',
        ar: 'محصورة باللفافة العريضة والحاجزين بين العضلات؛ أمام عظم الفخذ'
      },
      contents: {
        en: 'Quadriceps femoris, sartorius, iliopsoas, pectineus · Femoral nerve · Femoral artery & vein',
        ru: 'Четырёхглавая, портняжная, подвздошно-поясничная мышцы · бедренный нерв и сосуды',
        ar: 'مربّعة الرؤوس الفخذية، الخياطية، الحرقفية القطنية · العصب والأوعية الفخذية'
      },
      spread: {
        en: 'Clinical: primary knee extensors / hip flexors; patellar tendon reflex tests L3–L4 (femoral nerve).',
        ru: 'Клиника: разгибатели колена и сгибатели бедра; коленный рефлекс (L3–L4).',
        ar: 'سريرياً: باسطات الركبة وقابضات الورك؛ المنعكس الرضفي يختبر L3–L4.'
      }
    },
    {
      id: 'thigh_med',
      name: { en: 'Medial Thigh', ru: 'Медиальное ложе бедра', ar: 'الحجرة الإنسية للفخذ' },
      match: /\b(adductor longus|adductor brevis|adductor magnus|gracilis|obturator externus|obturator nerve|deep femoral)\b/i,
      boundaries: {
        en: 'Medial aspect of thigh between medial & posterior intermuscular septa',
        ru: 'Медиальная часть бедра между медиальной и задней межмышечными перегородками',
        ar: 'الجانب الإنسي للفخذ بين الحاجزين الإنسي والخلفي'
      },
      contents: {
        en: 'Adductor longus/brevis/magnus, gracilis, obturator externus · Obturator nerve · Deep femoral vessels',
        ru: 'Приводящие мышцы, тонкая, наружная запирательная · запирательный нерв и глубокая артерия бедра',
        ar: 'المقرّبات الطويلة والقصيرة والكبرى، الرشيقة، السادة الظاهرة · العصب السدادي والأوعية الفخذية العميقة'
      },
      spread: {
        en: 'Clinical: hip adductors; groin strain commonly involves adductor longus; obturator nerve injury weakens adduction.',
        ru: 'Клиника: приведение бедра; растяжение паха; поражение запирательного нерва.',
        ar: 'سريرياً: مقرّبات الورك؛ تمطط المغبن يشيع في المقرّبة الطويلة؛ أذية العصب السدادي تضعف التقريب.'
      }
    },
    {
      id: 'thigh_post',
      name: { en: 'Posterior Thigh', ru: 'Заднее ложе бедра', ar: 'الحجرة الخلفية للفخذ' },
      match: /\b(biceps femoris|semitendinosus|semimembranosus|sciatic nerve)\b/i,
      boundaries: {
        en: 'Posterior to femur & lateral/medial septa; hamstrings from ischial tuberosity to leg',
        ru: 'Кзади от бедренной кости; мышцы задней группы от седалищного бугра к голени',
        ar: 'خلف الفخذ؛ العضلات المأبضية من الأحدوبة الإسكية إلى الساق'
      },
      contents: {
        en: 'Hamstrings (biceps femoris, semitendinosus, semimembranosus) · Sciatic nerve · Perforating branches of deep femoral',
        ru: 'Двуглавая, полусухожильная, полуперепончатая мышцы · седалищный нерв · прободающие артерии',
        ar: 'العضلات المأبضية · العصب الوركي · الفروع الثاقبة للفخذي العميق'
      },
      spread: {
        en: 'Clinical: hamstring tears at ischial tuberosity; sciatic nerve compression/sciatica.',
        ru: 'Клиника: разрывы у седалищного бугра; ишиас и сдавление седалищного нерва.',
        ar: 'سريرياً: تمزق الأوتار المأبضية عند الأحدوبة الإسكية؛ عرق النسا.'
      }
    },
    {
      id: 'leg_ant',
      name: { en: 'Anterior Leg', ru: 'Переднее ложе голени', ar: 'الحجرة الأمامية للساق' },
      match: /\b(tibialis anterior|extensor hallucis longus|extensor digitorum longus|fibularis tertius|deep fibular|anterior tibial)\b/i,
      boundaries: {
        en: 'Between tibia, fibula, interosseous membrane & anterior crural septum',
        ru: 'Между большеберцовой, малоберцовой костями, межкостной мембраной и передней перегородкой',
        ar: 'بين الظنبوب والشظية والغشاء بين العظمين والحاجز الأمامي للساق'
      },
      contents: {
        en: 'Dorsiflexors (TA, EHL, EDL, FT) · Deep fibular nerve · Anterior tibial artery',
        ru: 'Тыльные сгибатели стопы · глубокий малоберцовый нерв · передняя большеберцовая артерия',
        ar: 'عاطفات الكاحل الظهريات · العصب الشظوي العميق · الشريان الظنبوبي الأمامي'
      },
      spread: {
        en: 'Clinical: most common site of acute leg compartment syndrome (anterolateral fasciotomy); deep fibular palsy → foot drop.',
        ru: 'Клиника: наиболее частая зона компартмент-синдрома (переднелатеральная фасциотомия); свисающая стопа.',
        ar: 'سريرياً: أشيع موقع لمتلازمة حجرة الساق (بضع اللفافة الأمامي الوحشي)؛ هبوط القدم.'
      }
    },
    {
      id: 'leg_lat',
      name: { en: 'Lateral Leg', ru: 'Латеральное ложе голени', ar: 'الحجرة الوحشية للساق' },
      match: /\b(fibularis longus|fibularis brevis|peroneus|superficial fibular)\b/i,
      boundaries: {
        en: 'Lateral to fibula between anterior & posterior intermuscular septa',
        ru: 'Латеральнее малоберцовой кости между передней и задней перегородками',
        ar: 'وحشياً من الشظية بين الحاجزين الأمامي والخلفي'
      },
      contents: {
        en: 'Fibularis (peroneus) longus & brevis · Superficial fibular nerve',
        ru: 'Длинная и короткая малоберцовые мышцы · поверхностный малоберцовый нерв',
        ar: 'الشظويتان الطويلة والقصيرة · العصب الشظوي السطحي'
      },
      spread: {
        en: 'Clinical: foot evertors; decompressed via anterolateral incision in 4-compartment fasciotomy.',
        ru: 'Клиника: пронаторы стопы; декомпрессия через переднелатеральный доступ.',
        ar: 'سريرياً: قالِبات القدم للخارج؛ تُحرَّر عبر شق أمامي وحشي عند بضع اللفافات الأربع.'
      }
    },
    {
      id: 'leg_sup_post',
      name: { en: 'Superficial Post. Leg', ru: 'Поверхностное заднее ложе', ar: 'الحجرة الخلفية السطحية للساق' },
      match: /\b(gastrocnemius|soleus|plantaris|calcaneal tendon|achilles)\b/i,
      boundaries: {
        en: 'Posterior to transverse intermuscular septum inside crural fascia',
        ru: 'Кзади от поперечной межмышечной перегородки голени',
        ar: 'خلف الحاجز المستعرض بين العضلات ضمن لفافة الساق'
      },
      contents: {
        en: 'Gastrocnemius, soleus, plantaris (triceps surae) · Achilles tendon · Sural nerve',
        ru: 'Икроножная, камбаловидная, подошвенная мышцы · ахиллово сухожилие · икроножный нерв',
        ar: 'عضلة الساق والنعلية والأخمصية · وتر أخيل · العصب الربلي'
      },
      spread: {
        en: 'Clinical: plantarflexors; Achilles tendon rupture (Thompson test); decompressed via posteromedial fasciotomy incision.',
        ru: 'Клиника: подошвенное сгибание; разрыв ахиллова сухожилия; заднемедиальная фасциотомия.',
        ar: 'سريرياً: عاطفات الكاحل الأخمصية؛ تمزق وتر أخيل (اختبار تومسون)؛ بضع اللفافة الخلفي الإنسي.'
      }
    },
    {
      id: 'leg_deep_post',
      name: { en: 'Deep Post. Leg', ru: 'Глубокое заднее ложе', ar: 'الحجرة الخلفية العميقة للساق' },
      match: /\b(tibialis posterior|flexor digitorum longus|flexor hallucis longus|popliteus|tibial nerve|posterior tibial)\b/i,
      boundaries: {
        en: 'Between tibia, fibula, interosseous membrane & transverse intermuscular septum',
        ru: 'Между костями голени, межкостной мембраной и поперечной перегородкой',
        ar: 'بين الظنبوب والشظية والغشاء بين العظمين والحاجز المستعرض'
      },
      contents: {
        en: 'Tibialis posterior, FDL, FHL, popliteus · Tibial nerve · Posterior tibial & fibular vessels',
        ru: 'Задняя большеберцовая, FDL, FHL, подколенная · большеберцовый нерв · задние большеберцовые сосуды',
        ar: 'الظنبوبية الخلفية، FDL، FHL، المأبضية · العصب الظنبوبي · الأوعية الظنبوبية الخلفية والشظوية'
      },
      spread: {
        en: 'Clinical: critical to release during 2-incision 4-compartment fasciotomy (posteromedial incision).',
        ru: 'Клиника: обязательно вскрывается при 4-футлярной фасциотомии (заднемедиальный доступ).',
        ar: 'سريرياً: يجب تحريرها في بضع اللفافات رباعي الحجرات (الشق الخلفي الإنسي).'
      }
    },
    {
      id: 'tarsal_tunnel',
      name: { en: 'Tarsal Tunnel', ru: 'Предплюсневый канал', ar: 'النفق الرسغي للقدم' },
      match: /\b(tibialis posterior|flexor digitorum longus|flexor hallucis longus|posterior tibial|tibial nerve|calcaneus|talus|flexor retinaculum)\b/i,
      boundaries: {
        en: 'Medial malleolus (superior/anterior), talus & calcaneus (floor/lateral), flexor retinaculum (roof)',
        ru: 'Медиальная лодыжка, таранная и пяточная кости (дно), удерживатель сгибателей (крыша)',
        ar: 'الكعب الإنسي، الكاحل والعقب (القاع)، قيد القابضات (السقف)'
      },
      contents: {
        en: 'Tom, Dick And Very Nervous Harry: TP tendon, FDL tendon, post. tibial Artery & Vein, tibial Nerve, FHL tendon',
        ru: 'Сухожилия TP, FDL, задние большеберцовые артерия и вена, большеберцовый нерв, сухожилие FHL',
        ar: 'بالترتيب: وتر الظنبوبية الخلفية، FDL، الشريان والوريد الظنبوبي الخلفي، العصب الظنبوبي، وتر FHL'
      },
      spread: {
        en: 'Clinical: tarsal tunnel syndrome compresses tibial nerve → burning/numbness on plantar aspect of foot.',
        ru: 'Клиника: тарзальный туннельный синдром (жжение и онемение подошвы).',
        ar: 'سريرياً: متلازمة النفق الرسغي للقدم (حرقان وخدر في أخمص القدم).'
      }
    }
  ]
};

const ABDOMEN_WALL_REGEX = /\b(rectus abdominis|external abdominal oblique|internal abdominal oblique|transversus abdominis|xiphoid process|seventh rib|eighth rib|ninth rib|tenth rib|eleventh rib|twelfth rib|costal cartilage of (seventh|eighth|ninth|tenth) rib)\b/i;

const ABDOMINAL_9_REGIONS = [
  {
    id: 'rh',
    name: { en: 'Right Hypochondriac', ru: 'Правое подреберье', ar: 'المراق الأيمن' },
    match: /\b(liver|gallbladder|intrarenal (arteries|veins) of right kidney)\b|^kidney$/i,
    planes: {
      en: 'Lateral to right midclavicular line; superior to subcostal plane; beneath right costal margin (ribs 7–10)',
      ru: 'Латеральнее правой среднеключичной линии; выше подрёберной плоскости; под правой рёберной дугой (VII–X рёбра)',
      ar: 'وحشياً من الخط منتصف الترقوة الأيمن؛ فوق المستوى تحت الضلعي؛ تحت الحافة الضلعية اليمنى (الأضلاع 7–10)'
    },
    organs: {
      en: 'Liver (right lobe), gallbladder, right kidney (upper pole), hepatic flexure of colon',
      ru: 'Правая доля печени, желчный пузырь, верхний полюс правой почки, печёночный изгиб ободочной кишки',
      ar: 'الفص الأيمن للكبد، المرارة، القطب العلوي للكلية اليمنى، الانثناء الكبدي للقولون'
    },
    clinical: {
      en: 'Biliary colic & acute cholecystitis (Murphy’s sign), hepatitis / hepatomegaly, right subphrenic abscess, lower right rib trauma',
      ru: 'Желчная колика и острый холецистит (симптом Мерфи), гепатит / гепатомегалия, правый поддиафрагмальный абсцесс',
      ar: 'المغص الصفراوي والتهاب المرارة الحاد (علامة مورفي)، ضخامة الكبد / التهاب الكبد، خراج تحت الحجاب الأيمن'
    }
  },
  {
    id: 'ep',
    name: { en: 'Epigastric', ru: 'Эпигастрий', ar: 'الشرسوف' },
    match: /\b(stomach|liver|pancreas|duodenum|gastroduodenal artery|pancreaticoduodenal|abdominal aorta)\b/i,
    planes: {
      en: 'Between right & left midclavicular lines; superior to subcostal plane; inferior to xiphoid process',
      ru: 'Между правой и левой среднеключичными линиями; выше подрёберной плоскости; ниже мечевидного отростка',
      ar: 'بين خطي منتصف الترقوة الأيمن والأيسر؛ فوق المستوى تحت الضلعي؛ أسفل الناتئ الرهابي'
    },
    organs: {
      en: 'Stomach, liver (left lobe), pancreas (head/body), duodenum, abdominal aorta, celiac trunk',
      ru: 'Желудок, левая доля печени, поджелудочная железа (головка/тело), двенадцатиперстная кишка, брюшная аорта',
      ar: 'المعدة، الفص الأيسر للكبد، البنكرياس (الرأس/الجسم)، الاثنا عشر، الأبهر البطني'
    },
    clinical: {
      en: 'Peptic ulcer disease / perforation, acute pancreatitis (radiating to back), GERD, epigastric hernia, inferior MI (referred pain)',
      ru: 'Язвенная болезнь / перфорация, острый панкреатит (боль в спину), ГЭРБ, эпигастральная грыжа, нижний ИМ',
      ar: 'القرحة الهضمية أو انثقابها، التهاب البنكرياس الحاد (ينتشر للظهر)، الارتجاع المعدي المريئي، الفتق الشرسوفي، احتشاء سفلي'
    }
  },
  {
    id: 'lh',
    name: { en: 'Left Hypochondriac', ru: 'Левое подреберье', ar: 'المراق الأيسر' },
    match: /\b(spleen|stomach|pancreas|intrarenal (arteries|veins) of left kidney)\b|^kidney$/i,
    planes: {
      en: 'Lateral to left midclavicular line; superior to subcostal plane; beneath left costal margin (ribs 9–11)',
      ru: 'Латеральнее левой среднеключичной линии; выше подрёберной плоскости; под левой рёберной дугой (IX–XI рёбра)',
      ar: 'وحشياً من الخط منتصف الترقوة الأيسر؛ فوق المستوى تحت الضلعي؛ تحت الحافة الضلعية اليسرى (الأضلاع 9–11)'
    },
    organs: {
      en: 'Spleen, stomach (fundus), tail of pancreas, left kidney (upper pole), splenic flexure of colon',
      ru: 'Селезёнка, дно желудка, хвост поджелудочной железы, верхний полюс левой почки, селезёночный изгиб',
      ar: 'الطحال، قاع المعدة، ذيل البنكرياس، القطب العلوي للكلية اليسرى، الانثناء الطحالي للقولون'
    },
    clinical: {
      en: 'Splenic rupture/trauma (Kehr’s sign — referred left shoulder pain), splenomegaly, left subphrenic abscess, pancreatitis tail pain',
      ru: 'Разрыв/травма селезёнки (симптом Кера — боль в левом плече), спленомегалия, левый поддиафрагмальный абсцесс',
      ar: 'تمزق الطحال / الرضوض (علامة كير — ألم الكتف الأيسر)، ضخامة الطحال، خراج تحت الحجاب الأيسر'
    }
  },
  {
    id: 'rl',
    name: { en: 'Right Lumbar', ru: 'Правая боковая', ar: 'الخاصرة اليمنى' },
    match: /\b(ascending colon|intrarenal (arteries|veins) of right kidney|jejunum)\b|^kidney$/i,
    planes: {
      en: 'Lateral to right midclavicular line; between subcostal plane (above) and transtubercular plane (below)',
      ru: 'Латеральнее правой среднеключичной линии; между подрёберной (сверху) и межбугорковой (снизу) плоскостями',
      ar: 'وحشياً من خط منتصف الترقوة الأيمن؛ بين المستوى تحت الضلعي (علوياً) والمستوى بين الحديبتين (سفلياً)'
    },
    organs: {
      en: 'Ascending colon, right kidney, small intestine loops, right ureter',
      ru: 'Восходящая ободочная кишка, правая почка, петли тонкой кишки, правый мочеточник',
      ar: 'القولون الصاعد، الكلية اليمنى، عرى الأمعاء الدقيقة، الحالب الأيمن'
    },
    clinical: {
      en: 'Renal colic / nephrolithiasis, pyelonephritis (costovertebral tenderness), ascending colon pathology, retroperitoneal abscess',
      ru: 'Почечная колика / нефролитиаз, пиелонефрит, патология восходящей кишки, забрюшинный абсцесс',
      ar: 'المغص الكلوي / الحصيات الكلوية، التهاب الحويضة والكلية، أمراض القولون الصاعد، خراج خلف الصفاق'
    }
  },
  {
    id: 'um',
    name: { en: 'Umbilical', ru: 'Пупочная', ar: 'السرية' },
    match: /\b(transverse colon|jejunum|ileum|duodenum|mesocolon|abdominal aorta)\b|inferior vena cava \(abdominal part\)/i,
    planes: {
      en: 'Between right & left midclavicular lines; between subcostal plane (above) and transtubercular plane (below)',
      ru: 'Между среднеключичными линиями; между подрёберной (сверху) и межбугорковой (снизу) плоскостями',
      ar: 'بين خطي منتصف الترقوة؛ بين المستوى تحت الضلعي (علوياً) والمستوى بين الحديبتين (سفلياً)'
    },
    organs: {
      en: 'Transverse colon, small intestine (jejunum/ileum), abdominal aorta, IVC, omentum & mesentery',
      ru: 'Поперечная ободочная кишка, тонкая кишка, брюшная аорта, нижняя полая вена, брыжейка',
      ar: 'القولون المستعرض، الأمعاء الدقيقة، الأبهر البطني، الوريد الأجوف السفلي، المساريقا'
    },
    clinical: {
      en: 'Umbilical hernia, abdominal aortic aneurysm (AAA), early appendicitis (visceral T10 referred pain), bowel obstruction',
      ru: 'Пупочная грыжа, аневризма брюшной аорты, ранний аппендицит (боль T10), кишечная непроходимость',
      ar: 'الفتق السري، أم دم الأبهر البطني، التهاب الزائدة المبكر (ألم T10)، انسداد الأمعاء'
    }
  },
  {
    id: 'll',
    name: { en: 'Left Lumbar', ru: 'Левая боковая', ar: 'الخاصرة اليسرى' },
    match: /\b(descending colon|intrarenal (arteries|veins) of left kidney|jejunum)\b|^kidney$/i,
    planes: {
      en: 'Lateral to left midclavicular line; between subcostal plane (above) and transtubercular plane (below)',
      ru: 'Латеральнее левой среднеключичной линии; между подрёберной (сверху) и межбугорковой (снизу) плоскостями',
      ar: 'وحشياً من خط منتصف الترقوة الأيسر؛ بين المستوى تحت الضلعي (علوياً) والمستوى بين الحديبتين (سفلياً)'
    },
    organs: {
      en: 'Descending colon, left kidney, small intestine loops, left ureter',
      ru: 'Нисходящая ободочная кишка, левая почка, петли тонкой кишки, левый мочеточник',
      ar: 'القولون النازل، الكلية اليسرى، عرى الأمعاء الدقيقة، الحالب الأيسر'
    },
    clinical: {
      en: 'Left renal colic / pyelonephritis, descending colon colitis or diverticular disease, flank hematoma',
      ru: 'Левосторонняя почечная колика / пиелонефрит, колит или дивертикулёз нисходящей кишки',
      ar: 'المغص الكلوي الأيسر / التهاب الحويضة والكلية، التهاب القولون النازل أو داء الرتوج'
    }
  },
  {
    id: 'ri',
    name: { en: 'Right Iliac', ru: 'Правая подвздошная', ar: 'الحرقفية اليمنى' },
    match: /\b(vermiform appendix|meso-appendix|ascending colon|cecum|caecum|ileum)\b/i,
    planes: {
      en: 'Lateral to right midclavicular line; inferior to transtubercular plane; above right inguinal ligament',
      ru: 'Латеральнее правой среднеключичной линии; ниже межбугорковой плоскости; выше правой паховой связки',
      ar: 'وحشياً من خط منتصف الترقوة الأيمن؛ أسفل المستوى بين الحديبتين؛ فوق الرباط الأربي الأيمن'
    },
    organs: {
      en: 'Cecum, vermiform appendix, terminal ileum (right ovary/tube in females)',
      ru: 'Слепая кишка, аппендикс, терминальный отдел подвздошной кишки (правые придатки у женщин)',
      ar: 'الأعور، الزائدة الدودية، اللفائفي الانتهائي (المبيض/البوق الأيمن عند الإناث)'
    },
    clinical: {
      en: 'Acute appendicitis (McBurney’s point, Rovsing’s/psoas signs), inguinal hernia, Crohn’s ileitis, ovarian cyst/torsion, ectopic pregnancy',
      ru: 'Острый аппендицит (точка Мак-Бурнея), паховая грыжа, болезнь Крона, киста/перекрут яичника, внематочная беременность',
      ar: 'التهاب الزائدة الدودية الحاد (نقطة ماكبيرني)، الفتق الأربي، داء كرون، كيسة/انفتال المبيض، حمل هاجر'
    }
  },
  {
    id: 'hy',
    name: { en: 'Hypogastric', ru: 'Надлобковая', ar: 'الخثلية' },
    match: /\b(urinary bladder|sigmoid colon|rectum)\b/i,
    planes: {
      en: 'Between right & left midclavicular lines; inferior to transtubercular plane; superior to pubic symphysis',
      ru: 'Между среднеключичными линиями; ниже межбугорковой плоскости; выше лобкового симфиза',
      ar: 'بين خطي منتصف الترقوة؛ أسفل المستوى بين الحديبتين؛ فوق ارتفاق العانة'
    },
    organs: {
      en: 'Urinary bladder, sigmoid colon, rectum, small intestine loops (uterus/prostate)',
      ru: 'Мочевой пузырь, сигмовидная кишка, прямая кишка, петли тонкой кишки (матка/простата)',
      ar: 'المثانة البولية، القولون السيني، المستقيم، عرى الأمعاء الدقيقة (الرحم/البروستات)'
    },
    clinical: {
      en: 'Acute urinary retention / suprapubic catheterization, cystitis, pelvic inflammatory disease, uterine/bladder pathology',
      ru: 'Острая задержка мочи / надлобковая пункция, цистит, воспалительные заболевания таза',
      ar: 'احتباس البول الحاد / القثطرة فوق العانة، التهاب المثانة، داء الحوض الالتهابي'
    }
  },
  {
    id: 'li',
    name: { en: 'Left Iliac', ru: 'Левая подвздошная', ar: 'الحرقفية اليسرى' },
    match: /\b(sigmoid colon|descending colon)\b/i,
    planes: {
      en: 'Lateral to left midclavicular line; inferior to transtubercular plane; above left inguinal ligament',
      ru: 'Латеральнее левой среднеключичной линии; ниже межбугорковой плоскости; выше левой паховой связки',
      ar: 'وحشياً من خط منتصف الترقوة الأيسر؛ أسفل المستوى بين الحديبتين؛ فوق الرباط الأربي الأيسر'
    },
    organs: {
      en: 'Sigmoid colon, distal descending colon, small intestine loops (left ovary/tube in females)',
      ru: 'Сигмовидная кишка, дистальный отдел нисходящей кишки, петли тонкой кишки (левые придатки у женщин)',
      ar: 'القولون السيني، الجزء البعيد من القولون النازل، عرى الأمعاء الدقيقة (المبيض/البوق الأيسر عند الإناث)'
    },
    clinical: {
      en: 'Acute diverticulitis ("left-sided appendicitis"), sigmoid volvulus, constipation, left inguinal hernia, ovarian pathology',
      ru: 'Острый дивертикулит, заворот сигмовидной кишки, левосторонняя паховая грыжа, патология левого яичника',
      ar: 'التهاب الرتوج الحاد، انفتال القولون السيني، الفتق الأربي الأيسر، أمراض المبيض الأيسر'
    }
  }
];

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

function buildExplicitRegionOutlinePoints(regionId, side) {
  const c = (b) => b.getCenter(new THREE.Vector3());

  if (regionId === 'snuffbox') {
    const bScaph = getRegionMeshBox(/\bscaphoid\b/i, side);
    const bTrap = getRegionMeshBox(/\btrapezium\b/i, side);
    const bRad = getRegionMeshBox(/\bradius\b/i, side);
    const bMC1 = getRegionMeshBox(/\bfirst metacarpal bone\b/i, side);
    const cScaph = bScaph ? c(bScaph) : null;
    const cTrap = bTrap ? c(bTrap) : null;
    const floorPt = (cScaph && cTrap)
      ? cScaph.clone().lerp(cTrap, 0.5)
      : (cScaph || cTrap || (bMC1 ? c(bMC1) : null));
    if (floorPt) {
      const wristTopY = bRad ? bRad.min.y + 0.015 : floorPt.y + 0.025;
      const wristBotY = bMC1 ? bMC1.min.y : floorPt.y - 0.028;
      const styloidRef = bRad
        ? new THREE.Vector3(floorPt.x, bRad.min.y, floorPt.z)
        : new THREE.Vector3(floorPt.x, wristTopY - 0.008, floorPt.z);
      const styloidPt = bRad
        ? (getRegionClosestVertex(/\bradius\b/i, side, styloidRef, bRad.min.y - 0.01, bRad.min.y + 0.025) || styloidRef)
        : styloidRef;

      // Radial/anterior border (EPB/APL) strictly within the wrist-to-MC1 Y-band
      const radialRef = cTrap ? styloidPt.clone().lerp(cTrap, 0.55) : floorPt;
      const epbPt =
        getRegionClosestVertex(/\b(extensor pollicis brevis|abductor pollicis longus)\b/i, side, radialRef, wristBotY, wristTopY) ||
        getRegionClosestVertex(/\b(extensor pollicis brevis|abductor pollicis longus)\b/i, side, radialRef) ||
        (cTrap ? cTrap.clone() : floorPt.clone());

      // Ulnar/posterior border (EPL) strictly within the same wrist Y-band
      const ulnarRef = cScaph ? styloidPt.clone().lerp(cScaph, 0.65) : floorPt;
      const eplPt =
        getRegionClosestVertex(/\bextensor pollicis longus\b/i, side, ulnarRef, wristBotY, wristTopY) ||
        getRegionClosestVertex(/\bextensor pollicis longus\b/i, side, ulnarRef) ||
        (cScaph ? cScaph.clone() : floorPt.clone());

      // Distal apex: proximal base of the 1st metacarpal (or trapezium -> MC1 joint)
      const mcRef = cTrap || floorPt;
      const apexPt = bMC1
        ? (getRegionClosestVertex(/\bfirst metacarpal bone\b/i, side, mcRef, c(bMC1).y - 0.005, bMC1.max.y + 0.005) || c(bMC1))
        : floorPt.clone().add(new THREE.Vector3(0, -0.024, 0));

      // Gentle radial-dorsal outward offset so the triangle hugs the surface cleanly over scaphoid & trapezium
      const outwardDir = new THREE.Vector3(
        floorPt.x >= 0 ? 0.85 : -0.85,
        0,
        -0.55
      ).normalize();
      const nudge = (pt) => pt.clone().addScaledVector(outwardDir, 0.006);

      return [nudge(epbPt), nudge(apexPt), nudge(eplPt)];
    }
  }

  if (regionId === 'femoral_triangle') {
    const bIng = getRegionMeshBox(/\binguinal ligament\b/i, side);
    const bFem = getRegionMeshBox(/\bfemur\b/i, side);
    const bSart = getRegionMeshBox(/\bsartorius muscle\b/i, side);
    const bAdd = getRegionMeshBox(/\badductor longus\b/i, side);
    if (bSart && bAdd) {
      const sampleVertsFor = (rx) => {
        const arr = [];
        meshMap.forEach((mesh, key) => {
          const en0 = partsData[key]?.answers?.en?.[0] || key;
          if (!rx.test(key) && !rx.test(en0)) return;
          if (!matchesSurgicalSide(en0, key, side)) return;
          sampleMeshWorldVertices(mesh, 450, arr);
        });
        return arr;
      };
      const sartVerts = sampleVertsFor(/\bsartorius muscle\b/i);
      const addVerts = sampleVertsFor(/\badductor longus\b/i);

      // Superolateral corner (ASIS): most superior/lateral anterior point of sartorius
      const sartH = bSart.max.y - bSart.min.y;
      const sartTopBand = sartVerts.filter((v) => v.y >= bSart.max.y - Math.max(0.02, sartH * 0.08));
      let supLat = new THREE.Vector3(side === 'right' ? bSart.min.x : bSart.max.x, bSart.max.y, bSart.max.z);
      if (sartTopBand.length > 0) {
        supLat = sartTopBand[0].clone();
        sartTopBand.forEach((v) => {
          if (Math.abs(v.x) > Math.abs(supLat.x) || (Math.abs(v.x) === Math.abs(supLat.x) && v.z > supLat.z)) {
            supLat.copy(v);
          }
        });
      }

      // Superomedial corner (Pubic tubercle): most superior/medial anterior point of adductor longus
      const addH = bAdd.max.y - bAdd.min.y;
      const addTopBand = addVerts.filter((v) => v.y >= bAdd.max.y - Math.max(0.02, addH * 0.12));
      let supMed = new THREE.Vector3(side === 'right' ? bAdd.max.x : bAdd.min.x, bAdd.max.y, bAdd.max.z);
      if (addTopBand.length > 0) {
        supMed = addTopBand[0].clone();
        addTopBand.forEach((v) => {
          if (Math.abs(v.x) < Math.abs(supMed.x) || (Math.abs(v.x) === Math.abs(supMed.x) && v.z > supMed.z)) {
            supMed.copy(v);
          }
        });
      }

      // Inferior apex: crossing/meeting level ~25-35% down femur from inguinal line
      const ingY = (supLat.y + supMed.y) * 0.5;
      const femH = bFem ? (bFem.max.y - bFem.min.y) : Math.max(sartH, addH * 1.6);
      const apexTopY = ingY - femH * 0.24;
      const apexBotY = ingY - femH * 0.36;
      const targetApexY = ingY - femH * 0.30;
      const sartApexBand = sartVerts.filter((v) => v.y >= apexBotY && v.y <= apexTopY);
      const addApexBand = addVerts.filter((v) => v.y >= apexBotY && v.y <= apexTopY);

      let apexPt = new THREE.Vector3((supLat.x + supMed.x) * 0.42, targetApexY, Math.max(supLat.z, supMed.z));
      if (sartApexBand.length > 0 && addApexBand.length > 0) {
        // Pick the closest pair between medial border of sartorius and medial border of adductor longus
        let bestD = Infinity;
        let bestS = sartApexBand[0];
        let bestA = addApexBand[0];
        const stepS = Math.max(1, Math.floor(sartApexBand.length / 40));
        const stepA = Math.max(1, Math.floor(addApexBand.length / 40));
        for (let i = 0; i < sartApexBand.length; i += stepS) {
          const sv = sartApexBand[i];
          for (let j = 0; j < addApexBand.length; j += stepA) {
            const av = addApexBand[j];
            const d = Math.hypot(sv.x - av.x, (sv.y - av.y) * 1.5);
            if (d < bestD) { bestD = d; bestS = sv; bestA = av; }
          }
        }
        apexPt.set(
          (bestS.x + bestA.x) * 0.5,
          (bestS.y + bestA.y) * 0.5,
          Math.max(bestS.z, bestA.z)
        );
      }

      const zFront = Math.max(
        supLat.z,
        supMed.z,
        apexPt.z,
        bIng ? bIng.max.z : -Infinity
      ) + 0.010;
      supLat.z = zFront;
      supMed.z = zFront;
      apexPt.z = zFront;

      return [supLat, supMed, apexPt];
    }
  }

  if (regionId === 'cubital') {
    const bHum = getRegionMeshBox(/\bhumerus\b/i, side);
    const bBones = getRegionMeshBox(/\b(radius|ulna)\b/i, side);
    const bPT = getRegionMeshBox(/\bpronator teres\b/i, side);
    const bBR = getRegionMeshBox(/\bbrachioradialis muscle\b/i, side);
    if (bHum || (bPT && bBR)) {
      const humH = bHum ? (bHum.max.y - bHum.min.y) : 0;
      const elbowY = bHum
        ? (bHum.min.y + humH * 0.10)
        : (bBones ? bBones.max.y : Math.min(bPT ? bPT.max.y : Infinity, bBR ? bBR.max.y : Infinity));

      // Distal humerus medial & lateral epicondyles at elbowY
      let medX = bPT ? c(bPT).x : (bHum ? bHum.min.x : 0);
      let latX = bBR ? c(bBR).x : (bHum ? bHum.max.x : 0);
      let humZ = bHum ? bHum.max.z : -Infinity;
      if (bHum) {
        const humVerts = [];
        meshMap.forEach((mesh, key) => {
          const en0 = partsData[key]?.answers?.en?.[0] || key;
          if (!/\bhumerus\b/i.test(key) && !/\bhumerus\b/i.test(en0)) return;
          if (!matchesSurgicalSide(en0, key, side)) return;
          sampleMeshWorldVertices(mesh, 400, humVerts);
        });
        const band = humVerts.filter((v) => v.y >= bHum.min.y && v.y <= bHum.min.y + humH * 0.14);
        if (band.length >= 2) {
          let minAbsX = Infinity;
          let maxAbsX = -Infinity;
          band.forEach((v) => {
            const ax = Math.abs(v.x);
            if (ax < minAbsX) { minAbsX = ax; medX = v.x; }
            if (ax > maxAbsX) { maxAbsX = ax; latX = v.x; }
            if (v.z > humZ) humZ = v.z;
          });
        }
      }

      const zFront = Math.max(
        humZ,
        bPT ? bPT.max.z : -Infinity,
        bBR ? bBR.max.z : -Infinity
      ) + 0.006;

      const supMed = new THREE.Vector3(medX, elbowY, zFront);
      const supLat = new THREE.Vector3(latX, elbowY, zFront);

      // Distal apex: ~22% down the forearm from elbowY where pronator teres & brachioradialis meet
      const foreH = bBones ? (bBones.max.y - bBones.min.y) : 0;
      const apexY = bBones
        ? (elbowY - foreH * 0.22)
        : (bPT && bBR ? Math.max(bPT.min.y, bBR.min.y) : elbowY - 0.07);
      const apexRefX = (medX + latX) * 0.5;
      const ptAtApex = bPT ? getRegionClosestVertex(/\bpronator teres\b/i, side, new THREE.Vector3(apexRefX, apexY, zFront), apexY - 0.02, apexY + 0.02) : null;
      const brAtApex = bBR ? getRegionClosestVertex(/\bbrachioradialis muscle\b/i, side, new THREE.Vector3(apexRefX, apexY, zFront), apexY - 0.02, apexY + 0.02) : null;
      const apexX = (ptAtApex && brAtApex) ? (ptAtApex.x + brAtApex.x) * 0.5 : apexRefX;
      const apex = new THREE.Vector3(apexX, apexY, zFront);

      return [supMed, supLat, apex];
    }
  }

  if (regionId === 'popliteal') {
    const bFem = getRegionMeshBox(/\bfemur\b/i, side);
    const bTib = getRegionMeshBox(/\b(tibia|fibula)\b/i, side);
    const bBF = getRegionMeshBox(/\bbiceps femoris\b/i, side);
    const bST = getRegionMeshBox(/\b(semimembranosus muscle|semitendinosus muscle)\b/i, side);
    const bGL = getRegionMeshBox(/\blateral head of gastrocnemius\b/i, side);
    const bGM = getRegionMeshBox(/\bmedial head of gastrocnemius\b/i, side);
    if (bBF && bST && bGL && bGM) {
      const cBF = c(bBF);
      const cST = c(bST);
      const cGL = c(bGL);
      const cGM = c(bGM);
      const femH = bFem ? (bFem.max.y - bFem.min.y) : 0;
      const tibH = bTib ? (bTib.max.y - bTib.min.y) : 0;
      const supY = bFem ? (bFem.min.y + femH * 0.22) : Math.min(bBF.max.y, bST.max.y);
      const kneeY = bFem ? bFem.min.y : ((bBF.min.y + bGL.max.y) * 0.5);
      const infY = bTib ? (bTib.max.y - tibH * 0.16) : Math.min(bGL.min.y, bGM.min.y);
      const zBack = Math.min(bBF.min.z, bST.min.z, bGL.min.z, bGM.min.z) - 0.006;

      const supApex = new THREE.Vector3((cBF.x + cST.x) * 0.5, supY, zBack);
      const latPt = new THREE.Vector3(cBF.x, kneeY, zBack);
      const infApex = new THREE.Vector3((cGL.x + cGM.x) * 0.5, infY, zBack);
      const medPt = new THREE.Vector3(cST.x, kneeY, zBack);
      return [supApex, latPt, infApex, medPt];
    }
  }

  return null;
}

function sampleMeshWorldVertices(rootObj, maxTotalPerMesh, outArr) {
  if (!rootObj) return;
  const v = new THREE.Vector3();
  const meshes = [];
  if (rootObj.isMesh && rootObj.geometry?.attributes?.position) {
    meshes.push(rootObj);
  } else if (typeof rootObj.traverse === 'function') {
    rootObj.traverse((child) => {
      if (child.isMesh && child.geometry?.attributes?.position) meshes.push(child);
    });
  }
  meshes.forEach((m) => {
    m.updateWorldMatrix(true, false);
    const pos = m.geometry.attributes.position;
    const count = pos.count;
    if (count === 0) return;
    const stride = Math.max(1, Math.floor(count / maxTotalPerMesh));
    for (let i = 0; i < count; i += stride) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      outArr.push(v.clone());
    }
  });
}

function buildAutoRegionOutlinePoints(regionObj, side) {
  if (regionObj.id === 'axilla') {
    const bSub = getRegionMeshBox(/\bsubscapularis\b/i, side);
    const bTeres = getRegionMeshBox(/\bteres major\b/i, side);
    const bClav = getRegionMeshBox(/\bclavicle\b/i, side);
    const bHum = getRegionMeshBox(/\bhumerus\b/i, side);
    if (!bSub && !bTeres && !bClav && !bHum) return null;

    const cClav = bClav ? bClav.getCenter(new THREE.Vector3()) : null;
    const cSub = bSub ? bSub.getCenter(new THREE.Vector3()) : null;
    const cTeres = bTeres ? bTeres.getCenter(new THREE.Vector3()) : null;

    // Clamp vertical Y-band strictly between inferior border of teres major (axillary fold)
    // and clavicle midpoint / superior border of subscapularis (never above clavicle)
    const maxY = Math.min(
      cClav ? cClav.y : Infinity,
      bSub ? bSub.max.y : Infinity,
      bHum ? bHum.max.y : Infinity
    );
    const resolvedMaxY = Number.isFinite(maxY) ? maxY : (cSub ? cSub.y + 0.05 : 1.35);
    const minY = bTeres
      ? bTeres.min.y
      : (bSub ? bSub.min.y : (bHum ? bHum.max.y - (bHum.max.y - bHum.min.y) * 0.25 : resolvedMaxY - 0.12));
    const clampedMinY = Math.min(minY, resolvedMaxY - 0.04);

    // Medial/lateral bounds anchored to subscapularis/teres major & medial border of upper 25% of humerus
    const medAnchorX = (cSub && cTeres) ? (cSub.x + cTeres.x) * 0.5 : (cSub ? cSub.x : (cTeres ? cTeres.x : (cClav ? cClav.x : 0)));
    const sideSign = medAnchorX >= 0 ? 1 : -1;
    let latX = medAnchorX + 0.06 * sideSign;
    if (bHum) {
      const humH = bHum.max.y - bHum.min.y;
      const humBandTop = bHum.max.y;
      const humBandBot = bHum.max.y - humH * 0.25;
      const medHumPt = getRegionClosestVertex(/\bhumerus\b/i, side, new THREE.Vector3(medAnchorX, (humBandTop + humBandBot) * 0.5, cSub ? cSub.z : 0), humBandBot, humBandTop);
      if (medHumPt) latX = medHumPt.x;
    }
    const medX = bSub
      ? (sideSign > 0 ? Math.min(bSub.min.x, medAnchorX) : Math.max(bSub.max.x, medAnchorX))
      : (medAnchorX - 0.03 * sideSign);

    const bFront = getRegionMeshBox(/\bpectoralis (major|minor)\b/i, side);
    const bBack = bSub || bTeres;
    const outerZ = bFront
      ? Math.max(bFront.max.z, bBack ? bBack.max.z : -Infinity)
      : ((bBack ? bBack.max.z : 0) + 0.045);
    const innerZ = bBack ? bBack.min.z : (outerZ - 0.07);

    // Build compact axillary pyramid/pocket control points (apex near clavicle, base at axillary fold)
    const apexX = medX * 0.65 + latX * 0.35;
    const makeCtrl = (z) => [
      new THREE.Vector3(apexX, resolvedMaxY, z),
      new THREE.Vector3(apexX * 0.35 + latX * 0.65, resolvedMaxY * 0.58 + clampedMinY * 0.42, z),
      new THREE.Vector3(latX, clampedMinY + (resolvedMaxY - clampedMinY) * 0.12, z),
      new THREE.Vector3((medX + latX) * 0.5, clampedMinY, z),
      new THREE.Vector3(medX, clampedMinY + (resolvedMaxY - clampedMinY) * 0.18, z),
      new THREE.Vector3(medX * 0.78 + apexX * 0.22, resolvedMaxY * 0.62 + clampedMinY * 0.38, z)
    ];

    return {
      outerPts: new THREE.CatmullRomCurve3(makeCtrl(outerZ), true, 'catmullrom', 0.45).getPoints(96),
      deepPts: new THREE.CatmullRomCurve3(makeCtrl(innerZ), true, 'catmullrom', 0.45).getPoints(96)
    };
  }

  if (regionObj.id === 'pleural') {
    const excludePleuralOutlineRx = /\b(rib|costal|intercostal|diaphragm|diaphragmatic|nerve|artery|arteries|vein|veins|lymph|node|nodes|bronch|trachea)\b/i;
    const includeLungPleuraRx = /\b(superior lobe of (left|right) lung|middle lobe of right lung|inferior lobe of (left|right) lung|lung|pleura)\b/i;
    const candidates = [];
    meshMap.forEach((mesh, key) => {
      const en0 = partsData[key]?.answers?.en?.[0] || key;
      if (excludePleuralOutlineRx.test(key) || excludePleuralOutlineRx.test(en0)) return;
      if (!includeLungPleuraRx.test(key) && !includeLungPleuraRx.test(en0)) return;
      const isBilateralPleura = /\bpleura\b/i.test(`${en0} ${key}`) && !/\b(left|right)\b/i.test(`${en0} ${key}`);
      if (!isBilateralPleura && !matchesSurgicalSide(en0, key, side)) return;
      candidates.push({ mesh, isBilateralPleura });
    });

    let samples = [];
    if (candidates.length > 0) {
      const perMeshBudget = Math.max(40, Math.floor(480 / candidates.length));
      candidates.forEach(({ mesh, isBilateralPleura }) => {
        const tmp = [];
        sampleMeshWorldVertices(mesh, perMeshBudget, tmp);
        for (let i = 0; i < tmp.length; i++) {
          const p = tmp[i];
          if (isBilateralPleura) {
            // Anatomical +Z anterior, X=0 midline: patient right is -X, patient left is +X
            if (side === 'right' && p.x > 0.005) continue;
            if (side === 'left' && p.x < -0.005) continue;
          }
          samples.push(p);
        }
      });
    }
    if (samples.length < 8) return null;

    let cx = 0;
    let cy = 0;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < samples.length; i++) {
      const p = samples[i];
      cx += p.x;
      cy += p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    cx /= samples.length;
    cy /= samples.length;

    const SECTORS = 28;
    const bestR = new Float32Array(SECTORS);
    const bestPt = new Array(SECTORS).fill(null);
    for (let i = 0; i < samples.length; i++) {
      const p = samples[i];
      const du = p.x - cx;
      const dv = p.y - cy;
      const r = Math.hypot(du, dv);
      if (r < 1e-5) continue;
      let angle = Math.atan2(dv, du);
      if (angle < 0) angle += Math.PI * 2;
      const idx = Math.min(SECTORS - 1, Math.floor((angle / (Math.PI * 2)) * SECTORS));
      if (r > bestR[idx]) {
        bestR[idx] = r;
        bestPt[idx] = p;
      }
    }

    const outerCtrl = [];
    const deepCtrl = [];
    const outerZ = maxZ + 0.003;
    const innerZ = Math.abs(maxZ - minZ) < 0.02 ? maxZ - 0.04 : minZ - 0.003;
    for (let i = 0; i < SECTORS; i++) {
      if (!bestPt[i]) continue;
      const oPt = bestPt[i].clone();
      const dPt = bestPt[i].clone();
      oPt.z = oPt.z * 0.35 + outerZ * 0.65;
      dPt.z = dPt.z * 0.35 + innerZ * 0.65;
      outerCtrl.push(oPt);
      deepCtrl.push(dPt);
    }
    if (outerCtrl.length < 4) return null;

    const smoothLoop = (pts) => {
      const out = [];
      const n = pts.length;
      for (let i = 0; i < n; i++) {
        const prev = pts[(i - 1 + n) % n];
        const curr = pts[i];
        const next = pts[(i + 1) % n];
        out.push(new THREE.Vector3(
          prev.x * 0.18 + curr.x * 0.64 + next.x * 0.18,
          prev.y * 0.18 + curr.y * 0.64 + next.y * 0.18,
          prev.z * 0.18 + curr.z * 0.64 + next.z * 0.18
        ));
      }
      return new THREE.CatmullRomCurve3(out, true, 'catmullrom', 0.45).getPoints(96);
    };

    return {
      outerPts: smoothLoop(outerCtrl),
      deepPts: smoothLoop(deepCtrl)
    };
  }

  if (regionObj.id === 'mediastinal') {
    const excludeMediastinalOutlineRx = /\b(diaphragm|diaphragmatic|lung|pleur|rib|costal|intercostal|musculophrenic|phrenic)\b/i;
    const bManub = getRegionMeshBox(/\bmanubrium of sternum\b/i, 'both');
    const bT1 = getRegionMeshBox(/\bvertebra t1\b/i, 'both');
    const bSternum = getRegionMeshBox(/\b(manubrium of sternum|body of sternum|sternum)\b/i, 'both');
    const bXiph = getRegionMeshBox(/\bxiphoid process\b/i, 'both');
    const bHeart = getRegionMeshBox(/\b(heart|atrium|ventricle|pericard|papillary muscle)\b/i, 'both');
    const bSpine = getRegionMeshBox(/\bvertebra t\d+\b/i, 'both');

    // Superior limit: thoracic inlet / suprasternal notch (manubrium / T1 level)
    let supY = Infinity;
    if (bManub) supY = Math.min(supY, bManub.max.y + 0.01);
    if (bT1) supY = Math.min(supY, bT1.max.y + 0.01);
    if (!Number.isFinite(supY)) supY = bHeart ? bHeart.max.y + 0.09 : 1.45;

    // Inferior limit: central tendon of diaphragm / xiphoid process level (just below cardiac apex)
    let infY = -Infinity;
    if (bHeart) infY = Math.max(infY, bHeart.min.y - 0.012);
    if (bXiph) infY = Math.max(infY, bXiph.min.y - 0.015);
    if (!Number.isFinite(infY)) infY = supY - 0.24;
    if (infY >= supY - 0.06) infY = supY - 0.22;

    // Lateral limits: narrow central thoracic space between medial borders of lungs/pleura
    // (slightly wider on patient's left (+X) for the cardiac apex; never flares out along diaphragm)
    const cx = bSternum ? (bSternum.min.x + bSternum.max.x) * 0.5 : 0;
    const sternumHalfW = bSternum ? Math.max((bSternum.max.x - bSternum.min.x) * 0.5, 0.02) : 0.025;
    const maxRightReach = Math.max(sternumHalfW * 2.8, 0.065);
    const maxLeftReach = Math.max(sternumHalfW * 3.8, 0.095);
    const minRightX = bHeart ? Math.max(bHeart.min.x - 0.012, cx - maxRightReach) : (cx - maxRightReach);
    const maxLeftX = bHeart ? Math.min(bHeart.max.x + 0.012, cx + maxLeftReach) : (cx + maxLeftReach);

    // Depth limits: anterior sternum/heart to posterior thoracic vertebrae
    const outerZ = Math.max(
      bSternum ? bSternum.max.z : -Infinity,
      bHeart ? bHeart.max.z : -Infinity
    );
    const innerZ = Math.min(
      bSpine ? bSpine.min.z : Infinity,
      bHeart ? bHeart.min.z : Infinity
    );
    const resolvedOuterZ = Number.isFinite(outerZ) ? outerZ + 0.004 : 0.12;
    const resolvedInnerZ = Number.isFinite(innerZ) ? innerZ - 0.004 : resolvedOuterZ - 0.14;

    const candidates = [];
    meshMap.forEach((mesh, key) => {
      if (!activeSurgicalRegionKeys.has(key)) return;
      if (activeSurgicalRegionBoneKeys.has(key)) return;
      const en0 = partsData[key]?.answers?.en?.[0] || key;
      if (excludeMediastinalOutlineRx.test(key) || excludeMediastinalOutlineRx.test(en0)) return;
      candidates.push(mesh);
    });

    let samples = [];
    if (candidates.length > 0) {
      const perMeshBudget = Math.max(30, Math.floor(420 / candidates.length));
      candidates.forEach((mesh) => sampleMeshWorldVertices(mesh, perMeshBudget, samples));
      samples = samples.filter(
        (p) => p.y >= infY && p.y <= supY && p.x >= minRightX && p.x <= maxLeftX
      );
    }

    if (samples.length >= 8) {
      const SECTORS = 28;
      let scx = 0;
      let scy = 0;
      for (let i = 0; i < samples.length; i++) {
        scx += samples[i].x;
        scy += samples[i].y;
      }
      scx /= samples.length;
      scy /= samples.length;
      const bestR = new Float32Array(SECTORS);
      const bestPt = new Array(SECTORS).fill(null);
      for (let i = 0; i < samples.length; i++) {
        const p = samples[i];
        const du = p.x - scx;
        const dv = p.y - scy;
        const r = Math.hypot(du, dv);
        if (r < 1e-5) continue;
        let angle = Math.atan2(dv, du);
        if (angle < 0) angle += Math.PI * 2;
        const idx = Math.min(SECTORS - 1, Math.floor((angle / (Math.PI * 2)) * SECTORS));
        if (r > bestR[idx]) {
          bestR[idx] = r;
          bestPt[idx] = p;
        }
      }
      const outerCtrl = [];
      const deepCtrl = [];
      for (let i = 0; i < SECTORS; i++) {
        if (!bestPt[i]) continue;
        const oPt = bestPt[i].clone();
        const dPt = bestPt[i].clone();
        oPt.x = Math.max(minRightX, Math.min(maxLeftX, oPt.x));
        dPt.x = oPt.x;
        oPt.y = Math.max(infY, Math.min(supY, oPt.y));
        dPt.y = oPt.y;
        oPt.z = oPt.z * 0.3 + resolvedOuterZ * 0.7;
        dPt.z = dPt.z * 0.3 + resolvedInnerZ * 0.7;
        outerCtrl.push(oPt);
        deepCtrl.push(dPt);
      }
      if (outerCtrl.length >= 4) {
        const smoothLoop = (pts) => {
          const out = [];
          const n = pts.length;
          for (let i = 0; i < n; i++) {
            const prev = pts[(i - 1 + n) % n];
            const curr = pts[i];
            const next = pts[(i + 1) % n];
            out.push(new THREE.Vector3(
              prev.x * 0.18 + curr.x * 0.64 + next.x * 0.18,
              prev.y * 0.18 + curr.y * 0.64 + next.y * 0.18,
              prev.z * 0.18 + curr.z * 0.64 + next.z * 0.18
            ));
          }
          return new THREE.CatmullRomCurve3(out, true, 'catmullrom', 0.45).getPoints(96);
        };
        return {
          outerPts: smoothLoop(outerCtrl),
          deepPts: smoothLoop(deepCtrl)
        };
      }
    }

    // Anatomical fallback box tightly around the central thoracic mediastinum
    const topHalfW = sternumHalfW * 1.45;
    const midRightX = Math.max(minRightX, cx - maxRightReach * 0.85);
    const midLeftX = Math.min(maxLeftX, cx + maxLeftReach * 0.92);
    const makeCtrl = (z) => [
      new THREE.Vector3(cx, supY, z),
      new THREE.Vector3(cx + topHalfW, supY - (supY - infY) * 0.12, z),
      new THREE.Vector3(midLeftX, (supY + infY) * 0.45, z),
      new THREE.Vector3(midLeftX * 0.85 + cx * 0.15, infY + (supY - infY) * 0.08, z),
      new THREE.Vector3(cx + (midLeftX + midRightX) * 0.12, infY, z),
      new THREE.Vector3(midRightX * 0.85 + cx * 0.15, infY + (supY - infY) * 0.12, z),
      new THREE.Vector3(midRightX, (supY + infY) * 0.48, z),
      new THREE.Vector3(cx - topHalfW, supY - (supY - infY) * 0.12, z)
    ];
    return {
      outerPts: new THREE.CatmullRomCurve3(makeCtrl(resolvedOuterZ), true, 'catmullrom', 0.45).getPoints(96),
      deepPts: new THREE.CatmullRomCurve3(makeCtrl(resolvedInnerZ), true, 'catmullrom', 0.45).getPoints(96)
    };
  }

  const isForearm = regionObj.id === 'forearm_ant' || regionObj.id === 'forearm_post';
  const excludeLongForearmRx = /\b(humerus|scapula|clavicle|nerve|artery|arteries|vein|veins|palmar|digital|branch|branches|communicating)\b/i;
  const excludeLowerExtraRx = /\b(psoas major|iliacus|nerve|artery|arteries|vein|veins|branch|branches|bursa)\b/i;
  const isLowerLeg = regionObj.id === 'leg_ant' || regionObj.id === 'leg_lat' || regionObj.id === 'leg_sup_post' || regionObj.id === 'leg_deep_post';
  const isLowerClamped = isLowerLeg || regionObj.id === 'thigh_ant' || regionObj.id === 'thigh_med' || regionObj.id === 'thigh_post' || regionObj.id === 'adductor_canal' || regionObj.id === 'gluteal' || regionObj.id === 'tarsal_tunnel';

  let clampMinY = -Infinity;
  let clampMaxY = Infinity;
  if (isForearm) {
    const bBones = getRegionMeshBox(/\b(radius|ulna)\b/i, side);
    if (bBones) {
      clampMaxY = bBones.max.y + 0.015;
      clampMinY = bBones.min.y - 0.008;
    }
  } else if (regionObj.id === 'thigh_ant') {
    const bIng = getRegionMeshBox(/\binguinal ligament\b/i, side);
    const bFem = getRegionMeshBox(/\bfemur\b/i, side);
    const bPat = getRegionMeshBox(/\bpatella\b/i, side);
    clampMaxY = bIng ? bIng.max.y : (bFem ? bFem.max.y : Infinity);
    clampMinY = bPat ? bPat.min.y : (bFem ? bFem.min.y : -Infinity);
  } else if (regionObj.id === 'adductor_canal') {
    const bFem = getRegionMeshBox(/\bfemur\b/i, side);
    if (bFem) {
      const femH = bFem.max.y - bFem.min.y;
      clampMaxY = bFem.max.y - femH * 0.33;
      clampMinY = bFem.max.y - femH * 0.72;
    }
  } else if (regionObj.id === 'thigh_med') {
    const bFem = getRegionMeshBox(/\bfemur\b/i, side);
    if (bFem) {
      clampMaxY = bFem.max.y;
      clampMinY = bFem.min.y;
    }
  } else if (regionObj.id === 'gluteal') {
    const bHip = getRegionMeshBox(/\bhip bone\b/i, side);
    if (bHip) {
      clampMaxY = bHip.max.y;
      clampMinY = bHip.min.y;
    }
  } else if (regionObj.id === 'thigh_post') {
    const bHip = getRegionMeshBox(/\bhip bone\b/i, side);
    const bFem = getRegionMeshBox(/\bfemur\b/i, side);
    clampMaxY = bHip ? bHip.min.y + 0.04 : (bFem ? bFem.max.y : Infinity);
    clampMinY = bFem ? bFem.min.y : -Infinity;
  } else if (isLowerLeg) {
    const bLeg = getRegionMeshBox(/\b(tibia|fibula)\b/i, side);
    if (bLeg) {
      clampMaxY = bLeg.max.y + 0.01;
      clampMinY = bLeg.min.y - 0.005;
    }
  } else if (regionObj.id === 'tarsal_tunnel') {
    const bTib = getRegionMeshBox(/\btibia\b/i, side);
    const bCalc = getRegionMeshBox(/\bcalcaneus\b/i, side);
    clampMaxY = bTib ? (bTib.min.y + 0.03) : Infinity;
    clampMinY = bCalc ? bCalc.min.y : -Infinity;
  }

  const candidates = [];
  meshMap.forEach((mesh, key) => {
    if (!activeSurgicalRegionKeys.has(key)) return;
    if (activeSurgicalRegionBoneKeys.has(key)) return;
    const en0 = partsData[key]?.answers?.en?.[0] || key;
    if (!matchesSurgicalSide(en0, key, side)) return;
    if (isForearm && (excludeLongForearmRx.test(key) || excludeLongForearmRx.test(en0))) return;
    if (isLowerClamped && (excludeLowerExtraRx.test(key) || excludeLowerExtraRx.test(en0))) return;
    candidates.push(mesh);
  });
  if (candidates.length === 0) {
    meshMap.forEach((mesh, key) => {
      if (!activeSurgicalRegionKeys.has(key)) return;
      const en0 = partsData[key]?.answers?.en?.[0] || key;
      if (!matchesSurgicalSide(en0, key, side)) return;
      if (isForearm && (excludeLongForearmRx.test(key) || excludeLongForearmRx.test(en0))) return;
      if (isLowerClamped && (excludeLowerExtraRx.test(key) || excludeLowerExtraRx.test(en0))) return;
      candidates.push(mesh);
    });
  }
  if (candidates.length === 0) return null;

  const perMeshBudget = Math.max(30, Math.floor(420 / candidates.length));
  let samples = [];
  candidates.forEach((mesh) => sampleMeshWorldVertices(mesh, perMeshBudget, samples));
  if ((isForearm || isLowerClamped) && Number.isFinite(clampMinY) && Number.isFinite(clampMaxY)) {
    const clamped = samples.filter((p) => p.y >= clampMinY && p.y <= clampMaxY);
    if (clamped.length >= 6) samples = clamped;
  }
  if (samples.length < 6) return null;

  const lateralSet = new Set(['parotid', 'buccal', 'temporal', 'infratemporal', 'leg_lat']);
  const posteriorSet = new Set(['arm_post', 'forearm_post', 'thigh_post', 'gluteal', 'leg_sup_post', 'leg_deep_post']);
  const isLateral = lateralSet.has(regionObj.id);
  const isPosterior = posteriorSet.has(regionObj.id);

  // Compute centroid & depth envelope
  let cx = 0;
  let cy = 0;
  let cz = 0;
  let minDepth = Infinity;
  let maxDepth = -Infinity;
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    cx += p.x;
    cy += p.y;
    cz += p.z;
    const d = isLateral ? p.x : p.z;
    if (d < minDepth) minDepth = d;
    if (d > maxDepth) maxDepth = d;
  }
  cx /= samples.length;
  cy /= samples.length;
  cz /= samples.length;

  const cu = isLateral ? cz : cx;
  const cv = cy;
  const outwardSign = isLateral ? (cx >= 0 ? 1 : -1) : (isPosterior ? -1 : 1);
  const outerDepth = outwardSign > 0 ? maxDepth : minDepth;
  const innerDepth = outwardSign > 0 ? minDepth : maxDepth;

  // Polar radial envelope across 28 angular sectors (tight organic contour)
  const SECTORS = 28;
  const bestR = new Float32Array(SECTORS);
  const bestPt = new Array(SECTORS).fill(null);
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    const u = isLateral ? p.z : p.x;
    const v = p.y;
    const du = u - cu;
    const dv = v - cv;
    const r = Math.hypot(du, dv);
    if (r < 1e-5) continue;
    let angle = Math.atan2(dv, du); // -PI..PI
    if (angle < 0) angle += Math.PI * 2;
    const idx = Math.min(SECTORS - 1, Math.floor((angle / (Math.PI * 2)) * SECTORS));
    if (r > bestR[idx]) {
      bestR[idx] = r;
      bestPt[idx] = p;
    }
  }

  // Build smooth superficial & deep contour loops for true 3D depth/topography
  const outerCtrl = [];
  const deepCtrl = [];
  const targetDepth = Math.abs(outerDepth - innerDepth) < 0.012
    ? outerDepth - 0.018 * outwardSign
    : innerDepth;
  for (let i = 0; i < SECTORS; i++) {
    if (!bestPt[i]) continue;
    const oPt = bestPt[i].clone();
    const dPt = bestPt[i].clone();
    if (isLateral) {
      oPt.x = oPt.x * 0.35 + outerDepth * 0.65 + 0.002 * outwardSign;
      dPt.x = dPt.x * 0.35 + targetDepth * 0.65 - 0.002 * outwardSign;
    } else {
      oPt.z = oPt.z * 0.35 + outerDepth * 0.65 + 0.002 * outwardSign;
      dPt.z = dPt.z * 0.35 + targetDepth * 0.65 - 0.002 * outwardSign;
    }
    outerCtrl.push(oPt);
    deepCtrl.push(dPt);
  }
  if (outerCtrl.length < 4) return null;

  // Light 1-pass circular smoothing to remove single-vertex spikes before Catmull-Rom spline
  const smoothLoop = (pts) => {
    const out = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      out.push(new THREE.Vector3(
        prev.x * 0.18 + curr.x * 0.64 + next.x * 0.18,
        prev.y * 0.18 + curr.y * 0.64 + next.y * 0.18,
        prev.z * 0.18 + curr.z * 0.64 + next.z * 0.18
      ));
    }
    return new THREE.CatmullRomCurve3(out, true, 'catmullrom', 0.45).getPoints(96);
  };

  return {
    outerPts: smoothLoop(outerCtrl),
    deepPts: smoothLoop(deepCtrl)
  };
}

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
      const explicitPts = buildExplicitRegionOutlinePoints(regionObj.id, s);
      if (explicitPts) {
        const loop = createSurgicalOutlineLoop(explicitPts, { dashed: false, showVertices: true, opacity: 0.96 });
        if (loop) surgicalRegionOutlineGroup.add(loop);
      } else {
        const contour = buildAutoRegionOutlinePoints(regionObj, s);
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

function setMeshClippingPlane(rootObj, plane) {
  if (!rootObj) return;
  const applyTo = (m) => {
    if (!m.material) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((mat) => {
      const target = plane ? [plane] : [];
      const same = plane
        ? (Array.isArray(mat.clippingPlanes) && mat.clippingPlanes.length === 1 && mat.clippingPlanes[0] === plane)
        : (!mat.clippingPlanes || mat.clippingPlanes.length === 0);
      if (!same) {
        mat.clippingPlanes = target;
        mat.needsUpdate = true;
      }
    });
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

function clearSurgicalClipPlanes() {
  if (!surgicalClippedMaterials || typeof surgicalClippedMaterials.forEach !== 'function') return;
  surgicalClippedMaterials.forEach((origMat, mesh) => {
    const curMat = mesh.material;
    mesh.material = origMat;
    if (Array.isArray(curMat)) {
      curMat.forEach((m) => { if (m && (!Array.isArray(origMat) || !origMat.includes(m))) m?.dispose?.(); });
    } else if (curMat && curMat !== origMat) {
      curMat.dispose?.();
    }
  });
  surgicalClippedMaterials.clear();
}

function applySurgicalClipPlanes() {
  if (!surgicalClippedMaterials) return;
  if (typeof tempCourseOverlayGroup !== 'undefined' && tempCourseOverlayGroup) return;
  if (typeof activeCourseTraceKey !== 'undefined' && activeCourseTraceKey && activeCourseTraceKeys && activeCourseTraceKeys.size > 0) return;
  if (typeof abdomenGridActive === 'boolean' && abdomenGridActive) return;
  if (!activeSurgicalRegionId || surgicalClipPlanes.length !== 6) return;
  if (surgicalViewMode !== 'isolate' && surgicalViewMode !== 'fade') return;
  if (!surgicalIsolateNerves && !surgicalIsolateVessels) return;

  const applyClipToMesh = (mesh) => {
    if (!mesh || !mesh.isMesh || !mesh.material) return;
    if (!surgicalClippedMaterials.has(mesh)) {
      surgicalClippedMaterials.set(mesh, mesh.material);
    }
    const orig = surgicalClippedMaterials.get(mesh);
    const cloneWithPlanes = (mat) => {
      if (!mat || typeof mat.clone !== 'function') return mat;
      const cloned = mat.clone();
      cloned.clippingPlanes = surgicalClipPlanes;
      cloned.clipIntersection = false;
      cloned.needsUpdate = true;
      return cloned;
    };
    mesh.material = Array.isArray(orig) ? orig.map(cloneWithPlanes) : cloneWithPlanes(orig);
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
    const isPrimary = regionObj.primary
      ? (regionObj.primary.test(key) || regionObj.primary.test(en0))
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

const CRANIAL_NERVE_MAP = [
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
const CRANIAL_NERVE_FAMILIES = CRANIAL_NERVE_MAP;

// Recursive arterial & venous parent hierarchy (upstream to aorta / SVC / IVC; downstream to distal ends)
const VESSEL_PARENT_MAP = [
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
  { id: 'a_maxillary', kind: 'artery', rx: /\b(maxillary|posterior deep temporal|anterior deep temporal|deep temporal|middle meningeal|accessory meningeal|sphenopalatine|descending palatine|greater palatine|lesser palatine|infraorbital|buccal|masseteric|pterygoid|posterior superior alveolar|anterior superior alveolar|deep auricular|anterior tympanic) artery\b|\bartery of pterygoid canal\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_inf_alveolar', kind: 'artery', rx: /\binferior alveolar artery\b/i, parents: ['a_maxillary'] },
  { id: 'a_sup_temporal', kind: 'artery', rx: /\b(superficial temporal|transverse facial) artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_lingual', kind: 'artery', rx: /\b(lingual|sublingual) artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_occipital', kind: 'artery', rx: /\boccipital artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_asc_pharyng', kind: 'artery', rx: /\bascending pharyngeal artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_sup_thyroid', kind: 'artery', rx: /\bsuperior thyroid artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_post_auric', kind: 'artery', rx: /\bposterior auricular artery\b/i, parents: ['a_ext_carotid'] },
  { id: 'a_ophthalmic', kind: 'artery', rx: /\b(ophthalmic|supraorbital|supratrochlear|lacrimal|central retinal|ciliary|posterior ciliary|anterior ciliary|ethmoidal|anterior ethmoidal|posterior ethmoidal|dorsal nasal) artery\b/i, parents: ['a_int_carotid'] },
  { id: 'a_ant_cerebral', kind: 'artery', rx: /\b(anterior cerebral|anterior communicating|callosomarginal|pericallosal) artery\b/i, parents: ['a_int_carotid'] },
  { id: 'a_mid_cerebral', kind: 'artery', rx: /\b(middle cerebral|posterior parietal|lateral frontobasal|prefrontal) artery\b|\bartery of (precentral|central) sulcus\b/i, parents: ['a_int_carotid'] },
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
  { id: 'a_suprascapular', kind: 'artery', rx: /\b(suprascapular|transverse cervical|thyrocervical|inferior thyroid) arter/i, parents: ['a_subclavian'] },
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
  { id: 'v_facial', kind: 'vein', rx: /\b(facial|superior labial|inferior labial|submental) vein|\bfacialis\b/i, parents: ['v_common_facial', 'v_int_jugular'] },
  { id: 'v_angular', kind: 'vein', rx: /\b(angular vein|angularis|supraorbital vein|supraorbitalis|supratrochlear vein|supratrochlearis)\b/i, parents: ['v_facial'] },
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

const VESSEL_NODE_BY_ID = new Map(VESSEL_PARENT_MAP.map((n) => [n.id, n]));
const VESSEL_CHILDREN_BY_ID = new Map();
VESSEL_PARENT_MAP.forEach((n) => {
  const plist = typeof n.parents === 'function'
    ? Array.from(new Set([...n.parents('left'), ...n.parents('right')]))
    : (n.parents || []);
  plist.forEach((pid) => {
    if (!VESSEL_CHILDREN_BY_ID.has(pid)) VESSEL_CHILDREN_BY_ID.set(pid, []);
    VESSEL_CHILDREN_BY_ID.get(pid).push(n.id);
  });
});

// Unified recursive cranial nerve hierarchy (CN I–XII: upstream to root/nucleus, downstream to all named branches)
const NERVE_PARENT_MAP = [
  // CN I — Olfactory
  { id: 'n_cn1_tract', cn: 'cn1', midline: false, rx: /\bolfactory\s+(bulb|tract|trigone|stria|striae)/i, parents: [] },
  { id: 'n_cn1_nerve', cn: 'cn1', rx: /\bolfactory\s+nerves?|nerv(us|i)\s+olfactori/i, parents: ['n_cn1_tract'] },

  // CN II — Optic
  { id: 'n_cn2_chiasm', cn: 'cn2', midline: true, rx: /\boptic\s+chiasm|chiasma\s+opticum/i, parents: [] },
  { id: 'n_cn2_tract', cn: 'cn2', rx: /\boptic\s+tract|tractus\s+opticus/i, parents: ['n_cn2_chiasm'] },
  { id: 'n_cn2_nerve', cn: 'cn2', rx: /\boptic\s+nerve|nervus\s+opticus/i, parents: ['n_cn2_chiasm'] },

  // CN III — Oculomotor
  { id: 'n_cn3_nuc', cn: 'cn3', rx: /\b(oculomotor\s+nucleus|accessory\s+nucleus\s+of\s+oculomotor)/i, parents: [] },
  { id: 'n_cn3_trunk', cn: 'cn3', rx: /\b(oculomotor\s+nerve|nervus\s+oculomotorius)/i, parents: ['n_cn3_nuc'] },
  { id: 'n_cn3_sup', cn: 'cn3', rx: /\bsuperior\s+(branch|division|ramus).*oculomotor/i, parents: ['n_cn3_trunk'] },
  { id: 'n_cn3_inf', cn: 'cn3', rx: /\binferior\s+(branch|division|ramus).*oculomotor/i, parents: ['n_cn3_trunk'] },
  { id: 'n_cn3_cil', cn: 'cn3', rx: /\b(ciliary\s+ganglion|ganglion\s+ciliare|short\s+ciliary\s+nerves?)/i, parents: ['n_cn3_inf', 'n_cn3_trunk'] },

  // CN IV — Trochlear
  { id: 'n_cn4_nuc', cn: 'cn4', rx: /\btrochlear\s+nucleus/i, parents: [] },
  { id: 'n_cn4_trunk', cn: 'cn4', rx: /\b(trochlear\s+nerve|nervus\s+trochlearis)/i, parents: ['n_cn4_nuc'] },

  // CN V — Trigeminal (V1 / V2 / V3)
  { id: 'n_cn5_root', cn: 'cn5', rx: /\b(sensory|motor)\s+root\s+of\s+trigeminal|trigeminal\s+(ganglion|nucleus)|gasserian/i, parents: [] },
  { id: 'n_cn5_trunk', cn: 'cn5', rx: /\b(trigeminal\s+nerve|nervus\s+trigeminus)/i, parents: ['n_cn5_root'] },
  // V1 Ophthalmic
  { id: 'n_cn5_v1', cn: 'cn5', rx: /\b(ophthalmic\s+nerve|nervus\s+ophthalmicus)/i, parents: ['n_cn5_trunk'] },
  { id: 'n_cn5_v1_br', cn: 'cn5', rx: /\b(frontal|supraorbital|supratrochlear|lacrimal|nasociliary|infratrochlear|ethmoidal|long\s+ciliary)\s+nerves?/i, parents: ['n_cn5_v1'] },
  // V2 Maxillary
  { id: 'n_cn5_v2', cn: 'cn5', rx: /\b(maxillary\s+nerve|nervus\s+maxillaris)/i, parents: ['n_cn5_trunk'] },
  { id: 'n_cn5_v2_br', cn: 'cn5', rx: /\b(infraorbital|zygomatic|superior\s+alveolar|alveolar|palatine|pterygopalatine)\s+(nerves?|ganglion)|meningeal\s+branch\s+of\s+maxillary/i, parents: ['n_cn5_v2'] },
  // V3 Mandibular
  { id: 'n_cn5_v3', cn: 'cn5', rx: /\b(mandibular\s+nerve|nervus\s+mandibularis|(anterior|posterior)\s+division\s+of\s+mandibular)/i, parents: ['n_cn5_trunk'] },
  { id: 'n_cn5_v3_br', cn: 'cn5', rx: /\b(inferior\s+alveolar|lingual\s+nerve|buccal\s+nerve|auriculotemporal|mental\s+nerve|mylohyoid|masseteric|deep\s+temporal|masticatory)\b/i, parents: ['n_cn5_v3'] },

  // CN VI — Abducens
  { id: 'n_cn6_nuc', cn: 'cn6', rx: /\babducens\s+nucleus/i, parents: [] },
  { id: 'n_cn6_trunk', cn: 'cn6', rx: /\b(abducens\s+nerve|abducent\s+nerve|nervus\s+abducens)/i, parents: ['n_cn6_nuc'] },

  // CN VII — Facial
  { id: 'n_cn7_nuc', cn: 'cn7', rx: /\b(facial\s+nucleus|geniculate\s+ganglion|ganglion\s+geniculi)/i, parents: [] },
  { id: 'n_cn7_trunk', cn: 'cn7', rx: /\b(facial\s+nerve|nervus\s+facialis)/i, parents: ['n_cn7_nuc'] },
  { id: 'n_cn7_br', cn: 'cn7', rx: /\b(chorda\s+tympani|greater\s+petrosal|petrosus\s+major|stapedius\s+nerve|nerve\s+to\s+stapedius|posterior\s+auricular\s+nerve|parotid\s+plexus|(temporal|zygomatic|buccal|marginal\s+mandibular|cervical)\s+(branch|branches|ramus|rami).*facial|ramus.*facialis)/i, parents: ['n_cn7_trunk'] },

  // CN VIII — Vestibulocochlear
  { id: 'n_cn8_trunk', cn: 'cn8', rx: /\b(vestibulocochlear\s+nerve|nervus\s+vestibulocochlearis|acoustic\s+nerve)/i, parents: [] },
  { id: 'n_cn8_vest', cn: 'cn8', rx: /\bvestibular\s+(nerve|nucleus|ganglion|division)/i, parents: ['n_cn8_trunk'] },
  { id: 'n_cn8_coch', cn: 'cn8', rx: /\bcochlear\s+(nerve|nucleus|ganglion)/i, parents: ['n_cn8_trunk'] },

  // CN IX — Glossopharyngeal
  { id: 'n_cn9_trunk', cn: 'cn9', rx: /\b(glossopharyngeal\s+nerve|nervus\s+glossopharyngeus)/i, parents: [] },
  { id: 'n_cn9_br', cn: 'cn9', rx: /\b(tympanic\s+nerve|lesser\s+petrosal|petrosus\s+minor|carotid\s+sinus\s+nerve|(pharyngeal|lingual|tonsillar|carotid\s+sinus)\s+(branch|branches|ramus|rami).*glossopharyn|ramus.*glossopharyn)/i, parents: ['n_cn9_trunk'] },

  // CN X — Vagus
  { id: 'n_cn10_nuc', cn: 'cn10', rx: /\b(vagal\s+nucleus|nucleus\s+of\s+vagus|posterior\s+nucleus\s+of\s+vagus|dorsal\s+nucleus\s+of\s+vagus)/i, parents: [] },
  { id: 'n_cn10_trunk', cn: 'cn10', rx: /\b(vagus\s+nerve|nervus\s+vagus|(anterior|posterior)\s+vagal\s+trunk)/i, parents: ['n_cn10_nuc'] },
  { id: 'n_cn10_br', cn: 'cn10', rx: /\b(recurrent\s+laryngeal|laryngeus\s+recurrens|superior\s+laryngeal|internal\s+laryngeal|external\s+laryngeal|(pharyngeal|auricular|cardiac|esophageal|oesophageal|gastric|hepatic|celiac|renal|pulmonary)\s+(branch|branches|plexus|ramus|rami).*vagus|ramus.*vagi)/i, parents: ['n_cn10_trunk'] },

  // CN XI — Accessory (strictly excludes oculomotor, artery, vein, parotid, pancreatic, ligament, visual)
  { id: 'n_cn11_nuc', cn: 'cn11', rx: /\bnucleus\s+of\s+accessory\s+nerve/i, parents: [] },
  { id: 'n_cn11_trunk', cn: 'cn11', rx: /^(?!.*oculomotor).*\b(accessory\s+nerve|nervus\s+accessorius|spinal\s+accessory)\b/i, parents: ['n_cn11_nuc'] },
  { id: 'n_cn11_br', cn: 'cn11', rx: /^(?!.*oculomotor).*\b((spinal|cranial)\s+root.*accessor|radix\s+(spinalis|cranialis).*accessor|((internal|external)\s+branch|ramus\s+(internus|externus)|rami).*accessor|(trapezial|sternocleidomastoid).*accessor)/i, parents: ['n_cn11_trunk'] },

  // CN XII — Hypoglossal
  { id: 'n_cn12_nuc', cn: 'cn12', rx: /\bhypoglossal\s+nucleus/i, parents: [] },
  { id: 'n_cn12_trunk', cn: 'cn12', rx: /\b(hypoglossal\s+nerve|nervus\s+hypoglossus)/i, parents: ['n_cn12_nuc'] },
  { id: 'n_cn12_br', cn: 'cn12', rx: /\b(ansa\s+cervicalis|(descending|superior)\s+root\s+of\s+ansa|(lingual|muscular)\s+(branch|branches|ramus|rami).*hypogloss|ramus.*hypogloss)/i, parents: ['n_cn12_trunk'] },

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
  { id: 'n_ul_bp_roots', family: 'upper_limb', rootLevel: 'C5–T1', rx: /\b(dorsal\s+scapular|long\s+thoracic|subclavian|suprascapular|lateral\s+pectoral|medial\s+pectoral|superior\s+subscapular|inferior\s+subscapular|thoracodorsal|medial\s+brachial\s+cutaneous|medial\s+antebrachial\s+cutaneous)\b/i, parents: ['n_ul_brachial_plexus'] },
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
  { id: 'n_tr_spinal_root', family: 'trunk', rx: /\b((anterior|posterior)\s+root\s+of\s+spinal\s+nerv\w*|spinal\s+ganglion|intercostal\s+nerves?)\b/i, parents: ['n_tr_spinal_cord'] },
  { id: 'n_tr_sympathetic', family: 'trunk', rx: /\b(sympathetic\s+(trunk|nerves?|ganglia)|ganglia\s+of\s+sympathetic\s+trunk)\b/i, parents: ['n_tr_spinal_cord'] }
];

const NERVE_NODE_BY_ID = new Map(NERVE_PARENT_MAP.map((n) => [n.id, n]));
const NERVE_CHILDREN_BY_ID = new Map();
NERVE_PARENT_MAP.forEach((n) => {
  (n.parents || []).forEach((pid) => {
    if (!NERVE_CHILDREN_BY_ID.has(pid)) NERVE_CHILDREN_BY_ID.set(pid, []);
    NERVE_CHILDREN_BY_ID.get(pid).push(n.id);
  });
});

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
  if (/\b(artery|arteries|arteria|aorta|aortic|truncus)\b/.test(l)) return 'artery';
  if (/\b(vein|veins|vena|venae|vena cava|venous sinus|dural sinus|sinus)\b/.test(l)) return 'vein';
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
let _courseOverlayEl = null;
let _courseOverlaySvgEl = null;
let _courseOverlayItems = []; // { key, label, sub, color, worldPos: THREE.Vector3, isVirtual, isOrigin }
let _courseOverlayDomPool = []; // { line, dot, chip }
const _courseTmpBox = new THREE.Box3();
const _courseTmpVec = new THREE.Vector3();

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
    let label = COURSE_NODE_DISPLAY_LABELS[nextId]
      || (loadedKey ? formatCapitalized(getDisplayName(loadedKey) || partsData[loadedKey]?.answers?.en?.[0] || loadedKey) : humanizeCourseNodeId(nextId));
    if (loadedKey && !COURSE_NODE_DISPLAY_LABELS[nextId]) {
      label = formatCapitalized(getDisplayName(loadedKey) || partsData[loadedKey]?.answers?.en?.[0] || label);
    }
    if (steps[steps.length - 1].label.toLowerCase() !== label.toLowerCase()) {
      steps.push({ label, key: loadedKey, isSelected: false, isOrigin: false, color });
    }
    cur = nextNode;
  }

  // Append clean origin / root / skull base foramen endpoint
  if (cnFam && cnFam.foramen?.en) {
    const fLabel = cnFam.foramen.en;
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

function ensureCourseOverlayEl() {
  if (_courseOverlayEl) return _courseOverlayEl;
  const host = (typeof viewport !== 'undefined' && viewport) ? viewport : document.body;
  const el = document.createElement('div');
  el.id = 'course-trace-overlay';
  el.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:14;overflow:hidden;display:none;';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;';
  el.appendChild(svg);
  host.appendChild(el);
  _courseOverlayEl = el;
  _courseOverlaySvgEl = svg;
  return el;
}

function hideCourseTraceOverlay() {
  _courseOverlayItems = [];
  if (_courseOverlayEl) _courseOverlayEl.style.display = 'none';
}

function getClosestWorldVertexToPoint(mesh, targetPt) {
  const geom = mesh?.geometry;
  const pos = geom?.attributes?.position;
  if (!pos || pos.count === 0 || !targetPt) return null;
  mesh.updateMatrixWorld?.(true);
  const v = new THREE.Vector3();
  const best = new THREE.Vector3();
  let bestDistSq = Infinity;
  const step = pos.count > 2500 ? Math.ceil(pos.count / 2500) : 1;
  for (let i = 0; i < pos.count; i += step) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    const dSq = v.distanceToSquared(targetPt);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best.copy(v);
    }
  }
  return bestDistSq === Infinity ? null : best;
}

function getHighestWorldVertex(mesh) {
  const geom = mesh?.geometry;
  const pos = geom?.attributes?.position;
  if (!pos || pos.count === 0) return null;
  mesh.updateMatrixWorld?.(true);
  const v = new THREE.Vector3();
  const best = new THREE.Vector3();
  let bestY = -Infinity;
  const step = pos.count > 2000 ? Math.ceil(pos.count / 2000) : 1;
  for (let i = 0; i < pos.count; i += step) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (v.y > bestY) {
      bestY = v.y;
      best.copy(v);
    }
  }
  return bestY === -Infinity ? null : best;
}

function buildCourseTraceOverlayItems(selectedKey, matchedMeshes, isNerveTrace, vesselKind) {
  const items = [];
  if (!matchedMeshes || !matchedMeshes.length) return items;
  const color = isNerveTrace ? '#facc15' : (vesselKind === 'vein' ? '#3b82f6' : '#ef4444');
  const selectedSide = (typeof getCourseKeySide === 'function') ? getCourseKeySide(selectedKey) : 'both';
  const seenKeys = new Set();
  const seenBaseSide = new Set();

  let highestPt = null;
  let hasPlexusMesh = false;
  let hasForamenMesh = false;
  const cnFam = (typeof getCourseCranialNerveFamily === 'function') ? getCourseCranialNerveFamily(selectedKey) : null;
  const rootMeta = (!cnFam && isNerveTrace) ? getPeripheralRootOriginMeta(selectedKey) : null;

  const formatNodeLabel = (k) => {
    const entry = partsData[k];
    if (entry?.answers?.en?.[0]) return formatCapitalized(entry.answers.en[0]);
    if (typeof parseRawGlbSideAndName === 'function') {
      return formatCapitalized(parseRawGlbSideAndName(k).stripped || k);
    }
    return formatCapitalized(String(k || '').replace(/[_]+/g, ' ').replace(/\.(l|r)$/i, ''));
  };

  for (let i = 0; i < matchedMeshes.length; i++) {
    const m = matchedMeshes[i];
    if (!m || !m.name) continue;
    const mk = m.name;
    // Strictly exclude contralateral meshes from furcation callouts
    const candSide = (typeof getCourseKeySide === 'function') ? getCourseKeySide(mk) : 'both';
    if (selectedSide !== 'both' && candSide !== 'both' && candSide !== selectedSide) continue;
    if (seenKeys.has(mk)) continue;
    const baseSideSig = `${candSide}|${normalizeAnatomyName(mk)}`;
    if (mk !== selectedKey && seenBaseSide.has(baseSideSig)) continue;
    seenKeys.add(mk);
    seenBaseSide.add(baseSideSig);

    _courseTmpBox.setFromObject(m);
    if (_courseTmpBox.isEmpty()) continue;
    _courseTmpBox.getCenter(_courseTmpVec);

    // Derive proximal endpoint directly from the traced same-side mesh's highest-Y vertex
    // so the virtual plexus/origin dot always sits on the correct side (never mirrored).
    const proxPt = getHighestWorldVertex(m) || new THREE.Vector3(_courseTmpVec.x, _courseTmpBox.max.y, _courseTmpVec.z);
    if (!highestPt || proxPt.y > highestPt.y) {
      highestPt = proxPt.clone();
    }
    if (rootMeta && rootMeta.rx.test(normalizeAnatomyName(mk))) hasPlexusMesh = true;
    if (cnFam && cnFam.foramenMeshRx && cnFam.foramenMeshRx.test(formatNodeLabel(mk))) hasForamenMesh = true;

    // Snap callout anchor directly onto the actual mesh geometry (never floating in empty space off the curve)
    const snappedPt = getClosestWorldVertexToPoint(m, _courseTmpVec) || _courseTmpVec.clone();

    items.push({
      key: mk,
      label: formatNodeLabel(mk),
      sub: mk === selectedKey ? 'Selected' : '',
      color,
      worldPos: snappedPt,
      isVirtual: false,
      isOrigin: false,
      isSelected: mk === selectedKey
    });
  }

  // Cap real segment labels cleanly so dense vascular trees stay readable (always keep selected)
  const MAX_REAL_LABELS = 14;
  if (items.length > MAX_REAL_LABELS) {
    items.sort((a, b) => (b.isSelected ? 1 : 0) - (a.isSelected ? 1 : 0) || (b.worldPos.y - a.worldPos.y) || a.label.localeCompare(b.label));
    items.length = MAX_REAL_LABELS;
  }

  // Add virtual anchor node at proximal endpoint if plexus / foramen mesh isn't in the GLB
  if (highestPt && rootMeta && !hasPlexusMesh) {
    items.push({
      key: '',
      label: `${rootMeta.name} (${rootMeta.roots})`,
      sub: 'Origin',
      color,
      worldPos: highestPt.clone(),
      isVirtual: true,
      isOrigin: true,
      isSelected: false
    });
  } else if (highestPt && cnFam && !hasForamenMesh && cnFam.foramen?.en) {
    items.push({
      key: '',
      label: cnFam.foramen.en,
      sub: `${cnFam.roman} foramen`,
      color,
      worldPos: highestPt.clone(),
      isVirtual: true,
      isOrigin: true,
      isSelected: false
    });
  }

  _courseOverlayItems = items;
  return items;
}

function wrapCourseLabelTwoLines(text, maxChars = 30) {
  const s = String(text || '').trim();
  if (!s || s.length <= maxChars) return [s];
  const words = s.split(/\s+/);
  if (words.length < 2) return [s];
  // Split cleanly at the word boundary closest to midpoint so both lines stay balanced
  const mid = s.length * 0.5;
  let bestIdx = 1;
  let bestDiff = Infinity;
  let acc = 0;
  for (let i = 0; i < words.length - 1; i++) {
    acc += (i > 0 ? 1 : 0) + words[i].length;
    const diff = Math.abs(acc - mid);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i + 1;
    }
  }
  const line1 = words.slice(0, bestIdx).join(' ');
  const line2 = words.slice(bestIdx).join(' ');
  return [line1, line2];
}

function getInfoCardExclusionRect(overlayRect) {
  const candidates = [];
  if (typeof floatingInfoSheet !== 'undefined' && floatingInfoSheet && !floatingInfoSheet.classList.contains('hidden')) {
    candidates.push(floatingInfoSheet);
  }
  if (typeof exploreCard !== 'undefined' && exploreCard && !exploreCard.classList.contains('hidden')) {
    candidates.push(exploreCard);
  }
  for (let i = 0; i < candidates.length; i++) {
    const r = candidates[i].getBoundingClientRect();
    if (r.width > 20 && r.height > 20) {
      return {
        left: r.left - overlayRect.left,
        right: r.right - overlayRect.left,
        top: r.top - overlayRect.top,
        bottom: r.bottom - overlayRect.top
      };
    }
  }
  return null;
}

function syncCourseTraceOverlay() {
  if (!activeCourseTraceKey || !_courseOverlayItems.length || typeof camera === 'undefined' || !camera) {
    hideCourseTraceOverlay();
    return;
  }
  const el = ensureCourseOverlayEl();
  el.style.display = 'block';
  const rect = el.getBoundingClientRect();
  const vpW = rect.width || viewport.clientWidth || window.innerWidth;
  const vpH = rect.height || viewport.clientHeight || window.innerHeight;
  const padTop = 58;
  const padBot = 54;
  const leftMarginX = 14;
  const rightMarginX = vpW - 14;
  const boxMaxW = 232;
  const boxGap = 8;
  const infoRect = getInfoCardExclusionRect(rect);

  // Ensure DOM pool matches item count
  while (_courseOverlayDomPool.length < _courseOverlayItems.length) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-width', '1.35');
    line.setAttribute('stroke-opacity', '0.85');
    _courseOverlaySvgEl.appendChild(line);

    const dot = document.createElement('span');
    dot.style.cssText = 'position:absolute;width:8px;height:8px;border-radius:999px;border:1.5px solid #0f172a;transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 0 8px rgba(0,0,0,0.65);';
    el.appendChild(dot);

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.style.cssText = `position:absolute;max-width:${boxMaxW}px;padding:4px 8px;border-radius:6px;background:rgba(15,23,42,0.9);border:1px solid rgba(148,163,184,0.35);color:#f8fafc;font-size:11px;line-height:1.25;font-weight:600;white-space:pre-line;word-break:break-word;pointer-events:auto;cursor:pointer;backdrop-filter:blur(4px);transform:translateY(-50%);text-align:left;`;
    chip.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const targetKey = chip.dataset.key;
      if (!targetKey || !meshMap.has(targetKey)) return;
      selectedExploreKey = targetKey;
      if (typeof renderExploreCard === 'function') renderExploreCard(targetKey);
      if (typeof focusCameraOnBone === 'function') focusCameraOnBone(targetKey);
      if (typeof refreshExploreHighlights === 'function') refreshExploreHighlights();
    });
    el.appendChild(chip);

    _courseOverlayDomPool.push({ line, dot, chip });
  }

  const overlapsRect = (xLeft, xRight, yCenter, boxH, ex) => {
    if (!ex) return false;
    const yTop = yCenter - boxH * 0.5;
    const yBot = yCenter + boxH * 0.5;
    return (
      xLeft < ex.right + 12 &&
      xRight > ex.left - 12 &&
      yTop < ex.bottom + 8 &&
      yBot > ex.top - 8
    );
  };

  // Project every point, wrap to up to 2 lines, compute exact height, and route around the info card
  const leftArr = [];
  const rightArr = [];
  const visibleIdx = new Set();

  for (let i = 0; i < _courseOverlayItems.length; i++) {
    const it = _courseOverlayItems[i];
    _courseTmpVec.copy(it.worldPos).project(camera);
    if (_courseTmpVec.z < -1 || _courseTmpVec.z > 1) continue;
    const sx = (_courseTmpVec.x * 0.5 + 0.5) * vpW;
    const sy = (-_courseTmpVec.y * 0.5 + 0.5) * vpH;
    const lines = wrapCourseLabelTwoLines(it.label, 30);
    const boxH = lines.length > 1 ? 40 : 24;
    const baseY = Math.max(padTop + boxH * 0.5, Math.min(vpH - padBot - boxH * 0.5, sy));
    const rec = { idx: i, it, sx, sy, lines, boxH, labelY: baseY };

    const preferLeft = sx < vpW * 0.5;
    const leftBlocked = overlapsRect(leftMarginX, leftMarginX + boxMaxW, baseY, boxH, infoRect);
    const rightBlocked = overlapsRect(rightMarginX - boxMaxW, rightMarginX, baseY, boxH, infoRect);

    if (preferLeft) {
      if (leftBlocked && !rightBlocked) rightArr.push(rec);
      else leftArr.push(rec);
    } else {
      if (rightBlocked && !leftBlocked) leftArr.push(rec);
      else rightArr.push(rec);
    }
    visibleIdx.add(i);
  }

  const deOverlap = (arr) => {
    arr.sort((a, b) => (a.labelY - b.labelY) || (a.it.key || '').localeCompare(b.it.key || '') || a.it.label.localeCompare(b.it.label));
    for (let i = 1; i < arr.length; i++) {
      const reqDist = (arr[i - 1].boxH + arr[i].boxH) * 0.5 + boxGap;
      if (arr[i].labelY - arr[i - 1].labelY < reqDist) {
        arr[i].labelY = arr[i - 1].labelY + reqDist;
      }
    }
    const maxAllowed = vpH - padBot;
    for (let i = arr.length - 1; i >= 0; i--) {
      if (arr[i].labelY + arr[i].boxH * 0.5 > maxAllowed) {
        arr[i].labelY = maxAllowed - arr[i].boxH * 0.5;
      }
      if (i > 0) {
        const reqDist = (arr[i - 1].boxH + arr[i].boxH) * 0.5 + boxGap;
        if (arr[i].labelY - arr[i - 1].labelY < reqDist) {
          arr[i - 1].labelY = arr[i].labelY - reqDist;
        }
      }
    }
    for (let i = 0; i < arr.length; i++) {
      const minY = padTop + arr[i].boxH * 0.5;
      if (arr[i].labelY < minY) arr[i].labelY = minY;
    }
  };
  deOverlap(leftArr);
  deOverlap(rightArr);

  const renderSide = (arr, isLeft) => {
    for (let j = 0; j < arr.length; j++) {
      const { idx, it, sx, sy, lines, labelY } = arr[j];
      const dom = _courseOverlayDomPool[idx];
      dom.dot.style.display = 'block';
      dom.dot.style.left = `${sx}px`;
      dom.dot.style.top = `${sy}px`;
      dom.dot.style.background = it.color;

      dom.chip.style.display = 'block';
      dom.chip.dataset.key = it.key || '';
      dom.chip.disabled = Boolean(it.isVirtual || !it.key || !meshMap.has(it.key));
      dom.chip.style.cursor = dom.chip.disabled ? 'default' : 'pointer';
      dom.chip.style.borderStyle = it.isVirtual ? 'dashed' : 'solid';
      dom.chip.style.borderColor = it.isSelected ? it.color : `${it.color}88`;
      dom.chip.style.color = it.isSelected ? it.color : '#f8fafc';
      dom.chip.textContent = lines.join('\n');
      dom.chip.title = it.label;

      let anchorX = isLeft ? leftMarginX : rightMarginX;
      if (isLeft && infoRect && overlapsRect(leftMarginX, leftMarginX + boxMaxW, labelY, arr[j].boxH, infoRect)) {
        anchorX = Math.min(vpW - boxMaxW - 14, infoRect.right + 12);
      }
      if (isLeft) {
        dom.chip.style.left = `${anchorX}px`;
        dom.chip.style.right = 'auto';
      } else {
        dom.chip.style.left = 'auto';
        dom.chip.style.right = `${vpW - anchorX}px`;
      }
      dom.chip.style.top = `${labelY}px`;

      const chipW = Math.min(boxMaxW, dom.chip.offsetWidth || 130);
      const lineX2 = isLeft ? (anchorX + chipW) : (anchorX - chipW);
      dom.line.style.display = 'block';
      dom.line.setAttribute('stroke', it.color);
      dom.line.setAttribute('x1', sx.toFixed(1));
      dom.line.setAttribute('y1', sy.toFixed(1));
      dom.line.setAttribute('x2', lineX2.toFixed(1));
      dom.line.setAttribute('y2', labelY.toFixed(1));
    }
  };
  renderSide(leftArr, true);
  renderSide(rightArr, false);

  for (let i = 0; i < _courseOverlayDomPool.length; i++) {
    if (!visibleIdx.has(i)) {
      _courseOverlayDomPool[i].line.style.display = 'none';
      _courseOverlayDomPool[i].dot.style.display = 'none';
      _courseOverlayDomPool[i].chip.style.display = 'none';
    }
  }
}

function clearCourseTrace({ skipRefresh = false } = {}) {
  hideCourseTraceOverlay();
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
  if (typeof ensureTempGhostBody === 'function') {
    ensureTempGhostBody().then((gg) => {
      if (gg && activeSurgicalRegionId === regionObj.id) {
        refreshExploreHighlights();
      }
    }).catch(() => {});
  }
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

  // Ensure the full-body ghost shell is loaded & mounted FIRST (without switching the active UI region pill)
  // so torso trunks (brachiocephalic vein, SVC, IVC, aorta) are available to getCourseTraceKeys()
  const ghostGroup = await ensureTempGhostBody();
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
    ghostGroup.visible &&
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

  refreshExploreHighlights();
  // Explicitly lock ALL matched course meshes to vibrant opaque / depthWrite: true / DoubleSide / unclipped
  matchedMeshes.forEach((m) => {
    if (!m?.material) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((mat) => {
      if (!mat) return;
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.depthWrite = true;
      mat.side = THREE.DoubleSide;
      if (Array.isArray(mat.clippingPlanes) && mat.clippingPlanes.length > 0) mat.clippingPlanes = [];
      mat.needsUpdate = true;
    });
  });

  const activeLayer = (typeof INDIVIDUAL_REGIONS !== 'undefined' && INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r)))
    ? 'full_body'
    : Array.from(activeRegions).join(',');
  let ghostMeshCount = 0;
  if (ghostGroup) {
    ghostGroup.traverse((c) => { if (c.isMesh && c.visible) ghostMeshCount++; });
  }
  console.log('[TraceCourse]', { selected: key, chainKeys, matchedMeshes: matchedMeshes.map((m) => m.name || '') });
  console.log('[GhostShell]', {
    ghostedCount,
    ghostMeshCount,
    courseCount: matchedMeshes.length,
    activeLayer,
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries
  });

  buildCourseTraceOverlayItems(key, matchedMeshes, isNerveTrace, vesselKind);
  syncCourseTraceOverlay();
  if (typeof rebuildPinsForSelectedBone === 'function') rebuildPinsForSelectedBone();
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
      } catch (err) { console.warn('Isolate region toggle failed:', err); }
    });

    fadeBtn.addEventListener('click', () => {
      try {
        surgicalViewMode = surgicalViewMode === 'fade' ? 'normal' : 'fade';
        syncCtrlState();
        refreshExploreHighlights();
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
    const p = document.createElement('p');
    p.style.margin = '0';
    p.textContent = text;
    sec.appendChild(lbl);
    sec.appendChild(p);
    exploreCard.appendChild(sec);
  });
  if (typeof showFloatingInfoSheet === 'function') {
    showFloatingInfoSheet({ resetExpanded: true });
  }
}

function clearActiveSurgicalRegion({ skipRefresh = false } = {}) {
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
  rebuildActiveSurgicalRegionSets(regionObj);
  buildSurgicalRegionOutline(regionObj, surgicalRegionSide);
  refreshExploreHighlights();
  if (activeSurgicalRegionKeys.size > 0) focusCameraOnKeys(activeSurgicalRegionKeys);
  showRegionInfoInSheet(regionObj.name[uiLang] || regionObj.name.en, [
    { label: tUI('boundariesLabel'), text: regionObj.boundaries[uiLang] || regionObj.boundaries.en },
    { label: tUI('contentsLabel'), text: regionObj.contents[uiLang] || regionObj.contents.en },
    { label: tUI('spreadLabel'), text: regionObj.spread[uiLang] || regionObj.spread.en }
  ]);
  syncSurgicalRegionsBar();
  updateFloatingShowAllPill();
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
  // Bypass __ghost_shell_merged__ so the anterior abdominal visceral window stays crisp on desktop & touch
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
