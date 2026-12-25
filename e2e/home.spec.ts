import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("lista os produtos com preço e link de afiliado", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Achados da Shopee");

  const items = page.getByRole("list", { name: "Produtos" }).getByRole("listitem");
  await expect(items).toHaveCount(6);

  const first = items.first();
  await expect(first).toContainText("Fone de ouvido sem fio");
  await expect(first).toContainText(/R\$\s89,90/);

  const link = first.getByRole("link");
  await expect(link).toHaveAttribute("href", /^https:\/\//);
  await expect(link).toHaveAttribute("rel", /sponsored/);
});

test("mostra a quantidade de produtos logo acima da lista", async ({ page }) => {
  const count = page.getByRole("main").getByText("6 produtos", { exact: true });
  await expect(count).toBeVisible();

  const countBox = (await count.boundingBox())!;
  const listBox = (await page.getByRole("list", { name: "Produtos" }).boundingBox())!;
  expect(countBox.y + countBox.height).toBeLessThanOrEqual(listBox.y);
  expect(countBox.x).toBe(listBox.x);
});

test("avisa que os produtos são fictícios e que há links de afiliado", async ({ page }) => {
  await expect(page.getByRole("note")).toContainText("fictícios");
  await expect(page.getByRole("contentinfo")).toContainText("links de afiliado");
});

test("não tem rolagem horizontal", async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
