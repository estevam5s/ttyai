import { createMemo, createSignal } from "solid-js"
import { copyMode, useConfig, useNewDesigns } from "../config"
import { useRichMedia } from "../config/flag"
import { useThemes } from "../context/theme"
import { useDialog, type DialogContext } from "../ui/dialog"
import { DialogSelect, DialogSelectChoice } from "../ui/dialog-select"
import { useToast } from "../ui/toast"
import { DialogThemeList } from "./dialog-theme-list"

type Setting = {
  title: string
  category: string
  path: string[]
  /** Shown below the list while the setting is selected, under the "new-designs" experiment. */
  description: string
  default: unknown
  /** The default under the `rich_media` flag, when it differs. */
  richMediaDefault?: unknown
  values?: readonly unknown[]
  labels?: readonly string[]
  step?: number
  min?: number
  max?: number
  format?: (value: unknown) => string
  keywords?: readonly string[]
  /** Under the "new-designs" experiment, enter opens this picker instead of cycling. ←/→ still cycle. */
  open?: (dialog: DialogContext) => void
}

export const settings: Setting[] = [
  {
    title: "Tema",
    category: "Aparência",
    path: ["theme", "name"],
    description: "Tema de cores de toda a interface",
    default: "opencode",
    keywords: ["color scheme", "colors"],
    open: (dialog) =>
      dialog.replace(() => (
        <DialogThemeList onClose={() => dialog.replace(() => <DialogConfig current="theme.name" />)} />
      )),
  },
  {
    title: "Modo de cor",
    category: "Aparência",
    path: ["theme", "mode"],
    description: "Claro, escuro ou igual ao sistema",
    default: "system",
    values: ["system", "dark", "light"],
    keywords: ["dark mode", "light mode", "system theme"],
  },
  {
    title: "Animações",
    category: "Aparência",
    path: ["animations"],
    description: "Se os indicadores e as transições se mexem",
    default: false,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["motion", "effects"],
  },
  {
    title: "Barra lateral",
    category: "Sessão",
    path: ["session", "sidebar"],
    description: "Se a barra lateral aparece quando há espaço",
    default: "auto",
    values: ["hide", "auto"],
    keywords: ["side panel"],
  },
  {
    title: "Barra de rolagem",
    category: "Sessão",
    path: ["session", "scrollbar"],
    description: "Se aparece uma barra de rolagem ao lado da conversa",
    default: false,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["scroll bar"],
  },
  {
    title: "Rolar ao enviar",
    category: "Sessão",
    path: ["session", "submit_scroll"],
    description: "Se enviar um pedido leva à última mensagem",
    default: "bottom",
    values: ["bottom", "keep"],
    labels: ["jump to latest", "keep position"],
    keywords: ["submit", "scroll position", "jump to latest", "follow"],
  },
  {
    title: "Raciocínio",
    category: "Sessão",
    path: ["session", "thinking"],
    description: "Se o raciocínio do modelo aparece na conversa",
    default: "hide",
    values: ["hide", "show"],
    keywords: ["reasoning", "chain of thought"],
  },
  {
    title: "Markdown",
    category: "Sessão",
    path: ["session", "markdown"],
    description: "Se o Markdown aparece formatado ou como texto",
    default: "rendered",
    values: ["source", "rendered"],
    keywords: ["syntax", "concealment", "rendering"],
  },
  {
    title: "Agrupar ferramentas",
    category: "Sessão",
    path: ["session", "grouping"],
    description: "Se leituras e buscas seguidas ficam juntas",
    default: "auto",
    values: ["none", "auto"],
    keywords: ["transcript", "messages", "reads", "searches"],
  },
  {
    title: "Detalhe",
    category: "Sessão",
    path: ["session", "verbosity"],
    description: "Quanto da atividade das ferramentas aparece na conversa",
    default: "low",
    values: ["low", "medium", "high"],
    keywords: ["detail", "activity", "summary", "transcript"],
  },
  {
    title: "Imagens na conversa",
    category: "Sessão",
    path: ["session", "image_preview"],
    description: "Se as imagens aparecem na conversa",
    default: false,
    richMediaDefault: true,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["attachments", "images", "tool output"],
  },
  {
    title: "TPS",
    category: "Sessão",
    path: ["session", "tps"],
    description: "Se aparecem os tokens por segundo das respostas",
    default: true,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["tokens per second", "throughput"],
  },
  {
    title: "Local da sessão nova",
    category: "Sessão",
    path: ["session", "new_location"],
    description: "Pasta em que as sessões novas começam",
    default: "launch",
    values: ["launch", "inherit"],
    labels: ["launch directory", "active session"],
    keywords: ["directory", "cwd", "inherit"],
  },
  {
    title: "Permissões",
    category: "Sessão",
    path: ["session", "permissions"],
    description: "Se os pedidos de permissão perguntam ou são aceitos sozinhos",
    default: "prompt",
    values: ["prompt", "autoaccept"],
    labels: ["prompt", "auto accept"],
    keywords: ["approve", "accept", "permission requests"],
  },
  {
    title: "Modo",
    category: "Abas",
    path: ["tabs", "mode"],
    description: "Se as sessões abrem em abas",
    default: "auto",
    values: ["off", "on", "auto"],
  },
  {
    title: "Alcance",
    category: "Abas",
    path: ["tabs", "scope"],
    description: "Se as abas são de cada pasta ou de todas",
    default: "cwd",
    values: ["cwd", "global"],
    labels: ["current directory", "global"],
  },
  {
    title: "Disposição",
    category: "Abas",
    path: ["tabs", "layout"],
    description: "Se as abas ficam em cima ou ao lado",
    default: "horizontal",
    values: ["horizontal", "vertical"],
    keywords: ["sidebar", "orientation", "left"],
  },
  {
    title: "Indicadores",
    category: "Abas",
    path: ["tabs", "indicators"],
    description: "Se as abas mostram ícones ou sempre números",
    default: "status",
    values: ["status", "numbers"],
    labels: ["status icons", "always show numbers"],
    keywords: ["tab numbers", "number mode", "status icons"],
  },
  {
    title: "Disposição",
    category: "Diferenças",
    path: ["diffs", "view"],
    description: "Se as diferenças ficam lado a lado ou em uma coluna",
    default: "auto",
    values: ["auto", "split", "unified"],
    keywords: ["diff layout", "split diff", "unified diff"],
  },
  {
    title: "Quebra de linha",
    category: "Diferenças",
    path: ["diffs", "wrap"],
    description: "Se linhas longas quebram nas diferenças",
    default: "word",
    values: ["none", "word"],
    keywords: ["diff wrap", "word wrap", "line wrap"],
  },
  {
    title: "Árvore de arquivos",
    category: "Diferenças",
    path: ["diffs", "tree"],
    description: "Se a árvore aparece ao lado das diferenças",
    default: true,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["diff files"],
  },
  {
    title: "Um arquivo por vez",
    category: "Diferenças",
    path: ["diffs", "single"],
    description: "Se as diferenças mostram um arquivo por vez",
    default: false,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["one file", "selected file"],
  },
  {
    title: "Velocidade da rolagem",
    category: "Entrada",
    path: ["scroll", "speed"],
    description: "Quanto anda cada passo da rolagem",
    default: 3,
    step: 0.25,
    min: 0.25,
    max: 10,
    format: (value) => Number(value).toFixed(2),
    keywords: ["scrolling"],
  },
  {
    title: "Aceleração",
    category: "Entrada",
    path: ["scroll", "acceleration"],
    description: "Se a rolagem acelera",
    default: false,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["scroll acceleration"],
  },
  {
    title: "Mouse",
    category: "Entrada",
    path: ["mouse"],
    description: "Se a interface responde ao mouse",
    default: true,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["mouse capture"],
  },
  {
    title: "Contexto do editor",
    category: "Entrada",
    path: ["prompt", "editor"],
    description: "Se a seleção do seu editor entra no pedido",
    default: true,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["file context", "prompt context", "editor selection"],
  },
  {
    title: "Colagens grandes",
    category: "Entrada",
    path: ["prompt", "paste"],
    description: "Se colagens grandes são resumidas ou aparecem inteiras",
    default: "compact",
    values: ["compact", "full"],
    keywords: ["paste summary", "clipboard", "pasted content"],
  },
  {
    title: "Prévia de imagens",
    category: "Entrada",
    path: ["prompt", "image_preview"],
    description: "Se as imagens anexadas aparecem no pedido",
    default: false,
    richMediaDefault: true,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["attachments", "clipboard", "images", "prompt"],
  },
  {
    title: "Dicas de atalho",
    category: "Entrada",
    path: ["prompt", "hints"],
    description: "Se os atalhos de agente e comandos aparecem embaixo do pedido",
    default: true,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["footer hints", "keybind hints", "tab agents", "ctrl+p commands", "prompt"],
  },
  {
    title: "Tempo da tecla líder",
    category: "Entrada",
    path: ["leader", "timeout"],
    description: "Quanto a tecla líder espera pela próxima",
    default: 2000,
    step: 250,
    min: 250,
    max: 10000,
    format: (value) => `${value} ms`,
    keywords: ["leader key", "shortcut timeout"],
  },
  {
    title: "Notificações",
    category: "Avisos",
    path: ["attention", "notifications"],
    description: "Se avisa quando uma sessão precisa de você",
    default: false,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["system notifications", "desktop notifications", "alerts"],
  },
  {
    title: "Sons",
    category: "Avisos",
    path: ["attention", "sound"],
    description: "Se toca um som quando uma sessão precisa de você",
    default: false,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["audio", "sound effects", "alerts"],
  },
  {
    title: "Volume",
    category: "Avisos",
    path: ["attention", "volume"],
    description: "Volume dos avisos",
    default: 0.4,
    step: 0.1,
    min: 0,
    max: 1,
    format: (value) => `${Math.round(Number(value) * 100)}%`,
    keywords: ["sound volume", "audio volume"],
  },
  {
    title: "Novidades",
    category: "Avisos",
    path: ["highlights"],
    description: "Se as novidades aparecem depois de atualizar",
    default: true,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["what's new", "changelog", "release notes"],
  },
  {
    title: "Título da janela",
    category: "Terminal",
    path: ["terminal", "title"],
    description: "Se o título da janela mostra a sessão atual",
    default: true,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["terminal title", "tab title"],
  },
  {
    title: "Copiar",
    category: "Terminal",
    path: ["terminal", "copy"],
    description: "Se selecionar um texto já copia",
    default: copyMode({}),
    values: ["manual", "select", "primary", "both"],
    keywords: ["selection", "clipboard", "primary selection", "middle click"],
  },
  {
    title: "Ferramentas de desenvolvedor",
    category: "Diagnóstico",
    path: ["debug", "devtools"],
    description: "Se a barra de desenvolvedor aparece",
    default: false,
    values: [false, true],
    labels: ["off", "on"],
    keywords: ["debug bar", "developer tools"],
  },
]

