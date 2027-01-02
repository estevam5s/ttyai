// bun ttyai/extrair.ts  lista os textos sem tradução em pt.json
import { achar, arquivos, fonte, raiz } from "./textos"
const pt = await Bun.file(raiz + "/ttyai/pt.json").json().catch(() => ({}))
const m = new Map<string, string>()
for (const a of await arquivos()) for (const x of achar(await fonte(a))) if (!(x.chave in pt)) m.set(x.chave, m.get(x.chave) ?? a.split("/").slice(-1)[0])
for (const [k, a] of m) console.log(JSON.stringify(k))
console.error(m.size)
