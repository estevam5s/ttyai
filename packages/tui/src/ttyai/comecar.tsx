import { TextAttributes } from "@opentui/core"
import { Plugin } from "@opencode/plugin/tui"
import { createEffect, createMemo, createSignal, For, Show } from "solid-js"
import { useConfig } from "../config"
import { useArgs } from "../context/args"
import { useLocal } from "../context/local"
import { useStorage } from "../context/storage"
import { useTheme, useThemes } from "../context/theme"
import { useTerminalDimensions } from "../util/terminal-dimensions"
import { LACA, LogoVivo } from "./desenho"
import { cortar } from "./dados"

// Os temas que mais mudam a cara da tela. A lista inteira fica em /temas.
const TEMAS = ["opencode", "cursor", "github", "dracula", "nord", "gruvbox", "one-dark", "tokyonight", "catppuccin", "vercel"]
const PASSOS = ["Aparência", "Inteligência", "Permissões", "Tela e avisos", "Pronto"] as const
type Item = { titulo: string; texto: string; marca?: boolean; usar: () => void; aoPassar?: () => void }

const feito = () => useStorage().store<{ feito: boolean }>("ttyai-comecar", { initial: { feito: false } })

function Comecar(props: { context: Plugin.Context; fechar: () => void }) {
  const tema = useTheme()
  const temas = useThemes()
  const cfg = useConfig()
  const local = useLocal()
  const tela = useTerminalDimensions()
  const [, guardar] = feito()
  const [passo, setPasso] = createSignal(0)
  const [pos, setPos] = createSignal(0)
  const c = props.context
  const util = () => Math.min(84, tela().width - 4)
  const mudar = (f: (r: any) => void) =>
    void cfg.update(f).catch((e: unknown) => c.ui.toast.show({ variant: "error", message: String(e) }))
  const sessao = (o: object) => mudar((r) => { r.session = { ...r.session, ...o } })
  const sair = () => { void guardar((d) => { d.feito = true }); props.fechar() }
  const ir = (n: number) => {
    if (n < 0) return
    if (n >= PASSOS.length) return sair()
    setPasso(n)
    setPos(0)
  }
  const nomeDoModelo = () => (local.model.current() ? local.model.parsed() : undefined)
  const auto = () => cfg.data.session.permissions === "autoaccept"
  const liga = (titulo: string, texto: string, marca: boolean, usar: () => void): Item => ({ titulo, texto, marca, usar })

  const itens = createMemo((): Item[] => {
    switch (passo()) {
      case 0: {
        const todos = temas.all()
        const nomes = [...new Set([temas.selected, ...TEMAS])].filter((n) => n in todos)
        return nomes.slice(0, Math.max(4, tela().height - 22)).map((n) => ({
          titulo: n === "opencode" ? "ttyai" : n,
          texto: n === "opencode" ? "o de fábrica" : "",
          marca: temas.selected === n,
          usar: () => { temas.set(n); ir(1) },
        }))
      }
      case 1: {
        const m = nomeDoModelo()
        return [
          ...(m ? [{ titulo: `Usar ${m.model}`, texto: `já está ligado, por ${m.provider}`, marca: true, usar: () => ir(2) }] : []),
          { titulo: "Ligar uma conta ou uma chave", texto: "Claude Code, GPT, Gemini, NVIDIA e outras", usar: () => void c.keymap.dispatch("provider.connect") },
          { titulo: "Escolher outro modelo", texto: "a lista do que já está ligado", usar: () => void c.keymap.dispatch("model.list") },
          { titulo: "Rodar neste computador, sem chave", texto: "saia e rode: ttyai local baixar", usar: () => c.ui.toast.show({ variant: "info", message: "Saia com ctrl+c e rode: ttyai local baixar. O modelo aparece aqui sozinho." }) },
          { titulo: "Deixar para depois", texto: "/conectar e /modelos fazem o mesmo", usar: () => ir(2) },
        ]
      }
      case 2:
        return [
          liga("Perguntar antes de agir", "mostra a mudança ou o comando e espera o seu sim", !auto(), () => { sessao({ permissions: "prompt" }); ir(3) }),
          liga("Agir sem perguntar", "edita e roda comandos sozinha, em todos os projetos", auto(), () => { sessao({ permissions: "autoaccept" }); ir(3) }),
        ]
      case 3:
        return [
          liga("Efeitos e animações", "a chuva de código e os brilhos", cfg.data.animations ?? true, () => mudar((r) => { r.animations = !(cfg.data.animations ?? true) })),
          liga("Aviso quando termina", "notificação do sistema", cfg.data.attention.notifications, () => mudar((r) => { r.attention = { ...r.attention, notifications: !cfg.data.attention.notifications } })),
          liga("Som quando termina", "um toque curto", cfg.data.attention.sound, () => mudar((r) => { r.attention = { ...r.attention, sound: !cfg.data.attention.sound } })),
          liga("Mostrar o raciocínio", "o que o modelo pensa antes de responder", cfg.data.session.thinking !== "hide", () => sessao({ thinking: cfg.data.session.thinking === "hide" ? "show" : "hide" })),
          liga("Barra lateral", "contexto, tarefas e MCP ao lado da conversa", cfg.data.session.sidebar !== "hide", () => sessao({ sidebar: cfg.data.session.sidebar === "hide" ? "auto" : "hide" })),
          liga("Velocidade da resposta", "tokens por segundo", cfg.data.session.tps, () => sessao({ tps: !cfg.data.session.tps })),
        ]
      default:
        return [
          { titulo: "Começar a usar", texto: "", usar: sair },
          { titulo: "Abrir a Central", texto: "uso, conversas, modelos e ferramentas", usar: () => { sair(); c.keymap.dispatch("ttyai.central") } },
          { titulo: "Rever do início", texto: "", usar: () => ir(0) },
        ]
    }
  })
  const marcavel = () => passo() === 3
  const mover = (n: number) => setPos((p) => (p + n + itens().length) % itens().length)
  const usar = () => itens()[pos()]?.usar()
  const ajuda = () => ["Mova com as setas e aperte enter para escolher.", "De onde vem o modelo que responde.", "Vale para editar arquivos e rodar comandos.", "Enter liga e desliga. A seta para a direita segue.", "Mude o que quiser depois, em /central ou /ajustes."][passo()]

  c.keymap.layer(() => ({
    commands: [
      { bind: "escape", title: "pular", run: sair },
      { bind: "down", title: "descer", run: () => mover(1) },
      { bind: "up", title: "subir", run: () => mover(-1) },
      { bind: "right", title: "próximo passo", run: () => ir(passo() + 1) },
      { bind: "tab", title: "próximo passo", run: () => ir(passo() + 1) },
      { bind: "left", title: "passo anterior", run: () => ir(passo() - 1) },
      { bind: "return", title: "escolher", run: usar },
      { bind: "space", title: "escolher", run: usar },
    ],
  }))

  return (
    <box width="100%" height="100%" backgroundColor={tema.background.base} alignItems="center" justifyContent="center">
      <Show when={tela().height >= 26 && tela().width >= 50}>
        <LogoVivo />
        <box height={1} />
      </Show>
      <text fg={tema.text.muted}>Configuração inicial, um minuto</text>
      <box height={1} flexShrink={0} />
      <box flexDirection="row" flexShrink={0}>
        <For each={PASSOS}>
          {(p, i) => (
            <text selectable={false} wrapMode="none" fg={i() === passo() ? LACA : i() < passo() ? tema.text.base : tema.text.muted} onMouseUp={() => ir(i())}>
              {`${i() < passo() ? "✓" : i() === passo() ? "●" : "○"}${util() >= 80 || i() === passo() ? ` ${p}` : ""}${i() < PASSOS.length - 1 ? (util() >= 80 ? "  ─  " : " ─ ") : ""}`}
            </text>
          )}
        </For>
      </box>
      <box height={1} flexShrink={0} />
      <box
        width={util()}
        border
        borderStyle="rounded"
        borderColor={tema.border.base}
        title={` ${PASSOS[passo()]} `}
        titleColor={LACA}
        paddingLeft={1}
        paddingRight={1}
        flexShrink={0}
      >
        <text fg={tema.text.muted}>{ajuda()}</text>
        <box height={1} />
        <Show when={passo() === PASSOS.length - 1}>
          <For
            each={[
              ["Tema", temas.selected === "opencode" ? "ttyai" : temas.selected],
              ["Modelo", nomeDoModelo()?.model ?? "nenhum ainda, use /conectar"],
              ["Permissão", auto() ? "age sem perguntar" : "pergunta antes de agir"],
              ["Comandos", "digite / no campo para ver todos"],
              ["Arquivos", "digite @ para pôr um arquivo no pedido"],
            ]}
          >
            {([n, v]) => (
              <text fg={tema.text.base} wrapMode="none" truncate>
                <span style={{ fg: tema.text.muted }}>{n!.padEnd(12)}</span>
                {v}
              </text>
            )}
          </For>
          <box height={1} />
        </Show>
        <For each={itens()}>
          {(o, i) => (
            <box flexDirection="row" gap={1} onMouseOver={() => setPos(i())} onMouseUp={() => o.usar()}>
              <text flexShrink={0} selectable={false} fg={pos() === i() ? LACA : tema.text.muted}>
                {pos() === i() ? "❯" : " "}
              </text>
              <text flexShrink={0} selectable={false} wrapMode="none" fg={pos() === i() ? LACA : tema.text.base} attributes={pos() === i() ? TextAttributes.BOLD : 0}>
                {(marcavel() ? (o.marca ? "[x] " : "[ ] ") : "") + cortar(o.titulo, util() - 8)}
              </text>
              <Show when={!marcavel() && o.marca}>
                <text flexShrink={0} selectable={false} fg={tema.text.feedback.success.base}>✓</text>
              </Show>
              <Show when={o.texto && util() >= 60}>
                <text flexShrink={1} minWidth={0} selectable={false} wrapMode="none" truncate fg={tema.text.muted}>{o.texto}</text>
              </Show>
            </box>
          )}
        </For>
      </box>
      <box height={1} flexShrink={0} />
      <text fg={tema.text.muted}>{util() >= 60 ? "↑↓ escolher   enter usar   ←→ passos   esc pular tudo" : "↑↓ enter ←→ esc"}</text>
    </box>
  )
}

