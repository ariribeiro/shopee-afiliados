// Passos da squad chamados por .github/workflows/squad.yml: node .github/squad/cli.mjs <passo>
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as esperar } from "node:timers/promises";
import { api, comentar, criarEtiquetas, definirEtapa, listar, saida, tirarEtiqueta } from "./github.mjs";
import { arquivosProtegidos, comMarcador, conferirProducao, decidir, lerHistorico, limparTexto, montarPedido } from "./regras.mjs";

const env = process.env;
const numero = Number(env.ISSUE);
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const buscarHistorico = async () => lerHistorico(await listar(`/issues/${numero}/comments`));
const pontaDaMain = async () => (await api("GET", "/git/ref/heads/main")).object.sha;

/** As conversas do projeto usam a conta de Ari; o GitHub registra quando a ação veio pelo app do Claude. */
async function etiquetaVeioDoClaude(etiqueta) {
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const eventos = await listar(`/issues/${numero}/events`);
    const ultimo = eventos.filter((e) => e.event === "labeled" && e.label?.name === etiqueta).at(-1);
    if (ultimo) return ultimo.performed_via_github_app?.slug === "claude";
    await esperar(3000);
  }
  throw new Error("O GitHub ainda não registrou quem pôs a etiqueta. Tire a etiqueta e ponha de novo.");
}

