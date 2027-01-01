// As variáveis TTYAI_* valem como as OPENCODE_* que o motor lê. A OPENCODE_* definida à mão tem prioridade.
for (const [nome, valor] of Object.entries(process.env)) {
  if (!nome.startsWith("TTYAI_") || valor === undefined) continue
  const motor = "OPENCODE_" + nome.slice("TTYAI_".length)
  if (process.env[motor] === undefined) process.env[motor] = valor
}
// Os modelos grátis da OpenCode só atendem o programa dela. Ficam fora da lista, para ninguém escolher um que recusa.
process.env.OPENCODE_DISABLE_FREE_MODELS ??= "1"

if (process.argv[2] === "local") {
  const { local } = await import("./ttyai-local")
  process.exit(await local(process.argv.slice(3)))
}
export {}
