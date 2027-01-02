# Usar outras linguagens

```aft
adopt Python.math as pm
adopt Python.json as json
assert pm.gcd(12, 18) is 6
assert json.loads("{\"a\": [1, 2]}")["a"][1] is 2
```

- `adopt Python.numpy as np` usa qualquer pacote do Python instalado. `Arcane.Ponte` diz se ele existe.
- `Arcane.JS` conversa com pacotes do Node, e `Arcane.C` com biblioteca nativa (`C.carregar`, `funcao(nome, [tipos], retorno)`).
- `Arcane.Process` roda outro programa e devolve saída, erro e código.
- Um programa que usa a ponte do Python não roda no motor nativo, e sim no interpretador: deixe a conta pesada em Aft puro.
