# Squad de agentes

Ari abre uma issue, aprova a proposta, testa em homologação e aprova a publicação. O resto é feito por dois agentes de IA e por automações sem IA, em [`squad.yml`](../.github/workflows/squad.yml).

## Usar

1. **Abra uma issue** com o que você quer, em texto livre. O agente responde com uma proposta.
2. **Aprove a proposta** pondo a etiqueta `em desenvolvimento`. O agente desenvolve e testa, e o link de homologação aparece na issue.
3. **Teste no link** e aprove com a etiqueta `aprovada para produção`. O site é publicado e a issue é fechada.

Para mudar algo em qualquer etapa, comente começando com `/ajustar` e diga o quê. Não é preciso tirar etiquetas: a automação faz isso.

| Etiqueta | Quem põe | Significa |
| --- | --- | --- |
| `aguardando aprovação` | Automação | A proposta está pronta para você ler |
| `em desenvolvimento` | **Ari** | 1ª aprovação: pode desenvolver |
| `em homologação` | Automação | Está no ar para você testar |
| `aprovada para produção` | **Ari** | 2ª aprovação: pode publicar |
| `precisa de atenção` | Automação | Algo parou; o último comentário diz o quê |

As etiquetas são criadas quando a primeira issue é aberta.

Se outra mudança for publicada depois do seu teste, a aprovação para produção é recusada. Comente `/ajustar atualizar com a versão principal` para testar a versão combinada.

## Configurar (uma vez)

Os segredos ficam em **Settings > Secrets and variables > Actions > New repository secret**. Depois de salvos, ninguém consegue lê-los pelo GitHub.

| Segredo | De onde vem |
| --- | --- |
| `CLAUDE_CODE_OAUTH_TOKEN` | Rode `claude setup-token` no computador, com o [Claude Code](https://code.claude.com/docs/en/setup) instalado, e copie o resultado |
| `CLOUDFLARE_ACCOUNT_ID` | Painel da [Cloudflare](https://dash.cloudflare.com), em **Workers & Pages** |
| `CLOUDFLARE_API_TOKEN` | [API Tokens](https://dash.cloudflare.com/profile/api-tokens), com o modelo **Edit Cloudflare Workers** |
| `SHOPEE_APP_ID` e `SHOPEE_APP_SECRET` | Painel de afiliados da Shopee. Opcionais enquanto os produtos forem fictícios |

Também é preciso:

- Em **Settings > Actions > General > Workflow permissions**, marcar **Allow GitHub Actions to create and approve pull requests**.
- Abrir **Workers & Pages** uma vez no painel da Cloudflare e escolher o endereço `workers.dev` da conta.

## Segurança

- Só ações da conta de Ari, em issues abertas por Ari, acionam a squad. Comentários de outras pessoas não chegam aos agentes.
- Uma etiqueta de aprovação posta pelo app do Claude, mesmo em nome de Ari, é recusada.
- Os agentes só leem o repositório. O refinador não roda comandos.
- O desenvolvedor não instala dependências novas. Se uma issue precisar de alguma, ela para e explica; peça a inclusão no projeto.
- As senhas da Cloudflare e da Shopee só existem nas etapas de publicação, que não têm IA nem rodam o código do site.
- Mudanças em `.github/`, `.claude/`, `CLAUDE.md`, `.npmrc` ou `wrangler.jsonc` feitas pelo agente são barradas.

Dois riscos permanecem:

- O desenvolvedor roda comandos na mesma máquina temporária que usa a credencial do Claude. Os comandos rodam isolados e sem ela no ambiente, o que reduz o risco sem eliminá-lo.
- O site publicado, inclusive em homologação, usa a senha da Shopee, e o endereço de homologação é público. Um erro no código poderia expô-la. Ao testar mudanças na conexão com a Shopee, confira também o pull request.
