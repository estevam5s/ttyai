import { define } from "@opencode/plugin/effect/plugin"
import { Duration, Effect, Option, Schedule } from "effect"
import { Environment } from "../../environment/index.js"
import { Model } from "../../model.js"
import { Motor } from "@opencode/util/ttyai/motor"
import type { PluginInternal } from "../internal.js"

export const ID = "local"
// Um motor por processo: várias pastas de projeto abertas usam o mesmo.
const motor = new Motor()
process.once("exit", () => void motor.desligar())

/** Modelos baixados neste computador, pela ttyai ou pela Batuta. Não pedem chave nem internet. */
export const TtyaiLocalPlugin = define({
  id: "ttyai.provider.local",
  effect: Effect.fn(function* (ctx) {
    const ambiente = yield* Effect.serviceOption(Environment.Service)
    if (Option.isSome(ambiente) && !ambiente.value.local) return
    let atual: Awaited<ReturnType<Motor["ligar"]>>
    let marca = ""

    yield* ctx.provider.transform((provedores) => {
      if (!atual) return
      for (const m of provedores.get(ID)?.models.values() ?? []) provedores.models.remove(ID, m.id)
      provedores.update(ID, (p) => {
        p.name = "Neste computador"
        p.activation = "enabled"
        p.package = "@opencode/ai/providers/openai-compatible"
        p.settings = { baseURL: `${atual!.url}/v1`, provider: ID, apiKey: atual!.chave }
        p.integrationID = undefined
      })
      for (const m of atual.modelos)
        provedores.models.update(ID, m.id, (x) => {
          x.modelID = Model.ID.make(m.id)
          x.name = m.id
          x.capabilities = { tools: true, input: ["text", ...(m.visao ? ["image"] : [])], output: ["text"] }
        })
    })

    const conferir = Effect.gen(function* () {
      const novo = yield* Effect.tryPromise(() => motor.ligar())
      const agora = JSON.stringify(novo ?? null)
      if (agora === (marca || "null")) return
      atual = novo
      marca = agora
      yield* ctx.provider.reload()
    }).pipe(Effect.catchCause((c) => Effect.logWarning("O motor dos modelos locais não abriu", c)))

    // A primeira vez espera: `ttyai run` pede o modelo logo depois de abrir.
    yield* conferir
    yield* Effect.sleep(Duration.seconds(8)).pipe(Effect.andThen(conferir), Effect.repeat(Schedule.forever), Effect.forkScoped)
  }),
} satisfies PluginInternal.InternalPlugin)
