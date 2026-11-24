import assert from "node:assert/strict";
import test from "node:test";
import { OrderRepository } from "../src/repositories/OrderRepository.js";
import { TicketTypeRepository } from "../src/repositories/TicketTypeRepository.js";
import { authorize, authenticate } from "../src/middlewares/auth.middleware.js";
import { requireIfMatch, requireIdempotencyKey } from "../src/middlewares/concurrency.middleware.js";
import { ForbiddenError } from "../src/errors/ForbiddenError.js";
import { Role } from "../src/enums/role.js";

test("cancel conditionally changes an order only when it is confirmed", async () => {
  let parameters;
  const tx = {
    order: {
      updateMany: async (value) => {
        parameters = value;
        return { count: 1 };
      },
    },
  };

  const result = await OrderRepository.cancel("order-1", tx);

  assert.equal(result.count, 1);
  assert.deepEqual(parameters.where, { id: "order-1", status: "CONFIRMED" });
  assert.equal(parameters.data.status, "CANCELED");
});

test("incrementAvailable restores the requested quantity", async () => {
  let parameters;
  const tx = {
    ticketType: {
      updateMany: async (value) => {
        parameters = value;
        return { count: 1 };
      },
    },
  };

  await TicketTypeRepository.incrementAvailable("ticket-1", 3, tx);

  assert.deepEqual(parameters, {
    where: { id: "ticket-1" },
    data: { availableQuantity: { increment: 3 } },
  });
});

test("authorize rejects a customer from an organizer route", () => {
  const middleware = authorize(Role.ORGANIZER, Role.ADMIN);
  const req = { user: { id: "customer-1", role: Role.CUSTOMER } };

  let error;
  middleware(req, {}, (value) => {
    error = value;
  });

  assert.ok(error instanceof ForbiddenError);
});

test("authenticate rejects a missing bearer token", async () => {
  const req = { headers: {} };
  let error;

  await authenticate(req, {}, (value) => {
    error = value;
  });

  assert.equal(error.code, "MISSING_TOKEN");
});

test("requireIfMatch stores a valid optimistic version", () => {
  const req = { headers: { "if-match": '"4"' } };
  let nextCalled = false;

  requireIfMatch(req, {}, (error) => {
    assert.equal(error, undefined);
    nextCalled = true;
  });

  assert.equal(req.expectedVersion, 4);
  assert.equal(nextCalled, true);
});

test("requireIdempotencyKey rejects an empty key", () => {
  const req = { headers: { "idempotency-key": "  " } };
  let error;

  requireIdempotencyKey(req, {}, (value) => {
    error = value;
  });

  assert.equal(error.code, "IDEMPOTENCY_KEY_INVALID");
});
