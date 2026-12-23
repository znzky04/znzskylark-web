// The offline file contains registered PNGs and sampled meshes from the waist-up rig.
// See tools/rig8/README.md for the portrait-specific layers and shared exporter.
(() => {
  'use strict';

  const vertex = `
    attribute vec2 position;
    attribute vec2 uv;
    uniform vec2 scale;
    varying vec2 texcoord;
    void main() {
      gl_Position = vec4(position * scale, 0., 1.);
      texcoord = uv;
    }`;
  const fragment = `
    precision highp float;
    varying vec2 texcoord;
    uniform sampler2D paint, masks;
    uniform vec4 tint, clip;
    uniform vec4 maskRect;
    uniform bool writingMask;
    void main() {
      vec4 ink = texture2D(paint, texcoord) * tint;
      if (writingMask) {
        gl_FragColor = vec4(ink.a);
      } else {
        vec2 m = (gl_FragCoord.xy - maskRect.xy) / maskRect.zw;
        float coverage = dot(vec4(texture2D(masks, m).rgb, 1.), clip);
        gl_FragColor = ink * coverage;
      }
    }`;

  // Each sample describes a full pose. Only apply its displacement from rest,
  // and omit axes with no effect on this part. Missing parameters stay at rest.
  function prepare(model) {
    const parts = [...model.parts].sort((a, b) => a.order - b.order);
    const masks = [...new Set(parts.flatMap(p => p.clips))];
    if (masks.length !== 3 || masks.some(id => !parts.some(p => p.id === id)))
      throw Error('Megumi expects eye and face masks');
    const axes = model.parameters.map(({id, min, max, default: rest}) => ({id, min, max, rest}));
    const vertices = [], uvs = [], indices = [];
    const layers = parts.map(p => {
      const start = vertices.length;
      const offset = indices.length * 2;
      const {mesh, frames} = p;
      if (mesh.vertices.length !== mesh.uvs.length || p.clips.length > 1)
        throw Error('Invalid Megumi mesh: ' + p.id);
      vertices.push(...mesh.vertices);
      uvs.push(...mesh.uvs);
      for (const index of mesh.indices) indices.push(index + start / 2);
      const deltas = [];
      for (const axis of axes) {
        const sample = end => {
          const frame = frames.find(f => f.sample === axis.id + '-' + end);
          if (frame?.vertices.length !== mesh.vertices.length)
            throw Error('Missing Megumi sample: ' + axis.id);
          const xy = Float32Array.from(frame.vertices, (v, i) => v - mesh.vertices[i]);
          const opacity = frame.alpha - p.alpha;
          return opacity || xy.some(v => v !== 0) ? {xy, opacity} : null;
        };
        const min = sample('min'), max = sample('max');
        if (min || max) deltas.push({axis, min, max});
      }
      const channel = masks.indexOf(p.id);
      const clip = new Float32Array(4);
      clip[p.clips.length ? masks.indexOf(p.clips[0]) : 3] = 1;
      return {p, start, offset, count: mesh.indices.length, deltas, channel, clip};
    });
    const rest = new Float32Array(vertices);
    const xy = new Float32Array(rest.length);
    function sample(params) {
      xy.set(rest);
      for (const axis of axes) {
        const value = params[axis.id] ?? axis.rest;
        if (!Number.isFinite(value)) throw Error('Invalid Megumi parameter: ' + axis.id);
        const v = Math.max(axis.min, Math.min(value, axis.max));
        axis.increasing = v > axis.rest;
        const end = axis.increasing ? axis.max : axis.min;
        axis.weight = v === axis.rest ? 0 : (v - axis.rest) / (end - axis.rest);
      }
      for (const layer of layers) {
        let alpha = layer.p.alpha;
        for (const {axis, min, max} of layer.deltas) {
          const delta = axis.increasing ? max : min;
          if (!delta || !axis.weight) continue;
          alpha += delta.opacity * axis.weight;
          for (let j = 0; j < delta.xy.length; j++)
            xy[layer.start + j] += delta.xy[j] * axis.weight;
        }
        layer.alpha = Math.max(0, Math.min(1, alpha));
      }
    }
    return {layers, xy, uvs: new Float32Array(uvs), indices: new Uint16Array(indices), sample};
  }

  window.createHuiRenderer = async (canvas, model) => {
    if (model?.schema !== 'rig6-sampled-mesh/1') throw Error('Missing Megumi mesh');
    const {layers, xy, uvs, indices, sample} = prepare(model);
    const gl = canvas.getContext('webgl', {
      alpha: true, premultipliedAlpha: true, antialias: true,
      preserveDrawingBuffer: true, depth: false, stencil: false,
    });
    if (!gl) throw Error('WebGL unavailable for Megumi');
    const resources = [];
    let disposed = false;
    function allocate(type, arg) {
      const resource = gl['create' + type](arg);
      if (!resource) throw Error('Megumi WebGL allocation failed: ' + type);
      resources.push(() => gl['delete' + type](resource));
      return resource;
    }
    function destroy() {
      if (disposed) return;
      disposed = true;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(null);
      while (resources.length) resources.pop()();
    }
    function texture() {
      const tex = allocate('Texture');
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    }
    try {
      const program = allocate('Program');
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = allocate('Shader', type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const uniform = name => gl.getUniformLocation(program, name);
      const tint = uniform('tint'), clip = uniform('clip'), writing = uniform('writingMask');
      const rect = uniform('maskRect');
      gl.uniform2f(uniform('scale'), 2 / model.canvas.width, 2 / model.canvas.height);
      gl.uniform1i(uniform('paint'), 0);
      gl.uniform1i(uniform('masks'), 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, allocate('Buffer'));
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      for (const [name, data] of [['uv', uvs], ['position', xy]]) {
        const index = gl.getAttribLocation(program, name);
        gl.bindBuffer(gl.ARRAY_BUFFER, allocate('Buffer'));
        gl.bufferData(gl.ARRAY_BUFFER, data, data === xy ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
        gl.enableVertexAttribArray(index);
        gl.vertexAttribPointer(index, 2, gl.FLOAT, false, 0, 0);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const images = await Promise.all(layers.map(async ({p}) => {
        const image = new Image();
        image.src = p.texture;
        await image.decode();
        return image;
      }));
      layers.forEach((layer, i) => {
        layer.texture = texture();
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, images[i]);
      });
      const framebuffer = allocate('Framebuffer');
      const mask = texture();
      const masked = layers.filter(l => l.channel >= 0);
      let width, height, x, y;
      // Pack face and both sclera alpha masks in one compact RGB target.
      // A waist-up portrait can move well beyond the top fifth of the frame.
      function resize() {
        width = gl.drawingBufferWidth;
        height = gl.drawingBufferHeight;
        if (!width || !height) throw Error('Megumi canvas has no area');
        x = 0;
        y = 0;
        const w = width - 2 * x, h = height - y;
        gl.uniform4f(rect, x, y, w, h);
        gl.bindTexture(gl.TEXTURE_2D, mask);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mask, 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
          throw Error('Megumi masks unavailable');
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      resize();
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      if (gl.getError() !== gl.NO_ERROR) throw Error('Megumi WebGL setup failed');
      function draw(layer) {
        const {p, alpha, texture, count, offset} = layer;
        if (alpha <= 0) return;
        gl.uniform4f(tint, p.color[0] * alpha, p.color[1] * alpha, p.color[2] * alpha, alpha);
        gl.uniform4fv(clip, layer.clip);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, offset);
      }
      function render(params = {}) {
        if (disposed || gl.isContextLost()) throw Error('Megumi renderer unavailable');
        sample(params);
        if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height) resize();
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, xy);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, layers[0].texture); // Avoid reading from the active attachment.
        gl.activeTexture(gl.TEXTURE0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.viewport(-x, -y, width, height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1i(writing, 1);
        for (const layer of masked) {
          const c = layer.channel;
          gl.colorMask(c === 0, c === 1, c === 2, false);
          draw(layer);
        }
        gl.colorMask(true, true, true, true);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, width, height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1i(writing, 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, mask);
        gl.activeTexture(gl.TEXTURE0);
        for (const layer of layers) draw(layer);
      }
      return {render, destroy};
    } catch (error) {
      destroy();
      throw error;
    }
  };
})();
