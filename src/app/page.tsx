import { ProductCard } from "@/components/product-card";
import { formatProductCount } from "@/lib/product-count";
import { getProductSource } from "@/lib/products";
import styles from "./page.module.css";

// Lê PRODUCT_SOURCE a cada acesso, para o mesmo build servir homologação e produção.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const source = getProductSource();
  const products = await source.listProducts();

  return (
    <div className={styles.page}>
      {source.isFictional && (
        <p className={styles.notice} role="note">
          Página em construção: os produtos e preços abaixo são fictícios.
        </p>
      )}
      <header className={styles.header}>
        <h1>Achados da Shopee</h1>
        <p>Produtos selecionados para você comprar direto na Shopee.</p>
      </header>
      <main>
        {products.length === 0 ? (
          <p>Nenhum produto disponível no momento.</p>
        ) : (
          <>
            <p className={styles.count}>{formatProductCount(products.length)}</p>
            <ul className={styles.grid} aria-label="Produtos">
              {products.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
      <footer className={styles.footer}>
        Este site usa links de afiliado e pode receber comissão pelas compras. Não é um site oficial da Shopee.
      </footer>
    </div>
  );
}
