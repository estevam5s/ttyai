import { expect, test } from "bun:test"
import { quadro } from "./ttyai-carregando"
import { logo } from "@opencode/tui/logo"
const limpo = (x: string) => x.replace(/\x1b\[[0-9;]*m/g, "")
test("a altura não muda e cada linha cabe em 52 colunas", () => {
  for (const t of [0, 0.1, 0.5, 1, 3, 30]) {
    const q = quadro(t, "Ligando o motor")
    expect(q.length).toBe(8)
    for (const l of q) expect(Array.from(limpo(l)).length).toBeLessThanOrEqual(52)
  }
})
test("termina com a marca inteira e a barra nunca cheia", () => {
  const q = quadro(60, "x").map(limpo)
  logo.left.forEach((l, y) => expect(q[y + 1]).toBe("  " + l + " " + logo.right[y]))
  expect(q[6]).toContain("─")
})
