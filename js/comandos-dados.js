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
        permission: PERMISSION,
        description: "Verifica ou recria o webhook do canal no Fluxer, Discord e Stoat.",
        variables: [],
        examples: [{ args: "", note: "Use depois de dar a permissão Gerenciar Webhooks ao Global. Se ainda faltar, ele avisa. Em servidores no modo embed não é preciso. Espere 5 segundos entre uma tentativa e outra." }]
      },
      {
        name: "config",
        aliases: ["configurar", "configurações"],
        permission: PERMISSION,
        description: "Mostra o estado da conexão, do webhook e dos filtros, e ajusta como as mensagens aparecem no seu servidor.",
        variables: [
          { name: "modo", values: "embed | webhook", text: "Como as mensagens chegam ao canal. O webhook deixa a conversa mais natural e exige a permissão Gerenciar Webhooks." },
          { name: "servidor", values: "mostrar | ocultar", text: "Mostra ou oculta o nome do servidor nas mensagens enviadas daqui." },
          { name: "perfil", values: "mostrar | ocultar", text: "Mostra ou oculta o link do perfil nas mensagens enviadas daqui." },
          { name: "recebidas", values: "mostrar | ocultar", text: "Mostra ou oculta o nome do servidor e o link do perfil nas mensagens que chegam no seu canal, para deixar cada mensagem mais limpa." }
        ],
        examples: [
          { args: "", note: "Mostra o estado atual." },
          { args: "modo webhook", note: "Troca o modo de mensagens para webhook." },
          { args: "servidor ocultar", note: "Esconde o nome do servidor." },
          { args: "perfil mostrar", note: "Exibe o link do perfil." },
          { args: "recebidas ocultar", note: "Esconde a info dos outros servidores nas mensagens que chegam aqui." }
        ]
      },
      {
        name: "automod",
        aliases: ["moderacao"],
        permission: PERMISSION,
        description: "Escolhe se o servidor filtra palavrões e links. Sem variáveis, abre o painel de configuração.",
        variables: [
          { name: "filtro", values: "palavroes | links", text: "Qual filtro será alterado." },
          { name: "estado", values: "on | off", text: "Liga ou desliga o filtro. Por padrão os dois ficam liberados." }
        ],
        examples: [
          { args: "", note: "Abre o painel do automod." },
          { args: "palavroes on", note: "Passa a filtrar palavrões." },
          { args: "links off", note: "Libera os links." }
        ]
      },
      {
        name: "ponte",
        aliases: ["bridge", "pontes"],
        permission: PERMISSION,
        description: "Cria e gerencia pontes: conexões privadas entre canais escolhidos, separadas do chat global.",
        variables: [
          { name: "ajuda", values: "", text: "Mostra os comandos das pontes e como usá-los." },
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
        description: "Cria uma votação no chat global ou na ponte atual. Escolha o título, se aceita vários votos, de 2 a 5 opções e uma duração de 1 minuto a 7 dias. Vote pelas reações no Fluxer e no Stoat ou pelos botões no Discord. Você pode ter várias enquetes abertas ao mesmo tempo.",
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
        name: "report",
        aliases: ["denunciar"],
        description: "Denuncia uma mensagem do chat global. Responda à mensagem com o comando, e a denúncia é revisada por uma pessoa. Há um intervalo de 30 segundos entre usos.",
        variables: [
          { name: "motivo", values: "texto livre, até 300 caracteres", text: "Por que a mensagem está sendo denunciada.", optional: true }
        ],
        examples: [{ args: "spam", note: "Responda à mensagem denunciada com o comando." }]
      },
      {
        name: "call",
        description: "Conecta o canal de voz em que você está a outros servidores.",
        variables: [{ name: "ação", values: "iniciar | entrar | ajuda", text: "Crie uma sala ou entre com o código do painel." }],
        examples: [{ args: "iniciar", note: "Entre no canal de voz primeiro." }, { args: "entrar ABCD-1234", note: "Use o código da outra sala." }]
      },
      {
        name: "painel",
        description: "Mostra a chamada atual. O dono pode pausar, ajustar volumes e gerenciar servidores.",
        variables: [],
        examples: [{ args: "", note: "Use enquanto estiver no canal de voz conectado." }]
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
        description: "Mostra a latência do Global e da API em milissegundos.",
        variables: [],
        examples: [{ args: "", note: "" }]
      },
      {
        name: "ajuda",
        aliases: ["help", "comandos"],
        description: "Mostra os comandos básicos e o link para a lista completa.",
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
    note: "Use / ou g. no Discord. Para denunciar, criar enquetes e consultar reações, use g.report, g.enquete e g.verreacao."
  },
  stoat: {
    label: "Stoat",
    prefix: "g.",
    note: "No Stoat, os comandos começam com o prefixo g. e as variáveis vêm logo depois do nome. Os painéis do config e do automod funcionam por reação. Use g.vincular na conversa privada com o Global para entrar no site."
  }
};
