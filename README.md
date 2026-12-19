<div align="center">

<a href="https://globalbot.site"><img src="assets/readme/site/capa.png" alt="Global no computador, notebook, celular e tablet" width="860"></a>

<br>
<br>

[![Site](https://img.shields.io/badge/site-globalbot.site-0330ef?style=flat-square&labelColor=0B0B0B)](https://globalbot.site)
[![Bot](https://img.shields.io/badge/bot-globaloficial%2Fglobal-0330ef?style=flat-square&labelColor=0B0B0B&logo=github)](https://github.com/globaloficial/global)
[![Vercel](https://img.shields.io/badge/Vercel-hospedagem-0330ef?style=flat-square&labelColor=0B0B0B&logo=vercel&logoColor=white)](https://vercel.com)

</div>

---

<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/site/sobre.png"><img src="assets/readme/site/sobre-light.png" alt="Sobre o site" height="60"></picture>

O Global reúne comunidades do Fluxer, Discord e Stoat em um só chat.<br>
No site, você encontra os comandos do bot e configura o chat do seu servidor.

**[Visitar o site](https://globalbot.site)** · **[Abrir a dashboard](https://globalbot.site/dashboard)** · **[Ler a documentação](https://globalbot.site/docs)**

<sub>O código do bot fica em <a href="https://github.com/globaloficial/global">globaloficial/global</a>.</sub>

</div>

---

<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/site/paginas.png"><img src="assets/readme/site/paginas-light.png" alt="Páginas do Global" height="60"></picture>

| Página | O que você encontra |
| --- | --- |
| [Comandos](https://globalbot.site/comandos) | Comandos e exemplos de uso por plataforma |
| [Dashboard](https://globalbot.site/dashboard) | Configurações do servidor, das pontes e do perfil |
| [Wiki da linguagem](https://globalbot.site/docs/wiki/linguagem) | Variáveis e exemplos para personalizar mensagens |
| [Estatísticas](https://globalbot.site/estatisticas) | Atividade do chat e rankings de usuários e servidores |
| [Parceiros](https://globalbot.site/parceiros) | Comunidades parceiras e convites |
| [Atualizações](https://globalbot.site/atualizacoes) | Novidades do projeto |
| [Suporte](https://globalbot.site/suporte) | Perguntas frequentes e atendimento da equipe |
| [Privacidade](https://globalbot.site/privacidade) | Dados que o Global usa e como são tratados |

</div>

---

<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/site/mensagens.png"><img src="assets/readme/site/mensagens-light.png" alt="Como funciona" height="60"></picture>

Você escolhe o canal e os filtros na dashboard. O bot usa essas configurações<br>
para entregar as mensagens aos servidores conectados.

<img src="assets/readme/site/mensagem.png" width="760" alt="Mari envia uma mensagem pelo Fluxer. O Global aplica os filtros e encaminha a mensagem para o Discord e o Stoat.">

</div>

---

<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/site/painel.png"><img src="assets/readme/site/painel-light.png" alt="Dashboard" height="60"></picture>

Vincule suas contas do Fluxer e do Discord para acessar os servidores de ambas com um só login.<br>
No perfil, você pode ordenar as badges dentro de cada grupo.

Para testar um formato de mensagem, abra o editor e experimente este exemplo.

| Campo | Formato |
| --- | --- |
| Autor | `[$badge] [$plataform] $nickname ($username)` |
| Mensagem | `$message` |
| Segunda linha da mensagem | `$servername · $profile{Ver perfil}` |

O autor precisa de `$badge` e `$username`. A mensagem precisa de `$message`.<br>
[Ver as regras e os exemplos na wiki](https://globalbot.site/docs/wiki/linguagem)

</div>

---

<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/site/dados.png"><img src="assets/readme/site/dados-light.png" alt="Estatísticas" height="60"></picture>

Com a página visível, o site consulta `/api/stats` a cada minuto.<br>
A Vercel encaminha a consulta para a API do bot, e o [script da página](js/estatisticas.js) atualiza os rankings.

</div>

---

<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/site/local.png"><img src="assets/readme/site/local-light.png" alt="Execução local" height="60"></picture>

Para visualizar as páginas estáticas, use o Node.js com npm e rode os comandos abaixo.

</div>

```sh
git clone https://github.com/globaloficial/global_site_beta.git
cd global_site_beta
npx serve .
```

<div align="center">

Abra o endereço que aparecer no terminal. Para testar as rotas do [vercel.json](vercel.json)<br>
e as funções em [api/](api/), use `npx vercel dev` na raiz do projeto.<br>
O login e os dados da dashboard dependem da API do Global.

</div>

---

<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/site/parceiros.png"><img src="assets/readme/site/parceiros-light.png" alt="Parceiros" height="60"></picture>

Para incluir uma comunidade, coloque o ícone e a capa em [assets/partners/](assets/partners/).<br>
Em [js/parceiros-dados.js](js/parceiros-dados.js), adicione uma entrada à lista `PARTNERS`<br>
com nome, descrição, convite, caminhos das imagens e cor de destaque.

</div>

---

<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/site/estrutura.png"><img src="assets/readme/site/estrutura-light.png" alt="Estrutura" height="60"></picture>

| Caminho | Conteúdo |
| --- | --- |
| [index.html](index.html) | Página inicial |
| [css/](css/) e [js/](js/) | Estilos, navegação, traduções e comportamento das páginas |
| [dashboard.html](dashboard.html) e [dash/js/](dash/js/) | Painel do servidor e editores de perfil e mensagens |
| [docs.html](docs.html) e [docs/wiki/](docs/wiki/) | Documentação e wiki da linguagem |
| [assets/](assets/) | Imagens, ícones e materiais dos parceiros |
| [api/](api/) | Funções do blog e de geração de capas |
| [vercel.json](vercel.json) | Rotas, redirecionamentos e configuração da Vercel |

</div>

---

<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/site/cores.png"><img src="assets/readme/site/cores-light.png" alt="Paleta de cores" height="60"></picture>

| Uso | Cor |
| --- | --- |
| Azul do Global | ![#0330EF](https://img.shields.io/badge/-%230330EF-0330EF?style=flat-square) |
| Fundo | ![#FFFFFF](https://img.shields.io/badge/-%23FFFFFF-FFFFFF?style=flat-square) |
| Fundo secundário | ![#F6F6F4](https://img.shields.io/badge/-%23F6F6F4-F6F6F4?style=flat-square) |
| Texto | ![#121315](https://img.shields.io/badge/-%23121315-121315?style=flat-square) |

Tipografia **DM Sans** · [Estilos do site](css/site.css)

</div>

---

<p align="center">Criado por xMqR · Apoiado financeiramente por Joao.</p>
