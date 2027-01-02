# Aft em cinco minutos

Aft é uma linguagem de propósito geral, com arquivos `.aft`. Ela não é Python com outras palavras: escreva o que está abaixo, não o que você faria em outra linguagem.

## O laço de trabalho

1. Escreva o arquivo.
2. `aft check arquivo.aft` aponta nome, tipo e sintaxe errados e diz como consertar. Com `--json`, a resposta vem como dado.
3. `aft test` roda os `*_test.aft`.
4. `aft fmt .` formata. `aft run src/main.aft` executa.

Ficou em dúvida sobre um erro? `aft explain AFT0103`. Sobre um assunto? `aft guia list`. Sobre um módulo? `aft guia Arcane.Database`.

## Escreva isto, e não aquilo

| Escreva | Não escreva |
|---|---|
| `x := 5` | `x = 5`, `let x = 5`, `var x = 5` |
| `steady TAXA := 0.1` | `const TAXA = 0.1` |
| `out x` | `print(x)`, `console.log(x)` |
| `$"total: {x}"` | `f"total: {x}"`, `` `total: ${x}` `` |
| `given x bigger 0:` / `orif` / `otherwise:` | `if` / `elif` / `else` |
| `a given c otherwise b` | `c ? a : b`, `a if c else b` |
| `cycle x in xs:` | `for x in xs:` |
| `cycle i from 0 to len(xs) - 1:` | `for i in range(len(xs))` |
| `persist x smaller 10:` | `while x < 10:` |
| `halt` / `skip` | `break` / `continue` |
| `action soma(a, b):` | `def`, `function`, `fn` |
| `yield x` (devolve e encerra) | `return x` |
| `stream action` com `emit x` (produz e segue) | `yield x` de gerador |
| `blueprint Conta:` / `spawn Conta("Ana")` | `class` / `new Conta()` |
| `action setup(nome):` | `def __init__(self, nome)`, `constructor` |
| `record Ponto:` | `@dataclass(frozen=True)`, `struct` |
| `monitor:` / `handle Error as e:` / `ensure:` | `try` / `except` / `finally` |
| `trigger "motivo"` | `raise`, `throw` |
| `yes` / `no` / `void` | `True` / `False` / `None` |
| `is` / `isnt` | `==` (também aceito) / `!=` |
| `7 ~/ 2` | `7 // 2` (`//` começa comentário) |
| `[x * 2 cycle x in xs given x bigger 1]` | `[x * 2 for x in xs if x > 1]` |
| `xs >> sift x: x bigger 1 >> morph x: x * 2` | `filter`, `map` encadeados |
| `adopt Arcane.Math as Math` | `import math` |
| `relay soma, Conta` (no fim do módulo) | `export`, `__all__` |

## Um programa inteiro

```aft
record Item:
    nome: String
    preco: Float

action total(itens: Cluster) -> Float:
    yield itens >> morph i: i.preco >> distill soma, p: soma + p 0.0

itens := [Item("Café", 6.5), Item("Pão", 4.0)]
given len(itens) is 0:
    out "carrinho vazio"
otherwise:
    out $"{len(itens)} itens, total {total(itens):.2f}"

assert total(itens) is 10.5
```

## Um projeto

`aft new api minha-api` cria um projeto com testes que já passam. Os modelos: `cli`, `api`, `sistema`, `cobranca`, `saas`, `web`, `site`, `data`, `lib`, `oop`, `script`, `painel`, `bot`, `test`. Antes de escrever do zero, veja se um deles serve.

## O que ler antes de escrever

| Assunto | Arquivo | No terminal |
|---|---|---|
| valores, texto, decisão, repetição, ações, padrões, módulos | [linguagem.md](references/linguagem.md) | `aft guia linguagem` |
| blueprint, record, enum, trait e tipo com regra | [objetos.md](references/objetos.md) | `aft guia objetos` |
| pipelines, streams, listas e vaults | [funcional.md](references/funcional.md) | `aft guia funcional` |
| tratar, criar os seus e ler o que o compilador diz | [erros.md](references/erros.md) | `aft guia erros` |
| o que mais engana quem vem de outra linguagem | [armadilhas.md](references/armadilhas.md) | `aft guia armadilhas` |
| async, tarefas, processos e valor dividido | [concorrencia.md](references/concorrencia.md) | `aft guia concorrencia` |
| escrever, filtrar e medir | [testes.md](references/testes.md) | `aft guia testes` |
| Kiln, Fachada, Vitrine e qual escolher | [web.md](references/web.md) | `aft guia web` |
| SQL, transação, modelos e motores | [banco.md](references/banco.md) | `aft guia banco` |
| dado binário: empacotar, ler com cursor, hexadecimal | [bytes.md](references/bytes.md) | `aft guia bytes` |
| redes neurais, modelos de linguagem e agentes | [ia.md](references/ia.md) | `aft guia ia` |
| programa de mesa com janela nativa | [tela.md](references/tela.md) | `aft guia tela` |
| a forma do projeto e as dependências | [pacotes.md](references/pacotes.md) | `aft guia pacotes` |
| Python, Node e biblioteca nativa | [interop.md](references/interop.md) | `aft guia interop` |
| o motor nativo, o que ajuda e como medir | [desempenho.md](references/desempenho.md) | `aft guia desempenho` |
| segredo, SQL, senha e o que não foi auditado | [seguranca.md](references/seguranca.md) | `aft guia seguranca` |
| nomes, tamanho e organização | [estilo.md](references/estilo.md) | `aft guia estilo` |
| passar para uma versão nova sem susto | [atualizar.md](references/atualizar.md) | `aft guia atualizar` |
| as funções embutidas e os módulos, com assinatura | [std.md](references/std.md) | `aft guia std` |

Nome de função você não adivinha: `aft guia <módulo>` lista as assinaturas do compilador instalado, sem internet.

## Antes de dizer que terminou

1. `aft check .` sem erro.
2. `aft test` verde, com um teste para o que você acabou de escrever.
3. `aft fmt .`

## A documentação inteira

- Com a Aft instalada, `aft guia`, `aft guia <assunto>` e `aft guia Arcane.<Modulo>` respondem sem internet e na versão da pessoa.
- Num projeto Aft, o servidor `aft-docs` já está ligado: `buscar_docs`, `ler_pagina`, `modulo`, `buscar_simbolo`, `palavra`, `explicar_erro`, `comando`, `exemplos` e `verificar`.
- Fora disso, leia pela internet: `https://aft-lang.com.br/llms.txt` traz o resumo, `https://aft-lang.com.br/llms-full.txt` o manual e o índice, e cada assunto tem uma página em `https://aft-lang.com.br/docs/`.
- Ao explicar, diga a página de onde saiu. Se não achou na documentação, diga que não achou: não invente função nem módulo.
- Sem a Aft no computador, ofereça `pip install aft-language` (Python 3.10 ou mais novo) ou os instaladores de `https://aft-lang.com.br/instalar`. Pergunte antes de instalar.
