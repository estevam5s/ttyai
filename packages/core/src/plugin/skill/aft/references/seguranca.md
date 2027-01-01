# Segurança

- Segredo vem do ambiente: `env_var("CHAVE")`. Nunca no código.
- SQL com `?`. HTML com `Arcane.Seguranca` (um escape por destino) ou com a `Fachada`, que já escapa.
- Senha com `Arcane.Crypto`, que deriva com sal. Nunca `hash_md5` nem `hash_sha256` puro.
- Endereço digitado por alguém passa pela defesa de SSRF de `Arcane.Seguranca`.
- `aft seguranca src/` procura segredo no código, SQL montado com texto, senha sem derivação e verificação desligada.
- A assinatura digital e o HTTP/3 da biblioteca são escritos na própria linguagem e não passaram por auditoria externa: use em rede interna e, na internet, deixe o TLS com um servidor à frente.
