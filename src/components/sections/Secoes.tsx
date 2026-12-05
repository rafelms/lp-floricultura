import * as React from "react"
import { Cake, Camera, ChevronDown, Clock, Flower2, Heart, HeartHandshake, MapPin, MessageCircleHeart, PenLine, Sparkles, Sun, Truck } from "lucide-react"
import BouquetMini from "@/components/ui/bouquet-mini"
import { RECEITA_COMPLETA, receita, type Receita } from "@/components/ui/bouquet-geometry"
import { FLORES, LOJA, whatsappLink } from "@/lib/site"
import { BotaoZap, Marca, Marcador, Seta, WhatsIcon, useVisto } from "./bits"

/* --------------------------------------------------------------------------
 * Cabeçalho
 * ------------------------------------------------------------------------ */
const LINKS = [
  { id: "ocasioes", nome: "Ocasiões" },
  { id: "flores", nome: "As flores" },
  { id: "como-pedir", nome: "Como pedir" },
  { id: "onde", nome: "Onde estamos" },
]

/**
 * Rolagem suave até uma âncora, com aceleração e freio (easeInOutCubic) e
 * duração proporcional à distância. Respeita "reduzir movimento" e desconta a
 * altura do cabeçalho fixo. Qualquer gesto do usuário (roda, toque, tecla)
 * interrompe a animação.
 */
function rolarAte(hash: string) {
  const alvo = hash === "#topo" ? 0 : document.querySelector(hash)
  if (alvo === null) return false
  const cab = document.querySelector("header")?.offsetHeight ?? 0
  const topo = typeof alvo === "number" ? 0 : alvo.getBoundingClientRect().top + window.scrollY - cab
  const inicio = window.scrollY
  const dist = Math.max(0, topo) - inicio
  history.pushState(null, "", hash)
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(dist) < 2) {
    window.scrollTo(0, inicio + dist)
    return true
  }
  const dur = Math.min(1300, 520 + Math.sqrt(Math.abs(dist)) * 9)
  const t0 = performance.now()
  let raf = 0
  const parar = () => {
    cancelAnimationFrame(raf)
    window.removeEventListener("wheel", parar)
    window.removeEventListener("touchstart", parar)
    window.removeEventListener("keydown", parar)
  }
  window.addEventListener("wheel", parar, { passive: true })
  window.addEventListener("touchstart", parar, { passive: true })
  window.addEventListener("keydown", parar)
  const passo = (agora: number) => {
    const t = Math.min(1, (agora - t0) / dur)
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
    window.scrollTo(0, inicio + dist * e)
    if (t < 1) raf = requestAnimationFrame(passo)
    else parar()
  }
  raf = requestAnimationFrame(passo)
  return true
}

