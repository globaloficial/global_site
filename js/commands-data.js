const PERMISSION = "Gerenciar Canais";

const COMMAND_GROUPS = [
  {
    id: "conexao",
    title: "Conexão",
    text: "Controle como o seu servidor participa do chat global.",
    commands: [
      {
        name: "conectar",
        aliases: ["connect"],
        permission: PERMISSION,
        description: "Define o canal atual como a conexão do chat global. Canais 18+ não podem ser conectados.",
        variables: [],
        examples: [{ args: "", note: "Use no canal que vai receber o chat global." }]
      },
      {
        name: "desconectar",
        permission: PERMISSION,
        description: "Remove a conexão deste canal, seja ela global ou uma ponte.",
        variables: [],
        examples: [{ args: "", note: "Use no canal que está conectado." }]
      },
      {
        name: "pausar",
        permission: PERMISSION,
        description: "Pausa o chat global neste servidor. As mensagens deixam de chegar e de sair, sem desconectar o canal.",
        variables: [],
        examples: [{ args: "", note: "Para voltar depois, use retomar." }]
      },
      {
        name: "retomar",
        permission: PERMISSION,
        description: "Retoma o chat global neste servidor depois de uma pausa.",
        variables: [],
        examples: [{ args: "", note: "Só funciona se a conexão estiver pausada." }]
      },
      {
        name: "atualizar",
        aliases: ["refresh", "tentar"],
        platforms: ["fluxer", "discord"],
        permission: PERMISSION,
        description: "Tenta criar o webhook de novo neste canal, sem esperar a pausa de 1 hora. Se funcionar, as mensagens voltam na hora. Funciona na Conexão Global e na Conexão Privada, no Fluxer e no Discord, e também como /atualizar.",
        variables: [],
        examples: [{ args: "", note: "Use depois de dar a permissão Gerenciar Webhooks ao Global. Se ainda faltar, ele avisa. Em servidores no modo embed não é preciso. Espere 5 segundos entre uma tentativa e outra." }]
      },
      {
        name: "config",
        aliases: [],
        permission: PERMISSION,
        description: "Abre o painel de configurações da conexão global ou da ponte.",
        variables: [],
        examples: [{ args: "", note: "No painel, escolha o modo de envio e quais informações aparecem nas mensagens." }]
      },
      {
        name: "automod",
        aliases: ["moderacao"],
        permission: PERMISSION,
        description: "Abre o painel de filtros do servidor.",
        variables: [],
        examples: [{ args: "", note: "Ative ou desative os filtros de links e palavrões no painel." }]
      },
      {
        name: "ponte",
        aliases: ["bridge", "pontes"],
        permission: PERMISSION,
        description: "Cria e gerencia pontes: conexões privadas entre canais escolhidos, separadas do chat global.",
        variables: [
          { name: "criar", values: "[nome]", text: "Cria uma ponte com o canal atual e gera um código de convite." },
          { name: "entrar", values: "<código>", text: "Entra em uma ponte com o código recebido." },
          { name: "listar", values: "", text: "Lista as pontes do servidor." },
          { name: "sair", values: "", text: "Tira o canal atual da ponte." },
          { name: "remover", values: "<código> <id do servidor>", text: "Remove outro servidor da ponte." },
          { name: "encerrar", values: "<código>", text: "Encerra a ponte para todos." }
        ],
        examples: [
          { args: "", note: "Abre o painel de pontes." },
          { args: "criar Amigos", note: "Cria uma ponte chamada Amigos." },
          { args: "entrar K7QM-4X2P", note: "Entra em uma ponte com o código." },
          { args: "listar", note: "Mostra as pontes do servidor." }
        ]
      }
    ]
  },
  {
    id: "geral",
    title: "Geral",
    text: "Perfil, badges, denúncias e informações do bot.",
    commands: [
      {
        name: "verreacao",
        aliases: ["verreação", "reacao", "reação", "inforeacao", "inforeação"],
        description: "Mostra quem reagiu à mensagem do Global que você respondeu, com o emoji e o perfil de cada pessoa, no Fluxer, no Discord e no Stoat. No Discord, funciona só escrito, não como /.",
        variables: [
          { name: "ver", values: "ver", text: "Palavra opcional, não muda o resultado.", optional: true }
        ],
        examples: [
          { args: "", note: "Responda a mensagem do Global com o comando." },
          { args: "ver", note: "Mesmo resultado, com a palavra ver." }
        ]
      },
      {
        name: "enquete",
        aliases: ["poll"],
        description: "Cria uma enquete e envia para todos os servidores conectados ao Global (ou só para a ponte, se usada em uma ponte). O Global faz 4 perguntas no chat: o título, se aceita mais de uma opção, de 2 a 5 opções e quando termina, de 1 minuto a 7 dias. Durante as perguntas só as suas respostas são lidas e elas não vão para o chat global. No Fluxer e no Stoat vote reagindo nas letras, no Discord clique nos botões. Reaja ou clique em 👥 para ver quem votou, uma vez por minuto. Quando o tempo acaba, o Global envia o resultado com as opções mais votadas. Cada pessoa pode ter uma enquete por vez. No Discord, funciona só escrito, não como /.",
        variables: [],
        examples: [
          { args: "", note: "O Global pergunta o título, se aceita mais de uma opção, as opções e a duração." },
          { args: "", note: "Escreva cancelar em qualquer pergunta para sair. Opções em lista ou separadas por vírgula. Duração: 10 minutos, 1 hora ou 1 dia." }
        ]
      },
      {
        name: "perfil",
        aliases: ["profile"],
        description: "Mostra o card de perfil, com as suas badges. Há um intervalo de 5 segundos entre usos.",
        variables: [
          { name: "usuário", values: "@menção | ID", text: "Quem terá o perfil mostrado. Sem variável, mostra o seu.", optional: true }
        ],
        examples: [
          { args: "", note: "Mostra o seu perfil." },
          { args: "@usuário", note: "Mostra o perfil de outra pessoa." }
        ]
      },
      {
        name: "destacar",
        aliases: ["selecionar"],
        description: "Escolhe a badge em destaque no seu perfil e na cor das suas mensagens.",
        variables: [
          { name: "badge", values: "conversador | desenvolvedor | parceiro | staff | verificado | contribuidor | otobank | nenhuma", text: "Nome da badge que você já ganhou. Use nenhuma para tirar o destaque.", optional: true }
        ],
        examples: [
          { args: "", note: "Lista as suas badges." },
          { args: "conversador", note: "Destaca a badge Conversador." },
          { args: "nenhuma", note: "Remove o destaque." }
        ]
      },
      {
        name: "report",
        aliases: ["denunciar"],
        platforms: ["fluxer", "stoat"],
        description: "Denuncia uma mensagem do chat global. Responda à mensagem com o comando, e a denúncia é revisada por uma pessoa. Há um intervalo de 30 segundos entre usos.",
        variables: [
          { name: "motivo", values: "texto livre, até 300 caracteres", text: "Por que a mensagem está sendo denunciada.", optional: true }
        ],
        examples: [{ args: "spam", note: "Responda à mensagem denunciada com o comando." }]
      },
      {
        name: "botinfo",
        aliases: ["global"],
        description: "Mostra as informações principais do Global: prefixo, contribuidores, estatísticas e dados técnicos.",
        variables: [],
        examples: [{ args: "", note: "" }]
      },
      {
        name: "ping",
        description: "Mostra a latência da API e do gateway, e o risco de rate limit.",
        variables: [],
        examples: [{ args: "", note: "" }]
      },
      {
        name: "ajuda",
        aliases: ["help", "comandos"],
        description: "Apresenta o Global e os links principais: site, políticas de privacidade e esta página de comandos.",
        variables: [],
        examples: [{ args: "", note: "" }]
      }
    ]
  }
];

const PLATFORMS = {
  fluxer: {
    label: "Fluxer",
    prefix: "g.",
    note: "No Fluxer, os comandos começam com o prefixo g. e as variáveis vêm logo depois do nome."
  },
  discord: {
    label: "Discord",
    prefix: "/",
    note: "No Discord, use a barra para escolher o comando e as opções disponíveis."
  },
  stoat: {
    label: "Stoat",
    prefix: "g.",
    note: "No Stoat, os comandos começam com o prefixo g. e as variáveis vêm logo depois do nome. Os painéis do config e do automod funcionam por reação, e o atualizar não existe por lá."
  }
};
