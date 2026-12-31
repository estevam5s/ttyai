import { createMemo } from "solid-js"
import { useRenderer } from "@opentui/solid"
import type { DialogContext } from "../../ui/dialog"
import { useData } from "../../context/data"
import { DialogSelect } from "../../ui/dialog-select"
import { useClipboard } from "../../context/clipboard"
import { useToast } from "../../ui/toast"
import { useClient } from "../../context/client"
import { errorMessage } from "../../util/error"
import { DialogFork } from "./dialog-fork"
import { usePromptRestore } from "../../prompt/restore"
import { appendToSessionPrompt } from "../../component/prompt/draft-stash"

export function DialogMessage(props: { messageID: string; sessionID: string }) {
  const data = useData()
  const clipboard = useClipboard()
  const toast = useToast()
  const client = useClient()
  const renderer = useRenderer()
  const restorePrompt = usePromptRestore()
  const message = createMemo(() => data.session.message.get(props.sessionID, props.messageID))
  const pendingFiles = () => {
    const current = data.session.get(props.sessionID)?.revert
    return Boolean(current?.snapshot && current.files?.length)
  }

  function revert(dialog: DialogContext, files?: false) {
    const value = message()
    const { sessionID, messageID } = props
    // The composer changes only once the revert is staged, so a failed revert leaves the draft alone.
    void (async () => {
      const restored = value?.type === "user" ? await restorePrompt(value) : undefined
      await client.api.session.revert.stage(
        files === false ? { sessionID, messageID, files: false } : { sessionID, messageID },
      )
      if (restored) appendToSessionPrompt(sessionID, restored, renderer.widthMethod)
    })().catch((error) => toast.show({ message: errorMessage(error), variant: "error", duration: 5000 }))
    dialog.clear()
  }

  return (
    <DialogSelect
      title={"Ações da mensagem"}
      searchInTitle
      titlePlaceholder="Search actions"
      options={[
        {
          title: "Ir para",
          value: "message.jump",
          description: "ver a mensagem na sessão",
          onSelect: (dialog) => dialog.clear(),
        },
        {
          title: "Desfazer até aqui",
          value: "session.revert",
          description: "desfaz mensagens e mudanças em arquivos",
          onSelect: (dialog) => revert(dialog),
        },
        {
          title: "Desfazer até aqui (mantém arquivos)",
          value: "session.revert.keep-files",
          description: pendingFiles() ? "há uma volta de arquivos pendente" : "desfaz só as mensagens",
          onSelect: (dialog) => {
            if (!pendingFiles()) return revert(dialog, false)
            dialog.clear()
            toast.show({
              variant: "warning",
              message: "Trocar a volta pendente restauraria arquivos. Envie uma mensagem ou use /redo antes.",
            })
          },
        },
        {
          title: "Copiar",
          value: "message.copy",
          description: "texto da mensagem para a área de transferência",
          onSelect: async (dialog) => {
            const value = message()
            if (!value) return
            const text =
              value.type === "user"
                ? value.text
                : value.type === "assistant"
                  ? value.content
                      .filter((content) => content.type === "text")
                      .map((content) => content.text)
                      .join("\n")
                  : "text" in value
                    ? value.text
                    : ""
            try {
              await clipboard.write(text)
              dialog.clear()
            } catch (error) {
              toast.error(error)
            }
          },
        },
        {
          title: "Bifurcar",
          value: "session.fork",
          description: "criar uma sessão nova",
          onSelect: (dialog) => {
            const value = message()
            if (!value || value.type !== "user") return
            dialog.replace(() => <DialogFork sessionID={props.sessionID} messageID={props.messageID} />)
          },
        },
      ]}
    />
  )
}
