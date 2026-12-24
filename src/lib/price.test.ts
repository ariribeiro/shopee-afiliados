import { expect, it } from "vitest";
import { formatPrice } from "./price";

it.each([
  [5, "R$ 0,05"],
  [8990, "R$ 89,90"],
  [109900, "R$ 1.099,00"],
])("formata %i centavos como %s", (cents, expected) => {
  // O Intl separa "R$" do número com um espaço não separável.
  expect(formatPrice(cents).replace(/\u00a0/g, " ")).toBe(expected);
});
