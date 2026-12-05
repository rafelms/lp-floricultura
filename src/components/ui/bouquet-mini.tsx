"use client"

import * as React from "react"
import { buildBouquet, HEART, type Receita, type V3 } from "./bouquet-geometry"
import { createRenderer, lookAt, multiply, perspective, rotX, rotY } from "./bouquet-gl"

/**
 * Um buquê 3D pequeno, para dentro de um card. Mesma luz e mesmo material do
 * buquê do hero, sem scroll: ele floresce ao aparecer, gira devagar e pode ser
 * girado arrastando para os lados. Monta a malha só quando entra em cena.
 */
export type BouquetMiniProps = {
  receita: Receita
  /** nome acessível, ex.: "Buquê sugerido: rosas vermelhas e gipsófila" */
  label: string
  className?: string
  /** onde o centro do buquê cai, em clip space; o padrão equilibra flores e embrulho */
  offsetY?: number
  /** raio do buquê como fração do menor lado */
  size?: number
}

const FOV = (28 * Math.PI) / 180

export default function BouquetMini({ receita, label, className = "", offsetY = 0.22, size = 1.32 }: BouquetMiniProps) {
  const wrapRef = React.useRef<HTMLDivElement | null>(null)
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const [semGL, setSemGL] = React.useState(false)

  React.useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const mesh = buildBouquet(receita)
    const gfx = createRenderer(canvas, mesh)
    if (!gfx.ok) {
      setSemGL(true)
      gfx.dispose()
      return
    }

    let W = 1
    let H = 1
    const measure = () => {
      const r = wrap.getBoundingClientRect()
      W = Math.max(1, r.width)
      H = Math.max(1, r.height)
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
      const cw = Math.round(W * dpr)
      const ch = Math.round(H * dpr)
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw
        canvas.height = ch
      }
    }
    const ro = new ResizeObserver(measure)
    ro.observe(wrap)
    measure()

    // arrastar para girar (mouse e toque); o scroll vertical continua livre
    let spin = -0.5
    let vel = 0
    let drag: { id: number; x: number } | null = null
    const onDown = (e: PointerEvent) => {
      drag = { id: e.pointerId, x: e.clientX }
      wrap.setPointerCapture(e.pointerId)
      wrap.style.cursor = "grabbing"
    }
    const onMove = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return
      vel += (e.clientX - drag.x) * 0.004
      drag.x = e.clientX
    }
    const onUp = () => {
      drag = null
      wrap.style.cursor = ""
    }
    wrap.addEventListener("pointerdown", onDown)
    wrap.addEventListener("pointermove", onMove)
    wrap.addEventListener("pointerup", onUp)
    wrap.addEventListener("pointercancel", onUp)

    // O laço roda enquanto o componente existe (ele só é montado com o painel
    // aberto) e só desenha quando o canvas está na tela. Antes havia um
    // IntersectionObserver que pausava o laço: como o painel abre a partir de
    // altura zero (overflow escondido), às vezes ele dizia "fora da tela" e não
    // avisava de novo, deixando o buquê parado no primeiro quadro.
    const naTela = () => {
      const r = wrap.getBoundingClientRect()
      return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth && r.height > 0
    }
    let raf = 0
    let running = false
    let last = performance.now()
    const born = last
    let time = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!naTela()) return
      if (!reduced) time += dt
      spin += vel + (reduced || drag ? 0 : dt * 0.22)
      vel *= Math.exp(-dt * 4)

      const minDim = Math.min(W, H)
      const dist = (mesh.radius * H) / (size * minDim * Math.tan(FOV / 2))
      const el = (14 * Math.PI) / 180
      const eye: V3 = [HEART[0], HEART[1] + Math.sin(el) * dist, HEART[2] + Math.cos(el) * dist]
      const P = perspective(FOV, W / H, Math.max(0.05, dist - mesh.radius * 1.6), dist + mesh.radius * 1.6)
      const vp = multiply(P, lookAt(eye, HEART))
      const model = multiply(rotY(spin), rotX(0))
      const bloom = reduced ? 1 : Math.min(1, (now - born) / 2400)
      gfx.draw({ vp, model, offset: [0, offsetY], time, bloom, sway: reduced ? 0 : 1, eye })
    }
    const start = () => {
      if (running || document.hidden) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener("visibilitychange", onVis)
    start()

    return () => {
      stop()
      ro.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      wrap.removeEventListener("pointerdown", onDown)
      wrap.removeEventListener("pointermove", onMove)
      wrap.removeEventListener("pointerup", onUp)
      wrap.removeEventListener("pointercancel", onUp)
      gfx.dispose()
    }
  }, [receita, offsetY, size])

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={label}
      className={"relative cursor-grab touch-pan-y select-none " + className}
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 block size-full" />
      {semGL && (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-[14px] text-tinta-suave">
          Seu navegador não mostra o buquê em 3D, mas a floricultura manda fotos pelo WhatsApp.
        </p>
      )}
    </div>
  )
}
