# Shopee Afiliados

Site que lista produtos do programa de afiliados da Shopee. Por enquanto, os produtos são fictícios.

## Rodar no computador

Precisa do Node.js 22.12 ou mais novo.

```bash
npm ci
npm run dev
```

Abra http://localhost:3000.

## Verificar antes de um pull request

```bash
npx playwright install chromium   # só na primeira vez
npm run check                     # lint, tipos, testes, build e testes no navegador
```

As mesmas verificações rodam no GitHub a cada pull request.

## Stack

- **Next.js, React e TypeScript:** a página é montada no servidor, então as credenciais da Shopee nunca chegam ao navegador do visitante, e o conteúdo já sai pronto para os buscadores.
- **Vitest e Playwright:** testes de lógica e testes da página no navegador, em tela de computador e de celular.

## Trocar a fonte dos produtos

A variável `PRODUCT_SOURCE` escolhe a fonte. Hoje só existe `mock`. Para usar a API da Shopee:

1. Crie `src/lib/products/shopee.ts` com um objeto do tipo `ProductSource` (veja `types.ts`), que chama a API e converte a resposta para `Product`.
2. Registre a fonte em `src/lib/products/index.ts`.
3. Defina `PRODUCT_SOURCE` e as credenciais no ambiente da hospedagem, nunca no código.

A página não precisa mudar.

## Publicar

O site roda na Cloudflare, e quem publica é a squad de agentes, a partir das issues. O fluxo e a configuração estão em [docs/squad.md](docs/squad.md).

Para ver no computador a versão montada para a Cloudflare:

```bash
npm run build:worker && npm run preview:worker
```
