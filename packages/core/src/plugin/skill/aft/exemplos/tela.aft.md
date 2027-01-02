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
