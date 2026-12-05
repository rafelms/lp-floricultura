/**
 * Renderização WebGL compartilhada pelos buquês (hero e mini buquês das
 * ocasiões): matrizes, shaders de "luz de ateliê" e um renderizador que sobe
 * a malha para a GPU e desenha um quadro a partir de parâmetros simples.
 */
import { type V3, STRIDE, sub, dot, cross, norm } from "./bouquet-geometry"

// #region matrizes (column-major)
type M4 = Float32Array
export const perspective = (fovy: number, aspect: number, near: number, far: number): M4 => {
  const f = 1 / Math.tan(fovy / 2)
  const m = new Float32Array(16)
  m[0] = f / aspect
  m[5] = f
  m[10] = (far + near) / (near - far)
  m[11] = -1
  m[14] = (2 * far * near) / (near - far)
  return m
}
export const lookAt = (eye: V3, at: V3): M4 => {
  const z = norm(sub(eye, at))
  const x = norm(cross([0, 1, 0], z))
  const y = cross(z, x)
  const m = new Float32Array(16)
  m[0] = x[0]; m[4] = x[1]; m[8] = x[2]
  m[1] = y[0]; m[5] = y[1]; m[9] = y[2]
  m[2] = z[0]; m[6] = z[1]; m[10] = z[2]
  m[12] = -dot(x, eye); m[13] = -dot(y, eye); m[14] = -dot(z, eye); m[15] = 1
  return m
}
export const multiply = (a: M4, b: M4): M4 => {
  const o = new Float32Array(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
  return o
}
export const rotY = (t: number): M4 => {
  const c = Math.cos(t)
  const s = Math.sin(t)
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1])
}
export const rotX = (t: number): M4 => {
  const c = Math.cos(t)
  const s = Math.sin(t)
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1])
}
export const xform = (m: M4, p: V3): [number, number, number, number] => [
  m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
  m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
  m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15],
]
export const hexToLinear = (h: string): V3 => {
  const n = parseInt(h.replace("#", ""), 16)
  const c = (v: number) => Math.pow(v / 255, 2.2)
  return [c((n >> 16) & 255), c((n >> 8) & 255), c(n & 255)]
}
// #endregion

// #region shaders
export const VERT = `
attribute vec3 a_pos;
attribute vec3 a_nrm;
attribute vec3 a_col;
attribute vec4 a_aux;
attribute vec4 a_piv;
uniform mat4 u_vp;
uniform mat4 u_model;
uniform vec2 u_offset;
uniform float u_time;
uniform float u_bloom;
uniform float u_sway;
uniform float u_focus;
uniform float u_amt;
varying vec3 v_n;
varying vec3 v_w;
varying vec3 v_c;
varying float v_id;
varying float v_kind;
float ease(float g) { g = clamp(g, 0.0, 1.0); return 1.0 - pow(1.0 - g, 3.0); }
void main() {
  vec3 p = a_pos;
  float kind = a_piv.w;
  float id = a_aux.z;
  vec3 piv = a_piv.xyz;
  if (kind < 1.5) {
    if (kind < 0.5) {
      float g = ease(u_bloom * 1.8 - 0.35 - a_aux.w * 0.7);
      float isF = (u_focus > -0.5 && abs(id - u_focus) < 0.5) ? 1.0 : 0.0;
      p = piv + (p - piv) * g * (1.0 + 0.14 * u_amt * isF);
    } else {
      float g = ease(u_bloom * 2.2 - a_aux.w * 0.5);
      p = piv + (p - piv) * g;
    }
    if (id > -0.5) {
      float h = clamp((p.y + 1.55) / 2.4, 0.0, 1.0);
      h *= h;
      p += u_sway * h * 0.035 * vec3(sin(u_time * 0.7 + id * 1.9), 0.0, cos(u_time * 0.55 + id * 1.3));
      if (kind < 0.5)
        p += u_sway * 0.012 * a_aux.x * vec3(sin(u_time * 1.6 + a_aux.y), 0.5 * sin(u_time * 1.9 + a_aux.y * 1.7), cos(u_time * 1.3 + a_aux.y));
    }
  } else {
    float g = ease(u_bloom * 2.5);
    p = piv + (p - piv) * vec3(0.7 + 0.3 * g, g, 0.7 + 0.3 * g);
  }
  vec4 w = u_model * vec4(p, 1.0);
  v_w = w.xyz;
  v_n = (u_model * vec4(a_nrm, 0.0)).xyz;
  v_c = a_col;
  v_id = id;
  v_kind = kind;
  gl_Position = u_vp * w;
  gl_Position.xy += u_offset * gl_Position.w;
}
`

