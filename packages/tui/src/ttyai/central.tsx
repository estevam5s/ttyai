import { proximoEfeito } from "./desenho"
import { execFileSync } from "node:child_process"
import os from "node:os"
import type { ScrollBoxRenderable } from "@opentui/core"
import { TextAttributes } from "@opentui/core"
import { Plugin } from "@opencode/plugin/tui"
import { createEffect, createMemo, createResource, createSignal, For, Match, onCleanup, Show, Switch, type JSX } from "solid-js"
import { useConfig } from "../config"
import { useTheme } from "../context/theme"
import { useTerminalDimensions } from "../util/terminal-dimensions"
import { ShimmerText } from "../component/shimmer-text"
import { LACA } from "./desenho"
import { barra, cortar, dolar, faisca, ha, numero, porDia, recentes, total } from "./dados"

const ABAS = ["Visão geral", "Conversas", "Modelos", "Ferramentas", "Projeto", "Ajustes"] as const
type Linha = { titulo: string; lado?: string; abrir?: () => void }

function Cartao(props: { titulo: string; valor: string; pe: string; traco?: string }) {
  const tema = useTheme()
  return (
    <box border borderStyle="rounded" borderColor={tema.border.base} paddingLeft={1} paddingRight={1} flexGrow={1} flexBasis={0} minWidth={20}>
      <text fg={tema.text.muted}>{props.titulo}</text>
      <text fg={tema.text.base} attributes={TextAttributes.BOLD}>{props.valor}</text>
      <text fg={props.traco ? LACA : tema.text.muted}>{props.traco ?? props.pe}</text>
    </box>
  )
}

function Bloco(props: { titulo: string; children: JSX.Element }) {
  const tema = useTheme()
  return (
    <box border borderStyle="rounded" borderColor={tema.border.base} title={` ${props.titulo} `} titleColor={LACA} paddingLeft={1} paddingRight={1} flexShrink={0}>
      {props.children}
    </box>
  )
}

