import assert from "node:assert/strict";
import test from "node:test";
import { AuthValidator } from "../src/validators/AuthValidator.js";
import { EventValidator } from "../src/validators/EventValidator.js";
import { OrderValidator } from "../src/validators/OrderValidator.js";
import { TicketTypeValidator } from "../src/validators/TicketTypeValidator.js";
import { UserValidator } from "../src/validators/UserValidator.js";
import { ValidationError } from "../src/errors/ValidationError.js";

test("AuthValidator accepts signup and signin and rejects malformed credentials", () => {
  assert.equal(AuthValidator.validateSignup({
    name: "Ana",
    email: "ana@example.com",
    password: "123456",
  }).email, "ana@example.com");
  assert.equal(AuthValidator.validateSignin({
    email: "ana@example.com",
    password: "123456",
  }).email, "ana@example.com");
  assert.throws(() => AuthValidator.validateSignup({ name: "", email: "x", password: "123" }), ValidationError);
});

test("EventValidator validates pagination, period and future start", () => {
  const created = EventValidator.validateCreate({
    title: "Show de rock",
    description: "Descrição",
    venue: "Arena",
    city: "Porto Alegre",
    startsAt: "2027-12-20T20:00:00.000Z",
    endsAt: "2027-12-21T02:00:00.000Z",
  });
  assert.equal(created.title, "Show de rock");

  assert.throws(() => EventValidator.validateCreate({
    title: "Show",
    venue: "Arena",
    city: "Porto Alegre",
    startsAt: "2027-12-20T20:00:00.000Z",
    endsAt: "2027-12-19T20:00:00.000Z",
  }), ValidationError);

  assert.throws(() => EventValidator.validateUpdate({}), ValidationError);
  assert.throws(() => EventValidator.validateListQuery({ page: 0 }), ValidationError);
  assert.throws(() => EventValidator.validateListQuery({ page: 1, limit: 20, from: "2027-02-01", to: "2027-01-01" }), ValidationError);
});

test("OrderValidator validates quantity, UUID and unique items", () => {
  const valid = OrderValidator.validateCreate({
    items: [{ ticketTypeId: "36fc66b1-9a3e-42b4-a1b0-21f2fd1f3a2b", quantity: 10 }],
  });
  assert.equal(valid.items[0].quantity, 10);

  assert.throws(() => OrderValidator.validateCreate({ items: [] }), ValidationError);
  assert.throws(() => OrderValidator.validateCreate({ items: [{ ticketTypeId: "invalid", quantity: 1 }] }), ValidationError);
  assert.throws(() => OrderValidator.validateCreate({ items: [{ ticketTypeId: "36fc66b1-9a3e-42b4-a1b0-21f2fd1f3a2b", quantity: 11 }] }), ValidationError);
  assert.throws(() => OrderValidator.validateListQuery({ page: -1 }), ValidationError);
});

test("TicketTypeValidator validates create and update fields", () => {
  assert.deepEqual(TicketTypeValidator.validateCreate({
    name: "  VIP ",
    priceCents: 15000,
    totalQuantity: 20,
  }), { name: "VIP", priceCents: 15000, totalQuantity: 20 });

  assert.throws(() => TicketTypeValidator.validateCreate({ name: "VIP", priceCents: -1, totalQuantity: 20 }), ValidationError);
  assert.throws(() => TicketTypeValidator.validateCreate({ name: "VIP", priceCents: 15000, totalQuantity: 100001 }), ValidationError);
  assert.throws(() => TicketTypeValidator.validateUpdate({}), ValidationError);
});

test("UserValidator validates pagination and role values", () => {
  assert.deepEqual(UserValidator.validateListQuery({ page: "2", limit: "10" }), { page: 2, limit: 10 });
  assert.deepEqual(UserValidator.validateUpdateRole({ role: "ADMIN" }), { role: "ADMIN" });
  assert.throws(() => UserValidator.validateListQuery({ limit: 101 }), ValidationError);
  assert.throws(() => UserValidator.validateUpdateRole({ role: "OWNER" }), ValidationError);
});
