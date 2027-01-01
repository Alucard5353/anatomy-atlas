/**
 * scripts/bake_ghost_body.mjs
 *
 * Offline pre-bake helper & analyzer for ./models/ghost_body.glb -> ./models/ghost_body_merged.glb.
 * Inspects the GLB JSON chunk, counts helper/decal vs anatomical meshes, and prints the
 * exact offline Blender / glTF-Transform pipeline to merge all ghost-shell primitives into a
 * single zero-overdraw mesh for instant loading in app.js (ensureTempGhostBody).
 *
 * Usage:
 *   node scripts/bake_ghost_body.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const SRC_GLB = path.join(ROOT, 'models', 'ghost_body.glb');
const OUT_GLB = path.join(ROOT, 'models', 'ghost_body_merged.glb');

function readGlbJson(filePath) {
  const buf = fs.readFileSync(filePath);
  const magic = buf.readUInt32LE(0);
  if (magic !== 0x46546c67) throw new Error(`Invalid GLB header in ${filePath}`);
  const len = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8'));
}

function main() {
  if (!fs.existsSync(SRC_GLB)) {
    console.error(`Source ghost GLB not found: ${SRC_GLB}`);
    process.exit(1);
  }
  const gltf = readGlbJson(SRC_GLB);
  const nodes = gltf.nodes || [];
  const meshes = gltf.meshes || [];
  const helperRx = /(helper|decal|plane|arrow|text|label|curve|line|camera|light|empty|rig|armature|widget)/i;

  let totalMeshNodes = 0;
  let helperNodes = 0;
  let negativeScaleNodes = 0;
  for (const n of nodes) {
    if (n.mesh === undefined) continue;
    totalMeshNodes++;
    if (helperRx.test(n.name || '')) helperNodes++;
    if (Array.isArray(n.scale) && n.scale[0] * n.scale[1] * n.scale[2] < 0) negativeScaleNodes++;
  }

  console.log(`Source: ${path.relative(ROOT, SRC_GLB)} (${(fs.statSync(SRC_GLB).size / 1024 / 1024).toFixed(2)} MB)`);
  console.log(`  Total nodes:          ${nodes.length}`);
  console.log(`  Total meshes:         ${meshes.length}`);
  console.log(`  Mesh nodes:           ${totalMeshNodes}`);
  console.log(`  Helper/decal nodes:   ${helperNodes}`);
  console.log(`  Mirrored (neg-scale): ${negativeScaleNodes}`);
  console.log(`  Target output:        ${path.relative(ROOT, OUT_GLB)} (${fs.existsSync(OUT_GLB) ? 'PRESENT' : 'NOT YET BAKED — app.js falls back to runtime merge'})`);
  console.log('');
  console.log('To bake models/ghost_body_merged.glb offline (single merged mesh, winding fixed):');
  console.log('  1. npx @gltf-transform/cli join models/ghost_body.glb models/ghost_body_merged.glb');
  console.log('  2. npx @gltf-transform/cli weld models/ghost_body_merged.glb models/ghost_body_merged.glb');
  console.log('  3. npx @gltf-transform/cli draco models/ghost_body_merged.glb models/ghost_body_merged.glb');
  console.log('');
  console.log('Once generated, ensureTempGhostBody() in app.js loads ./models/ghost_body_merged.glb directly');
  console.log('with zero runtime mergeGeometries() stall.');
}

main();
