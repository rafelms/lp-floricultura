"use client"

import * as React from "react"
import { buildBouquet, HEART, type V3 } from "./bouquet-geometry"
import { createRenderer, lookAt, multiply, perspective, rotX, rotY, xform } from "./bouquet-gl"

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
  background = "#FBF7F1",
  fade = "#F4EAE4",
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

    // ---- GL, com plano B em 2D ------------------------------------------------
    const gfx = createRenderer(canvas, mesh)
    const ctx2d = gfx.ok ? null : canvas.getContext("2d")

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
    // arrastar na horizontal gira (mouse e dedo; o scroll vertical segue livre pelo
    // touch-action: pan-y). Um toque curto, sem arrastar, fixa a flor tocada; no
    // vazio, fecha. O toque é detectado aqui, sem depender do evento "click", que o
    // Safari do iPhone não dispara sobre um canvas.
    let drag: { id: number; x: number; y: number; moved: number; t: number } | null = null
    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect()
      pointer.sx = e.clientX - r.left
      pointer.sy = e.clientY - r.top
      pointer.tx = (pointer.sx / r.width) * 2 - 1
      pointer.ty = (pointer.sy / r.height) * 2 - 1
      pointer.inside = true
      pointer.type = e.pointerType
      if (drag && drag.id === e.pointerId) {
        const dx = e.clientX - drag.x
        spinVel += dx * (e.pointerType === "mouse" ? 0.0022 : 0.003)
        drag.moved += Math.abs(dx) + Math.abs(e.clientY - drag.y)
        drag.x = e.clientX
        drag.y = e.clientY
      }
    }
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") pointer.inside = false
    }
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (t.closest("a,button,[data-card]")) return
      if (e.pointerType === "mouse" && e.button !== 0) return
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, t: performance.now() }
      if (e.pointerType === "mouse") stage.style.cursor = "grabbing"
    }
    const onUp = (e: PointerEvent) => {
      const d = drag
      drag = null
      stage.style.cursor = ""
      if (!d || d.id !== e.pointerId) return
      if (d.moved > 10 || performance.now() - d.t > 600) return
      const r = stage.getBoundingClientRect()
      pinned.current = pick(e.clientX - r.left, e.clientY - r.top)
    }
    // o navegador assumiu o gesto (scroll vertical): não é toque nem arraste
    const onCancel = () => {
      drag = null
      stage.style.cursor = ""
    }
    stage.addEventListener("pointermove", onMove)
    stage.addEventListener("pointerleave", onLeave)
    stage.addEventListener("pointerdown", onDown)
    window.addEventListener("pointerup", onUp)
    window.addEventListener("pointercancel", onCancel)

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
      if (gfx.ok) {
        gfx.draw({
          vp, model, offset: [k.ox, k.oy], time, bloom, sway: moving ? 1 : 0,
          focus: focusId ?? -1, amt, eye, fade: L.fade,
        })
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
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onCancel)
      gfx.dispose()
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
                    (active === i ? "w-9 bg-marca" : "w-3.5 bg-tinta/40 group-hover:w-6")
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

