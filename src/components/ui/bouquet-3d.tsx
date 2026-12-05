"use client"

import * as React from "react"
import { buildBouquet, HEART, type V3, sub, dot, cross, norm, STRIDE } from "./bouquet-geometry"

/**
 * Buquê 3D — um palco "sticky" em que o scroll é a linha do tempo.
 *
 * Mesma ideia do espécime Lycoris: a câmera orbita entre quadros-chave, o
 * buquê muda de tamanho e de lugar, e o texto de cada quadro entra e sai com
 * o próprio atraso. Aqui o objeto é um buquê com sete flores diferentes,
 * modelado proceduralmente e iluminado em WebGL puro, e cada flor responde ao
 * cursor (ou ao toque): ela cresce, o resto esmaece, e abre um cartão.
 *
 * O conteúdo dos quadros vem de fora, via `frames`: cada um recebe a função
 * `sc()` para registrar os elementos que devem animar naquele quadro.
 */

export type BouquetKey = {
  /** giro do buquê em torno do eixo, radianos */
  spin: number
  /** elevação da câmera em graus; +90 olha de cima */
  el: number
  /** raio do buquê como fração do menor lado do palco */
  size: number
  /** onde o centro do buquê cai, em clip space (-1..1, +y para cima) */
  ox: number
  oy: number
}

type Fx = "rise" | "clip" | "fade" | "line"

export type Sc = (scene: number, fx?: Fx, delay?: number) => Record<string, string | number>

export type BouquetInfo = { id: number; render: (close: () => void) => React.ReactNode }

export type Bouquet3DProps = {
  keys: BouquetKey[]
  /** variação para palco em retrato; mescla com `keys` */
  keysTall?: Partial<BouquetKey>[]
  /** conteúdo de cada quadro */
  frames: (sc: Sc, api: { focus: (id: number | null) => void; jump: (i: number) => void }) => React.ReactNode
  /** cartão aberto ao destacar uma flor */
  card: (id: number, close: () => void) => React.ReactNode
  /** rótulos da navegação lateral */
  nav?: string[]
  height?: string
  /** alturas de palco de scroll por quadro */
  sceneScroll?: number
  background?: string
  /** cor de fundo usada para "esmaecer" as outras flores */
  fade?: string
  onFocusChange?: (id: number | null) => void
  className?: string
}

// #region scroll
const clamp01 = (x: number) => (x <= 0 ? 0 : x > 1 ? 1 : x)
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const progressFrom = (top: number, height: number, viewport: number) => {
  const travel = height - viewport
  if (travel <= 0) return 0
  return clamp01(-top / travel)
}
const sceneCoord = (p: number, n: number, hold: number) => {
  if (n <= 1) return 0
  const t = clamp01(p) * (n - 1)
  const i = Math.min(Math.floor(t), n - 2)
  const h = hold / 2
  return i + easeInOut(clamp01((t - i - h) / (1 - 2 * h)))
}
const reveal = (coord: number, scene: number, delay: number) => {
  const d = coord - scene
  const lag = d < 0 ? delay : 1 - delay
  return clamp01((0.6 - Math.abs(d) - lag * 0.2) / 0.25)
}
const sc: Sc = (scene, fx = "rise", delay = 0) => ({ "data-sc": scene, "data-fx": fx, "data-d": delay })
// #endregion

// #region matrizes (column-major)
type M4 = Float32Array
const perspective = (fovy: number, aspect: number, near: number, far: number): M4 => {
  const f = 1 / Math.tan(fovy / 2)
  const m = new Float32Array(16)
  m[0] = f / aspect
  m[5] = f
  m[10] = (far + near) / (near - far)
  m[11] = -1
  m[14] = (2 * far * near) / (near - far)
  return m
}
const lookAt = (eye: V3, at: V3): M4 => {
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
const multiply = (a: M4, b: M4): M4 => {
  const o = new Float32Array(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
  return o
}
const rotY = (t: number): M4 => {
  const c = Math.cos(t)
  const s = Math.sin(t)
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1])
}
const rotX = (t: number): M4 => {
  const c = Math.cos(t)
  const s = Math.sin(t)
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1])
}
const xform = (m: M4, p: V3): [number, number, number, number] => [
  m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
  m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
  m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15],
]
const hexToLinear = (h: string): V3 => {
  const n = parseInt(h.replace("#", ""), 16)
  const c = (v: number) => Math.pow(v / 255, 2.2)
  return [c((n >> 16) & 255), c((n >> 8) & 255), c(n & 255)]
}
// #endregion

// #region shaders
const VERT = `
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
const FRAG = `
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

