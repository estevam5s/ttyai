// `ttyai saude`: um exame do que costuma dar problema. Só lê. Não mostra chave nenhuma.
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import net from "node:net"
import os from "node:os"
import path from "node:path"
import { Motor } from "@opencode/util/ttyai/motor"
import { ollama } from "@opencode/util/ttyai/locais"
import { defaultPort } from "../services/service-config"
import { OPENCODE_VERSION } from "../version"
import { doSite, maisNova, PROGRAMA } from "./atualizar"
import { maior } from "./notas"
import { diz, dobra, forte, fraco, laca, marca, mau, ouro, passo, verde } from "./tela"
type R = { n: "ok" | "aviso" | "erro"; t: string; faz?: string }
const gb = (n: number) => (n / 1e9).toFixed(1).replace(".", ",") + " GB"
const roda = (p: string, a: string[]) => { const r = spawnSync(p, a, { encoding: "utf8", timeout: 6000, windowsHide: true }); return r.status === 0 ? r.stdout.trim() : undefined }
const E: [string, () => Promise<R>][] = [
  ["Programa", async () => { const qs = (process.env.PATH ?? "").split(path.delimiter).map((d) => path.join(d, path.basename(PROGRAMA))).filter((f) => fs.existsSync(f)), u = [...new Set(qs.map((f) => { try { return fs.realpathSync(f) } catch { return f } }))]
    if (u.length > 1) return { n: "aviso", t: `${OPENCODE_VERSION}, e há ${u.length} cópias no PATH: ${u.join(", ")}`, faz: "Deixe só uma. A primeira da lista é a que abre." }
    return qs.length || !doSite() ? { n: "ok", t: `${OPENCODE_VERSION} em ${process.execPath}` } : { n: "aviso", t: `${OPENCODE_VERSION}, mas a pasta não está no PATH`, faz: `Acrescente ${path.dirname(PROGRAMA)} ao PATH e abra outro terminal.` } }],
  ["Versão", async () => { try { const v = await maisNova(6000); return maior(v, OPENCODE_VERSION) ? { n: "aviso", t: `há uma mais nova: ${v}`, faz: "Rode ttyai upgrade." } : { n: "ok", t: "é a mais nova" } } catch { return { n: "aviso", t: "o site não respondeu", faz: "Confira a internet. A ttyai funciona sem ele, com um modelo local." } } }],
  ["Terminal", async () => { const t = process.env.TERM_PROGRAM ?? process.env.TERM ?? "desconhecido", cor = /truecolor|24bit/i.test(process.env.COLORTERM ?? "") || /iTerm|WezTerm|ghostty|vscode|kitty|Batuta/i.test(t), w = process.stdout.columns ?? 0
    if (!process.stdout.isTTY) return { n: "ok", t: "sem tela (saída redirecionada)" }
    if (w < 60) return { n: "aviso", t: `janela com ${w} colunas`, faz: "Aumente para 80 ou mais: parte da tela fica escondida." }
    return cor ? { n: "ok", t: `${t}, ${w} x ${process.stdout.rows}, todas as cores` } : { n: "aviso", t: `${t}, sem indicar cor de 24 bits`, faz: "As cores podem sair aproximadas. Ghostty, iTerm2, WezTerm e Windows Terminal mostram todas." } }],
  ["Git", async () => { const v = roda("git", ["--version"]); if (!v) return { n: "aviso", t: "não encontrado", faz: "Sem ele não há histórico para desfazer nem comparar. Instale em git-scm.com." }; const r = roda("git", ["rev-parse", "--abbrev-ref", "HEAD"]); return { n: "ok", t: v.replace("git version ", "") + (r ? `, nesta pasta no ramo ${r}` : ", esta pasta não é um repositório") } }],
  ["Disco", async () => { try { const s = fs.statfsSync(os.homedir()), l = s.bavail * s.bsize; return l < 1.5e9 ? { n: l < 4e8 ? "erro" : "aviso", t: `${gb(l)} livres`, faz: "A atualização pede 600 MB, e um modelo local pede de 1 a 20 GB." } : { n: "ok", t: `${gb(l)} livres` } } catch { return { n: "ok", t: "não deu para medir" } } }],
  ["Memória", async () => { const t = os.totalmem(); return { n: "ok", t: `${Math.round(t / 2 ** 30)} GB. ${t < 9e9 ? "Cabe um modelo local pequeno, de 2B a 4B" : t < 2e10 ? "Cabem modelos locais de até 9B a 12B" : "Cabem modelos locais grandes"}` } }],
  ["Modelos locais", async () => { const m = new Motor(), a = m.modelos().length, o = (await ollama.lista()) as unknown[] | null, b = o?.length ?? 0
    return a + b ? { n: "ok", t: `${a} ${a === 1 ? "baixado" : "baixados"}, ${o ? `${b} no Ollama` : "Ollama fechado"}` } : { n: "ok", t: "nenhum. ttyai local baixar escolhe um para este computador" } }],
  ["Chaves", async () => { const n = Object.keys(process.env).filter((k) => /^(ANTHROPIC|OPENAI|GEMINI|GOOGLE_GENERATIVE_AI|GROQ|MISTRAL|OPENROUTER|NVIDIA|XAI|DEEPSEEK)_API_KEY$/.test(k) && process.env[k]).map((k) => k.replace(/_API_KEY$/, "").toLowerCase()); return { n: "ok", t: n.length ? `no ambiente: ${n.join(", ")}. O valor não é mostrado` : "nenhuma no ambiente. As ligadas por /conectar aparecem em ttyai auth list" } }],
  ["Serviço", async () => { const livre = await new Promise<boolean>((r) => { const s = net.createConnection({ port: defaultPort(), host: "127.0.0.1" }); s.setTimeout(700); s.on("connect", () => { s.destroy(); r(false) }); s.on("error", () => r(true)); s.on("timeout", () => { s.destroy(); r(true) }) }); return { n: "ok", t: livre ? "parado. Liga sozinho quando a ttyai abre" : `ligado na porta ${defaultPort()}` } }],
]
export async function saude(args: string[]): Promise<number> {
  const json = args.includes("--json"); if (json) { const l = []; for (const [nome, f] of E) l.push({ nome, ...(await f()) }); diz(JSON.stringify({ versao: OPENCODE_VERSION, sistema: `${process.platform}-${process.arch}`, itens: l }, null, 1)); return l.some((x) => x.n === "erro") ? 1 : 0 }
  await marca(`Exame · ${process.platform}-${process.arch}`); const S = { ok: verde("✓"), aviso: ouro("!"), erro: mau("✗") }, r: R[] = []
  for (const [nome, f] of E) r.push(await passo(nome, () => f().catch((e): R => ({ n: "aviso", t: `não deu para ver (${e instanceof Error ? e.message : e})` })), (x) => `  ${S[x.n]} ${forte(nome.padEnd(15))} ${dobra(x.t, 20)}${x.faz ? `\n${" ".repeat(20)}${laca("→")} ${dobra(x.faz, 22)}` : ""}`))
  const a = r.filter((x) => x.n !== "ok").length; diz(`\n  ${a ? `${a === 1 ? "Um ponto pede" : `${a} pontos pedem`} atenção.` : verde("Tudo certo.")} ${fraco("ttyai saude --json serve para mandar num pedido de ajuda.")}\n`); return r.some((x) => x.n === "erro") ? 1 : 0
}
