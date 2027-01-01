# Armadilhas

O que mais engana quem vem de outra linguagem, na ordem do prejuízo.

1. **`//` é comentário.** A divisão inteira é `~/`.
2. **`yield` devolve e encerra.** Quem produz e continua é `emit`, dentro de `stream action`.
3. **`=` sozinho não existe.** Atribui-se com `:=`, inclusive no argumento com nome: `f(prazo := 3)`.
4. **Só espaços na indentação**, quatro por nível. Tabulação é `SyncError`.
5. **`cycle from a to b` inclui o `b`.**
6. **Palavras reservadas não viram nome.** As que mais pegam: `no`, `in`, `is`, `to`, `from`, `as`, `step`, `point`, `default`, `frame`, `stream`, `emit`, `record`, `enum`, `when`, `with`, `out`, `root`.
7. **Record não muda.** `p with {"x": 1}` devolve outro.
8. **`v["falta"]` é erro**, e não `void`. Use `v["falta"] ?? padrao`.
9. **`monitor` sem `handle` não esconde o erro.**
10. **Pipeline e ternário dentro de `lambda` pedem parênteses.**
11. **Dentro de `$"{...}"`, aspas normais.** Não escape.
12. **`spawn` só para blueprint.** Record e enum se usam sem ele.
13. **Uma instrução por linha, sem `;`, e bloco com `:` e recuo, sem chaves.**
14. **O construtor é `setup`**, e a mãe se chama com `root.setup(...)`.
15. **Uma ação de dentro enxerga e altera o nome de fora.** Não existe `global` nem `nonlocal`.
16. **Um tipo de outro módulo se escreve qualificado:** `action criar() -> M.Pedido:`.

```aft
assert 7 ~/ 2 is 3
contador := 0
action mais():
    contador += 1
mais()
assert contador is 1
```
