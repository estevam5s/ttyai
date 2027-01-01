export * as AftPlugin from "./aft.js"

import { define } from "@opencode/plugin/effect/plugin"
import { Effect } from "effect"
import { readdir } from "node:fs/promises"
import { Location } from "../location.js"

export const SERVIDOR = "aft-docs"
export const ENDERECO = "https://aft-lang.com.br/mcp"

/** Um projeto Aft: tem `aft.toml` ou algum `.aft` na pasta aberta ou em `src`. */
export async function projetoAft(pasta: string) {
  for (const p of [pasta, `${pasta}/src`]) {
    const nomes = await readdir(p).catch(() => [] as string[])
    if (nomes.some((n) => n === "aft.toml" || n.endsWith(".aft"))) return true
  }
  return false
}

// A documentação da Aft só é ligada onde há Aft: nas outras pastas a ttyai não fala com o site. Quem já tem um servidor
// com este nome na configuração, mesmo desligado, fica com o dele.
export const Plugin = define({
  id: "ttyai.aft",
  effect: Effect.fn(function* (ctx) {
    const location = yield* Location.Service
    // TTYAI_AFT_DOCS=0 desliga; outro endereço troca o servidor.
    const url = process.env.TTYAI_AFT_DOCS ?? ENDERECO
    if (!URL.canParse(url)) return
    if (!(yield* Effect.promise(() => projetoAft(location.directory)))) return
    yield* ctx.mcp.transform((editor) => {
      if (editor.get(SERVIDOR)) return
      editor.set(SERVIDOR, { type: "remote", url, oauth: false })
    })
  }),
})
