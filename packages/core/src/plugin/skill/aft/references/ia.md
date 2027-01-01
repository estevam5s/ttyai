# Inteligência artificial

Quatro módulos, sem instalar nada:

| Quero | Módulo |
|---|---|
| Prever a partir de uma tabela | `Arcane.Cortex` |
| Uma rede neural | `Arcane.Neural` |
| Construir e treinar um modelo de linguagem | `Arcane.LLM` |
| Um agente que usa um modelo pronto | `Arcane.Agentes` |

Com o NumPy instalado, `Neural` e `LLM` usam ele nas contas. Sem ele, o resultado é o mesmo e demora mais.

## Um modelo de linguagem

```aft
adopt Arcane.LLM as LLM

texto := "o barco sai cedo. a rede volta cheia. " * 20
fichas := LLM.letras(texto)
modelo := LLM.modelo(fichas, {"janela": 12, "largura": 16, "cabecas": 2, "camadas": 1})
r := LLM.treinar(modelo, texto, {"passos": 60, "lote": 2, "taxa": 0.02})

out r["validacao"] smaller 3.0
out len(LLM.gerar(modelo, "o barco ", {"fichas": 10, "temperatura": 0})) bigger 0
```

- `LLM.bpe(texto, 512)` no lugar de `letras` para textos grandes.
- `LLM.estimar({...}, vocabulario)` diz o custo antes.
- `modelo.ajustar(4)` liga o LoRA; `LLM.ensinar(modelo, conversas)` treina respostas; `modelo.fundir()` soma o ajuste.
- `LLM.salvar(modelo, "m.safetensors", {"formato": "q8"})` e `LLM.carregar("m.safetensors")`. As fichas vão junto.
- Compare sempre com `LLM.ngrama(fichas, texto)`: é a nota que a rede precisa bater.

## Uma rede

```aft
adopt Arcane.Neural as Neural

rede := Neural.rede([Neural.camada(2, 8, "tanh"), Neural.camada(8, 1, "sigmoide")])
perda := rede.treinar([[0, 0], [0, 1], [1, 0], [1, 1]], [[0], [1], [1], [0]], {"voltas": 400, "taxa": 0.05})
out perda smaller 0.05
```

Respostas em lista de inteiros são classes (entropia); em linhas são números (erro quadrático).

## Um agente

```aft
adopt Arcane.Agentes as Agentes

action somar(campos):
    yield campos["a"] + campos["b"]

soma := Agentes.ferramenta("somar", "Soma dois números", {"a": "numero", "b": "numero"}, somar)
modelo := Agentes.simulado([{"chamar": "somar", "argumentos": {"a": 2, "b": 3}}, "Dá 5."])
agente := Agentes.agente({"cliente": modelo, "ferramentas": [soma], "passos": 5})

r := agente.pedir("quanto é 2 + 3?")
out r["texto"], r["ferramentas"][0]["resultado"]
assert r["parou"] is "fim"
```

- No lugar do simulado: `Agentes.cliente({"origem": "ollama", "modelo": "qwen3.5:4b"})`. As origens: `Agentes.origens()`.
- A chave vem da variável de ambiente da origem. Nunca a escreva no código.
- A ação recebe **um vault** com os campos. Campo com `?` no nome é opcional; lista de textos é uma escolha.
- Ferramenta que muda alguma coisa leva `{"confirmar": yes}` e só roda se `ao_confirmar` devolver `yes`.
- `Agentes.acervo()` procura em documentos, `Agentes.extrair` devolve dados com a forma pedida, `Agentes.avaliar` mede.
- `Agentes.mcp(["programa"])` usa ferramentas de um servidor MCP; `Agentes.servidor_mcp` oferece as suas.

## A Aft dentro do seu agente

`aft mcp` é um servidor MCP com o manual, a conferência e a explicação de erros. `aft mcp --config` imprime o que colar no programa do agente. Com `--rodar`, ele também executa código.
