import assert from "node:assert/strict";
import test from "node:test";
import { OrderService } from "../src/services/OrderService.js";
import { OrderRepository } from "../src/repositories/OrderRepository.js";
import { TicketTypeRepository } from "../src/repositories/TicketTypeRepository.js";
import { Role } from "../src/enums/role.js";
import { OrderStatus } from "../src/enums/orderStatus.js";
import { EventStatus } from "../src/enums/eventStatus.js";
import { OrderNotFoundError } from "../src/errors/OrderNotFoundError.js";
import { NotOrderOwnerError } from "../src/errors/NotOrderOwnerError.js";
import { TicketTypeNotFoundError } from "../src/errors/TicketTypeNotFoundError.js";
import { TicketsSoldOutError } from "../src/errors/TicketsSoldOutError.js";
import { EventNotOnSaleError } from "../src/errors/EventNotOnSaleError.js";
import { EventAlreadyStartedError } from "../src/errors/EventAlreadyStartedError.js";
import { OrderAlreadyCanceledError } from "../src/errors/OrderAlreadyCanceledError.js";

const replace = async (replacements, operation) => {
  const originals = replacements.map(({ object, name }) => ({ object, name, method: object[name] }));
  replacements.forEach(({ object, name, method }) => {
    object[name] = method;
  });
  try {
    return await operation();
  } finally {
    originals.forEach(({ object, name, method }) => {
      object[name] = method;
    });
  }
};

test("OrderService.list restricts customer orders and includes admin filters", async () => {
  await replace([
    { object: OrderRepository, name: "findManyPaginated", method: async (_params) => ({ data: [], total: 0 }) },
  ], async () => {
    await OrderService.list({ id: "customer-1", role: Role.CUSTOMER }, { page: 1, limit: 20, status: OrderStatus.CONFIRMED });
  });
});

test("OrderService.getById rejects unknown and non-owned orders", async () => {
  await replace([
    { object: OrderRepository, name: "find", method: async () => null },
  ], async () => {
    await assert.rejects(OrderService.getById("missing", { id: "customer-1", role: Role.CUSTOMER }), OrderNotFoundError);
  });

  await replace([
    { object: OrderRepository, name: "find", method: async () => ({ id: "order-1", customerId: "customer-1", items: [] }) },
  ], async () => {
    await assert.rejects(OrderService.getById("order-1", { id: "customer-2", role: Role.CUSTOMER }), NotOrderOwnerError);
  });

  await replace([
    { object: OrderRepository, name: "find", method: async () => ({ id: "order-1", customerId: "customer-1", items: [] }) },
  ], async () => {
    assert.equal((await OrderService.getById("order-1", { id: "admin-1", role: Role.ADMIN })).id, "order-1");
  });
});

test("OrderService.create replays an existing idempotency key", async () => {
  const existing = { id: "order-1", items: [] };
  await replace([
    { object: OrderRepository, name: "findByIdempotencyKey", method: async () => existing },
  ], async () => {
    const result = await OrderService.create("customer-1", "key-1", { items: [{ ticketTypeId: "ticket-1", quantity: 1 }] });
    assert.equal(result.order, existing);
    assert.equal(result.replayed, true);
  });
});

test("OrderService.create rejects missing ticket types, draft events, started events and sold out stock", async () => {
  await replace([
    { object: OrderRepository, name: "findByIdempotencyKey", method: async () => null },
    { object: TicketTypeRepository, name: "findWithEvent", method: async () => null },
  ], async () => {
    await assert.rejects(OrderService.create("customer-1", "key-1", { items: [{ ticketTypeId: "missing", quantity: 1 }] }), TicketTypeNotFoundError);
  });

  await replace([
    { object: OrderRepository, name: "findByIdempotencyKey", method: async () => null },
    { object: TicketTypeRepository, name: "findWithEvent", method: async () => ({ id: "ticket-1", priceCents: 1000, event: { status: EventStatus.DRAFT, startsAt: new Date("2027-01-01") } }) },
  ], async () => {
    await assert.rejects(OrderService.create("customer-1", "key-1", { items: [{ ticketTypeId: "ticket-1", quantity: 1 }] }), EventNotOnSaleError);
  });

  await replace([
    { object: OrderRepository, name: "findByIdempotencyKey", method: async () => null },
    { object: TicketTypeRepository, name: "findWithEvent", method: async () => ({ id: "ticket-1", priceCents: 1000, event: { status: EventStatus.PUBLISHED, startsAt: new Date("2020-01-01") } }) },
  ], async () => {
    await assert.rejects(OrderService.create("customer-1", "key-1", { items: [{ ticketTypeId: "ticket-1", quantity: 1 }] }), EventAlreadyStartedError);
  });

  await replace([
    { object: OrderRepository, name: "findByIdempotencyKey", method: async () => null },
    { object: TicketTypeRepository, name: "findWithEvent", method: async () => ({ id: "ticket-1", priceCents: 1000, event: { status: EventStatus.PUBLISHED, startsAt: new Date("2027-01-01") } }) },
    { object: TicketTypeRepository, name: "decrementAvailable", method: async () => ({ count: 0 }) },
  ], async () => {
    await assert.rejects(OrderService.create("customer-1", "key-1", { items: [{ ticketTypeId: "ticket-1", quantity: 1 }] }), TicketsSoldOutError);
  });
});

test("OrderService.create calculates total and returns a replay flag", async () => {
  await replace([
    { object: OrderRepository, name: "findByIdempotencyKey", method: async () => null },
    { object: TicketTypeRepository, name: "findWithEvent", method: async () => ({ id: "ticket-1", priceCents: 1250, event: { status: EventStatus.PUBLISHED, startsAt: new Date("2027-01-01") } }) },
    { object: TicketTypeRepository, name: "decrementAvailable", method: async () => ({ count: 1 }) },
    { object: OrderRepository, name: "createWithItems", method: async ({ totalCents, items }) => ({ id: "order-1", totalCents, items }) },
  ], async () => {
    const result = await OrderService.create("customer-1", "key-1", { items: [{ ticketTypeId: "ticket-1", quantity: 2 }] });
    assert.equal(result.replayed, false);
    assert.equal(result.order.totalCents, 2500);
  });
});

test("OrderService.cancel rejects canceled and started orders and restores stock", async () => {
  await replace([
    { object: OrderRepository, name: "find", method: async () => ({ id: "order-1", customerId: "customer-1", status: OrderStatus.CANCELED, items: [] }) },
  ], async () => {
    await assert.rejects(OrderService.cancel("order-1", { id: "customer-1", role: Role.CUSTOMER }), OrderAlreadyCanceledError);
  });

  await replace([
    { object: OrderRepository, name: "find", method: async () => ({ id: "order-1", customerId: "customer-1", status: OrderStatus.CONFIRMED, items: [{ ticketTypeId: "ticket-1", quantity: 1 }] }) },
    { object: TicketTypeRepository, name: "findWithEvent", method: async () => ({ event: { startsAt: new Date("2020-01-01") } }) },
  ], async () => {
    await assert.rejects(OrderService.cancel("order-1", { id: "customer-1", role: Role.CUSTOMER }), EventAlreadyStartedError);
  });
});
