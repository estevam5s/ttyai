import { Effect } from "effect"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { local } from "../../../ttyai-local"

// Quem chama direto é o ttyai.ts, antes do motor. Aqui fica o registro, para a ajuda listar o comando.
export default Runtime.handler(
  Commands.commands.local,
  Effect.fn("cli.local")(function* () {
    process.exitCode = yield* Effect.promise(() => local([]))
  }),
)
