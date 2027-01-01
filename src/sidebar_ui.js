/**
 * src/sidebar_ui.js — Centered floating bottom dock popover controller and
 * region selector button state sync extracted verbatim from app.js
 * (zero behavior changes).
 */
export function initSidebarUI(ctx) {
  const {
    INDIVIDUAL_REGIONS,
    REGION_LABELS,
    getState,
    setState,
    getDom,
    tUI,
    closeQuizSummaryModal,
    restoreQuizPanel,
    closeHudRegionMenu,
    setSidebarCollapsed,
    updateMultiSelectQuizBanner,
    scheduleCourseTraceOverlaySync,
    syncSurgicalRegionsBar
  } = ctx;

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
    const dom = getDom();
    while (_dockHostedEls.length > 0) {
      const el = _dockHostedEls.pop();
      const anchor = _dockSectionHomes.get(el);
      if (anchor && anchor.parentElement) {
        anchor.parentElement.insertBefore(el, anchor.nextSibling);
      } else if (dom.sidebarPanelEl) {
        dom.sidebarPanelEl.appendChild(el);
      }
    }
    if (dom.dockPopoverEl) dom.dockPopoverEl.classList.add('hidden');
    dom.mobilePillButtons.forEach((b) => b.classList.remove('active'));
    _activeDockTarget = null;
    scheduleCourseTraceOverlaySync();
  }

  function openDockPopover(targetSel, triggerBtn) {
    const dom = getDom();
    const st = getState();
    if (!dom.dockPopoverEl || !dom.dockPopoverBodyEl || !targetSel) return;
    if (targetSel === '#quiz-panel') {
      closeQuizSummaryModal();
      if (st.quizSessionActive) {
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
      dom.dockPopoverBodyEl.appendChild(el);
      _dockHostedEls.push(el);
    });
    if (!_dockHostedEls.length) return;
    const titleKey = triggerBtn?.dataset?.dockTitleI18n;
    if (dom.dockPopoverTitleEl) {
      dom.dockPopoverTitleEl.textContent = (titleKey ? tUI(titleKey) : null) || triggerBtn?.textContent?.trim() || 'Tools';
    }
    dom.dockPopoverEl.classList.remove('hidden');
    dom.mobilePillButtons.forEach((b) => b.classList.toggle('active', b === triggerBtn));
    _activeDockTarget = targetSel;
    if (targetSel === '#quiz-panel') {
      const qp = document.getElementById('quiz-panel');
      if (qp) qp.classList.remove('hidden');
      updateMultiSelectQuizBanner();
    }
    if (targetSel === '.search-box' && dom.searchInputEl) {
      requestAnimationFrame(() => dom.searchInputEl.focus({ preventScroll: true }));
    }
    scheduleCourseTraceOverlaySync();
  }

  function updateRegionButtonsUI() {
    const st = getState();
    const dom = getDom();
    const allActive = INDIVIDUAL_REGIONS.every((r) => st.activeRegions.has(r));
    setState({ activeRegion: allActive ? 'full_body' : (Array.from(st.activeRegions)[0] || 'head_neck') });
    dom.regionButtons.forEach((b) => {
      const r = b.dataset.region;
      const isActive = r === 'full_body' ? allActive : st.activeRegions.has(r);
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-pressed', String(isActive));
    });
    document.querySelectorAll('[data-hud-region]').forEach((b) => {
      const r = b.dataset.hudRegion;
      const isActive = r === 'full_body' ? allActive : st.activeRegions.has(r);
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
      } else if (st.activeRegions.size === 1) {
        const only = Array.from(st.activeRegions)[0];
        hudRegionLabelEl.textContent = tUI(regionKeyMap[only]) || REGION_LABELS[only] || 'Head & Neck';
      } else {
        hudRegionLabelEl.textContent = st.uiLang === 'ru'
          ? `${st.activeRegions.size} обл.`
          : st.uiLang === 'ar'
            ? `${st.activeRegions.size} مناطق`
            : `${st.activeRegions.size} Regions`;
      }
    }
    try {
      syncSurgicalRegionsBar();
    } catch (err) {
      console.warn('Regions bar sync skipped:', err);
    }
  }

  return {
    closeDockPopover,
    openDockPopover,
    updateRegionButtonsUI,
    getActiveDockTarget: () => _activeDockTarget,
    isDockPopoverOpen: () => Boolean(_activeDockTarget)
  };
}
