import type { Product, ProductSource } from "./types";

const imageUrl = "/produto-exemplo.svg";
const offerUrl = "https://shopee.com.br/";

const products: Product[] = [
  { id: "mock-1", name: "Fone de ouvido sem fio", priceInCents: 8990, shopName: "Loja Exemplo Áudio", imageUrl, offerUrl },
  { id: "mock-2", name: "Garrafa térmica 500 ml", priceInCents: 4590, shopName: "Loja Exemplo Casa", imageUrl, offerUrl },
  { id: "mock-3", name: "Luminária de mesa LED", priceInCents: 6250, shopName: "Loja Exemplo Casa", imageUrl, offerUrl },
  { id: "mock-4", name: "Mochila para notebook", priceInCents: 12900, shopName: "Loja Exemplo Bolsas", imageUrl, offerUrl },
  { id: "mock-5", name: "Kit de organizadores de gaveta com 8 peças em tamanhos variados", priceInCents: 3499, shopName: "Loja Exemplo Casa", imageUrl, offerUrl },
  { id: "mock-6", name: "Teclado mecânico compacto", priceInCents: 109900, shopName: "Loja Exemplo Informática", imageUrl, offerUrl },
];

export const mockProductSource: ProductSource = {
  isFictional: true,
  async listProducts() {
    return products;
  },
};
