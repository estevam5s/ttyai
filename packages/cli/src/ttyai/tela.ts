// Peças de desenho para os comandos próprios. Sem terminal de verdade, ou com NO_COLOR, tudo vira texto simples.
import { logo } from "@opencode/tui/logo"
export const vivo = () => !!process.stdout.isTTY && !process.env.NO_COLOR && !process.env.CI && process.env.TERM !== "dumb" && !process.env.TTYAI_SEM_ANIMACAO
export const colorido = () => !!process.stdout.isTTY && !process.env.NO_COLOR && process.env.TERM !== "dumb"
export const c = (n: string, t: string) => (colorido() ? `\x1b[${n}m${t}\x1b[0m` : t)
export const laca = (t: string) => c("38;2;255;106;74", t)
export const fraco = (t: string) => c("2", t)
export const forte = (t: string) => c("1", t)
export const verde = (t: string) => c("38;2;92;200;130", t)
export const ouro = (t: string) => c("38;2;240;180;70", t)
export const mau = (t: string) => c("38;2;255;92;92", t)
export const diz = (t = "") => process.stdout.write(t + "\n")
export const esp = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const limpo = (t: string) => t.replace(/\x1b\[[0-9;]*m/g, "")
/** Quebra um texto na largura da tela, com recuo a partir da segunda linha. */
export function dobra(t: string, recuo: number, largura = Math.min(96, process.stdout.columns ?? 80)) {
  const l: string[] = [""]
  for (const p of t.split(/\s+/)) { const u = l.length - 1; if (limpo(l[u]!).length + p.length + 1 > largura - recuo && l[u]) l.push(p); else l[u] += (l[u] ? " " : "") + p }
  return l.join("\n" + " ".repeat(recuo))
}
/** O nome entra da esquerda para a direita, com uma faísca na frente. Dura menos de um segundo. */
export async function marca(legenda: string) {
  const linhas = logo.left.map((e, y) => `${e} ${logo.right[y] ?? ""}`), larg = Math.max(...linhas.map((l) => l.length)), meio = logo.left[0]!.length
  if (!colorido() || (process.stdout.columns ?? 80) < larg + 4) return diz(`ttyai · ${legenda}\n`)
  const pinta = (ate: number) => linhas.map((l) => { let s = "  "; for (let x = 0; x < l.length; x++) { const k = l[x]!; if (x > ate) break; const perto = ate - x; s += k === " " ? (perto < 2 && ate < larg ? laca("·") : " ") : perto < 3 && ate < larg ? c("1;38;2;255;240;210", k) : x < meio ? laca(k) : forte(k) } return s }).join("\x1b[K\n") + "\x1b[K\n"
  diz()
  if (vivo()) { process.stdout.write("\x1b[?25l"); for (let x = 0; x < larg + 4; x += 2) { process.stdout.write(`\x1b[?2026h${x ? `\x1b[${linhas.length}A\r` : ""}${pinta(x)}\x1b[?2026l`); await esp(18) } process.stdout.write("\x1b[?25h") } else process.stdout.write(pinta(999))
  diz(`\n  ${fraco(legenda)}\n`)
}
/** Roda enquanto espera e deixa uma linha pronta no lugar. */
export async function passo<T>(nome: string, faz: () => Promise<T>, fim: (r: T) => string): Promise<T> {
  let n = 0; const Q = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏", k = vivo() ? setInterval(() => process.stdout.write(`\r\x1b[2K  ${laca(Q[n++ % Q.length]!)} ${nome}`), 80) : undefined
  try { const r = await faz(); if (k) process.stdout.write("\r\x1b[2K"); diz(fim(r)); return r } finally { if (k) { clearInterval(k); process.stdout.write("\r\x1b[2K") } }
}
