// `ttyai upgrade` para quem instalou pelo site: mostra o download de verdade e, no fim, o que mudou.
import { spawn, spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { SITE } from "../../../../ttyai/marca"
import { OPENCODE_VERSION } from "../version"
import { maior } from "./notas"
import { diz, dobra, forte, fraco, laca, marca, mau, passo, verde } from "./tela"
const PASTA = process.env.TTYAI_PASTA ?? path.join(os.homedir(), ".ttyai", "bin")
export const PROGRAMA = path.join(PASTA, process.platform === "win32" ? "ttyai.exe" : "ttyai")
const real = (p: string) => { try { return fs.realpathSync(p) } catch { return p } }
/** Só quem veio do instalador do site. npm, brew e os outros seguem o caminho antigo. */
export const doSite = () => real(process.execPath) === real(PROGRAMA)
export async function maisNova(ms = 9000): Promise<string> {
  const r = await fetch(`${SITE}/api/versao/latest/cli/npm`, { signal: AbortSignal.timeout(ms) })
  const v = r.ok ? String(((await r.json()) as { version?: string }).version ?? "") : ""
  if (!/^\d+\.\d+\.\d+$/.test(v)) throw new Error("o site não disse qual é a versão mais nova")
  return v
}
export async function atualizar(args: string[]): Promise<number> {
  const pedida = args.find((a) => !a.startsWith("-"))?.replace(/^v/, ""), so = args.includes("--check") || args.includes("--ver")
  if (pedida && !/^\d+\.\d+\.\d+$/.test(pedida)) return diz(`${mau("Não deu:")} versão inválida: ${pedida}`), 1
  await marca("Atualizar")
  let v: string
  try { v = pedida ?? (await passo("Perguntando ao site", () => maisNova(), (x) => `  ${verde("✓")} Versão mais nova: ${forte(x)}${fraco(`   a sua: ${OPENCODE_VERSION}`)}`)) }
  catch (e) { return diz(`  ${mau("✗")} ${dobra(`Sem resposta do site (${e instanceof Error ? e.message : e}). Confira a internet e tente de novo.`, 4)}`), 1 }
  if (!pedida && !maior(v, OPENCODE_VERSION)) return diz(`\n  ${verde("Você já está na mais nova.")} ${fraco("ttyai novidades mostra o que ela trouxe.")}\n`), 0
  if (so) return diz(`\n  Para instalar: ${laca("ttyai upgrade")}\n`), 0
  // O instalador cuida do resto: barra, SHA-256, troca com o programa aberto e teste antes de dizer que deu certo.
  const ps = `irm '${SITE}/instalar.ps1' | iex`
  const [prog, a] = process.platform === "win32" ? ["powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps]] : ["bash", ["-c", `set -o pipefail; curl -fsSL --retry 3 '${SITE}/instalar.sh' | bash -s -- --version ${v} --no-modify-path`]]
  const st = await new Promise<number>((r) => { const p = spawn(prog as string, a as string[], { stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, TTYAI_PASTA: PASTA, TTYAI_VERSAO: v, TTYAI_ATUALIZA: "1" } }); p.on("error", () => r(127)); p.on("close", (x) => r(x ?? 1)) })
  if (st !== 0) return diz(`\n  ${mau("A atualização não terminou.")} ${dobra("A versão que você usa continua no lugar. Rode de novo, ou instale pelo site: " + SITE + "/instalar", 2)}\n`), 1
  // Quem conta o que mudou é o programa novo: o antigo não conhece as notas dele.
  spawnSync(PROGRAMA, ["novidades", "--desde", OPENCODE_VERSION], { stdio: "inherit" })
  return 0
}
