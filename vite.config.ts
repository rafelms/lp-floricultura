import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { LOJA, TEMA } from './src/lib/site.ts'

/** Preenche o <title>, a descrição e a cor do navegador com os dados de src/lib/site.ts. */
const dadosDaLoja = (): Plugin => ({
  name: 'dados-da-loja',
  transformIndexHtml: (html) =>
    html
      .replaceAll('%LOJA_NOME%', LOJA.nome)
      .replaceAll('%LOJA_CIDADE%', LOJA.cidade + '/' + LOJA.uf)
      .replaceAll('%LOJA_DESCRICAO%', LOJA.descricao)
      .replaceAll('%TEMA_PAPEL%', TEMA.papel),
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), dadosDaLoja()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
})
