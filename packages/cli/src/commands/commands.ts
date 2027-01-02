import { Argument, Flag, GlobalFlag } from "effect/cli"
import { Schema } from "effect"
import { CliFlag } from "../framework/flag"
import { Spec } from "../framework/spec"
import { inferServerURL, parseServerURL } from "../services/service-urls"
import { Updater } from "../services/updater"

export const PrintLogs = GlobalFlag.Setting("print-logs")({
  flag: Flag.Boolean("print-logs").pipe(
    Flag.withDescription("Mostra os registros no stderr (os do servidor exigem --standalone)"),
    Flag.withDefault(false),
  ),
})

export const Standalone = GlobalFlag.Setting("standalone")({
  flag: Flag.Boolean("standalone").pipe(
    Flag.withDescription("Usa um servidor só para esta execução, em vez do serviço em segundo plano"),
    Flag.withDefault(false),
  ),
})

export const Server = GlobalFlag.Setting("server")({
  flag: Flag.String("server").pipe(
    Flag.withDescription("Conecta a um servidor pela URL, em vez do serviço em segundo plano"),
    Flag.mapTryCatch(inferServerURL, () => "Expected an http(s) server URL or a host such as example.com"),
    Flag.optional,
  ),
})

const ServerFlags = [Standalone, Server] as const

declare const OPENCODE_CLI_NAME: string | undefined

const ServerParams = {
  standalone: Standalone.flag,
  server: Server.flag,
}

const serverURLFlag = (description: string) =>
  Flag.String("url").pipe(
    Flag.withDescription(description),
    Flag.mapTryCatch(
      parseServerURL,
      () => "Expected an HTTP(S) server URL without credentials, query parameters, or a fragment",
    ),
    Flag.optional,
  )

const PermissionParams = {
  auto: Flag.Boolean("auto").pipe(
    Flag.withDescription("Aprova sozinho as permissões que não foram negadas"),
    Flag.withDefault(false),
  ),
  yolo: Flag.Boolean("yolo").pipe(Flag.withDefault(false), Flag.withHidden),
  dangerouslySkipPermissions: Flag.Boolean("dangerously-skip-permissions").pipe(
    Flag.withDefault(false),
    Flag.withHidden,
  ),
}

const LoginParams = {
  target: Argument.String("target").pipe(
    Argument.withDescription("ID, nome ou URL conhecida da integração"),
    Argument.optional,
  ),
  method: Flag.String("method").pipe(Flag.withDescription("ID do método de autenticação"), Flag.optional),
  answer: Flag.String("answer").pipe(
    Flag.withDescription("Resposta do formulário do provedor (chave=valor; repita para vários campos)"),
    Flag.atMost(100),
  ),
}

