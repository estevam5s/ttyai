// `ttyai local`: escolhe, baixa e testa modelos que rodam neste computador, sem chave e sem internet depois de baixados.
import os from "node:os"
import { createInterface } from "node:readline/promises"
import { Motor, PASTA, pastasDaBatuta } from "@opencode/util/ttyai/motor"
import { ollama } from "@opencode/util/ttyai/locais"

const cor = process.stdout.isTTY && !process.env.NO_COLOR
const c = (n: string, t: string) => (cor ? `\x1b[${n}m${t}\x1b[0m` : t)
const laca = (t: string) => c("38;2;255;106;74", t)
const fraco = (t: string) => c("2", t)
const forte = (t: string) => c("1", t)
const gb = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1).replace(".", ",")} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`)

/** Sugestões conferidas no Hugging Face em 31/12/2026, da menor para a maior. Todas Apache 2.0. */
const SUGESTOES = [
  { repo: "unsloth/Qwen3.5-2B-GGUF", gb: 1.3, para: "computador simples; respostas curtas e textos" },
  { repo: "unsloth/Qwen3.5-4B-GGUF", gb: 2.7, para: "bom começo com 8 GB de memória" },
  { repo: "unsloth/Qwen3.5-9B-GGUF", gb: 5.7, para: "16 GB de memória; código e raciocínio" },
  { repo: "unsloth/gemma-4-12b-it-GGUF", gb: 7.1, para: "16 GB ou mais; texto e imagem" },
  { repo: "unsloth/Qwen3-Coder-30B-A3B-Instruct-GGUF", gb: 18.6, para: "32 GB ou mais; feito para programar" },
  { repo: "unsloth/Qwen3-Coder-Next-GGUF", gb: 48.5, para: "64 GB ou mais; o maior para programar" },
]

function barra(feito: number, total: number, extra = "") {
  const larg = Math.max(10, Math.min(36, (process.stdout.columns ?? 80) - 44))
  const p = total ? Math.min(1, feito / total) : 0
  const cheio = Math.round(p * larg)
  return `${laca("━".repeat(cheio))}${fraco("─".repeat(larg - cheio))} ${String(Math.floor(p * 100)).padStart(3)}% ${fraco(`${gb(feito)} de ${gb(total)}${extra}`)}`
}
const linha = (t: string) => {
  if (process.stdout.isTTY) process.stdout.write(`\r\x1b[2K${t}`)
}
const diz = (t = "") => process.stdout.write(t + "\n")

const AJUDA = `${forte("ttyai local")}  modelos que rodam neste computador

  ttyai local                     o que há e o que cabe aqui
  ttyai local baixar [modelo]     baixa; sem nome, sugere pelo tamanho da memória
  ttyai local buscar <texto>      procura no Hugging Face
  ttyai local testar [modelo]     faz uma pergunta e mede a velocidade
  ttyai local apagar <modelo>     apaga do disco
  ttyai local motor               instala ou atualiza o motor (llama.cpp)

O que a Batuta baixou aparece aqui, e o Ollama também é usado quando está aberto.`

export async function local(args: string[]): Promise<number> {
  const motor = new Motor()
  const [acao = "lista", ...resto] = args
  const parar = () => {
    void motor.desligar().finally(() => process.exit(130))
  }
  process.once("SIGINT", parar)
  try {
    if (acao === "--help" || acao === "-h" || acao === "ajuda") return diz(AJUDA), 0
    if (acao === "lista" || acao === "listar" || acao === "list") return await lista(motor), 0
    if (acao === "motor") return await instalar(motor, true), 0
    if (acao === "buscar" || acao === "search") return await buscar(motor, resto.join(" "))
    if (acao === "baixar" || acao === "pull" || acao === "add") return await baixar(motor, resto)
    if (acao === "testar" || acao === "test") return await testar(motor, resto[0])
    if (acao === "apagar" || acao === "rm") return await apagar(motor, resto[0])
    diz(AJUDA)
    return 1
  } catch (e) {
    linha("")
    process.stderr.write(`${c("31", "Não deu:")} ${e instanceof Error ? e.message : String(e)}\n`)
    return 1
  } finally {
    process.removeListener("SIGINT", parar)
    await motor.desligar()
  }
}

async function lista(motor: Motor) {
  const mem = os.totalmem()
  const m = motor.programa()
  diz(`${laca(">_")} ${forte("Modelos neste computador")}  ${fraco(`${gb(mem)} de memória, ${os.cpus()[0]?.model.trim() ?? os.arch()}`)}`)
  diz()
  const tem = motor.modelos()
  const daBatuta = pastasDaBatuta().some((p) => motor.programa()?.programa.startsWith(p))
  for (const x of tem) diz(`  ${laca("●")} local/${x.id}${x.visao ? fraco("  vê imagens") : ""}`)
  const ol: { id: string; tamanho: number }[] | null = await ollama.lista()
  for (const x of ol ?? []) diz(`  ${laca("●")} ollama/${x.id}  ${fraco(gb(x.tamanho))}`)
  if (!tem.length && !ol?.length) diz("  Nenhum ainda.")
  diz()
  diz(fraco(`  Motor: ${m ? `llama.cpp ${m.versao}${daBatuta ? ", o da Batuta" : ""}` : "ainda não instalado; vem junto com o primeiro modelo"}`))
  if (ol === null) diz(fraco("  Ollama: não está aberto"))
  diz()
  diz(forte("Sugestões para esta máquina"))
  for (const s of cabem(mem)) diz(`  ${s.repo.padEnd(44)} ${String(s.gb).replace(".", ",").padStart(5)} GB  ${fraco(s.para)}`)
  diz()
  diz(`Baixar: ${forte("ttyai local baixar")}   Ajuda: ${forte("ttyai local ajuda")}`)
}

function cabem(mem: number) {
  const l = SUGESTOES.filter((s) => s.gb * 1.15e9 + 1.5e9 < mem * 0.7)
  return l.length ? l.slice(-3) : SUGESTOES.slice(0, 1)
}

async function instalar(motor: Motor, sempre = false) {
  if (!sempre && motor.programa()) return
  diz(`${laca(">_")} Motor llama.cpp, da página oficial, com a assinatura conferida`)
  const m: any = await motor.locais.instalaMotor((p: any) => linha(`  ${barra(p.feito, p.total)}`))
  linha("")
  diz(`  ${laca("✓")} ${m.versao} instalado`)
}

async function buscar(motor: Motor, texto: string) {
  if (!texto) return diz("Diga o que procurar. Por exemplo: ttyai local buscar coder"), 1
  const r: any = await motor.locais.procura({ busca: texto })
  for (const m of r.lista.slice(0, 20)) diz(`  ${m.id.padEnd(58)} ${fraco(`${Number(m.baixados).toLocaleString("pt-BR")} vezes baixado`)}`)
  if (!r.lista.length) diz("  Nada encontrado.")
  diz(`\nBaixar: ${forte("ttyai local baixar <nome>")}`)
  return 0
}

async function baixar(motor: Motor, args: string[]) {
  let [repo, versao] = args
  if (!repo) {
    const l = cabem(os.totalmem())
    const melhor = l.at(-1)!
    l.forEach((s, i) => diz(`  ${laca(String(i + 1))}  ${s.repo.split("/")[1]!.replace(/-GGUF$/, "").padEnd(32)} ${String(s.gb).replace(".", ",")} GB  ${fraco(s.para)}`))
    if (!process.stdin.isTTY) repo = melhor.repo
    else {
      const rl = createInterface({ input: process.stdin, output: process.stdout })
      const q = (await rl.question(`\nQual? Enter baixa o ${l.length}: `)).trim()
      rl.close()
      repo = q ? (l[Number(q) - 1]?.repo ?? q) : melhor.repo
    }
  }
  repo = repo.replace(/^https:\/\/huggingface\.co\//, "")
  if (!repo.includes("/")) {
    // Nome sem dono vai para o Ollama, quando ele está aberto.
    if ((await ollama.lista()) === null) throw new Error("Escreva o nome como no Hugging Face: dono/modelo. Ou abra o Ollama para baixar por lá.")
    await ollama.baixa(repo, (p: any) => linha(`  ${barra(p.feito ?? 0, p.total ?? 0)}`))
    linha("")
    return diz(`  ${laca("✓")} ollama/${repo}`), 0
  }
  await instalar(motor)
  const a: any = await motor.locais.arquivos(repo)
  const v = versao ? a.versoes.find((x: any) => x.nome.toLowerCase() === versao!.toLowerCase()) : a.versoes.find((x: any) => x.indicada)
  if (!v) throw new Error(a.versoes.length ? `Nenhuma versão cabe bem aqui. As que existem: ${a.versoes.map((x: any) => x.nome).join(", ")}` : "Este repositório não tem arquivo GGUF.")
  if (v.cabe === "nao") throw new Error(`${v.nome} tem ${gb(v.tamanho)} e não cabe na memória deste computador.`)
  diz(`${laca(">_")} ${forte(repo)}  ${v.nome}, ${gb(v.tamanho)}${v.cabe === "aperta" ? c("33", "  vai ficar apertado na memória") : ""}`)
  const rel = setInterval(() => {
    const d: any = [...motor.locais.downloads.values()][0]
    if (d) linha(`  ${d.conferindo ? "Conferindo o arquivo" : barra(d.feito, d.total, d.velocidade ? `, ${gb(d.velocidade)}/s` : "")}`)
  }, 120)
  const parar = () => motor.locais.paraDeBaixar([...motor.locais.downloads.keys()][0])
  process.once("SIGINT", parar)
  let id: string
  try {
    id = await motor.locais.baixaModelo(repo, v.nome)
  } finally {
    clearInterval(rel)
    linha("")
  }
  diz(`  ${laca("✓")} Pronto: ${forte(`local/${id}`)}`)
  diz(`\nUsar agora: ${forte(`ttyai -m local/${id}`)}`)
  return 0
}

async function testar(motor: Motor, nome?: string) {
  const r = await motor.ligar()
  if (!r) throw new Error("Nenhum modelo baixado. Rode: ttyai local baixar")
  const id = nome?.replace(/^local\//, "") ?? r.modelos[0]!.id
  if (!r.modelos.some((m) => m.id === id)) throw new Error(`Não há ${id}. Os que há: ${r.modelos.map((m) => m.id).join(", ")}`)
  const t0 = performance.now()
  const resp = await fetch(`${r.url}/v1/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${r.chave}`, "content-type": "application/json" },
    body: JSON.stringify({ model: id, max_tokens: 120, chat_template_kwargs: { enable_thinking: false }, messages: [{ role: "user", content: "Em uma frase, em português: o que é um terminal?" }] }),
  })
  const j: any = await resp.json()
  if (!resp.ok) throw new Error(j.error?.message ?? `O motor respondeu ${resp.status}`)
  diz(`  ${j.choices[0].message.content.trim()}`)
  const v = j.timings?.predicted_per_second
  diz(fraco(`\n  ${id}: ${((performance.now() - t0) / 1000).toFixed(1).replace(".", ",")} s com a abertura${v ? `, ${Math.round(v)} tokens por segundo` : ""}`))
  return 0
}

async function apagar(motor: Motor, nome?: string) {
  const id = nome?.replace(/^local\//, "")
  if (!id) throw new Error("Diga qual apagar: ttyai local apagar <modelo>")
  if (!motor.locais.lista().some((m: any) => m.id === id)) throw new Error(`${id} não foi baixado pela ttyai em ${PASTA}. O que veio da Batuta se apaga por lá.`)
  await motor.locais.apaga(id)
  diz(`  ${laca("✓")} ${id} apagado`)
  return 0
}
