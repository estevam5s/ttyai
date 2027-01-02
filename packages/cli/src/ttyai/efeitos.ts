// `ttyai efeitos`: o desenho de fundo da tela inicial. A escolha fica em ~/.config/ttyai/efeito.
import { EFEITOS, guardar, lido, type Efeito } from "@opencode/tui/ttyai/efeito"
import { colorido, diz, esp, forte, fraco, laca, mau, verde, vivo } from "./tela"
const PRE: Record<Efeito, (x: number, y: number, t: number) => [string, number] | null> = {
  chuva: (x, y, t) => { const s = (x * 37) % 23, k = (((y - t * 9 - s) % 11) + 11) % 11; return x % 3 === 0 && k > 6 ? ["01{}<>/$"[(x + y + Math.floor(t * 6)) % 8]!, (k - 6) / 4] : null },
  estrelas: (x, y, t) => { const s = (x * 73 + y * 151) % 97; return s < 6 ? [".·+*"[Math.floor(s / 2)]!, 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + s))] : null },
  brasas: (x, y, t) => { const s = (x * 61) % 29, k = (((y + t * 5 + s) % 9) + 9) % 9; return x % 4 === 1 && k < 2.4 ? [k < 1 ? "•" : "·", 1 - (7 - y) / 9] : null },
  ondas: (x, y, t) => { const h = 3.4 + Math.sin(x / 7 + t * 2) * 1.5 + Math.sin(x / 3.1 - t) * 0.7; const d = Math.abs(y - h); return d < 0.6 ? ["━", 1] : d < 1.3 ? ["·", 0.45] : null },
  nenhum: () => null,
}
async function mostra(e: Efeito) {
  if (!colorido() || e === "nenhum") return
  const L = Math.min(64, (process.stdout.columns ?? 80) - 4), A = 7, q = (t: number) => Array.from({ length: A }, (_, y) => "  " + Array.from({ length: L }, (_, x) => { const p = PRE[e](x, y, t); if (!p) return " "; const k = Math.max(0.15, Math.min(1, p[1])); return `\x1b[38;2;${Math.round(255 * k)};${Math.round(120 * k)};${Math.round(80 * k)}m${p[0]}\x1b[0m` }).join("")).join("\x1b[K\n") + "\x1b[K\n"
  if (!vivo()) return void process.stdout.write(q(1))
  process.stdout.write("\x1b[?25l"); for (let i = 0; i < 54; i++) { process.stdout.write(`\x1b[?2026h${i ? `\x1b[${A}A\r` : ""}${q(i / 20)}\x1b[?2026l`); await esp(45) } process.stdout.write("\x1b[?25h")
}
export async function efeitos(args: string[]): Promise<number> {
  const pede = args[0]?.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), atual = lido()
  process.once("SIGINT", () => { process.stdout.write("\x1b[?25h\n"); process.exit(130) })
  if (pede === "ver") { for (const e of Object.keys(EFEITOS) as Efeito[]) if (e !== "nenhum") { diz(`\n  ${forte(e)}`); await mostra(e) } return 0 }
  if (pede && !(pede in EFEITOS)) return diz(`${mau("Não conheço esse efeito:")} ${pede}\nEscolha: ${Object.keys(EFEITOS).join(", ")}`), 1
  if (pede) { guardar(pede as Efeito); diz(); await mostra(pede as Efeito); diz(`\n  ${verde("✓")} Efeito da tela inicial: ${forte(pede)}\n`); return 0 }
  diz(`\n  ${forte("Efeitos da tela inicial")}\n`); for (const [k, t] of Object.entries(EFEITOS)) diz(`  ${k === atual ? laca("●") : fraco("○")} ${(k as string).padEnd(10)} ${fraco(t)}`)
  diz(`\n  Trocar: ${laca("ttyai efeitos estrelas")}    Ver todos: ${laca("ttyai efeitos ver")}\n  ${fraco("Dentro da ttyai, /animacoes desliga todo movimento.")}\n`); return 0
}
