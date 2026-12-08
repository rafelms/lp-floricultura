import { LOJA } from "@/lib/site"

/**
 * Mapa desenhado, no lugar do Google Maps enquanto o cliente não informa o
 * endereço (LOJA.mapsQuery vazio). Ruas, uma praça e um alfinete na loja.
 */
export default function MapaIlustrado({ className = "" }: { className?: string }) {
  return (
    <div className={"bg-marca-nevoa " + className}>
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="size-full" aria-hidden>
        {/* quarteirões */}
        <g fill="var(--color-papel)">
          <rect x="18" y="16" width="96" height="70" rx="6" />
          <rect x="134" y="16" width="120" height="70" rx="6" />
          <rect x="274" y="16" width="110" height="70" rx="6" />
          <rect x="18" y="106" width="96" height="92" rx="6" />
          <rect x="274" y="106" width="110" height="92" rx="6" />
          <rect x="18" y="218" width="150" height="70" rx="6" />
          <rect x="188" y="218" width="196" height="70" rx="6" />
        </g>
        {/* praça */}
        <rect x="134" y="106" width="120" height="92" rx="10" fill="var(--color-destaque)" />
        <g fill="var(--color-destaque-escuro)" opacity="0.55">
          <circle cx="156" cy="128" r="7" />
          <circle cx="176" cy="176" r="9" />
          <circle cx="232" cy="126" r="8" />
          <circle cx="226" cy="180" r="6" />
        </g>
        <path d="M134 152 C 170 140, 210 166, 254 150" stroke="var(--color-papel)" strokeWidth="3" fill="none" strokeLinecap="round" />
        {/* avenida em diagonal */}
        <path d="M-10 250 C 90 200, 300 120, 410 60" stroke="var(--color-papel)" strokeWidth="14" fill="none" />
        <path d="M-10 250 C 90 200, 300 120, 410 60" stroke="var(--color-marca-clara)" strokeWidth="1.5" strokeDasharray="6 8" fill="none" />
      </svg>

      {/* alfinete da loja */}
      <div className="absolute left-[71%] top-[48%] -translate-x-1/2 -translate-y-full">
        <span aria-hidden className="mapa-pulso absolute bottom-0 left-1/2 size-10 -translate-x-1/2 translate-y-1/2 rounded-full bg-marca/25" />
        <svg width="34" height="44" viewBox="0 0 34 44" className="relative drop-shadow-[0_6px_8px_rgba(31,43,36,0.3)]" aria-hidden>
          <path d="M17 43 C 17 43, 2 26, 2 16 A 15 15 0 0 1 32 16 C 32 26, 17 43, 17 43 Z" fill="var(--color-marca)" />
          <circle cx="17" cy="16" r="5.5" fill="var(--color-papel)" />
        </svg>
      </div>
      <p className="absolute bottom-4 left-4 rounded-full bg-papel/90 px-4 py-2 text-[13px] font-semibold text-tinta shadow-[0_6px_16px_-10px_rgba(31,43,36,0.5)] backdrop-blur-sm">
        {LOJA.endereco.linha1}
      </p>
    </div>
  )
}
