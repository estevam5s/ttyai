# Erros

## Tratar

```aft
adopt Arcane.IO as IO

action ler_numero(texto):
    monitor:
        yield int(texto)
    handle Error as e:
        yield void

assert ler_numero("12") is 12
assert ler_numero("doze") is void

monitor:
    trigger "saldo insuficiente"
handle TriggerError as e:
    assert e.message is "saldo insuficiente"
ensure:
    out "sempre roda"
```

`trigger "texto"` levanta `TriggerError`. `handle Error` pega qualquer um. `monitor` sem `handle` não engole nada. O erro tem `.type`, `.message` e `.line`.

## Seu próprio erro

```aft
record SemEstoque:
    item: String
    faltam: Integer

monitor:
    trigger SemEstoque("café", 3)
handle SemEstoque as e:
    assert e.value.item is "café" and e.value.faltam is 3
```

O erro próprio é um `record`. Quem captura lê os campos em `e.value`.

## Ler o que o compilador diz

- `aft check pasta/ --json` devolve uma lista com `arquivo`, `linha`, `coluna`, `severidade`, `codigo`, `mensagem`, `dica`.
- Vários erros de sintaxe aparecem de uma vez. Conserte de cima para baixo: o primeiro costuma causar os outros.
- `aft explain AFT0103` traz a explicação, um exemplo e a solução. `aft erros` lista os códigos por família.
- `aft check` sai com 0 quando não há erro e com 1 quando há. Aviso só reprova com `--strict`.
