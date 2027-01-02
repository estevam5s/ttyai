/** O que mudou, para o `ttyai novidades` e para o fim da atualização. A versão mais nova vem primeiro. */
export const NOTAS: { v: string; l: string[] }[] = [
  { v: "1.5.0", l: [
    "Atualizar ficou à vista: ttyai upgrade (ou ttyai atualizar) desenha o download, confere o pacote e mostra o que mudou.",
    "ttyai saude examina instalação, motor, modelos, chaves, rede, disco e terminal, e diz o que fazer em cada falha.",
    "Quatro efeitos na tela inicial: chuva, estrelas, brasas e ondas. ttyai efeitos mostra e troca.",
    "ttyai novidades conta o que mudou, sem sair do terminal.",
    "A ajuda lista os comandos próprios: local, saude, novidades e efeitos.",
  ] },
  { v: "1.4.0", l: ["Configuração guiada no primeiro uso. /comecar abre de novo.", "A tela inicial mostra o projeto e fica no meio da janela.", "A lista do / abre para baixo do campo, em duas colunas."] },
  { v: "1.3.0", l: ["Sabe programar em Aft: o manual vem dentro do programa.", "Em pasta com projeto Aft, a documentação é ligada sozinha."] },
  { v: "1.2.1", l: ["Carregamento desenhado enquanto o motor liga.", "Sem modelo, ttyai models explica como ter um."] },
  { v: "1.2.0", l: ["Modelos que rodam no seu computador, sem chave: ttyai local baixar."] },
]
const num = (v: string) => v.split(".").map(Number)
export const maior = (a: string, b: string) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); return false }
