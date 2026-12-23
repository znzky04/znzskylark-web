#!/usr/bin/env node
// Run with the local tsx loader, from the studio directory.
// Input is the registered stack produced by split-hui-d.py.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { bind, evaluate, exportModel, render } from "../../local/r6/rig/src/index.ts";
import { save } from "../../local/r6/rig/src/node.ts";

const [layers, out] = process.argv.slice(2);
if (!layers || !out) throw Error("Expected a layer directory and an export directory");
const order = JSON.parse(await readFile(join(layers, "order.json"), "utf8"));
const rig = bind(await Promise.all(order.map(async role => ({
  role, png: await readFile(join(layers, role + ".png")),
}))));
const { model, images } = rig;
if (model.canvas.width !== 835 || model.canvas.height !== 1487) throw Error("D plate size mismatch");

// The auto-generated jaw is symmetric. Hui's head is tilted, so the ear on the
// viewer's left was cut off by the default mesh. Cover the complete alpha matte.
function coverFace(face) {
  const vertices = [], uvs = [], indices = [];
  const n = 12;
  for (let row = 0; row <= n; row++) {
    for (let col = 0; col <= n; col++) {
      const u = col / n, v = row / n;
      uvs.push(u, v);
      vertices.push(u - 0.5, 0.5 - v);
      if (!row || !col) continue;
      const i = row * (n + 1) + col;
      indices.push(i - n - 2, i - n - 1, i - 1, i - 1, i - n - 1, i);
    }
  }
  // The warp follows the generated anchors. The asymmetrical ear, jaw and
  // cheek plate keep their local offsets as the head moves.
  for (const warp of face.warps) {
    for (const frame of warp.keyforms) {
      const offsets = [];
      for (let i = 0; i < vertices.length; i += 2) {
        let nearest = Infinity, at = 0;
        for (let j = 0; j < face.mesh.vertices.length; j += 2) {
          const dx = vertices[i] - face.mesh.vertices[j];
          const dy = vertices[i + 1] - face.mesh.vertices[j + 1];
          if (dx * dx + dy * dy < nearest) {
            nearest = dx * dx + dy * dy;
            at = j;
          }
        }
        offsets.push(frame.offsets[at], frame.offsets[at + 1]);
      }
      frame.offsets = offsets;
    }
  }
  face.mesh = { vertices, uvs, indices };
}
coverFace(model.parts.find(p => p.id === "face"));
// This is a single, angled illustration. Limit travel to the painted overlap.
// Preserve the smile without suggesting there is a painted mouth interior.
const ranges = { ParamAngleX: 6, ParamAngleY: 4, ParamHairSwayX: 1.6, ParamHairBackSway: 5 };
for (const param of model.parameters) {
  if (param.id in ranges) {
    param.min = -ranges[param.id];
    param.max = ranges[param.id];
  }
}
for (const b of model.parts.find(p => p.id === "mouth").bindings) {
  if (b.parameter === "ParamMouthOpenY") b.to *= 0.18;
}
const ids = [
  "ParamAngleX", "ParamAngleY", "ParamEyeLOpen", "ParamEyeROpen",
  "ParamEyeBallX", "ParamEyeBallY", "ParamMouthOpenY", "ParamMouthForm",
  "ParamHairSwayX", "ParamHairBackSway", "ParamBreath",
];
const output = exportModel(rig, {
  parameters: ids, maxAxes: 5, maxFrames: 256, strict: true,
});
if (output.report.parameters.length !== ids.length) throw Error("Missing parameters");
await save(out, output);

