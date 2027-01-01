# Concorrência

```aft
adopt Arcane.Concurrent as C

async action buscar(n):
    yield n * 2

assert await buscar(4) is 8

quadrados := C.map(lambda n: n * n, [1, 2, 3], prazo := 5)
assert quadrados is [1, 4, 9]

visitas := C.contador(0)
C.para_cada(lambda _: visitas.somar(1), range(0, 50))
assert visitas.valor() is 50
```

- `C.map` e `C.grupo` esperam tudo terminar e repassam o erro de quem falhou. Prefira-os a `thread:` solto.
- `C.map_processos(acao, itens)` usa vários núcleos para conta pesada. Thread serve para espera (rede, disco).
- Valor dividido entre threads passa por `C.contador`, `C.atomico`, `C.mutex` ou por um canal. `x += 1` em duas threads perde soma.
- `C.com_prazo(acao, segundos)` limita quem pode travar.
- Um servidor usa vários processos com `AFT_PROCESSOS=4`.
