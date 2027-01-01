adopt Arcane.Agentes as Agentes

action somar(campos):
    yield campos["a"] + campos["b"]

soma := Agentes.ferramenta("somar", "Soma dois números", {"a": "numero", "b": "numero"}, somar)
modelo := Agentes.simulado([{"chamar": "somar", "argumentos": {"a": 2, "b": 3}}, "Dá 5."])
agente := Agentes.agente({"cliente": modelo, "ferramentas": [soma], "passos": 5})

r := agente.pedir("quanto é 2 + 3?")
out r["texto"], r["ferramentas"][0]["resultado"]
assert r["parou"] is "fim"
