#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { decode } from "../../local/r6/rig/node_modules/fast-png/lib/index.js";
import {
  parseMoc3Document,
  moc3SectionStrings,
} from "../../local/r6/rig/node_modules/@doki-land/live2d-renderer/src/moc/moc3-reader.ts";
import { moc3DocumentToProgram } from "../../local/r6/rig/node_modules/@doki-land/live2d-renderer/src/moc/moc3-to-program.ts";

const dir = resolve(process.cwd(), process.argv[2] ?? "");
if (!process.argv[2]) throw new Error("usage: verify-moc3.mjs <export directory>");

const settings = JSON.parse(await readFile(join(dir, "model.model3.json"), "utf8"));
const mocName = settings?.FileReferences?.Moc;
const textureName = settings?.FileReferences?.Textures?.[0];
if (typeof mocName !== "string" || typeof textureName !== "string") {
  throw new Error("model.model3.json has no MOC or texture reference");
}

const moc = Uint8Array.from(await readFile(join(dir, mocName)));
const texture = decode(await readFile(join(dir, textureName)));
if (texture.channels !== 4 || texture.depth !== 8) {
  throw new Error("atlas must be 8-bit RGBA");
}
if (moc.length < 4) throw new Error("MOC3 file is empty");
const document = parseMoc3Document(moc.buffer);
const ids = moc3SectionStrings(document, "art_mesh.ids");
const parameterIds = moc3SectionStrings(document, "parameter.ids");
const defaults = JSON.parse(await readFile(join(dir, "report.json"), "utf8")).parameters;
const values = parameterIds.map((id) => {
  const p = defaults.find((item) => item.id === id);
  return p?.default ?? 0;
});
const program = moc3DocumentToProgram(document, {
  getParamByIndex: (index) => values[index] ?? 0,
});
if (program.drawables.length !== ids.length) {
  throw new Error("drawable/id count mismatch");
}
let vertices = 0;
let triangles = 0;
let masks = 0;
for (const drawable of program.drawables) {
  if (drawable.positions.length % 2 !== 0) throw new Error("odd vertex coordinate count");
  if (drawable.uvs.length !== drawable.positions.length) throw new Error("UV/vertex count mismatch");
  for (const uv of drawable.uvs) {
    if (!Number.isFinite(uv) || uv < -1e-6 || uv > 1 + 1e-6) throw new Error("UV outside 0..1");
  }
  for (const index of drawable.indices) {
    if (!Number.isInteger(index) || index < 0 || index >= drawable.positions.length / 2) {
      throw new Error("triangle index outside vertex range");
    }
  }
  vertices += drawable.positions.length / 2;
  triangles += drawable.indices.length / 3;
  masks += drawable.maskIndices.length;
}

const result = {
  ok: true,
  directory: dir,
  mocBytes: moc.length,
  atlas: { width: texture.width, height: texture.height, channels: texture.channels, depth: texture.depth },
  artMeshes: ids.length,
  parameterIds,
  vertices,
  triangles,
  maskReferences: masks,
  neutralPoseReadback: "independent @doki-land/live2d-renderer parser",
};
await writeFile(join(dir, "moc3-verification.json"), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