const parameters = output.report.parameters.map(({ keys, ...p }) => p);
const defaults = Object.fromEntries(parameters.map(p => [p.id, p.default]));
const poses = [
  { id: "neutral", values: defaults },
  ...parameters.flatMap(p => ["min", "max"].map(end => ({
    id: p.id + "-" + end, values: { ...defaults, [p.id]: p[end] },
  }))),
];
const samples = poses.map(p => ({ id: p.id, frames: evaluate(model, p.values) }));
const parts = [];
await mkdir(join(out, "parts"), { recursive: true });
for (const part of [...model.parts].sort((a, b) => a.order - b.order)) {
  const texture = "parts/" + part.id + ".png";
  await writeFile(join(out, texture), images.get(part.id));
  const { uvs, indices } = part.mesh;
  const frames = samples.map(({ id, frames }) => {
    const { xy, alpha } = frames.get(part.id);
    return { sample: id, vertices: Array.from(xy), alpha };
  });
  parts.push({
    id: part.id, order: part.order, color: part.color, texture,
    mesh: { uvs, indices, vertices: frames[0].vertices },
    alpha: frames[0].alpha, frames, clips: part.clip?.masks ?? [],
  });
}
const mesh = {
  schema: "rig6-sampled-mesh/1",
  source: { sdk: "live2d-model-sdk", commit: "9de354befe60978c00efcc7ce178b270197b789a", turn: null },
  canvas: model.canvas,
  coordinateSystem: "canvas-centered pixels, +x right, +y up",
  parameters, poseSamples: poses, texture: "per-part cropped RGBA8 PNGs", parts,
  limitations: [
    "Single-axis endpoint samples for a custom preview. The MOC3 has additional joint keyforms.",
    "The mouth is a deformed smile, without a painted mouth interior.",
    "No physics, prerecorded motions, expressions, or official Cubism runtime verification.",
  ],
};
await writeFile(join(out, "mesh.json"), JSON.stringify(mesh));
const local = {
  ...mesh, texture: "per-part embedded RGBA8 PNGs",
  parts: parts.map(part => ({
    ...part,
    texture: "data:image/png;base64," + Buffer.from(images.get(part.id)).toString("base64"),
  })),
};
const header = [
  "// Generated from the registered Hui D layers. Run in Skylark/studio to rebuild this file.",
  "// node --import ./local/r6/rig/node_modules/tsx/dist/loader.mjs tools/rig6/export-hui-d.mjs local/r6/revision/rigwork/final/layers local/r6/revision/rigwork/final/hui",
  "// Copy the resulting mesh.local.js to the website's player assets. All PNGs are embedded for file://.",
].join("\n");
await writeFile(join(out, "mesh.local.js"), header + "\nglobalThis.HUI_D_MESH=" + JSON.stringify(local) + ";\n");
await writeFile(join(out, "preview-neutral.png"), render(rig));
await writeFile(join(out, "preview-expression.png"), render(rig, {
  ParamAngleX: -3.5, ParamBreath: 0.8, ParamEyeBallX: -0.4, ParamEyeBallY: 0.25,
  ParamMouthForm: 0.45, ParamHairSwayX: 1, ParamHairBackSway: 4.5,
}));
const inspect = {
  neutral: {},
  closed: { ParamEyeLOpen: 0, ParamEyeROpen: 0 },
  blink: { ParamEyeLOpen: 0.35, ParamEyeROpen: 0.35, ParamBreath: 1 },
  left: { ParamAngleX: -6, ParamAngleY: 4, ParamEyeBallX: -0.55, ParamEyeBallY: 0.45,
    ParamBreath: 1, ParamHairSwayX: -1.6, ParamHairBackSway: -5, ParamMouthForm: 0.55 },
  right: { ParamAngleX: 6, ParamAngleY: -4, ParamEyeBallX: 0.55, ParamEyeBallY: -0.45,
    ParamHairSwayX: 1.6, ParamHairBackSway: 5, ParamMouthOpenY: 1 },
};
for (const [name, pose] of Object.entries(inspect)) {
  const png = render(rig, pose, { x: 287, y: 0, width: 270, height: 300 });
  await writeFile(join(out, "face-" + name + ".png"), png);
}
console.log(JSON.stringify({
  output: out, parts: parts.length, parameters: ids, bytes: output.report.bytes,
  probe: output.report.measured, warnings: output.report.warnings,
}, null, 2));
