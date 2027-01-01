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
