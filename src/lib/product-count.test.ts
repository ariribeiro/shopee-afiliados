import { describe, expect, it } from "vitest";
import { formatProductCount } from "./product-count";

describe("formatProductCount", () => {
  it("usa o singular com um só produto", () => {
    expect(formatProductCount(1)).toBe("1 produto");
  });

  it("usa o plural com vários produtos", () => {
    expect(formatProductCount(2)).toBe("2 produtos");
    expect(formatProductCount(6)).toBe("6 produtos");
  });
});
