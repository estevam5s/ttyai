# Projeto e pacotes

```
minha-api/
  aft.toml           nome, versão, dependências
  src/main.aft       quem liga
  src/app.aft        quem monta
  tests/app_test.aft
```

| Comando | O que faz |
|---|---|
| `aft new api loja` | projeto pronto, com testes |
| `aft add pacote` | instala e grava no `aft.toml` e no `aft.lock` |
| `aft search termo` | procura no registro |
| `aft install` | instala o que o `aft.lock` diz |
| `aft doc src/ --out=API.md` | documentação a partir dos comentários |
| `aft devops dockerfile` | Dockerfile, compose, CI, Kubernetes |

Antes de escrever uma ajuda, confira se já existe: `aft guia list` mostra os 105 módulos que vêm junto, sem instalar nada. CPF, Pix, QR Code, planilha, PDF, e-mail, JWT, TOTP e fila já estão prontos.
