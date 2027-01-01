# Servidor web e sites

## Kiln: rotas e JSON

```aft
adopt Kiln

server api on 8080:
    middleware Kiln.logger()

    route GET "/itens/:id":
        given params["id"] isnt "1":
            respond 404 json {"erro": "não achei"}
        respond json {"id": 1, "nome": "Martelo"}

    route POST "/itens":
        given body is void or (body["nome"] ?? void) is void:
            respond 400 json {"erro": "informe 'nome'"}
        respond 201 json {"nome": body["nome"]}

assert Kiln.test(api, "GET", "/itens/1")["body"]["nome"] is "Martelo"
assert Kiln.test(api, "GET", "/itens/9")["status"] is 404
assert Kiln.test(api, "POST", "/itens", {})["status"] is 400
```

`server` só monta. Para ligar, no `main.aft`: `Kiln.start(api)`. Dentro da rota existem `params`, `query`, `body` e `headers`.

O corpo vem de fora: nunca indexe sem `??`.

## Qual usar

| Quero | Use | Comece por |
|---|---|---|
| Uma API | `Kiln` | `aft new api` |
| Um site com telas, sem HTML nem JavaScript | `Arcane.Fachada` | `aft new site` |
| Um painel de dados | `Arcane.Vitrine` | `aft new painel` |
| Contas, planos e cobrança | `Arcane.Saas` | `aft new saas` |
| Um robô do Telegram | `Arcane.Telegram` | `aft new bot` |
