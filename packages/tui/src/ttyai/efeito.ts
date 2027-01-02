import fs from "node:fs"
import os from "node:os"
import path from "node:path"
/** O desenho de fundo da tela inicial. Usado pela tela e por `ttyai efeitos`. */
export const EFEITOS = { chuva: "chuva de código nas laterais", estrelas: "céu que pisca, com uma cadente de vez em quando", brasas: "faíscas que sobem de baixo", ondas: "duas ondas lentas no rodapé", nenhum: "fundo liso" } as const
export type Efeito = keyof typeof EFEITOS
const arquivo = () => path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "ttyai", "efeito")
export function lido(): Efeito {
  let v = process.env.TTYAI_EFEITO ?? ""
  if (!v) try { v = fs.readFileSync(arquivo(), "utf8").trim() } catch {}
  return Object.hasOwn(EFEITOS, v) ? (v as Efeito) : "chuva"
}
export function guardar(e: Efeito) { fs.mkdirSync(path.dirname(arquivo()), { recursive: true }); fs.writeFileSync(arquivo(), e + "\n") }