export function settingID(setting: Setting) {
  return setting.path.join(".")
}

export function DialogConfig(props: { current?: string }) {
  const config = useConfig()
  const newDesigns = useNewDesigns()
  const richMedia = useRichMedia()
  const dialog = useDialog()
  const toast = useToast()
  const themes = useThemes()
  const current = Math.max(
    0,
    settings.findIndex((setting) => settingID(setting) === props.current),
  )
  const [selected, setSelected] = createSignal(current)
  const [saving, setSaving] = createSignal(false)

  const value = (setting: Setting) => {
    const current = setting.path.reduce<unknown>((result, key) => {
      if (!result || typeof result !== "object") return undefined
      return (result as Record<string, unknown>)[key]
    }, config.data)
    // The theme context resolves aliases and missing themes, so it names what is actually shown.
    if (setting.path.join(".") === "theme.name") return themes.selected
    return current ?? (richMedia() && "richMediaDefault" in setting ? setting.richMediaDefault : setting.default)
  }
  const values = (setting: Setting) =>
    setting.path.join(".") === "theme.name"
      ? Object.keys(themes.all()).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
      : setting.values
  const display = (setting: Setting) => {
    const current = value(setting)
    if (setting.format) return setting.format(current)
    const index = setting.values?.indexOf(current)
    return index === undefined || index < 0 ? String(current) : (setting.labels?.[index] ?? String(current))
  }
  const options = createMemo(() =>
    settings.map((setting, index) => ({
      title: setting.title,
      category: setting.category,
      searchText: setting.keywords?.join(" "),
      footer: newDesigns() ? (
        <DialogSelectChoice value={display(setting)} active={selected() === index} open={setting.open !== undefined} />
      ) : (
        display(setting)
      ),
      footerOverhang: newDesigns() ? 2 : undefined,
      detail: newDesigns() ? setting.description : undefined,
      value: index,
    })),
  )

  async function change(direction: number, index = selected()) {
    if (saving()) return
    const setting = settings[index]
    const current = value(setting)
    const choices = values(setting)
    const next = choices
      ? choices[(choices.indexOf(current) + direction + choices.length) % choices.length]
      : Math.min(setting.max!, Math.max(setting.min!, Number(current) + direction * setting.step!))
    if (next === current) return
    setSaving(true)
    await config
      .update((draft) => {
        const parent = setting.path.slice(0, -1).reduce<Record<string, unknown>>((result, key) => {
          if (!result[key] || typeof result[key] !== "object") result[key] = {}
          return result[key] as Record<string, unknown>
        }, draft)
        parent[setting.path.at(-1)!] = next
      })
      .catch(toast.error)
      .finally(() => setSaving(false))
  }

  return (
    <DialogSelect
      title={"Configurações"}
      searchInTitle
      titlePlaceholder={"Buscar ajustes"}
      options={options()}
      // Under new designs the opening setting is focused without the current-item marker; changing a value keeps the
      // selection where it is.
      current={newDesigns() ? undefined : current}
      focusTarget={newDesigns() ? current : undefined}
      preserveSelection={newDesigns()}
      filterThreshold={0.7}
      onMove={(option) => setSelected(option.value)}
      onSelect={(option) => {
        const open = settings[option.value].open
        if (newDesigns() && open) return open(dialog)
        void change(1, option.value)
      }}
      footerHints={newDesigns() ? [] : [{ title: "change", label: "←/→" }]}
      bindings={[
        {
          bind: "left",
          title: "Valor anterior",
          group: "Configurações",
          run: () => void change(-1),
        },
        {
          bind: "right",
          title: "Próximo valor",
          group: "Configurações",
          run: () => void change(1),
        },
      ]}
    />
  )
}
