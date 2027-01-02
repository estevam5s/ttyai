import { createMemo, createResource, createSignal, For, onCleanup, Show, type JSX } from "solid-js"
import { TextAttributes } from "@opentui/core"
import { useTheme } from "../context/theme"
import { useData } from "../context/data"
import { useRoute } from "../context/route"
import { useClient } from "../context/client"
import { useConfig } from "../config"
import { useLocal } from "../context/local"
import { useLocation } from "../context/location"
import { useTuiApp, useTuiPaths } from "../context/runtime"
import { useTerminalDimensions } from "../util/terminal-dimensions"
import { abbreviateHome } from "../util/path-format"
import type { PromptRef } from "../component/prompt"
import { ACOES, cortar, DICAS, ha, listaAberta, recentes } from "./dados"
import { LACA, LogoVivo } from "./desenho"

/** Largura da coluna do meio. Tudo na tela inicial usa a mesma. */
export const coluna = (tela: number) => Math.min(100, Math.max(20, tela - 2))

/** Cabeçalho da tela inicial, no meio: o nome, a versão, o modelo e a pasta. */
export function Cabecalho() {
  const tema = useTheme()
  const data = useData()
  const app = useTuiApp()
  const pastas = useTuiPaths()
  const local = useLocal()
  const lugar = useLocation()
  const tela = useTerminalDimensions()
  const grande = () => tela().height >= 22 && tela().width >= 50
  const modelo = () => (local.model.current() ? local.model.parsed() : undefined)
  const pasta = () => {
    const d = lugar.current?.directory ?? data.location.default().directory
    const ramo = data.location.vcs.info(lugar.current)?.branch.current
    return cortar(abbreviateHome(d, pastas.home) + (ramo ? ` (${ramo})` : ""), coluna(tela().width) - 4)
  }
  return (
    <box alignItems="center" flexShrink={0} width="100%">
      <Show when={grande()} fallback={<text fg={LACA} attributes={TextAttributes.BOLD}>{">_ ttyai"}</text>}>
        <LogoVivo />
        <box height={1} />
      </Show>
      <text wrapMode="none" truncate fg={tema.text.muted}>
        <Show when={modelo()} fallback={local.model.catalogReady ? "Nenhum modelo ligado ainda" : "Procurando modelos…"}>
          {(m) => (
            <>
              <span style={{ fg: tema.text.base, attributes: TextAttributes.BOLD }}>{cortar(m().model, 40)}</span>
              {` · ${cortar(m().provider, 24)}`}
            </>
          )}
        </Show>
        {` · v${app.version}`}
      </text>
      <text wrapMode="none" truncate fg={tema.text.muted}>{pasta()}</text>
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


function Quadro(props: { titulo: string; lado?: string; children: JSX.Element }) {
  const tema = useTheme()
  return (
    <box
      border
      borderStyle="rounded"
      borderColor={tema.border.base}
      title={` ${props.titulo} `}
      titleColor={LACA}
      paddingLeft={1}
      paddingRight={1}
      flexGrow={1}
      flexBasis={0}
      minWidth={0}
    >
      {props.children}
    </box>
  )
}

const TECLAS = [["/", "comandos"], ["@", "arquivos"], ["!", "terminal"], ["/central", "painel"], ["/comecar", "configurar"]] as const

/** O que aparece abaixo do campo: conversas, projeto, ações e uma dica. Some em janela pequena. */
export function Inicio(props: { campo: PromptRef | undefined }) {
  const tema = useTheme()
  const data = useData()
  const rota = useRoute()
  const cfg = useConfig()
  const cliente = useClient()
  const lugar = useLocation()
  const tela = useTerminalDimensions()
  const [sobre, setSobre] = createSignal("")
  const [dica, setDica] = createSignal(Math.floor(Math.random() * DICAS.length))
  const rel = setInterval(() => setDica((d) => (d + 1) % DICAS.length), 9000)
  onCleanup(() => clearInterval(rel))
  const largura = () => coluna(tela().width)
  const dois = () => largura() >= 84 && tela().height >= 28
  const meia = () => (dois() ? Math.floor((largura() - 1) / 2) : largura()) - 4
  const conversas = createMemo(() => recentes(data.session.list(), tela().height >= 28 ? 5 : 3))
  const onde = () => lugar.current ?? data.location.default()
  // Pasta sem Git, ou servidor ocupado: a linha só não aparece.
  const [mudou] = createResource(onde, (l) =>
    cliente.api.vcs.status({ location: l }).then((r) => r.data.length, () => undefined),
  )
  const conta = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
  const projeto = createMemo((): [string, string, string][] => {
    const l = onde()
    const git = data.location.vcs.info(l)?.branch.current
    const mcp = data.location.mcp.server.list(l) ?? []
    const ligados = mcp.filter((m) => m.status.status === "connected").length
    return [
      ["Git", git ? `${git}${mudou() ? `, ${conta(mudou()!, "arquivo mudou", "arquivos mudaram")}` : mudou() === 0 ? ", nada pendente" : ""}` : "pasta sem Git", "projeto"],
      ["Agentes", conta((data.location.agent.list(l) ?? []).filter((a) => !a.hidden).length, "pronto", "prontos"), "central"],
      ["Skills", `${(data.location.skill.list(l) ?? []).length} e ${conta((data.location.command.list(l) ?? []).length, "comando", "comandos")}`, "central"],
      ["MCP", mcp.length ? `${ligados} de ${mcp.length} no ar` : "nenhum ligado", "central"],
      ["Permissão", cfg.data.session.permissions === "autoaccept" ? "age sem perguntar" : "pergunta antes de agir", "permissoes"],
    ]
  })
  const por = (texto: string) => () => props.campo?.set({ text: texto, files: [], agents: [], pasted: [] })

  return (
    <Show when={tela().height >= 20 && tela().width >= 50 && !listaAberta()}>
      <box width={largura()} flexShrink={1} minHeight={0} overflow="hidden" paddingTop={1} gap={1} zIndex={1}>
        <box flexDirection="row" gap={1} flexShrink={0}>
          <Quadro titulo={conversas().length ? "Continuar de onde parou" : "Para começar"}>
            <Show
              when={conversas().length > 0}
              fallback={
                <For each={ACOES.slice(0, 5)}>
                  {(a) => (
                    <text
                      fg={sobre() === a.nome ? tema.text.base : tema.text.muted}
                      selectable={false}
                      wrapMode="none"
                      truncate
                      onMouseOver={() => setSobre(a.nome)}
                      onMouseOut={() => setSobre("")}
                      onMouseUp={por(`/${a.nome} `)}
                    >
                      <span style={{ fg: tema.text.base }}>{`/${a.nome}`.padEnd(11)}</span>
                      {a.texto}
                    </text>
                  )}
                </For>
              }
            >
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
                    <text fg={tema.text.base} selectable={false} wrapMode="none">
                      <span style={{ fg: s.outcome === "failed" ? tema.text.feedback.error.base : LACA }}>› </span>
                      {cortar(s.title || "Conversa sem título", meia() - 14)}
                    </text>
                    <text fg={tema.text.muted} selectable={false}>{ha(s.time.updated)}</text>
                  </box>
                )}
              </For>
            </Show>
          </Quadro>
          <Show when={dois()}>
            <Quadro titulo="Este projeto">
              <For each={projeto()}>
                {([nome, valor, comando]) => (
                  <text
                    selectable={false}
                    wrapMode="none"
                    truncate
                    fg={sobre() === nome ? LACA : tema.text.base}
                    onMouseOver={() => setSobre(nome)}
                    onMouseOut={() => setSobre("")}
                    onMouseUp={por(`/${comando}`)}
                  >
                    <span style={{ fg: tema.text.muted }}>{nome.padEnd(11)}</span>
                    {cortar(valor, meia() - 11)}
                  </text>
                )}
              </For>
            </Quadro>
          </Show>
        </box>
        <box alignItems="center" flexShrink={0}>
          <text fg={tema.text.muted} wrapMode="none" selectable={false}>
            <For each={TECLAS.slice(0, largura() >= 74 ? 5 : 3)}>
              {([t, n], i) => (
                <>
                  <span style={{ fg: LACA }}>{(i() ? "    " : "") + t}</span>
                  {` ${n}`}
                </>
              )}
            </For>
          </text>
          <box height={1} />
          <text fg={tema.text.muted} wrapMode="none" truncate>
            <span style={{ fg: LACA }}>※ </span>
            {DICAS[dica()]}
          </text>
        </box>
      </box>
    </Show>
  )
}