// Luz de ateliê: uma janela grande no alto à esquerda, um rebote quente por
// trás e um céu azulado. As pétalas "embrulham" a luz (wrap) e acendem nas
// bordas, como papel fino contra a janela.
export const FRAG = `
precision highp float;
uniform vec3 u_eye;
uniform vec3 u_bg;
uniform float u_focus;
uniform float u_amt;
varying vec3 v_n;
varying vec3 v_w;
varying vec3 v_c;
varying float v_id;
varying float v_kind;
void main() {
  vec3 n = normalize(v_n);
  vec3 v = normalize(u_eye - v_w);
  bool back = dot(n, v) < 0.0;
  if (back) n = -n;
  vec3 base = v_c;
  if (back && v_kind > 1.5 && v_kind < 2.5) base = vec3(0.86, 0.93, 1.0);
  vec3 L1 = normalize(vec3(-0.55, 0.85, 0.65));
  vec3 L2 = normalize(vec3(0.75, 0.15, -0.65));
  float wrap = max((dot(n, L1) + 0.5) / 1.5, 0.0);
  float hemi = 0.5 + 0.5 * n.y;
  float fr = pow(1.0 - max(dot(n, v), 0.0), 2.5);
  vec3 amb = mix(vec3(0.62, 0.58, 0.55), vec3(0.85, 0.92, 1.05), hemi);
  vec3 col = base * (0.42 * amb + 0.95 * wrap * vec3(1.0, 0.97, 0.92));
  col += base * max(dot(n, L2), 0.0) * vec3(0.35, 0.3, 0.25);
  col += base * fr * 0.35;
  col += vec3(1.0, 0.98, 0.95) * pow(max(dot(reflect(-L1, n), v), 0.0), 28.0) * 0.08;
  float isF = (u_focus > -0.5 && abs(v_id - u_focus) < 0.5) ? 1.0 : 0.0;
  float dim = u_amt * (1.0 - isF);
  float lum = dot(col, vec3(0.3, 0.59, 0.11));
  col = mix(col, mix(vec3(lum), u_bg, 0.6), dim * 0.72);
  col += isF * u_amt * fr * vec3(0.55, 0.6, 0.35) * 0.45;
  col = pow(col, vec3(1.0 / 2.2));
  gl_FragColor = vec4(col, 1.0);
}
`
// #endregion

export type Malha = { data: Float32Array; index: Uint32Array }

export type Quadro = {
  vp: M4
  model: M4
  offset?: [number, number]
  time: number
  bloom: number
  sway: number
  focus?: number
  amt?: number
  eye: V3
  /** cor (sRGB hex) usada para esmaecer as flores fora de foco */
  fade?: string
}

/**
 * Sobe a malha e devolve um desenhista. `ok` fica falso se o aparelho não
 * tiver WebGL (ou perder o contexto) — quem chama decide o plano B.
 */
export function createRenderer(canvas: HTMLCanvasElement, mesh: Malha) {
  let gl: WebGLRenderingContext | null = null
  let prog: WebGLProgram | null = null
  let vbo: WebGLBuffer | null = null
  let ibo: WebGLBuffer | null = null
  const loc: Record<string, WebGLUniformLocation | null> = {}
  const init = () => {
    const opts = { alpha: true, antialias: true, premultipliedAlpha: true }
    gl = (canvas.getContext("webgl2", opts) as WebGLRenderingContext | null) ?? (canvas.getContext("webgl", opts) as WebGLRenderingContext | null)
    if (!gl) return false
    const is2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext
    if (!is2 && !gl.getExtension("OES_element_index_uint")) return false
    const compile = (type: number, src: string) => {
      const sh = gl!.createShader(type)!
      gl!.shaderSource(sh, src)
      gl!.compileShader(sh)
      if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS)) {
        console.warn(gl!.getShaderInfoLog(sh))
        return null
      }
      return sh
    }
    const vs = compile(gl.VERTEX_SHADER, VERT)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) return false
    prog = gl.createProgram()!
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false
    gl.useProgram(prog)
    vbo = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW)
    ibo = gl.createBuffer()
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW)
    const attr = (n: string, size: number, off: number) => {
      const a = gl!.getAttribLocation(prog!, n)
      if (a < 0) return
      gl!.enableVertexAttribArray(a)
      gl!.vertexAttribPointer(a, size, gl!.FLOAT, false, STRIDE * 4, off * 4)
    }
    attr("a_pos", 3, 0)
    attr("a_nrm", 3, 3)
    attr("a_col", 3, 6)
    attr("a_aux", 4, 9)
    attr("a_piv", 4, 13)
    for (const n of ["u_vp", "u_model", "u_offset", "u_time", "u_bloom", "u_sway", "u_focus", "u_amt", "u_eye", "u_bg"])
      loc[n] = gl.getUniformLocation(prog, n)
    gl.enable(gl.DEPTH_TEST)
    gl.clearColor(0, 0, 0, 0)
    return true
  }
  let ok = init()
  const onLost = (e: Event) => {
    e.preventDefault()
    ok = false
  }
  const onRestored = () => {
    ok = init()
  }
  canvas.addEventListener("webglcontextlost", onLost)
  canvas.addEventListener("webglcontextrestored", onRestored)

  return {
    get ok() {
      return ok && !!gl && !!prog
    },
    draw(q: Quadro) {
      if (!ok || !gl || !prog) return
      const g = gl
      g.viewport(0, 0, canvas.width, canvas.height)
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT)
      const bg = hexToLinear(q.fade ?? "#EEF6FF")
      g.uniformMatrix4fv(loc.u_vp, false, q.vp)
      g.uniformMatrix4fv(loc.u_model, false, q.model)
      g.uniform2f(loc.u_offset, q.offset?.[0] ?? 0, q.offset?.[1] ?? 0)
      g.uniform1f(loc.u_time, q.time)
      g.uniform1f(loc.u_bloom, q.bloom)
      g.uniform1f(loc.u_sway, q.sway)
      g.uniform1f(loc.u_focus, q.focus ?? -1)
      g.uniform1f(loc.u_amt, q.amt ?? 0)
      g.uniform3f(loc.u_eye, q.eye[0], q.eye[1], q.eye[2])
      g.uniform3f(loc.u_bg, bg[0], bg[1], bg[2])
      g.drawElements(g.TRIANGLES, mesh.index.length, g.UNSIGNED_INT, 0)
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost)
      canvas.removeEventListener("webglcontextrestored", onRestored)
      const g = gl
      if (g) {
        g.deleteBuffer(vbo)
        g.deleteBuffer(ibo)
        g.deleteProgram(prog)
      }
    },
  }
}
