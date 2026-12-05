# Flores & Cia — landing page

Esboço de landing page para floricultura, com redirecionamento para o WhatsApp.
O destaque é um buquê 3D (WebGL puro, sem bibliotecas) com uma flor de cada:
rosa, lírio, girassol, gérbera, tulipa, astromélia e gipsófila. O scroll é a
linha do tempo da câmera, e cada flor abre um cartão com seu significado ao
passar o cursor (ou ao tocar, no celular).

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera a versão estática em dist/
```

## Onde mexer

| O quê | Arquivo |
|---|---|
| Nome, WhatsApp, endereço, textos das flores | `src/lib/site.ts` |
| Quadros do hero e cartão da flor | `src/components/sections/Hero.tsx` |
| Demais seções (ocasiões, como pedir, cartões, mapa…) | `src/components/sections/Secoes.tsx` |
| Tokens de cor e fonte | `src/index.css` (`@theme`) |
| Geometria das flores | `src/components/ui/bouquet-geometry.ts` |
| Renderização, câmera, hover | `src/components/ui/bouquet-3d.tsx` |

Para oferecer a página a outra floricultura, basta trocar os dados em
`src/lib/site.ts`.

Tipografia: Cormorant Garamond (títulos), Great Vibes (acentos) e Helvetica Neue (texto).

Stack: Vite, React, TypeScript, Tailwind CSS v4, lucide-react.
