import * as React from "react"

/** Adiciona `.visto` quando o elemento entra na tela (uma vez). */
export function useVisto<T extends HTMLElement>() {
  const ref = React.useRef<T | null>(null)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            ;(e.target as HTMLElement).classList.add("visto")
            io.unobserve(e.target)
          }
        }),
      { rootMargin: "0px 0px -12% 0px" },
    )
    el.querySelectorAll(".surge, .marca, .caminho").forEach((n) => io.observe(n))
    if (el.classList.contains("surge")) io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

/** Palavra com traço de marca-texto, desenhado como se fosse à mão. */
export function Marca({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={"marca " + className}>
      {children}
      <svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden>
        <path
          d="M3 12 C 40 6, 80 15, 120 9 S 180 7, 197 11"
          fill="none"
          style={{ stroke: "var(--color-destaque)" }}
          strokeWidth="13"
          strokeLinecap="round"
          pathLength={1}
        />
      </svg>
    </span>
  )
}

/** Rabisco de seta, para apontar coisas como alguém faria num papel. */
export function Seta({ className = "", cor = "currentColor" }: { className?: string; cor?: string }) {
  return (
    <svg viewBox="0 0 120 60" className={className} aria-hidden fill="none" stroke={cor} strokeWidth="2" strokeLinecap="round">
      <path d="M4 40 C 30 8, 70 6, 104 30" />
      <path d="M92 18 L 106 31 L 88 36" />
    </svg>
  )
}

/**
 * Símbolo da loja: cinco pétalas num traço só. Fica no lugar do logo enquanto
 * o cliente não manda o dele; as cores vêm do tema.
 */
export function Marcador({ size = 30, cor = "var(--color-marca)", miolo = "var(--color-destaque-escuro)" }: { size?: number; cor?: string; miolo?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden style={{ flex: "none" }}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path
          key={a}
          d="M20 20 C 22 12, 30 8, 33 12 C 35 15, 31 17, 29 14"
          fill="none"
          style={{ stroke: cor }}
          strokeWidth="2.6"
          strokeLinecap="round"
          transform={"rotate(" + a + " 20 20)"}
        />
      ))}
      <circle cx="20" cy="20" r="3" style={{ fill: miolo }} />
    </svg>
  )
}

export function WhatsIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.23 8.23 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.22-8.24 8.22Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  )
}

/** Botão principal: sempre leva ao WhatsApp com a mensagem do pedido pronta. */
export function BotaoZap({
  href,
  children,
  variante = "cheio",
  className = "",
}: {
  href: string
  children: React.ReactNode
  /** cheio: cor da marca · claro: sobre fundo escuro ou colorido · contorno: secundário */
  variante?: "cheio" | "claro" | "contorno"
  className?: string
}) {
  const estilos = {
    cheio:
      "bg-marca text-white hover:bg-marca-escura shadow-[0_8px_20px_-12px_rgba(132,36,58,0.75)] hover:shadow-[0_14px_28px_-14px_rgba(132,36,58,0.8)]",
    claro:
      "bg-papel text-tinta hover:bg-white shadow-[0_8px_20px_-12px_rgba(20,10,10,0.5)] hover:shadow-[0_14px_28px_-14px_rgba(20,10,10,0.55)]",
    contorno: "border border-tinta/25 text-tinta hover:border-tinta/60 hover:bg-white/60",
  }[variante]
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={
        "group inline-flex min-h-12 cursor-pointer items-center gap-2.5 rounded-full px-6 py-3 text-[15px] font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-300 ease-organico hover:-translate-y-0.5 active:translate-y-0 active:duration-100 " +
        estilos +
        " " +
        className
      }
    >
      {children}
    </a>
  )
}
