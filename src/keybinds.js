/**
 * src/keybinds.js — Customizable keyboard shortcuts registry, persistence,
 * conflict detection, capture mode, and modal UI renderer.
 * Zero circular imports; loaded natively as ESM.
 */

export const KEYBINDS_STORAGE_KEY = 'anatomy_keybinds_v1';

export const KEYBIND_GROUPS = [
  {
    id: 'nav',
    title: 'Navigation & View',
    actions: [
      { id: 'resetView', label: 'Reset Camera & View', defaultKey: 'r' },
      { id: 'centerSelected', label: 'Center Selected Structure', defaultKey: 'c' },
      { id: 'ghostToggle', label: 'Ghost / Solid Bones', defaultKey: 'g' },
      { id: 'search', label: 'Search Structures', defaultKey: '/' }
    ]
  },
  {
    id: 'tools',
    title: 'Selection & Tools',
    actions: [
      { id: 'multiSelect', label: 'Toggle Multi-Select', defaultKey: 'm' },
      { id: 'isolate', label: 'Isolate Selected', defaultKey: 'i' },
      { id: 'fadeOthers', label: 'Fade Others', defaultKey: 'f' },
      { id: 'hideMode', label: 'Toggle Hide Mode', defaultKey: 'h' }
    ]
  },
  {
    id: 'quiz',
    title: 'Quiz & Blind-Pin',
    actions: [
      { id: 'toggleQuiz', label: 'Toggle Quiz Mode', defaultKey: 'q' },
      { id: 'revealAnswer', label: 'Reveal Answer / Shortcuts', defaultKey: '?' },
      { id: 'nextQuestion', label: 'Next Question (after answer)', defaultKey: 'enter' }
    ]
  },
  {
    id: 'sharing',
    title: 'Sharing',
    actions: [
      { id: 'copyViewLink', label: 'Copy View Link', defaultKey: 'l' },
      { id: 'copyBlindLink', label: 'Copy Blind-Pin Link', defaultKey: 'b' },
      { id: 'exportAnkiCsv', label: 'Export Anki CSV', defaultKey: 'e' }
    ]
  }
];

export const ALL_KEYBIND_ACTIONS = KEYBIND_GROUPS.flatMap((g) => g.actions);

export function getDefaultKeyMap() {
  const map = {};
  ALL_KEYBIND_ACTIONS.forEach((a) => {
    map[a.id] = a.defaultKey;
  });
  return map;
}

export function loadKeybinds() {
  const defaults = getDefaultKeyMap();
  try {
    const raw = localStorage.getItem(KEYBINDS_STORAGE_KEY);
    if (!raw) return { enabled: true, map: defaults };
    const parsed = JSON.parse(raw);
    const map = { ...defaults };
    if (parsed && typeof parsed.map === 'object' && parsed.map) {
      ALL_KEYBIND_ACTIONS.forEach((a) => {
        if (typeof parsed.map[a.id] === 'string' && parsed.map[a.id].trim()) {
          map[a.id] = parsed.map[a.id].trim().toLowerCase();
        }
      });
    }
    return {
      enabled: parsed?.enabled !== false,
      map
    };
  } catch {
    return { enabled: true, map: defaults };
  }
}

export function saveKeybinds(state) {
  try {
    localStorage.setItem(KEYBINDS_STORAGE_KEY, JSON.stringify({
      enabled: state.enabled !== false,
      map: state.map
    }));
  } catch {
    // Ignore storage errors on restricted origins
  }
}

export function normalizeKeyEvent(e) {
  if (!e || typeof e.key !== 'string') return null;
  if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') {
    return null;
  }
  if (e.key === ' ') return 'space';
  return e.key.toLowerCase();
}

export function formatKeyLabel(key) {
  if (!key) return 'Unbound';
  if (key === 'enter') return 'Enter';
  if (key === 'escape') return 'Esc';
  if (key === 'space') return 'Space';
  if (key === 'tab') return 'Tab';
  if (key.length === 1) return key.toUpperCase();
  return key.charAt(0).toUpperCase() + key.slice(1);
}