export function Cabecalho() {
  const [rolou, setRolou] = React.useState(false)
  const [atual, setAtual] = React.useState<string | null>(null)
  React.useEffect(() => {
    const on = () => {
      setRolou(window.scrollY > 24)
      // seção atual: a última cujo topo já passou do terço de cima da tela
      let ativo: string | null = null
      for (const l of LINKS) {
        const el = document.getElementById(l.id)
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.35) ativo = l.id
      }
      const fim = document.getElementById("onde")
      if (fim && fim.getBoundingClientRect().bottom < 0) ativo = null
      setAtual(ativo)
    }
    on()
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])
  const clique = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const hash = e.currentTarget.getAttribute("href")
    if (!hash?.startsWith("#") || e.metaKey || e.ctrlKey || e.shiftKey) return
    if (rolarAte(hash)) e.preventDefault()
  }
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      {/* vidro do cabeçalho: uma camada à parte (e não o próprio header) que
          também sobe 160px acima da tela. No iPhone o Safari desenha a página
          atrás da barra de status; sem isso, o texto que rola passa nítido
          atrás do relógio. */}
      <div
        aria-hidden
        className={
          "pointer-events-none absolute inset-x-0 -top-40 bottom-0 transition-[opacity,box-shadow] duration-500 ease-organico " +
          "bg-papel/70 backdrop-blur-xl backdrop-saturate-150 " +
          (rolou ? "opacity-100 shadow-[0_1px_0_rgba(14,34,51,0.08)]" : "opacity-0")
        }
      />
      <div className="relative mx-auto flex h-16 max-w-[1320px] items-center justify-between px-[5vw] md:h-20">
        <a href="#topo" onClick={clique} className="flex items-center gap-2.5 transition-opacity duration-300 hover:opacity-80" aria-label={LOJA.nome + " — início"}>
          <Marcador size={28} />
          <span className="font-script text-[34px] leading-none text-tinta [word-spacing:0.15em]">Flores &amp; Cia</span>
        </a>
        <nav aria-label="Principal" className="hidden items-center gap-8 text-[14px] font-semibold lg:flex">
          {LINKS.map((l) => (
            <a
              key={l.id}
              href={"#" + l.id}
              onClick={clique}
              aria-current={atual === l.id ? "location" : undefined}
              className={"link-nav " + (atual === l.id ? "text-tinta" : "text-tinta/70")}
            >
              {l.nome}
            </a>
          ))}
        </nav>
        <a
          href={whatsappLink("Oi! Vim pelo site e queria fazer um pedido.")}
          target="_blank"
          rel="noreferrer"
          className="group/zap inline-flex min-h-11 items-center gap-2 rounded-full border border-tinta/15 bg-papel px-4 text-[14px] font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-500 ease-organico hover:-translate-y-px hover:border-azul/60 hover:bg-azul-nevoa hover:text-azul hover:shadow-[0_10px_24px_-14px_rgba(0,153,255,0.7)] active:translate-y-0 active:duration-150"
        >
          <WhatsIcon className="size-4 text-azul transition-transform duration-500 ease-organico group-hover/zap:-rotate-12 group-hover/zap:scale-110" />
          <span className="hidden sm:inline">Pedir no WhatsApp</span>
          <span className="sm:hidden">Pedir</span>
        </a>
      </div>
    </header>
  )
}

/* --------------------------------------------------------------------------
 * Faixa corrida
 * ------------------------------------------------------------------------ */
