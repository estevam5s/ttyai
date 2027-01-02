// @ts-nocheck
// Veio da Batuta (estevam5s/batuta, MIT). A ttyai usa o mesmo motor e enxerga os modelos que a Batuta baixou.
/** Modelos que rodam neste computador: procura no Hugging Face, baixa, liga o motor llama.cpp e atende os agentes. */
import fs from "node:fs"
import os from "node:os"
import net from "node:net"
import path from "node:path"
import cp from "node:child_process"
import crypto from "node:crypto"
import { baixa, abre, livre, gb, AGENTE } from "./baixa.js"

const HF = 'https://huggingface.co';
const LLAMA = 'https://github.com/ggml-org/llama.cpp/releases';
const win = process.platform === 'win32';
const QUANT = /(?:^|[-_.])((?:UD-)?(?:IQ\d\w*|Q\d\w*|BF16|F16|F32|MXFP4\w*|TQ\d\w*))$/i;
const CONVERSA = /^(text-generation|image-text-to-text|any-to-any|text2text-generation|conversational)$/;
const PARTE = /-(\d{5})-of-(\d{5})$/;

/** Qual pacote do motor serve para este computador. */
function pacoteDoMotor(tag, so = process.platform, arq = process.arch, vulkan = false) {
	const n = { darwin: { arm64: 'macos-arm64.tar.gz' }, linux: { x64: vulkan ? 'ubuntu-vulkan-x64.tar.gz' : 'ubuntu-x64.tar.gz', arm64: vulkan ? 'ubuntu-vulkan-arm64.tar.gz' : 'ubuntu-arm64.tar.gz' }, win32: { x64: vulkan ? 'win-vulkan-x64.zip' : 'win-cpu-x64.zip', arm64: vulkan ? 'win-vulkan-arm64.zip' : 'win-cpu-arm64.zip' } }[so]?.[arq];
	return n ? `llama-${tag}-bin-${n}` : '';
}

/** Junta os arquivos .gguf de um repositorio em versoes que a pessoa escolhe. */
function versoes(lista, memoria) {
	const g = new Map(), olhos = [];
	for (const f of lista) {
		if (f.type === 'directory' || !/\.gguf$/i.test(f.path)) { continue; }
		const nome = f.path.replace(/\.gguf$/i, ''), base = nome.split('/').pop();
		const a = { caminho: f.path, tamanho: f.lfs?.size ?? f.size ?? 0, sha256: f.lfs?.oid };
		if (/mmproj/i.test(base)) { olhos.push(a); continue; }
		if (/imatrix/i.test(base)) { continue; }
		const inteiro = nome.replace(PARTE, ''), q = QUANT.exec(inteiro)?.[1]?.toUpperCase() ?? inteiro.split('/').pop();
		if (!g.has(inteiro)) { g.set(inteiro, { nome: q, arquivos: [], tamanho: 0 }); }
		const v = g.get(inteiro); v.arquivos.push(a); v.tamanho += a.tamanho;
	}
	const o = [...g.values()].filter(v => { const m = PARTE.exec(v.arquivos[0].caminho.replace(/\.gguf$/i, '')); return !m || v.arquivos.length === Number(m[2]); }).sort((a, b) => a.tamanho - b.tamanho);
	for (const v of o) { v.arquivos.sort((a, b) => a.caminho < b.caminho ? -1 : 1); v.cabe = cabe(v.tamanho, memoria); }
	// A melhor escolha: a maior que cabe com folga, sem passar de Q6, que ja nao muda a qualidade.
	const boas = o.filter(v => v.cabe === 'sim' && !/^(UD-)?(Q8|BF16|F16|F32|IQ1|Q1)/.test(v.nome));
	const q4 = boas.filter(v => /Q[45]_K_M|Q4_K|MXFP4/.test(v.nome)).at(-1) ?? boas.at(-1) ?? o.filter(v => v.cabe !== 'nao')[0];
	if (q4) { q4.indicada = true; }
	olhos.sort((a, b) => a.tamanho - b.tamanho);
	return { versoes: o, visao: olhos.find(x => /f16/i.test(x.caminho) && !/bf16/i.test(x.caminho)) ?? olhos[0] ?? null };
}
/** O modelo inteiro precisa caber na memoria, com folga para a conversa e para o resto do computador. */
function cabe(tamanho, memoria) { const uso = tamanho * 1.15 + 1.5e9; return uso < memoria * 0.7 ? 'sim' : uso < memoria * 0.92 ? 'aperta' : 'nao'; }