export function findConflicts(map, actionId, candidateKey) {
  const nk = String(candidateKey || '').toLowerCase();
  if (!nk) return [];
  return ALL_KEYBIND_ACTIONS.filter((a) => a.id !== actionId && String(map[a.id] || '').toLowerCase() === nk);
}

export function createKeybindManager({ onChange, showToast } = {}) {
  let state = loadKeybinds();
  let capturingActionId = null;
  let pendingConflict = null; // { actionId, newKey, conflictActionId }
  let modalEl = null;

  const notify = () => {
    saveKeybinds(state);
    if (typeof onChange === 'function') onChange(getSnapshot());
  };

  function getSnapshot() {
    return { enabled: state.enabled, map: { ...state.map } };
  }

  function matchesAction(actionId, e) {
    if (!state.enabled) return false;
    const bound = String(state.map[actionId] || '').toLowerCase();
    if (!bound) return false;
    const pressed = normalizeKeyEvent(e);
    return Boolean(pressed && pressed === bound);
  }

  function isCapturing() {
    return Boolean(capturingActionId);
  }

  function closeModal() {
    capturingActionId = null;
    pendingConflict = null;
    if (modalEl) modalEl.classList.add('hidden');
  }

  function renderModal() {
    if (!modalEl) {
      modalEl = document.createElement('div');
      modalEl.id = 'shortcuts-modal';
      modalEl.className = 'shortcuts-modal-backdrop hidden';
      modalEl.setAttribute('role', 'dialog');
      modalEl.setAttribute('aria-modal', 'true');
      modalEl.setAttribute('aria-label', 'Keyboard Shortcuts');
      modalEl.addEventListener('click', (e) => {
        if (e.target === modalEl) closeModal();
      });
      document.body.appendChild(modalEl);
    }

    modalEl.innerHTML = '';
    const card = document.createElement('div');
    card.className = 'shortcuts-modal-card';

    const header = document.createElement('div');
    header.className = 'shortcuts-modal-header';
    const title = document.createElement('span');
    title.textContent = 'Keyboard Shortcuts';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'floating-info-close';
    closeBtn.setAttribute('aria-label', 'Close shortcuts');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', closeModal);
    header.appendChild(title);
    header.appendChild(closeBtn);
    card.appendChild(header);

    const topBar = document.createElement('div');
    topBar.className = 'shortcuts-modal-topbar';

    const toggleLabel = document.createElement('label');
    toggleLabel.className = 'mirror-toggle';
    toggleLabel.style.margin = '0';
    const toggleCb = document.createElement('input');
    toggleCb.type = 'checkbox';
    toggleCb.checked = state.enabled;
    toggleCb.addEventListener('change', () => {
      state.enabled = toggleCb.checked;
      notify();
      if (typeof showToast === 'function') {
        showToast(state.enabled ? 'Keyboard shortcuts enabled' : 'Keyboard shortcuts disabled');
      }
    });
    const toggleText = document.createElement('span');
    toggleText.textContent = 'Keyboard Shortcuts Enabled';
    toggleLabel.appendChild(toggleCb);
    toggleLabel.appendChild(toggleText);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'mini-btn';
    resetBtn.textContent = 'Reset Defaults';
    resetBtn.addEventListener('click', () => {
      state = { enabled: true, map: getDefaultKeyMap() };
      capturingActionId = null;
      pendingConflict = null;
      notify();
      renderModal();
      if (typeof showToast === 'function') showToast('Shortcuts reset to defaults');
    });

    topBar.appendChild(toggleLabel);
    topBar.appendChild(resetBtn);
    card.appendChild(topBar);

    const hint = document.createElement('div');
    hint.className = 'shortcuts-modal-hint';
    hint.textContent = 'Click any key badge to rebind. Press Esc to cancel.';
    card.appendChild(hint);

    if (pendingConflict) {
      const targetAction = ALL_KEYBIND_ACTIONS.find((a) => a.id === pendingConflict.actionId);
      const otherAction = ALL_KEYBIND_ACTIONS.find((a) => a.id === pendingConflict.conflictActionId);
      const notice = document.createElement('div');
      notice.className = 'shortcuts-conflict-box';
      const msg = document.createElement('span');
      msg.textContent = `"${formatKeyLabel(pendingConflict.newKey)}" is already bound to "${otherAction?.label || pendingConflict.conflictActionId}".`;
      const actions = document.createElement('div');
      actions.className = 'shortcuts-conflict-actions';

      const swapBtn = document.createElement('button');
      swapBtn.type = 'button';
      swapBtn.className = 'mini-btn accent';
      swapBtn.textContent = 'Swap';
      swapBtn.addEventListener('click', () => {
        const oldKey = state.map[pendingConflict.actionId];
        state.map[pendingConflict.actionId] = pendingConflict.newKey;
        state.map[pendingConflict.conflictActionId] = oldKey;
        pendingConflict = null;
        notify();
        renderModal();
        if (typeof showToast === 'function') showToast(`Swapped key for ${targetAction?.label || 'action'}`);
      });

      const keepBtn = document.createElement('button');
      keepBtn.type = 'button';
      keepBtn.className = 'mini-btn';
      keepBtn.textContent = 'Keep Both';
      keepBtn.addEventListener('click', () => {
        state.map[pendingConflict.actionId] = pendingConflict.newKey;
        pendingConflict = null;
        notify();
        renderModal();
      });

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'mini-btn';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.addEventListener('click', () => {
        pendingConflict = null;
        renderModal();
      });

      actions.appendChild(swapBtn);
      actions.appendChild(keepBtn);
      actions.appendChild(cancelBtn);
      notice.appendChild(msg);
      notice.appendChild(actions);
      card.appendChild(notice);
    }

    const body = document.createElement('div');
    body.className = 'shortcuts-modal-body';
    KEYBIND_GROUPS.forEach((group) => {
      const grpTitle = document.createElement('div');
      grpTitle.className = 'shortcuts-group-title';
      grpTitle.textContent = group.title;
      body.appendChild(grpTitle);

      group.actions.forEach((action) => {
        const row = document.createElement('div');
        row.className = 'shortcuts-row';
        const label = document.createElement('span');
        label.textContent = action.label;

        const keyBtn = document.createElement('button');
        keyBtn.type = 'button';
        const isCap = capturingActionId === action.id;
        keyBtn.className = `shortcut-key-btn${isCap ? ' is-capturing' : ''}`;
        keyBtn.textContent = isCap ? 'Press a key…' : formatKeyLabel(state.map[action.id]);
        keyBtn.title = isCap ? 'Press any key (Esc to cancel)' : 'Click to rebind';
        keyBtn.addEventListener('click', () => {
          pendingConflict = null;
          capturingActionId = isCap ? null : action.id;
          renderModal();
        });

        row.appendChild(label);
        row.appendChild(keyBtn);
        body.appendChild(row);
      });
    });

    card.appendChild(body);
    modalEl.appendChild(card);
  }

  function openModal() {
    capturingActionId = null;
    pendingConflict = null;
    renderModal();
    modalEl.classList.remove('hidden');
  }

  function handleCaptureKeydown(e) {
    if (!capturingActionId) return false;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      capturingActionId = null;
      renderModal();
      return true;
    }
    const nk = normalizeKeyEvent(e);
    if (!nk) return true; // Ignore bare modifier keys
    if (e.ctrlKey || e.metaKey || e.altKey) return true;

    const targetId = capturingActionId;
    capturingActionId = null;
    const conflicts = findConflicts(state.map, targetId, nk);
    if (conflicts.length > 0) {
      pendingConflict = {
        actionId: targetId,
        newKey: nk,
        conflictActionId: conflicts[0].id
      };
      renderModal();
      return true;
    }
    state.map[targetId] = nk;
    notify();
    renderModal();
    if (typeof showToast === 'function') {
      const act = ALL_KEYBIND_ACTIONS.find((a) => a.id === targetId);
      showToast(`Bound "${act?.label || targetId}" to ${formatKeyLabel(nk)}`);
    }
    return true;
  }

  return {
    getSnapshot,
    matchesAction,
    isCapturing,
    isOpen: () => Boolean(modalEl && !modalEl.classList.contains('hidden')),
    openModal,
    closeModal,
    handleCaptureKeydown
  };
}
