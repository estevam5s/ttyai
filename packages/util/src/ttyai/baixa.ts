// @ts-nocheck
// Veio da Batuta (estevam5s/batuta, MIT): os dois programas baixam do mesmo jeito.
/** Baixa arquivos grandes: retoma de onde parou, confere a assinatura e so entao poe no lugar. So no computador. */
import fs from "node:fs"
import path from "node:path"
import cp from "node:child_process"
import crypto from "node:crypto"
import { Readable } from "node:stream"

const AGENTE = { 'user-agent': 'ttyai' };

function resumoDe(arquivo, sinal) {
	return new Promise((ok, nao) => {
		const h = crypto.createHash('sha256');
		fs.createReadStream(arquivo, { highWaterMark: 1 << 20, signal: sinal }).on('data', d => h.update(d)).on('error', nao).on('end', () => ok(h.digest('hex')));
	});
}
async function livre(pasta) {
	let p = pasta;
	while (!fs.existsSync(p)) { const a = path.dirname(p); if (a === p) { return Infinity; } p = a; }
	try { const s = await fs.promises.statfs(p); return Number(s.bavail) * Number(s.bsize); } catch { return Infinity; }
}
const gb = n => n >= 1e9 ? `${(n / 1e9).toFixed(1).replace('.', ',')} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`;

/**
 * @param o {sha256, tamanho, sinal, aoAndar({feito,total,conferindo}), cabecalhos}
 * O arquivo so aparece com o nome certo depois de conferido.
 */
async function baixa(url, destino, o = {}) {
	if (!/^https:\/\//.test(url) && !/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) { throw new Error('Só baixo de endereços https.'); }
	const parte = destino + '.parte';
	await fs.promises.mkdir(path.dirname(destino), { recursive: true });
	let feito = await fs.promises.stat(parte).then(s => s.size, () => 0);
	if (o.tamanho && feito > o.tamanho) { await fs.promises.rm(parte, { force: true }); feito = 0; }
	if (o.tamanho) { const l = await livre(destino); if (l < o.tamanho - feito + 5e8) { throw new Error(`Falta espaço no disco: preciso de ${gb(o.tamanho - feito + 5e8)} e há ${gb(l)} livres.`); } }
	let falhas = 0;
	while (!o.tamanho || feito < o.tamanho) {
		const corta = new AbortController(), sinal = o.sinal ? AbortSignal.any([o.sinal, corta.signal]) : corta.signal;
		let vigia;
		const anda = () => { clearTimeout(vigia); vigia = setTimeout(() => corta.abort(new Error('a conexão parou')), 45000); };
		try {
			anda();
			const r = await fetch(url, { signal: sinal, headers: { ...AGENTE, ...(o.cabecalhos ?? {}), ...(feito ? { range: `bytes=${feito}-` } : {}) } });
			if (r.status === 416) { await fs.promises.rm(parte, { force: true }); feito = 0; throw new Error('recomeçando do zero'); }
			if (!r.ok) { const e = new Error(r.status === 401 || r.status === 403 ? 'O site pede uma conta com acesso a este arquivo.' : `O site respondeu ${r.status}.`); e.fim = r.status < 500 && r.status !== 429 && r.status !== 408; throw e; }
			if (feito && r.status !== 206) { feito = 0; }
			const total = o.tamanho || (Number(r.headers.get('content-length')) || 0) + feito;
			const f = await fs.promises.open(parte, feito ? 'a' : 'w');
			try { for await (const d of Readable.fromWeb(r.body)) { anda(); await f.write(d); feito += d.length; falhas = 0; o.aoAndar?.({ feito, total }); } }
			finally { await f.close(); }
			if (!o.tamanho) { if (total && feito < total) { throw new Error('veio incompleto'); } break; }
			if (feito < o.tamanho) { throw new Error('veio incompleto'); }
		} catch (e) {
			if (o.sinal?.aborted) { throw new Error('parado'); }
			if (e.fim || ++falhas > 6) { throw new Error(e.fim ? e.message : `Não consegui terminar de baixar: ${e.message}. O que já veio fica guardado para continuar.`); }
			await new Promise(k => setTimeout(k, (o.pausa ?? 1500) * falhas));
		} finally { clearTimeout(vigia); }
	}
	if (o.sha256) {
		o.aoAndar?.({ feito, total: feito, conferindo: true });
		const h = await resumoDe(parte, o.sinal).catch(e => { throw o.sinal?.aborted ? new Error('parado') : e; });
		if (h !== String(o.sha256).toLowerCase().replace(/^sha256:/, '')) { await fs.promises.rm(parte, { force: true }); throw new Error('O arquivo baixado não confere com o original. Apaguei: tente de novo.'); }
	}
	await fs.promises.rm(destino, { force: true });
	await fs.promises.rename(parte, destino);
	return destino;
}

/** Abre .tar.gz, .tgz, .tar.bz2 e .zip numa pasta nova, com o programa do proprio sistema. */
async function abre(arquivo, pasta) {
	await fs.promises.rm(pasta, { recursive: true, force: true });
	await fs.promises.mkdir(pasta, { recursive: true });
	const zip = /\.zip$/i.test(arquivo), [p, a] = zip && process.platform === 'linux' ? ['unzip', ['-q', '-o', arquivo, '-d', pasta]]
		: [process.platform === 'win32' ? path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar', ['-xf', arquivo, '-C', pasta]];
	await new Promise((ok, nao) => cp.execFile(p, a, { windowsHide: true, maxBuffer: 1e7 }, (e, _o, x) => e ? nao(new Error(`Não consegui abrir ${path.basename(arquivo)}: ${(x || e.message).trim().slice(0, 300)}`)) : ok()));
}
export { baixa, abre, livre, gb, resumoDe, AGENTE }
