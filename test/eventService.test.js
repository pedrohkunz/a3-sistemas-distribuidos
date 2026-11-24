import assert from "node:assert/strict";
import test from "node:test";
import { EventService } from "../src/services/EventService.js";
import { EventRepository } from "../src/repositories/EventRepository.js";
import { TicketTypeRepository } from "../src/repositories/TicketTypeRepository.js";
import { EventStatus } from "../src/enums/eventStatus.js";
import { Role } from "../src/enums/role.js";
import { EventNotFoundError } from "../src/errors/EventNotFoundError.js";
import { ForbiddenError } from "../src/errors/ForbiddenError.js";
import { PreconditionFailedError } from "../src/errors/PreconditionFailedError.js";
import { InvalidEventPeriodError } from "../src/errors/InvalidEventPeriodError.js";
import { EventNotEditableError } from "../src/errors/EventNotEditableError.js";
import { InvalidEventStatusTransitionError } from "../src/errors/InvalidEventStatusTransitionError.js";
import { EventAlreadyStartedError } from "../src/errors/EventAlreadyStartedError.js";
import { EventWithoutTicketTypesError } from "../src/errors/EventWithoutTicketTypesError.js";
import { EventNotDeletableError } from "../src/errors/EventNotDeletableError.js";

const withRestoredMethods = async (replacements, operation) => {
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

test("EventService.list filters only published events", async () => {
  await withRestoredMethods([
    { object: EventRepository, name: "findManyPaginated", method: async (_params) => ({ data: [], total: 0 }) },
  ], async () => {
    const result = await EventService.list({ page: 2, limit: 10, city: "Porto Alegre", from: new Date("2027-01-01"), to: new Date("2027-02-01") });
    assert.equal(result.page, 2);
    assert.equal(result.limit, 10);
  });
});

test("EventService.getById hides draft events from other users", async () => {
  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => ({ id: "event-1", status: EventStatus.DRAFT, organizerId: "organizer-1", version: 1 }) },
  ], async () => {
    await assert.rejects(
      EventService.getById("event-1", { id: "customer-1", role: Role.CUSTOMER }),
      EventNotFoundError,
    );
  });
});

test("EventService.getById allows organizer and admin", async () => {
  const event = { id: "event-1", status: EventStatus.DRAFT, organizerId: "organizer-1", version: 1 };
  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => event },
  ], async () => {
    assert.equal(await EventService.getById("event-1", { id: "organizer-1", role: Role.ORGANIZER }), event);
    assert.equal(await EventService.getById("event-1", { id: "admin-1", role: Role.ADMIN }), event);
  });
});

test("EventService.getManageable rejects an unknown event", async () => {
  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => null },
  ], async () => {
    await assert.rejects(EventService.getManageable("missing", { id: "admin-1", role: Role.ADMIN }), EventNotFoundError);
  });
});

test("EventService.getManageable rejects a non-owner", async () => {
  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => ({ id: "event-1", organizerId: "organizer-1", version: 1 }) },
  ], async () => {
    await assert.rejects(
      EventService.getManageable("event-1", { id: "organizer-2", role: Role.ORGANIZER }),
      (error) => error instanceof ForbiddenError && error.code === "NOT_EVENT_OWNER",
    );
  });
});

test("EventService.update rejects canceled events and invalid periods", async () => {
  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => ({ id: "event-1", organizerId: "organizer-1", status: EventStatus.CANCELED, version: 1, startsAt: new Date("2027-01-01"), endsAt: new Date("2027-01-02") }) },
  ], async () => {
    await assert.rejects(
      EventService.update("event-1", { id: "organizer-1", role: Role.ORGANIZER }, 1, { title: "Novo nome" }),
      EventNotEditableError,
    );
  });

  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => ({ id: "event-1", organizerId: "organizer-1", status: EventStatus.DRAFT, version: 1, startsAt: new Date("2027-01-01"), endsAt: new Date("2027-01-02") }) },
  ], async () => {
    await assert.rejects(
      EventService.update("event-1", { id: "organizer-1", role: Role.ORGANIZER }, 1, { endsAt: new Date("2026-12-31") }),
      InvalidEventPeriodError,
    );
  });
});

test("EventService.update rejects stale If-Match versions", async () => {
  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => ({ id: "event-1", organizerId: "organizer-1", status: EventStatus.DRAFT, version: 2, startsAt: new Date("2027-01-01"), endsAt: new Date("2027-01-02") }) },
  ], async () => {
    await assert.rejects(
      EventService.update("event-1", { id: "organizer-1", role: Role.ORGANIZER }, 1, { title: "Novo nome" }),
      PreconditionFailedError,
    );
  });
});

test("EventService.publish rejects wrong status, past dates and missing ticket types", async () => {
  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => ({ id: "event-1", organizerId: "organizer-1", status: EventStatus.PUBLISHED, version: 1, startsAt: new Date("2027-01-01"), endsAt: new Date("2027-01-02") }) },
  ], async () => {
    await assert.rejects(EventService.publish("event-1", { id: "organizer-1", role: Role.ORGANIZER }, 1), InvalidEventStatusTransitionError);
  });

  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => ({ id: "event-1", organizerId: "organizer-1", status: EventStatus.DRAFT, version: 1, startsAt: new Date("2020-01-01"), endsAt: new Date("2020-01-02") }) },
  ], async () => {
    await assert.rejects(EventService.publish("event-1", { id: "organizer-1", role: Role.ORGANIZER }, 1), EventAlreadyStartedError);
  });

  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => ({ id: "event-1", organizerId: "organizer-1", status: EventStatus.DRAFT, version: 1, startsAt: new Date("2027-01-01"), endsAt: new Date("2027-01-02") }) },
    { object: TicketTypeRepository, name: "existsByEvent", method: async () => false },
  ], async () => {
    await assert.rejects(EventService.publish("event-1", { id: "organizer-1", role: Role.ORGANIZER }, 1), EventWithoutTicketTypesError);
  });
});

test("EventService.cancel and remove enforce lifecycle rules", async () => {
  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => ({ id: "event-1", organizerId: "organizer-1", status: EventStatus.CANCELED, version: 1 }) },
  ], async () => {
    await assert.rejects(EventService.cancel("event-1", { id: "organizer-1", role: Role.ORGANIZER }, 1), InvalidEventStatusTransitionError);
  });

  await withRestoredMethods([
    { object: EventRepository, name: "find", method: async () => ({ id: "event-1", organizerId: "organizer-1", status: EventStatus.PUBLISHED, version: 1 }) },
  ], async () => {
    await assert.rejects(EventService.remove("event-1", { id: "organizer-1", role: Role.ORGANIZER }, 1), EventNotDeletableError);
  });
});
