/** Produto no formato do site. Cada fonte converte os dados dela para este formato. */
export type Product = {
  id: string;
  name: string;
  imageUrl: string;
  /** Preço em centavos de real, sempre inteiro. */
  priceInCents: number;
  shopName: string;
  /** Link de afiliado para onde o visitante é levado. */
  offerUrl: string;
};

export interface ProductSource {
  /** true quando os produtos não são reais; o site mostra um aviso. */
  isFictional: boolean;
  listProducts(): Promise<Product[]>;
}
