# Desempenho

A Aft tem um motor nativo com geração de código de máquina. `aft run` o usa sozinho quando o programa cabe nele; o que não cabe roda no interpretador, com o mesmo resultado.

O que ajuda:

- Ponha o trabalho dentro de ações. Laço com inteiro e decimal vira código de máquina depois de mil voltas.
- Mantenha um tipo por variável. Um nome que ora é inteiro, ora é texto, sai do código de máquina.
- Junte texto com `join("", partes)`, e não com `+` dentro do laço.
- Para saber se algo existe, use vault, e não `x in lista` dentro de laço.
- Conta pesada em paralelo: `Arcane.Concurrent.map_processos`.

Medir antes de mexer:

| Comando | Responde |
|---|---|
| `aft profile arquivo.aft` | qual ação gasta o tempo |
| `aft big-o arquivo.aft` | a ordem de crescimento de cada ação |
| `Arcane.Bench` | qual das duas versões é mais rápida |

`AFT_MOTOR=0` desliga o motor nativo e `AFT_JIT=0` desliga só o código de máquina: servem para comparar.
