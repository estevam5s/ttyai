import { createSignal } from "solid-js"
import { TokenUsage } from "@opencode/schema/token-usage"
import type { SessionInfo, SessionStatsInfo } from "@opencode/client"

export const numero = (v: number) => new Intl.NumberFormat("pt-BR", { notation: v >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(v)
export const dolar = (v: number) => "US$ " + new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: v > 0 && v < 0.01 ? 4 : 2 }).format(v)

export function ha(ms: number, agora = Date.now()) {
  const m = Math.floor(Math.max(0, agora - ms) / 60_000)
  if (m < 1) return "agora"
  if (m < 60) return `há ${m} min`
  if (m < 1440) return `há ${Math.floor(m / 60)} h`
  const d = Math.floor(m / 1440)
  return d === 1 ? "ontem" : `há ${d} dias`
}

export const cortar = (t: string, n: number) => (t.length <= n ? t : t.slice(0, Math.max(0, n - 1)) + "…")

/** Conversas principais, da mais nova para a mais antiga. As arquivadas ficam de fora. */
export const recentes = (l: readonly SessionInfo[], n: number) =>
  l.filter((s) => !s.parentID && !s.time.archived).toSorted((a, b) => b.time.updated - a.time.updated).slice(0, n)

const BLOCOS = "▁▂▃▄▅▆▇█"
export function faisca(v: readonly number[]) {
  const maior = Math.max(0, ...v)
  return v.map((x) => (x <= 0 || !maior ? "▁" : BLOCOS[Math.min(7, Math.ceil((x / maior) * 7))]!)).join("")
}

/** Etapas por dia nos últimos `n` dias, com zero nos dias parados. */
export function porDia(s: Pick<SessionStatsInfo, "activity">, n: number, hoje = new Date()) {
  const mapa = new Map(s.activity.map((a) => [a.date, a.steps]))
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - (n - 1 - i))
    const chave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    return { dia: d, etapas: mapa.get(chave) ?? 0 }
  })
}

export const total = (t: SessionStatsInfo["tokens"]) => TokenUsage.total(t)

export function barra(parte: number, todo: number, largura: number) {
  const n = todo > 0 ? Math.round((parte / todo) * largura) : 0
  const cheio = parte > 0 ? Math.max(1, Math.min(largura, n)) : 0
  return ["━".repeat(cheio), "─".repeat(Math.max(0, largura - cheio))] as const
}

export const ACOES = [
  { nome: "planejar", titulo: "Planejar", texto: "pensa antes de escrever" },
  { nome: "corrigir", titulo: "Corrigir", texto: "acha a causa do erro" },
  { nome: "revisar", titulo: "Revisar", texto: "olha o que mudou" },
  { nome: "explicar", titulo: "Explicar", texto: "conta o que o código faz" },
  { nome: "testar", titulo: "Testar", texto: "roda e conserta" },
  { nome: "commit", titulo: "Commit", texto: "escreve a mensagem" },
] as const

export const DICAS = [
  "Digite @ para pôr um arquivo no pedido",
  "Comece com ! para rodar um comando do terminal",
  "/central mostra uso, conversas, modelos e ferramentas",
  "/permissoes escolhe se a ttyai pergunta antes de agir",
  "/temas troca as cores; /animacoes liga e desliga os efeitos",
  "/efeito troca o desenho de fundo: chuva, estrelas, brasas e ondas",
  "ttyai saude, no terminal, examina a instalação",
  "/comecar abre de novo a configuração inicial",
  "/abrir muda de projeto sem sair daqui",
  "/planejar monta o passo a passo sem mexer em nada",
  "Shift+Tab troca de agente no meio da conversa",
  "/desfazer volta a última mudança",
]

/** A lista de comandos está aberta: a tela inicial esconde o que fica embaixo. */
export const [listaAberta, setListaAberta] = createSignal(false)
