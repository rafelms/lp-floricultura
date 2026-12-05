import { ArrowDown, MapPin, PenLine, Truck, X } from "lucide-react"
import Bouquet3D, { type BouquetKey } from "@/components/ui/bouquet-3d"
import { FLORES, LOJA, whatsappLink } from "@/lib/site"
import { BotaoZap, Marca, Seta, WhatsIcon } from "./bits"

/*
 * Quatro quadros, o scroll é a linha do tempo:
 *   0 capa · 1 as sete flores (interativo) · 2 feito à mão · 3 convite final
 */
const KEYS: BouquetKey[] = [
  { spin: 0.35, el: 12, size: 0.86, ox: 0.4, oy: 0.02 },
  { spin: 1.9, el: 30, size: 0.94, ox: 0.06, oy: -0.1 },
  { spin: 6.55, el: 4, size: 0.86, ox: -0.42, oy: 0.04 },
  { spin: 7.9, el: 58, size: 0.62, ox: 0.0, oy: 0.3 },
]
const KEYS_TALL: Partial<BouquetKey>[] = [
  { size: 0.92, ox: 0, oy: -0.03 },
  { size: 1.22, ox: 0, oy: -0.02 },
  { size: 1.0, ox: 0, oy: 0.36 },
  { size: 0.9, ox: 0, oy: 0.38 },
]

const MSG_GERAL = "Oi! Vim pelo site da " + LOJA.nome + " e quero montar um buquê 💐"

