# A linguagem

## Valores e nomes

```aft
nome := "Ana"
idade: Integer := 30
steady PI2 := 6.283
grande := 1_000_000
a, b := [1, 2]
primeiro, ...resto := [1, 2, 3]
v := {"chave": 1, "outra": [1, 2]}
out v["chave"], v["falta"] ?? "padrão"
assert a + b is 3 and resto is [2, 3]
assert nome[0] is "A" and [1, 2, 3][-1] is 3
```

Tipos: `Integer`, `Float`, `String`, `Boolean`, `Void`, `Cluster` (lista), `Vault` (dicionário), `Tuple`. `typeof(x)` devolve o nome. O inteiro não estoura. `7 / 2` é `3.5`; a divisão inteira é `~/`.

Indexar um vault por uma chave que não existe é erro (`KeyError`). Use `v["k"] ?? padrao` ou `"k" in v`.

## Texto

```aft
preco := 12.5
item := {"id": 7}
out $"R$ {preco:.2f}, item {item["id"]}"
varias := """
linha um
linha dois
"""
assert "aft".upper() is "AFT"
assert join("-", ["a", "b"]) is "a-b"
assert "a,b".split(",") is ["a", "b"]
```

Só o texto com `$` interpola. Dentro das chaves, use aspas normais, sem escapar.

## Decisão

```aft
n := 7
given n bigger 10:
    out "grande"
orif n bigger 5 and n % 2 is 1:
    out "médio e ímpar"
otherwise:
    out "pequeno"
```

## Repetição

```aft
soma := 0
cycle i from 1 to 5:
    soma += i
assert soma is 15

cycle i, nome in enumerate(["a", "b"]):
    out i, nome
cycle chave, valor in {"x": 1}.items():
    out chave, valor
cycle i from 10 to 0 step -5:
    out i
persist soma bigger 10:
    soma -= 1
    given soma is 12:
        halt
assert soma is 12
```

`from 1 to 5` inclui o 1 e o 5. Para os índices de `xs`, vá até `len(xs) - 1`.

## Ações

```aft
action saudar(nome, saudacao := "Olá"):
    yield $"{saudacao}, {nome}"

action somar(...numeros):
    yield sum(numeros)

assert saudar("Ana", saudacao := "Oi") is "Oi, Ana"
assert somar(1, 2, 3) is 6
dobro := lambda x: x * 2
assert dobro(4) is 8
```

O argumento com nome usa `:=`, como a atribuição. `yield` encerra a ação. Sem `yield`, ela devolve `void`.

## Casamento de padrão

```aft
action ler(v):
    match v:
        point 0:
            yield "zero"
        point Integer as n when n bigger 100:
            yield "grande"
        point [a, b]:
            yield $"par {a} {b}"
        point {"tipo": t}:
            yield t
        default:
            yield "outro"

assert ler(500) is "grande" and ler([1, 2]) is "par 1 2" and ler({"tipo": "x"}) is "x"
```

## Módulos

Um arquivo é um módulo. `relay` diz o que sai dele; `adopt` traz. O caminho é relativo ao arquivo, sem a extensão.

```
adopt repositorio as Repo
adopt ../src/conta as C
adopt Arcane.Math.{sqrt, factorial}
relay Conta, somar
```