const porta = () => new Promise((ok, nao) => { const s = net.createServer(); s.on('error', nao); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });

class Locais {
	[campo: string]: any;
	downloads: Map<string, any>;
	constructor(pasta: string, { log = () => { }, aoMudar = () => { }, opcoes = () => ({}) }: any = {}) {
		Object.assign(this, { pasta, log, aoMudar, opcoes, downloads: new Map(), chave: crypto.randomBytes(24).toString('hex'), existe: true });
		this.modelos = path.join(pasta, 'modelos'); this.motores = path.join(pasta, 'motor');
	}
	maquina() { return { memoria: os.totalmem(), livre: os.freemem(), nucleos: os.cpus().length, processador: os.cpus()[0]?.model?.trim() ?? '', so: process.platform, arq: process.arch }; }
	async estado() {
		return { maquina: this.maquina(), disco: await livre(this.modelos), motor: this.motor(), temMotor: !!pacoteDoMotor('x'), ligado: !!this.url, modelos: this.lista(), downloads: [...this.downloads.values()].map(({ controle, ...d }) => d), pasta: this.modelos };
	}

	/* ---- procurar ---- */
	/** Uma pagina de modelos; "mais" e o endereco da pagina seguinte. */
	async procura({ busca = '', ordem = 'downloads', mais }: any = {}, sinal?: any): Promise<any> {
		const u = mais && mais.startsWith(`${HF}/api/models?`) ? new URL(mais) : new URL(`${HF}/api/models`);
		if (!mais) {
			for (const [k, v] of [['filter', 'gguf'], ['sort', { downloads: 'downloads', gostam: 'likes', novos: 'createdAt', alta: 'trendingScore' }[ordem] ?? 'downloads'], ['direction', '-1'], ['limit', '40']]) { u.searchParams.set(k, v); }
			if (busca.trim()) { u.searchParams.set('search', busca.trim()); }
			for (const k of ['downloads', 'likes', 'lastModified', 'pipeline_tag', 'tags', 'gated']) { u.searchParams.append('expand', k); }
		}
		const r = await fetch(u, { headers: AGENTE, signal: sinal ?? AbortSignal.timeout(20000) });
		if (!r.ok) { throw new Error(`O Hugging Face respondeu ${r.status}. Tente de novo em instantes.`); }
		const l = (await r.json()).filter(m => !m.pipeline_tag || CONVERSA.test(m.pipeline_tag)).map(m => ({ id: m.id, baixados: m.downloads ?? 0, gostam: m.likes ?? 0, quando: m.lastModified, tarefa: m.pipeline_tag ?? '', licenca: (m.tags ?? []).find(t => t.startsWith('license:'))?.slice(8) ?? '', fechado: !!m.gated, tem: this.lista().some(x => x.repo === m.id) }));
		return { lista: l, mais: /<([^>]+)>;\s*rel="next"/.exec(r.headers.get('link') ?? '')?.[1] ?? '' };
	}
	async arquivos(repo: string, sinal?: any): Promise<any> {
		if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { throw new Error('Nome de modelo inválido.'); }
		const r = await fetch(`${HF}/api/models/${repo}?blobs=true`, { headers: AGENTE, signal: sinal ?? AbortSignal.timeout(20000) });
		if (!r.ok) { throw new Error(r.status === 401 || r.status === 403 ? 'Este modelo pede uma conta do Hugging Face com acesso liberado.' : r.status === 429 ? 'O Hugging Face pediu para esperar uns minutos: muitos pedidos deste endereço.' : `O Hugging Face respondeu ${r.status}.`); }
		const l = ((await r.json()).siblings ?? []).map(f => ({ path: f.rfilename, size: f.size, lfs: f.lfs && { oid: f.lfs.sha256, size: f.lfs.size } }));
		const v = versoes(l, os.totalmem());
		return { repo, pagina: `${HF}/${repo}`, ...v, versoes: v.versoes.map(x => ({ ...x, tem: fs.existsSync(path.join(this.modelos, this.nomeDe(repo, x.nome), 'batuta.json')) })) };
	}
	nomeDe(repo, versao) { return `${repo.split('/')[1].replace(/[-_.]gguf$/i, '')}-${versao}`.replace(/[^\w.-]/g, '_'); }