export default function Hero() {
  return (
    <Bouquet3D
      keys={KEYS}
      keysTall={KEYS_TALL}
      nav={["Início", "As flores", "Feito à mão", "Seu buquê"]}
      background="#FDFDFE"
      fade="#EEF6FF"
      card={(id, close) => <CartaoFlor id={id} close={close} />}
      frames={(sc, { focus, jump }) => (
        <>
          {/* =========================== 0 · capa =========================== */}
          <div className="quadro pointer-events-none absolute inset-0">
            <div className="absolute left-[6vw] right-[6vw] top-[13svh] largo:right-auto largo:top-1/2 largo:w-[46vw] largo:max-w-[760px] largo:-translate-y-[46%]">
              <p {...sc(0, "rise", 0)} className="mb-5 flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-tinta-suave" style={{ opacity: 0 }}>
                <span className="inline-block size-1.5 rounded-full bg-azul" />
                Floricultura em {LOJA.cidade}
              </p>
              <h1 className="text-balance font-titulo text-[clamp(40px,5.4vw,84px)] font-normal leading-[1.08] tracking-[-0.02em]">
                <span {...sc(0, "clip", 0.05)} className="block" style={{ opacity: 0 }}>
                  Tem coisa que a gente
                </span>
                <span {...sc(0, "clip", 0.15)} className="block" style={{ opacity: 0 }}>
                  só consegue dizer
                </span>
                <span {...sc(0, "clip", 0.25)} className="block" style={{ opacity: 0 }}>
                  com{" "}
                  <span className="font-script text-[1.55em] leading-[0.6] text-azul">flores</span>
                </span>
              </h1>
              <p {...sc(0, "rise", 0.4)} className="mt-6 hidden max-w-[34ch] text-[17px] leading-relaxed text-tinta-suave largo:block" style={{ opacity: 0 }}>
                Buquês montados à mão, um por um, para quem você ama — e entregues com
                um cartão escrito do seu jeito.
              </p>
              <div {...sc(0, "rise", 0.55)} className="pointer-events-auto mt-8 hidden flex-wrap items-center gap-3 largo:flex" style={{ opacity: 0 }}>
                <BotaoZap href={whatsappLink(MSG_GERAL)}>
                  <WhatsIcon />
                  Montar meu buquê
                </BotaoZap>
                <button
                  type="button"
                  onClick={() => jump(1)}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full px-4 text-[15px] font-semibold text-tinta/80 transition hover:text-azul"
                >
                  Conhecer as flores <ArrowDown className="size-4" />
                </button>
              </div>
            </div>
            {/* versão retrato: texto embaixo */}
            {/* o aviso de deslizar fica embaixo do botão: acima dele, caía sobre o pé do buquê */}
            <div {...sc(0, "rise", 0.5)} className="pointer-events-auto absolute inset-x-[6vw] bottom-[max(14px,2svh)] mx-auto max-w-[520px] largo:hidden" style={{ opacity: 0 }}>
              <p className="mb-4 max-w-[34ch] text-[15px] leading-relaxed text-tinta-suave">
                Buquês montados à mão para quem você ama, com entrega em toda Palmas.
              </p>
              <BotaoZap href={whatsappLink(MSG_GERAL)} className="w-full justify-center">
                <WhatsIcon />
                Montar meu buquê
              </BotaoZap>
              <Deslize className="mt-3 justify-center" texto="Deslize para baixo" />
            </div>
            <div {...sc(0, "fade", 0.9)} className="absolute bottom-[3.5svh] left-1/2 hidden -translate-x-1/2 largo:block" style={{ opacity: 0 }}>
              <Deslize className="flex-col-reverse" texto="Role para baixo" />
            </div>
            <p
              {...sc(0, "fade", 0.8)}
              className="absolute bottom-[4svh] right-[8vw] hidden items-center gap-2 font-script text-[26px] text-azul largo:flex"
              style={{ opacity: 0 }}
            >
              <Seta className="h-8 w-14 -scale-x-100 rotate-[200deg]" />
              passe o mouse nas flores
            </p>
          </div>

          {/* ======================== 1 · as sete flores ===================== */}
          <div className="quadro pointer-events-none absolute inset-0">
            <div className="absolute left-[6vw] top-[11svh] max-w-[30ch] largo:top-[14svh]">
              <p {...sc(1, "rise", 0)} className="text-[11px] uppercase tracking-[0.28em] text-tinta-suave" style={{ opacity: 0 }}>
                <span className="text-azul">02</span> — Um de cada
              </p>
              <h2 {...sc(1, "clip", 0.1)} className="mt-3 text-[clamp(28px,3.4vw,50px)] font-titulo font-normal leading-[1.1] tracking-[-0.015em]" style={{ opacity: 0 }}>
                Sete flores,
                <br />
                sete jeitos de <span className="font-script text-[1.4em] leading-[0.6] text-azul">dizer</span>
              </h2>
              <p {...sc(1, "rise", 0.25)} className="mt-4 hidden text-[15px] leading-relaxed text-tinta-suave largo:block" style={{ opacity: 0 }}>
                Cada flor tem um recado. Passe o cursor por cima de uma delas — ou toque — para
                descobrir o que ela diz.
              </p>
            </div>
            <ul
              {...sc(1, "rise", 0.4)}
              className="manter pointer-events-auto absolute inset-x-[4vw] bottom-[4svh] flex flex-wrap justify-center gap-2 largo:bottom-[6svh]"
              style={{ opacity: 0 }}
              onPointerLeave={() => focus(null)}
            >
              {FLORES.map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    onPointerEnter={(e) => e.pointerType === "mouse" && focus(f.id)}
                    onFocus={() => focus(f.id)}
                    onBlur={() => focus(null)}
                    onClick={() => focus(f.id)}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-tinta/15 bg-papel/85 px-4 py-2 text-[14px] font-semibold text-tinta backdrop-blur-[2px] transition hover:border-tinta/40"
                  >
                    <span className="size-2.5 rounded-full ring-1 ring-black/10" style={{ background: f.cor }} />
                    {f.nome}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* ========================= 2 · feito à mão ======================== */}
          <div className="quadro pointer-events-none absolute inset-0">
            <div className="absolute inset-x-[6vw] bottom-[6svh] largo:bottom-auto largo:left-auto largo:right-[9vw] largo:top-1/2 largo:w-[38vw] largo:max-w-[520px] largo:-translate-y-1/2">
              <p {...sc(2, "rise", 0)} className="text-[11px] uppercase tracking-[0.28em] text-tinta-suave" style={{ opacity: 0 }}>
                <span className="text-azul">03</span> — Sem pressa
              </p>
              <h2 {...sc(2, "clip", 0.1)} className="mt-3 text-[clamp(30px,3.8vw,56px)] font-titulo font-normal leading-[1.1] tracking-[-0.015em]" style={{ opacity: 0 }}>
                Montado à mão,
                <br />
                <Marca className="visto">na hora</Marca> do seu pedido
              </h2>
              <p {...sc(2, "rise", 0.25)} className="mt-5 max-w-[42ch] text-[16px] leading-relaxed text-tinta-suave" style={{ opacity: 0 }}>
                Nada de buquê pronto esperando na vitrine. A gente escolhe flor por flor,
                ajeita o papel, dá o laço e manda uma foto antes de sair para a entrega.
              </p>
              <ul {...sc(2, "rise", 0.4)} className="mt-6 hidden gap-6 text-[14px] font-semibold largo:flex" style={{ opacity: 0 }}>
                <li className="flex items-center gap-2"><Truck className="size-4 text-azul" /> Entrega em toda a região</li>
                <li className="flex items-center gap-2"><PenLine className="size-4 text-azul" /> Cartão escrito à mão</li>
              </ul>
            </div>
          </div>

          {/* ============================ 3 · convite ========================= */}
          <div className="quadro pointer-events-none absolute inset-0">
            <div className="absolute inset-x-[6vw] bottom-[7svh] text-center">
              <p {...sc(3, "fade", 0)} className="font-script text-[clamp(26px,2.6vw,36px)] text-azul" style={{ opacity: 0 }}>
                e aí…
              </p>
              <h2 {...sc(3, "clip", 0.1)} className="mx-auto max-w-[20ch] text-balance text-[clamp(30px,4.4vw,64px)] font-titulo font-normal leading-[1.1] tracking-[-0.02em]" style={{ opacity: 0 }}>
                Quem você vai fazer <Marca className="visto">sorrir</Marca> hoje?
              </h2>
              <div {...sc(3, "rise", 0.35)} className="pointer-events-auto mt-7 flex flex-wrap items-center justify-center gap-3" style={{ opacity: 0 }}>
                <BotaoZap href={whatsappLink(MSG_GERAL)}>
                  <WhatsIcon />
                  Falar com a floricultura
                </BotaoZap>
                <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-tinta-suave">
                  <MapPin className="size-4 text-azul" /> {LOJA.endereco.linha2}
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    />
  )
}

function CartaoFlor({ id, close }: { id: number; close: () => void }) {
  const f = FLORES[id]
  if (!f) return null
  return (
    <article className="relative w-[min(330px,calc(100vw-32px))] -rotate-[1.2deg] rounded-[22px] border border-tinta/10 bg-papel p-6 shadow-[0_1px_0_rgba(14,34,51,0.06),0_18px_40px_-18px_rgba(14,34,51,0.35)]">
      {/* fita adesiva */}
      <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 rotate-[3deg] rounded-[3px] bg-lima/80" />
      <button
        type="button"
        onClick={close}
        aria-label="Fechar"
        className="absolute right-3 top-3 grid size-9 cursor-pointer place-items-center rounded-full text-tinta/50 transition hover:bg-azul-nevoa hover:text-tinta"
      >
        <X className="size-4" />
      </button>
      <div className="flex items-center gap-2.5">
        <span className="size-3 rounded-full ring-1 ring-black/10" style={{ background: f.cor }} />
        <p className="text-[10px] uppercase tracking-[0.24em] text-tinta-suave">{f.cientifico}</p>
      </div>
      <h3 className="mt-1 font-script text-[54px] leading-none text-azul">{f.nome}</h3>
      <p className="mt-3 text-[14.5px] leading-relaxed text-tinta">{f.significado}</p>
      <dl className="mt-4 space-y-2 border-t border-dashed border-tinta/15 pt-4 text-[13px] leading-snug">
        <div>
          <dt className="text-[10px] uppercase tracking-[0.2em] text-tinta-suave">Combina com</dt>
          <dd className="mt-0.5 font-semibold">{f.idealPara}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-[0.2em] text-tinta-suave">Dica de cuidado</dt>
          <dd className="mt-0.5 text-tinta-suave">{f.cuidado}</dd>
        </div>
      </dl>
      <a
        href={whatsappLink("Oi! Quero um buquê com " + f.nome.toLowerCase() + ". Pode me ajudar?")}
        target="_blank"
        rel="noreferrer"
        className="mt-5 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-lima px-5 text-[14px] font-semibold text-tinta transition hover:bg-[#d4e83e]"
      >
        <WhatsIcon className="size-4" />
        Quero com {f.nome.toLowerCase()}
      </a>
    </article>
  )
}

/** aviso discreto de que a página continua: texto pequeno e um fio com um ponto descendo */
function Deslize({ texto, className = "" }: { texto: string; className?: string }) {
  return (
    <p className={"flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.3em] text-tinta-suave " + className}>
      <span aria-hidden className="desliza" />
      {texto}
    </p>
  )
}
