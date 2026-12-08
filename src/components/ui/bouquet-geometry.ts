/**
 * Geometria procedural do buquê. Sem modelos, sem texturas: cada pétala é uma
 * superfície paramétrica, cada caule um tubo, cada mosquitinho uma esfera.
 *
 * Layout de vértice intercalado (STRIDE floats):
 *   pos 3 · normal 3 · cor 3 (linear) · aux 4 (s, fase, id, atraso) · pivô 4 (xyz, tipo)
 * tipo: 0 cabeça/folha (cresce a partir do pivô), 1 caule, 2 papel do embrulho, 3 laço
 */

import { TEMA } from "@/lib/site"

export type V3 = [number, number, number]

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const lerp3 = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
const sstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export const rng = (seed: number) => {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** sRGB hex → linear */
export const hex = (h: string): V3 => {
  const n = parseInt(h.replace("#", ""), 16)
  const c = (v: number) => Math.pow(v / 255, 2.2)
  return [c((n >> 16) & 255), c((n >> 8) & 255), c(n & 255)]
}

export const STRIDE = 17

type Ctx = { id: number; stagger: number; piv: V3; kind: number; phase: number }

class Mesh {
  v: number[] = []
  i: number[] = []
  n = 0
  push(p: V3, nr: V3, c: V3, s: number, x: Ctx) {
    this.v.push(
      p[0], p[1], p[2], nr[0], nr[1], nr[2], c[0], c[1], c[2],
      s, x.phase, x.id, x.stagger,
      x.piv[0], x.piv[1], x.piv[2], x.kind,
    )
    return this.n++
  }
  /** Grade u×v com normais por diferenças finitas. */
  surface(nu: number, nv: number, f: (u: number, v: number) => { p: V3; c: V3 }, x: Ctx) {
    const P: V3[][] = []
    const C: V3[][] = []
    for (let a = 0; a <= nu; a++) {
      P.push([])
      C.push([])
      for (let b = 0; b <= nv; b++) {
        const r = f(a / nu, b / nv)
        P[a].push(r.p)
        C[a].push(r.c)
      }
    }
    const start = this.n
    for (let a = 0; a <= nu; a++)
      for (let b = 0; b <= nv; b++) {
        const du = sub(P[Math.min(a + 1, nu)][b], P[Math.max(a - 1, 0)][b])
        const dv = sub(P[a][Math.min(b + 1, nv)], P[a][Math.max(b - 1, 0)])
        let nr = cross(du, dv)
        if (Math.hypot(nr[0], nr[1], nr[2]) < 1e-9) nr = [0, 1, 0]
        this.push(P[a][b], norm(nr), C[a][b], a / nu, x)
      }
    const W = nv + 1
    for (let a = 0; a < nu; a++)
      for (let b = 0; b < nv; b++) {
        const q = start + a * W + b
        this.i.push(q, q + W, q + 1, q + 1, q + W, q + W + 1)
      }
  }
  /** Tubo com referencial de transporte paralelo. */
  tube(pts: V3[], rad: (s: number) => number, col: (s: number) => V3, x: Ctx, seg = 6) {
    const n = pts.length
    const tan = (i: number) => norm(sub(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)]))
    let N = norm(cross(tan(0), Math.abs(tan(0)[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
    const rings: number[] = []
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1)
      const T = tan(i)
      N = norm(sub(N, mul(T, dot(N, T))))
      const B = cross(T, N)
      rings.push(this.n)
      const r = rad(s)
      const c = col(s)
      for (let k = 0; k <= seg; k++) {
        const a = (k / seg) * Math.PI * 2
        const nr = add(mul(N, Math.cos(a)), mul(B, Math.sin(a)))
        this.push(add(pts[i], mul(nr, r)), nr, c, s, x)
      }
    }
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < seg; k++) {
        const a = rings[i] + k
        const b = rings[i + 1] + k
        this.i.push(a, a + 1, b, a + 1, b + 1, b)
      }
  }
  sphere(c: V3, r: number, col: V3, x: Ctx, lat = 5, lon = 7, squash: V3 = [1, 1, 1]) {
    const start = this.n
    for (let a = 0; a <= lat; a++) {
      const th = (a / lat) * Math.PI
      for (let b = 0; b <= lon; b++) {
        const ph = (b / lon) * Math.PI * 2
        const nr: V3 = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]
        const p: V3 = [c[0] + nr[0] * r * squash[0], c[1] + nr[1] * r * squash[1], c[2] + nr[2] * r * squash[2]]
        this.push(p, nr, col, a / lat, x)
      }
    }
    const W = lon + 1
    for (let a = 0; a < lat; a++)
      for (let b = 0; b < lon; b++) {
        const q = start + a * W + b
        this.i.push(q, q + W, q + 1, q + 1, q + W, q + W + 1)
      }
  }
}

