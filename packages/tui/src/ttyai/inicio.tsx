import { createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import { useTheme } from "../context/theme"
import { useData } from "../context/data"
import { useRoute } from "../context/route"
import { useLocation } from "../context/location"
import { usePermission } from "../context/permission"
import { useTerminalDimensions } from "../util/terminal-dimensions"
import type { PromptRef } from "../component/prompt"
import { ACOES, cortar, DICAS, ha, recentes } from "./dados"
import { LACA } from "./desenho"

/** O que aparece abaixo do campo: ações, conversas recentes e o estado do projeto. Some em janela pequena. */
export function Inicio(props: { campo: PromptRef | undefined }) {
  const tema = useTheme()
  const data = useData()
  const rota = useRoute()
  const local = useLocation()
  const modo = usePermission()
  const tela = useTerminalDimensions()
  const [sobre, setSobre] = createSignal("")
  const [dica, setDica] = createSignal(Math.floor(Math.random() * DICAS.length))
  const rel = setInterval(() => setDica((d) => (d + 1) % DICAS.length), 9000)
  onCleanup(() => clearInterval(rel))
  const largura = () => Math.min(75, tela().width - 4)
  const conversas = createMemo(() => recentes(data.session.list(), tela().height >= 34 ? 5 : 3))
  const ramo = () => data.location.vcs.info(local.current)?.branch.current
  const modelos = () => data.location.model.list(local.current)?.length ?? 0
  const skills = () => data.location.skill.list(local.current)?.length ?? 0

  return (
    <Show when={tela().height >= 24 && tela().width >= 60}>
      <box width={largura()} flexShrink={0} paddingTop={1} gap={1} zIndex={1}>
        <box flexDirection="row" justifyContent="space-between">
          <For each={ACOES}>
            {(a) => (
              <box
                paddingLeft={1}
                paddingRight={1}
                backgroundColor={sobre() === a.nome ? tema.background.action.primary.hovered : undefined}
                onMouseOver={() => setSobre(a.nome)}
                onMouseOut={() => setSobre("")}
                onMouseUp={() => props.campo?.set({ text: `/${a.nome} `, files: [], agents: [], pasted: [] })}
              >
                <text fg={tema.text.base} selectable={false}>
                  <span style={{ fg: LACA }}>/</span>
                  {a.nome}
                </text>
              </box>
            )}
          </For>
        </box>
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
        <box flexDirection="row" justifyContent="space-between">
          <text fg={tema.text.muted} wrapMode="none">
            <span style={{ fg: LACA }}>● </span>
            {DICAS[dica()]}
          </text>
        </box>
        <box flexDirection="row" justifyContent="flex-end" marginTop={-1}>
          <Show when={largura() >= 70 && DICAS[dica()]!.length < 42}>
            <text fg={tema.text.muted} wrapMode="none">
              {[ramo() && `git ${cortar(ramo()!, 14)}`, modelos() && `${modelos()} modelos`, skills() && `${skills()} skills`].filter(Boolean).join(" · ")}
            </text>
          </Show>
        </box>
        <Show when={modo.mode === "autoaccept"}>
          <text fg={tema.text.feedback.warning.base}>Agindo sem perguntar. /permissoes volta a perguntar.</text>
        </Show>
      </box>
    </Show>
  )
}
