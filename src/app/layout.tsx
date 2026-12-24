import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Achados da Shopee",
  description: "Seleção de produtos da Shopee com links de afiliado.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