	/* ---- baixar e apagar ---- */
	lista() {
		if (!fs.existsSync(this.modelos)) { return []; }
		const o = [];
		for (const n of fs.readdirSync(this.modelos)) {
			try { const j = JSON.parse(fs.readFileSync(path.join(this.modelos, n, 'batuta.json'), 'utf8')); o.push({ id: n, repo: j.repo, versao: j.versao, tamanho: j.tamanho, visao: !!j.visao, quando: j.quando, cabe: cabe(j.tamanho, os.totalmem()) }); } catch { /* pasta sem modelo pronto */ }
		}
		return o.sort((a, b) => b.quando - a.quando);
	}
	/** Baixa uma versao inteira (todas as partes, e os olhos do modelo se houver). */
	async baixaModelo(repo, versao, { visao = true } = {}) {
		const a = await this.arquivos(repo), v = a.versoes.find(x => x.nome === versao);
		if (!v) { throw new Error(`${repo} não tem a versão ${versao}.`); }
		const id = this.nomeDe(repo, versao);
		if (this.downloads.get(id)?.estado === 'baixando') { return id; }
		const l = [...v.arquivos, ...(visao && a.visao ? [a.visao] : [])], total = l.reduce((s, x) => s + x.tamanho, 0);
		const pasta = path.join(this.modelos, id), controle = new AbortController();
		const d = { id, repo, versao, total, feito: 0, estado: 'baixando', velocidade: 0, controle };
		this.downloads.set(id, d); this.aoMudar(d);
		let antes = 0, marca = Date.now(), vistos = 0;
		try {
			for (const f of l) {
				const destino = path.join(pasta, f === a.visao ? `mmproj-${path.basename(f.caminho).replace(/^mmproj[-_]?/i, '')}` : path.basename(f.caminho));
				if (!fs.existsSync(destino)) {
					await baixa(`${HF}/${repo}/resolve/main/${f.caminho.split('/').map(encodeURIComponent).join('/')}`, destino, {
						tamanho: f.tamanho, sha256: f.sha256, sinal: controle.signal,
						aoAndar: p => { d.feito = antes + p.feito; d.conferindo = !!p.conferindo; const t = Date.now(); if (t - marca > 700 || p.conferindo) { if (vistos) { d.velocidade = Math.max(0, (d.feito - vistos) / ((t - marca) / 1000)); } vistos = d.feito; marca = t; this.aoMudar(d); } },
					});
				}
				antes += f.tamanho; d.feito = antes;
			}
			await fs.promises.writeFile(path.join(pasta, 'batuta.json'), JSON.stringify({ repo, versao, tamanho: total, visao: !!(visao && a.visao), quando: Date.now() }));
			d.estado = 'pronto';
			if (this.url) { await this.pede('/models?reload=1').catch(() => { }); }
		} catch (e) { d.estado = controle.signal.aborted ? 'pausado' : 'erro'; d.erro = controle.signal.aborted ? '' : e.message; if (d.estado === 'erro') { throw e; } }
		finally { d.conferindo = false; this.aoMudar(d); }
		return id;
	}
	paraDeBaixar(id) { this.downloads.get(id)?.controle.abort(); }
	async apaga(id) {
		if (!/^[\w.-]+$/.test(id) || id.startsWith('.')) { throw new Error('Nome inválido.'); }
		this.paraDeBaixar(id); this.downloads.delete(id);
		if (this.url) { await this.pede('/models/unload', { model: id }).catch(() => { }); }
		await fs.promises.rm(path.join(this.modelos, id), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
		if (this.url) { await this.pede('/models?reload=1').catch(() => { }); }
		this.aoMudar();
	}

	/* ---- motor ---- */
	motor() {
		if (!fs.existsSync(this.motores)) { return null; }
		for (const n of fs.readdirSync(this.motores).filter(x => /^b\d+$/.test(x)).sort((a, b) => Number(b.slice(1)) - Number(a.slice(1)))) {
			const p = acha(path.join(this.motores, n), win ? 'llama-server.exe' : 'llama-server'); if (p) { return { versao: n, programa: p }; }
		}
		return null;
	}
	/** Baixa o motor da pagina oficial do llama.cpp, conferindo a assinatura publicada la. */
	async instalaMotor(aoAndar?: any, sinal?: any): Promise<any> {
		if (!pacoteDoMotor('x')) { throw new Error('O motor não tem versão pronta para este computador. Instale o Ollama e use os modelos dele aqui.'); }
		const pega = async u => { const r = await fetch(u, { headers: AGENTE, signal: sinal ?? AbortSignal.timeout(30000) }); if (!r.ok) { throw new Error(`O GitHub respondeu ${r.status}. Tente de novo em instantes.`); } return r; };
		const tag = (await (await pega(`${LLAMA}/latest/download/nightly-tag.txt`)).text()).trim();
		if (!/^b\d+$/.test(tag)) { throw new Error('A página do llama.cpp mudou de forma.'); }
		const vulkan = !!this.opcoes().vulkan, nome = pacoteDoMotor(tag, process.platform, process.arch, vulkan);
		const rel = await (await pega(`https://api.github.com/repos/ggml-org/llama.cpp/releases/tags/${tag}`)).json();
		const f = rel.assets?.find(x => x.name === nome); if (!f) { throw new Error(`O llama.cpp ${tag} não publicou ${nome}.`); }
		if (!/^sha256:[0-9a-f]{64}$/.test(f.digest ?? '')) { throw new Error('O pacote do motor veio sem assinatura para conferir. Não instalei.'); }
		const arq = path.join(this.motores, nome);
		await baixa(f.browser_download_url, arq, { tamanho: f.size, sha256: f.digest, sinal, aoAndar });
		const pasta = path.join(this.motores, tag);
		await abre(arq, `${pasta}.novo`); await this.desliga();
		await fs.promises.rm(pasta, { recursive: true, force: true }); await fs.promises.rename(`${pasta}.novo`, pasta); await fs.promises.rm(arq, { force: true });
		const m = this.motor(); if (!m) { throw new Error('O pacote do motor veio sem o programa.'); }
		for (const n of fs.readdirSync(this.motores)) { if (n !== tag) { await fs.promises.rm(path.join(this.motores, n), { recursive: true, force: true }).catch(() => { }); } }
		this.aoMudar(); return m;
	}
	/** Um servidor so, que carrega cada modelo quando alguem usa e solta depois de parado. */
	liga() { return this.ligando ??= this.sobe().finally(() => { this.ligando = undefined; }); }
	async sobe() {
		if (this.url) { return this.url; }
		const m = this.motor(); if (!m) { throw new Error('Falta o motor dos modelos locais. Rode: ttyai local motor'); }
		await fs.promises.mkdir(this.modelos, { recursive: true });
		const o = this.opcoes(), n = await porta();
		const args = ['--host', '127.0.0.1', '--port', String(n), '--models-dir', this.modelos, '--models-max', String(o.simultaneos || 1), '--no-ui', '--jinja', '--sleep-idle-seconds', String((o.minutosParado || 10) * 60), ...(o.contexto ? ['--ctx-size', String(o.contexto)] : []), ...(o.argumentos ?? []).map(String)];
		// A senha so vale nesta sessao e vai por variavel: outro programa do computador nao le na lista de processos.
		const env = { ...process.env, LLAMA_API_KEY: this.chave }; delete env.ELECTRON_RUN_AS_NODE;
		const p = cp.spawn(m.programa, args, { cwd: path.dirname(m.programa), env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
		let fala = '', saiu = '';
		for (const s of [p.stdout, p.stderr]) { s.setEncoding('utf8').on('data', d => { fala = (fala + d).slice(-6000); }); }
		p.on('error', e => { saiu = e.message; });
		p.on('exit', k => { saiu ||= `saiu com o código ${k}`; if (this.p === p) { this.p = undefined; this.url = ''; this.aoMudar(); } });
		this.p = p;
		for (let i = 0; i < 240; i++) {
			if (saiu) { this.log(fala); throw new Error(`O motor dos modelos locais não abriu: ${saiu}. ${fala.trim().split('\n').slice(-3).join(' ').slice(0, 400)}`); }
			const vivo = await fetch(`http://127.0.0.1:${n}/health`, { signal: AbortSignal.timeout(2000) }).then(r => r.ok, () => false);
			if (vivo) { this.url = `http://127.0.0.1:${n}`; this.aoMudar(); return this.url; }
			await new Promise(k => setTimeout(k, 250));
		}
		p.kill(); throw new Error('O motor dos modelos locais demorou demais para abrir.');
	}
	async pede(c, corpo) { const r = await fetch(this.url + c, { method: corpo ? 'POST' : 'GET', headers: { authorization: `Bearer ${this.chave}`, 'content-type': 'application/json' }, body: corpo && JSON.stringify(corpo), signal: AbortSignal.timeout(20000) }); if (!r.ok) { throw new Error(`o motor respondeu ${r.status}: ${(await r.text()).slice(0, 200)}`); } return r.json(); }
	async desliga() {
		const p = this.p; if (!p) { return; }
		this.p = undefined; this.url = '';
		await new Promise(ok => { const t = setTimeout(() => { p.kill('SIGKILL'); ok(); }, 4000); p.once('exit', () => { clearTimeout(t); ok(); }); p.kill(); });
		this.aoMudar();
	}
	fecha() { for (const d of this.downloads.values()) { d.controle.abort(); } this.p?.kill(); }
}
function acha(pasta, nome) {
	for (const e of fs.readdirSync(pasta, { withFileTypes: true })) { const p = path.join(pasta, e.name); if (e.isFile() && e.name === nome) { return p; } if (e.isDirectory()) { const x = acha(p, nome); if (x) { return x; } } }
	return '';
}

/** O Ollama de quem ja usa: mesma lista, mesmos botoes. */
const ollama = {
	url: 'http://127.0.0.1:11434',
	async lista() { try { const r = await fetch(`${this.url}/api/tags`, { signal: AbortSignal.timeout(1200) }); return (await r.json()).models.map(m => ({ id: m.name, tamanho: m.size })); } catch { return null; } },
	async baixa(nome: string, aoAndar?: any, sinal?: any) {
		const r = await fetch(`${this.url}/api/pull`, { method: 'POST', body: JSON.stringify({ model: nome }), signal: sinal }); if (!r.ok) { throw new Error(`O Ollama respondeu ${r.status}.`); }
		let s = ''; const d = new TextDecoder();
		for await (const p of r.body) { s += d.decode(p, { stream: true }); let i; while ((i = s.indexOf('\n')) >= 0) { const l = s.slice(0, i); s = s.slice(i + 1); if (!l.trim()) { continue; } const j = JSON.parse(l); if (j.error) { throw new Error(j.error); } aoAndar?.({ feito: j.completed ?? 0, total: j.total ?? 0, texto: j.status }); } }
	},
	async apaga(nome) { const r = await fetch(`${this.url}/api/delete`, { method: 'DELETE', body: JSON.stringify({ model: nome }) }); if (!r.ok) { throw new Error(`O Ollama respondeu ${r.status}.`); } },
};
export { Locais, versoes, cabe, pacoteDoMotor, ollama, gb }
