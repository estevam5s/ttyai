import { Effect } from "effect"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { saude } from "../../../ttyai/saude"

// Quem chama direto é o ttyai.ts, antes do motor. Aqui fica o registro, para a ajuda listar o comando.
export default Runtime.handler(
  Commands.commands.saude,
  Effect.fn("cli.saude")(function* () {
    process.exitCode = yield* Effect.promise(() => saude([]))
  }),
)
