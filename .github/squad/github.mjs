// Acesso mínimo à API do GitHub com o token temporário da automação.
import { appendFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { ETIQUETAS } from "./regras.mjs";

const repo = `/repos/${process.env.GITHUB_REPOSITORY}`;

export async function api(metodo, caminho, corpo, { aceitar = [] } = {}) {
  const resposta = await fetch(`${process.env.GITHUB_API_URL ?? "https://api.github.com"}${repo}${caminho}`, {
    method: metodo,
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      "x-github-api-version": "2022-11-28",
      ...(corpo && { "content-type": "application/json" }),
    },
    body: corpo && JSON.stringify(corpo),
  });
  if (aceitar.includes(resposta.status)) return null;
  const texto = await resposta.text();
  if (!resposta.ok) throw new Error(`GitHub recusou ${metodo} ${caminho} (${resposta.status}): ${texto.slice(0, 500)}`);
  return texto ? JSON.parse(texto) : null;
}

export async function listar(caminho) {
  const itens = [];
  for (let pagina = 1; ; pagina++) {
    const parte = await api("GET", `${caminho}?per_page=100&page=${pagina}`);
    itens.push(...parte);
    if (parte.length < 100) return itens;
  }
}

export const comentar = (issue, body) => api("POST", `/issues/${issue}/comments`, { body });

export const tirarEtiqueta = (issue, nome) =>
  api("DELETE", `/issues/${issue}/labels/${encodeURIComponent(nome)}`, undefined, { aceitar: [404] });

export async function criarEtiquetas() {
  for (const [name, { cor, descricao }] of Object.entries(ETIQUETAS)) {
    // 422: a etiqueta já existe.
    await api("POST", "/labels", { name, color: cor, description: descricao }, { aceitar: [422] });
  }
}

/** Deixa a issue com uma única etiqueta de etapa (ou nenhuma, se nome for null). */
export async function definirEtapa(issue, nome) {
  if (nome) await api("POST", `/issues/${issue}/labels`, { labels: [nome] });
  for (const outra of Object.keys(ETIQUETAS)) {
    if (outra !== nome) await tirarEtiqueta(issue, outra);
  }
}

export function saida(nome, valor) {
  const fim = randomUUID();
  appendFileSync(process.env.GITHUB_OUTPUT, `${nome}<<${fim}\n${valor}\n${fim}\n`);
}
