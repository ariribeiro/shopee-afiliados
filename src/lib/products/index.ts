import { mockProductSource } from "./mock";
import type { ProductSource } from "./types";

export type { Product, ProductSource } from "./types";

/** Fontes disponíveis. Para usar a API real, crie a fonte dela e registre aqui. */
const sources: Record<string, ProductSource> = {
  mock: mockProductSource,
};

/** Escolhe a fonte pela variável de ambiente PRODUCT_SOURCE (padrão: "mock"). */
export function getProductSource(name = process.env.PRODUCT_SOURCE || "mock"): ProductSource {
  const source = Object.hasOwn(sources, name) ? sources[name] : undefined;
  if (!source) {
    throw new Error(
      `PRODUCT_SOURCE inválido: "${name}". Valores aceitos: ${Object.keys(sources).join(", ")}.`,
    );
  }
  return source;
}
