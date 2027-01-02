import { intro, outro, spinner } from "@clack/prompts"
import { Effect, Option } from "effect"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { handlePromptErrors, requireInteractive } from "../../../ui/prompt"
import { createClient, loadIntegrations, request } from "./shared"
import { chooseCredential, chooseIntegration } from "./account"

export default Runtime.handler(
  Commands.commands.auth.commands.switch,
  Effect.fn("cli.auth.switch")((input) =>
    switchAccount({
      target: Option.getOrUndefined(input.target),
      credential: Option.getOrUndefined(input.credential),
    }).pipe(handlePromptErrors),
  ),
)

const switchAccount = Effect.fn("cli.auth.switch.run")(function* (input: {
  target?: string
  credential?: string
}) {
  if (!input.target)
    yield* requireInteractive("Pass an integration ID or name when running without an interactive terminal")
  if (!input.credential)
    yield* requireInteractive("Pass a credential ID or label when running without an interactive terminal")
  intro("Trocar de conta")
  const client = yield* createClient()
  const integrations = yield* loadIntegrations(client)
  const integration = yield* chooseIntegration(integrations, input.target)
  const credentialID = yield* chooseCredential(integration, "switch to", input.credential)
  const progress = spinner()
  progress.start("Trocando de conta...")
  yield* request((signal) => client.credential.activate({ credentialID }, { signal })).pipe(
    Effect.tap(() => Effect.sync(() => progress.stop(`Conta trocada em ${integration.name}`))),
    Effect.tapCause(() => Effect.sync(() => progress.stop("Não deu para trocar de conta", 1))),
  )
  outro("Pronto")
})
