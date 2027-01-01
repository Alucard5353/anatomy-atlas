#!/usr/bin/env node
/**
 * One-shot offline baker for ./models/ghost_shell_merged.glb.
 *
 * Mirrors the exact filter, matrixWorld bake, determinant() < 0 winding flip,
 * and mergeGeometries() pipeline from ensureTempGhostBody() in app.js so the
 * browser can mount the merged silhouette in a single fetch with zero runtime merge.
 *
 * Usage:
 *   1. If ./models/ghost_body.glb is Draco-compressed, pre-decode it once:
 *      npx @gltf-transform/cli copy ./models/ghost_body.glb ./models/.ghost_body_decoded.glb
 *   2. Run:
 *      node scripts/bake_ghost_shell.mjs [input.glb] [output.glb]
 *   3. Optional: Draco-compress the baked output:
 *      npx @gltf-transform/cli draco ./models/ghost_shell_merged.glb ./models/ghost_shell_merged.glb
 *
 * Defaults:
 *   input:  ./models/ghost_body.glb
 *   output: ./models/ghost_shell_merged.glb
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { classifyZAnatomyNode } from '../src/zanatomy_loader.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const INPUT_PATH = path.resolve(ROOT, process.argv[2] || 'models/ghost_body.glb');
const OUTPUT_PATH = path.resolve(ROOT, process.argv[3] || 'models/ghost_shell_merged.glb');

const INDIVIDUAL_REGIONS = ['head_neck', 'torso', 'upper_limb', 'lower_limb'];
const GHOST_GLB_HELPER_RX = /(?:^|[\s_.-])(text|label|font|annotation|note|curve|arrow|line|plane|grid|ref|reference|box|cube|widget|pin|helper|frame|diagram|backdrop|background|cross\s*section|bezier|take\s*a\s*picture|how\s*to|movements?|directions?)(?:$|[\s_.-])|^\?/i;
const HELPER_NAME_RX = /(?:^|[\s_.-])(text|label|font|annotation|note|curve|arrow|line|plane|grid|ref|reference|box|cube|widget|pin|helper|frame|diagram|backdrop|background|cross\s*section|bezier|take\s*a\s*picture|how\s*to|movements?|directions?)(?:$|[\s_.-])|^\?|\.(g|t|st|j)$/i;

// Minimal browser-global polyfills required by GLTFLoader / GLTFExporter in Node
function installNodeGlobals() {
  if (typeof globalThis.self === 'undefined') {
    globalThis.self = globalThis;
  }
  if (typeof globalThis.FileReader === 'undefined') {
    globalThis.FileReader = class FileReader {
      constructor() {
        this.result = null;
        this.onloadend = null;
        this.onload = null;
        this.onerror = null;
      }
      async readAsArrayBuffer(blob) {
        try {
          this.result = await blob.arrayBuffer();
          this.onload?.({ target: this });
          this.onloadend?.({ target: this });
        } catch (err) {
          this.onerror?.(err);
        }
      }
      async readAsDataURL(blob) {
        try {
          const buf = Buffer.from(await blob.arrayBuffer());
          this.result = `data:${blob.type || 'application/octet-stream'};base64,${buf.toString('base64')}`;
          this.onload?.({ target: this });
          this.onloadend?.({ target: this });
        } catch (err) {
          this.onerror?.(err);
        }
      }
    };
  }
  if (typeof globalThis.document === 'undefined') {
    globalThis.document = {
      createElementNS: () => ({}),
      createElement: () => ({ getContext: () => null })
    };
  }
}

function getSystemsForNode(rawName, primarySystem) {
  return [primarySystem || 'organ'];
}

function isBlenderHelperMesh(obj) {
  if (!obj) return true;
  if (obj.isLine || obj.isLineSegments || obj.isPoints) return true;
  const name = String(obj.name || '').trim();
  return HELPER_NAME_RX.test(name);
}

async function parseGltfFromBuffer(buf) {
  const loader = new GLTFLoader();
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return new Promise((resolve, reject) => {
    loader.parse(ab, '', resolve, reject);
  });
}

async function exportGltfBinary(scene) {
  const exporter = new GLTFExporter();
  return new Promise((resolve, reject) => {
    exporter.parse(
      scene,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(Buffer.from(result));
        } else {
          reject(new Error('GLTFExporter did not return binary ArrayBuffer'));
        }
      },
      reject,
      { binary: true, onlyVisible: false }
    );
  });
}

async function main() {
  installNodeGlobals();

  if (!fs.existsSync(INPUT_PATH)) {
    throw new Error(`Input GLB not found: ${INPUT_PATH}`);
  }
  const inputBytes = fs.readFileSync(INPUT_PATH);
  let ghostGltf;
  try {
    ghostGltf = await parseGltfFromBuffer(inputBytes);
  } catch (err) {
    throw new Error(
      `Failed to parse ${INPUT_PATH} (${err?.message || err}). ` +
      `If it is Draco-compressed, decode it first with:\n` +
      `  npx @gltf-transform/cli copy "${INPUT_PATH}" "./models/.ghost_body_decoded.glb"\n` +
      `and re-run:\n` +
      `  node scripts/bake_ghost_shell.mjs "./models/.ghost_body_decoded.glb" "${OUTPUT_PATH}"`
    );
  }

  const keptGeos = [];
  let skippedHelpers = 0;
  const tmpBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();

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
    if (!obj || !obj.isMesh || !obj.geometry?.attributes?.position) return;
    const ancHasHelper = ancestors.some((a) => !String(a).endsWith('.g') && GHOST_GLB_HELPER_RX.test(String(a)));
    if (isBlenderHelperMesh(obj) || GHOST_GLB_HELPER_RX.test(rawName) || ancHasHelper) {
      skippedHelpers++;
      return;
    }
    if (obj.geometry.attributes.position.count < 3) {
      skippedHelpers++;
      return;
    }

    const geom = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    Object.keys(geom.attributes).forEach((attrName) => {
      if (attrName !== 'position' && attrName !== 'normal') {
        geom.deleteAttribute(attrName);
      }
    });
    if (!geom.attributes.normal) {
      geom.computeVertexNormals();
    }
    geom.applyMatrix4(obj.matrixWorld);

    geom.computeBoundingBox();
    if (!geom.boundingBox || geom.boundingBox.isEmpty()) {
      geom.dispose();
      skippedHelpers++;
      return;
    }
    tmpBox.copy(geom.boundingBox).getSize(tmpSize);
    const maxD = Math.max(tmpSize.x, tmpSize.y, tmpSize.z);
    const minD = Math.min(tmpSize.x, tmpSize.y, tmpSize.z);
    if ((maxD > 0.15 && minD / maxD < 0.02) || minD < 0.0015 || maxD < 0.008) {
      geom.dispose();
      skippedHelpers++;
      return;
    }

    // Flip triangle winding on negatively-scaled mirrored right-side instances so FrontSide renders cleanly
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

  const activeRegions = new Set(INDIVIDUAL_REGIONS);
  const activeSystemOverrides = new Set();
  const classifyDeps = { getSystemsForNode, activeRegions, activeSystemOverrides };

  if (gNodeObjs.length > 0) {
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
      const decision = classifyZAnatomyNode(rawName, ancestors, materialNames, primitiveModes, classifyDeps);
      if (!decision?.keep) {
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
      if (!obj?.isMesh) return;
      const ancestors = [];
      let p = obj.parent;
      while (p && p !== ghostGltf.scene) {
        if (p.name) ancestors.push(p.name);
        p = p.parent;
      }
      processGhostMesh(obj.name || '', ancestors, obj);
    });
  }

  if (keptGeos.length === 0) {
    throw new Error('No anatomical meshes survived filtering; aborting bake.');
  }

  const mergedGeo = keptGeos.length === 1 ? keptGeos[0] : mergeGeometries(keptGeos, false);
  if (keptGeos.length > 1) {
    keptGeos.forEach((g) => g.dispose());
  }
  if (!mergedGeo) {
    throw new Error('mergeGeometries() returned null.');
  }
  mergedGeo.computeBoundingBox();
  mergedGeo.computeBoundingSphere();

  const outScene = new THREE.Scene();
  const shellMat = new THREE.MeshBasicMaterial({
    color: 0x334155,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    side: THREE.FrontSide
  });
  const shellMesh = new THREE.Mesh(mergedGeo, shellMat);
  shellMesh.name = '__ghost_shell_merged__';
  outScene.add(shellMesh);

  const glbBytes = await exportGltfBinary(outScene);
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, glbBytes);
  mergedGeo.dispose();
  shellMat.dispose();

  const tris = Math.round((mergedGeo.attributes.position.count || 0) / 3);
  console.log('[bake_ghost_shell]', {
    input: INPUT_PATH,
    output: OUTPUT_PATH,
    keptParts: keptGeos.length,
    skippedHelpers,
    triangles: tris,
    bytes: glbBytes.length
  });
}

main().catch((err) => {
  console.error('[bake_ghost_shell] ERROR:', err.message || err);
  process.exit(1);
});
