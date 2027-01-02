import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { Locais } from "./locais.js"

/** Onde a ttyai guarda os modelos dela. */
export const PASTA = process.env.TTYAI_LOCAIS ?? path.join(os.homedir(), ".ttyai", "locais")

/** Pastas da Batuta, o editor: o que foi baixado lá aparece aqui, sem baixar de novo. */
export function pastasDaBatuta() {
  const casa = os.homedir()
  const dados =
    process.platform === "darwin"
      ? path.join(casa, "Library", "Application Support")
      : process.platform === "win32"
        ? (process.env.APPDATA ?? path.join(casa, "AppData", "Roaming"))
        : (process.env.XDG_CONFIG_HOME ?? path.join(casa, ".config"))
  const pastas = [path.join(dados, "Batuta", "User", "globalStorage", "batuta.batuta-agentes", "locais")]
  try {
    // A Batuta 1.3 anota aqui a pasta que a pessoa escolheu.
    const j = JSON.parse(fs.readFileSync(path.join(casa, ".batuta", "locais.json"), "utf8"))
    if (typeof j.pasta === "string" && path.isAbsolute(j.pasta)) pastas.unshift(j.pasta)
  } catch {}
  return [...new Set(pastas)]
}

const acervo = (pasta: string) => path.join(pasta, "modelos")

/** Reúne os modelos das duas pastas em uma só, por atalhos, porque o motor lê uma pasta. */
export function juntar() {
  const juntos = path.join(PASTA, "juntos")
  const querem = new Map<string, string>()
  for (const p of [PASTA, ...pastasDaBatuta()]) {
    let nomes: string[] = []
    try {
      nomes = fs.readdirSync(acervo(p))
    } catch {}
    for (const n of nomes) {
      const alvo = path.join(acervo(p), n)
      if (!querem.has(n) && fs.existsSync(path.join(alvo, "batuta.json"))) querem.set(n, alvo)
    }
  }
  if (querem.size === 0 && !fs.existsSync(juntos)) return []
  fs.mkdirSync(juntos, { recursive: true })
  for (const n of fs.readdirSync(juntos)) {
    const a = path.join(juntos, n)
    // Só mexe em atalho: uma pasta de verdade aqui não foi posta por este código.
    if (!fs.lstatSync(a).isSymbolicLink()) continue
    if (fs.readlinkSync(a).replace(/[\\/]$/, "") !== querem.get(n)) fs.unlinkSync(a)
  }
  for (const [n, alvo] of querem) {
    const a = path.join(juntos, n)
    if (!fs.existsSync(a)) fs.symlinkSync(alvo, a, process.platform === "win32" ? "junction" : "dir")
  }
  return [...querem.keys()].sort()
}

export type Modelo = { id: string; visao: boolean }

/** O motor desta máquina: um processo só, que carrega o modelo na hora do uso e solta depois de parado. */
export class Motor {
  private rodando: any
  private assinatura = ""
  readonly locais = new Locais(PASTA, { opcoes: opcoes })

  programa(): any {
    const meu = this.locais.motor()
    if (meu) return meu
    for (const p of pastasDaBatuta()) {
      const m = new Locais(p).motor()
      if (m) return m
    }
    return null
  }

  /** Lista os modelos prontos. Não abre nada. */
  modelos(): Modelo[] {
    return juntar().map((id) => {
      let visao = false
      try {
        visao = !!JSON.parse(fs.readFileSync(path.join(PASTA, "juntos", id, "batuta.json"), "utf8")).visao
      } catch {}
      return { id, visao }
    })
  }

  /** Abre o motor, se houver modelo e programa, e devolve o endereço e a senha desta sessão. */
  async ligar() {
    const lista = this.modelos()
    const m = lista.length ? this.programa() : null
    if (!m) {
      await this.desligar()
      return undefined
    }
    if (!this.rodando) {
      const l: any = new Locais(PASTA, { opcoes })
      l.modelos = path.join(PASTA, "juntos")
      l.motor = () => m
      this.rodando = l
    }
    const url: string = await this.rodando.liga()
    const agora = lista.map((x) => x.id).join("\n")
    if (this.assinatura && this.assinatura !== agora) await this.rodando.pede("/models?reload=1").catch(() => {})
    this.assinatura = agora
    return { url, chave: this.rodando.chave as string, modelos: lista }
  }

  async desligar() {
    const l = this.rodando
    this.rodando = undefined
    this.assinatura = ""
    await l?.desliga()
  }
}

function opcoes() {
  const n = (v: string | undefined) => (v && /^\d+$/.test(v) ? Number(v) : undefined)
  return {
    contexto: n(process.env.TTYAI_LOCAL_CONTEXTO),
    minutosParado: n(process.env.TTYAI_LOCAL_MINUTOS),
    simultaneos: 1,
    vulkan: process.env.TTYAI_LOCAL_VULKAN === "1",
  }
}
