// As variáveis TTYAI_* valem como as OPENCODE_* que o motor lê. A OPENCODE_* definida à mão tem prioridade.
for (const [nome, valor] of Object.entries(process.env)) {
  if (!nome.startsWith("TTYAI_") || valor === undefined) continue
  const motor = "OPENCODE_" + nome.slice("TTYAI_".length)
  if (process.env[motor] === undefined) process.env[motor] = valor
}
export {}
