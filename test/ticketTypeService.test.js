import assert from "node:assert/strict";
import test from "node:test";
import { TicketTypeService } from "../src/services/TicketTypeService.js";
import { TicketTypeRepository } from "../src/repositories/TicketTypeRepository.js";
import { OrderItemRepository } from "../src/repositories/OrderItemRepository.js";
import { EventService } from "../src/services/EventService.js";
import { Role } from "../src/enums/role.js";
import { EventStatus } from "../src/enums/eventStatus.js";
import { TicketTypeNotFoundError } from "../src/errors/TicketTypeNotFoundError.js";
import { TicketTypeAlreadyExistsError } from "../src/errors/TicketTypeAlreadyExistsError.js";
import { TicketQuantityBelowSoldError } from "../src/errors/TicketQuantityBelowSoldError.js";
import { TicketTypeHasSalesError } from "../src/errors/TicketTypeHasSalesError.js";
import { PreconditionFailedError } from "../src/errors/PreconditionFailedError.js";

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

test("TicketTypeService.create sets available quantity and rejects duplicate names", async () => {
  await replace([
    { object: EventService, name: "getManageable", method: async () => ({ id: "event-1", status: EventStatus.PUBLISHED }) },
    { object: TicketTypeRepository, name: "findByName", method: async () => null },
    { object: TicketTypeRepository, name: "create", method: async (data) => ({ id: "ticket-1", version: 1, ...data }) },
  ], async () => {
    const ticket = await TicketTypeService.create("event-1", { id: "organizer-1", role: Role.ORGANIZER }, {
      name: "VIP",
      priceCents: 15000,
      totalQuantity: 20,
    });
    assert.equal(ticket.availableQuantity, 20);
  });

  await replace([
    { object: EventService, name: "getManageable", method: async () => ({ id: "event-1", status: EventStatus.PUBLISHED }) },
    { object: TicketTypeRepository, name: "findByName", method: async () => ({ id: "ticket-old" }) },
  ], async () => {
    await assert.rejects(
      TicketTypeService.create("event-1", { id: "organizer-1", role: Role.ORGANIZER }, { name: "VIP", priceCents: 15000, totalQuantity: 20 }),
      TicketTypeAlreadyExistsError,
    );
  });
});

test("TicketTypeService.update rejects unknown, stale and below-sold quantities", async () => {
  await replace([
    { object: TicketTypeRepository, name: "find", method: async () => null },
  ], async () => {
    await assert.rejects(TicketTypeService.update("missing", { id: "admin-1", role: Role.ADMIN }, 1, { name: "VIP" }), TicketTypeNotFoundError);
  });

  await replace([
    { object: TicketTypeRepository, name: "find", method: async () => ({ id: "ticket-1", eventId: "event-1", name: "Pista", totalQuantity: 20, availableQuantity: 15, version: 2 }) },
    { object: EventService, name: "getManageable", method: async () => ({ id: "event-1", status: EventStatus.PUBLISHED }) },
  ], async () => {
    await assert.rejects(TicketTypeService.update("ticket-1", { id: "organizer-1", role: Role.ORGANIZER }, 1, { name: "VIP" }), PreconditionFailedError);
  });

  await replace([
    { object: TicketTypeRepository, name: "find", method: async () => ({ id: "ticket-1", eventId: "event-1", name: "Pista", totalQuantity: 20, availableQuantity: 5, version: 1 }) },
    { object: EventService, name: "getManageable", method: async () => ({ id: "event-1", status: EventStatus.PUBLISHED }) },
  ], async () => {
    await assert.rejects(TicketTypeService.update("ticket-1", { id: "organizer-1", role: Role.ORGANIZER }, 1, { totalQuantity: 2 }), TicketQuantityBelowSoldError);
  });
});

test("TicketTypeService.remove rejects sales and allows unsold deletion", async () => {
  await replace([
    { object: TicketTypeRepository, name: "find", method: async () => ({ id: "ticket-1", eventId: "event-1", name: "Pista", totalQuantity: 20, availableQuantity: 15, version: 1 }) },
    { object: EventService, name: "getManageable", method: async () => ({ id: "event-1", status: EventStatus.PUBLISHED }) },
  ], async () => {
    await assert.rejects(TicketTypeService.remove("ticket-1", { id: "organizer-1", role: Role.ORGANIZER }, 1), TicketTypeHasSalesError);
  });

  await replace([
    { object: TicketTypeRepository, name: "find", method: async () => ({ id: "ticket-1", eventId: "event-1", name: "Pista", totalQuantity: 20, availableQuantity: 20, version: 1 }) },
    { object: EventService, name: "getManageable", method: async () => ({ id: "event-1", status: EventStatus.PUBLISHED }) },
    { object: OrderItemRepository, name: "existsByTicketType", method: async () => false },
    { object: TicketTypeRepository, name: "deleteUnsold", method: async () => ({ count: 1 }) },
  ], async () => {
    await TicketTypeService.remove("ticket-1", { id: "organizer-1", role: Role.ORGANIZER }, 1);
  });
});
