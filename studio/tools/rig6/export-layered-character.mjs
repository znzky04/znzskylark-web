#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decode } from "../../local/r6/rig/node_modules/fast-png/lib/index.js";
import { bind, evaluate, exportModel, render, withTurn } from "../../local/r6/rig/src/index.ts";
import { save } from "../../local/r6/rig/src/node.ts";

const here = dirname(fileURLToPath(import.meta.url));

function args(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const item = argv[i];
    if (!item.startsWith("--")) continue;
    const [key, inline] = item.slice(2).split("=", 2);
    out[key] = inline ?? argv[++i];
  }
  return out;
}

function fail(message) {
  throw new Error("[rig6] " + message);
}

const flags = args(process.argv.slice(2));
if (!flags.layers || !flags.output) {
  fail("usage: --layers <directory with order.json> --output <directory> [--turn none|iki|styled|tps]");
}

const layerDir = resolve(process.cwd(), flags.layers);
const outputDir = resolve(process.cwd(), flags.output);
const orderPath = join(layerDir, "order.json");
const roles = JSON.parse(await readFile(orderPath, "utf8"));
if (
  !Array.isArray(roles) ||
  roles.length === 0 ||
  roles.some((role) => typeof role !== "string" || !/^[A-Za-z0-9_]+$/.test(role))
) {
  fail("order.json must be a non-empty array of ASCII role names");
}
if (new Set(roles).size !== roles.length) fail("duplicate role in order.json");

const layers = [];
let canvas = null;
for (const role of roles) {
  const png = await readFile(join(layerDir, role + ".png"));
  const image = decode(png);
  if (image.depth !== 8 || image.channels !== 4) {
    fail(role + ".png must be 8-bit RGBA");
  }
  if (!canvas) canvas = { width: image.width, height: image.height };
  if (canvas.width !== image.width || canvas.height !== image.height) {
    fail(role + ".png has a different canvas size");
  }
  layers.push({ role, png: Uint8Array.from(png) });
}

let rig = bind(layers);
const turn = String(flags.turn ?? "none").toLowerCase();
if (turn !== "none") {
  if (!["iki", "styled", "tps"].includes(turn)) fail("unknown turn strategy " + turn);
  rig = withTurn(rig, { strategy: turn });
}

const output = exportModel(rig, { strict: true });
await mkdir(outputDir, { recursive: true });
await save(outputDir, output);
await writeFile(join(outputDir, "preview-neutral.png"), render(rig, {}));

const parameters = output.report.parameters;
const pose = Object.fromEntries(parameters.map((p) => [p.id, p.default]));
if (parameters.some((p) => p.id === "ParamEyeLOpen")) pose.ParamEyeLOpen = 0.35;
if (parameters.some((p) => p.id === "ParamEyeROpen")) pose.ParamEyeROpen = 0.35;
if (parameters.some((p) => p.id === "ParamMouthOpenY")) pose.ParamMouthOpenY = 0.35;
await writeFile(join(outputDir, "preview-expression.png"), render(rig, pose));

const partsDir = join(outputDir, "parts");
await mkdir(partsDir, { recursive: true });
const neutral = evaluate(rig.model, {});
const defaultPose = Object.fromEntries(parameters.map((p) => [p.id, p.default]));
const samplePoses = [
  { id: "neutral", values: defaultPose },
  ...parameters.flatMap((p) => [
    { id: p.id + "-min", values: { ...defaultPose, [p.id]: p.min } },
    { id: p.id + "-max", values: { ...defaultPose, [p.id]: p.max } },
  ]),
].map((sample) => ({ ...sample, frames: evaluate(rig.model, sample.values) }));
const mesh = {
  schema: "rig6-sampled-mesh/1",
  source: {
    sdk: "live2d-model-sdk",
    commit: "9de354befe60978c00efcc7ce178b270197b789a",
    turn: rig.model.turn?.options ?? null,
  },
  canvas: rig.model.canvas,
  coordinateSystem: "canvas-centered pixels, +x right, +y up",
  parameters: parameters.map((p) => ({
    id: p.id,
    name: p.name,
    min: p.min,
    max: p.max,
    default: p.default,
  })),
  poseSamples: samplePoses.map(({ id, values }) => ({ id, values })),
  texture: "per-part cropped RGBA8 PNGs",
  parts: rig.model.parts
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((part) => {
      const frame = neutral.get(part.id);
      const meshData = part.mesh ?? {
        uvs: [0, 1, 1, 1, 0, 0, 1, 0],
        indices: [0, 1, 2, 1, 3, 2],
      };
      const image = rig.images.get(part.id);
      if (!image) fail("missing texture for " + part.id);
      return {
        id: part.id,
        order: part.order,
        color: part.color,
        texture: "parts/" + part.id + ".png",
        mesh: {
          uvs: meshData.uvs,
          indices: meshData.indices,
          vertices: Array.from(frame.xy),
        },
        alpha: frame.alpha,
        frames: samplePoses.map((sample) => {
          const sampleFrame = sample.frames.get(part.id);
          return {
            sample: sample.id,
            vertices: Array.from(sampleFrame.xy),
            alpha: sampleFrame.alpha,
          };
        }),
        clips: part.clip?.masks ?? [],
      };
    }),
  limitations: [
    "This manifest contains the neutral mesh and parameter metadata for a custom renderer.",
    "It does not include Cubism physics, motions, expressions, or an arbitrary-pose deformation solver.",
    "Use the generated MOC3 with a properly licensed Cubism runtime for full playback.",
  ],
};
for (const part of rig.model.parts) {
  const image = rig.images.get(part.id);
  if (image) await writeFile(join(partsDir, part.id + ".png"), image);
}
await writeFile(join(outputDir, "mesh.json"), JSON.stringify(mesh, null, 2));
await writeFile(
  join(outputDir, "export-input.json"),
  JSON.stringify({ layerDir, order: roles, canvas, turn }, null, 2),
);

console.log(
  JSON.stringify(
    {
      output: outputDir,
      canvas,
      parts: rig.model.parts.length,
      parameters: output.report.parameters.map((p) => p.id),
      mocBytes: output.report.mocBytes,
      totalBytes: output.report.bytes,
      mesh: "mesh.json",
    },
    null,
    2,
  ),
);