const passos = {
  async triagem() {
    const evento = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
    const etiqueta = evento.label?.name;
    const aprovacao = etiqueta === "em desenvolvimento" || etiqueta === "aprovada para produção";
    const [issue, comentarios] = await Promise.all([api("GET", `/issues/${numero}`), listar(`/issues/${numero}/comments`)]);
    const decisao = decidir({
      evento: env.GITHUB_EVENT_NAME,
      acao: evento.action,
      etiqueta,
      comentario: evento.comment?.body,
      remetente: evento.sender.id,
      issue,
      historico: lerHistorico(comentarios),
      etiquetaPeloClaude: aprovacao && (await etiquetaVeioDoClaude(etiqueta)),
    });
    console.log("Decisão:", decisao);
    if (!decisao.etapa) return;
    await criarEtiquetas();
    if (decisao.etapa === "recusar") {
      if (!decisao.manterEtiquetas) await tirarEtiqueta(numero, etiqueta);
      await comentar(numero, decisao.motivo);
      return;
    }
    if (decisao.etapa !== "producao") {
      if (env.TEM_CREDENCIAL_DO_CLAUDE !== "true") {
        throw new Error("Falta o segredo `CLAUDE_CODE_OAUTH_TOKEN` no repositório. Veja `docs/squad.md`.");
      }
      const papel = decisao.etapa === "refinar" ? "refinador" : "desenvolvedor";
      const instrucoes = readFileSync(new URL(`./${papel}.md`, import.meta.url), "utf8");
      saida("prompt", `${instrucoes}\n\n<pedido>\n${montarPedido({ issue, comentarios })}\n</pedido>`);
    }
    if (decisao.etapa === "desenvolver") await definirEtapa(numero, "em desenvolvimento");
    if (decisao.etapa === "producao") await definirEtapa(numero, "aprovada para produção");
    saida("titulo", issue.title);
    saida("ajuste", decisao.ajuste);
    saida("etapa", decisao.etapa);
  },

  async "publicar-proposta"() {
    const { proposta } = JSON.parse(env.RESULTADO);
    const rodape =
      "---\nPara aprovar, ponha a etiqueta `em desenvolvimento`. Para mudar algo, comente começando com `/ajustar` e diga o quê.";
    await comentar(numero, comMarcador("proposta", `## Proposta\n\n${limparTexto(proposta)}\n\n${rodape}`));
    await definirEtapa(numero, "aguardando aprovação");
  },

  /** Traz para a cópia de trabalho a versão que está em homologação, por cima da main atual. */
  retomar() {
    const ramo = `origin/squad/issue-${numero}`;
    const patch = git("diff", "--binary", git("merge-base", "HEAD", ramo).trim(), ramo);
    try {
      execFileSync("git", ["apply", "--3way", "-"], { input: patch, stdio: ["pipe", "inherit", "inherit"] });
    } catch {
      if (!git("diff", "--name-only", "--diff-filter=U").trim()) throw new Error("Não consegui retomar a versão em homologação.");
      console.log("Há conflitos com a versão principal; o agente resolve.");
    }
  },

  /** Confere os arquivos do pacote já aplicado, antes de rodar qualquer código dele. */
  conferir() {
    const caminhos = git("diff", "--cached", "--name-only", "--no-renames", "-z").split("\0").filter(Boolean);
    if (!caminhos.length) throw new Error("O agente terminou sem mudar nenhum arquivo.");
    const protegidos = arquivosProtegidos(caminhos);
    if (protegidos.length) {
      throw new Error(`A mudança toca em arquivos protegidos (${protegidos.join(", ")}). Peça essa alteração no projeto, para Ari revisar.`);
    }
  },

  async entregar() {
    const sha = git("rev-parse", "HEAD").trim();
    const { resumo, como_testar, suposicoes } = JSON.parse(env.RESULTADO);
    const ramo = `squad/issue-${numero}`;
    const dono = env.GITHUB_REPOSITORY.split("/")[0];
    const texto = {
      title: env.TITULO,
      body: `Issue #${numero}\n\n## O que muda\n\n${limparTexto(resumo)}\n\n## Como testar\n\n${limparTexto(como_testar)}\n\n## Suposições\n\n${limparTexto(suposicoes)}`,
    };
    const [aberto] = await api("GET", `/pulls?state=open&base=main&head=${dono}:${ramo}`);
    const pr = aberto
      ? await api("PATCH", `/pulls/${aberto.number}`, texto)
      : await api("POST", "/pulls", { ...texto, head: ramo, base: "main" });
    saida("pr", pr.number);
    saida("sha", sha);
  },

  async "registrar-homologacao"() {
    const { resumo, como_testar, suposicoes } = JSON.parse(env.RESULTADO);
    const texto = [
      `## Pronta para testar\n\n**Abra: ${env.URL_PUBLICADA}**`,
      `### O que mudou\n\n${limparTexto(resumo)}`,
      `### Como testar\n\n${limparTexto(como_testar)}`,
      `### Suposições\n\n${limparTexto(suposicoes)}`,
      `Os testes automáticos passaram. Código: #${env.PR}\n\n---\nPara publicar, ponha a etiqueta \`aprovada para produção\`. Para mudar algo, comente começando com \`/ajustar\` e diga o quê.`,
    ].join("\n\n");
    await comentar(numero, comMarcador("homologacao", texto, { pr: Number(env.PR), sha: env.SHA, base: env.BASE }));
    await definirEtapa(numero, "em homologação");
  },

  async "conferir-producao"() {
    const { homologacao } = await buscarHistorico();
    if (!homologacao) throw new Error("Não achei a versão homologada desta issue.");
    const pr = await api("GET", `/pulls/${homologacao.pr}`);
    const motivo = conferirProducao({ homologacao, pr, main: await pontaDaMain() });
    if (motivo) throw new Error(motivo);
    saida("sha", homologacao.sha);
    saida("pr", homologacao.pr);
  },

  /** Repete a conferência no último instante e junta exatamente o código testado. */
  async juntar() {
    const { homologacao } = await buscarHistorico();
    const pr = await api("GET", `/pulls/${homologacao.pr}`);
    const motivo = homologacao.sha === env.SHA ? conferirProducao({ homologacao, pr, main: await pontaDaMain() }) : "A versão homologada mudou.";
    if (motivo) throw new Error(motivo);
    if (!pr.merged) {
      await api("PUT", `/pulls/${pr.number}/merge`, { merge_method: "squash", sha: env.SHA, commit_title: `${pr.title} (#${pr.number})` });
    }
  },

  async concluir() {
    await comentar(numero, `Publicada em produção: ${env.URL_PUBLICADA}`);
    await definirEtapa(numero, null);
    await api("PATCH", `/issues/${numero}`, { state: "closed", state_reason: "completed" });
  },

  async falha() {
    const motivo = JSON.parse(env.MOTIVOS).find(Boolean) ?? "Uma etapa falhou ou passou do tempo limite.";
    const execucao = `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`;
    await definirEtapa(numero, "precisa de atenção");
    await comentar(
      numero,
      `## Parou aqui\n\n${limparTexto(motivo)}\n\n[Detalhes da execução](${execucao})\n\nPara tentar de novo, ponha outra vez a etiqueta de aprovação desta etapa. Para mudar o pedido, comente começando com \`/ajustar\`.`,
    );
  },
};

const passo = passos[process.argv[2]];
if (!passo) throw new Error(`Passo desconhecido: ${process.argv[2]}`);
try {
  await passo();
} catch (erro) {
  console.error(erro);
  if (env.GITHUB_OUTPUT) saida("motivo", erro.message.replaceAll("\n", " "));
  process.exitCode = 1;
}
