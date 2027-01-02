adopt Forge

db := Forge.memoria()
Forge.executar(db, "create table produtos (id integer primary key, nome text, preco real)")
Forge.executar(db, "insert into produtos (nome, preco) values (?, ?)", ["Café", 6.5])
linhas := Forge.consultar(db, "select * from produtos where preco > ?", [5])
assert linhas[0]["nome"] is "Café"
assert Forge.primeiro(db, "select * from produtos where id = ?", [99]) is void

monitor:
    Forge.transacao(db, lambda t: Forge.executar(t, "insert into nao_existe values (1)"))
    assert no
handle Error as e:
    out "nada foi gravado"
Forge.fechar(db)
