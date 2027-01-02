import { describe, expect, test } from "bun:test"
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { AftPlugin } from "@opencode/core/plugin/aft"
import { files } from "../../src/plugin/skill/aft"

describe("Aft na ttyai", () => {
  test("só é projeto Aft a pasta que tem Aft", async () => {
    const raiz = await mkdtemp(path.join(os.tmpdir(), "aft-"))
    expect(await AftPlugin.projetoAft(raiz)).toBe(false)
    expect(await AftPlugin.projetoAft(path.join(raiz, "nao-existe"))).toBe(false)
    await writeFile(path.join(raiz, "leia.md"), "fala de .aft")
    expect(await AftPlugin.projetoAft(raiz)).toBe(false)
    await mkdir(path.join(raiz, "src"))
    await writeFile(path.join(raiz, "src", "main.aft"), "out 1")
    expect(await AftPlugin.projetoAft(raiz)).toBe(true)
  })

  test("todo arquivo citado pela skill existe", async () => {
    const corpo = await readFile(path.join(import.meta.dir, "../../src/plugin/skill/aft.md"), "utf8")
    const citados = [...corpo.matchAll(/\]\((references\/[^)]+)\)/g)].map((m) => m[1]!)
    expect(citados.length).toBeGreaterThan(15)
    for (const c of citados) expect(files[c]?.length ?? 0).toBeGreaterThan(200)
    expect(corpo.startsWith("# Aft")).toBe(true)
  })
})
