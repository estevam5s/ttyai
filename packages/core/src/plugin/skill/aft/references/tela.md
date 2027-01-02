# Programa de mesa, com janela

`Arcane.Bigorna` faz janelas nativas no macOS, Windows e Linux, sem instalar nada. A tela é uma ação que descreve o que aparece; ela roda de novo a cada clique.

```aft
adopt Arcane.Bigorna as B

tarefas := ["comprar café"]
app := B.app("Tarefas")

action lista(t):
    t.titulo("Tarefas")
    nova := t.entrada("Nova")
    given t.botao("Guardar") and nova isnt "":
        tarefas.append(nova)
    t.status($"{len(tarefas)} na lista")

app.tela("lista", lista)

// A mesma aplicação, sem abrir janela: é assim que se testa.
s := B.testar(app)
s.digitar("Nova", "pagar a luz")
s.clicar("Guardar")
assert len(tarefas) is 2
assert s.status() is "2 na lista"
```

- Para abrir de verdade, no `main.aft`: `B.rodar(app)`. Num servidor sem tela, só o `B.testar` funciona.
- Uma tela só, sem menu: `Arcane.Janela`. No navegador: `Arcane.Fachada` (veja `aft guia web`). No celular: `/docs/mobile` no site.
- Para entregar num arquivo só: `aft empacotar src/main.aft`.
- Não prometido, por não ser igual nos três sistemas: bandeja, arrastar arquivo e animação.
