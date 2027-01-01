# Atualizar a linguagem e o projeto

    aft --version
    aft atualizar --check      # diz o que faria
    aft atualizar              # pelo mesmo caminho da instalação
    aft atualizar 2.3.0 --voltar

Depois, no projeto: `aft check .`, `aft test` e `aft guia --instalar`, que renova a skill com o manual da versão nova.

- `aft use 2.4.0` fixa a versão do projeto. `aft upgrade` instala outra ao lado da atual, e `aft versions` mostra quais há.
- Entre versões 2.x o programa que funcionava continua funcionando. Na sua biblioteca, marque o que vai sair com `Arcane.Evolucao`; com `AFT_OBSOLETOS=erro`, o uso reprova o CI. `aft abi` diz se a versão nova quebra a anterior.
- Arquivo antigo da época do nome anterior não abre: troque a extensão por `.aft` e o nome do comando por `aft`.
- O que mudou em cada versão: https://aft-lang.com.br/docs/versoes
