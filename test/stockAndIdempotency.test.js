import assert from "node:assert/strict";
import test from "node:test";
import { TicketTypeRepository } from "../src/repositories/TicketTypeRepository.js";
import { OrderRepository } from "../src/repositories/OrderRepository.js";

test("decrementAvailable never makes stock negative under concurrency", async () => {
  let available = 5;
  const tx = {
    ticketType: {
      updateMany: async ({ where, data }) => {
        if (available < where.availableQuantity.gte) return { count: 0 };
        available -= data.availableQuantity.decrement;
        return { count: 1 };
      },
    },
  };

  const results = await Promise.all(
    Array.from({ length: 12 }, () => TicketTypeRepository.decrementAvailable("ticket-1", 1, tx)),
  );

  assert.equal(results.filter(({ count }) => count === 1).length, 5);
  assert.equal(results.filter(({ count }) => count === 0).length, 7);
  assert.equal(available, 0);
});

test("findByIdempotencyKey returns the existing order", async () => {
  let parameters;
  const existing = { id: "order-1" };
  const tx = {
    order: {
      findUnique: async (value) => {
        parameters = value;
        return existing;
      },
    },
  };

  const result = await OrderRepository.findByIdempotencyKey("customer-1", "purchase-1", tx);

  assert.equal(result, existing);
  assert.deepEqual(parameters.where, {
    customerId_idempotencyKey: {
      customerId: "customer-1",
      idempotencyKey: "purchase-1",
    },
  });
});
