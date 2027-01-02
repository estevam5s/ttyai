#!/usr/bin/env python3
"""Copia a skill da linguagem Aft (mantida no repositório da linguagem) para dentro da ttyai.

    python3 script/gerar-skill-aft.py ~/obra-aft/aft
"""
import os, re, shutil, sys

origem = os.path.join(os.path.expanduser(sys.argv[1]), ".claude", "skills", "aft")
aqui = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "plugin", "skill")
destino = os.path.join(aqui, "aft")
if os.path.isdir(destino):
    shutil.rmtree(destino)
os.makedirs(destino)

corpo = open(os.path.join(origem, "SKILL.md"), encoding="utf-8").read()
corpo = re.sub(r"\A---\n.*?\n---\n+", "", corpo, flags=re.S)
corpo += """
## A documentação inteira

- Com a Aft instalada, `aft guia`, `aft guia <assunto>` e `aft guia Arcane.<Modulo>` respondem sem internet e na versão da pessoa.
- Num projeto Aft, o servidor `aft-docs` já está ligado: `buscar_docs`, `ler_pagina`, `modulo`, `buscar_simbolo`, `palavra`, `explicar_erro`, `comando`, `exemplos` e `verificar`.
- Fora disso, leia pela internet: `https://aft-lang.com.br/llms.txt` traz o resumo, `https://aft-lang.com.br/llms-full.txt` o manual e o índice, e cada assunto tem uma página em `https://aft-lang.com.br/docs/`.
- Ao explicar, diga a página de onde saiu. Se não achou na documentação, diga que não achou: não invente função nem módulo.
- Sem a Aft no computador, ofereça `pip install aft-language` (Python 3.10 ou mais novo) ou os instaladores de `https://aft-lang.com.br/instalar`. Pergunte antes de instalar.
"""
open(os.path.join(aqui, "aft.md"), "w", encoding="utf-8").write(corpo)

arquivos = []
for pasta in ("references", "exemplos"):
    for nome in sorted(os.listdir(os.path.join(origem, pasta))):
        if nome.startswith("."):
            continue
        texto = open(os.path.join(origem, pasta, nome), encoding="utf-8").read()
        chave = f"{pasta}/{nome}"
        # O empacotador só embute .md como texto; o exemplo vai dentro de um.
        guardado = chave if nome.endswith(".md") else chave + ".md"
        os.makedirs(os.path.join(destino, pasta), exist_ok=True)
        open(os.path.join(destino, guardado), "w", encoding="utf-8").write(texto)
        arquivos.append((chave, guardado))

with open(os.path.join(aqui, "aft.ts"), "w", encoding="utf-8") as f:
    f.write('/// <reference path="../../markdown.d.ts" />\n// Gerado por script/gerar-skill-aft.py. Não edite à mão.\n\n')
    for i, (_, g) in enumerate(arquivos):
        f.write(f'import arquivo{i} from "./aft/{g}" with {{ type: "text" }}\n')
    f.write("\nexport const files: Record<string, string> = {\n")
    for i, (c, _) in enumerate(arquivos):
        f.write(f'  "{c}": arquivo{i},\n')
    f.write("}\n")
print(len(arquivos), "arquivos")