// ---------------------------------------------------------------------------
// pétala

type PetalOpts = {
  base: V3
  up: V3
  out: V3
  len: number
  width: number
  /** ângulo da tangente com o eixo da flor, no início e no fim */
  b0: number
  b1: number
  bendPow?: number
  /** encurvamento das bordas para dentro, fração da largura */
  cup: number
  /** dobra extra perto da ponta (pétala que vira para trás) */
  curl?: number
  ruffle?: number
  shape: (t: number) => number
  colIn: V3
  colOut: V3
  nu?: number
  nv?: number
}

const petal = (m: Mesh, o: PetalOpts, x: Ctx) => {
  const nu = o.nu ?? 14
  const nv = o.nv ?? 6
  const side = norm(cross(o.up, o.out))
  // linha central, integrada a partir do ângulo de dobra
  const C: V3[] = [o.base]
  const T: V3[] = []
  let p = o.base
  for (let k = 0; k <= nu; k++) {
    const t = k / nu
    const b = o.b0 + (o.b1 - o.b0) * Math.pow(t, o.bendPow ?? 1) + (o.curl ?? 0) * sstep(0.55, 1, t)
    const tg = norm(add(mul(o.up, Math.cos(b)), mul(o.out, Math.sin(b))))
    T.push(tg)
    if (k > 0) {
      p = add(p, mul(tg, o.len / nu))
      C.push(p)
    }
  }
  m.surface(nu, nv, (u, v) => {
    const k = Math.round(u * nu)
    const vv = v * 2 - 1
    const w = o.width * o.shape(u)
    const N = cross(side, T[k])
    let q = add(C[k], mul(side, vv * w))
    q = add(q, mul(N, -o.cup * vv * vv * w))
    if (o.ruffle) q = add(q, mul(N, Math.sin(vv * 5.5 + x.phase) * o.ruffle * u * u))
    const c = mul(lerp3(o.colIn, o.colOut, Math.pow(u, 0.8)), 1 - 0.1 * vv * vv)
    return { p: q, c }
  }, x)
}

