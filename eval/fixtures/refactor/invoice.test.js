import assert from "node:assert/strict";
import test from "node:test";
import { subtotal, totalAfterDiscount, totalWithTax } from "./invoice.js";

const lines = [{ price: 1.005, quantity: 2 }, { price: 4, quantity: 1 }];
test("public calculations remain stable", () => {
  assert.equal(subtotal(lines), 6.01);
  assert.equal(totalWithTax(lines, 0.1), 6.61);
  assert.equal(totalAfterDiscount(lines, 0.2), 4.81);
});
