import { finishes, getIrisPose, irisLight, type Tilt } from './irisGeometry'

const vertexSource = `#version 300 es
in vec3 aRing;
uniform vec2 uScale;
uniform vec2 uOffset;
uniform vec3 uOrigin;
uniform vec4 uRotation;
uniform float uRadius;
uniform float uLatitude;
out vec3 vNormal;
out float vBand;
void main() {
  float latitude = aRing.z * uLatitude;
  vec3 p = vec3(aRing.xy * cos(latitude), sin(latitude));
  float y = p.y * uRotation.y - p.z * uRotation.x;
  vNormal = vec3(p.x * uRotation.w - y * uRotation.z,
                 p.x * uRotation.z + y * uRotation.w,
                 p.y * uRotation.x + p.z * uRotation.y);
  vBand = p.z;
  vec3 world = uOrigin + uRadius * vNormal;
  gl_Position = vec4(world.xy * uScale + uOffset, -world.z * .8, 1.);
}`

const fragmentSource = `#version 300 es
precision highp float;
in vec3 vNormal;
in float vBand;
uniform vec3 uLight;
uniform vec3 uFinish;
uniform sampler2D uLacquer;
out vec4 color;
void main() {
  vec3 n = normalize(vNormal);
  float reflection = 2. * n.z * dot(uLight, n) - uLight.z;
  float shelf = .5 + .498 * reflection;
  float row = 2. * uFinish.x + (n.z < 0. ? 1. : 0.);
  vec3 lacquer = texture(uLacquer, vec2((.5 + clamp(shelf, 0., 1.) * 511.) / 512., (row + .5) / 6.)).rgb;
  float rim = uFinish.y - abs(vBand);
  float strength = max(0., 1. - max(rim, 0.) / uFinish.z)
      * (.27 + .66 * max(0., dot(n, vec3(-.46, .70, .29))));
  color = vec4(mix(lacquer, vec3(247.,245.,255.) / 255., strength), 1.);
}`

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

// All five bands reuse this parametric mesh. Real triangle boundaries let
// multisample depth testing resolve both the silhouette and the interior seams.
function mesh() {
  const longitude = 384, latitude = 28, stride = longitude + 1
  const vertices = new Float32Array(stride * (latitude + 1) * 3)
  const indices = new Uint16Array(longitude * latitude * 6)
  let v = 0, k = 0
  for (let j = 0; j <= latitude; j++) {
    for (let i = 0; i <= longitude; i++) {
      const angle = i * 2 * Math.PI / longitude
      vertices[v++] = Math.cos(angle)
      vertices[v++] = Math.sin(angle)
      vertices[v++] = 2 * j / latitude - 1
      if (i < longitude && j < latitude) {
        const a = j * stride + i, b = a + stride
        indices.set([a, a + 1, b, a + 1, b + 1, b], k)
        k += 6
      }
    }
  }
  return { vertices, indices }
}

export function createIrisWebGL(gl: WebGL2RenderingContext) {
  if (!gl.getContextAttributes()?.antialias || gl.getParameter(gl.SAMPLES) < 2) return null
  const program = gl.createProgram()
  const vert = compile(gl, gl.VERTEX_SHADER, vertexSource)
  const frag = compile(gl, gl.FRAGMENT_SHADER, fragmentSource)
  const position = gl.createBuffer(), elements = gl.createBuffer(), palette = gl.createTexture()
  function dispose() {
    gl.useProgram(null)
    gl.deleteProgram(program)
    gl.deleteShader(vert)
    gl.deleteShader(frag)
    gl.deleteBuffer(position)
    gl.deleteBuffer(elements)
    gl.deleteTexture(palette)
  }
  if (!program || !vert || !frag || !position || !elements || !palette) {
    dispose()
    return null
  }
  gl.attachShader(program, vert)
  gl.attachShader(program, frag)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose()
    return null
  }
  gl.useProgram(program)
  const uniforms = {
    scale: gl.getUniformLocation(program, 'uScale'), offset: gl.getUniformLocation(program, 'uOffset'),
    origin: gl.getUniformLocation(program, 'uOrigin'), rotation: gl.getUniformLocation(program, 'uRotation'),
    radius: gl.getUniformLocation(program, 'uRadius'), latitude: gl.getUniformLocation(program, 'uLatitude'),
    light: gl.getUniformLocation(program, 'uLight'), finish: gl.getUniformLocation(program, 'uFinish'),
  }
  const { vertices, indices } = mesh()
  gl.bindBuffer(gl.ARRAY_BUFFER, position)
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
  const ring = gl.getAttribLocation(program, 'aRing')
  gl.enableVertexAttribArray(ring)
  gl.vertexAttribPointer(ring, 3, gl.FLOAT, false, 0, 0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
  const rows = new Uint32Array(6 * 512)
  for (const [i, finish] of finishes.entries()) {
    rows.set(finish.front, i * 1024)
    rows.set(finish.back, i * 1024 + 512)
  }
  gl.bindTexture(gl.TEXTURE_2D, palette)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 6, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rows.buffer))
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(0, 0, 0, 0)

  function draw(width: number, height: number, phase: number, fold: number, tilt: Tilt) {
    const extent = Math.min(width * 1.03, height)
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniform2f(uniforms.scale, extent * .848 / width, extent * .848 / height)
    gl.uniform2f(uniforms.offset, 0, extent * .02 / height)
    const light = irisLight(phase)
    gl.uniform3f(uniforms.light, light.x, light.y, light.z)
    for (const shell of getIrisPose(phase, fold, tilt)) {
      gl.uniform3f(uniforms.origin, shell.dx, shell.dy, shell.dz)
      gl.uniform4f(uniforms.rotation, Math.sin(shell.tip), Math.cos(shell.tip), Math.sin(shell.axis), Math.cos(shell.axis))
      gl.uniform1f(uniforms.radius, shell.radius)
      gl.uniform1f(uniforms.latitude, shell.latitude)
      gl.uniform3f(uniforms.finish, shell.tint, shell.span, shell.bevel)
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0)
    }
  }
  return { draw, dispose }
}