const Root = Spec.make(typeof OPENCODE_CLI_NAME === "string" ? OPENCODE_CLI_NAME : "ttyai", {
  description: "ttyai, agente de IA para o terminal",
  params: {
    ...ServerParams,
    ...PermissionParams,
    directory: Argument.String("directory").pipe(
      Argument.withDescription("Pasta em que o ttyai começa"),
      Argument.optional,
    ),
    continue: Flag.Boolean("continue").pipe(
      Flag.withAlias("c"),
      Flag.withDescription("Continua a última sessão"),
      Flag.withDefault(false),
    ),
    session: Flag.String("session").pipe(
      Flag.withAlias("s"),
      Flag.withDescription("ID da sessão para continuar, ou para criar se não existir"),
      Flag.optional,
    ),
    prompt: Flag.String("prompt").pipe(Flag.withAlias("p"), Flag.withDescription("Pedido inicial"), Flag.optional),
  },
  commands: [
    Spec.make("upgrade", {
      description: "Atualiza o ttyai para a versão mais nova ou para uma específica",
      aliases: ["update", "atualizar"],
      params: {
        target: Argument.String("target").pipe(
          Argument.withDescription("Versão desejada (com ou sem o v na frente)"),
          Argument.optional,
        ),
        method: Flag.Literals("method", Updater.methods).pipe(
          Flag.withAlias("m"),
          Flag.withDescription("Método de instalação a usar"),
          Flag.optional,
        ),
        check: Flag.Boolean("check").pipe(
          Flag.withDescription("Só diz se há versão nova, sem instalar"),
          Flag.withDefault(false),
        ),
      },
    }),
    Spec.make("local", { description: "Modelos que rodam neste computador, sem chave (ttyai local ajuda)" }),
    Spec.make("saude", { description: "Examina a instalação e diz o que fazer em cada problema (--json)", aliases: ["doctor"] }),
    Spec.make("novidades", { description: "Mostra o que mudou nesta versão (--todas)" }),
    Spec.make("efeitos", { description: "Troca o desenho da tela inicial: chuva, estrelas, brasas, ondas ou nenhum" }),
    Spec.make("uninstall", {
      description: "Remove o ttyai e mantém sessões, configuração e estado",
      params: {
        dryRun: Flag.Boolean("dry-run").pipe(
          Flag.withDescription("Mostra o que seria removido, sem remover"),
          Flag.withDefault(false),
        ),
        force: Flag.Boolean("force").pipe(
          Flag.withAlias("f"),
          Flag.withDescription("Pula as confirmações"),
          Flag.withDefault(false),
        ),
      },
    }),
    Spec.make("acp", {
      description: "Inicia um servidor do Agent Client Protocol",
      params: {
        login: Flag.Boolean("login").pipe(
          Flag.withDescription("Roda o login em vez de iniciar o servidor"),
          Flag.withDefault(false),
        ),
      },
    }),
    Spec.make("api", {
      description: "Faz um pedido ao servidor que está rodando",
      globalFlags: ServerFlags,
      params: {
        request: Argument.String("operation | method path").pipe(
          Argument.withDescription("ID da operação OpenAPI, ou método HTTP seguido do caminho"),
          Argument.variadic({ min: 1, max: 2 }),
        ),
        data: Flag.String("data").pipe(Flag.withAlias("d"), Flag.withDescription("Corpo do pedido"), Flag.optional),
        header: Flag.String("header").pipe(
          Flag.withAlias("H"),
          Flag.withDescription("Cabeçalho no formato nome:valor"),
          Flag.atMost(100),
        ),
        param: Flag.KeyValuePair("param").pipe(Flag.withDescription("Parâmetro de caminho ou de consulta da OpenAPI"), Flag.optional),
      },
    }),
    Spec.make("debug", {
      description: "Ferramentas de diagnóstico",
      commands: [
        Spec.make("agents", { description: "Lista todos os agentes", globalFlags: ServerFlags }),
        Spec.make("config", { description: "Lista de onde vem a configuração", globalFlags: ServerFlags }),
        Spec.make("heap-dump", {
          description: "Grava uma foto da memória do servidor e mostra o caminho",
          globalFlags: [Server],
          params: {
            directory: Flag.String("directory").pipe(
              Flag.withDescription("Pasta onde gravar a foto, em vez da pasta de registros do servidor"),
              Flag.optional,
            ),
          },
        }),
        Spec.make("paths", {
          description: "Mostra as pastas globais (data, config, cache, state)",
          params: {
            name: Argument.Literals("name", [
              "db",
              "home",
              "data",
              "config",
              "cache",
              "state",
              "tmp",
              "bin",
              "log",
              "repos",
            ]).pipe(
              Argument.withDescription(
                "Mostra só um caminho: db, home, data, config, cache, state, tmp, bin, log, repos",
              ),
              Argument.optional,
            ),
          },
        }),
      ],
    }),
    Spec.make("auth", {
      description: "gerencia integrações e credenciais",
      globalFlags: ServerFlags,
      commands: [
        Spec.make("list", {
          description: "lista integrações e credenciais",
          params: {
            format: Flag.Literals("format", ["default", "json"]).pipe(
              Flag.withDescription("Formato da saída"),
              Flag.withDefault("default"),
            ),
          },
        }),
        Spec.make("login", {
          description: "conecta uma integração",
          params: LoginParams,
        }),
        Spec.make("logout", {
          description: "sai de uma conta guardada",
          params: {
            target: Argument.String("target").pipe(
              Argument.withDescription("ID ou nome da integração"),
              Argument.optional,
            ),
            credential: Argument.String("credential").pipe(
              Argument.withDescription("ID ou rótulo da credencial (sem ele, abre a escolha de conta)"),
              Argument.optional,
            ),
          },
        }),
        Spec.make("export", {
          description: "mostra as credenciais guardadas, com os segredos, em JSON",
          params: {
            target: Argument.String("target").pipe(
              Argument.withDescription("ID ou nome da integração (sem ele, exporta todas)"),
              Argument.optional,
            ),
          },
        }),
        Spec.make("import", {
          description: "importa credenciais exportadas por auth export",
          params: {
            file: Argument.String("file").pipe(
              Argument.withDescription("Arquivo JSON a importar (sem ele, lê da entrada padrão)"),
              Argument.optional,
            ),
          },
        }),
        Spec.make("switch", {
          description: "troca a conta ativa de uma integração",
          params: {
            target: Argument.String("target").pipe(
              Argument.withDescription("ID ou nome da integração"),
              Argument.optional,
            ),
            credential: Argument.String("credential").pipe(
              Argument.withDescription("ID ou rótulo da credencial (sem ele, abre a escolha de conta)"),
              Argument.optional,
            ),
          },
        }),
      ],
    }),
    Spec.make("login", {
      description: "Conecta uma integração (o mesmo que auth login)",
      hidden: true,
      globalFlags: ServerFlags,
      params: LoginParams,
    }),
    Spec.make("mcp", {
      description: "Gerencia servidores MCP (Model Context Protocol)",
      commands: [
        Spec.make("list", {
          description: "Lista os servidores MCP configurados e a situação de cada um",
          globalFlags: ServerFlags,
        }),
        Spec.make("add", {
          description: "Adiciona um servidor MCP à configuração",
          params: {
            name: Argument.String("name").pipe(Argument.withDescription("Nome do servidor MCP")),
            command: Argument.String("command").pipe(
              Argument.withDescription("Comando e argumentos de um servidor local, depois de --"),
              Argument.variadic({ min: 0 }),
            ),
            url: Flag.String("url").pipe(Flag.withDescription("URL de um servidor MCP remoto"), Flag.optional),
            header: Flag.KeyValuePair("header").pipe(
              Flag.withDescription("Cabeçalho HTTP de um servidor remoto, como nome=valor"),
              Flag.optional,
            ),
            env: Flag.KeyValuePair("env").pipe(
              Flag.withDescription("Variável de ambiente de um servidor local, como nome=valor"),
              Flag.optional,
            ),
            global: Flag.Boolean("global").pipe(
              Flag.withDescription("Grava na configuração global em vez da do projeto"),
              Flag.withDefault(false),
            ),
          },
        }),
        Spec.make("auth", {
          description: "Entra em um servidor MCP remoto que usa OAuth",
          globalFlags: ServerFlags,
          params: {
            name: Argument.String("name").pipe(Argument.withDescription("Nome do servidor MCP"), Argument.optional),
          },
        }),
        Spec.make("logout", {
          description: "Apaga as credenciais OAuth guardadas de um servidor MCP",
          globalFlags: ServerFlags,
          params: { name: Argument.String("name").pipe(Argument.withDescription("Nome do servidor MCP")) },
        }),
      ],
    }),
    Spec.make("plugin", {
      description: "Gerencia plugins",
      commands: [
        Spec.make("list", {
          description: "Lista os plugins",
          globalFlags: ServerFlags,
          params: {
            builtin: Flag.Boolean("builtin").pipe(
              Flag.withDescription("Inclui os plugins que já vêm no servidor"),
              Flag.withDefault(false),
            ),
          },
        }),
        Spec.make("add", {
          description: "Instala um plugin e adiciona à configuração global",
          params: {
            package: Argument.String("package").pipe(Argument.withDescription("pacote do npm ou endereço Git")),
          },
        }),
        Spec.make("check", {
          description: "Procura atualizações dos plugins",
          globalFlags: ServerFlags,
          params: {
            target: Argument.String("target").pipe(
              Argument.withDescription("Pacote configurado"),
              Argument.optional,
            ),
          },
        }),
        Spec.make("update", {
          description: "Atualiza os plugins",
          globalFlags: ServerFlags,
          params: {
            target: Argument.String("target").pipe(
              Argument.withDescription("Pacote configurado; sem ele, atualiza todos os que estiverem velhos"),
              Argument.optional,
            ),
          },
        }),
        Spec.make("remove", {
          description: "Remove um plugin da configuração global",
          params: {
            package: Argument.String("package").pipe(Argument.withDescription("pacote configurado")),
          },
        }),
      ],
    }),
    Spec.make("models", {
      description: "Lista todos os modelos disponíveis",
      globalFlags: ServerFlags,
    }),
    Spec.make("stats", {
      description: "Mostra estatísticas de uso prontas para compartilhar",
      globalFlags: ServerFlags,
      params: {
        days: Flag.Int("days").pipe(
          Flag.withSchema(Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))),
          Flag.withDescription("Mostra os últimos N dias; 0 é só hoje"),
          Flag.optional,
        ),
        year: Flag.Int("year").pipe(
          Flag.withSchema(Schema.Int.check(Schema.isBetween({ minimum: 1970, maximum: 9_999 }))),
          Flag.withDescription("Mostra um ano do calendário"),
          Flag.optional,
        ),
        all: Flag.Boolean("all").pipe(Flag.withDescription("Mostra desde o começo"), Flag.withDefault(false)),
        project: Flag.String("project").pipe(
          Flag.withDescription("Filtra pelo ID do projeto, ou use \".\" para o projeto atual"),
          Flag.optional,
        ),
        models: Flag.Boolean("models").pipe(Flag.withDescription("Mostra o uso por modelo"), Flag.withDefault(false)),
        tools: Flag.Boolean("tools").pipe(Flag.withDescription("Mostra a confiabilidade das ferramentas"), Flag.withDefault(false)),
        cost: Flag.Boolean("cost").pipe(Flag.withDescription("Mostra custo e tokens"), Flag.withDefault(false)),
        full: Flag.Boolean("full").pipe(Flag.withDescription("Mostra todas as seções"), Flag.withDefault(false)),
        limit: Flag.Int("limit").pipe(
          Flag.withSchema(Schema.Int.check(Schema.isGreaterThanOrEqualTo(1))),
          Flag.withDescription("Linhas em cada seção detalhada"),
          Flag.withDefault(5),
        ),
        json: Flag.Boolean("json").pipe(Flag.withDescription("Mostra as estatísticas em JSON"), Flag.withDefault(false)),
      },
    }),
    Spec.make("mini", {
      description: "Abre a interface mínima",
      globalFlags: ServerFlags,
      params: {
        continue: Flag.Boolean("continue").pipe(
          Flag.withAlias("c"),
          Flag.withDescription("Continua a última sessão"),
          Flag.withDefault(false),
        ),
        session: Flag.String("session").pipe(
          Flag.withAlias("s"),
          Flag.withDescription("ID da sessão para continuar, ou para criar se não existir"),
          Flag.optional,
        ),
        fork: Flag.Boolean("fork").pipe(
          Flag.withDescription("Bifurca a sessão ao continuar"),
          Flag.withDefault(false),
        ),
        replay: Flag.Boolean("replay").pipe(
          Flag.withDescription("Recupera o histórico ao retomar e redimensionar (desligue com --no-replay)"),
          Flag.optional,
        ),
        replayLimit: Flag.Int("replay-limit").pipe(
          Flag.withDescription("Limita às N mensagens mais novas (padrão: 200)"),
          Flag.optional,
        ),
        model: Flag.String("model").pipe(
          Flag.withAlias("m"),
          Flag.withDescription("Modelo, no formato provedor/modelo"),
          Flag.optional,
        ),
        agent: Flag.String("agent").pipe(Flag.withDescription("Agente a usar"), Flag.optional),
        prompt: Flag.String("prompt").pipe(Flag.withAlias("p"), Flag.withDescription("Pedido inicial"), Flag.optional),
        demo: Flag.Boolean("demo").pipe(Flag.withDefault(false), Flag.withHidden),
      },
    }),
    Spec.make("run", {
      description: "Roda o ttyai com uma mensagem",
      globalFlags: ServerFlags,
      params: {
        message: Argument.String("message").pipe(
          Argument.withDescription("Mensagem a enviar"),
          Argument.variadic({ min: 0 }),
        ),
        continue: Flag.Boolean("continue").pipe(
          Flag.withAlias("c"),
          Flag.withDescription("Continua a última sessão"),
          Flag.withDefault(false),
        ),
        session: Flag.String("session").pipe(
          Flag.withAlias("s"),
          Flag.withDescription("ID da sessão para continuar, ou para criar se não existir"),
          Flag.optional,
        ),
        fork: Flag.Boolean("fork").pipe(
          Flag.withDescription("Bifurca a sessão antes de continuar"),
          Flag.withDefault(false),
        ),
        worktree: CliFlag.optionalValue("worktree", "name").pipe(
          Flag.withAlias("w"),
          Flag.withDescription("Começa uma sessão numa worktree nova do Git, com este nome se quiser"),
        ),
        model: Flag.String("model").pipe(
          Flag.withAlias("m"),
          Flag.withDescription("Modelo, no formato provedor/modelo#variante"),
          Flag.optional,
        ),
        agent: Flag.String("agent").pipe(Flag.withDescription("Agente a usar"), Flag.optional),
        format: Flag.Literals("format", ["default", "json"]).pipe(
          Flag.withDescription("Formato da saída"),
          Flag.withDefault("default"),
        ),
        file: Flag.String("file").pipe(
          Flag.withAlias("f"),
          Flag.withDescription("Arquivo para anexar à mensagem"),
          Flag.atMost(100),
        ),
        title: Flag.String("title").pipe(Flag.withDescription("Título da sessão"), Flag.optional),
        archived: Flag.Boolean("archived").pipe(
          Flag.withDescription(
            "Cria a sessão já arquivada, fora das listas (bom para scripts e CI)",
          ),
          Flag.withDefault(false),
        ),
        thinking: Flag.Boolean("thinking").pipe(Flag.withDescription("Mostra o raciocínio"), Flag.withDefault(false)),
        ...PermissionParams,
      },
    }),
    Spec.make("session", {
      description: "Gerencia sessões",
      globalFlags: ServerFlags,
      commands: [
        Spec.make("list", {
          description: "Lista as sessões do projeto atual, da mais nova para a mais velha",
          params: {
            maxCount: Flag.Int("max-count").pipe(
              Flag.withAlias("n"),
              Flag.withSchema(Schema.Int.check(Schema.isGreaterThanOrEqualTo(1))),
              Flag.withDescription("Limita às N sessões mais recentes (padrão: 100)"),
              Flag.optional,
            ),
            format: Flag.Literals("format", ["table", "json"]).pipe(
              Flag.withDescription("Formato da saída"),
              Flag.withDefault("table"),
            ),
          },
        }),
        Spec.make("delete", {
          description: "Apaga uma sessão e as sessões filhas",
          params: {
            sessionID: Argument.String("sessionID").pipe(Argument.withDescription("ID da sessão a apagar")),
          },
        }),
        Spec.make("export", {
          description: "Exporta uma sessão em JSON",
          params: {
            session: Argument.String("session").pipe(
              Argument.withDescription("ID da sessão a exportar"),
              Argument.optional,
            ),
            sanitize: Flag.Boolean("sanitize").pipe(
              Flag.withDescription("Esconde dados sensíveis da conversa e dos arquivos"),
              Flag.withDefault(false),
            ),
          },
        }),
        Spec.make("import", {
          description: "Importa uma sessão de um arquivo JSON ou de uma URL",
          params: {
            file: Argument.String("file").pipe(Argument.withDescription("Arquivo JSON ou URL")),
            directory: Flag.String("directory").pipe(
              Flag.withDescription("Pasta em que a sessão será importada"),
              Flag.optional,
            ),
          },
        }),
      ],
    }),
    Spec.make("service", {
      description: "Gerencia o servidor em segundo plano",
      commands: [
        Spec.make("start", { description: "Inicia o servidor em segundo plano" }),
        Spec.make("restart", { description: "Reinicia o servidor em segundo plano" }),
        Spec.make("status", { description: "Mostra a situação do servidor" }),
        Spec.make("stop", { description: "Para o servidor em segundo plano" }),
        Spec.make("get", {
          description: "Mostra a configuração do serviço",
          params: {
            key: Argument.String("key").pipe(Argument.withDescription("Ajuste do serviço, ou env"), Argument.optional),
            name: Argument.String("name").pipe(
              Argument.withDescription("Nome da variável de ambiente"),
              Argument.optional,
            ),
          },
        }),
        Spec.make("set", {
          description: "Muda a configuração do serviço",
          params: {
            key: Argument.String("key").pipe(Argument.withDescription("Ajuste do serviço, ou env")),
            value: Argument.String("value").pipe(
              Argument.withDescription("Valor do ajuste ou nome da variável"),
            ),
            nestedValue: Argument.String("env-value").pipe(
              Argument.withDescription("Valor da variável de ambiente"),
              Argument.optional,
            ),
          },
        }),
        Spec.make("unset", {
          description: "Desfaz um ajuste do serviço",
          params: {
            key: Argument.String("key").pipe(Argument.withDescription("Ajuste do serviço, ou env")),
            name: Argument.String("name").pipe(
              Argument.withDescription("Nome da variável de ambiente"),
              Argument.optional,
            ),
          },
        }),
      ],
    }),
    Spec.make("reload", {
      description: "Recarrega a configuração",
      globalFlags: ServerFlags,
    }),
    Spec.make("machine", {
      description: "Gerencia máquinas remotas",
      globalFlags: ServerFlags,
      commands: [
        Spec.make("add", {
          description: "Adiciona uma máquina e mostra um código de entrada de uso único",
          params: {
            name: Argument.String("name").pipe(Argument.withDescription("Nome da máquina")),
            url: serverURLFlag("Use an external HTTP(S) server URL in the join string"),
            replace: Flag.Boolean("replace").pipe(
              Flag.withDescription("Troca a chave de uma máquina já pareada"),
              Flag.withDefault(false),
            ),
          },
        }),
        Spec.make("list", {
          description: "Lista as máquinas",
        }),
        Spec.make("remove", {
          description: "Remove uma máquina",
          params: {
            name: Argument.String("name").pipe(Argument.withDescription("Nome da máquina")),
          },
        }),
        Spec.make("update", {
          description: "Atualiza o agente de uma máquina",
          params: {
            name: Argument.String("name").pipe(Argument.withDescription("Nome da máquina"), Argument.optional),
            all: Flag.Boolean("all").pipe(Flag.withDescription("Atualiza todas as máquinas ligadas"), Flag.withDefault(false)),
            to: Flag.String("to").pipe(
              Flag.withDescription(
                "Versão desejada, como 0.2.0 (padrão: a que este servidor recomenda)",
              ),
              Flag.optional,
            ),
            force: Flag.Boolean("force").pipe(
              Flag.withDescription("Interrompe comandos e portas abertas em vez de esperar"),
              Flag.withDefault(false),
            ),
            wait: Flag.Boolean("wait").pipe(
              Flag.withDescription("Espera cada máquina voltar na versão nova"),
              Flag.withDefault(false),
            ),
          },
        }),
      ],
    }),
    Spec.make("pair", {
      description: "Mostra links de uso único para conectar um navegador ou aplicativo",
      params: {
        url: serverURLFlag("Use an external HTTP(S) server URL in pairing links"),
        remote: Flag.Boolean("remote").pipe(
          Flag.withDescription(
            "Pareia pelo endereço remoto do OpenTunnel e liga o acesso remoto se preciso (expõe o servidor à internet)",
          ),
          Flag.withDefault(false),
        ),
        yes: Flag.Boolean("yes").pipe(
          Flag.withAlias("y"),
          Flag.withDescription(
            "Aceita expor o servidor à internet quando --remote liga o acesso pela primeira vez (obrigatório sem terminal interativo)",
          ),
          Flag.withDefault(false),
        ),
      },
    }),
    Spec.make("serve", {
      description: "Inicia a API v2 e o servidor web",
      params: {
        hostname: Flag.String("hostname").pipe(Flag.optional),
        port: Flag.Int("port").pipe(
          Flag.withSchema(Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 65_535 }))),
          Flag.optional,
        ),
        cors: Flag.String("cors").pipe(
          Flag.withSchema(Schema.NonEmptyString),
          Flag.withDescription("Origem CORS extra permitida (repita para várias)"),
          Flag.atLeast(0),
        ),
        service: Flag.Boolean("service").pipe(Flag.withDefault(false)),
        stdio: Flag.Boolean("stdio").pipe(Flag.withDefault(false)),
      },
    }),
  ],
})

export const Commands = Root
