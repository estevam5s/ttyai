// Acha os textos que a pessoa lê no terminal. Serve para listar (extrair) e para trocar (aplicar).
import ts from "typescript"
import path from "node:path"
import { Glob } from "bun"

export const raiz = path.resolve(import.meta.dir, "..")
const pastas = ["packages/cli/src", "packages/tui/src"]
const pular = /(\.test\.|\/simulation\/|\/storybook\/|\/devtools\/|dialog-experiments)/
const props = new Set(["group", "titlePlaceholder", "title", "description", "label", "placeholder", "message", "category", "hint", "footer", "empty", "emptyMessage", "detail", "retry", "subtitle", "header", "text", "body", "loading", "confirm", "cancel", "truncate", "summary", "note", "heading", "displayText", "confirmText", "emptyText", "status", "name_", "action"])
const chamadas = /(withDescription|intro|outro|log\.\w+|warn|info|success|Error|\w+Error|show|toast\.\w+|setStatus|setError|fail|println|print|text|select|confirm|cancel|note|message|start|stop|write|writeln|notify)$/

export type Achado = { chave: string; ini: number; fim: number; tipo: "str" | "tpl" | "jsx"; node: ts.Node }
const temLetra = (s: string) => /[A-Za-z]{2}/.test(s)
const parece = (s: string) => temLetra(s) && (/\s/.test(s.trim()) || /^[A-Z][a-z]+…?$/.test(s.trim())) && !/^[a-z-]+(\.[a-z-]+)+$/.test(s) && !/^https?:/.test(s) && !/^@?[\w./-]+\/[\w./-]+$/.test(s)

export function chaveTpl(t: ts.TemplateExpression) {
  return t.head.text + t.templateSpans.map((s, i) => `{${i}}${s.literal.text}`).join("")
}
function contexto(n: ts.Node): boolean {
  let p = n.parent
  let c: ts.Node = n
  while (p) {
    if (ts.isConditionalExpression(p)) { if (p.condition === c) return false }
    else if (ts.isBinaryExpression(p)) {
      const k = p.operatorToken.kind
      if (![ts.SyntaxKind.PlusToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.AmpersandAmpersandToken].includes(k)) return false
    } else if (ts.isParenthesizedExpression(p) || ts.isAsExpression(p) || ts.isTemplateSpan(p) || ts.isTemplateExpression(p) || ts.isArrayLiteralExpression(p) || ts.isReturnStatement(p) || ts.isBlock(p) || ts.isArrowFunction(p) || ts.isIfStatement(p)) {}
    else if (ts.isJsxExpression(p)) return ts.isJsxAttribute(p.parent) ? props.has(p.parent.name.getText()) : true
    else if (ts.isJsxAttribute(p)) return props.has(p.name.getText())
    else if (ts.isPropertyAssignment(p)) return p.initializer === c && props.has(p.name.getText().replace(/"/g, ""))
    else if (ts.isCallExpression(p) || ts.isNewExpression(p)) return p.expression !== c && chamadas.test(p.expression.getText())
    else if (ts.isVariableDeclaration(p) || ts.isFunctionDeclaration(p)) return true
    else return false
    c = p; p = p.parent
  }
  return false
}
export function achar(sf: ts.SourceFile): Achado[] {
  const out: Achado[] = []
  const ver = (n: ts.Node) => {
    if (ts.isJsxText(n)) {
      const t = n.text.replace(/\s+/g, " ").trim()
      if (temLetra(t)) { const b = n.getFullText(); const i = b.search(/\S/); out.push({ chave: t, ini: n.getFullStart() + i, fim: n.getFullStart() + b.trimEnd().length, tipo: "jsx", node: n }) }
    } else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
      if (parece(n.text) && contexto(n)) out.push({ chave: n.text, ini: n.getStart(), fim: n.getEnd(), tipo: "str", node: n })
    } else if (ts.isTemplateExpression(n)) {
      const k = chaveTpl(n)
      if (temLetra(k.replace(/\{\d+\}/g, "")) && parece(k) && contexto(n)) out.push({ chave: k, ini: n.getStart(), fim: n.getEnd(), tipo: "tpl", node: n })
    }
    ts.forEachChild(n, ver)
  }
  ver(sf)
  return out
}
export async function arquivos() {
  const r: string[] = []
  for (const p of pastas) for await (const f of new Glob("**/*.{ts,tsx}").scan({ cwd: path.join(raiz, p) })) { const c = path.join(p, f); if (!pular.test("/" + c)) r.push(c) }
  return r.sort()
}
export async function fonte(arq: string) {
  const t = await Bun.file(path.join(raiz, arq)).text()
  return ts.createSourceFile(arq, t, ts.ScriptTarget.Latest, true, arq.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
}
