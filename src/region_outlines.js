/**
 * src/region_outlines.js — Explicit & auto-computed anatomical surgical region outline builders.
 * Uses module-level scratch Box3 instances to reduce GC churn.
 * Zero circular imports; loaded natively as an ES module.
 */
import * as THREE from 'three';

const _outlineBoxTmp = new THREE.Box3();
const _outlineBoxTmp2 = new THREE.Box3();

let _ctx = {};
export function setRegionOutlineContext(ctx) { _ctx = ctx || {}; }

export function buildExplicitRegionOutlinePoints(regionId, side, ctx = {}) {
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
        (ctx.meshMap || _ctx.meshMap).forEach((mesh, key) => {
          const en0 = (ctx.partsData || _ctx.partsData)[key]?.answers?.en?.[0] || key;
          if (!rx.test(key) && !rx.test(en0)) return;
          if (!(ctx.matchesSurgicalSide || _ctx.matchesSurgicalSide)(en0, key, side)) return;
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
        (ctx.meshMap || _ctx.meshMap).forEach((mesh, key) => {
          const en0 = (ctx.partsData || _ctx.partsData)[key]?.answers?.en?.[0] || key;
          if (!/\bhumerus\b/i.test(key) && !/\bhumerus\b/i.test(en0)) return;
          if (!(ctx.matchesSurgicalSide || _ctx.matchesSurgicalSide)(en0, key, side)) return;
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

export function buildAutoRegionOutlinePoints(regionObj, side, ctx = {}) {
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
    (ctx.meshMap || _ctx.meshMap).forEach((mesh, key) => {
      const en0 = (ctx.partsData || _ctx.partsData)[key]?.answers?.en?.[0] || key;
      if (excludePleuralOutlineRx.test(key) || excludePleuralOutlineRx.test(en0)) return;
      if (!includeLungPleuraRx.test(key) && !includeLungPleuraRx.test(en0)) return;
      const isBilateralPleura = /\bpleura\b/i.test(`${en0} ${key}`) && !/\b(left|right)\b/i.test(`${en0} ${key}`);
      if (!isBilateralPleura && !(ctx.matchesSurgicalSide || _ctx.matchesSurgicalSide)(en0, key, side)) return;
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
    (ctx.meshMap || _ctx.meshMap).forEach((mesh, key) => {
      if (!(ctx.activeSurgicalRegionKeys || _ctx.activeSurgicalRegionKeys).has(key)) return;
      if ((ctx.activeSurgicalRegionBoneKeys || _ctx.activeSurgicalRegionBoneKeys).has(key)) return;
      const en0 = (ctx.partsData || _ctx.partsData)[key]?.answers?.en?.[0] || key;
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
  (ctx.meshMap || _ctx.meshMap).forEach((mesh, key) => {
    if (!(ctx.activeSurgicalRegionKeys || _ctx.activeSurgicalRegionKeys).has(key)) return;
    if ((ctx.activeSurgicalRegionBoneKeys || _ctx.activeSurgicalRegionBoneKeys).has(key)) return;
    const en0 = (ctx.partsData || _ctx.partsData)[key]?.answers?.en?.[0] || key;
    if (!(ctx.matchesSurgicalSide || _ctx.matchesSurgicalSide)(en0, key, side)) return;
    if (isForearm && (excludeLongForearmRx.test(key) || excludeLongForearmRx.test(en0))) return;
    if (isLowerClamped && (excludeLowerExtraRx.test(key) || excludeLowerExtraRx.test(en0))) return;
    candidates.push(mesh);
  });
  if (candidates.length === 0) {
    (ctx.meshMap || _ctx.meshMap).forEach((mesh, key) => {
      if (!(ctx.activeSurgicalRegionKeys || _ctx.activeSurgicalRegionKeys).has(key)) return;
      const en0 = (ctx.partsData || _ctx.partsData)[key]?.answers?.en?.[0] || key;
      if (!(ctx.matchesSurgicalSide || _ctx.matchesSurgicalSide)(en0, key, side)) return;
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

