import { logo } from "@opencode/tui/logo"

// Carregamento desenhado enquanto o motor sobe. Só aparece na primeira abertura, que é a demorada;
// com o motor ligado a tela vem direto. Desenha na tela comum e apaga tudo antes de a tela da ttyai entrar.
const QUADRO = 33
const CHIADO = Array.from("01<>[]{}/\\=+*:;#$")
const A = [255, 106, 74] as const
const B = [255, 196, 120] as const
const LARGURA = 46

const cor = (r: number, g: number, b: number) => `\x1b[38;2;${Math.round(r)};${Math.round(g)};${Math.round(b)}m`
const mistura = (t: number, k = 1) => cor((A[0] + (B[0] - A[0]) * t) * k, (A[1] + (B[1] - A[1]) * t) * k, (A[2] + (B[2] - A[2]) * t) * k)

/** Um quadro do desenho. `t` em segundos. Separado para dar para conferir sem terminal. */
export function quadro(t: number, etapa: string, sorte = Math.random) {
  const linhas: string[] = [""]
  logo.left.forEach((esq, y) => {
    const dir = logo.right[y] ?? ""
    const linha = esq + " " + dir
    let s = "  "
    Array.from(linha).forEach((c, x) => {
      const chega = 0.15 + x * 0.016 + y * 0.03
      const brilho = Math.max(0, 1 - Math.abs(x - ((t * 30) % 74)) / 7)
      if (c === " ") s += t < chega && t > chega - 0.14 && sorte() < 0.35 ? mistura(0.4, 0.35) + CHIADO[Math.floor(sorte() * CHIADO.length)] : " "
      else if (t < chega) s += t > chega - 0.2 ? mistura(0, 0.55) + CHIADO[Math.floor(sorte() * CHIADO.length)] : " "
      else s += (x < esq.length ? mistura(0.1 + brilho * 0.9) : cor(200 + 55 * brilho, 198 + 57 * brilho, 192 + 63 * brilho)) + c
    })
    linhas.push(s + "\x1b[0m")
  })
  linhas.push("")
  // Chega perto do fim sem nunca dizer que acabou: o tempo do motor não é conhecido.
  const feito = (1 - Math.exp(-t / 1.1)) * LARGURA * 0.94
  let barra = "  "
  for (let x = 0; x < LARGURA; x++) {
    const onda = Math.max(0, 1 - Math.abs(x - ((t * 42) % (LARGURA + 16))) / 8)
    barra += x < feito ? mistura(x / LARGURA, 0.62 + 0.38 * onda) + "━" : cor(66, 64, 62) + "─"
  }
  linhas.push(barra + "\x1b[0m")
  linhas.push(`  ${cor(150, 147, 140)}${etapa}\x1b[0m`)
  return linhas
}

export const ETAPAS: [number, string][] = [
  [0, "Ligando o motor"],
  [0.9, "Abrindo as suas conversas"],
  [1.8, "Procurando os modelos"],
  [4, "Quase lá"],
  [9, "Está demorando mais que o normal"],
]

/** Começa a desenhar e devolve quem apaga. Sem terminal de verdade, ou com animações desligadas, só avisa em texto. */
export function carregando(aviso: string) {
  const s = process.stderr
  const simples = !s.isTTY || !process.stdout.isTTY || process.env.TERM === "dumb" || !!process.env.NO_COLOR || !!process.env.CI || !!process.env.TTYAI_SEM_ANIMACAO || (s.columns ?? 0) < 52 || (s.rows ?? 0) < 12
  if (simples) {
    s.write(aviso + "\n")
    return () => {}
  }
  const inicio = performance.now()
  let altura = 0
  let vivo = true
  const pinta = () => {
    const t = (performance.now() - inicio) / 1000
    const l = quadro(t, ETAPAS.findLast(([x]) => t >= x)![1])
    // \x1b[?2026h junta o quadro inteiro numa pintura só, sem piscar, em quem entende.
    s.write(`\x1b[?2026h${altura ? `\x1b[${altura}A\r` : ""}${l.map((x) => x + "\x1b[K").join("\n")}\n\x1b[?2026l`)
    altura = l.length
  }
  const fim = () => {
    if (!vivo) return
    vivo = false
    clearInterval(relogio)
    process.off("exit", fim)
    s.write(`${altura ? `\x1b[${altura}A\r\x1b[J` : ""}\x1b[?25h`)
  }
  s.write("\x1b[?25l")
  pinta()
  const relogio = setInterval(pinta, QUADRO)
  relogio.unref?.()
  process.once("exit", fim)
  return fim
}
