# Banco de dados

```aft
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
```

- `Forge.conectar(url)` decide o motor pela URL: `loja.db`, `postgres://`, `mysql://`, `redis://`, `mongodb://`. `Forge.de_ambiente()` lê a URL do ambiente.
- **Valor vai sempre em `?`**, nunca em `$"... {valor} ..."`: é o que impede injeção de SQL.
- `Forge.modelo` cria modelos com validação e relações; `aft guia Forge` lista tudo.
- `Arcane.Database` é a porta direta do SQLite, com busca por texto, paginação e migração.
- Dinheiro usa `Arcane.Decimal`, nunca `Float`.
