import Image from "next/image";
import { formatPrice } from "@/lib/price";
import type { Product } from "@/lib/products";
import styles from "./product-card.module.css";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className={styles.card}>
      <Image className={styles.image} src={product.imageUrl} alt="" width={400} height={400} unoptimized />
      <div className={styles.body}>
        <h2 className={styles.name}>{product.name}</h2>
        <p className={styles.shop}>{product.shopName}</p>
        <p className={styles.price}>{formatPrice(product.priceInCents)}</p>
        <a
          className={styles.link}
          href={product.offerUrl}
          target="_blank"
          rel="sponsored nofollow noopener"
          aria-label={`Ver ${product.name} na Shopee (abre em nova aba)`}
        >
          Ver na Shopee
        </a>
      </div>
    </article>
  );
}
