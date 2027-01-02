/**
 * src/scene_focus.js — Material pooling/cloning, mesh visual state resolution,
 * camera focus/glide/reset, pulse highlight, quiz ghosting, explore refresh,
 * and hover clearing extracted verbatim from app.js (zero behavior changes).
 */
export function initSceneFocus(ctx) {
  const {
    THREE,
    camera,
    controls,
    meshMap,
    getPartsData,
    getSceneWorldBounds,
    BONE_GHOST_MATERIAL_POOL,
    getBaseColor,
    DEFAULT_TARGET,
    DEFAULT_CAMERA_POS,
    getBudgetedGhostMatRef,
    setBudgetedGhostMatRef,
    getVisualState,
    setHoverState,
    setCameraLerpGoals,
    clearCamTransition,
    startSmoothCameraFocus,
    glideCameraTo,
    requestRender,
    invalidateShadowMap,
    getActiveRegionsWorldBounds,
    setMeshState,
    applyHoverTintOnTop,
    isWindowActive,
    resolveWindowTargetState,
    resolveBaseModeVisualState,
    clearBudgetedContextWindow,
    ensureTempGhostBody,
    getTempGhostBodyGroup,
    getTempCourseOverlayGroup,
    updateFloatingShowAllPill,
    clearSurgicalClipPlanes,
    applySurgicalClipPlanes,
    getCourseCranialNerveFamily,
    applyBudgetedContextWindow,
    isKeyPermittedByActiveRegion,
    setNeedsRender
  } = ctx;

  function getPooledGhostBoneMaterial(mesh, opacity) {
    const baseColor = mesh?.userData?.baseColor ?? getBaseColor();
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
    const budgetedGhostMat = getBudgetedGhostMatRef();
    if (budgetedGhostMat && mesh.material === budgetedGhostMat) return null;
    if (!mesh.userData) mesh.userData = {};
    if (!mesh.userData.isClonedMat || mesh.material.userData?.__isSharedBaseMat) {
      const src = (fromBase && mesh.userData.baseMaterial) ? mesh.userData.baseMaterial : mesh.material;
      const cloned = src.clone();
      cloned.userData = { ...(src.userData || {}), __isSharedBaseMat: false, __isSharedGhostBoneMat: false };
      mesh.material = cloned;
      mesh.userData.isClonedMat = true;
      if (typeof window !== 'undefined' && window.__hoverDiag && window.__hoverDiagState) {
        window.__hoverDiagState.materialSwaps++;
      }
    }
    return mesh.material;
  }

  function releaseClonedMaterial(mesh, targetSharedMat = mesh?.userData?.baseMaterial) {
    if (!mesh || !targetSharedMat) return;
    const budgetedGhostMat = getBudgetedGhostMatRef();
    const oldMat = mesh.material;
    if (oldMat !== targetSharedMat) {
      mesh.material = targetSharedMat;
      if (typeof window !== 'undefined' && window.__hoverDiag && window.__hoverDiagState) {
        window.__hoverDiagState.materialSwaps++;
      }
      if (mesh.userData) mesh.userData.isClonedMat = false;
      if (oldMat && !oldMat.userData?.__isSharedBaseMat && !oldMat.userData?.__isSharedStateMat && oldMat !== budgetedGhostMat && typeof oldMat.dispose === 'function') {
        oldMat.dispose();
      }
    } else if (mesh.userData) {
      mesh.userData.isClonedMat = false;
    }
  }

  function applyMeshVisualState(mesh) {
    if (!mesh || mesh.userData?.isGhostShellMesh) return;
    const key = mesh.name || '';
    const st = getVisualState();

    // 1. User-hidden always wins
    if (st.hiddenByUserSet.has(mesh) || (key && st.hiddenKeys.has(key))) {
      mesh.visible = false;
      releaseClonedMaterial(mesh);
      return;
    }

    // 1b. Multi-Select ghosted structures ALWAYS stay ghosted across hover / clearHover
    if (key && st.multiSelectGhostedKeys && st.multiSelectGhostedKeys.has(key)) {
      mesh.visible = true;
      setMeshState(mesh, 'ghost');
      if (st.hoveredMesh === mesh || st.hoveredKey === key) applyHoverTintOnTop(mesh);
      return;
    }

    // 1c. Multi-Select color-tagged structures retain their distinct amber tag tint across hover / orbit
    if (key && st.multiSelectTaggedKeys && st.multiSelectTaggedKeys.has(key)) {
      mesh.visible = true;
      const mat = ensureClonedMaterial(mesh, { fromBase: true });
      if (mat && mat.emissive) {
        const shaderChanged = mat.transparent !== false || mat.depthWrite !== true;
        mat.transparent = false;
        mat.opacity = 1;
        mat.depthWrite = true;
        if (shaderChanged) mat.needsUpdate = true;
        mat.emissive.setHex(0xf59e0b);
        mat.emissiveIntensity = (st.hoveredMesh === mesh || st.hoveredKey === key) ? 0.85 : 0.62;
      }
      return;
    }

    // 2. Active pulse highlight (opaque & glowing, never hides neighbors)
    if (key && st.pulseHighlightKeys.has(key)) {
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

    const isHovered = st.hoveredMesh === mesh || (key && st.hoveredKey === key);

    // 3. Active Context Window (Open Window)
    if (isWindowActive()) {
      if (key && st.budgetedContextActiveKeys.has(key)) {
        mesh.visible = false;
        releaseClonedMaterial(mesh);
        return;
      }
      if (key && st.budgetedContextFadedKeys.has(key)) {
        mesh.visible = true;
        setMeshState(mesh, 'quiz-ghost');
        if (isHovered) applyHoverTintOnTop(mesh);
        return;
      }
      if (key && st.budgetedContextTargetKeys.has(key)) {
        mesh.visible = true;
        mesh.renderOrder = 10;
        const ts = resolveWindowTargetState(key);
        setMeshState(mesh, ts.state, ts.customStyle, { forceOpaque: true });
        if (isHovered) applyHoverTintOnTop(mesh);
        return;
      }
    }

    // 5. Default / active mode layer state
    const resolved = resolveBaseModeVisualState(mesh, key);
    if (!resolved.visible) {
      mesh.visible = false;
      releaseClonedMaterial(mesh);
      return;
    }
    mesh.visible = true;
    // Avoid double material swap (state -> base -> hover-tint) when hovering standard base meshes
    if (isHovered && resolved.state === 'base') {
      setMeshState(mesh, 'hover');
      return;
    }
    setMeshState(mesh, resolved.state, resolved.customStyle);

    // Subtle hover tint layered on top of non-base states (ghost/semi/isolated/highlight)
    if (isHovered) {
      applyHoverTintOnTop(mesh);
    }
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
    const sceneWorldBounds = getSceneWorldBounds();
    const bodyCenter = (sceneWorldBounds && !sceneWorldBounds.isEmpty())
      ? sceneWorldBounds.getCenter(new THREE.Vector3())
      : new THREE.Vector3(0, center.y, 0);
    const outDir = new THREE.Vector3(center.x - bodyCenter.x, 0, center.z - bodyCenter.z);
    if (outDir.lengthSq() < 0.0008) {
      outDir.set(0, 0, 1);
    } else {
      outDir.normalize();
      outDir.z += 0.35;
      outDir.normalize();
    }
    outDir.y = 0.16;
    outDir.normalize();

    setCameraLerpGoals(center.clone(), center.clone().addScaledVector(outDir, dist));
    clearCamTransition();
    requestRender();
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
      const padFactor = 1.18;
      // Use a small 0.25m floor (not 1.0m) so Head & Neck (~0.3m tall) isn't pulled 2x too far back
      const dist = Math.max(distV, distH, 0.25) * padFactor + (size.z * 0.5);
      const dir = DEFAULT_CAMERA_POS.clone().sub(DEFAULT_TARGET).normalize();
      nextTarget = center;
      nextCamPos = center.clone().addScaledVector(dir, dist);
      if (typeof window !== 'undefined') {
        const fitInfo = {
          min: [Number(box.min.x.toFixed(3)), Number(box.min.y.toFixed(3)), Number(box.min.z.toFixed(3))],
          max: [Number(box.max.x.toFixed(3)), Number(box.max.y.toFixed(3)), Number(box.max.z.toFixed(3))],
          size: [Number(size.x.toFixed(3)), Number(size.y.toFixed(3)), Number(size.z.toFixed(3))],
          fov: camera.fov,
          aspect: Number((camera.aspect || 1).toFixed(3)),
          distV: Number(distV.toFixed(3)),
          distH: Number(distH.toFixed(3)),
          padFactor,
          dist: Number(dist.toFixed(3)),
          target: [Number(nextTarget.x.toFixed(3)), Number(nextTarget.y.toFixed(3)), Number(nextTarget.z.toFixed(3))],
          camPos: [Number(nextCamPos.x.toFixed(3)), Number(nextCamPos.y.toFixed(3)), Number(nextCamPos.z.toFixed(3))]
        };
        window.__lastOverviewFit = fitInfo;
        if (window.__hoverDiag) console.log('[OverviewFit]', fitInfo);
      }
    }
    if (immediate) {
      clearCamTransition();
      setCameraLerpGoals(null, null);
      controls.target.copy(nextTarget);
      camera.position.copy(nextCamPos);
      controls.update();
    } else {
      startSmoothCameraFocus(nextTarget, nextCamPos, 400);
    }
  }

  function getBudgetedGhostMaterial() {
    let mat = getBudgetedGhostMatRef();
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.04,
        depthWrite: false,
        side: THREE.FrontSide
      });
      setBudgetedGhostMatRef(mat);
    }
    return mat;
  }

  let _windowPulseRafId = 0;
  let _windowPulseTarget = null; // { key, mesh }
  let _pendingGhostRefresh = false;
  let _activeQuizGhostMode = null; // 'ghostboy' | 'hd' | null

  function syncHighlightButtonUI() {
    const st = getVisualState();
    const btns = document.querySelectorAll('.highlight-btn');
    const activeKey = _windowPulseTarget ? _windowPulseTarget.key : null;
    btns.forEach((btn) => {
      const btnKey = btn.dataset.key || st.selectedExploreKey || '';
      const isActive = Boolean(activeKey && btnKey && activeKey === btnKey);
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  let _pulseOccludedRestore = [];

  function _restorePulseMaterial(mesh) {
    if (!mesh) return;
    if (mesh.userData?._pulseOrigMaterial) {
      try { mesh.material?.dispose?.(); } catch (_) {}
      mesh.material = mesh.userData._pulseOrigMaterial;
      delete mesh.userData._pulseOrigMaterial;
    }
    if (mesh.userData?._pulseOrigRenderOrder !== undefined) {
      mesh.renderOrder = mesh.userData._pulseOrigRenderOrder;
      delete mesh.userData._pulseOrigRenderOrder;
    }
  }

  function _restorePulseOccluded() {
    if (!_pulseOccludedRestore.length) return;
    const toRestore = _pulseOccludedRestore;
    _pulseOccludedRestore = [];
    toRestore.forEach((rec) => {
      if (!rec || !rec.mesh) return;
      const m = rec.mesh;
      if (rec.origMaterial) {
        try { m.material?.dispose?.(); } catch (_) {}
        m.material = rec.origMaterial;
      }
      if (rec.origRenderOrder !== undefined) {
        m.renderOrder = rec.origRenderOrder;
      }
    });
  }

  function stopHighlightPulse() {
    const st = getVisualState();
    if (_windowPulseRafId) {
      cancelAnimationFrame(_windowPulseRafId);
      _windowPulseRafId = 0;
    }
    if (_windowPulseTarget) {
      const { key: pKey, requestedKey, mesh } = _windowPulseTarget;
      _windowPulseTarget = null;
      if (pKey) st.pulseHighlightKeys.delete(pKey);
      if (requestedKey) st.pulseHighlightKeys.delete(requestedKey);
      if (mesh) {
        _restorePulseMaterial(mesh);
        if (mesh.userData?.isTempOverlayMesh && mesh.material?.emissive) {
          if (mesh.userData._tempOrigEmissiveHex !== undefined) {
            mesh.material.emissive.setHex(mesh.userData._tempOrigEmissiveHex);
          }
          if (mesh.userData._tempOrigEmissiveIntensity !== undefined) {
            mesh.material.emissiveIntensity = mesh.userData._tempOrigEmissiveIntensity;
          }
        } else {
          applyMeshVisualState(mesh);
        }
      }
      _restorePulseOccluded();
      syncHighlightButtonUI();
      requestRender();
    } else if (st.pulseHighlightKeys.size > 0) {
      const keys = Array.from(st.pulseHighlightKeys);
      st.pulseHighlightKeys.clear();
      keys.forEach((k) => {
        const m = meshMap.get(k);
        if (m) {
          _restorePulseMaterial(m);
          if (!m.userData?.isTempOverlayMesh) applyMeshVisualState(m);
        }
      });
      _restorePulseOccluded();
      syncHighlightButtonUI();
      requestRender();
    }
  }

  function stopOpenWindowPulse() {
    stopHighlightPulse();
  }

  function _normMatchKey(raw) {
    return String(raw || '').replace(/\.(l|r)$/i, '').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();
  }

  function _resolveHighlightTarget(meshKey, fallbackMesh = null) {
    if (fallbackMesh) return { key: meshKey, mesh: fallbackMesh };
    if (!meshKey) return { key: null, mesh: null };
    const direct = meshMap.get(meshKey);
    if (direct) return { key: meshKey, mesh: direct };

    // Fallback: .l/.r variants, case/whitespace normalization, and alias matching
    const base = String(meshKey).trim();
    const candidates = [
      base.replace(/\.(l|r)$/i, ''),
      `${base.replace(/\.(l|r)$/i, '')}.l`,
      `${base.replace(/\.(l|r)$/i, '')}.r`,
      base.toLowerCase(),
      base.replace(/\s+/g, ' ')
    ];
    for (const c of candidates) {
      if (meshMap.has(c)) return { key: c, mesh: meshMap.get(c) };
    }

    const normTarget = _normMatchKey(meshKey);
    const partsData = getPartsData() || {};
    const aliasSet = new Set();
    if (normTarget) aliasSet.add(normTarget);
    const entry = partsData[meshKey];
    if (entry?.answers) {
      ['en', 'la'].forEach((lang) => {
        (entry.answers[lang] || []).forEach((a) => {
          const na = _normMatchKey(a);
          if (na) aliasSet.add(na);
        });
      });
    }
    if (aliasSet.size > 0) {
      for (const [k, m] of meshMap.entries()) {
        const nk = _normMatchKey(k);
        if (nk && aliasSet.has(nk)) return { key: k, mesh: m };
        const ke = partsData[k];
        if (ke?.answers) {
          const hitAlias = ['en', 'la'].some((lang) =>
            (ke.answers[lang] || []).some((a) => aliasSet.has(_normMatchKey(a)))
          );
          if (hitAlias) return { key: k, mesh: m };
        }
      }
    }

    const ovMesh = _resolveTempOverlayMesh(meshKey);
    if (ovMesh) return { key: meshKey, mesh: ovMesh };
    return { key: meshKey, mesh: null };
  }

  function _resolveTempOverlayMesh(meshKey) {
    const ov = typeof getTempCourseOverlayGroup === 'function' ? getTempCourseOverlayGroup() : null;
    if (!ov || !ov.parent || !ov.children.length) return null;
    const normKey = String(meshKey || '').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();
    return ov.children.find((c) => {
      if (!c || !c.isMesh || c.userData?.isGhostShellMesh) return false;
      if (c.name === meshKey) return true;
      const normName = String(c.name || '').replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase();
      return Boolean(normKey && normName && normName === normKey);
    }) || ov.children.find((c) => c && c.isMesh && !c.userData?.isGhostShellMesh) || null;
  }

  function pulseHighlightMesh(meshKey, durationMs = 4000, fallbackMesh = null) {
    stopHighlightPulse();
    const resolved = _resolveHighlightTarget(meshKey, fallbackMesh);
    const matchedKey = resolved.key || meshKey;
    const mesh = resolved.mesh;
    const budgetedGhostMat = getBudgetedGhostMatRef();
    if (!mesh || !mesh.material) {
      console.warn('[Highlight] No matching mesh found for:', meshKey);
      syncHighlightButtonUI();
      return { ok: false, key: matchedKey, mesh: null };
    }
    if (budgetedGhostMat && mesh.material === budgetedGhostMat) {
      console.warn('[Highlight] Matched mesh is currently using ghost shell material:', matchedKey);
      syncHighlightButtonUI();
      return { ok: false, key: matchedKey, mesh: null };
    }
    const isTemp = Boolean(mesh.userData?.isTempOverlayMesh);
    const partsData = getPartsData() || {};
    const sysId = mesh.userData?.system || partsData[matchedKey]?.system || '';
    const isNerve = sysId === 'nerve' || /\bnerv|\bn\./i.test(String(matchedKey || ''));

    // Clone per-instance material so pulsing never mutates shared materials or silently fails without emissive
    if (!isTemp) {
      mesh.userData._pulseOrigMaterial = mesh.material;
      mesh.userData._pulseOrigRenderOrder = mesh.renderOrder;
      if (mesh.material.emissive && typeof mesh.material.clone === 'function') {
        mesh.material = mesh.material.clone();
      } else {
        const baseColor = mesh.material.color ? mesh.material.color.clone() : new THREE.Color(0x38bdf8);
        mesh.material = new THREE.MeshStandardMaterial({
          color: baseColor,
          emissive: new THREE.Color(0x00f5ff),
          emissiveIntensity: 0.9,
          roughness: 0.35,
          metalness: 0.05
        });
      }
      if (isNerve) {
        mesh.renderOrder = 200;
        // Lightweight temporary opacity fade on non-target/occluding tissues (never touches HD Ghost / quizGhostKeys)
        meshMap.forEach((om, ok) => {
          if (!om || om === mesh || ok === matchedKey) return;
          const osys = om.userData?.system || partsData[ok]?.system || '';
          if ((osys === 'muscle' || osys === 'vessel' || osys === 'bone') && om.visible && om.material && typeof om.material.clone === 'function' && !om.userData?._pulseOrigMaterial) {
            const origMat = om.material;
            const origRO = om.renderOrder;
            const fadeMat = origMat.clone();
            fadeMat.transparent = true;
            fadeMat.opacity = Math.min(origMat.opacity ?? 1, osys === 'bone' ? 0.25 : 0.16);
            fadeMat.depthWrite = false;
            fadeMat.needsUpdate = true;
            om.material = fadeMat;
            _pulseOccludedRestore.push({ mesh: om, origMaterial: origMat, origRenderOrder: origRO });
          }
        });
      }
    } else if (mesh.material?.emissive) {
      if (mesh.userData._tempOrigEmissiveHex === undefined) {
        mesh.userData._tempOrigEmissiveHex = mesh.material.emissive.getHex();
        mesh.userData._tempOrigEmissiveIntensity = mesh.material.emissiveIntensity;
      }
      mesh.visible = true;
    }

    const st = getVisualState();
    st.pulseHighlightKeys.add(matchedKey);
    if (meshKey && meshKey !== matchedKey) st.pulseHighlightKeys.add(meshKey);
    _windowPulseTarget = { key: matchedKey, requestedKey: meshKey, mesh };
    if (isNerve) {
      console.log(`[Highlight] Nerve match OK: requested="${meshKey}" matched="${matchedKey}"`);
    }
    mesh.visible = true;
    syncHighlightButtonUI();
    const startMs = performance.now();
    const dur = Math.max(250, Number(durationMs) || 4000);
    const glowHex = isNerve ? 0x00f5ff : 0x38bdf8;
    const tick = (now) => {
      const elapsed = now - startMs;
      const cur = getVisualState();
      const isQuiz = cur.appMode === 'quiz' && (cur.quizSessionActive || Boolean(cur.activeExtraQuizMode));
      const activeKey = isQuiz
        ? (cur.targetKey ? cur.targetKey : (cur.currentExtraQuestion?.key ?? null))
        : (cur.selectedExploreKey ?? null);
      const targetChanged = Boolean(
        activeKey &&
        activeKey !== matchedKey &&
        activeKey !== meshKey &&
        _normMatchKey(activeKey) !== _normMatchKey(matchedKey)
      );
      if (!_windowPulseTarget || _windowPulseTarget.mesh !== mesh || targetChanged || elapsed >= dur) {
        stopHighlightPulse();
        return;
      }
      const t = elapsed / dur;
      const wave = 0.5 + 0.5 * Math.sin(elapsed * 0.0085);
      const fade = isNerve ? Math.max(0.35, 1 - t * t * 0.65) : (1 - t * t);
      if (mesh.material && mesh.material.emissive) {
        mesh.material.emissive.setHex(glowHex);
        mesh.material.emissiveIntensity = (isNerve ? (0.65 + wave * 0.95) : (0.28 + wave * 0.72)) * fade;
      }
      requestRender();
      _windowPulseRafId = requestAnimationFrame(tick);
    };
    _windowPulseRafId = requestAnimationFrame(tick);
    return { ok: true, key: matchedKey, mesh };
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

  function hasLightGhostShellActive() {
    const gg = getTempGhostBodyGroup();
    return Boolean(
      gg &&
      gg.visible &&
      gg.children.some((c) => c.userData?.isGhostShellMesh)
    );
  }

  function _applyHdQuizGhostFallback(targetSet, hideNonTarget = false) {
    const st = getVisualState();
    _activeQuizGhostMode = 'hd';
    st.quizGhostKeys.clear();
    st.quizTempHiddenKeys.clear();
    meshMap.forEach((_, k) => {
      if (!targetSet.has(k)) {
        if (hideNonTarget) st.quizTempHiddenKeys.add(k);
        else st.quizGhostKeys.add(k);
      }
    });
    meshMap.forEach((m) => applyMeshVisualState(m));
    requestRender();
  }

  function applyQuizGhost(targetKeys, { hideNonTarget = false, allowExplore = false } = {}) {
    const st = getVisualState();
    const partsData = getPartsData();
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

    if (hideNonTarget) {
      _activeQuizGhostMode = 'isolated';
      st.quizGhostKeys.clear();
      st.quizTempHiddenKeys.clear();
      meshMap.forEach((_, k) => {
        if (!targetSet.has(k)) st.quizTempHiddenKeys.add(k);
      });
      meshMap.forEach((m) => applyMeshVisualState(m));
      requestRender();
      return;
    }

    if (typeof ensureTempGhostBody === 'function' && !st.abdomenGridActive) {
      try {
        const ghostPromise = ensureTempGhostBody();
        if (ghostPromise && typeof ghostPromise.then === 'function') {
          ghostPromise
            .then((gg) => {
              const cur = getVisualState();
              if (!allowExplore && !cur.quizSessionActive && !cur.activeExtraQuizMode) return;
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
              cur.quizGhostKeys.clear();
              cur.quizTempHiddenKeys.clear();
              meshMap.forEach((_, k) => {
                if (!targetSet.has(k)) cur.quizTempHiddenKeys.add(k);
              });
              meshMap.forEach((m) => applyMeshVisualState(m));
              requestRender();
            })
            .catch((err) => {
              console.warn('[QuizGhost] ghostboy failed; falling back to HD ghost', err);
              const cur = getVisualState();
              if (!allowExplore && !cur.quizSessionActive && !cur.activeExtraQuizMode) return;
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
    const st = getVisualState();
    st.quizGhostKeys.clear();
    st.quizTempHiddenKeys.clear();
    const gg = getTempGhostBodyGroup();
    if (_activeQuizGhostMode === 'ghostboy' && gg) {
      gg.visible = false;
    }
    _activeQuizGhostMode = null;
    meshMap.forEach((m) => applyMeshVisualState(m));
    requestRender();
  }

  function requestLightGhostShell() {
    const st = getVisualState();
    if (hasLightGhostShellActive() || _pendingGhostRefresh) return;
    if (st.abdomenGridActive) return;
    if (typeof ensureTempGhostBody !== 'function') return;
    _pendingGhostRefresh = true;
    ensureTempGhostBody()
      .then((gg) => {
        _pendingGhostRefresh = false;
        if (gg && !getVisualState().abdomenGridActive) {
          refreshExploreHighlights();
        }
      })
      .catch(() => { _pendingGhostRefresh = false; });
  }

  function ensureRegionGhostVisible() {
    const st = getVisualState();
    if (st.activeSurgicalRegionId && st.surgicalViewMode === 'fade') {
      requestLightGhostShell();
      const gg = getTempGhostBodyGroup();
      if (gg) {
        gg.visible = true;
        gg.traverse((c) => {
          if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = true;
        });
      }
    }
  }

  function refreshExploreHighlights() {
    invalidateShadowMap();
    requestRender();
    if (typeof updateFloatingShowAllPill === 'function') updateFloatingShowAllPill();
    const st = getVisualState();

    if (st.isolatedKeys.size > 0) {
      meshMap.forEach((mesh) => applyMeshVisualState(mesh));
      return;
    }

    if (st.isolatedKey && meshMap.has(st.isolatedKey)) {
      if (st.boneOpacity < 0.99) {
        requestLightGhostShell();
      }
      meshMap.forEach((mesh) => applyMeshVisualState(mesh));
      return;
    }

    if (st.fadeOthersKey) {
      clearBudgetedContextWindow({ skipRender: true });
      requestLightGhostShell();
      const ggFade = getTempGhostBodyGroup();
      if (ggFade && ggFade.children.some((c) => c.userData?.isGhostShellMesh)) {
        ggFade.visible = true;
        ggFade.traverse((c) => {
          if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = true;
        });
      }
      meshMap.forEach((mesh) => applyMeshVisualState(mesh));
      return;
    }

    const gg = getTempGhostBodyGroup();
    if (st.abdomenGridActive && gg) {
      gg.traverse((c) => {
        if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = false;
      });
    }

    if (
      st.abdomenGridActive &&
      st.activeAbdomenCellId &&
      st.activeAbdomenOrganKeys &&
      st.activeAbdomenWallKeys &&
      (st.activeAbdomenOrganKeys.size > 0 || st.activeAbdomenWallKeys.size > 0)
    ) {
      meshMap.forEach((mesh) => applyMeshVisualState(mesh));
      return;
    }

    const courseOverlay = getTempCourseOverlayGroup();
    if (courseOverlay && courseOverlay.children.length > 0) {
      if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
      meshMap.forEach((mesh) => applyMeshVisualState(mesh));
      return;
    }

    if (st.activeCourseTraceKey && st.activeCourseTraceKeys && st.activeCourseTraceKeys.size > 0) {
      if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
      clearBudgetedContextWindow({ skipRender: true });
      meshMap.forEach((mesh, key) => {
        if (st.activeCourseTraceKeys.has(key) && mesh.material) {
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

    if (st.activeSurgicalRegionKeys && st.activeSurgicalRegionId && st.activeSurgicalRegionKeys.size > 0) {
      if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();
      if (st.surgicalViewMode === 'fade') {
        const hasLightRegionGhost = Boolean(
          gg &&
          gg.visible &&
          gg.children.some((c) => c.userData?.isGhostShellMesh)
        );
        if (!hasLightRegionGhost) requestLightGhostShell();
      } else if (gg) {
        gg.visible = false;
      }
      meshMap.forEach((mesh) => applyMeshVisualState(mesh));
      if (st.surgicalViewMode !== 'normal' && typeof applySurgicalClipPlanes === 'function') {
        applySurgicalClipPlanes();
      }
      setNeedsRender(true);
      return;
    }

    if (typeof clearSurgicalClipPlanes === 'function') clearSurgicalClipPlanes();

    if (st.searchFocusState?.kind === 'pathway') {
      requestLightGhostShell();
      meshMap.forEach((mesh) => applyMeshVisualState(mesh));
      return;
    }

    if (st.searchFocusState && meshMap.has(st.searchFocusState.targetKey)) {
      const isCnTarget = Boolean(
        typeof getCourseCranialNerveFamily === 'function' &&
        getCourseCranialNerveFamily(st.searchFocusState.targetKey)
      );
      if (isCnTarget) {
        clearBudgetedContextWindow({ skipRender: true });
        requestLightGhostShell();
      } else {
        applyBudgetedContextWindow([st.searchFocusState.targetKey], null, { onlyIfOccluded: true });
      }
      meshMap.forEach((mesh) => applyMeshVisualState(mesh));
      return;
    }

    if (!st.budgetedContextLock) {
      clearBudgetedContextWindow({ skipRender: true });
    }

    if (
      gg &&
      !st.fadeOthersKey &&
      !st.isolatedKey &&
      !st.searchFocusState &&
      !st.activeCourseTraceKey &&
      !st.activeSurgicalRegionId &&
      !(courseOverlay && courseOverlay.children.length > 0)
    ) {
      gg.traverse((c) => {
        if (c.isMesh && c.userData?.isGhostShellMesh) c.visible = false;
      });
    } else {
      ensureRegionGhostVisible();
    }

    meshMap.forEach((mesh) => applyMeshVisualState(mesh));
  }

  function isSurgicalRegionGhostActive() {
    const st = getVisualState();
    return Boolean(
      typeof st.activeSurgicalRegionId === 'string' &&
      st.activeSurgicalRegionId &&
      typeof st.surgicalViewMode === 'string' &&
      st.surgicalViewMode !== 'normal'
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

  function clearHover({ skipRender = false } = {}) {
    const st = getVisualState();
    const prevMesh = st.hoveredMesh || (st.hoveredKey ? meshMap.get(st.hoveredKey) : null);
    const prevKey = prevMesh?.name || st.hoveredKey || '';
    setHoverState(null, null, null);
    if (prevMesh) {
      const blockedBySurgicalGhost = isSurgicalRegionGhostActive() && (!prevKey || !isKeyPermittedByActiveRegion(prevKey));
      if (!blockedBySurgicalGhost) {
        _applyHoverVisualStateChecked(prevMesh);
        if (!skipRender) requestRender();
      }
    }
  }

  return {
    getWindowPulseTarget: () => _windowPulseTarget,
    getPooledGhostBoneMaterial,
    ensureClonedMaterial,
    releaseClonedMaterial,
    applyMeshVisualState,
    focusCameraOnMeshes,
    resetCameraToOverview,
    getBudgetedGhostMaterial,
    syncHighlightButtonUI,
    stopHighlightPulse,
    stopOpenWindowPulse,
    pulseHighlightMesh,
    glideCameraToMesh,
    hasLightGhostShellActive,
    _applyHdQuizGhostFallback,
    applyQuizGhost,
    clearQuizGhost,
    requestLightGhostShell,
    ensureRegionGhostVisible,
    refreshExploreHighlights,
    isSurgicalRegionGhostActive,
    _applyHoverVisualStateChecked,
    clearHover
  };
}
