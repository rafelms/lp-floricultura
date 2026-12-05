import Hero from "@/components/sections/Hero"
import { Bilhetes, Cabecalho, ComoPedir, Faixa, Final, Flores, Ocasioes, Onde, Rodape, ZapFlutuante } from "@/components/sections/Secoes"

export default function App() {
  return (
    <div id="topo" className="grao">
      <a href="#ocasioes" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-lima focus:px-4 focus:py-2">
        Pular para o conteúdo
      </a>
      <Cabecalho />
      <main>
        <Hero />
        <Faixa />
        <Ocasioes />
        <Flores />
        <ComoPedir />
        <Bilhetes />
        <Onde />
        <Final />
      </main>
      <Rodape />
      <ZapFlutuante />
    </div>
  )
}
