import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

// 1. Scene, Camera, WebGLRenderer & CSS2DRenderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(THEME_PRESETS['dark-blue'].bgCanvas);

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 0.25, 5.2);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

const camera = new THREE.PerspectiveCamera(45, viewport.clientWidth / viewport.clientHeight, 0.02, 100);
camera.position.copy(DEFAULT_CAMERA_POS);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
viewport.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(viewport.clientWidth, viewport.clientHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0';
labelRenderer.domElement.style.left = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
viewport.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 0.45;
controls.maxDistance = 60;

// Smooth camera transition targets (cancelled automatically if user drags/zooms)
let targetLerpGoal = null;
let cameraLerpGoal = null;
controls.addEventListener('start', () => {
  cameraLerpGoal = null;
});

// Studio + Grazing Cranial-Fossa Lighting with Soft Self-Shadows for Sphenoid Foramina & Relief Contrast
const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x060911, 0.46);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
keyLight.position.set(4.5, 5.2, 6.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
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
fossaLight.shadow.mapSize.set(1024, 1024);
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
if (!['en', 'la', 'both'].includes(langMode)) langMode = 'both';
let uiLang = localStorage.getItem(UI_LANG_STORAGE_KEY) || 'en';
if (!['en', 'ru'].includes(uiLang)) uiLang = 'en';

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
    isolatedBtn: 'Isolated ✓',
    showAllBtn: 'Show All',
    editPinsBtn: 'Edit Pins',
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
    sys_cardiovascular: 'Cardiovascular'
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
    isolatedBtn: 'Изолировано ✓',
    showAllBtn: 'Показать все',
    editPinsBtn: 'Метки',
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
    sys_cardiovascular: 'Сердечно-сосудистая'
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

function truncateAtWord(text, maxLen = 64) {
  const clean = String(text || '').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen + 1);
  const lastSpace = cut.lastIndexOf(' ');
  const boundary = lastSpace >= Math.floor(maxLen * 0.45) ? lastSpace : maxLen;
  return `${clean.slice(0, boundary).trimEnd()}…`;
}

function formatPlacedPinName(name, pinRec = null, entry = null) {
  if (uiLang !== 'ru' || !name) return name;
  if (pinRec?.nameRu) return pinRec.nameRu;
  const raw = String(name);
  if (/^Origin\b/i.test(raw) && entry?.muscleInfoRu?.origin?.trim()) {
    return `Начало: ${truncateAtWord(entry.muscleInfoRu.origin.split(';')[0].trim(), 64)}`;
  }
  if (/^Insertion\b/i.test(raw) && entry?.muscleInfoRu?.insertion?.trim()) {
    return `Прикрепление: ${truncateAtWord(entry.muscleInfoRu.insertion.split(';')[0].trim(), 64)}`;
  }
  return raw
    .replace(/^Origin\b/i, 'Начало')
    .replace(/^Insertion\b/i, 'Прикрепление');
}

function getLocalizedField(entry, fieldName) {
  if (!entry) return '';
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
  if (uiLang === 'ru' && entry.muscleInfoRu?.[fieldKey]) {
    return entry.muscleInfoRu[fieldKey];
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
let pinDisplayMode = localStorage.getItem(PIN_MODE_STORAGE_KEY) || 'labels'; // 'hide' | 'dots' | 'labels'
if (!['hide', 'dots', 'labels'].includes(pinDisplayMode)) pinDisplayMode = 'labels';
let editPinsMode = false;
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

function applyTheme(theme, { persist = true } = {}) {
  currentTheme = { ...THEME_PRESETS['dark-blue'], ...theme };

  const rootStyle = document.documentElement.style;
  const isLightSidebar = relativeLuminance(currentTheme.bgSidebar) > 0.45;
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
      updateActivePinVisuals();
    } else if (targetKey && meshMap.has(targetKey) && !isTransitioning) {
      setMeshState(meshMap.get(targetKey), 'highlight');
    }
  }

  if (persist) {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(currentTheme));
  }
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

function getBaseColorForEntry(entry) {
  const sysId = getSystemIdForEntry(entry);
  const cfg = SYSTEM_CONFIG[sysId];
  if (typeof entry?.color === 'string') {
    return new THREE.Color(entry.color).getHex();
  }
  if (sysId === 'vessel' && entry?.subtype === 'vein') {
    return cfg.veinColor;
  }
  if (sysId === 'bone' && entry?.subtype === 'cartilage') {
    return cfg.cartilageColor;
  }
  if (sysId === 'nerve' && entry?.subtype === 'brainstem') {
    return 0xe2c2b3;
  }
  if (sysId === 'sense') {
    if (entry?.subtype === 'eye-sclera') return 0xf8fafc;
    if (entry?.subtype === 'eye-iris') return 0x3b82f6;
    if (entry?.subtype === 'eye-cornea') return 0xbae6fd;
    if (entry?.subtype === 'ear') return 0xdbeafe;
    if (entry?.subtype === 'mucosa') return 0xf472b6;
    return 0xe2c2b3; // brain / brainstem tissue
  }
  return cfg.color;
}

function getVisibleSystemMeshes({ nonBoneOnly = false, boneOnly = false } = {}) {
  const meshes = [];
  ALL_SYSTEM_ORDER.forEach((sysId) => {
    if (nonBoneOnly && sysId === 'bone') return;
    if (boneOnly && sysId !== 'bone') return;
    const group = systemGroups[sysId];
    if (layerVisibility[sysId] && group.visible) {
      group.children.forEach((m) => {
        if (m.visible && !hiddenKeys.has(m.name)) {
          meshes.push(m);
        }
      });
    }
  });
  return meshes;
}

function updateDissectionUI() {
  const count = hiddenKeys.size;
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
}

function toggleHideMode(forceState) {
  hideMode = typeof forceState === 'boolean' ? forceState : !hideMode;
  if (hideMode && multiSelectMode && typeof setMultiSelectMode === 'function') {
    setMultiSelectMode(false);
  }
  if (!hideMode && appMode === 'quiz') {
    hoveredKey = null;
    resetColors();
    if (targetKey && meshMap.has(targetKey)) {
      setMeshState(meshMap.get(targetKey), isTransitioning ? 'correct' : 'highlight');
    }
  }
  renderer.domElement.style.cursor = hideMode ? 'crosshair' : '';
  updateDissectionUI();
}

