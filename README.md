# Landing page para floricultura — modelo

Landing page pronta para qualquer floricultura que venda pelo WhatsApp. Os
dados que aparecem agora ("Sua Floricultura", "(00) 00000-0000", "Rua das
Flores, 123") são de vitrine: servem para demonstrar o modelo.

O destaque é um buquê 3D (WebGL puro, sem bibliotecas) com uma flor de cada:
rosa, lírio, girassol, gérbera, tulipa, astromélia e gipsófila. O scroll é a
linha do tempo da câmera, e cada flor abre um cartão com o significado dela ao
passar o cursor (ou ao tocar, no celular). Cada cartão de ocasião abre um
buquê 3D menor, com a sugestão para aquela ocasião.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera a versão estática em dist/
```

## Entregar para um cliente

1. **`src/lib/site.ts` → `LOJA`**: nome, cidade, UF, bairro (e a preposição
   dele), área de entrega, horário, WhatsApp, endereço e o endereço para o
   Google Maps. O `<title>`, a descrição e a cor do navegador no `index.html`
   saem daqui na hora do build.
2. **`src/index.css` → `@theme`**: as cores da marca. Os nomes dizem o papel
   de cada cor (`marca`, `destaque`, `papel`, `tinta`), não a cor em si.
3. **`src/lib/site.ts` → `TEMA`**: as mesmas cores para o buquê 3D (papel do
   embrulho, fita do laço, fundo).
4. **`public/favicon.svg`** e o símbolo `Marcador` em
   `src/components/sections/bits.tsx`: troque pelo logo do cliente.

### WhatsApp

Todo botão de pedido monta uma mensagem pronta, de acordo com onde foi
clicado: a ocasião ("Quero o buquê sugerido para aniversário: gérberas,
astromélias e gipsófila."), a flor ("Quero um buquê com lírio.") ou a mensagem
do cartão escolhida. Com `LOJA.whatsapp` vazio, o link abre o WhatsApp com a
mensagem e pede ao visitante para escolher o contato; preenchido (ex.:
`"5511912345678"`), vai direto para a loja.

### Mapa

Com `LOJA.mapsQuery` vazio, a seção "onde estamos" mostra um mapa ilustrado.
Preenchido, mostra o Google Maps de verdade.

## Onde mexer

| O quê | Arquivo |
|---|---|
| Dados do cliente, cores do 3D, textos das flores | `src/lib/site.ts` |
| Quadros do hero e cartão da flor | `src/components/sections/Hero.tsx` |
| Demais seções (ocasiões, como pedir, cartões, mapa…) | `src/components/sections/Secoes.tsx` |
| Cores e fontes | `src/index.css` (`@theme`) |
| Geometria das flores | `src/components/ui/bouquet-geometry.ts` |
| Renderização, câmera, hover | `src/components/ui/bouquet-3d.tsx` |

Tipografia: Cormorant Garamond (títulos), Great Vibes (letra dos cartões e
anotações) e Inter Tight (texto).

Stack: Vite, React, TypeScript, Tailwind CSS v4, lucide-react.
