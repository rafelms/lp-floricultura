/**
 * Dados do negócio e das flores. Tudo que é texto do cliente mora aqui,
 * assim trocar de floricultura (caso a proposta vá para outra pessoa) é
 * editar só este arquivo.
 */

export const LOJA = {
  nome: "Flores & Cia",
  cidade: "Palmas — TO",
  whatsapp: "556392849552",
  whatsappExibicao: "(63) 9284-9552",
  endereco: {
    linha1: "Av. Tocantins, Quadra 03, Lote 16",
    linha2: "Taquaralto, Palmas — TO",
    cep: "77064-580",
  },
  mapsQuery: "Avenida Tocantins Quadra 03 Lote 16 Taquaralto Palmas TO 77064-580",
}

export const whatsappLink = (mensagem?: string) =>
  "https://wa.me/" +
  LOJA.whatsapp +
  (mensagem ? "?text=" + encodeURIComponent(mensagem) : "")

export type Flor = {
  id: number
  nome: string
  cientifico: string
  /** cor do ponto na legenda e no cartão */
  cor: string
  significado: string
  idealPara: string
  cuidado: string
}

/** A ordem importa: o índice é o id usado pelo buquê 3D. */
export const FLORES: Flor[] = [
  {
    id: 0,
    nome: "Rosa",
    cientifico: "Rosa spp.",
    cor: "#C8163A",
    significado:
      "O clássico absoluto. A vermelha fala de amor, a rosa de carinho, a branca de paz — cada cor muda o recado.",
    idealPara: "Namoro, aniversário de casamento, pedidos especiais",
    cuidado: "Corte o caule na diagonal e troque a água a cada dois dias.",
  },
  {
    id: 1,
    nome: "Lírio",
    cientifico: "Lilium spp.",
    cor: "#F2A7BE",
    significado:
      "Elegância e perfume que enche a casa. Simboliza pureza e recomeço — perfeito para quem está começando algo novo.",
    idealPara: "Mães, recomeços, casa nova, gratidão",
    cuidado: "Retire o pólen das anteras para a flor durar mais e não manchar.",
  },
  {
    id: 2,
    nome: "Girassol",
    cientifico: "Helianthus annuus",
    cor: "#F2B705",
    significado:
      "Energia boa em forma de flor. Fala de vitalidade, lealdade e de alguém que ilumina o seu dia.",
    idealPara: "Amizade, formatura, melhoras, só porque sim",
    cuidado: "Gosta de bastante água e de um cantinho com luz.",
  },
  {
    id: 3,
    nome: "Gérbera",
    cientifico: "Gerbera jamesonii",
    cor: "#EC4E7A",
    significado:
      "Volume, cor e um jeito descontraído. A gérbera é a flor da alegria e da leveza.",
    idealPara: "Aniversários, parabéns, dia comum que merece festa",
    cuidado: "Pouca água no vaso — só os primeiros centímetros do caule.",
  },
  {
    id: 4,
    nome: "Tulipa",
    cientifico: "Tulipa gesneriana",
    cor: "#8E63D6",
    significado:
      "Delicada e moderna. Ligada ao afeto sincero e a uma elegância sem exageros.",
    idealPara: "Declarações, primeiros encontros, presentes delicados",
    cuidado: "Água fria e longe do calor: ela continua crescendo no vaso.",
  },
  {
    id: 5,
    nome: "Astromélia",
    cientifico: "Alstroemeria spp.",
    cor: "#F07A2E",
    significado:
      "Dura muito e por isso virou símbolo de amizade e carinho que fica. Presença certa em buquês mistos.",
    idealPara: "Amigos, colegas, agradecimentos",
    cuidado: "Retire as folhas que ficam abaixo da água e ela dura até duas semanas.",
  },
  {
    id: 6,
    nome: "Gipsófila",
    cientifico: "Gypsophila paniculata · mosquitinho",
    cor: "#D9DEE6",
    significado:
      "O mosquitinho é o complemento que deixa tudo mais leve. Dá volume e suavidade e faz as outras flores brilharem.",
    idealPara: "Qualquer buquê — e noivas",
    cuidado: "Seca linda: dá para guardar de lembrança depois.",
  },
]
