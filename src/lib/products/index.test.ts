import { afterEach, describe, expect, it, vi } from "vitest";
import { getProductSource } from "./index";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getProductSource", () => {
  it("usa os produtos fictícios quando PRODUCT_SOURCE está vazio", () => {
    vi.stubEnv("PRODUCT_SOURCE", "");
    expect(getProductSource().isFictional).toBe(true);
  });

  it.each(["inexistente", "toString"])("recusa a fonte desconhecida %s", (name) => {
    vi.stubEnv("PRODUCT_SOURCE", name);
    expect(() => getProductSource()).toThrow(`PRODUCT_SOURCE inválido: "${name}"`);
  });
});

describe("fonte mock", () => {
  it("devolve produtos válidos e com ids únicos", async () => {
    const products = await getProductSource("mock").listProducts();

    expect(products.length).toBeGreaterThan(0);
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length);
    for (const product of products) {
      expect(product.name).not.toBe("");
      expect(Number.isInteger(product.priceInCents)).toBe(true);
      expect(product.priceInCents).toBeGreaterThan(0);
      expect(product.offerUrl).toMatch(/^https:\/\//);
    }
  });
});
