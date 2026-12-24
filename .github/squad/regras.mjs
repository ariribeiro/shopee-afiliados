// Regras da squad, sem acesso à rede. Os testes ficam em regras.test.mjs.

/** Conta de Ari no GitHub. O número não muda, mesmo que o nome de usuário mude. */
export const ID_ARI = 828158;
/** Conta github-actions[bot], que escreve os comentários da squad. */
export const ID_AUTOMACAO = 41898282;

export const ETIQUETAS = {
  "aguardando aprovação": { cor: "fbca04", descricao: "Proposta pronta, esperando Ari" },
  "em desenvolvimento": { cor: "1d76db", descricao: "1ª aprovação: Ari põe para o agente desenvolver" },
  "em homologação": { cor: "5319e7", descricao: "Publicada para Ari testar" },
  "aprovada para produção": { cor: "0e8a16", descricao: "2ª aprovação: Ari põe para publicar" },
  "precisa de atenção": { cor: "d93f0b", descricao: "Algo falhou; veja o último comentário" },
};

const LIMITE_DO_PEDIDO = 50_000;
const MARCADOR = /^<!-- squad:(proposta|homologacao)(?: (\{.*\}))? -->/;

/** Tira do texto de um agente o que poderia se passar por marcador da squad. */
export function limparTexto(texto) {
  return String(texto).replaceAll("<!--", "").replaceAll("-->", "").trim();
}

export function comMarcador(tipo, texto, dados) {
  return `<!-- squad:${tipo}${dados ? ` ${JSON.stringify(dados)}` : ""} -->\n${texto}`;
}

/** Só vale marcador escrito pela própria automação. */
export function lerMarcador(comentario) {
  if (comentario.user?.id !== ID_AUTOMACAO) return null;
  const achado = MARCADOR.exec(comentario.body ?? "");
  return achado && { tipo: achado[1], dados: achado[2] ? JSON.parse(achado[2]) : null };
}

/** Separa a proposta e a homologação atuais. Uma proposta nova invalida a homologação anterior. */
export function lerHistorico(comentarios) {
  let proposta = null;
  let homologacao = null;
  for (const comentario of comentarios) {
    const marcador = lerMarcador(comentario);
    if (marcador?.tipo === "proposta") {
      proposta = comentario;
      homologacao = null;
    } else if (marcador?.tipo === "homologacao") {
      homologacao = marcador.dados;
    }
  }
  return { proposta, homologacao };
}

const ehAjuste = (texto) => /^\/ajustar(\s|$)/.test((texto ?? "").trimStart());

/**
 * Decide o que fazer com um evento.
 * etapa: "refinar", "desenvolver", "producao", "recusar" ou "" (nada a fazer).
 */
export function decidir({ evento, acao, etiqueta, comentario, remetente, issue, historico, etiquetaPeloClaude }) {
  const nada = { etapa: "" };
  if (remetente !== ID_ARI || issue.user?.id !== ID_ARI) return nada;
  if (issue.pull_request || issue.state !== "open") return nada;

  if (evento === "issues" && acao === "opened") return { etapa: "refinar", ajuste: false };

  if (evento === "issues" && acao === "labeled") {
    if (etiqueta !== "em desenvolvimento" && etiqueta !== "aprovada para produção") return nada;
    if (etiquetaPeloClaude) {
      return { etapa: "recusar", motivo: "Esta etiqueta é uma aprovação e precisa ser colocada por Ari no GitHub, não pelo Claude." };
    }
    const outra = etiqueta === "em desenvolvimento" ? "aprovada para produção" : "em desenvolvimento";
    if (issue.labels.some((e) => e.name === outra)) {
      return { etapa: "recusar", motivo: "Há um trabalho em andamento. Aprove quando ele terminar." };
    }
    if (etiqueta === "em desenvolvimento") {
      return historico.proposta
        ? { etapa: "desenvolver", ajuste: false }
        : { etapa: "recusar", motivo: "Ainda não há proposta para aprovar. Comente `/ajustar` para eu escrever uma." };
    }
    return historico.homologacao
      ? { etapa: "producao", ajuste: false }
      : { etapa: "recusar", motivo: "Ainda não há versão em homologação desta proposta, então não há o que publicar." };
  }

  if (evento === "issue_comment" && acao === "created" && ehAjuste(comentario)) {
    const etiquetas = issue.labels.map((e) => e.name);
    if (etiquetas.includes("em desenvolvimento") || etiquetas.includes("aprovada para produção")) {
      return { etapa: "recusar", manterEtiquetas: true, motivo: "Há um trabalho em andamento. Peça o ajuste quando ele terminar." };
    }
    return historico.homologacao
      ? { etapa: "desenvolver", ajuste: true }
      : { etapa: "refinar", ajuste: true };
  }
  return nada;
}

/** Monta o pedido só com a issue de Ari, os comentários de Ari e a proposta da squad. */
export function montarPedido({ issue, comentarios }) {
  const { proposta } = lerHistorico(comentarios);
  const partes = [`# Issue ${issue.number}: ${issue.title}`, issue.body || "(sem descrição)"];
  for (const comentario of comentarios) {
    if (comentario === proposta) {
      partes.push("## Proposta atual da squad", comentario.body.replace(MARCADOR, "").trim());
    } else if (comentario.user?.id === ID_ARI) {
      partes.push("## Comentário de Ari", comentario.body);
    }
  }
  const pedido = partes.join("\n\n");
  if (pedido.length > LIMITE_DO_PEDIDO) {
    throw new Error("A issue e os comentários ficaram longos demais. Abra uma issue nova com o resumo.");
  }
  return pedido;
}

/** Arquivos que mudam as regras da squad ou a publicação: só Ari altera, fora deste fluxo. */
export function arquivosProtegidos(caminhos) {
  return caminhos.filter((caminho) => {
    const partes = caminho.toLowerCase().split("/");
    const nome = partes.at(-1);
    return (
      partes.includes(".github") ||
      partes.includes(".claude") ||
      ["claude.md", "claude.local.md", "agents.md", ".mcp.json", ".npmrc", ".gitattributes", ".gitmodules"].includes(nome) ||
      /^wrangler\.(jsonc?|toml)$/.test(nome)
    );
  });
}

/** Confere que o código a publicar é o mesmo que Ari testou. Devolve o motivo da recusa, ou null. */
export function conferirProducao({ homologacao, pr, main }) {
  if (pr.head.sha !== homologacao.sha) return "O código mudou depois da homologação. Comente `/ajustar` para gerar uma versão nova para testar.";
  if (pr.merged) {
    return main === pr.merge_commit_sha ? null : "Outra mudança entrou na versão principal depois desta. Peça ajuda no projeto para publicar.";
  }
  if (pr.state !== "open") return "O pull request desta issue foi fechado.";
  if (main !== homologacao.base) {
    return "Outra mudança entrou na versão principal depois do seu teste. Comente `/ajustar atualizar com a versão principal` para testar de novo.";
  }
  return null;
}
