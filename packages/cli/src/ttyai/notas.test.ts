import { expect, test } from "bun:test"
import { maior, NOTAS } from "./notas"
test("compara versões por número, e não por letra", () => {
  expect(maior("1.10.0", "1.9.9")).toBe(true)
  expect(maior("1.5.0", "1.5.0")).toBe(false)
  expect(maior("1.4.9", "1.5.0")).toBe(false)
})
test("as notas vêm da mais nova para a mais antiga", () => {
  for (let i = 1; i < NOTAS.length; i++) expect(maior(NOTAS[i - 1]!.v, NOTAS[i]!.v)).toBe(true)
})
