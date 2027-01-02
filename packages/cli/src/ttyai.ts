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
// Os comandos próprios rodam antes do motor: abrem na hora e funcionam mesmo com ele quebrado. --help segue para a ajuda comum.
const ajuda = process.argv.some((a) => a === "--help" || a === "-h")
const resto = process.argv.slice(3)
if (!ajuda) {
  if (process.argv[2] === "saude" || process.argv[2] === "doctor") process.exit(await (await import("./ttyai/saude")).saude(resto))
  if (process.argv[2] === "novidades") process.exit(await (await import("./ttyai/novidades")).novidades(resto))
  if (process.argv[2] === "efeitos") process.exit(await (await import("./ttyai/efeitos")).efeitos(resto))
  if (["upgrade", "update", "atualizar"].includes(process.argv[2] ?? "") && !resto.some((a) => a === "-m" || a.startsWith("--method"))) {
    const a = await import("./ttyai/atualizar")
    if (a.doSite()) process.exit(await a.atualizar(resto))
  }
}
export {}
