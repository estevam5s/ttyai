import { Effect } from "effect"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { efeitos } from "../../../ttyai/efeitos"

// Quem chama direto é o ttyai.ts, antes do motor. Aqui fica o registro, para a ajuda listar o comando.
export default Runtime.handler(
  Commands.commands.efeitos,
  Effect.fn("cli.efeitos")(function* () {
    process.exitCode = yield* Effect.promise(() => efeitos([]))
  }),
)
