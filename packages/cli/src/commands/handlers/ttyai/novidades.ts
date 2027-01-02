import { Effect } from "effect"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { novidades } from "../../../ttyai/novidades"

// Quem chama direto é o ttyai.ts, antes do motor. Aqui fica o registro, para a ajuda listar o comando.
export default Runtime.handler(
  Commands.commands.novidades,
  Effect.fn("cli.novidades")(function* () {
    process.exitCode = yield* Effect.promise(() => novidades([]))
  }),
)
