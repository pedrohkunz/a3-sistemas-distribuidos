import { EventRepository } from "../repositories/EventRepository.js";
import { TicketTypeRepository } from "../repositories/TicketTypeRepository.js";
import { EventWithoutTicketTypesError } from "../errors/EventWithoutTicketTypesError.js";
import { EventStatus } from "../enums/eventStatus.js";
import { Role } from "../enums/role.js";
import { EventNotFoundError } from "../errors/EventNotFoundError.js";
import { EventNotEditableError } from "../errors/EventNotEditableError.js";
import { EventNotDeletableError } from "../errors/EventNotDeletableError.js";
import { EventAlreadyStartedError } from "../errors/EventAlreadyStartedError.js";
import { InvalidEventPeriodError } from "../errors/InvalidEventPeriodError.js";
import { InvalidEventStatusTransitionError } from "../errors/InvalidEventStatusTransitionError.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";
import { PreconditionFailedError } from "../errors/PreconditionFailedError.js";

export class EventService {

  static async list({ page, limit, city, from, to }) {
    const where = {
      status: EventStatus.PUBLISHED,
      ...(city && { city: { equals: city, mode: "insensitive" } }),
      ...((from || to) && { startsAt: { ...(from && { gte: from }), ...(to && { lte: to }) } }),
    };
    return EventService.#paginate({ page, limit, where, orderBy: { startsAt: "asc" } });
  }

  static async listMine(organizerId, { page, limit, status }) {
    const where = { organizerId, ...(status && { status }) };
    return EventService.#paginate({ page, limit, where, orderBy: { startsAt: "asc" } });
  }

  static async getById(id, user) {
    const event = await EventRepository.find(id);
    if (!event) throw new EventNotFoundError();
    if (event.status !== EventStatus.PUBLISHED && !EventService.#canManage(event, user)) throw new EventNotFoundError();
    return event;
  }

  static async getManageable(id, user) {
    const event = await EventRepository.find(id);
    if (!event) throw new EventNotFoundError();
    if (!EventService.#canManage(event, user)) throw new ForbiddenError("Apenas o organizador do evento ou um admin pode alterá-lo", "NOT_EVENT_OWNER");
    return event;
  }

  static async create(organizerId, data) {
    return EventRepository.create({ ...data, organizerId });
  }

  static async update(id, user, expectedVersion, data) {
    const event = await EventService.#findForWrite(id, user, expectedVersion);
    if (event.status === EventStatus.CANCELED) throw new EventNotEditableError();

    const startsAt = data.startsAt ?? event.startsAt;
    const endsAt = data.endsAt ?? event.endsAt;
    if (endsAt <= startsAt) throw new InvalidEventPeriodError();

    return EventService.#updateVersioned(id, expectedVersion, data);
  }

  static async publish(id, user, expectedVersion) {
    const event = await EventService.#findForWrite(id, user, expectedVersion);
    if (event.status !== EventStatus.DRAFT) throw new InvalidEventStatusTransitionError();
    if (event.startsAt <= new Date()) throw new EventAlreadyStartedError();
    if (!(await TicketTypeRepository.existsByEvent(id))) throw new EventWithoutTicketTypesError();

    return EventService.#updateVersioned(id, expectedVersion, { status: EventStatus.PUBLISHED });
  }

  static async cancel(id, user, expectedVersion) {
    const event = await EventService.#findForWrite(id, user, expectedVersion);
    if (event.status === EventStatus.CANCELED) throw new InvalidEventStatusTransitionError();

    return EventService.#updateVersioned(id, expectedVersion, { status: EventStatus.CANCELED });
  }

  static async remove(id, user, expectedVersion) {
    const event = await EventService.#findForWrite(id, user, expectedVersion);
    if (event.status !== EventStatus.DRAFT) throw new EventNotDeletableError();

    const { count } = await EventRepository.delete(id, expectedVersion);
    if (count === 0) await EventService.#throwConflictOrNotFound(id);
  }

  static async #paginate({ page, limit, where, orderBy }) {
    const skip = (page - 1) * limit;
    const { data, total } = await EventRepository.findManyPaginated({ skip, take: limit, where, orderBy });
    return { data, total, page, limit };
  }

  static #canManage(event, user) {
    return Boolean(user) && (user.role === Role.ADMIN || event.organizerId === user.id);
  }

  static async #findForWrite(id, user, expectedVersion) {
    const event = await EventService.getManageable(id, user);
    if (event.version !== expectedVersion) throw new PreconditionFailedError("A versão informada não confere com a atual", "VERSION_MISMATCH");
    return event;
  }

  static async #updateVersioned(id, expectedVersion, data) {
    const { count } = await EventRepository.update(id, expectedVersion, data);
    if (count === 0) await EventService.#throwConflictOrNotFound(id);
    return EventRepository.find(id);
  }

  static async #throwConflictOrNotFound(id) {
    const existing = await EventRepository.find(id);
    if (!existing) throw new EventNotFoundError();
    throw new PreconditionFailedError("A versão informada não confere com a atual", "VERSION_MISMATCH");
  }
}