const frame = (axis: V3) => {
  const up = norm(axis)
  const e1 = norm(cross(up, Math.abs(up[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
  const e2 = cross(up, e1)
  const dir = (th: number) => add(mul(e1, Math.cos(th)), mul(e2, Math.sin(th)))
  return { up, e1, e2, dir }
}

// ---------------------------------------------------------------------------
// flores

const GREEN = hex("#4E7A3A")
const GREEN_D = hex("#2F5226")

const ROSA_TONS: Record<string, [string, string, string]> = {
  vermelha: ["#7E0A22", "#C8163A", "#E8436A"],
  clara: ["#C9708A", "#F2B3C4", "#FCE4EB"],
  branca: ["#D9CBB8", "#F6F0E6", "#FFFFFF"],
}

const rosa = (m: Mesh, H: V3, A: V3, x: Ctx, r: () => number, tom = "vermelha") => {
  const [cDeep, cMid, cTip] = ROSA_TONS[tom] ?? ROSA_TONS.vermelha
  const { up, dir } = frame(A)
  const n = 24
  const deep = hex(cDeep)
  const mid = hex(cMid)
  const tip = hex(cTip)
  for (let k = 0; k < n; k++) {
    const f = k / (n - 1)
    const th = k * 2.39996 + (r() - 0.5) * 0.2
    const out = dir(th)
    petal(m, {
      base: add(add(H, mul(out, 0.015 + 0.06 * f)), mul(up, -0.09 * f)),
      up, out,
      len: 0.16 + 0.24 * f,
      width: 0.1 + 0.17 * f,
      b0: 0.12 + 0.55 * f,
      b1: 0.12 + 0.55 * f + (-0.45 + 1.5 * Math.pow(f, 1.4)),
      cup: 0.9 - 0.45 * f,
      curl: f > 0.5 ? 0.9 * (f - 0.5) : 0,
      ruffle: 0.012 * f,
      shape: (t) => Math.pow(Math.sin(Math.PI * (0.12 + 0.78 * t)), 0.55) * (0.62 + 0.38 * t),
      colIn: lerp3(deep, mid, f * 0.7),
      colOut: lerp3(mid, tip, f),
    }, { ...x, phase: r() * 6 })
  }
  // sépalas
  for (let k = 0; k < 5; k++) {
    const out = dir((k / 5) * Math.PI * 2 + 0.3)
    petal(m, {
      base: add(H, mul(up, -0.1)), up, out, len: 0.2, width: 0.035,
      b0: 1.6, b1: 2.4, cup: 0.2,
      shape: (t) => Math.pow(Math.sin(Math.PI * (0.1 + 0.9 * t)), 0.8) * (1 - 0.6 * t),
      colIn: GREEN_D, colOut: GREEN, nu: 6, nv: 2,
    }, x)
  }
}

const lirio = (m: Mesh, H: V3, A: V3, x: Ctx, r: () => number, _tom?: string) => {
  const { up, dir } = frame(A)
  const throat = hex("#C93C6B")
  const white = hex("#FFF3F6")
  for (let k = 0; k < 6; k++) {
    const th = (k / 6) * Math.PI * 2 + (k % 2) * 0.12
    const out = dir(th)
    const inner = k % 2 === 1
    petal(m, {
      base: add(H, mul(out, 0.03)), up, out,
      len: 0.62 + r() * 0.06,
      width: inner ? 0.15 : 0.12,
      b0: 0.42, b1: 2.05 + r() * 0.2, bendPow: 1.3,
      cup: 0.32, ruffle: inner ? 0.02 : 0.008,
      shape: (t) => Math.pow(Math.sin(Math.PI * (0.06 + 0.9 * t)), 0.75),
      colIn: throat, colOut: white, nu: 18,
    }, { ...x, phase: r() * 6 })
  }
  // estames e pistilo
  const fil = hex("#D9E6C2")
  const anther = hex("#A8471A")
  for (let k = 0; k < 7; k++) {
    const pist = k === 6
    const out = dir((k / 6) * Math.PI * 2 + 0.5)
    const L = pist ? 0.62 : 0.5
    const pts: V3[] = []
    let p = H
    for (let i = 0; i <= 16; i++) {
      const s = i / 16
      pts.push(p)
      const b = pist ? 0.25 + 0.3 * s : 0.3 + 0.75 * s
      p = add(p, mul(norm(add(mul(up, Math.cos(b)), mul(out, Math.sin(b)))), L / 16))
    }
    m.tube(pts, (s) => (pist ? 0.012 : 0.008) * (1 - 0.3 * s), () => fil, x, 5)
    const tip = pts[pts.length - 1]
    if (pist) m.sphere(tip, 0.025, hex("#6E8F3E"), x, 4, 6)
    else m.sphere(tip, 0.028, anther, x, 4, 6, [1.8, 0.6, 0.6])
  }
}

const girassol = (m: Mesh, H: V3, A: V3, x: Ctx, r: () => number, _tom?: string) => {
  const { up, e1, e2, dir } = frame(A)
  const R = 0.25
  const c0 = hex("#2A170B")
  const c1 = hex("#5A3212")
  const c2 = hex("#8C6A1C")
  // disco: cúpula com padrão de sementes em espiral
  m.surface(10, 28, (u, v) => {
    const rr = u * R
    const a = v * Math.PI * 2
    const p = add(add(H, mul(up, 0.06 * (1 - u * u))), add(mul(e1, Math.cos(a) * rr), mul(e2, Math.sin(a) * rr)))
    const seeds = 0.75 + 0.25 * Math.cos(rr * 140 + a * 13)
    const c = mul(u < 0.85 ? lerp3(c0, c1, u) : lerp3(c1, c2, (u - 0.85) / 0.15), seeds)
    return { p, c }
  }, x)
  const yIn = hex("#E89A00")
  const yOut = hex("#FFC83A")
  for (let ring = 0; ring < 2; ring++) {
    const n = 17
    for (let k = 0; k < n; k++) {
      const out = dir(((k + ring * 0.5) / n) * Math.PI * 2 + (r() - 0.5) * 0.1)
      petal(m, {
        base: add(add(H, mul(out, R * 0.93)), mul(up, -0.01 - ring * 0.02)), up, out,
        len: 0.3 + r() * 0.06,
        width: 0.065,
        b0: ring ? 1.45 : 1.3, b1: (ring ? 1.85 : 1.65) + r() * 0.2,
        cup: 0.3, curl: 0.15, ruffle: 0.01,
        shape: (t) => Math.pow(Math.sin(Math.PI * (0.05 + 0.92 * t)), 0.7),
        colIn: yIn, colOut: yOut, nu: 10, nv: 4,
      }, { ...x, phase: r() * 6 })
    }
  }
  // brácteas verdes por trás
  for (let k = 0; k < 14; k++) {
    const out = dir((k / 14) * Math.PI * 2 + 0.2)
    petal(m, {
      base: add(add(H, mul(out, R * 0.6)), mul(up, -0.06)), up, out, len: 0.16, width: 0.045,
      b0: 1.75, b1: 2.3, cup: 0.25,
      shape: (t) => Math.pow(Math.sin(Math.PI * (0.1 + 0.9 * t)), 0.6) * (1 - 0.5 * t),
      colIn: GREEN_D, colOut: GREEN, nu: 6, nv: 2,
    }, x)
  }
}

const GERBERA_TONS: Record<string, [string, string]> = {
  rosa: ["#D63262", "#F7729B"],
  laranja: ["#E2551B", "#FA9A55"],
  amarela: ["#E7A800", "#FFD84D"],
  vermelha: ["#B5121B", "#E8453C"],
}

const gerbera = (m: Mesh, H: V3, A: V3, x: Ctx, r: () => number, tom = "rosa") => {
  const [gIn, gOut] = GERBERA_TONS[tom] ?? GERBERA_TONS.rosa
  const { up, e1, e2, dir } = frame(A)
  const R = 0.075
  m.surface(5, 18, (u, v) => {
    const a = v * Math.PI * 2
    const p = add(add(H, mul(up, 0.025 * (1 - u * u))), add(mul(e1, Math.cos(a) * u * R), mul(e2, Math.sin(a) * u * R)))
    return { p, c: lerp3(hex("#1F2A12"), hex("#5B4A16"), u) }
  }, x)
  const outer = { i: hex(gIn), o: hex(gOut) }
  const inner = { i: hex("#F2C14E"), o: hex("#F59AB4") }
  for (let k = 0; k < 18; k++) {
    const out = dir((k / 18) * Math.PI * 2)
    petal(m, {
      base: add(H, mul(out, R * 0.9)), up, out, len: 0.09, width: 0.022,
      b0: 0.9, b1: 1.2, cup: 0.3,
      shape: (t) => Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * t)), 0.5),
      colIn: inner.i, colOut: inner.o, nu: 5, nv: 2,
    }, x)
  }
  for (let ring = 0; ring < 2; ring++) {
    const n = 22
    for (let k = 0; k < n; k++) {
      const out = dir(((k + ring * 0.5) / n) * Math.PI * 2)
      petal(m, {
        base: add(add(H, mul(out, R)), mul(up, -0.012 * ring)), up, out,
        len: 0.28 + r() * 0.04 - ring * 0.02,
        width: 0.042,
        b0: ring ? 1.5 : 1.38, b1: (ring ? 1.68 : 1.55) + r() * 0.12,
        cup: 0.18, curl: 0.05,
        shape: (t) => Math.pow(Math.sin(Math.PI * (0.04 + 0.92 * t)), 0.32),
        colIn: outer.i, colOut: outer.o, nu: 9, nv: 3,
      }, { ...x, phase: r() * 6 })
    }
  }
  for (let k = 0; k < 12; k++) {
    const out = dir((k / 12) * Math.PI * 2 + 0.2)
    petal(m, {
      base: add(H, mul(up, -0.03)), up, out, len: 0.1, width: 0.02,
      b0: 1.8, b1: 2.3, cup: 0.2,
      shape: (t) => 1 - 0.7 * t, colIn: GREEN_D, colOut: GREEN, nu: 4, nv: 2,
    }, x)
  }
}

const TULIPA_TONS: Record<string, [string, string, string]> = {
  lilas: ["#4A2A8E", "#8E63D6", "#C9B0F5"],
  rosa: ["#9C1B4E", "#E35D8F", "#F7B6CF"],
  branca: ["#BDB49C", "#F3EFE4", "#FFFFFF"],
  amarela: ["#C98A00", "#F5C518", "#FFE680"],
}

const tulipa = (m: Mesh, H: V3, A: V3, x: Ctx, r: () => number, tom = "lilas") => {
  const [tBase, tMid, tTip] = TULIPA_TONS[tom] ?? TULIPA_TONS.lilas
  const { up, dir } = frame(A)
  const base = hex(tBase)
  const mid = hex(tMid)
  const tip = hex(tTip)
  for (let k = 0; k < 6; k++) {
    const outer = k % 2 === 0
    const out = dir((k / 6) * Math.PI * 2)
    petal(m, {
      base: add(add(H, mul(out, outer ? 0.05 : 0.03)), mul(up, -0.02)), up, out,
      len: outer ? 0.44 : 0.41,
      width: outer ? 0.2 : 0.18,
      b0: outer ? 0.55 : 0.42, b1: outer ? -0.05 : -0.15, bendPow: 0.8,
      cup: 0.95,
      shape: (t) => Math.pow(Math.sin(Math.PI * (0.1 + 0.82 * t)), 0.55) * (0.7 + 0.3 * Math.sin(Math.PI * t)),
      colIn: lerp3(base, mid, 0.3), colOut: outer ? mid : tip,
    }, { ...x, phase: r() * 6 })
  }
  // folha larga, típica da tulipa
  const out = dir(2.2)
  petal(m, {
    base: add(H, mul(up, -0.55)), up, out, len: 0.6, width: 0.11,
    b0: 0.35, b1: 1.1, cup: 0.6, curl: 0.3,
    shape: (t) => Math.pow(Math.sin(Math.PI * (0.1 + 0.88 * t)), 0.7),
    colIn: GREEN_D, colOut: hex("#6F9A4C"), nu: 12, nv: 4,
  }, x)
}

const astromelia = (m: Mesh, H: V3, A: V3, x: Ctx, r: () => number, _tom?: string) => {
  const { up, dir } = frame(A)
  const florets = 3
  for (let f = 0; f < florets; f++) {
    const off = dir((f / florets) * Math.PI * 2 + 0.4)
    const axis = norm(add(up, mul(off, 0.75)))
    const P = add(H, add(mul(off, 0.12), mul(up, -0.02)))
    // pedicelo
    m.tube([add(H, mul(up, -0.12)), lerp3(add(H, mul(up, -0.12)), P, 0.5), P], () => 0.01, () => GREEN, x, 5)
    const fr = frame(axis)
    for (let k = 0; k < 6; k++) {
      const inner = k % 2 === 1
      const out = fr.dir((k / 6) * Math.PI * 2 + f)
      petal(m, {
        base: add(P, mul(out, 0.01)), up: fr.up, out,
        len: 0.2 + r() * 0.03,
        width: inner ? 0.055 : 0.07,
        b0: 0.4, b1: inner ? 1.0 : 1.25,
        cup: 0.45, curl: 0.2,
        shape: (t) => Math.pow(Math.sin(Math.PI * (0.08 + 0.85 * t)), 0.6) * (0.6 + 0.4 * t),
        colIn: inner ? hex("#F7C548") : hex("#E85D1C"),
        colOut: inner ? hex("#F59A4A") : hex("#F79A5C"),
        nu: 9, nv: 4,
      }, { ...x, phase: r() * 6 })
    }
    for (let k = 0; k < 6; k++) {
      const out = fr.dir((k / 6) * Math.PI * 2 + 0.3)
      const pts: V3[] = []
      let p = P
      for (let i = 0; i <= 8; i++) {
        pts.push(p)
        const b = 0.2 + 0.6 * (i / 8)
        p = add(p, mul(norm(add(mul(fr.up, Math.cos(b)), mul(out, Math.sin(b)))), 0.24 / 8))
      }
      m.tube(pts, () => 0.005, () => hex("#E9C9A0"), x, 4)
      m.sphere(pts[pts.length - 1], 0.012, hex("#5A2A1A"), x, 3, 5)
    }
  }
}

// ---------------------------------------------------------------------------
// buquê

export type Hit = { id: number; p: V3; r: number }

/** Ponto onde as hastes se juntam, sob o laço. */
const TIE: V3 = [0, -1.55, 0]

export const HEART: V3 = [0, -0.25, 0]

export type TipoFlor = "rosa" | "lirio" | "girassol" | "gerbera" | "tulipa" | "astromelia"

type Builder = (m: Mesh, H: V3, A: V3, x: Ctx, r: () => number, tom?: string) => void

/**
 * Por tipo: quem modela, o raio de toque e a escala. As cabeças são modeladas
 * em escala "botânica"; a escala dá presença a elas dentro do buquê.
 */
const TIPOS: Record<TipoFlor, { build: Builder; hitR: number; scale: number }> = {
  rosa: { build: rosa, hitR: 0.36, scale: 1.75 },
  lirio: { build: lirio, hitR: 0.5, scale: 1.45 },
  girassol: { build: girassol, hitR: 0.5, scale: 1.6 },
  gerbera: { build: gerbera, hitR: 0.38, scale: 1.6 },
  tulipa: { build: tulipa, hitR: 0.3, scale: 1.65 },
  astromelia: { build: astromelia, hitR: 0.36, scale: 1.6 },
}

export type Cabeca = { id: number; tipo: TipoFlor; tom?: string; escala?: number; head: V3; axis: V3 }

export type Receita = {
  cabecas: Cabeca[]
  /** ramos de gipsófila nos vãos */
  gipsofila: number
  /** id usado pelos ramos de gipsófila (foco/hover) */
  gipsofilaId?: number
  seed?: number
}

/** Escala uniforme, em torno de C, dos vértices escritos a partir de `from`. */
const scaleFrom = (m: Mesh, from: number, C: V3, k: number) => {
  for (let i = from; i < m.v.length; i += STRIDE)
    for (let a = 0; a < 3; a++) m.v[i + a] = C[a] + (m.v[i + a] - C[a]) * k
}

/** O buquê do hero: uma flor de cada, arrumada à mão. */
export const RECEITA_COMPLETA: Receita = {
  cabecas: [
    { id: 0, tipo: "rosa", head: [0.05, 0.78, 0.18], axis: [0.05, 1, 0.35] },
    { id: 1, tipo: "lirio", head: [-0.82, 0.5, -0.15], axis: [-0.75, 0.75, 0.05] },
    { id: 2, tipo: "girassol", head: [0.62, 0.72, -0.48], axis: [0.45, 0.8, 0.15] },
    { id: 3, tipo: "gerbera", head: [0.82, 0.28, 0.55], axis: [0.6, 0.55, 0.65] },
    { id: 4, tipo: "tulipa", head: [-0.5, 0.28, 0.72], axis: [-0.35, 0.85, 0.35] },
    { id: 5, tipo: "astromelia", head: [-0.2, 0.92, -0.72], axis: [-0.15, 0.85, -0.5] },
  ],
  gipsofila: 7,
  gipsofilaId: 6,
}

/**
 * Monta uma receita a partir de uma lista de flores: a primeira vai no alto,
 * no meio; as demais formam uma coroa em volta, alternando altura, como uma
 * florista faria. A ordem da lista é a ordem de importância.
 */
export const receita = (flores: { tipo: TipoFlor; tom?: string; escala?: number }[], gipsofila = 0, seed = 3): Receita => {
  const r = rng(seed)
  const n = flores.length
  const coroa = n - 1
  const cabecas: Cabeca[] = flores.map((f, i) => {
    if (i === 0) return { id: 0, ...f, head: [0.02, 0.86, 0.12], axis: [0.03, 1, 0.3] }
    const a = ((i - 1) / Math.max(1, coroa)) * Math.PI * 2 + 0.5 + (r() - 0.5) * 0.25
    const alto = (i % 2 === 0 ? 0.6 : 0.4) + (r() - 0.5) * 0.08
    const raio = (coroa > 4 ? 0.74 : 0.66) + (r() - 0.5) * 0.08
    const x = Math.cos(a) * raio
    const z = Math.sin(a) * raio
    return { id: i, ...f, head: [x, alto, z], axis: [x * 0.95, 0.85, z * 0.95] }
  })
  return { cabecas, gipsofila, gipsofilaId: n, seed }
}

export const buildBouquet = (rec: Receita = RECEITA_COMPLETA) => {
  const SPECS = rec.cabecas
  const r = rng(rec.seed ?? 11)
  const m = new Mesh()
  const hits: Hit[] = []
  const gId = rec.gipsofilaId ?? SPECS.length
  const nFlowers = Math.max(SPECS.length + (rec.gipsofila ? 1 : 0), 1)
  const stagger = (id: number) => id / nFlowers

  const stemPts = (head: V3, k: number, bottomJitter: number) => {
    const ang = k * 2.4
    const bottom: V3 = [Math.cos(ang) * bottomJitter, -3.05 - r() * 0.08, Math.sin(ang) * bottomJitter]
    const tie: V3 = [TIE[0] + Math.cos(ang) * 0.035, TIE[1], TIE[2] + Math.sin(ang) * 0.035]
    const pts: V3[] = []
    for (let i = 0; i <= 8; i++) pts.push(lerp3(bottom, tie, i / 8))
    // da amarração até a flor: bezier quadrática
    const ctrl: V3 = [tie[0] + head[0] * 0.15, tie[1] + 0.9, tie[2] + head[2] * 0.15]
    for (let i = 1; i <= 18; i++) {
      const t = i / 18
      const a = lerp3(tie, ctrl, t)
      const b = lerp3(ctrl, head, t)
      pts.push(lerp3(a, b, t))
    }
    return pts
  }
  const stemCol = (s: number) => lerp3(hex("#557F3C"), hex("#6E9A4A"), s)

  SPECS.forEach((sp, k) => {
    const A = norm(sp.axis)
    const base = sub(sp.head, mul(A, 0.1))
    const t = TIPOS[sp.tipo]
    m.tube(stemPts(base, k, 0.1), () => (sp.tipo === "girassol" ? 0.028 : 0.02), stemCol,
      { id: sp.id, stagger: stagger(sp.id), piv: TIE, kind: 1, phase: 0 }, 6)
    const from = m.v.length
    t.build(m, sp.head, A, { id: sp.id, stagger: stagger(sp.id), piv: sp.head, kind: 0, phase: 0 }, r, sp.tom)
    const esc = t.scale * (sp.escala ?? 1)
    scaleFrom(m, from, sp.head, esc)
    hits.push({ id: sp.id, p: sp.head, r: t.hitR * esc })
  })

  // gipsófila: ramos espalhados nos vãos do buquê
  const gyps = rec.gipsofila
  const white = hex("#FFFFFF")
  const cream = hex("#F3EEDC")
  for (let g = 0; g < gyps; g++) {
    const ang = (g / gyps) * Math.PI * 2 + 0.35
    const rad = 0.95 + r() * 0.3
    const B: V3 = [Math.cos(ang) * rad, 0.05 + r() * 0.65, Math.sin(ang) * rad]
    const x: Ctx = { id: gId, stagger: stagger(gId) + g * 0.01, piv: B, kind: 0, phase: r() * 6 }
    m.tube(stemPts(B, g + 10, 0.13), () => 0.009, stemCol, { ...x, piv: TIE, kind: 1 }, 4)
    const out = norm([B[0], 0.9, B[2]])
    for (let b = 0; b < 5; b++) {
      const d = norm(add(out, [(r() - 0.5) * 1.2, (r() - 0.3) * 0.6, (r() - 0.5) * 1.2]))
      const L = 0.2 + r() * 0.18
      const end = add(B, mul(d, L))
      m.tube([B, lerp3(B, end, 0.5), end], () => 0.004, () => hex("#7C9A5A"), x, 3)
      const nf = 4 + Math.floor(r() * 4)
      for (let f = 0; f < nf; f++) {
        const c = add(end, [(r() - 0.5) * 0.12, (r() - 0.3) * 0.09, (r() - 0.5) * 0.12])
        m.tube([lerp3(B, end, 0.7), c], () => 0.003, () => hex("#8BA56A"), x, 3)
        m.sphere(c, 0.034 + r() * 0.016, r() > 0.3 ? white : cream, x, 4, 6)
      }
    }
    hits.push({ id: gId, p: add(B, mul(out, 0.24)), r: 0.3 })
  }

  // folhagem em volta da borda do embrulho
  for (let k = 0; k < 9; k++) {
    const ang = (k / 9) * Math.PI * 2 + 0.15
    const out: V3 = [Math.cos(ang), 0, Math.sin(ang)]
    const base: V3 = [out[0] * 0.55, -0.35, out[2] * 0.55]
    petal(m, {
      base, up: [0, 1, 0], out, len: 0.6 + r() * 0.2, width: 0.13,
      b0: 0.75, b1: 1.75, cup: 0.35, curl: 0.25,
      shape: (t) => Math.pow(Math.sin(Math.PI * (0.06 + 0.92 * t)), 0.75),
      colIn: hex("#3F6A33"), colOut: hex("#7FA85C"), nu: 12, nv: 4,
    }, { id: -1, stagger: 0.2, piv: base, kind: 0, phase: r() * 6 })
  }

  // embrulho: cone de papel com pregas, borda ondulada e mais baixa na frente
  const wrapOut = hex(TEMA.embrulho)
  const wrapIn = hex(TEMA.embrulhoForro)
  const wx: Ctx = { id: -1, stagger: 0, piv: [0, -3, 0], kind: 2, phase: 0 }
  const yBot = -2.85
  m.surface(22, 72, (u, v) => {
    const a = v * Math.PI * 2
    const front = Math.max(0, Math.sin(a)) // +z é a frente
    const top = -0.15 - 0.55 * Math.pow(front, 1.6) + 0.07 * Math.sin(a * 5 + 0.8)
    const y = yBot + (top - yBot) * u
    const pleat = 1 + 0.06 * Math.abs(Math.sin(a * 6))
    const rr = (0.16 + 1.0 * Math.pow(u, 1.15)) * pleat
    const c = lerp3(wrapOut, mul(wrapOut, 0.82), 0.5 + 0.5 * Math.sin(a * 6))
    return { p: [Math.cos(a) * rr, y, Math.sin(a) * rr], c: u > 0.985 ? lerp3(c, wrapIn, 0.6) : c }
  }, wx)
  // forro claro: segunda camada um pouco por dentro, mais alta atrás
  m.surface(10, 48, (u, v) => {
    const a = Math.PI * (1.05 + 0.9 * v) // só a metade de trás
    const y = -1.4 + (0.05 + 0.08 * Math.sin(a * 4) + 1.45) * u
    const rr = (0.62 + 0.62 * u) * (1 + 0.04 * Math.sin(a * 9))
    return { p: [Math.cos(a) * rr, y, Math.sin(a) * rr], c: wrapIn }
  }, { ...wx, id: -1 })

  // laço na cor da fita do tema
  const rx: Ctx = { ...wx, kind: 3 }
  const lime = hex(TEMA.fita)
  const limeD = hex(TEMA.fitaEscura)
  const yTie = -1.75
  const rTie = 0.16 + 1.0 * Math.pow((yTie - yBot) / (-0.15 - yBot), 1.15) + 0.03
  m.surface(2, 48, (u, v) => {
    const a = v * Math.PI * 2
    const y = yTie - 0.07 + 0.14 * u
    const rr = rTie * (1 + 0.06 * Math.abs(Math.sin(a * 6)))
    return { p: [Math.cos(a) * rr, y, Math.sin(a) * rr], c: lerp3(limeD, lime, 0.5 + 0.5 * Math.sin(u * 3)) }
  }, rx)
  const knot: V3 = [0, yTie, rTie + 0.02]
  const loop = (side: number) => {
    m.surface(20, 2, (u, v) => {
      const a = u * Math.PI * 2
      const p: V3 = [side * (0.22 - 0.22 * Math.cos(a)), yTie + 0.16 * Math.sin(a) + 0.04, rTie + 0.06 + 0.05 * Math.sin(a * 0.5)]
      const w = (v - 0.5) * 0.11
      return { p: [p[0], p[1] + w * 0.25, p[2] + w], c: lerp3(lime, limeD, 0.3 * Math.abs(Math.sin(a))) }
    }, rx)
  }
  loop(1)
  loop(-1)
  for (const side of [-1, 1]) {
    m.surface(14, 2, (u, v) => {
      const p: V3 = [side * (0.05 + 0.18 * u), yTie - 0.55 * u, rTie + 0.06 + 0.12 * u + 0.04 * Math.sin(u * 7)]
      const w = (v - 0.5) * 0.1
      return { p: [p[0] + w * 0.3, p[1], p[2] + w], c: lerp3(lime, limeD, u * 0.5) }
    }, rx)
  }
  m.sphere(knot, 0.06, lime, rx, 5, 8, [1, 0.8, 0.7])

  // raio a partir do centro, para enquadrar a câmera
  let radius = 0
  for (let i = 0; i < m.v.length; i += STRIDE)
    radius = Math.max(radius, Math.hypot(m.v[i] - HEART[0], m.v[i + 1] - HEART[1], m.v[i + 2] - HEART[2]))

  return {
    data: new Float32Array(m.v),
    index: new Uint32Array(m.i),
    vertices: m.n,
    hits,
    radius,
  }
}
