# Testes

Arquivo terminado em `_test.aft`; cada ação que começa com `test_` é um caso.

```aft
adopt Arcane.Test as T

action dividir(a, b):
    given b is 0:
        trigger "divisor zero"
    yield a / b

action test_divide():
    T.assert_eq(dividir(6, 3), 2)

action test_recusa_zero():
    T.assert_throws(lambda => dividir(1, 0))

test_divide()
test_recusa_zero()
```

| Comando | Para quê |
|---|---|
| `aft test` | tudo o que existe na pasta |
| `aft test --filter=zero` | só os casos com esse texto no nome |
| `aft test --fail-fast` | para na primeira falha |
| `aft test --cobertura --minimo=80` | mede as linhas e reprova abaixo de 80% |
| `aft test --paralelo` | um processo por arquivo |

Uma rota se testa sem abrir porta: `Kiln.test(app, "GET", "/api/itens")` devolve `status` e `body`. Um banco se testa em memória: `Database.memory()`. Por isso o arquivo que monta o servidor não o liga: quem liga é o `main.aft`.
