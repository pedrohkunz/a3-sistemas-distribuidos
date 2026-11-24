import assert from "node:assert/strict";
import test from "node:test";
import { OrderService } from "../src/services/OrderService.js";
import { OrderRepository } from "../src/repositories/OrderRepository.js";
import { TicketTypeRepository } from "../src/repositories/TicketTypeRepository.js";
import { TicketRepository } from "../src/repositories/TicketRepository.js";
import { OrderItemResponseDTO } from "../src/dtos/OrderItemResponseDTO.js";
import { EventStatus } from "../src/enums/eventStatus.js";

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

test("TicketRepository.deleteByOrder removes tickets of every item of the order", async () => {
  let parameters;
  const tx = {
    ticket: {
      deleteMany: async (value) => {
        parameters = value;
        return { count: 3 };
      },
    },
  };

  const result = await TicketRepository.deleteByOrder("order-1", tx);

  assert.equal(result.count, 3);
  assert.deepEqual(parameters, { where: { orderItem: { orderId: "order-1" } } });
});

test("OrderItemResponseDTO exposes only id and code of each ticket", () => {
  const dto = new OrderItemResponseDTO({
    id: "item-1",
    ticketTypeId: "ticket-type-1",
    quantity: 2,
    unitPriceCents: 1000,
    tickets: [
      { id: "t-1", code: "code-1", orderItemId: "item-1" },
      { id: "t-2", code: "code-2", orderItemId: "item-1" },
    ],
  });

  assert.equal(dto.subtotalCents, 2000);
  assert.deepEqual(dto.tickets.map((ticket) => ({ ...ticket })), [
    { id: "t-1", code: "code-1" },
    { id: "t-2", code: "code-2" },
  ]);
});

test("OrderItemResponseDTO defaults tickets to an empty list when absent", () => {
  const dto = new OrderItemResponseDTO({ id: "item-1", ticketTypeId: "ticket-type-1", quantity: 1, unitPriceCents: 500 });
  assert.deepEqual(dto.tickets, []);
});

test("OrderService.create emits one ticket per purchased unit", async () => {
  let createdItems;
  await replace([
    { object: OrderRepository, name: "findByIdempotencyKey", method: async () => null },
    { object: TicketTypeRepository, name: "findWithEvent", method: async () => ({ id: "ticket-type-1", priceCents: 1000, event: { status: EventStatus.PUBLISHED, startsAt: new Date("2027-01-01") } }) },
    { object: TicketTypeRepository, name: "decrementAvailable", method: async () => ({ count: 1 }) },
    { object: OrderRepository, name: "createWithItems", method: async ({ items }) => {
      createdItems = items;
      return { id: "order-1", items };
    } },
  ], async () => {
    await OrderService.create("customer-1", "key-1", { items: [{ ticketTypeId: "ticket-type-1", quantity: 3 }] });
  });

  assert.equal(createdItems.length, 1);
  assert.equal(createdItems[0].tickets.create.length, 3);
  createdItems[0].tickets.create.forEach(({ code }) => assert.equal(typeof code, "string"));
});