export default Plugin.define({
  id: "ttyai.comecar",
  setup(context) {
    const abrir = () => {
      const atual = context.ui.router.current()
      if (atual.type === "plugin" && atual.name === "comecar") return
      context.ui.dialog.clear()
      context.ui.router.navigate({ type: "plugin", name: "comecar", data: {} })
    }
    context.ui.router.register({
      name: "comecar",
      render: () => <Comecar context={context} fechar={() => context.ui.router.navigate({ type: "home" })} />,
    })
    context.ui.slot({
      append: "app",
      render() {
        const args = useArgs()
        const [guardado] = feito()
        let visto = false
        // Só no primeiro uso, e só quando a pessoa abriu a tela inicial sem pedir nada.
        createEffect(() => {
          if (visto) return
          visto = true
          if (guardado.feito || process.env.TTYAI_SEM_INICIO || process.env.NODE_ENV === "test") return
          if (process.env.OPENCODE_DRIVE || process.env.OPENCODE_STORY || process.env.OPENCODE_ROUTE) return
          if (args.prompt || args.continue || args.sessionID || args.newSessionID) return
          if (context.ui.router.current().type !== "home") return
          queueMicrotask(abrir)
        })
        context.keymap.layer(() => ({
          mode: "global",
          commands: [
            { id: "ttyai.comecar", title: "Configuração inicial: tema, modelo, permissão e avisos", group: "Sistema", slash: { name: "comecar", aliases: ["configurar"] }, palette: true, run: abrir },
          ],
        }))
        return null
      },
    })
  },
})
