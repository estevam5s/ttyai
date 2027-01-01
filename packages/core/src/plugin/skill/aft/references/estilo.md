# Estilo

`aft fmt .` decide espaço e quebra de linha: não discuta com ele.

- Ações e variáveis em `minusculas_com_traco`; blueprints, records e enums em `Maiusculas`; constantes em `TUDO_MAIUSCULO` com `steady`.
- O nome diz o que a coisa é no problema (`pedidos_abertos`), e não o tipo (`lista2`).
- Ação curta, com uma tarefa. Saia cedo: trate o caso inválido no começo com `given ...: trigger`.
- Tipo em parâmetro e retorno de tudo o que sai com `relay`: o `aft check` confere quem chama.
- Comentário com `//` explica o porquê. O que o código já diz não se repete.
- Quem monta não liga: `app.aft` monta, `main.aft` liga. Assim o teste importa o primeiro.
