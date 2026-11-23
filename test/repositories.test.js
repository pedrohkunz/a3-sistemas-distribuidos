import assert from "node:assert/strict";
import test from "node:test";
import { BaseRepository } from "../src/repositories/BaseRepository.js";
import { EventRepository } from "../src/repositories/EventRepository.js";
import { TicketTypeRepository } from "../src/repositories/TicketTypeRepository.js";
import { OrderRepository } from "../src/repositories/OrderRepository.js";
import { OrderItemRepository } from "../src/repositories/OrderItemRepository.js";
import { UserRepository } from "../src/repositories/UserRepository.js";

test("BaseRepository performs generic CRUD and pagination", async () => {
  class ExampleRepository extends BaseRepository {
    static modelName = "example";
  }

  const tx = {
    example: {
      findUnique: async () => ({ id: "1" }),
      findMany: async () => [{ id: "1" }],
      count: async () => 1,
      create: async ({ data }) => data,
      updateMany: async (value) => ({ count: 1, value }),
      deleteMany: async () => ({ count: 1 }),
    },
  };

  assert.equal((await ExampleRepository.find("1", tx)).id, "1");
  assert.deepEqual(await ExampleRepository.findManyPaginated({ skip: 0, take: 20 }, tx), { data: [{ id: "1" }], total: 1 });
  assert.deepEqual(await ExampleRepository.create({ name: "Example" }, tx), { name: "Example" });
  assert.equal((await ExampleRepository.update("1", 1, { name: "Updated" }, tx)).count, 1);
  assert.equal((await ExampleRepository.delete("1", 1, tx)).count, 1);
});

test("EventRepository detects organizer dependencies", async () => {
  const tx = { event: { findFirst: async () => ({ id: "event-1" }) } };
  assert.equal(await EventRepository.existsByOrganizer("organizer-1", tx), true);
});

test("TicketTypeRepository supports quantity adjustment and lookup", async () => {
  let updateParameters;
  const tx = {
    ticketType: {
      findUnique: async () => ({ id: "ticket-1" }),
      findMany: async () => [{ id: "ticket-1" }],
      updateMany: async (value) => {
        updateParameters = value;
        return { count: 1 };
      },
    },
  };

  assert.equal((await TicketTypeRepository.findWithEvent("ticket-1", tx)).id, "ticket-1");
  assert.equal((await TicketTypeRepository.findByEvent("event-1", tx))[0].id, "ticket-1");

  await TicketTypeRepository.updateWithQuantityDelta("ticket-1", 2, { totalQuantity: 30 }, 10, tx);
  assert.deepEqual(updateParameters.where, {
    id: "ticket-1",
    version: 2,
    availableQuantity: { gte: 0 },
  });
  assert.equal(updateParameters.data.availableQuantity.increment, 10);
});

test("OrderRepository creates items and checks idempotency and customer dependencies", async () => {
  let createParameters;
  let findUniqueParameters;
  const tx = {
    order: {
      create: async (value) => {
        createParameters = value;
        return { id: "order-1" };
      },
      findUnique: async (value) => {
        findUniqueParameters = value;
        return { id: "order-1" };
      },
      findFirst: async () => ({ id: "order-1" }),
      updateMany: async () => ({ count: 1 }),
    },
  };

  await OrderRepository.createWithItems({
    customerId: "customer-1",
    idempotencyKey: "key-1",
    totalCents: 2000,
    items: [{ ticketTypeId: "ticket-1", quantity: 2, unitPriceCents: 1000 }],
  }, tx);
  assert.equal(createParameters.data.totalCents, 2000);
  assert.equal(createParameters.data.items.create.length, 1);

  await OrderRepository.findByIdempotencyKey("customer-1", "key-1", tx);
  assert.equal(findUniqueParameters.where.customerId_idempotencyKey.idempotencyKey, "key-1");
  assert.equal(await OrderRepository.existsByCustomer("customer-1", tx), true);
  assert.equal((await OrderRepository.cancel("order-1", tx)).count, 1);
});

test("OrderItemRepository and UserRepository detect dependencies", async () => {
  const tx = {
    orderItem: { findFirst: async () => ({ id: "item-1" }) },
    user: { upsert: async (value) => value.create },
  };

  assert.equal(await OrderItemRepository.existsByTicketType("ticket-1", tx), true);
  assert.equal((await UserRepository.upsertByFirebaseUid({
    firebaseUid: "firebase-1",
    email: "user@example.com",
    name: "User",
  }, tx)).firebaseUid, "firebase-1");
});
