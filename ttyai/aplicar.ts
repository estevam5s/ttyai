// Leva a marca e o português da ttyai para uma árvore limpa do opencode.
//   bun ttyai/aplicar.ts          altera os arquivos
// É seguro rodar de novo: o que já foi trocado não é trocado outra vez.
import ts from "typescript"
import path from "node:path"
import { Glob } from "bun"
import { achar, arquivos, fonte, raiz, chaveTpl } from "./textos"
import { SITE } from "./marca"
import aliases from "./aliases.json"

const pt: Record<string, string> = await Bun.file(raiz + "/ttyai/pt.json").json()
const ler = (a: string) => Bun.file(path.join(raiz, a)).text()
const gravar = (a: string, t: string) => Bun.write(path.join(raiz, a), t)
const crase = (s: string) => s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${")
type Troca = { ini: number; fim: number; novo: string }
const trocar = (t: string, l: Troca[]) => { for (const x of l.sort((a, b) => b.ini - a.ini)) t = t.slice(0, x.ini) + x.novo + t.slice(x.fim); return t }

// 1. Textos em português
let n = 0
for (const a of await arquivos()) {
  const sf = await fonte(a)
  const t: Troca[] = []
  for (const x of achar(sf)) {
    const v = pt[x.chave]
    if (v === undefined) continue
    if (t.some((y) => x.ini < y.fim && x.fim > y.ini)) continue
    let novo: string
    if (x.tipo === "jsx") novo = /[{}<>]/.test(v) || v !== v.trim() ? `{${JSON.stringify(v)}}` : v
    else if (x.tipo === "str") { novo = JSON.stringify(v); if (ts.isJsxAttribute(x.node.parent)) novo = `{${novo}}` }
    else {
      const spans = (x.node as ts.TemplateExpression).templateSpans.map((s) => s.expression.getText())
      novo = "`" + crase(v).replace(/\{(\d+)\}/g, (_, i) => "${" + spans[+i] + "}") + "`"
    }
    t.push({ ini: x.ini, fim: x.fim, novo }); n++
  }
  // Comparações com um texto que acabou de mudar.
  const ver = (no: ts.Node) => {
    if (ts.isStringLiteral(no) && ts.isBinaryExpression(no.parent) && ["Free", "don't show again", "best streak"].includes(no.text)) t.push({ ini: no.getStart(), fim: no.getEnd(), novo: JSON.stringify(pt[no.text]) })
    // Atalhos em português para os comandos com barra.
    if (ts.isPropertyAssignment(no) && no.name.getText() === "slash" && ts.isObjectLiteralExpression(no.initializer)) {
      const o = no.initializer; const p = (k: string) => o.properties.find((q) => ts.isPropertyAssignment(q) && q.name.getText() === k) as ts.PropertyAssignment | undefined
      const nome = p("name")?.initializer.getText().replace(/"/g, "") ?? ""
      const novos: string[] = (aliases as Record<string, string[]>)[nome] ?? []
      const at = p("aliases")?.initializer
      if (novos.length && !(at?.getText() ?? "").includes(`"${novos[0]}"`)) {
        const lista = novos.map((s) => JSON.stringify(s)).join(", ")
        if (at && ts.isArrayLiteralExpression(at)) t.push({ ini: at.getEnd() - 1, fim: at.getEnd() - 1, novo: ", " + lista })
        else if (!at) { const f = p("name")!.getEnd(); t.push({ ini: f, fim: f, novo: `, aliases: [${lista}]` }) }
      }
    }
    ts.forEachChild(no, ver)
  }
  ver(sf)
  if (t.length) await gravar(a, trocar(await ler(a), t))
}
console.log("textos trocados", n)

await ponto("packages/tui/src/component/dialog-go-upsell.tsx", 'button("don\'t show again")', 'button("não mostrar de novo")')
await ponto("packages/cli/src/ui/integration-picker.ts", '"Popular"', '"Populares"')
await ponto("packages/cli/src/ui/integration-picker.ts", '"Services"', '"Serviços"')
await ponto("packages/tui/src/prompt/attachment.ts", 'kind === "Image"', 'kind === "Imagem"')
await ponto("packages/tui/src/component/dialog-integration.tsx", 'category = "Popular"', 'category = "Populares"')

// 2. Marca no que sobrou, só dentro de textos
const marca = (s: string) =>
  s.replace(/\bOpenCode\b(?!( (Console|Go|Web Search|Zen)|-))/g, "ttyai")
    .replace(/(^|[`"' (])opencode (?=(auth|upgrade|service|mcp|pair|run|serve|debug|session|plugin|mini|acp|models|stats)\b)/g, "$1ttyai ")
    .replace(/\bOPENCODE_(GIT_BASH_PATH|PRINT_LOGS|PASSWORD|FLAGS)\b/g, "TTYAI_$1")
const fora = /(\.test\.|\/simulation\/|\/storybook\/|provider\/opencode|provider\/claude-agent|chatgpt\.ts|push\/crypto|generated|to-session-error\.ts:x)/
for (const p of ["cli", "tui", "core", "server", "util"]) for await (const f of new Glob("**/*.{ts,tsx}").scan({ cwd: path.join(raiz, "packages", p, "src") })) {
  const a = `packages/${p}/src/${f}`
  if (fora.test("/" + a)) continue
  const bruto = await ler(a)
  if (!/OpenCode|opencode |OPENCODE_/.test(bruto)) continue
  const sf = ts.createSourceFile(a, bruto, ts.ScriptTarget.Latest, true, a.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const t: Troca[] = []
  const ver = (no: ts.Node) => {
    if (ts.isImportDeclaration(no) || ts.isExportDeclaration(no)) return
    if (ts.isStringLiteral(no) || ts.isNoSubstitutionTemplateLiteral(no) || ts.isTemplateHead(no) || ts.isTemplateMiddle(no) || ts.isTemplateTail(no) || ts.isJsxText(no)) {
      const g = no.getText()
      // Nome solto de variável de ambiente ou de cabeçalho é código, não texto.
      if (/\s/.test(g) || g === '"OpenCode"') { const m = marca(g); if (m !== g) t.push({ ini: no.getStart(), fim: no.getEnd(), novo: m }) }
    }
    ts.forEachChild(no, ver)
  }
  ver(sf)
  if (t.length) await gravar(a, trocar(bruto, t))
}
for await (const f of new Glob("packages/core/src/**/*.txt").scan({ cwd: raiz })) { const b = await ler(f); const m = marca(b); if (m !== b) await gravar(f, m) }

// A tela própria da 1.2 (cabeçalho, campo entre linhas, porta reserva) vive num remendo, aplicado no fim.
// Cada versão da tela soma um remendo por cima do anterior.
const REMENDOS = ["ttyai/remendos/tela-1.2.patch", "ttyai/remendos/tela-1.4.patch"]
const git = (remendo: string, ...a: string[]) => Bun.spawnSync(["git", "apply", ...a, remendo], { cwd: raiz, stderr: "pipe" })
for (const r of REMENDOS.toReversed()) if (git(r, "--reverse", "--check").exitCode === 0) git(r, "--reverse")

// 3. Trocas pontuais. Se um trecho sumir numa versão nova, o roteiro avisa.
async function ponto(a: string, de: string, para: string) {
  const b = await ler(a)
  if (b.includes(para)) return
  if (!b.includes(de)) throw new Error(`Não achei em ${a}: ${de.slice(0, 80)}`)
  await gravar(a, b.replaceAll(de, para))
}
await ponto("packages/util/src/global.ts", 'const app = "opencode"', 'const app = "ttyai"')
await ponto("packages/core/src/config/discovery.ts", 'names = ["opencode.json", "opencode.jsonc"]', 'names = ["opencode.json", "opencode.jsonc", "ttyai.json", "ttyai.jsonc"]')
await ponto("packages/core/src/config/discovery.ts", '[".claude", ".agents", ".opencode", ...names', '[".claude", ".agents", ".opencode", ".ttyai", ...names')
await ponto("packages/core/src/config/discovery.ts", '![".agents", ".claude", ".opencode"]', '![".agents", ".claude", ".opencode", ".ttyai"]')
await ponto("packages/core/src/config/discovery.ts", 'path.basename(entry.item) === ".opencode")', '[".opencode", ".ttyai"].includes(path.basename(entry.item)))')
await ponto("packages/core/src/config.ts", 'path.join(directory, "opencode.jsonc")', 'path.join(directory, "ttyai.jsonc")')
await ponto("packages/core/src/config/plugin/source.ts", 'path.basename(root) === ".opencode"', '[".opencode", ".ttyai"].includes(path.basename(root))')
await ponto("packages/core/src/plugin/plan.ts", 'global.home, ".opencode", "plan"', 'global.home, ".ttyai", "plan"')
await ponto("packages/cli/src/commands/handlers/mcp/add.ts", 'path.join(directory, "opencode.json"),', 'path.join(directory, "ttyai.json"),\n    path.join(directory, "ttyai.jsonc"),\n    path.join(directory, ".ttyai", "ttyai.json"),\n    path.join(directory, "opencode.json"),')
const up = "packages/cli/src/services/updater.ts"
await ponto(up, '["config.json", "opencode.json", "opencode.jsonc"]', '["config.json", "opencode.json", "opencode.jsonc", "ttyai.json", "ttyai.jsonc"]')
await ponto(up, '["opencode", "opencode-server"]', '["ttyai", "ttyai-server"]')
await ponto(up, 'global.home, ".opencode", "bin"', 'global.home, ".ttyai", "bin"')
await ponto(up, "https://opencode.ai/update/api/", `${SITE}/api/versao/`)
await ponto(up, "https://opencode.ai/v2/install", `${SITE}/instalar`)
await ponto(up, '["opencode", "upgrade", version', '["ttyai", "upgrade", version')
const ret = "packages/cli/src/services/retained-image.ts"
await ponto(ret, '".opencode", "bin", "opencode.exe"', '".ttyai", "bin", "ttyai.exe"')
await ponto(ret, '".opencode", "bin", "opencode-server.exe"', '".ttyai", "bin", "ttyai-server.exe"')
await ponto("packages/cli/src/commands/commands.ts", 'OPENCODE_CLI_NAME : "opencode"', 'OPENCODE_CLI_NAME : "ttyai"')
await ponto("packages/tui/src/app.tsx", "https://opencode.ai/docs", `${SITE}/docs`)
await ponto("packages/core/src/plugin/provider/attribution.ts", '{ "HTTP-Referer": "https://opencode.ai/", "X-Title": "opencode" }', `{ "HTTP-Referer": "${SITE}/", "X-Title": "ttyai" }`)
await ponto("packages/core/src/plugin/provider/openrouter.ts", '{ "HTTP-Referer": "https://opencode.ai/", "X-Title": "opencode" }', `{ "HTTP-Referer": "${SITE}/", "X-Title": "ttyai" }`)
await ponto("packages/tui/src/routes/home.tsx", '["Fix a TODO in the codebase", "What is the tech stack of this project?", "Fix broken tests"]', '["Resolva um TODO do projeto", "Que tecnologias este projeto usa?", "Conserte os testes que estão falhando"]')
await ponto("packages/core/src/plugin/command.ts", '["init", "guided AGENTS.md setup", PROMPT_INITIALIZE],', '["init", "prepara o AGENTS.md do projeto com você", PROMPT_INITIALIZE],')
await ponto("packages/core/src/plugin/command.ts", '["review", "review changes [commit|branch|pr], defaults to uncommitted", PROMPT_REVIEW],', '["review", "revisa mudanças [commit|branch|pr]; sem nada, as que estão sem commit", PROMPT_REVIEW],\n        ...COMANDOS,')
await ponto("packages/core/src/plugin/command.ts", 'import PROMPT_REVIEW from "./command/review.txt"', 'import PROMPT_REVIEW from "./command/review.txt"\nimport { COMANDOS } from "./command/comandos.js"')
await ponto("packages/cli/src/index.ts", "#!/usr/bin/env bun\n", '#!/usr/bin/env bun\n\nimport "./ttyai"\n')
const b = "packages/cli/script/build.ts"
await ponto(b, `OPENCODE_CLI_NAME: "'opencode'"`, `OPENCODE_CLI_NAME: "'ttyai'"`)
await ponto(b, "--user-agent=opencode/", "--user-agent=ttyai/")
await ponto(b, 'outfile: path.join(outdir, name, "bin", binary)', 'outfile: path.join(outdir, name, "bin", "ttyai")')
await ponto(b, 'item.os === "win32" ? `${binary}.exe` : binary\n', 'item.os === "win32" ? "ttyai.exe" : "ttyai"\n')
await ponto(b, "name: `@opencode/${name}`", "name: `@ttyai/${name}`")
await ponto(b, "git+https://github.com/anomalyco/opencode.git", "git+https://github.com/estevam5s/ttyai.git")
// O agente responde na língua da pessoa e, na dúvida, em português.
for await (const f of new Glob("packages/core/src/{plugin/system-prompt,session/runner/prompt}/*.txt").scan({ cwd: raiz })) {
  const t = await ler(f)
  if (!t.startsWith("You are an AI agent running in ttyai") || t.includes("Brazilian Portuguese")) continue
  await gravar(f, t.replace("\n", "\n\nReply in the user's language. When it is unclear, reply in Brazilian Portuguese.\n"))
}
// A skill que explica o próprio programa
const sk = "packages/core/src/plugin/skill/opencode.md"
await ponto(sk, "# OpenCode\n", `# ttyai\n\nttyai is a terminal AI agent built on the open source OpenCode V2 (MIT). Its command is \`ttyai\`, its folders are\n\`~/.config/ttyai\`, \`~/.local/share/ttyai\` and \`.ttyai\`, and it reads \`ttyai.json(c)\` as well as \`opencode.json(c)\`.\nEverywhere below, \`opencode\` commands and paths apply with those names. The ttyai guide in Portuguese is at\n<${SITE}/docs>; the OpenCode pages linked here are the full reference for the configuration format.\n\n# OpenCode reference\n`)
await ponto("packages/tui/src/component/prompt/index.tsx", "`Ask anything… ", "`Peça qualquer coisa… ")
await ponto("packages/tui/src/mini/footer.prompt.tsx", "Ask anything, / for commands, @ for context", "Peça qualquer coisa; / mostra os comandos e @ põe arquivos")
await ponto("packages/tui/src/app.tsx", "`OC | ${", "`ttyai | ${")
const est = "packages/cli/src/commands/handlers/stats.ts"
for (const [de, para] of [['style("opencode.ai"', 'style("ttyai"'], ['"all projects"', '"todos os projetos"'], ['"current project"', '"este projeto"'], ['"selected project"', '"projeto escolhido"'], ['(stats.sessions, "session"', '(stats.sessions, "sessão"'], ['(stats.prompts, "prompt"', '(stats.prompts, "pedido"'], ['(stats.steps, "step"', '(stats.steps, "etapa"'], ['(stats.activeDays, "active day"', '(stats.activeDays, "dia ativo"'], ['${noun}${value === 1 ? "" : "s"}`', '${value === 1 ? noun : noun === "sessão" ? "sessões" : noun.split(" ").map((p) => p + "s").join(" ")}`'], ['style("less", "2"', 'style("menos", "2"'], ['style("more", "2"', 'style("mais", "2"'], [')} steps · $', ')} etapas · US$ '], ['tableHeader("model", "tokens", "steps", "cost")', 'tableHeader("modelo", "tokens", "etapas", "custo")']]) await ponto(est, de, para)
await ponto("packages/core/src/tool/plugin/automation.ts", "create an automation, or list, update, pause, resume and delete this project's automations", "cria, lista, muda, pausa, retoma e apaga as automações deste projeto")
{ // Vermelho de laca no lugar do azul como cor de destaque; a máscara usa essa cor
  const a = "packages/tui/src/theme/assets/v2/opencode.json"
  const tema = JSON.parse(await ler(a))
  const laca = {
    light: { "100": "#2a120d", "200": "#7a6964", "300": "#b83a20", "400": "#d1401f", "500": "#e2543a", "600": "#ef8a75", "700": "#f7c3b8", "800": "#fbe2dc", "900": "#fff4f1" },
    dark: { "100": "#fff1ed", "200": "#c4a59d", "300": "#ff9a82", "400": "#ff6a4a", "500": "#e5512f", "600": "#a63a22", "700": "#5c2416", "800": "#33150e", "900": "#1d0d09" },
  }
  for (const m of ["light", "dark"] as const) { tema[m].hue.laca = laca[m]; tema[m].hue.interactive = "$hue.laca" }
  await gravar(a, JSON.stringify(tema, null, 2) + "\n")
}
await ponto("packages/tui/src/component/logo.tsx", "renderLine(line, theme.text.muted, false)}</box>\n              <box", "renderLine(line, MASCARA, false)}</box>\n              <box")
await ponto("packages/tui/src/component/logo.tsx", "export function Logo() {", 'const MASCARA = RGBA.fromHex("#ff6a4a")\n\nexport function Logo() {')
{
  const a = "packages/cli/test/auth-login-choices.test.ts"
  await gravar(a, (await ler(a)).replaceAll('category: "Popular"', 'category: "Populares"').replaceAll('category: "Services"', 'category: "Serviços"'))
}
// Pergunta antes de mudar arquivo ou rodar comando
await ponto("packages/schema/src/agent.ts", '            { action: "*", resource: "*", effect: "allow" },\n', '            { action: "*", resource: "*", effect: "allow" },\n            // A ttyai pergunta antes de mudar arquivo ou rodar comando.\n            { action: "edit", resource: "*", effect: "ask" },\n            { action: "shell", resource: "*", effect: "ask" },\n')
await ponto("packages/core/src/plugin/agent.ts", '{ action: "shell", resource: "*", effect: "allow" },', '{ action: "shell", resource: "*", effect: "ask" },')
// Tela inicial viva e Central (código próprio em packages/tui/src/ttyai)
const casa = "packages/tui/src/routes/home.tsx"
await ponto(casa, 'import { FadeInText } from "../component/fade-in-text"\n', 'import { FadeInText } from "../component/fade-in-text"\nimport { Chuva, LogoVivo } from "../ttyai/desenho"\nimport { Inicio } from "../ttyai/inicio"\n')
await ponto(casa, '        <box flexGrow={1} minHeight={0} />\n        <box height={3}', '        <Chuva />\n        <box flexGrow={1} minHeight={0} />\n        <box height={3}')
await ponto(casa, '          <Logo />\n        </box>', '          <Show when={dimensions().width >= 44 && dimensions().height >= 12} fallback={<Logo />}>\n            <LogoVivo />\n          </Show>\n        </box>')
await ponto(casa, 'disabled={forms().length > 0} />\n        </box>\n', 'disabled={forms().length > 0} />\n        </box>\n        <Inicio campo={ref()} />\n')
await ponto("packages/tui/src/plugin/builtins.ts", 'import Latex from', 'import Central from "../ttyai/central"\nimport Latex from')
await ponto("packages/tui/src/plugin/builtins.ts", '  Stats,\n  Merman', '  Stats,\n  Central,\n  Merman')
// Restos em inglês
await ponto("packages/tui/src/routes/session/activity-summary.ts", ".map(([name, count]) => `${count} ${name}${count === 1 ? \"\" : \"s\"}`)", ".map(([name, count]) => `${count} ${NOMES[name as keyof typeof NOMES][count === 1 ? 0 : 1]}`)")
await ponto("packages/tui/src/routes/session/activity-summary.ts", "const noun = name === \"shell\" ? \"command\" : name === \"execute\" ? \"code\" : name", "const noun = name === \"shell\" ? \"comando\" : name === \"execute\" ? \"código\" : ({ edit: \"edição\", write: \"escrita\", read: \"leitura\", patch: \"edição\" } as Record<string, string>)[name] ?? name")
await ponto("packages/tui/src/routes/session/activity-summary.ts", "type Item = {\n", "const NOMES = {\n  command: [\"comando\", \"comandos\"],\n  edit: [\"edição\", \"edições\"],\n  thought: [\"pensamento\", \"pensamentos\"],\n  read: [\"leitura\", \"leituras\"],\n  tool: [\"ferramenta\", \"ferramentas\"],\n  instruction: [\"instrução\", \"instruções\"],\n} as const\n\ntype Item = {\n")
await ponto("packages/tui/src/component/dialog-go-upsell.tsx", "\"dismiss\"", "\"agora não\"")
await ponto("packages/tui/src/component/dialog-go-upsell.tsx", "\"subscribe\"", "\"conhecer\"")
await ponto("packages/tui/src/feature-plugins/sidebar/context.tsx", "value().tokens.toLocaleString()", "value().tokens.toLocaleString(\"pt-BR\")")
await ponto("packages/tui/src/routes/session/permission.tsx", 'store.expanded ? "minimize" : "fullscreen"', 'store.expanded ? "reduzir" : "tela cheia"')
const rodape = "packages/tui/src/feature-plugins/sidebar/footer.tsx"
await ponto(rodape, "Há modelos grátis de terceiros para você começar já.", "Sem chave: saia e rode ttyai local baixar. O modelo roda neste computador.")
await ponto(rodape, ">/connect<", ">/conectar<")
for (const remendo of REMENDOS) {
  const r = git(remendo, "-C1")
  if (r.exitCode !== 0) throw new Error(`O remendo ${remendo} não entrou: ${r.stderr.toString().slice(0, 600)}`)
}
console.log("marca aplicada")