export function Faixa() {
  const itens = ["flores frescas toda semana", "cartão escrito à mão", "entrega em toda Palmas", "foto do buquê antes de sair", "feito com calma"]
  const linha = [...itens, ...itens]
  return (
    <div className="relative z-10 -my-px overflow-hidden bg-azul py-4 text-white" aria-hidden>
      <div className="faixa flex w-max items-center gap-10 whitespace-nowrap">
        {[...linha, ...linha].map((t, i) => (
          <span key={i} className="flex items-center gap-10 font-script text-[34px] leading-none">
            {t}
            <Flower2 className="size-5 text-lima" strokeWidth={1.6} />
          </span>
        ))}
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------
 * Ocasiões — cada card abre, em cascata, o buquê sugerido em 3D
 * ------------------------------------------------------------------------ */
type Ocasiao = {
  icone: React.ComponentType<{ className?: string; strokeWidth?: number }>
  titulo: string
  texto: string
  combo: string
  rot: string
  /** flores que aparecem no buquê, com a cor do ponto na legenda */
  legenda: { nome: string; cor: string }[]
  receita: Receita
}

const OCASIOES: Ocasiao[] = [
  {
    icone: Heart, titulo: "Amor", texto: "Para o começo, para os anos juntos, para o pedido.",
    combo: "Rosas vermelhas e gipsófila", rot: "-rotate-[1.5deg]",
    legenda: [{ nome: "Rosas vermelhas", cor: "#C8163A" }, { nome: "Gipsófila", cor: "#E6EAF0" }],
    receita: receita(
      [{ tipo: "rosa" }, { tipo: "rosa" }, { tipo: "rosa" }, { tipo: "rosa" }, { tipo: "rosa" }, { tipo: "rosa" }],
      7, 5,
    ),
  },
  {
    icone: Cake, titulo: "Aniversário", texto: "Mais um ano de alguém que faz falta quando não está.",
    combo: "Gérberas, astromélias e gipsófila", rot: "rotate-[1deg]",
    legenda: [
      { nome: "Gérberas coloridas", cor: "#EC4E7A" },
      { nome: "Astromélias", cor: "#F07A2E" },
      { nome: "Gipsófila", cor: "#E6EAF0" },
    ],
    receita: receita(
      [
        { tipo: "gerbera", tom: "laranja" }, { tipo: "astromelia" }, { tipo: "gerbera", tom: "rosa" },
        { tipo: "astromelia" }, { tipo: "gerbera", tom: "amarela" }, { tipo: "gerbera", tom: "rosa" },
      ],
      3, 8,
    ),
  },
  {
    icone: HeartHandshake, titulo: "Para a mãe", texto: "Um obrigado que não cabe só no abraço.",
    combo: "Lírios, rosas claras e gipsófila", rot: "-rotate-[0.6deg]",
    legenda: [{ nome: "Lírios", cor: "#F2A7BE" }, { nome: "Rosas claras", cor: "#F2B3C4" }, { nome: "Gipsófila", cor: "#E6EAF0" }],
    receita: receita(
      [{ tipo: "lirio" }, { tipo: "rosa", tom: "clara" }, { tipo: "rosa", tom: "clara" }, { tipo: "lirio" }, { tipo: "rosa", tom: "clara" }],
      4, 12,
    ),
  },
  {
    icone: Sun, titulo: "Amizade", texto: "Para quem segura a sua mão nos dias difíceis.",
    combo: "Girassóis, astromélias e gipsófila", rot: "rotate-[1.8deg]",
    legenda: [{ nome: "Girassóis", cor: "#F2B705" }, { nome: "Astromélias", cor: "#F07A2E" }, { nome: "Gipsófila", cor: "#E6EAF0" }],
    receita: receita(
      [{ tipo: "girassol", escala: 0.78 }, { tipo: "astromelia" }, { tipo: "girassol", escala: 0.82 }, { tipo: "astromelia" }, { tipo: "girassol", escala: 0.82 }],
      2, 4,
    ),
  },
  {
    icone: MessageCircleHeart, titulo: "Desculpa", texto: "Às vezes um buquê começa a conversa melhor.",
    combo: "Tulipas e gipsófila", rot: "-rotate-[1.2deg]",
    legenda: [{ nome: "Tulipas", cor: "#E35D8F" }, { nome: "Gipsófila", cor: "#E6EAF0" }],
    receita: receita(
      [
        { tipo: "tulipa", tom: "rosa" }, { tipo: "tulipa", tom: "branca" }, { tipo: "tulipa", tom: "lilas" },
        { tipo: "tulipa", tom: "rosa" }, { tipo: "tulipa", tom: "branca" }, { tipo: "tulipa", tom: "lilas" },
      ],
      6, 9,
    ),
  },
  {
    icone: Sparkles, titulo: "Só porque sim", texto: "Os melhores presentes não precisam de data.",
    combo: "Um de cada, como o buquê lá de cima", rot: "rotate-[0.8deg]",
    legenda: FLORES.map((f) => ({ nome: f.nome, cor: f.cor })),
    receita: RECEITA_COMPLETA,
  },
]

export function Ocasioes() {
  const ref = useVisto<HTMLElement>()
  const [aberta, setAberta] = React.useState<number | null>(null)
  return (
    <section ref={ref} id="ocasioes" className="relative bg-papel-quente px-[5vw] py-24 md:py-36">
      <div className="mx-auto max-w-[1200px]">
        <div className="grid gap-8 md:grid-cols-[1fr_1.1fr] md:items-end">
          <div className="surge">
            <p className="text-[11px] uppercase tracking-[0.28em] text-tinta-suave">Para quem é?</p>
            <h2 className="mt-4 text-[clamp(34px,4.6vw,64px)] font-titulo font-normal leading-[1.1] tracking-[-0.02em]">
              Todo buquê começa <br className="hidden md:block" />
              com <Marca>uma pessoa</Marca>
            </h2>
          </div>
          <p className="surge max-w-[46ch] text-[17px] leading-relaxed text-tinta-suave md:justify-self-end" style={{ "--atraso": "0.1s" } as React.CSSProperties}>
            Conte pra gente quem vai receber e o que você quer dizer. A partir daí a florista sugere
            as flores, as cores e o tamanho — e você aprova antes de montar.
          </p>
        </div>

        <ul className="mt-16 grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {OCASIOES.map((o, i) => (
            <li key={o.titulo} className="surge" style={{ "--atraso": i * 0.07 + "s" } as React.CSSProperties}>
              <CartaoOcasiao o={o} aberto={aberta === i} alternar={() => setAberta(aberta === i ? null : i)} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function CartaoOcasiao({ o, aberto, alternar }: { o: Ocasiao; aberto: boolean; alternar: () => void }) {
  const id = React.useId()
  const cardRef = React.useRef<HTMLDivElement | null>(null)
  // o 3D só existe enquanto o painel está aberto (e durante a animação de fechar)
  const [montado, setMontado] = React.useState(false)
  React.useEffect(() => {
    if (aberto) {
      setMontado(true)
      const t = setTimeout(() => {
        const el = cardRef.current
        if (!el) return
        const r = el.getBoundingClientRect()
        if (r.bottom > window.innerHeight - 16) el.scrollIntoView({ behavior: "smooth", block: "nearest" })
      }, 420)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setMontado(false), 520)
    return () => clearTimeout(t)
  }, [aberto])

  const pedido = "Oi! Quero o buquê sugerido para " + o.titulo.toLowerCase() + ": " + o.combo.toLowerCase() + "."
  return (
    <div
      ref={cardRef}
      className={
        "group relative flex flex-col rounded-[26px] border border-tinta/10 bg-papel p-7 transition duration-300 ease-organico hover:-translate-y-1 hover:rotate-0 hover:shadow-[0_22px_40px_-24px_rgba(14,34,51,0.45)] " +
        (aberto ? "rotate-0 shadow-[0_26px_50px_-28px_rgba(14,34,51,0.5)]" : o.rot)
      }
    >
      <span
        className={
          "grid size-12 place-items-center rounded-full transition " +
          (aberto ? "bg-lima text-tinta" : "bg-azul-nevoa text-azul group-hover:bg-lima group-hover:text-tinta")
        }
      >
        <o.icone className="size-5" strokeWidth={1.8} />
      </span>
      <h3 className="mt-6 font-script text-[46px] leading-none text-tinta">{o.titulo}</h3>
      <p className="mt-3 text-[15.5px] leading-relaxed text-tinta-suave">{o.texto}</p>

      <div className="mt-6 border-t border-dashed border-tinta/15 pt-4">
        <button
          type="button"
          onClick={alternar}
          aria-expanded={aberto}
          aria-controls={id}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-full text-left text-[13px] font-semibold text-tinta/80 transition hover:text-azul"
        >
          <span>Sugestão: {o.combo}</span>
          <span
            className={
              "grid size-9 shrink-0 place-items-center rounded-full border transition duration-300 ease-organico " +
              (aberto ? "rotate-180 border-transparent bg-azul text-white" : "border-tinta/15 text-azul group-hover:border-azul")
            }
            aria-hidden
          >
            <ChevronDown className="size-4" />
          </span>
        </button>
      </div>

      <div
        id={id}
        role="region"
        aria-label={"Buquê sugerido para " + o.titulo}
        className="grid transition-[grid-template-rows,opacity] duration-500 ease-organico"
        style={{ gridTemplateRows: aberto ? "1fr" : "0fr", opacity: aberto ? 1 : 0 }}
      >
        <div className="overflow-hidden">
          <div className="pt-4">
            <div className="relative overflow-hidden rounded-[22px] bg-[radial-gradient(120%_90%_at_50%_30%,#ffffff_0%,#eef6ff_55%,#d6ecff_100%)]">
              {montado && (
                <BouquetMini
                  receita={o.receita}
                  label={"Buquê sugerido: " + o.combo}
                  className="aspect-[4/5] w-full"
                />
              )}
              {!montado && <div className="aspect-[4/5] w-full" />}
              <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center font-script text-[22px] text-azul/80">
                arraste para girar
              </p>
            </div>
            <ul className="mt-4 flex flex-wrap gap-2">
              {o.legenda.map((l) => (
                <li key={l.nome} className="flex items-center gap-1.5 rounded-full bg-azul-nevoa px-3 py-1.5 text-[12.5px] font-semibold text-tinta/85">
                  <span className="size-2 rounded-full ring-1 ring-black/10" style={{ background: l.cor }} />
                  {l.nome}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <a
        href={whatsappLink(aberto ? pedido : "Oi! Quero um buquê para " + o.titulo.toLowerCase() + ". Vocês me ajudam a escolher?")}
        target="_blank"
        rel="noreferrer"
        className={
          "mt-5 inline-flex min-h-11 items-center gap-2 self-start text-[14px] font-bold transition " +
          (aberto ? "rounded-full bg-lima px-5 text-tinta shadow-[0_2px_0_#b9cc2e] hover:bg-[#d4e83e]" : "text-azul")
        }
      >
        {aberto ? (
          <>
            <WhatsIcon className="size-4" /> Pedir esse buquê
          </>
        ) : (
          <>
            Pedir esse <Seta className="h-4 w-8 transition-transform duration-300 group-hover:translate-x-1" />
          </>
        )}
      </a>
    </div>
  )
}

/* --------------------------------------------------------------------------
 * As flores (lista editorial — também é a versão acessível do buquê 3D)
 * ------------------------------------------------------------------------ */
export function Flores() {
  const ref = useVisto<HTMLElement>()
  const [aberta, setAberta] = React.useState<number | null>(0)
  return (
    <section ref={ref} id="flores" className="relative px-[5vw] py-24 md:py-36">
      <div className="mx-auto grid max-w-[1200px] gap-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="surge lg:sticky lg:top-32 lg:self-start">
          <p className="text-[11px] uppercase tracking-[0.28em] text-tinta-suave">O que cada uma diz</p>
          <h2 className="mt-4 text-[clamp(34px,4.6vw,64px)] font-titulo font-normal leading-[1.1] tracking-[-0.02em]">
            Flor também <br />
            <span className="font-script text-[1.5em] leading-[0.7] text-azul">fala</span>
          </h2>
          <p className="mt-6 max-w-[40ch] text-[17px] leading-relaxed text-tinta-suave">
            Não precisa decorar nada: é só dizer para quem é e a gente traduz. Mas, se quiser
            escolher com intenção, aqui vai o significado de cada uma.
          </p>
          <p className="mt-8 flex items-center gap-3 font-script text-[28px] text-azul">
            <PenLine className="size-5" /> a gente escreve o cartão pra você
          </p>
        </div>

        <ol className="border-t border-tinta/15">
          {FLORES.map((f, i) => {
            const on = aberta === f.id
            return (
              <li key={f.id} className="surge border-b border-tinta/15" style={{ "--atraso": i * 0.05 + "s" } as React.CSSProperties}>
                <button
                  type="button"
                  onClick={() => setAberta(on ? null : f.id)}
                  aria-expanded={on}
                  className="group flex w-full cursor-pointer items-center gap-5 py-5 text-left"
                >
                  <span className="w-7 text-[11px] tracking-[0.2em] text-tinta-suave">{String(i + 1).padStart(2, "0")}</span>
                  <span className="size-3.5 rounded-full ring-1 ring-black/10 transition group-hover:scale-125" style={{ background: f.cor }} />
                  <span className={"font-script text-[44px] leading-none transition md:text-[52px] " + (on ? "text-azul" : "text-tinta group-hover:text-azul")}>
                    {f.nome}
                  </span>
                  <span className="ml-auto hidden text-[10px] uppercase tracking-[0.2em] text-tinta-suave italic sm:block">{f.cientifico}</span>
                  <span className={"grid size-8 shrink-0 place-items-center rounded-full border border-tinta/15 text-[18px] transition " + (on ? "rotate-45 bg-lima" : "")}>+</span>
                </button>
                <div className="grid transition-[grid-template-rows] duration-500 ease-organico" style={{ gridTemplateRows: on ? "1fr" : "0fr" }}>
                  <div className="overflow-hidden">
                    <div className="grid gap-5 pb-7 pl-12 sm:grid-cols-[1.4fr_1fr]">
                      <p className="text-[16px] leading-relaxed">{f.significado}</p>
                      <div className="space-y-3 text-[14px]">
                        <p><span className="block text-[10px] uppercase tracking-[0.2em] text-tinta-suave">Combina com</span>{f.idealPara}</p>
                        <a
                          href={whatsappLink("Oi! Quero um buquê com " + f.nome.toLowerCase() + ".")}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-azul-nevoa px-4 font-semibold text-azul-escuro transition hover:bg-lima hover:text-tinta"
                        >
                          <WhatsIcon className="size-4" /> Quero com {f.nome.toLowerCase()}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------------------
 * Como pedir
 * ------------------------------------------------------------------------ */
const PASSOS = [
  { icone: WhatsIcon, titulo: "Você conta", texto: "Chame no WhatsApp e diga para quem é, a ocasião e quanto quer investir. Pode mandar foto de referência também." },
  { icone: Camera, titulo: "A gente monta", texto: "A florista escolhe as flores do dia, monta o buquê à mão e te manda uma foto antes de sair." },
  { icone: Truck, titulo: "Chega com carinho", texto: "Entregamos em Palmas e região com o cartão escrito do jeito que você pediu. Ou retire na loja." },
]

export function ComoPedir() {
  const ref = useVisto<HTMLElement>()
  return (
    <section ref={ref} id="como-pedir" className="relative overflow-hidden bg-azul px-[5vw] py-24 text-white md:py-36">
      {/* rabisco de fundo */}
      <svg aria-hidden className="pointer-events-none absolute -right-24 -top-24 w-[560px] opacity-[0.14]" viewBox="0 0 200 200" fill="none" stroke="white" strokeWidth="0.8">
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d="M100 100 C 110 60, 150 40, 165 60 C 175 75, 155 85, 145 70" transform={"rotate(" + a + " 100 100)"} />
        ))}
      </svg>
      <div className="relative mx-auto max-w-[1200px]">
        <div className="surge max-w-[640px]">
          <p className="text-[11px] uppercase tracking-[0.28em] text-white/75">Como pedir</p>
          <h2 className="mt-4 text-[clamp(34px,4.6vw,64px)] font-titulo font-normal leading-[1.1] tracking-[-0.02em]">
            Simples como mandar <br className="hidden md:block" />
            uma <span className="font-script text-[1.5em] leading-[0.6] text-lima">mensagem</span>
          </h2>
        </div>

        <ol className="relative mt-16 grid gap-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {/* caminho tracejado entre os passos */}
          <svg aria-hidden className="absolute left-0 top-7 hidden h-10 w-full lg:block" viewBox="0 0 1000 40" preserveAspectRatio="none" fill="none">
            <path d="M40 20 C 200 -10, 300 45, 500 20 S 800 -5, 960 22" stroke="#E0F354" strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round" />
          </svg>
          {PASSOS.map((p, i) => (
            <li key={p.titulo} className="surge relative" style={{ "--atraso": i * 0.12 + "s" } as React.CSSProperties}>
              <span className="relative grid size-14 place-items-center rounded-full bg-lima text-tinta">
                <p.icone className="size-6" />
                <span className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full bg-papel text-[11px] font-bold text-azul">{i + 1}</span>
              </span>
              <h3 className="mt-6 font-script text-[48px] leading-none">{p.titulo}</h3>
              <p className="mt-3 max-w-[34ch] text-[16px] leading-relaxed text-white/85">{p.texto}</p>
            </li>
          ))}
        </ol>

        <div className="surge mt-16 flex flex-wrap items-center gap-5">
          <BotaoZap href={whatsappLink("Oi! Quero fazer um pedido de buquê.")}>
            <WhatsIcon /> Começar meu pedido
          </BotaoZap>
          <span className="flex items-center gap-2 text-[14px] font-semibold text-white/80">
            <Clock className="size-4 text-lima" /> Resposta rapidinha no horário de atendimento
          </span>
        </div>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------------------
 * Bilhetes — ideias de mensagem para o cartão
 * ------------------------------------------------------------------------ */
const BILHETES = [
  { para: "Para a mãe", texto: "Você me ensinou a cuidar das coisas que florescem. Obrigada por tudo, sempre.", rot: "-rotate-[3deg]", fundo: "bg-papel" },
  { para: "Para o amor", texto: "Mais um ano escolhendo você. E eu escolheria de novo, todos os dias.", rot: "rotate-[2deg]", fundo: "bg-lima/70" },
  { para: "Para a amiga", texto: "Pra lembrar que você não está sozinha. Nunca esteve.", rot: "-rotate-[1deg]", fundo: "bg-azul-ceu" },
  { para: "Só porque sim", texto: "Vi essas flores e lembrei de você. Só isso. Já é muito.", rot: "rotate-[3.5deg]", fundo: "bg-papel" },
]

export function Bilhetes() {
  const ref = useVisto<HTMLElement>()
  return (
    <section ref={ref} className="relative bg-papel-quente px-[5vw] py-24 md:py-36">
      <div className="mx-auto max-w-[1200px]">
        <div className="surge mx-auto max-w-[680px] text-center">
          <p className="text-[11px] uppercase tracking-[0.28em] text-tinta-suave">O cartão</p>
          <h2 className="mt-4 text-[clamp(32px,4.2vw,58px)] font-titulo font-normal leading-[1.1] tracking-[-0.02em]">
            Não sabe o que escrever? <br />
            <span className="font-script text-[1.45em] leading-[0.7] text-azul">a gente ajuda</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[46ch] text-[17px] leading-relaxed text-tinta-suave">
            Todo buquê vai com um cartão escrito à mão. Use uma dessas ideias ou mande a sua — a
            gente passa a limpo com letra bonita.
          </p>
        </div>

        <ul className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {BILHETES.map((b, i) => (
            <li key={b.para} className="surge" style={{ "--atraso": i * 0.08 + "s" } as React.CSSProperties}>
              <figure
                className={
                  "group relative flex h-full flex-col rounded-[6px] p-7 pt-9 shadow-[0_1px_0_rgba(14,34,51,0.08),0_16px_30px_-20px_rgba(14,34,51,0.5)] transition duration-300 ease-organico hover:rotate-0 hover:-translate-y-1 " +
                  b.rot +
                  " " +
                  b.fundo
                }
              >
                <span aria-hidden className="absolute -top-2.5 left-6 h-5 w-14 -rotate-[4deg] rounded-[2px] bg-white/70 shadow-sm" />
                <figcaption className="text-[10px] uppercase tracking-[0.24em] text-tinta-suave">{b.para}</figcaption>
                <blockquote className="mt-4 font-script text-[30px] leading-[1.15] text-tinta">{b.texto}</blockquote>
                <a
                  href={whatsappLink('Oi! Quero um buquê com este cartão: "' + b.texto + '"')}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-auto inline-flex min-h-10 items-center gap-2 pt-6 text-[13px] font-bold text-azul-escuro underline-offset-4 hover:underline"
                >
                  Usar essa mensagem →
                </a>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------------------
 * Onde estamos
 * ------------------------------------------------------------------------ */
export function Onde() {
  const ref = useVisto<HTMLElement>()
  return (
    <section ref={ref} id="onde" className="relative px-[5vw] py-24 md:py-36">
      <div className="mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-[1fr_1.15fr]">
        <div className="surge">
          <p className="text-[11px] uppercase tracking-[0.28em] text-tinta-suave">Onde estamos</p>
          <h2 className="mt-4 text-[clamp(34px,4.6vw,64px)] font-titulo font-normal leading-[1.1] tracking-[-0.02em]">
            Pertinho de você, <br />
            em <Marca>Taquaralto</Marca>
          </h2>
          <address className="mt-8 space-y-1 not-italic text-[18px] leading-relaxed">
            <span className="flex items-start gap-3">
              <MapPin className="mt-1.5 size-5 shrink-0 text-azul" />
              <span>
                {LOJA.endereco.linha1}
                <br />
                {LOJA.endereco.linha2}
                <br />
                <span className="text-tinta-suave">CEP {LOJA.endereco.cep}</span>
              </span>
            </span>
          </address>
          <p className="mt-6 flex items-center gap-3 text-[16px] text-tinta-suave">
            <Truck className="size-5 shrink-0 text-azul" /> Atendimento e entregas em toda a região.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <BotaoZap href={whatsappLink("Oi! Vocês entregam no meu bairro?")} variante="azul">
              <WhatsIcon /> {LOJA.whatsappExibicao}
            </BotaoZap>
            <BotaoZap href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(LOJA.mapsQuery)} variante="contorno">
              <MapPin className="size-4" /> Abrir no mapa
            </BotaoZap>
          </div>
        </div>
        <div className="surge relative" style={{ "--atraso": "0.12s" } as React.CSSProperties}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[36px_120px_36px_36px] border border-tinta/10 bg-azul-nevoa">
            <iframe
              title={"Mapa — " + LOJA.nome}
              src={"https://www.google.com/maps?q=" + encodeURIComponent(LOJA.mapsQuery) + "&output=embed"}
              className="absolute inset-0 size-full grayscale-[0.35] saturate-[0.8]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <p className="mt-4 rotate-[-2deg] pl-4 font-script text-[28px] text-azul md:absolute md:-bottom-10 md:left-6 md:mt-0 md:pl-0 md:text-[30px]">passa aqui pra ver as flores do dia!</p>
        </div>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------------------
 * Chamada final + rodapé
 * ------------------------------------------------------------------------ */
export function Final() {
  const ref = useVisto<HTMLElement>()
  return (
    <section ref={ref} className="relative overflow-hidden bg-lima px-[5vw] py-24 md:py-32">
      <div className="surge mx-auto max-w-[900px] text-center">
        <div className="flex justify-center"><Marcador size={44} cor="#0E2233" miolo="#0099FF" /></div>
        <h2 className="mx-auto mt-6 max-w-[18ch] text-balance text-[clamp(36px,5.6vw,80px)] font-titulo font-normal leading-[1.1] tracking-[-0.025em]">
          Alguém aí merece <span className="font-script text-[1.45em] leading-[0.6] text-azul-escuro">flores</span> hoje.
        </h2>
        <p className="mx-auto mt-6 max-w-[42ch] text-[17px] leading-relaxed text-tinta/75">
          Você sabe quem é. A gente cuida do resto.
        </p>
        <div className="mt-10 flex justify-center">
          <BotaoZap href={whatsappLink("Oi! Alguém aqui merece flores hoje 💐 Pode me ajudar?")} variante="azul" className="px-8 text-[16px]">
            <WhatsIcon /> Mandar flores agora
          </BotaoZap>
        </div>
      </div>
    </section>
  )
}

export function Rodape() {
  return (
    <footer className="bg-tinta px-[5vw] py-14 text-white/80">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <Marcador size={28} cor="#FDFDFE" />
            <span className="font-script text-[38px] leading-none text-white [word-spacing:0.15em]">Flores &amp; Cia</span>
          </div>
          <p className="mt-3 max-w-[38ch] text-[14px] leading-relaxed text-white/65">
            Floricultura em Palmas — TO. Buquês montados à mão para os momentos que importam.
          </p>
        </div>
        <div className="text-[14px] leading-relaxed">
          <p>{LOJA.endereco.linha1}</p>
          <p>{LOJA.endereco.linha2} · CEP {LOJA.endereco.cep}</p>
          <a className="mt-2 inline-flex items-center gap-2 font-semibold text-lima hover:underline" href={whatsappLink()} target="_blank" rel="noreferrer">
            <WhatsIcon className="size-4" /> {LOJA.whatsappExibicao}
          </a>
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-[1200px] flex-col gap-2 border-t border-white/10 pt-6 text-[10px] uppercase tracking-[0.24em] text-white/40 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} {LOJA.nome}</p>
        <p>
          Desenvolvido por{" "}
          <a
            href="https://rafaelmenezes.dev.br"
            target="_blank"
            rel="noopener"
            className="text-white/60 underline decoration-white/20 underline-offset-4 transition hover:text-lima hover:decoration-lima/60"
          >
            Rafael Menezes
          </a>
        </p>
      </div>
    </footer>
  )
}