const FOV = (30 * Math.PI) / 180
const HOLD = 0.38

export default function Bouquet3D({
  keys,
  keysTall,
  frames,
  card,
  nav,
  height = "100svh",
  sceneScroll = 1.15,
  background = "#FDFDFE",
  fade = "#EEF6FF",
  onFocusChange,
  className = "",
}: Bouquet3DProps) {
  const rootRef = React.useRef<HTMLElement | null>(null)
  const stageRef = React.useRef<HTMLDivElement | null>(null)
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const cardRef = React.useRef<HTMLDivElement | null>(null)
  const [active, setActive] = React.useState(0)
  const [focus, setFocus] = React.useState<number | null>(null)
  const [reduced, setReduced] = React.useState(false)
  const SCENES = keys.length

  /** foco pedido de fora (legenda, toque) — vence o cursor */
  const pinned = React.useRef<number | null>(null)
  const look = React.useRef({ keys, keysTall, fade, reduced, onFocusChange })
  look.current = { keys, keysTall, fade, reduced, onFocusChange }

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])

  React.useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    const canvas = canvasRef.current
    const cardEl = cardRef.current
    if (!root || !stage || !canvas || !cardEl) return

    const mesh = buildBouquet()

    // ---- GL ----------------------------------------------------------------
    let gl: WebGLRenderingContext | null = null
    let ctx2d: CanvasRenderingContext2D | null = null
    let prog: WebGLProgram | null = null
    let vbo: WebGLBuffer | null = null
    let ibo: WebGLBuffer | null = null
    const loc: Record<string, WebGLUniformLocation | null> = {}
    const initGL = () => {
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
    if (!initGL()) {
      gl = null
      ctx2d = canvas.getContext("2d")
    }
    const onLost = (e: Event) => {
      e.preventDefault()
      gl = null
    }
    const onRestored = () => {
      if (!initGL()) gl = null
    }
    canvas.addEventListener("webglcontextlost", onLost)
    canvas.addEventListener("webglcontextrestored", onRestored)

    // ---- medidas -------------------------------------------------------------
    let W = 1
    let H = 1
    let dpr = 1
    /** 1 = resolução cheia; cai sozinho se a máquina não acompanhar */
    let quality = 1
    let slow = 0
    let sampled = 0
    const measure = () => {
      const sr = stage.getBoundingClientRect()
      W = Math.max(1, sr.width)
      H = Math.max(1, sr.height)
      // telas pequenas têm DPR alto e GPU modesta: o teto é menor lá
      dpr = Math.min(window.devicePixelRatio || 1, W < 768 ? 1.6 : 2) * quality
      const cw = Math.round(W * dpr)
      const ch = Math.round(H * dpr)
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw
        canvas.height = ch
      }
    }
    const ro = new ResizeObserver(measure)
    ro.observe(stage)
    let cardW = 330
    let cardH = 360
    const cro = new ResizeObserver(() => {
      cardW = cardEl.offsetWidth
      cardH = cardEl.offsetHeight
    })
    cro.observe(cardEl)
    measure()

    const items = Array.from(stage.querySelectorAll<HTMLElement>("[data-sc]")).map((el) => ({
      el,
      scene: Number(el.dataset.sc),
      fx: el.dataset.fx as Fx,
      delay: Number(el.dataset.d) || 0,
      last: -1,
    }))

    // ---- entrada -----------------------------------------------------------------
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, sx: -1, sy: -1, inside: false, type: "mouse" }
    let spin = 0
    let spinVel = 0
    let drag: { id: number; x: number; moved: number } | null = null
    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect()
      pointer.sx = e.clientX - r.left
      pointer.sy = e.clientY - r.top
      pointer.tx = (pointer.sx / r.width) * 2 - 1
      pointer.ty = (pointer.sy / r.height) * 2 - 1
      pointer.inside = true
      pointer.type = e.pointerType
      if (drag && drag.id === e.pointerId) {
        spinVel += (e.clientX - drag.x) * 0.0022
        drag.moved += Math.abs(e.clientX - drag.x)
        drag.x = e.clientX
      }
    }
    const onLeave = () => {
      pointer.inside = false
    }
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (t.closest("a,button,[data-card]")) return
      if (e.pointerType === "mouse" && e.button === 0) {
        drag = { id: e.pointerId, x: e.clientX, moved: 0 }
        stage.style.cursor = "grabbing"
      }
    }
    // toque: um tap fixa a flor tocada; tap no vazio fecha
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (t.closest("a,button,[data-card]")) return
      if (drag && drag.moved > 6) return
      const r = stage.getBoundingClientRect()
      const id = pick(e.clientX - r.left, e.clientY - r.top)
      pinned.current = id
    }
    const onUp = () => {
      setTimeout(() => (drag = null), 0)
      stage.style.cursor = ""
    }
    stage.addEventListener("pointermove", onMove)
    stage.addEventListener("pointerleave", onLeave)
    stage.addEventListener("pointerdown", onDown)
    stage.addEventListener("click", onClick)
    window.addEventListener("pointerup", onUp)

    // ---- projeção dos pontos de toque --------------------------------------------
    type Proj = { id: number; x: number; y: number; r: number; w: number }
    let proj: Proj[] = []
    const pick = (x: number, y: number) => {
      let best: Proj | null = null
      for (const h of proj) {
        const d = Math.hypot(h.x - x, h.y - y)
        if (d > h.r) continue
        if (!best || h.w < best.w) best = h
      }
      return best ? best.id : null
    }

    // ---- loop -----------------------------------------------------------------
    let raf = 0
    let running = false
    let visible = true
    let last = performance.now()
    const born = last
    let time = 0
    let prog01 = -1
    let shownScene = -1
    let focusId: number | null = null
    let shownFocus: number | null = null
    let amt = 0
    let cardOpacity = 0

    const keyAt = (coord: number, tall: boolean): BouquetKey => {
      const K = look.current.keys
      const T = look.current.keysTall
      const n = K.length
      const i = Math.max(0, Math.min(n - 1, Math.floor(coord)))
      const j = Math.min(n - 1, i + 1)
      const f = coord - i
      const a = { ...K[i], ...(tall && T ? T[i] : {}) }
      const b = { ...K[j], ...(tall && T ? T[j] : {}) }
      const l = (x: number, y: number) => x + (y - x) * f
      return { spin: l(a.spin, b.spin), el: l(a.el, b.el), size: l(a.size, b.size), ox: l(a.ox, b.ox), oy: l(a.oy, b.oy) }
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const raw = now - last
      const dt = Math.min(0.05, raw / 1000)
      if (quality > 0.55 && raw < 200) {
        sampled++
        if (raw > 24) slow++
        if (sampled >= 90) {
          if (slow > 30) {
            quality = Math.max(0.55, quality - 0.2)
            measure()
          }
          sampled = 0
          slow = 0
        }
      }
      last = now
      const L = look.current
      const moving = !L.reduced
      if (moving) time += dt

      const r = root.getBoundingClientRect()
      const p = progressFrom(r.top, r.height, H)
      prog01 = prog01 < 0 || L.reduced ? p : prog01 + (p - prog01) * (1 - Math.exp(-dt * 9))
      const coord = sceneCoord(prog01, L.keys.length, HOLD)
      const scene = Math.round(coord)
      if (scene !== shownScene) {
        if (shownScene !== -1) pinned.current = null
        shownScene = scene
        setActive(scene)
      }

      // câmera
      const tall = H > W * 1.05
      const k = keyAt(coord, tall)
      // em retrato, "size" vale como num celular (~375×812); num tablet em pé o
      // buquê não engole a tela
      if (tall) k.size *= Math.min(1.1, Math.pow(H / W / 2.165, 0.65))
      const hover = pointer.inside && pointer.type === "mouse"
      pointer.x += ((hover ? pointer.tx : 0) - pointer.x) * (1 - Math.exp(-dt * 3))
      pointer.y += ((hover ? pointer.ty : 0) - pointer.y) * (1 - Math.exp(-dt * 3))
      // com uma flor em destaque o buquê quase para de girar, para dar para ler
      const calm = 1 - amt * 0.85
      if (moving) {
        spin += spinVel + dt * 0.06 * calm
        spinVel *= Math.exp(-dt * 3)
      } else {
        spin += spinVel
        spinVel = 0
      }
      const px = moving ? pointer.x * calm : 0
      const py = moving ? pointer.y * calm : 0
      const minDim = Math.min(W, H)
      const dist = (mesh.radius * H) / (k.size * minDim * Math.tan(FOV / 2))
      const el = Math.max(-80, Math.min(85, k.el + py * 6)) * (Math.PI / 180)
      const eye: V3 = [HEART[0], HEART[1] + Math.sin(el) * dist, HEART[2] + Math.cos(el) * dist]
      const P = perspective(FOV, W / H, Math.max(0.05, dist - mesh.radius * 1.6), dist + mesh.radius * 1.6)
      const vp = multiply(P, lookAt(eye, HEART))
      const model = multiply(rotY(k.spin + spin + px * 0.25), rotX(py * 0.04))
      const mvp = multiply(vp, model)
      const bloom = L.reduced ? 1 : clamp01((now - born) / 3200)

      // pontos de toque na tela
      proj = mesh.hits.map((h) => {
        const c = xform(mvp, h.p)
        const sx = ((c[0] / c[3] + k.ox) * 0.5 + 0.5) * W
        const sy = (0.5 - (c[1] / c[3] + k.oy) * 0.5) * H
        const rr = ((h.r * P[5]) / c[3]) * (H / 2)
        return { id: h.id, x: sx, y: sy, r: rr * (bloom > 0.8 ? 1 : 0), w: c[3] }
      })

      // foco: legenda/toque > cursor
      const hovered = pointer.inside && pointer.type === "mouse" && !drag ? pick(pointer.sx, pointer.sy) : null
      const want = pinned.current ?? hovered
      if (want !== null) focusId = want
      amt += ((want !== null ? 1 : 0) - amt) * (1 - Math.exp(-dt * (want !== null ? 10 : 6)))
      if (want === null && amt < 0.02) focusId = null
      stage.style.cursor = drag ? "grabbing" : hovered !== null ? "pointer" : ""
      const shown = want
      if (shown !== shownFocus) {
        shownFocus = shown
        if (shown !== null) setFocus(shown)
        L.onFocusChange?.(shown)
      }

      // cartão acompanha a flor
      cardOpacity += ((want !== null ? 1 : 0) - cardOpacity) * (1 - Math.exp(-dt * 12))
      if (focusId !== null) {
        const cand = proj.filter((h) => h.id === focusId)
        let target = cand[0]
        if (focusId === 6 && cand.length) {
          target = cand.reduce((a, b) => {
            const da = Math.hypot(a.x - pointer.sx, a.y - pointer.sy)
            const db = Math.hypot(b.x - pointer.sx, b.y - pointer.sy)
            return pinned.current === null && hover ? (db < da ? b : a) : b.w < a.w ? b : a
          })
        }
        if (target) {
          const cw = cardW
          const chh = cardH
          let x: number
          let y: number
          if (W < 640) {
            x = (W - cw) / 2
            y = H - chh - 92
          } else {
            const right = target.x + target.r * 0.8 + 24
            x = right + cw < W - 24 ? right : target.x - target.r * 0.8 - 24 - cw
            x = Math.max(16, Math.min(W - cw - 16, x))
            y = Math.max(80, Math.min(H - chh - 24, target.y - chh * 0.45))
          }
          const lift = (1 - cardOpacity) * 14
          cardEl.style.transform = "translate(" + x.toFixed(1) + "px," + (y + lift).toFixed(1) + "px)"
        }
      }
      stage.dataset.focus = want !== null ? "1" : ""
      cardEl.style.opacity = cardOpacity.toFixed(3)
      cardEl.style.visibility = cardOpacity < 0.01 ? "hidden" : ""
      cardEl.style.pointerEvents = want !== null ? "auto" : "none"

      // desenho
      if (gl && prog) {
        const g = gl
        g.viewport(0, 0, canvas.width, canvas.height)
        g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT)
        const bg = hexToLinear(L.fade)
        g.uniformMatrix4fv(loc.u_vp, false, vp)
        g.uniformMatrix4fv(loc.u_model, false, model)
        g.uniform2f(loc.u_offset, k.ox, k.oy)
        g.uniform1f(loc.u_time, time)
        g.uniform1f(loc.u_bloom, bloom)
        g.uniform1f(loc.u_sway, moving ? 1 : 0)
        g.uniform1f(loc.u_focus, focusId ?? -1)
        g.uniform1f(loc.u_amt, amt)
        g.uniform3f(loc.u_eye, eye[0], eye[1], eye[2])
        g.uniform3f(loc.u_bg, bg[0], bg[1], bg[2])
        g.drawElements(g.TRIANGLES, mesh.index.length, g.UNSIGNED_INT, 0)
      } else if (ctx2d) {
        // sem WebGL: um buquê de pontos, ainda clicável
        const c = ctx2d
        c.setTransform(dpr, 0, 0, dpr, 0, 0)
        c.clearRect(0, 0, W, H)
        const cols = ["#C8163A", "#F2A7BE", "#F2B705", "#EC4E7A", "#8E63D6", "#F07A2E", "#E6EAF0"]
        for (const h of [...proj].sort((a, b) => b.w - a.w)) {
          c.globalAlpha = focusId === null || focusId === h.id ? 1 : 0.35
          c.fillStyle = cols[h.id] ?? "#999"
          c.beginPath()
          c.arc(h.x, h.y, h.r * 0.8, 0, Math.PI * 2)
          c.fill()
        }
        c.globalAlpha = 1
      }

      // texto dos quadros
      const still = L.reduced
      for (const it of items) {
        const v = reveal(coord, it.scene, it.delay)
        const q = Math.round(v * 500) / 500
        if (q === it.last) continue
        it.last = q
        const s = it.el.style
        const dir = coord < it.scene ? 1 : -1
        s.visibility = q <= 0 ? "hidden" : ""
        if (it.fx === "line") {
          s.transform = "scaleX(" + q + ")"
          s.opacity = String(Math.min(1, q * 2))
          continue
        }
        s.opacity = String(q)
        if (still || it.fx === "fade") continue
        if (it.fx === "clip") {
          const hid = ((1 - q) * 100).toFixed(1)
          s.clipPath = dir > 0 ? "inset(0 0 " + hid + "% 0)" : "inset(" + hid + "% 0 0 0)"
          s.transform = "translateY(" + ((1 - q) * 0.4 * dir).toFixed(3) + "em)"
        } else {
          s.transform = "translateY(" + ((1 - q) * 30 * dir).toFixed(1) + "px)"
          s.filter = q > 0.995 ? "" : "blur(" + ((1 - q) * 6).toFixed(1) + "px)"
        }
      }
    }

    const start = () => {
      if (running || !visible || document.hidden) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) start()
      else stop()
    })
    io.observe(root)
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener("visibilitychange", onVis)
    start()

    return () => {
      stop()
      io.disconnect()
      ro.disconnect()
      cro.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      stage.removeEventListener("pointermove", onMove)
      stage.removeEventListener("pointerleave", onLeave)
      stage.removeEventListener("pointerdown", onDown)
      stage.removeEventListener("click", onClick)
      window.removeEventListener("pointerup", onUp)
      canvas.removeEventListener("webglcontextlost", onLost)
      canvas.removeEventListener("webglcontextrestored", onRestored)
      const g = gl as WebGLRenderingContext | null
      if (g) {
        g.deleteBuffer(vbo)
        g.deleteBuffer(ibo)
        g.deleteProgram(prog)
      }
    }
  }, [])

  const jump = React.useCallback(
    (i: number) => {
      const root = rootRef.current
      const stage = stageRef.current
      if (!root || !stage) return
      const r = root.getBoundingClientRect()
      const travel = r.height - stage.clientHeight
      // mira o meio do "hold" do quadro
      const delta = (i / (SCENES - 1)) * travel + r.top
      window.scrollBy({ top: delta, behavior: reduced ? "auto" : "smooth" })
    },
    [SCENES, reduced],
  )
  const focusApi = React.useCallback((id: number | null) => {
    pinned.current = id
  }, [])
  const close = React.useCallback(() => {
    pinned.current = null
  }, [])

  return (
    <section
      ref={rootRef}
      className={"relative w-full " + className}
      style={{ height: "calc(" + height + " * " + (1 + (SCENES - 1) * sceneScroll).toFixed(3) + ")", background }}
    >
      <div ref={stageRef} className="sticky top-0 w-full overflow-hidden select-none" style={{ height }}>
        <canvas
          ref={canvasRef}
          aria-hidden
          className="absolute inset-0 block touch-pan-y"
          style={{ width: "100%", height: "100%" }}
        />
        {frames(sc, { focus: focusApi, jump })}

        <div
          ref={cardRef}
          data-card
          role="dialog"
          aria-live="polite"
          className="absolute left-0 top-0 z-20"
          style={{ opacity: 0, visibility: "hidden", willChange: "transform, opacity" }}
        >
          {focus !== null && card(focus, close)}
        </div>

        {nav && (
          <nav aria-label="Quadros" className="absolute right-[2.2vw] top-1/2 z-10 hidden -translate-y-1/2 flex-col items-end gap-1 md:flex">
            {nav.map((n, i) => (
              <button
                key={n}
                type="button"
                onClick={() => jump(i)}
                aria-current={active === i ? "step" : undefined}
                className="group flex cursor-pointer items-center gap-3 py-1.5 text-[10px] uppercase tracking-[0.22em] text-tinta/70"
              >
                <span className="translate-x-1.5 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:opacity-100">
                  {n}
                </span>
                <span
                  className={
                    "block h-px transition-all duration-500 " +
                    (active === i ? "w-9 bg-azul" : "w-3.5 bg-tinta/40 group-hover:w-6")
                  }
                />
              </button>
            ))}
          </nav>
        )}
      </div>
    </section>
  )
}