function Central(props: { context: Plugin.Context; fechar: () => void; aba?: number }) {
  const tema = useTheme()
  const cfg = useConfig()
  const tela = useTerminalDimensions()
  const [aba, setAba] = createSignal(props.aba ?? 0)
  const [pos, setPos] = createSignal(0)
  const [maquina, setMaquina] = createSignal(medir())
  let rolagem: ScrollBoxRenderable | undefined
  const c = props.context
  const d = c.data
  const util = () => Math.min(124, tela().width - 4)

  const [uso, { refetch }] = createResource(() => {
    const h = new Date()
    return c.client.experimental.session.stats({
      from: new Date(h.getFullYear(), h.getMonth(), h.getDate() - 89).getTime(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      tools: "none",
    })
  })
  const [mudancas] = createResource(async () => (await c.client.vcs.status({ location: c.location })).data)
  const rel = setInterval(() => setMaquina(medir()), 2000)
  onCleanup(() => clearInterval(rel))

  const dias = createMemo(() => (uso() ? porDia(uso()!, 30) : []))
  const mudar = (f: (r: any) => void) => void cfg.update(f).catch((e: unknown) => c.ui.toast.show({ variant: "error", message: String(e) }))
  const ir = (id: string) => () => { props.fechar(); c.keymap.dispatch(id) }
  const sim = (v: boolean) => (v ? "ligado" : "desligado")

  const linhas = createMemo((): Linha[] => {
    if (aba() === 1)
      return recentes(d.session.list(), 200).map((s) => ({
        titulo: (d.session.status(s.id) === "running" ? "◐ " : s.outcome === "failed" ? "✕ " : "› ") + (s.title || "Conversa sem título"),
        lado: `${s.cost > 0 ? dolar(s.cost) + "  " : ""}${numero(total(s.tokens))} tokens  ${ha(s.time.updated)}`,
        abrir: () => c.ui.router.navigate({ type: "session", sessionID: s.id }),
      }))
    if (aba() === 2)
      return [
        { titulo: "Trocar o modelo", lado: "/modelos", abrir: ir("model.list") },
        { titulo: "Ligar uma conta ou chave", lado: "/conectar", abrir: ir("provider.connect") },
        { titulo: "Ver limites das contas", lado: "/uso", abrir: ir("usage.show") },
        ...(uso()?.models ?? []).toSorted((a, b) => total(b.tokens) - total(a.tokens)).map((m) => ({ titulo: m.model.id, lado: `${numero(m.steps)} etapas  ${numero(total(m.tokens))} tokens  ${dolar(m.cost)}` })),
      ]
    if (aba() === 3)
      return [
        ...(d.location.mcp.server.list(c.location) ?? []).map((m) => ({ titulo: `MCP  ${m.name}`, lado: ({ connected: "conectado", failed: "falhou", disabled: "desligado", needs_auth: "precisa de login" } as Record<string, string>)[m.status.status] ?? m.status.status, abrir: ir("mcp.list") })),
        ...(d.location.agent.list(c.location) ?? []).filter((a) => !a.hidden).map((a) => ({ titulo: `Agente  ${a.name ?? a.id}`, lado: a.mode === "subagent" ? "ajudante" : "principal", abrir: ir("agent.list") })),
        ...(d.location.command.list(c.location) ?? []).map((k) => ({ titulo: `/${k.name}`, lado: cortar(k.description ?? "", 60) })),
        ...(d.location.skill.list(c.location) ?? []).map((k) => ({ titulo: `Skill  ${k.name}`, lado: cortar(k.description ?? "", 60) })),
      ]
    if (aba() === 4)
      return (mudancas() ?? []).map((m) => ({ titulo: `${({ added: "+", deleted: "-", modified: "~" } as const)[m.status]} ${m.file}`, lado: `+${m.additions}  -${m.deletions}` }))
    if (aba() === 5) {
      const auto = cfg.data.session.permissions === "autoaccept"
      return [
        { titulo: "Perguntar antes de agir", lado: sim(!auto), abrir: () => mudar((r) => { r.session = { ...r.session, permissions: auto ? "prompt" : "autoaccept" } }) },
        { titulo: "Efeitos e animações", lado: sim(cfg.data.animations ?? true), abrir: () => mudar((r) => { r.animations = !(cfg.data.animations ?? true) }) },
        { titulo: "Barra lateral da conversa", lado: cfg.data.session.sidebar === "hide" ? "escondida" : "automática", abrir: () => mudar((r) => { r.session = { ...r.session, sidebar: cfg.data.session.sidebar === "hide" ? "auto" : "hide" } }) },
        { titulo: "Mostrar o raciocínio", lado: sim(cfg.data.session.thinking !== "hide"), abrir: () => mudar((r) => { r.session = { ...r.session, thinking: cfg.data.session.thinking === "hide" ? "show" : "hide" } }) },
        { titulo: "Velocidade da resposta (tokens por segundo)", lado: sim(cfg.data.session.tps), abrir: () => mudar((r) => { r.session = { ...r.session, tps: !cfg.data.session.tps } }) },
        { titulo: "Abas em pé, na lateral", lado: sim(cfg.data.tabs.layout === "vertical"), abrir: () => mudar((r) => { r.tabs = { ...r.tabs, layout: cfg.data.tabs.layout === "vertical" ? "horizontal" : "vertical" } }) },
        { titulo: "Som quando termina", lado: sim(cfg.data.attention.sound), abrir: () => mudar((r) => { r.attention = { ...r.attention, sound: !cfg.data.attention.sound } }) },
        { titulo: "Aviso do sistema quando termina", lado: sim(cfg.data.attention.notifications), abrir: () => mudar((r) => { r.attention = { ...r.attention, notifications: !cfg.data.attention.notifications } }) },
        { titulo: "Trocar o tema", lado: "/temas", abrir: ir("theme.switch") },
        { titulo: "Todos os ajustes", lado: "/ajustes", abrir: ir("opencode.settings") },
      ]
    }
    return []
  })

  const trocar = (n: number) => { setAba((n + ABAS.length) % ABAS.length); setPos(0) }
  const mover = (n: number) => setPos((p) => Math.max(0, Math.min(linhas().length - 1, p + n)))
  createEffect(() => {
    const y = pos()
    if (!rolagem) return
    const alt = rolagem.viewport.height
    if (y < rolagem.scrollTop) rolagem.scrollTo(y)
    else if (y >= rolagem.scrollTop + alt) rolagem.scrollTo(y - alt + 1)
  })

  c.keymap.layer(() => ({
    commands: [
      { bind: "escape", title: "voltar", run: props.fechar },
      { bind: "q", title: "voltar", run: props.fechar },
      { bind: "right", title: "próxima aba", run: () => trocar(aba() + 1) },
      { bind: "tab", title: "próxima aba", run: () => trocar(aba() + 1) },
      { bind: "left", title: "aba anterior", run: () => trocar(aba() - 1) },
      { bind: "shift+tab", title: "aba anterior", run: () => trocar(aba() - 1) },
      { bind: "down", title: "descer", run: () => mover(1) },
      { bind: "up", title: "subir", run: () => mover(-1) },
      { bind: "pagedown", title: "descer mais", run: () => mover(10) },
      { bind: "pageup", title: "subir mais", run: () => mover(-10) },
      { bind: "return", title: "abrir", run: () => linhas()[pos()]?.abrir?.() },
      { bind: "r", title: "atualizar", run: () => void refetch() },
      ...ABAS.map((a, i) => ({ bind: String(i + 1), title: a, run: () => trocar(i) })),
    ],
  }))

  return (
    <box width="100%" height="100%" backgroundColor={tema.background.base} alignItems="center" paddingTop={1}>
      <box width={util()} flexGrow={1} minHeight={0} gap={1}>
        <box flexDirection="row" justifyContent="space-between" flexShrink={0}>
          <ShimmerText shimmer={tema.text.base} fg={LACA} attributes={TextAttributes.BOLD}>{">_ ttyai central"}</ShimmerText>
          <text fg={tema.text.muted}>{cortar(c.ui.format.path(c.location?.directory ?? d.location.default().directory), Math.max(10, util() - 30))}</text>
        </box>
        <box flexDirection="row" gap={1} flexShrink={0}>
          <For each={ABAS}>
            {(a, i) => (
              <box paddingLeft={1} paddingRight={1} backgroundColor={aba() === i() ? LACA : undefined} onMouseUp={() => trocar(i())}>
                <text fg={aba() === i() ? tema.background.base : tema.text.muted} selectable={false}>{util() < 84 ? String(i() + 1) + (aba() === i() ? ` ${a}` : "") : `${i() + 1} ${a}`}</text>
              </box>
            )}
          </For>
        </box>
        <Switch>
          <Match when={aba() === 0}>
            <scrollbox flexGrow={1} minHeight={0} contentOptions={{ gap: 1 }}>
              <Show when={!uso.error} fallback={<text fg={tema.text.feedback.error.base}>Não deu para ler o uso. Aperte r para tentar de novo.</text>}>
                <Show when={uso()} fallback={<text fg={tema.text.muted}>Reunindo os seus números…</text>}>
                  {(u) => (
                    <>
                      <box flexDirection="row" flexWrap="wrap" gap={1} flexShrink={0}>
                        <Cartao titulo="Tokens em 90 dias" valor={numero(total(u().tokens))} pe="" traco={faisca(dias().slice(-16).map((x) => x.etapas))} />
                        <Cartao titulo="Custo" valor={dolar(u().cost)} pe={u().cost > 0 ? "pelo preço de tabela" : "modelos sem cobrança"} />
                        <Cartao titulo="Conversas" valor={numero(u().sessions)} pe={`${numero(u().prompts)} pedidos`} />
                        <Cartao titulo="Dias seguidos" valor={numero(u().streak)} pe={`${numero(u().activeDays)} dias de uso`} />
                      </box>
                      <Bloco titulo="Etapas por dia, últimos 14 dias">
                        <For each={dias().slice(-14)}>
                          {(x) => {
                            const m = Math.max(1, ...dias().slice(-14).map((y) => y.etapas))
                            const [cheio, vazio] = barra(x.etapas, m, Math.max(10, util() - 24))
                            return (
                              <text fg={tema.text.muted}>
                                {x.dia.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}{"  "}
                                <span style={{ fg: LACA }}>{cheio}</span>
                                <span style={{ fg: tema.border.base }}>{vazio}</span>{"  "}
                                <span style={{ fg: tema.text.base }}>{numero(x.etapas)}</span>
                              </text>
                            )
                          }}
                        </For>
                      </Bloco>
                      <Bloco titulo="Modelos mais usados">
                        <Show when={u().models.length} fallback={<text fg={tema.text.muted}>Nenhum pedido ainda. Volte à conversa e mande o primeiro.</text>}>
                          <For each={u().models.toSorted((a, b) => total(b.tokens) - total(a.tokens)).slice(0, 5)}>
                            {(m) => {
                              const [cheio, vazio] = barra(total(m.tokens), Math.max(...u().models.map((y) => total(y.tokens))), 18)
                              return (
                                <text fg={tema.text.base}>
                                  <span style={{ fg: LACA }}>{cheio}</span><span style={{ fg: tema.border.base }}>{vazio}</span>{"  "}
                                  {cortar(m.model.id, Math.max(12, util() - 44)).padEnd(Math.max(12, util() - 44))} {numero(total(m.tokens)).padStart(9)}
                                </text>
                              )
                            }}
                          </For>
                        </Show>
                      </Bloco>
                      <Bloco titulo="Este computador">
                        <For each={maquina()}>
                          {(m) => {
                            const [cheio, vazio] = barra(m.uso, 100, 24)
                            return (
                              <text fg={tema.text.muted}>
                                {m.nome.padEnd(13)}<span style={{ fg: m.uso > 85 ? tema.text.feedback.error.base : LACA }}>{cheio}</span><span style={{ fg: tema.border.base }}>{vazio}</span>{"  "}
                                <span style={{ fg: tema.text.base }}>{m.texto}</span>
                              </text>
                            )
                          }}
                        </For>
                      </Bloco>
                    </>
                  )}
                </Show>
              </Show>
            </scrollbox>
          </Match>
          <Match when={true}>
            <Show when={aba() === 4}>
              <text fg={tema.text.base} flexShrink={0}>
                <span style={{ fg: LACA }}>git </span>{d.location.vcs.info(c.location)?.branch.current ?? "sem Git"}
                <span style={{ fg: tema.text.muted }}>{`   ${linhas().length} arquivos sem commit   /diff abre as diferenças`}</span>
              </text>
            </Show>
            <Show when={linhas().length} fallback={<box flexGrow={1}><text fg={tema.text.muted}>{aba() === 4 ? (mudancas.loading ? "Olhando o Git…" : "Nada mudou desde o último commit.") : aba() === 1 ? "Nenhuma conversa ainda. Aperte esc e faça o primeiro pedido." : "Nada por aqui ainda."}</text></box>}>
              <scrollbox ref={(r: ScrollBoxRenderable) => (rolagem = r)} flexGrow={1} minHeight={0}>
                <For each={linhas()}>
                  {(l, i) => (
                    <box
                      height={1}
                      flexDirection="row"
                      justifyContent="space-between"
                      paddingLeft={1}
                      paddingRight={1}
                      backgroundColor={pos() === i() ? tema.background.action.primary.hovered : undefined}
                      onMouseOver={() => setPos(i())}
                      onMouseUp={() => l.abrir?.()}
                    >
                      <text fg={l.abrir || aba() === 4 ? tema.text.base : tema.text.muted} selectable={false}>{cortar(l.titulo, Math.max(12, util() - 6 - Math.min(util() - 20, l.lado?.length ?? 0)))}</text>
                      <text fg={tema.text.muted} selectable={false}>{cortar(l.lado ?? "", util() - 20)}</text>
                    </box>
                  )}
                </For>
              </scrollbox>
            </Show>
          </Match>
        </Switch>
        <text fg={tema.text.muted} flexShrink={0} paddingBottom={1}>{"←→ abas   ↑↓ escolher   enter abrir   r atualizar   esc voltar"}</text>
      </box>
    </box>
  )
}

/** No macOS, o "livre" do sistema ignora o que ele solta quando precisa; o vm_stat conta essa parte. */
function livreDeVerdade() {
  if (process.platform !== "darwin") return os.freemem()
  try {
    const t = execFileSync("/usr/bin/vm_stat", { encoding: "utf8", timeout: 500 })
    const n = (k: string) => Number(t.match(new RegExp(`${k}:\\s+(\\d+)`))?.[1] ?? 0)
    const pagina = Number(t.match(/page size of (\d+)/)?.[1] ?? 16384)
    return (n("Pages free") + n("Pages inactive") + n("Pages speculative") + n("Pages purgeable")) * pagina
  } catch {
    return os.freemem()
  }
}

let antes = os.cpus().map((x) => x.times)
function medir() {
  const agora = os.cpus().map((x) => x.times)
  let livre = 0, soma = 0
  agora.forEach((t, i) => {
    const a = antes[i]
    if (!a) return
    livre += t.idle - a.idle
    soma += Object.values(t).reduce((x, y) => x + y, 0) - Object.values(a).reduce((x, y) => x + y, 0)
  })
  antes = agora
  const cpu = soma > 0 ? Math.round((1 - livre / soma) * 100) : 0
  const g = (n: number) => (n / 1024 ** 3).toFixed(1).replace(".", ",") + " GB"
  const mem = os.totalmem() - livreDeVerdade()
  const eu = process.memoryUsage().rss
  return [
    { nome: "Processador", uso: cpu, texto: `${cpu}% de ${agora.length} núcleos` },
    { nome: "Memória", uso: Math.round((mem / os.totalmem()) * 100), texto: `${g(mem)} de ${g(os.totalmem())}` },
    { nome: "Esta ttyai", uso: Math.round((eu / os.totalmem()) * 100), texto: g(eu) },
  ]
}

export default Plugin.define({
  id: "ttyai.central",
  setup(context) {
    const [volta, setVolta] = createSignal({ ...context.ui.router.current() })
    const abrir = (aba: number) => {
      const atual = context.ui.router.current()
      if (atual.type === "plugin" && atual.name === "central") return
      setVolta({ ...atual })
      context.ui.dialog.clear()
      context.ui.router.navigate({ type: "plugin", name: "central", data: { aba } })
    }
    context.ui.router.register({
      name: "central",
      render: (e) => <Central context={context} aba={e.data?.aba} fechar={() => context.ui.router.navigate(volta())} />,
    })
    context.ui.slot({
      append: "app",
      render() {
        const cfg = useConfig()
        const auto = () => cfg.data.session.permissions === "autoaccept"
        context.keymap.layer(() => ({
          mode: "global",
          commands: [
            { id: "ttyai.central", title: "Central: uso, conversas, modelos e ajustes", group: "Sistema", slash: { name: "central", aliases: ["painel"] }, palette: true, run: () => abrir(0) },
            { id: "ttyai.projeto", title: "O que mudou no projeto", group: "Sistema", slash: { name: "projeto" }, palette: true, run: () => abrir(4) },
            {
              id: "ttyai.permissoes",
              title: auto() ? "Voltar a perguntar antes de agir" : "Agir sem perguntar",
              group: "Sistema",
              slash: { name: "permissoes", aliases: ["permissions"] },
              palette: true,
              async run() {
                const novo = auto() ? "prompt" : "autoaccept"
                if (novo === "autoaccept" && !(await context.ui.dialog.confirm({ title: "Agir sem perguntar?", message: "A ttyai vai editar arquivos e rodar comandos sem pedir licença. Vale para todos os projetos até você desligar.", label: { confirm: "Pode agir", cancel: "Continuar perguntando" } }))) return
                await cfg.update((r: any) => { r.session = { ...r.session, permissions: novo } })
                context.ui.toast.show({ variant: novo === "prompt" ? "success" : "warning", message: novo === "prompt" ? "A ttyai volta a perguntar antes de agir." : "A ttyai agora age sem perguntar." })
              },
            },
            {
              id: "ttyai.efeito",
              title: "Trocar o desenho de fundo da tela inicial",
              group: "Sistema",
              slash: { name: "efeito", aliases: ["efeitos"] },
              palette: true,
              run: () => context.ui.toast.show({ variant: "info", message: proximoEfeito() }),
            },
            {
              id: "ttyai.animacoes",
              title: (cfg.data.animations ?? true) ? "Desligar os efeitos" : "Ligar os efeitos",
              group: "Sistema",
              slash: { name: "animacoes" },
              palette: true,
              run: () => void cfg.update((r: any) => { r.animations = !(cfg.data.animations ?? true) }),
            },
          ],
        }))
        return null
      },
    })
  },
})
