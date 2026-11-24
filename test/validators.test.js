import assert from "node:assert/strict";
import test from "node:test";
import { AuthValidator } from "../src/validators/AuthValidator.js";
import { OrderValidator } from "../src/validators/OrderValidator.js";
import { TicketTypeValidator } from "../src/validators/TicketTypeValidator.js";
import { ValidationError } from "../src/errors/ValidationError.js";

test("AuthValidator rejects invalid signup data", () => {
  assert.throws(
    () => AuthValidator.validateSignup({ name: "", email: "invalid", password: "123" }),
    (error) => error instanceof ValidationError,
  );
});

test("OrderValidator rejects duplicated ticket types", () => {
  assert.throws(
    () => OrderValidator.validateCreate({
      items: [
        { ticketTypeId: "36fc66b1-9a3e-42b4-a1b0-21f2fd1f3a2b", quantity: 1 },
        { ticketTypeId: "36fc66b1-9a3e-42b4-a1b0-21f2fd1f3a2b", quantity: 2 },
      ],
    }),
    (error) => error instanceof ValidationError,
  );
});

test("TicketTypeValidator normalizes names and validates quantity", () => {
  const ticketType = TicketTypeValidator.validateCreate({
    name: "  VIP  ",
    priceCents: 15000,
    totalQuantity: 20,
  });

  assert.equal(ticketType.name, "VIP");
  assert.throws(
    () => TicketTypeValidator.validateCreate({
      name: "VIP",
      priceCents: 15000,
      totalQuantity: 0,
    }),
    (error) => error instanceof ValidationError,
  );
});
