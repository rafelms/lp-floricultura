/**
 * Dados do cliente. Tudo o que muda de uma floricultura para outra mora aqui:
 * para entregar a página a um cliente novo, preencha este arquivo e troque as
 * cores em `src/index.css` (bloco @theme) e em `TEMA`, logo abaixo.
 *
 * Os valores atuais são de vitrine: servem para demonstrar o modelo.
 */

export const LOJA = {
  /** nome como aparece no cabeçalho, no rodapé e nas mensagens */
  nome: "Sua Floricultura",
  /** frase curta para o <title> e o rodapé */
  descricao: "Buquês montados à mão para os momentos que importam.",
  cidade: "Sua Cidade",
  uf: "UF",
  /** bairro da loja e a preposição que ele pede ("no Centro", "na Vila Nova", "em Itaim"):
   *  aparecem no título da seção "onde estamos" */
  bairro: "Centro",
  preposicaoBairro: "no",
  /** onde a loja entrega, completando a frase "Entrega em …" */
  areaEntrega: "toda a cidade",
  horario: "Seg. a sáb., das 8h às 18h",

  /**
   * WhatsApp só com números: país + DDD + número, ex.: "5511912345678".
   * Vazio, os botões continuam montando a mensagem do pedido e o WhatsApp
   * pede ao visitante para escolher o contato.
   */
  whatsapp: "",
  /** como o número aparece escrito na página */
  whatsappExibicao: "(00) 00000-0000",

  endereco: {
    linha1: "Rua das Flores, 123",
    linha2: "Centro · Sua Cidade — UF",
    cep: "00000-000",
  },
  /**
   * Endereço como se digitaria no Google Maps. Vazio, a página mostra um mapa
   * ilustrado no lugar do mapa real.
   */
  mapsQuery: "",

  /** crédito do rodapé */
  credito: { nome: "Rafael Menezes", url: "https://rafaelmenezes.dev.br" },
}

/**
 * Cores usadas fora do CSS (o buquê 3D é desenhado em WebGL). Mantenha em
 * sintonia com o @theme de `src/index.css`.
 */
export const TEMA = {
  /** fundo do hero; o buquê é desenhado por cima */
  papel: "#FBF7F1",
  /** cor para onde as outras flores "esmaecem" quando uma está em destaque */
  nevoa: "#F4EAE4",
  /** papel do embrulho: lado de fora e forro */
  embrulho: "#E2B4A8",
  embrulhoForro: "#FBF1EC",
  /** fita do laço: clara e escura */
  fita: "#A8324A",
  fitaEscura: "#74202F",
}

export const whatsappLink = (mensagem?: string) =>
  "https://wa.me/" +
  LOJA.whatsapp.replace(/\D/g, "") +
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
