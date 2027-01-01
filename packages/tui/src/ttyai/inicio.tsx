import { createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import { TextAttributes } from "@opentui/core"
import { useTheme } from "../context/theme"
import { useData } from "../context/data"
import { useRoute } from "../context/route"
import { useLocal } from "../context/local"
import { useLocation } from "../context/location"
import { useTuiApp, useTuiPaths } from "../context/runtime"
import { useTerminalDimensions } from "../util/terminal-dimensions"
import { abbreviateHome } from "../util/path-format"
import type { PromptRef } from "../component/prompt"
import { ACOES, cortar, DICAS, ha, recentes } from "./dados"
import { LACA, Mascara } from "./desenho"

/** Cabeçalho da tela inicial: a máscara, a versão, o modelo e a pasta. Cabe em 4 linhas. */
export function Cabecalho() {
  const tema = useTheme()
  const data = useData()
  const app = useTuiApp()
  const pastas = useTuiPaths()
  const local = useLocal()
  const lugar = useLocation()
  const tela = useTerminalDimensions()
  const util = () => tela().width - 20
  const modelo = () => (local.model.current() ? local.model.parsed() : undefined)
  const pasta = () => {
    const d = lugar.current?.directory ?? data.location.default().directory
    const ramo = data.location.vcs.info(lugar.current)?.branch.current
    return cortar(abbreviateHome(d, pastas.home) + (ramo ? ` (${ramo})` : ""), util())
  }
  return (
    <box flexDirection="row" gap={2} flexShrink={0} zIndex={1}>
      <Show when={tela().width >= 44}>
        <Mascara />
      </Show>
      <box flexGrow={1} minWidth={0}>
        <text wrapMode="none" fg={tema.text.muted}>
          <span style={{ fg: tema.text.base, attributes: TextAttributes.BOLD }}>ttyai</span> v{app.version}
        </text>
        <Show
          when={modelo()}
          fallback={
            <text wrapMode="none" fg={tema.text.muted}>
              {local.model.catalogReady ? "Nenhum modelo ligado ainda" : "Procurando modelos…"}
            </text>
          }
        >
          {(m) => (
            <text wrapMode="none" truncate fg={tema.text.muted}>
              {m().model} · {m().provider}
            </text>
          )}
        </Show>
        <text wrapMode="none" truncate fg={tema.text.muted}>{pasta()}</text>
      </box>
    </box>
  )
}

/** Sem modelo, a primeira tela diz como ter um, começando pelo que não pede conta. */
export function SemModelo(props: { campo: PromptRef | undefined }) {
  const tema = useTheme()
  const local = useLocal()
  const por = (texto: string) => () => props.campo?.set({ text: texto, files: [], agents: [], pasted: [] })
  return (
    <Show when={local.model.catalogReady && !local.model.current()}>
      <box border borderStyle="rounded" borderColor={LACA} paddingLeft={1} paddingRight={1} title=" Escolha de onde vem a IA " titleColor={LACA} flexShrink={0} zIndex={1}>
        <text fg={tema.text.base}><span style={{ fg: LACA }}>1 </span>Neste computador, sem chave: saia e rode <b>ttyai local baixar</b></text>
        <text fg={tema.text.base} onMouseUp={por("/conectar ")}><span style={{ fg: LACA }}>2 </span>Com o seu Claude Code: <b>/conectar</b>, depois Claude Agent</text>
        <text fg={tema.text.base} onMouseUp={por("/conectar ")}><span style={{ fg: LACA }}>3 </span>Com uma conta ou chave: <b>/conectar</b> (GPT, Gemini, NVIDIA e outras)</text>
        <text fg={tema.text.muted}>O que você baixou na Batuta ou no Ollama aparece sozinho.</text>
      </box>
    </Show>
  )
}

/** O que aparece abaixo do campo: conversas recentes, ações e uma dica. Some em janela pequena. */
export function Inicio(props: { campo: PromptRef | undefined }) {
  const tema = useTheme()
  const data = useData()
  const rota = useRoute()
  const tela = useTerminalDimensions()
  const [sobre, setSobre] = createSignal("")
  const [dica, setDica] = createSignal(Math.floor(Math.random() * DICAS.length))
  const rel = setInterval(() => setDica((d) => (d + 1) % DICAS.length), 9000)
  onCleanup(() => clearInterval(rel))
  const largura = () => Math.min(96, tela().width - 4)
  const conversas = createMemo(() => recentes(data.session.list(), tela().height >= 30 ? 6 : 3))

  return (
    <Show when={tela().height >= 20 && tela().width >= 50}>
      <box width={largura()} flexShrink={0} paddingTop={1} paddingLeft={2} gap={1} zIndex={1}>
        <Show when={conversas().length > 0}>
          <box>
            <text fg={tema.text.muted}>Continuar de onde parou</text>
            <For each={conversas()}>
              {(s) => (
                <box
                  flexDirection="row"
                  justifyContent="space-between"
                  backgroundColor={sobre() === s.id ? tema.background.action.primary.hovered : undefined}
                  onMouseOver={() => setSobre(s.id)}
                  onMouseOut={() => setSobre("")}
                  onMouseUp={() => rota.navigate({ type: "session", sessionID: s.id })}
                >
                  <text fg={tema.text.base} selectable={false}>
                    <span style={{ fg: s.outcome === "failed" ? tema.text.feedback.error.base : LACA }}>› </span>
                    {cortar(s.title || "Conversa sem título", largura() - 18)}
                  </text>
                  <text fg={tema.text.muted} selectable={false}>{ha(s.time.updated)}</text>
                </box>
              )}
            </For>
          </box>
        </Show>
        <box flexDirection="row" gap={2}>
          <For each={ACOES.slice(0, largura() >= 72 ? 6 : 4)}>
            {(a) => (
              <text
                fg={sobre() === a.nome ? tema.text.base : tema.text.muted}
                selectable={false}
                onMouseOver={() => setSobre(a.nome)}
                onMouseOut={() => setSobre("")}
                onMouseUp={() => props.campo?.set({ text: `/${a.nome} `, files: [], agents: [], pasted: [] })}
              >
                <span style={{ fg: LACA }}>/</span>
                {a.nome}
              </text>
            )}
          </For>
        </box>
        <text fg={tema.text.muted} wrapMode="none">
          <span style={{ fg: LACA }}>※ </span>
          {DICAS[dica()]}
        </text>
      </box>
    </Show>
  )
}
