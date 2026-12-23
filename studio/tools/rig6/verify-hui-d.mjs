#!/usr/bin/env node
// Additional cross-check for the embedded web preview. Does not load the SDK
// that generated the MOC3 or execute the JavaScript in the output directory.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  parseMoc3Document, moc3SectionStrings,
} from "../../local/r6/rig/node_modules/@doki-land/live2d-renderer/src/moc/moc3-reader.ts";
import {
  moc3ArtMeshIndicesInProgramOrder, moc3DocumentToProgram,
} from "../../local/r6/rig/node_modules/@doki-land/live2d-renderer/src/moc/moc3-to-program.ts";

const dir = process.argv[2];
if (!dir) throw Error("Expected the directory created by export-hui-d.mjs");
const data = await readFile(join(dir, "mesh.local.js"), "utf8");
const mesh = JSON.parse(data.split("globalThis.HUI_D_MESH=")[1].trim().replace(/;$/, ""));
const original = JSON.parse(await readFile(join(dir, "mesh.json"), "utf8"));
assert.equal(mesh.parts.length, original.parts.length);
for (const part of mesh.parts) {
  const path = "parts/" + part.id + ".png";
  const bytes = await readFile(join(dir, path));
  assert.equal(part.texture, "data:image/png;base64," + bytes.toString("base64"));
  part.texture = path;
}
mesh.texture = original.texture;
assert.deepEqual(mesh, original);

const moc = Uint8Array.from(await readFile(join(dir, "model.moc3")));
const doc = parseMoc3Document(moc.buffer);
const ids = moc3SectionStrings(doc, "art_mesh.ids");
const params = moc3SectionStrings(doc, "parameter.ids");
assert.deepEqual(params, mesh.parameters.map(p => p.id));
assert.equal(mesh.canvas.width, doc.canvas.canvasWidth);
assert.equal(mesh.canvas.height, doc.canvas.canvasHeight);
assert.equal(mesh.poseSamples.length, 2 * params.length + 1);
let maxVertexErrorPx = 0, maxOpacityError = 0;
for (const pose of mesh.poseSamples) {
  const getParamByIndex = i => pose.values[params[i]];
  const order = moc3ArtMeshIndicesInProgramOrder(doc, getParamByIndex).map(i => ids[i]);
  const { drawables } = moc3DocumentToProgram(doc, { getParamByIndex });
  assert.deepEqual(order, mesh.parts.map(p => p.id));
  assert.equal(drawables.length, mesh.parts.length);
  for (const [i, drawable] of drawables.entries()) {
    const part = mesh.parts[i];
    const frame = part.frames.find(f => f.sample === pose.id);
    assert.deepEqual(drawable.maskIndices.map(index => order[index]), part.clips);
    assert.equal(drawable.positions.length, frame.vertices.length);
    for (const [j, position] of drawable.positions.entries()) {
      const dimension = j % 2 ? mesh.canvas.height : mesh.canvas.width;
      const delta = Math.abs(position * dimension / 2 - frame.vertices[j]);
      maxVertexErrorPx = Math.max(maxVertexErrorPx, delta);
    }
    maxOpacityError = Math.max(maxOpacityError, Math.abs(drawable.opacity - frame.alpha));
  }
}
assert.ok(maxVertexErrorPx < 0.001 && maxOpacityError < 0.001);
const result = {
  ok: true, reader: "@doki-land/live2d-renderer", matchedEmbeddedTextures: mesh.parts.length,
  matchedParameterEndpointsAndNeutral: mesh.poseSamples.length, maxVertexErrorPx, maxOpacityError,
  scope: "Single-axis endpoint positions, opacity, draw order, clipping and embedded PNG bytes.",
};
await writeFile(join(dir, "web-crosscheck.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
