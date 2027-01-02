// `ttyai novidades`: o que mudou em cada versão, com uma entrada linha a linha.
import { SITE } from "../../../../ttyai/marca"
import { maior, NOTAS } from "./notas"
import { diz, dobra, esp, forte, fraco, laca, vivo } from "./tela"
export async function novidades(args: string[]): Promise<number> {
  const i = args.indexOf("--desde"), desde = i >= 0 ? args[i + 1] : undefined, qual = args.find((a, n) => /^v?\d/.test(a) && n !== i + 1)?.replace(/^v/, "")
  const l = qual ? NOTAS.filter((n) => n.v === qual) : desde ? NOTAS.filter((n) => maior(n.v, desde)) : args.includes("--todas") ? NOTAS : NOTAS.slice(0, 1)
  if (!l.length) return qual ? (diz(`Não há notas da versão ${qual}. Veja ${SITE}/novidades`), 1) : 0
  for (const n of l) { diz(`\n  ${laca("▌")}${forte(` ttyai ${n.v}`)}\n`); for (const x of n.l) { diz(`  ${laca("•")} ${dobra(x, 4)}`); if (vivo()) await esp(70) } }
  diz(`\n  ${fraco(qual || args.includes("--todas") ? SITE + "/novidades" : "ttyai novidades --todas mostra as anteriores")}\n`); return 0
}