function hideMeshByKey(key) {
  if (!key || !meshMap.has(key) || hiddenKeys.has(key)) return;
  const mesh = meshMap.get(key);
  hiddenKeys.add(key);
  hiddenMeshStack.push(key);
  mesh.visible = false;

  if (hoveredKey === key) hoveredKey = null;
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
  updateDissectionUI();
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
  if (hiddenKeys.size === 0) return;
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

function renderSystemsPanel() {
  if (!systemsGridEl) return;
  const counts = {};
  ORGAN_SYSTEM_ORDER.forEach((s) => { counts[s] = 0; });
  meshMap.forEach((mesh) => {
    const sysId = mesh.userData.system;
    if (sysId in counts) counts[sysId]++;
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

function setLayerVisibility(sysId, isVisible) {
  if (!systemGroups[sysId]) return;
  layerVisibility[sysId] = isVisible;
  systemGroups[sysId].visible = isVisible;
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

  return [`os ${lower.replace(/\bbones?\b/i, '').trim()}${sideNeut}`.replace(/\s+/g, ' ').trim()];
}

function cleanGroupLabel(ancName) {
  return (ancName || '')
    .replace(/\.(g|l|r)$/i, '')
    .replace(/^\(|\)$/g, '')
    .trim();
}

function applyRussianSidePrefix(ruName, side) {
  if (!ruName || !side) return ruName;
  if (/\b(левый|левая|левое|левой|левого|слева|правый|правая|правое|правой|правого|справа)\b/i.test(ruName)) {
    return ruName;
  }
  const core = ruName.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
  const firstWord = core.split(/\s+/)[0] || '';
  let gender = 'm';
  if (
    /(ая|яя)$/.test(firstWord) ||
    /\b(мышца|кость|артерия|вена|железа|сумка|связка|фасция|мембрана|перепонка|перегородка|головка|часть|пластинка|доля|пазуха|капсула|оболочка|борозда|ямка|вырезка|щель|дуга|ветвь|ость|линия|поверхность|граница|челюсть|раковина|лопатка|ключица)\b/i.test(core)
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
    const translateZAnatomyGroupRu = (grp) => {
      if (!grp) return '';
      const g = grp.trim();
      const map = {
        'Bones of cranium': 'Кости черепа',
        'Extracranial bones of head': 'Внечерепные кости головы',
        'Cervical vertebrae': 'Шейные позвонки',
        'Laryngeal cartilages': 'Хрящи гортани',
        'Auditory ossicles': 'Слуховые косточки',
        'Teeth': 'Зубы',
        'Muscles of head': 'Мышцы головы',
        'Muscles of neck': 'Мышцы шеи',
        'Suboccipital muscles': 'Подзатылочные мышцы',
        'Laryngeal muscles': 'Мышцы гортани',
        'Pharyngeal muscles': 'Мышцы глотки',
        'Extra-ocular muscles': 'Глазодвигательные мышцы',
        'Masticatory muscles': 'Жевательные мышцы',
        'Facial muscles': 'Мимические мышцы',
        'Muscles of tongue': 'Мышцы языка',
        'Muscles of soft palate': 'Мышцы мягкого нёба',
        'Epicranius muscle': 'Надчерепная мышца',
        'Digastric muscle': 'Двубрюшная мышца',
        'Salivary glands': 'Слюнные железы',
        'Endocrine glands': 'Эндокринные железы',
        'Parathyroid glands': 'Околощитовидные железы',
        'Hypophysis': 'Гипофиз',
        'Sense organs': 'Органы чувств',
        'Brain': 'Головной мозг',
        'Cranial nerves': 'Черепные нервы',
        'Lymph nodes of neck': 'Лимфатические узлы шеи',
        'Bones of upper limb': 'Кости верхней конечности',
        'Bones of lower limb': 'Кости нижней конечности',
        'Muscles of upper limb': 'Мышцы верхней конечности',
        'Muscles of lower limb': 'Мышцы нижней конечности',
        'Muscles of thorax': 'Мышцы груди',
        'Muscles of abdomen': 'Мышцы живота',
        'Muscles of back': 'Мышцы спины',
        'Brachial plexus': 'Плечевое сплетение',
        'Lumbar plexus': 'Поясничное сплетение',
        'Sacral plexus': 'Крестцовое сплетение'
      };
      if (map[g]) return map[g];
      const lower = g.toLowerCase();
      for (const [k, v] of Object.entries(map)) {
        if (lower === k.toLowerCase()) return v;
      }
      return '';
    };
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
  }
  if (matchedLegacy?.clinical) {
    entry.clinical = matchedLegacy.clinical;
  }
  if (matchedLegacy?.clinicalRu) {
    entry.clinicalRu = matchedLegacy.clinicalRu;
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

  // Bones (Skull, Mandible, Hyoid, C1-C7, Auditory Ossicles, Laryngeal Cartilages + Epiglottis)
  const isSkullBone = hasAnc(/^Bones of cranium\.g$/i) || /^Mandible$/i.test(rawName);
  if (
    hasAnc(/^(Bones of cranium\.g|Extracranial bones of head\.g|Cervical vertebrae\.g|Laryngeal cartilages\.g|Auditory ossicles\.g)$/i) ||
    (/^Epiglottis$/i.test(rawName) && hasAnc(/^Larynx\.g$/i))
  ) {
    const isPureCartilage = materialNames.length > 0 && materialNames.every((m) => /^Cartilage$/i.test(m));
    return {
      keep: true,
      system: 'bone',
      subtype: isPureCartilage ? 'cartilage' : 'bone',
      isSkullAnchor: isSkullBone
    };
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
    return { keep: true, system: 'muscle' };
  }

  // Vagus nerve (X) and any thoraco-abdominal vagal branches are single continuous trunks in Z-Anatomy;
  // check before Cranial nerves.g so they are excluded from Head & Neck-only view
  if (
    !hasAnc(/^Brain\.g$/i) &&
    /(vagus nerve \(x\)|vagal|cn\s*x\b|tenth cranial|recurrent laryngeal|superior laryngeal|esophageal plexus|gastric plexus)/i.test(rawName)
  ) {
    return { keep: true, system: 'nerve', region: 'torso', regions: ['torso'] };
  }

  // Cranial Nerves (CN I-XII, including CN XI Accessory nerve & Pons brainstem origin for cranial nerve roots)
  if (
    hasAnc(/^Cranial nerves\.g$/i) ||
    (/^Accessory nerve \(XI\)/i.test(rawName) && hasAnc(/^Cervical nerves\.g$/i))
  ) {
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

    // Posterior neck & nuchal muscles (deep cervical erectors, splenii, semispinalis, levator scapulae, upper trapezius)
    if (
      /^(Longissimus capitis muscle|Longissimus colli muscle|Splenius capitis muscle|Splenius colli muscle|Spinalis capitis muscle|Spinalis colli muscle|Iliocostalis colli muscle|Interspinales colli muscles|Multifidus colli muscle|Semispinalis colli muscle|Semispinalis capitis muscle)\.[lr]$/i.test(rawName)
    ) {
      return { keep: true, system: 'muscle', region: 'head_neck', regions: ['head_neck'] };
    }
    if (/^(Levator scapulae|Descending part of trapezius muscle)\.[lr]$/i.test(rawName)) {
      return { keep: true, system: 'muscle', region: 'head_neck', regions: ['head_neck', 'torso'] };
    }

    // Cervical lymph nodes & deep cervical artery
    if (hasAnc(/^Lymph nodes of neck\.g$/i)) {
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
    return null;
  })();

  if (headNeckMatch) {
    const matchRegions = headNeckMatch.regions || [headNeckMatch.region || 'head_neck'];
    if (!matchRegions.some((r) => activeRegions.has(r)) && !activeSystemOverrides.has(headNeckMatch.system)) {
      return { keep: false, reason: 'stray' };
    }
    return headNeckMatch;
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
  if (!activeRegions.has(nodeRegion) && !activeSystemOverrides.has(resolved.system)) {
    return { keep: false, reason: 'stray' };
  }
  return resolved;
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
      const orgLabel = `Origin: ${truncateAtWord(entry.muscleInfo.origin.split(';')[0].trim(), 64)}`;
      const orgRu = entry.muscleInfoRu?.origin?.trim()
        ? `Начало: ${truncateAtWord(entry.muscleInfoRu.origin.split(';')[0].trim(), 64)}`
        : null;
      pins[orgLabel] = { pos: snapArr(orgTarget), type: 'origin', ...(orgRu ? { nameRu: orgRu } : {}) };
    }
    if (entry.muscleInfo?.insertion?.trim()) {
      const insLabel = `Insertion: ${truncateAtWord(entry.muscleInfo.insertion.split(';')[0].trim(), 64)}`;
      const insRu = entry.muscleInfoRu?.insertion?.trim()
        ? `Прикрепление: ${truncateAtWord(entry.muscleInfoRu.insertion.split(';')[0].trim(), 64)}`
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
    const p1 = snapTargetToMeshVertex(mesh, fracPt(0.45, 0.12, 0.45));
    const p2 = snapTargetToMeshVertex(mesh, fracPt(0.60, 0.88, 0.70));
    if (p1.distanceTo(p2) * 1000 < 0.8) {
      const alt1 = snapTargetToMeshVertex(mesh, new THREE.Vector3(bb.min.x, bb.min.y, bb.min.z));
      const alt2 = snapTargetToMeshVertex(mesh, new THREE.Vector3(bb.max.x, bb.max.y, bb.max.z));
      if (alt1.distanceTo(alt2) * 1000 >= 0.8) {
        pins['Proximal Origin'] = { pos: [roundPinCoord(alt1.x), roundPinCoord(alt1.y), roundPinCoord(alt1.z)], type: 'other' };
        pins['Distal Course'] = { pos: [roundPinCoord(alt2.x), roundPinCoord(alt2.y), roundPinCoord(alt2.z)], type: 'other' };
      } else {
        pins['Vessel Trunk'] = { pos: [roundPinCoord(p1.x), roundPinCoord(p1.y), roundPinCoord(p1.z)], type: 'other' };
      }
    } else {
      pins['Proximal Origin'] = { pos: [roundPinCoord(p1.x), roundPinCoord(p1.y), roundPinCoord(p1.z)], type: 'other' };
      pins['Distal Course'] = { pos: [roundPinCoord(p2.x), roundPinCoord(p2.y), roundPinCoord(p2.z)], type: 'other' };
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

function classifyNervesAndBrainNode(rawName, ancestors, materialNames, primitiveModes) {
  if (!primitiveModes.includes(4)) return { keep: false };
  if (/\.(g|t|st|j|o\d*[lr]?|e\d*[lr]?)$/i.test(rawName)) return { keep: false };
  if (/^(Cross Section|BezierCircle|Medulla-path|Take a picture|\?)/i.test(rawName)) return { keep: false };
  if (ancestors.some((a) => /^(General terms\.g|HOW TO \.\.\.|Movements\.g|Reference lines\.g|Reference planes\.g)$/i.test(a))) {
    return { keep: false };
  }
  if (materialNames.length > 0 && materialNames.every((m) => /^(Text|Text-2|Lines|Directions|Movement|Planes|Black|Origin|End|Muscular origin)/i.test(m))) {
    return { keep: false };
  }

  const hasAnc = (regex) => ancestors.some((a) => regex.test(a));

  // Any missing cranial nerves or ganglia
  if (hasAnc(/^Cranial nerves\.g$/i) || (/^Accessory nerve \(XI\)/i.test(rawName) && hasAnc(/^Cervical nerves\.g$/i))) {
    return { keep: true, system: 'nerve' };
  }

  // Sensory organs: Eye & Ear (skip Lacrimal gland which is already in Glands layer)
  if (hasAnc(/^Sense organs\.g$/i)) {
    if (/^Lacrimal gland\./i.test(rawName)) return { keep: false };
    let subtype = 'sense';
    if (hasAnc(/^Ear\.g$/i)) subtype = 'ear';
    else if (/^(Cornea|Lens|Anterior chamber|Vitreous body)/i.test(rawName)) subtype = 'eye-cornea';
    else if (/^(Iris|Retina)/i.test(rawName)) subtype = 'eye-iris';
    else if (/^(Sclera|Anterior segment|Posterior segment)/i.test(rawName)) subtype = 'eye-sclera';
    else if (materialNames.some((m) => /Mucosa/i.test(m))) subtype = 'mucosa';
    return { keep: true, system: 'sense', subtype };
  }

  // Brain & Brainstem (skip Pons.l/.r which is already in Nerves layer)
  if (hasAnc(/^Brain\.g$/i)) {
    if (/^Pons\.[lr]$/i.test(rawName)) return { keep: false };
    return { keep: true, system: 'sense', subtype: 'brain' };
  }

  return { keep: false };
}

async function loadSupplementNervesAndBrain(allKeptKeySet, nextPartsData, createLayerMesh) {
  const loader = new GLTFLoader();
  loadingStatusEl.textContent = 'Loading nerves & sensory organs (0%)...';

  let gltf;
  try {
    gltf = await new Promise((resolve, reject) => {
      loader.load(
        './models/nerves_and_brain.glb',
        resolve,
        (xhr) => {
          if (xhr && xhr.total > 0) {
            const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
            loadingStatusEl.textContent = `Loading nerves & sensory organs (${pct}%)...`;
          }
        },
        reject
      );
    });
  } catch (err) {
    console.warn('Could not load ./models/nerves_and_brain.glb:', err);
    return { sense: 0, nerve: 0 };
  }

  gltf.scene.updateMatrixWorld(true);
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
  gltf.scene.traverse((o) => sceneObjects.add(o));
  const nodeObjects = await Promise.all(
    gltfNodes.map((_, i) => gltf.parser.getDependency('node', i).catch(() => null))
  );
  const nodeObjectSet = new Set(nodeObjects.filter(Boolean));

  const added = { sense: 0, nerve: 0 };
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

    const decision = classifyNervesAndBrainNode(rawName, ancestors, materialNames, primitiveModes);
    if (!decision.keep) return;

    const primMeshes = obj.isMesh
      ? [obj]
      : obj.children.filter((c) => c.isMesh && !nodeObjectSet.has(c));
    if (!primMeshes.length) return;

    const bakedGeos = primMeshes.map(bakePrimitiveGeometryToScene).filter(Boolean);
    if (!bakedGeos.length) return;

    const geometry = bakedGeos.length === 1 ? bakedGeos[0] : mergeGeometries(bakedGeos, false);
    if (bakedGeos.length > 1) bakedGeos.forEach((g) => g.dispose());
    if (!geometry) return;
    geometry.computeBoundingBox();

    allKeptKeySet.add(rawName);
    const entry = buildZAnatomyEntry(rawName, decision, ancestors, allKeptKeySet, geometry.boundingBox);
    const mesh = createLayerMesh(rawName, entry, geometry);
    if (decision.subtype === 'eye-cornea') {
      mesh.material.transparent = true;
      mesh.material.opacity = 0.35;
      mesh.material.roughness = 0.08;
      mesh.material.clearcoat = 0.85;
      mesh.material.depthWrite = false;
      mesh.material.needsUpdate = true;
    }
    if (decision.system in added) added[decision.system]++;
  });

  gltf.scene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m?.dispose?.());
    }
  });

  return added;
}

function clearLoadedRegionScene() {
  clearActivePins();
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
}

async function switchRegion(nextRegion) {
  if (isRegionLoading || !REGION_LABELS[nextRegion]) return;
  activeRegions.clear();
  if (nextRegion === 'full_body') {
    INDIVIDUAL_REGIONS.forEach((r) => activeRegions.add(r));
  } else {
    activeRegions.add(nextRegion);
  }
  updateRegionButtonsUI();
  clearLoadedRegionScene();
  await loadGLBHeadNeck();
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

async function loadGLBHeadNeck() {
  isRegionLoading = true;
  const regionLabel = INDIVIDUAL_REGIONS.every((r) => activeRegions.has(r))
    ? 'Full Body'
    : Array.from(activeRegions).map((r) => REGION_LABELS[r] || r).join(' + ');
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);

  loadingStatusEl.textContent = `Loading Z-Anatomy ${regionLabel} (0%)...`;
  loadingStatusEl.classList.remove('hidden', 'wrong');
  if (loadingOverlayEl) loadingOverlayEl.classList.remove('hidden');
  if (loadingOverlayTextEl) loadingOverlayTextEl.textContent = `Loading Z-Anatomy ${regionLabel} (0%)...`;
  if (loadingBarFillEl) loadingBarFillEl.style.width = '2%';

  let gltf;
  try {
    gltf = await new Promise((resolve, reject) => {
      loader.load(
        './models/whole_body_draco.glb',
        resolve,
        (xhr) => {
          if (xhr && xhr.total > 0) {
            const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
            const msg = `Loading Z-Anatomy ${regionLabel} (${pct}%)...`;
            loadingStatusEl.textContent = msg;
            if (loadingOverlayTextEl) loadingOverlayTextEl.textContent = msg;
            if (loadingBarFillEl) loadingBarFillEl.style.width = `${Math.round(pct * 0.75)}%`;
          } else if (xhr && xhr.loaded > 0) {
            const mb = (xhr.loaded / (1024 * 1024)).toFixed(1);
            const msg = `Loading Z-Anatomy ${regionLabel} (${mb} MB)...`;
            loadingStatusEl.textContent = msg;
            if (loadingOverlayTextEl) loadingOverlayTextEl.textContent = msg;
          }
        },
        reject
      );
    });
  } catch (err) {
    console.error('Failed to load ./models/whole_body_draco.glb:', err);
    loadingStatusEl.textContent = 'Failed to load ./models/whole_body_draco.glb.';
    loadingStatusEl.classList.add('wrong');
    if (loadingOverlayEl) loadingOverlayEl.classList.add('hidden');
    dracoLoader.dispose();
    isRegionLoading = false;
    renderLayersPanel();
    return;
  }

  loadingStatusEl.textContent = `Filtering & classifying ${regionLabel} layers...`;
  if (loadingOverlayTextEl) loadingOverlayTextEl.textContent = `Filtering & classifying ${regionLabel} layers...`;
  if (loadingBarFillEl) loadingBarFillEl.style.width = '82%';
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

  const createLayerMesh = (key, entry, geometry) => {
    const sysId = getSystemIdForEntry(entry);
    const cfg = SYSTEM_CONFIG[sysId];
    const baseColor = getBaseColorForEntry(entry);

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

    const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial(matOptions));
    mesh.name = key;
    mesh.userData.system = sysId;
    mesh.userData.subtype = entry.subtype || null;
    mesh.userData.baseColor = baseColor;
    mesh.castShadow = sysId === 'bone' || sysId === 'teeth';
    mesh.receiveShadow = true;

    systemGroups[sysId].add(mesh);
    meshMap.set(key, mesh);
    nextPartsData[key] = entry;
    return mesh;
  };

  keptRecords.forEach(({ rawName, ancestors, decision, primMeshes }) => {
    const bakedGeos = primMeshes.map(bakePrimitiveGeometryToScene).filter(Boolean);
    if (!bakedGeos.length) return;

    let geometry;
    if (bakedGeos.length === 1) {
      geometry = bakedGeos[0];
    } else {
      geometry = mergeGeometries(bakedGeos, false);
      bakedGeos.forEach((g) => g.dispose());
    }
    if (!geometry) return;
    geometry.computeBoundingBox();

    let key = rawName;
    for (let n = 2; meshMap.has(key); n++) key = `${rawName} (${n})`;

    const entry = buildZAnatomyEntry(rawName, decision, ancestors, allKeptKeySet, geometry.boundingBox);
    const mesh = createLayerMesh(key, entry, geometry);
    recordInfo.set(key, { decision, ancestors });
    if (decision.isSkullAnchor) {
      skullAnchorMeshes.push(mesh);
    }
  });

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

  // Dispose raw GLTF scene buffers/materials & Draco decoder now that kept geometries are baked independently
  gltf.scene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m?.dispose?.());
    }
  });
  dracoLoader.dispose();

  partsData = nextPartsData;

  // Generate surface-anchored Z-Anatomy pins (preserving explicit saved coordinates, skipping ambiguous landmarks)
  let totalPinsGenerated = 0;
  let matchedMuscles = 0;
  const unmatchedMuscleNames = [];
  meshMap.forEach((mesh, key) => {
    const entry = partsData[key];
    if (!entry) return;
    totalPinsGenerated += generateZAnatomyPinsForMesh(key, mesh, entry, midX);
    if (entry.system === 'muscle') {
      if (entry.muscleMatched) matchedMuscles++;
      else unmatchedMuscleNames.push(key);
    }
  });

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
  runPinAudit(midX);
  buildSearchIndex();
  updateQuizGenreUI();

  skullRoot.updateMatrixWorld(true);
  sceneWorldBounds.setFromObject(skullRoot);
  resetCameraToOverview({ immediate: true });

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

  loadingStatusEl.classList.add('hidden');
  if (loadingBarFillEl) loadingBarFillEl.style.width = '100%';
  if (loadingOverlayEl) loadingOverlayEl.classList.add('hidden');
  updateRegionButtonsUI();
  ALL_SYSTEM_ORDER.forEach((sysId) => {
    if (systemGroups[sysId]) {
      systemGroups[sysId].visible = Boolean(layerVisibility[sysId]);
    }
  });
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
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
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
  const mat = mesh.material;

  if (state === 'ghost' || state === 'quiz-ghost') {
    mat.color.setHex(GHOST_COLOR);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
    mat.transparent = true;
    mat.opacity = state === 'quiz-ghost' ? 0.13 : ((isolatedKey && boneOpacity < 0.99) ? 0.03 : 0.08);
    mat.depthWrite = false;
    mat.needsUpdate = true;
    return;
  }

  const baseHex = mesh.userData?.baseColor ?? BASE_COLOR;

  if (state === 'semi' || state === 'origin-semi') {
    mat.color.setHex(baseHex);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
    mat.transparent = true;
    mat.opacity = state === 'origin-semi' ? 0.52 : 0.30;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    return;
  }

  if (state === 'pathway-highlight') {
    mat.transparent = false;
    mat.opacity = 1;
    mat.depthWrite = true;
    mat.color.setHex(0xfacc15);
    mat.emissive.setHex(0xd97706);
    mat.emissiveIntensity = 0.58;
    mat.needsUpdate = true;
    return;
  }

  // Allow adjusting/ghosting bone opacity even on an isolated bone so nerves & foramina pins remain visible through it
  if (state === 'isolated' && mesh.userData?.system === 'bone' && boneOpacity < 0.99) {
    mat.color.setHex(baseHex);
    mat.emissive.setHex(highlightEmissiveHex);
    mat.emissiveIntensity = 0.14;
    mat.transparent = true;
    mat.opacity = boneOpacity;
    mat.depthWrite = boneOpacity >= 0.85;
    mat.needsUpdate = true;
    return;
  }

  if (state === 'base' && mesh.userData?.subtype === 'eye-cornea') {
    mat.color.setHex(baseHex);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
    mat.transparent = true;
    mat.opacity = 0.35;
    mat.depthWrite = false;
    mat.needsUpdate = true;
    return;
  }

  if (state === 'base' && mesh.userData?.system === 'bone' && boneOpacity < 0.99) {
    mat.color.setHex(baseHex);
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
    mat.transparent = true;
    mat.opacity = boneOpacity;
    mat.depthWrite = boneOpacity >= 0.85;
    mat.needsUpdate = true;
    return;
  }

  if (mat.transparent) {
    mat.transparent = false;
    mat.opacity = 1;
    mat.depthWrite = true;
    mat.needsUpdate = true;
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
    const isOverride = activeSystemOverrides.has(entry?.system);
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
function updateSlicePlane() {
  if (sliceAxis === 'off') {
    renderer.clippingPlanes = [];
    if (sliceSliderRow) sliceSliderRow.classList.add('hidden');
  } else {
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
  }

  sliceAxisButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.axis === sliceAxis);
  });
  if (sliceValEl) sliceValEl.textContent = `${slicePercent}%`;
  if (sliceFlipBtn) sliceFlipBtn.classList.toggle('active', sliceFlip === -1);
}

sliceAxisButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    sliceAxis = btn.dataset.axis || 'off';
    updateSlicePlane();
  });
});

if (sliceSlider) {
  sliceSlider.addEventListener('input', () => {
    slicePercent = Number(sliceSlider.value);
    updateSlicePlane();
  });
}

if (sliceFlipBtn) {
  sliceFlipBtn.addEventListener('click', () => {
    sliceFlip *= -1;
    updateSlicePlane();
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
  if (typeof entry.actionLabel === 'string' && entry.actionLabel.trim()) {
    return entry.actionLabel.trim();
  }
  const other = entry.landmarks?.other || [];
  const actionLine = other.find((item) => typeof item === 'string' && /^action\s*:/i.test(item));
  if (actionLine) {
    const cleaned = actionLine.replace(/^action\s*:\s*/i, '').trim();
    return cleaned.length > 52 ? cleaned.slice(0, 49).trimEnd() + '…' : cleaned;
  }
  return 'Direction of pull';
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
  actionLabelEl.textContent = actionText;
  if (pinDisplayMode !== 'labels') {
    actionLabelEl.classList.add('dots-only-hidden');
  }

  const labelAnchor = new THREE.Object3D();
  labelAnchor.position.copy(fullCurve.getPoint(0.5));
  arrowGroup.add(labelAnchor);

  const actionLabelObj = new CSS2DObject(actionLabelEl);
  actionLabelObj.position.set(0, 0, 0);
  labelAnchor.add(actionLabelObj);

  activeActionLabelEl = actionLabelEl;
  activeActionLabelObj = actionLabelObj;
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

  const localRadius = (isolatedKey === selectedExploreKey ? 0.025 : 0.03) / skullScale;
  const originPts = [];
  const insertionPts = [];

  pinKeys.forEach((name) => {
    if (!editPinsMode && isPlaceholderPinName(name)) return;
    const rec = pins[name];
    if (!rec || !Array.isArray(rec.pos) || rec.pos.length !== 3) return;
    const coords = rec.pos;

    const category = rec.type || categoryByName.get(name) || 'other';
    const colorHex = PIN_CATEGORY_COLORS[category] || PIN_CATEGORY_COLORS.other;

    if (category === 'origin') {
      originPts.push(new THREE.Vector3(coords[0], coords[1], coords[2]));
    } else if (category === 'insertion') {
      insertionPts.push(new THREE.Vector3(coords[0], coords[1], coords[2]));
    }

    const isAlwaysOnTopPin = isMuscle || category === 'origin' || category === 'insertion';
    const geo = new THREE.SphereGeometry(localRadius * 0.4, 16, 16);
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
    dot.userData = { landmarkName: name, category };
    if (isAlwaysOnTopPin) {
      dot.renderOrder = 1000;
    }

    const labelEl = document.createElement('div');
    labelEl.className = `pin-label cat-${category}`;
    const prefix = category === 'origin' ? `${tUI('originLabel')} · ` : category === 'insertion' ? `${tUI('insertionLabel')} · ` : '';
    const localizedFull = formatPlacedPinName(name, rec, entry);
    const shortName = localizedFull.replace(/^(origin|insertion|начало|прикрепление)\s*:\s*/i, '').trim();
    labelEl.textContent = prefix
      ? (shortName && !isPlaceholderPinName(shortName) ? `${prefix}${shortName}` : prefix.replace(/\s*·\s*$/, ''))
      : localizedFull;
    labelEl.addEventListener('pointerdown', (e) => e.stopPropagation());
    labelEl.addEventListener('click', (e) => {
      e.stopPropagation();
      selectLandmark(name, { scrollSidebar: true });
    });

    const labelObj = new CSS2DObject(labelEl);
    labelObj.position.set(0, 0, 0);
    dot.add(labelObj);

    group.add(dot);
    activePinEntries.push({ name, category, mesh: dot, labelObj, labelEl });
  });

  if (isMuscle && originPts.length > 0 && insertionPts.length > 0) {
    buildMuscleActionArrow(group, mesh, selectedExploreKey, originPts, insertionPts);
  }

  mesh.add(group);
  activePinGroup = group;
  activePinParent = mesh;
  updateActivePinVisuals();
}

function updateActivePinVisuals() {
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

function buildSearchIndex() {
  const items = [];
  TRIGEMINAL_PATHWAYS.forEach((pw) => {
    items.push({
      kind: 'pathway',
      key: pw.id,
      pathway: pw,
      title: pw.title,
      subtitle: pw.subtitle,
      searchText: `${pw.title} ${pw.aliases.join(' ')}`.toLowerCase()
    });
  });
  meshMap.forEach((mesh, key) => {
    const entry = partsData[key];
    if (!entry) return;
    const enPrimary = formatCapitalized(entry.answers?.en?.[0] || key);
    const ruPrimary = entry.nameRu ? formatCapitalized(entry.nameRu) : '';
    const laPrimary = formatCapitalized(entry.answers?.la?.[0] || '');
    const sysLabel = SYSTEM_CONFIG[getSystemIdForEntry(entry)]?.label || 'Structure';
    const aliases = [...(entry.answers?.en || []), ...(entry.answers?.la || []), entry.nameRu || '', key].join(' ').toLowerCase().replace(/ё/g, 'е');
    const displayTitle = formatCapitalized(getDisplayName(key));

    items.push({
      kind: 'organ',
      key,
      title: displayTitle,
      subtitle: `${sysLabel}${uiLang === 'ru' && laPrimary ? ` · ${laPrimary}` : langMode === 'en' && laPrimary ? ` · ${laPrimary}` : langMode === 'la' ? ` · ${enPrimary}` : ''}`,
      searchText: `${enPrimary} ${ruPrimary} ${laPrimary} ${aliases}`.toLowerCase().replace(/ё/g, 'е')
    });

    const pins = getEffectiveBonePins(key);
    Object.keys(pins).forEach((pinName) => {
      items.push({
        kind: 'pin',
        key,
        pinName,
        title: pinName,
        subtitle: `Pin · ${displayTitle}`,
        searchText: `${pinName} ${enPrimary} ${ruPrimary} ${laPrimary}`.toLowerCase().replace(/ё/g, 'е')
      });
    });
  });
  searchIndex = items;
}

function renderSearchResults(query) {
  if (!searchResultsEl) return;
  const q = (query || '').trim().toLowerCase().replace(/ё/g, 'е');
  if (!q) {
    searchResultsEl.classList.add('hidden');
    searchResultsEl.innerHTML = '';
    return;
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const scored = [];
  for (let i = 0; i < searchIndex.length; i++) {
    const item = searchIndex[i];
    let score = 0;
    const titleLower = item.title.toLowerCase().replace(/ё/g, 'е');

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

  renderLayersPanel();
  refreshExploreHighlights();
  renderPathwayCard(pathway, sideFilter);
}

function focusSearchResult(item) {
  if (!item) return;
  if (item.kind === 'pathway') {
    focusPathwayResult(item.pathway, 'both');
    return;
  }
  if (!meshMap.has(item.key)) return;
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

  // Find neighboring structures within proximity + explicitly linked foramen nerves/vessels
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

  meshMap.forEach((m, k) => {
    if (k === item.key) return;
    if (!m.visible || hiddenKeys.has(k)) return;
    const sys = getSystemIdForEntry(partsData[k]);
    if (!layerVisibility[sys]) return;
    if (neighborBox.intersectsBox(getBoneWorldBox(m))) {
      neighborKeys.add(k);
    }
  });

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
  if (typeof updateMultiSelectUI === 'function') updateMultiSelectUI();
  refreshExploreHighlights();
  rebuildPinsForSelectedBone();
  renderExploreCard(selectedExploreKey);
  if (item.kind === 'pin') {
    selectLandmark(item.pinName, { scrollSidebar: true });
  }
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

function refreshExploreHighlights() {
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
    meshMap.forEach((mesh, key) => {
      if (key === isolatedKey) {
        setMeshState(mesh, 'isolated');
      } else if (
        isolatedSys === 'bone' &&
        showNervesWhenIsolated &&
        layerVisibility.nerve &&
        mesh.userData?.system === 'nerve'
      ) {
        setMeshState(mesh, key === hoveredKey ? 'hover' : 'base');
      } else {
        setMeshState(mesh, 'ghost');
      }
    });
    return;
  }

  if (searchFocusState?.kind === 'pathway') {
    meshMap.forEach((mesh, key) => {
      if (searchFocusState.nerveKeys.has(key)) {
        setMeshState(mesh, 'pathway-highlight');
      } else if (searchFocusState.originKeys.has(key)) {
        setMeshState(mesh, 'origin-semi');
      } else if (searchFocusState.contextBoneKeys.has(key)) {
        setMeshState(mesh, 'semi');
      } else {
        setMeshState(mesh, 'ghost');
      }
    });
    return;
  }

  if (searchFocusState && meshMap.has(searchFocusState.targetKey)) {
    meshMap.forEach((mesh, key) => {
      if (key === searchFocusState.targetKey) {
        setMeshState(mesh, searchFocusState.isPinFocus ? 'isolated' : 'highlight');
      } else if (searchFocusState.neighborKeys.has(key)) {
        setMeshState(mesh, key === hoveredKey ? 'hover' : 'base');
      } else {
        setMeshState(mesh, 'ghost');
      }
    });
    return;
  }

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
function toggleIsolateSelected() {
  if (!selectedExploreKey || !meshMap.has(selectedExploreKey)) return;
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
  isolatedKey = null;
  if (isolatedKeys.size > 0) {
    isolatedKeys.clear();
    meshMap.forEach((mesh, key) => {
      mesh.visible = !hiddenKeys.has(key);
    });
  }
  editPinsMode = false;
  hoveredKey = null;
  renderer.domElement.style.cursor = '';
  resetCameraToOverview();
  refreshExploreHighlights();
  rebuildPinsForSelectedBone();
  updateMultiSelectUI();
  renderExploreCard(selectedExploreKey);
}

function toggleEditPins() {
  if (!selectedExploreKey) return;
  editPinsMode = !editPinsMode;
  if (editPinsMode) {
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
  exploreCard.dataset.currentKey = key;

  const entry = partsData[key];
  const isMuscle = getSystemIdForEntry(entry) === 'muscle';
  const enName = formatCapitalized(entry.answers?.en?.[0] || key);
  const laName = formatCapitalized(entry.answers?.la?.[0] || '');
  const primaryTitle = formatCapitalized(getDisplayName(key));
  const secondaryTitle = uiLang === 'ru'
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

  // Header
  const header = document.createElement('div');
  header.className = 'explore-card-header';

  const titleRow = document.createElement('div');
  titleRow.className = 'explore-title-row';

  const enEl = document.createElement('div');
  enEl.className = 'explore-en';
  enEl.textContent = primaryTitle;

  const rightHeaderControls = document.createElement('div');
  rightHeaderControls.style.display = 'flex';
  rightHeaderControls.style.alignItems = 'center';
  rightHeaderControls.style.gap = '6px';

  const starBtn = createBookmarkStarButton(key);
  const fmaEl = document.createElement('span');
  fmaEl.className = 'explore-fma';
  fmaEl.textContent = key;

  rightHeaderControls.appendChild(starBtn);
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
  if (selectedSubSurface) {
    const subEl = document.createElement('div');
    subEl.className = 'explore-subsurface';
    subEl.textContent = `Surface: ${selectedSubSurface}`;
    header.appendChild(subEl);
  }
  exploreCard.appendChild(header);

  // Action Toolbar: Isolate | Show All / Reset | Edit Pins
  const actions = document.createElement('div');
  actions.className = 'explore-actions';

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

  actions.appendChild(isolateBtn);
  actions.appendChild(showAllBtn);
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

    calFooter.appendChild(removeBtn);
    calFooter.appendChild(clearBoneBtn);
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
  if (isMuscle && (entry.muscleInfo || entry.muscleInfoRu || entry.actionLabel)) {
    const infoCard = document.createElement('div');
    infoCard.className = 'muscle-info-card';
    const fields = [
      { key: 'origin', label: tUI('originLabel'), val: getLocalizedMuscleField(entry, 'origin') },
      { key: 'insertion', label: tUI('insertionLabel'), val: getLocalizedMuscleField(entry, 'insertion') },
      { key: 'action', label: tUI('actionLabel'), val: getLocalizedMuscleField(entry, 'action') || entry.actionLabel },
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
  const clinicalText = uiLang === 'ru' ? (entry.clinicalRu || entry.clinical) : entry.clinical;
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
    const ruItems = uiLang === 'ru' ? (entry.landmarksRu?.[catKey] || []) : [];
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
      let displayLm = (uiLang === 'ru' && ruItems[idx]) ? ruItems[idx] : name;
      if (uiLang === 'ru' && !ruItems[idx]) {
        displayLm = displayLm
          .replace(/^Parent group \/ trunk:/i, tUI('parentGroupPrefix'))
          .replace(/^Hierarchy:/i, tUI('hierarchyPrefix'));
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
    const ruArts = uiLang === 'ru' ? (entry.landmarksRu?.articulations || []) : [];

    const titleEl = document.createElement('div');
    titleEl.className = 'landmark-group-title';
    titleEl.textContent = tUI('articulationsTitle');
    section.appendChild(titleEl);

    const tags = document.createElement('div');
    tags.className = 'articulation-tags';
    landmarks.articulations.forEach((bone, idx) => {
      const tag = document.createElement('span');
      tag.className = 'articulation-tag';
      tag.textContent = (uiLang === 'ru' && ruArts[idx]) ? ruArts[idx] : bone;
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

renderer.domElement.addEventListener('pointermove', (e) => {
  if (appMode !== 'explore' && !hideMode) return;

  if (e.buttons !== 0) {
    if (hoveredKey || hoveredPinName) {
      hoveredKey = null;
      hoveredPinName = null;
      if (appMode === 'explore') refreshExploreHighlights();
      updateActivePinVisuals();
    }
    updateHoverTooltip(0, 0, null);
    renderer.domElement.style.cursor = 'grabbing';
    return;
  }

  if (hideMode) {
    const hit = raycastBoneHit(e.clientX, e.clientY, getVisibleSystemMeshes());
    const resolved = hit ? resolveAnatomicalTarget(hit.object) : { key: null };
    const hitKey = resolved.key;
    renderer.domElement.style.cursor = hitKey ? 'crosshair' : '';
    const hoverLabel = hitKey ? `Hide: ${formatCapitalized(getDisplayName(hitKey))}` : null;
    updateHoverTooltip(e.clientX, e.clientY, hoverLabel);
    if (hitKey !== hoveredKey) {
      hoveredKey = hitKey;
      if (appMode === 'explore') {
        refreshExploreHighlights();
      } else {
        resetColors();
        if (targetKey && meshMap.has(targetKey)) {
          setMeshState(meshMap.get(targetKey), isTransitioning ? 'correct' : 'highlight');
        }
        if (hoveredKey && hoveredKey !== targetKey && meshMap.has(hoveredKey)) {
          setMeshState(meshMap.get(hoveredKey), 'hover');
        }
      }
    }
    return;
  }

  if (editPinsMode && selectedExploreKey && meshMap.has(selectedExploreKey)) {
    const hit = raycastBoneHit(e.clientX, e.clientY, [meshMap.get(selectedExploreKey)]);
    updateHoverTooltip(0, 0, null);
    renderer.domElement.style.cursor = hit ? 'crosshair' : '';
    return;
  }

  // Hovering a 3D pin dot (shows tooltip in Dots Only mode and highlights the dot)
  const pinHit = raycastPinHit(e.clientX, e.clientY);
  if (pinHit !== hoveredPinName) {
    hoveredPinName = pinHit;
    updateActivePinVisuals();
  }
  if (pinHit) {
    updateHoverTooltip(e.clientX, e.clientY, pinHit);
    renderer.domElement.style.cursor = 'pointer';
    return;
  }

  // Hovering visible meshes across enabled system layers (click-through when bones are ghosted)
  const hit = raycastExploreMesh(e.clientX, e.clientY);
  const resolved = hit ? resolveAnatomicalTarget(hit.object) : { key: null, subSurface: null };
  const hitKey = resolved.key;
  renderer.domElement.style.cursor = hitKey ? 'pointer' : '';
  const hoverLabel = hitKey ? formatCapitalized(getDisplayName(hitKey)) : null;
  updateHoverTooltip(e.clientX, e.clientY, hoverLabel);

  if (hitKey !== hoveredKey) {
    hoveredKey = hitKey;
    refreshExploreHighlights();
  }
});

renderer.domElement.addEventListener('pointerleave', () => {
  updateHoverTooltip(0, 0, null);
  if (appMode !== 'explore' && !hideMode) return;
  pointerDownInfo = null;
  if (hoveredKey || hoveredPinName) {
    hoveredKey = null;
    hoveredPinName = null;
    if (appMode === 'explore') refreshExploreHighlights();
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
                const clickedName = formatCapitalized(stripSideIfPaired(partsData[clickedKey]?.answers?.en?.[0] || clickedKey || 'that structure', clickedKey));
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
                handleCorrect(`Correct! (${getDisplayNameForItem(targetItem)})`, 'correct', 700);
              } else {
                recordWrongGuess(targetItem);
                const clickedName = formatCapitalized(stripSideIfPaired(partsData[clickedKey]?.answers?.en?.[0] || clickedKey || 'that area', clickedKey));
                feedback.textContent = (clickedKey === targetItem.key || isPairedTarget)
                  ? `Right bone (${clickedName}), but click closer to ${targetItem.pinName}!`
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
  } else {
    selectedExploreKeys.clear();
    if (hitKey) {
      selectedExploreKeys.add(hitKey);
    }
    if (hitKey !== selectedExploreKey) {
      selectedExploreKey = hitKey;
      selectedSubSurface = resolved.subSurface;
      activeLandmarkName = null;
      editPinsMode = false;
    } else {
      selectedSubSurface = resolved.subSurface;
    }
  }

  hoveredKey = hitKey;
  renderer.domElement.style.cursor = hitKey ? 'pointer' : '';
  refreshExploreHighlights();
  rebuildPinsForSelectedBone();
  updateMultiSelectUI();
  renderExploreCard(selectedExploreKey);
});

// 10. Language Mode Helpers (Quiz Mode)
function getAcceptedAnswers(key) {
  const entry = partsData[key];
  if (!entry) return [];
  const en = entry.answers?.en || [];
  const la = entry.answers?.la || [];
  if (uiLang === 'ru' && entry.nameRu) {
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
  if (uiLang === 'ru') {
    const ruPrimary = entry.nameRu || enPrimary;
    return langMode === 'la' ? laPrimary : ruPrimary;
  }
  if (langMode === 'en') return enPrimary;
  if (langMode === 'la') return laPrimary;
  return enPrimary.toLowerCase() === laPrimary.toLowerCase()
    ? enPrimary
    : `${enPrimary} (${laPrimary})`;
}

function getPreferredOrganName(key) {
  const entry = partsData[key];
  if (!entry) return key;
  const enPrimary = formatCapitalized(entry.answers?.en?.[0] || key);
  const ruPrimary = entry.nameRu ? formatCapitalized(entry.nameRu) : '';
  const laPrimary = formatCapitalized(entry.answers?.la?.[0] || '');
  if (uiLang === 'ru') {
    return ruPrimary || enPrimary;
  }
  if (langMode === 'en') return enPrimary;
  if (langMode === 'la') return laPrimary || enPrimary;
  return laPrimary && laPrimary.toLowerCase() !== enPrimary.toLowerCase()
    ? `${enPrimary} (${laPrimary})`
    : enPrimary;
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
    flaggedOnlyBtn.textContent = `★ Flagged Only (${count})`;
    flaggedOnlyBtn.classList.toggle('active', flaggedOnlyMode);
  }
}

function applyLanguageUI() {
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
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', tUI(key));
  });
  if (uiLang === 'ru') {
    input.placeholder = 'Введите название на русском или латыни...';
  } else if (langMode === 'en') {
    input.placeholder = 'Type English structure name...';
  } else if (langMode === 'la') {
    input.placeholder = 'Type Latin name (e.g. os frontale, nervus facialis)...';
  } else {
    input.placeholder = 'Type English or Latin structure name...';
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
  renderLayersPanel();
  updateDissectionUI();
  if (floatingInfoToggleLabel) {
    floatingInfoToggleLabel.textContent = floatingInfoSheet?.classList.contains('expanded') ? tUI('tapToCollapse') : tUI('tapToExpand');
  }
  renderStatsSummary();
}

function updateReviewMissedUI() {
  const count = Object.keys(missedItems).length;
  if (reviewMissedBtn) {
    reviewMissedBtn.textContent = `Review Missed (${count})`;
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
      nameSpan.textContent = getDisplayName(key);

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
  updateDissectionUI();
  if (floatingInfoToggleLabel) {
    floatingInfoToggleLabel.textContent = floatingInfoSheet?.classList.contains('expanded') ? tUI('tapToCollapse') : tUI('tapToExpand');
  }
  renderStatsSummary();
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
    if (!partsData[targetItem.key]?.pair) return rawHints;
    return rawHints.map((h) => h
      .replace(/\s*\((?:left|right)\s+side\)/gi, ' (paired)')
      .replace(/\b(?:Right|Left)\s+/g, '')
      .replace(/\b(?:right|left)\s+/g, '')
      .trim()
    );
  }
  const parentEn = formatCapitalized(stripSideIfPaired(partsData[targetItem.key]?.answers?.en?.[0] || targetItem.key, targetItem.key));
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
      uiLang === 'ru' && partsData[targetItem.key]?.nameRu
        ? partsData[targetItem.key].nameRu
        : (langMode === 'la'
          ? (partsData[targetItem.key]?.answers?.la?.[0] || targetItem.key)
          : (partsData[targetItem.key]?.answers?.en?.[0] || targetItem.key)),
      targetItem.key
    );
  const lettersOnly = primary.replace(/[^a-zA-Zа-яА-ЯёЁ]/g, '');
  if (!lettersOnly.length) return;

  revealedLetterCount = Math.min(lettersOnly.length, revealedLetterCount + 1);
  let shown = 0;
  const masked = primary.split('').map((ch) => {
    if (!/[a-zA-Zа-яА-ЯёЁ]/.test(ch)) return ch === ' ' ? '  ' : ch;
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
  return str.trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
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
    .replace(/\((?:right|left|right\s*&\s*left)\)/gi, '')
    .replace(/\b(?:right|left)\b\s+/gi, '')
    .replace(/\s+\b(?:right|left)\b/gi, '')
    .replace(/\s+\b(?:dexter|dextra|dextrum|sinister|sinistra|sinistrum)\b/gi, '')
    .replace(/\b(?:правая|левая|правое|левое|правой|левой)\b\s+/gi, '')
    .replace(/\s+\b(?:справа|слева)\b/gi, '')
    .replace(/\s*\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function stripSideIfPaired(str, key) {
  if (!str) return '';
  if (!key || !partsData[key]?.pair) return str;
  return stripSideFromQuizText(str);
}

function getDisplayNameForItem(item) {
  if (!item) return '';
  if (item.kind === 'organ') return stripSideIfPaired(getDisplayName(item.key), item.key);
  const parentName = formatCapitalized(stripSideIfPaired(getDisplayName(item.key), item.key));
  return `${stripSideFromQuizText(item.pinName)} — ${parentName}`;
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

function updateQuizPromptBadge(item) {
  const style = getQuizHighlightStyle(item);
  if (quizTypeBadgeEl) {
    if (!item) {
      quizTypeBadgeEl.classList.add('hidden');
    } else {
      quizTypeBadgeEl.textContent = item.kind === 'pin' ? `${style.label} Landmark` : style.label;
      quizTypeBadgeEl.style.background = style.badgeBg;
      quizTypeBadgeEl.style.borderColor = style.badgeBorder;
      quizTypeBadgeEl.style.color = style.badgeText;
      quizTypeBadgeEl.classList.remove('hidden');
    }
  }
  if (quizPromptTextEl) {
    if (!item) {
      quizPromptTextEl.textContent = 'Identify the highlighted structure.';
    } else if (quizInteractionMode === 'find') {
      const targetName = item.kind === 'pin'
        ? `${stripSideFromQuizText(item.pinName)} (${formatCapitalized(stripSideIfPaired(getDisplayName(item.key), item.key))})`
        : formatCapitalized(stripSideIfPaired(getDisplayName(item.key), item.key));
      quizPromptTextEl.textContent = `Click on: ${targetName}`;
    } else {
      quizPromptTextEl.textContent = item.kind === 'pin' && style.pinPrompt ? style.pinPrompt : style.prompt;
    }
  }
}

function renderMultipleChoiceOptions(item, pool) {
  if (!mcOptionsEl) return;
  mcOptionsEl.innerHTML = '';
  if (quizInteractionMode !== 'mc' || !item) return;

  const getOptionLabel = (it) => {
    if (it.kind === 'pin') {
      return `${stripSideFromQuizText(it.pinName)} (${formatCapitalized(stripSideIfPaired(getDisplayName(it.key), it.key))})`;
    }
    return formatCapitalized(stripSideIfPaired(getDisplayName(it.key), it.key));
  };

  const correctLabel = getOptionLabel(item);
  const sameSystemPool = pool.filter((p) => p.id !== item.id && p.system === item.system);
  const fallbackPool = pool.filter((p) => p.id !== item.id);
  const source = sameSystemPool.length >= 3 ? sameSystemPool : fallbackPool;

  const distractors = [];
  const usedLabels = new Set([correctLabel.toLowerCase()]);
  const shuffled = [...source].sort(() => Math.random() - 0.5);
  for (let i = 0; i < shuffled.length && distractors.length < 3; i++) {
    const lbl = getOptionLabel(shuffled[i]);
    if (!usedLabels.has(lbl.toLowerCase())) {
      usedLabels.add(lbl.toLowerCase());
      distractors.push(lbl);
    }
  }

  const options = [{ label: correctLabel, isCorrect: true }, ...distractors.map((l) => ({ label: l, isCorrect: false }))]
    .sort(() => Math.random() - 0.5);

  options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mc-option-btn';
    btn.textContent = opt.label;
    btn.addEventListener('click', () => {
      if (isTransitioning || isRevealed) return;
      if (opt.isCorrect) {
        btn.classList.add('mc-correct');
        handleCorrect(`Correct! (${getDisplayNameForItem(item)})`, 'correct', 650);
      } else {
        btn.classList.add('mc-wrong');
        btn.disabled = true;
        recordWrongGuess(item);
        feedback.textContent = 'Not quite — try another choice.';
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
      const localRadius = 0.032 / skullScale;
      const geo = new THREE.SphereGeometry(localRadius * 0.55, 18, 18);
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
  const obstructingKeys = new Set();
  const otherMeshes = [];
  meshMap.forEach((m, k) => {
    if (k === item.key || !m.visible || hiddenKeys.has(k)) return;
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
    if (k === item.key) {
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
  const enName = formatCapitalized(entry.answers?.en?.[0] || item.key);
  const laName = formatCapitalized(entry.answers?.la?.[0] || '');

  quizRevealedCardEl.innerHTML = '';
  const header = document.createElement('div');
  header.className = 'explore-card-header';
  const titleRow = document.createElement('div');
  titleRow.className = 'explore-title-row';
  const enEl = document.createElement('div');
  enEl.className = 'explore-en';
  enEl.textContent = item.kind === 'pin' ? `${item.pinName} (${enName})` : enName;
  const rightCtrl = document.createElement('div');
  rightCtrl.style.display = 'flex';
  rightCtrl.style.alignItems = 'center';
  rightCtrl.style.gap = '6px';
  rightCtrl.appendChild(createBookmarkStarButton(item.key));
  const badge = document.createElement('span');
  badge.className = 'explore-fma';
  badge.textContent = item.key;
  rightCtrl.appendChild(badge);
  titleRow.appendChild(enEl);
  titleRow.appendChild(rightCtrl);
  header.appendChild(titleRow);
  if (laName) {
    const laEl = document.createElement('div');
    laEl.className = 'explore-la';
    laEl.textContent = laName;
    header.appendChild(laEl);
  }
  quizRevealedCardEl.appendChild(header);

  if (entry.summary) {
    const sum = document.createElement('p');
    sum.className = 'explore-summary';
    sum.textContent = entry.summary;
    quizRevealedCardEl.appendChild(sum);
  }

  if (entry.system === 'muscle' && (entry.muscleInfo || entry.actionLabel)) {
    const infoCard = document.createElement('div');
    infoCard.className = 'muscle-info-card';
    [
      { key: 'origin', label: 'Origin', val: entry.muscleInfo?.origin },
      { key: 'insertion', label: 'Insertion', val: entry.muscleInfo?.insertion },
      { key: 'action', label: 'Action', val: entry.muscleInfo?.action || entry.actionLabel },
      { key: 'innervation', label: 'Innervation', val: entry.muscleInfo?.innervation }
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
  const clinicalText = uiLang === 'ru' ? (entry.clinicalRu || entry.clinical) : entry.clinical;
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
    ? `${stripSideFromQuizText(item.pinName)} — ${formatCapitalized(stripSideIfPaired(getDisplayName(item.key), item.key))}`
    : formatCapitalized(stripSideIfPaired(getDisplayName(item.key), item.key));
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
    if (uiLang === 'ru') {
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
    empty.textContent = uiLang === 'ru' ? 'В этом тесте структуры не пройдены.' : 'No structures covered in this session.';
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
    reviewBtn.textContent = `Review Missed (${missedOrSkippedCount})`;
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
  sessionTimerId = setInterval(updateQuizTimerDisplay, 1000);

  if (startQuizBtn) startQuizBtn.classList.add('hidden');
  if (endQuizBtn) endQuizBtn.classList.remove('hidden');
  if (quizSummaryCardEl) quizSummaryCardEl.classList.add('hidden');
  if (quizActiveControlsEl) quizActiveControlsEl.classList.remove('hidden');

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
  quizSessionActive = false;
  targetItem = null;
  targetKey = null;
  restoreQuizVisualState();
  resetCameraToOverview();

  if (startQuizBtn) startQuizBtn.classList.remove('hidden');
  if (endQuizBtn) endQuizBtn.classList.add('hidden');
  if (quizActiveControlsEl) quizActiveControlsEl.classList.add('hidden');
  renderSessionSummaryCard();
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
  restoreQuizVisualState();
  isRevealed = false;
  if (revealBtn) revealBtn.disabled = false;
  if (nextQuestionBtn) nextQuestionBtn.classList.add('hidden');
  if (quizRevealedCardEl) {
    quizRevealedCardEl.classList.add('hidden');
    quizRevealedCardEl.innerHTML = '';
  }

  let pool = getQuizItemsForGenre(quizGenre);
  if (reviewMissedOnly) {
    pool = pool.filter((item) => Boolean(missedItems[item.id]));
  }
  if (flaggedOnlyMode) {
    pool = pool.filter((item) => Boolean(flaggedItems[item.key] || flaggedItems[item.id]));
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
    return;
  }
  const pct = Math.round((score / answered) * 100);
  const missLabel = wrongAttempts === 1 ? '1 miss' : `${wrongAttempts} misses`;
  scoreEl.textContent = `${score} / ${answered} (${pct}%) · ${missLabel}`;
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
    handleCorrect(`Correct! (${getDisplayNameForItem(targetItem)})`, 'correct', 650);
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
      handleCorrect(`Close enough! Exact spelling: ${bestSpelling}`, 'close', 1150);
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
  if (activeDeviceLayout === 'desktop' || appMode !== 'explore') {
    floatingInfoSheet.classList.add('hidden');
    return;
  }
  if (resetExpanded) {
    setFloatingInfoExpanded(false);
  }
  floatingInfoSheet.classList.remove('hidden');
}

function hideFloatingInfoSheet() {
  if (!floatingInfoSheet) return;
  floatingInfoSheet.classList.add('hidden');
  setFloatingInfoExpanded(false);
}

function mountExploreCardForLayout(layout) {
  if (!exploreCard || !explorePanel) return;
  if (layout === 'desktop') {
    if (exploreCard.parentElement !== explorePanel) {
      explorePanel.appendChild(exploreCard);
    }
    hideFloatingInfoSheet();
  } else if (floatingInfoBody) {
    if (exploreCard.parentElement !== floatingInfoBody) {
      floatingInfoBody.appendChild(exploreCard);
    }
    if (appMode === 'explore' && !exploreCard.classList.contains('hidden')) {
      showFloatingInfoSheet({ resetExpanded: false });
    } else {
      hideFloatingInfoSheet();
    }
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
    hideFloatingInfoSheet();
  });
}

function resizeViewport() {
  const w = Math.max(1, viewport.clientWidth);
  const h = Math.max(1, viewport.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
}

function setSidebarCollapsed(collapsed) {
  document.body.classList.toggle('sidebar-collapsed', collapsed);
  if (sidebarToggleBtn) {
    sidebarToggleBtn.textContent = collapsed ? '☰ Controls' : '✕ Controls';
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

window.addEventListener('resize', () => {
  if (uiLayoutPreference === 'auto') {
    applyLayoutMode('auto', { persist: false });
  } else {
    resizeViewport();
  }
});

function animate() {
  requestAnimationFrame(animate);

  if (targetLerpGoal) {
    controls.target.lerp(targetLerpGoal, 0.14);
    if (controls.target.distanceTo(targetLerpGoal) < 0.002) {
      controls.target.copy(targetLerpGoal);
      targetLerpGoal = null;
    }
  }

  if (cameraLerpGoal) {
    camera.position.lerp(cameraLerpGoal, 0.12);
    if (camera.position.distanceTo(cameraLerpGoal) < 0.005) {
      camera.position.copy(cameraLerpGoal);
      cameraLerpGoal = null;
    }
  }

  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}
animate();

// Init
applyTheme(currentTheme, { persist: false });
applyLanguageUI();
updateRegionButtonsUI();
applyBoneOpacityUI();
applyQuizSubmodeUI();
updateReviewMissedUI();
updateFlaggedUI();
renderLayersPanel();
fetch('./parts.json')
  .then((res) => (res.ok ? res.json() : {}))
  .catch(() => ({}))
  .then((legacyData) => {
    legacyReferenceIndex = buildLegacyReferenceIndex(legacyData);
    return loadGLBHeadNeck();
  })
  .catch((err) => {
    console.error('Failed to initialize head & neck model:', err);
    loadingStatusEl.textContent = 'Failed to load head & neck model.';
    loadingStatusEl.classList.remove('hidden');
    loadingStatusEl.classList.add('wrong');
  });
