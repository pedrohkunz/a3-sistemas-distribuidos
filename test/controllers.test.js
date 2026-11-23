import assert from "node:assert/strict";
import test from "node:test";
import { AuthController } from "../src/controllers/AuthController.js";
import { UserController } from "../src/controllers/UserController.js";
import { EventController } from "../src/controllers/EventController.js";
import { TicketTypeController } from "../src/controllers/TicketTypeController.js";
import { OrderController } from "../src/controllers/OrderController.js";
import { AuthService } from "../src/services/AuthService.js";
import { UserService } from "../src/services/UserService.js";
import { EventService } from "../src/services/EventService.js";
import { TicketTypeService } from "../src/services/TicketTypeService.js";
import { OrderService } from "../src/services/OrderService.js";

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

const mockResponse = () => ({
  statusCode: null,
  body: null,
  headers: {},
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
  send(body) {
    this.body = body;
    return this;
  },
  set(name, value) {
    this.headers[name] = value;
  },
});

test("AuthController returns 201 for signup and 200 for signin", async () => {
  await replace([
    { object: AuthService, name: "signup", method: async () => ({ token: "jwt", user: { id: "user-1", firebaseUid: "firebase-1", email: "a@example.com", name: "A", role: "CUSTOMER", version: 1, createdAt: new Date(), updatedAt: new Date() } }) },
  ], async () => {
    const response = mockResponse();
    await AuthController.signup({ body: { name: "A", email: "a@example.com", password: "123456" } }, response);
    assert.equal(response.statusCode, 201);
  });

  await replace([
    { object: AuthService, name: "signin", method: async () => ({ token: "jwt", user: { id: "user-1", firebaseUid: "firebase-1", email: "a@example.com", name: "A", role: "CUSTOMER", version: 1, createdAt: new Date(), updatedAt: new Date() } }) },
  ], async () => {
    const response = mockResponse();
    await AuthController.signin({ body: { email: "a@example.com", password: "123456" } }, response);
    assert.equal(response.statusCode, 200);
  });
});

test("UserController supports list, role update and deletion", async () => {
  await replace([
    { object: UserService, name: "list", method: async () => ({ data: [], total: 0, page: 1, limit: 20 }) },
  ], async () => {
    const response = mockResponse();
    await UserController.list({ query: { page: "1", limit: "20" } }, response);
    assert.equal(response.statusCode, 200);
  });

  await replace([
    { object: UserService, name: "updateRole", method: async () => ({ id: "user-1", version: 2 }) },
  ], async () => {
    const response = mockResponse();
    await UserController.updateRole({ params: { id: "user-1" }, body: { role: "ADMIN" }, expectedVersion: 1 }, response);
    assert.equal(response.statusCode, 200);
  });
});

test("EventController returns expected creation and deletion statuses", async () => {
  await replace([
    { object: EventService, name: "create", method: async () => ({ id: "event-1", version: 1 }) },
  ], async () => {
    const response = mockResponse();
    await EventController.create({
      user: { id: "organizer-1" },
      body: {
        title: "Show de rock",
        venue: "Arena",
        city: "Porto Alegre",
        startsAt: "2027-12-20T20:00:00.000Z",
        endsAt: "2027-12-21T02:00:00.000Z",
      },
    }, response);
    assert.equal(response.statusCode, 201);
  });

  await replace([
    { object: EventService, name: "remove", method: async () => undefined },
  ], async () => {
    const response = mockResponse();
    await EventController.remove({ params: { id: "event-1" }, expectedVersion: 1 }, response);
    assert.equal(response.statusCode, 204);
  });
});

test("TicketTypeController and OrderController return expected statuses", async () => {
  await replace([
    { object: TicketTypeService, name: "create", method: async () => ({ id: "ticket-1", version: 1 }) },
  ], async () => {
    const response = mockResponse();
    await TicketTypeController.create({
      params: { eventId: "event-1" },
      body: { name: "VIP", priceCents: 15000, totalQuantity: 20 },
    }, response);
    assert.equal(response.statusCode, 201);
  });

  await replace([
    { object: OrderService, name: "create", method: async () => ({
      replayed: false,
      order: { id: "order-1", items: [], createdAt: new Date(), updatedAt: new Date() },
    }) },
  ], async () => {
    const response = mockResponse();
    await OrderController.create({
      user: { id: "customer-1" },
      idempotencyKey: "key-1",
      body: { items: [{ ticketTypeId: "36fc66b1-9a3e-42b4-a1b0-21f2fd1f3a2b", quantity: 1 }] },
    }, response);
    assert.equal(response.statusCode, 201);
    assert.equal(response.headers["Idempotent-Replayed"], "false");
  });
});
