import { TicketTypeRepository } from "../repositories/TicketTypeRepository.js";
import { OrderItemRepository } from "../repositories/OrderItemRepository.js";
import { EventService } from "./EventService.js";
import { EventStatus } from "../enums/eventStatus.js";
import { TicketTypeNotFoundError } from "../errors/TicketTypeNotFoundError.js";
import { TicketTypeAlreadyExistsError } from "../errors/TicketTypeAlreadyExistsError.js";
import { TicketQuantityBelowSoldError } from "../errors/TicketQuantityBelowSoldError.js";
import { TicketTypeHasSalesError } from "../errors/TicketTypeHasSalesError.js";
import { EventNotEditableError } from "../errors/EventNotEditableError.js";
import { PreconditionFailedError } from "../errors/PreconditionFailedError.js";

export class TicketTypeService {

  static async listByEvent(eventId, user) {
    await EventService.getById(eventId, user);
    return TicketTypeRepository.findByEvent(eventId);
  }

  static async create(eventId, user, { name, priceCents, totalQuantity }) {
    const event = await EventService.getManageable(eventId, user);
    if (event.status === EventStatus.CANCELED) throw new EventNotEditableError();
    await TicketTypeService.#assertNameAvailable(eventId, name);

    return TicketTypeRepository.create({ eventId, name, priceCents, totalQuantity, availableQuantity: totalQuantity });
  }

  static async update(id, user, expectedVersion, data) {
    const ticketType = await TicketTypeService.#findForWrite(id, user, expectedVersion);
    if (data.name && data.name !== ticketType.name) await TicketTypeService.#assertNameAvailable(ticketType.eventId, data.name);

    const quantityDelta = data.totalQuantity === undefined ? 0 : data.totalQuantity - ticketType.totalQuantity;
    if (ticketType.availableQuantity + quantityDelta < 0) throw new TicketQuantityBelowSoldError();

    const { count } = await TicketTypeRepository.updateWithQuantityDelta(id, expectedVersion, data, quantityDelta);
    if (count === 0) await TicketTypeService.#throwWriteFailure(id, expectedVersion, new TicketQuantityBelowSoldError());
    return TicketTypeRepository.find(id);
  }

  static async remove(id, user, expectedVersion) {
    const ticketType = await TicketTypeService.#findForWrite(id, user, expectedVersion);
    if (ticketType.availableQuantity !== ticketType.totalQuantity) throw new TicketTypeHasSalesError();
    if (await OrderItemRepository.existsByTicketType(id)) throw new TicketTypeHasSalesError();

    const { count } = await TicketTypeRepository.deleteUnsold(id, expectedVersion, ticketType.totalQuantity);
    if (count === 0) await TicketTypeService.#throwWriteFailure(id, expectedVersion, new TicketTypeHasSalesError());
  }

  static async #findForWrite(id, user, expectedVersion) {
    const ticketType = await TicketTypeRepository.find(id);
    if (!ticketType) throw new TicketTypeNotFoundError();

    const event = await EventService.getManageable(ticketType.eventId, user);
    if (event.status === EventStatus.CANCELED) throw new EventNotEditableError();
    if (ticketType.version !== expectedVersion) throw new PreconditionFailedError("A versão informada não confere com a atual", "VERSION_MISMATCH");
    return ticketType;
  }

  static async #assertNameAvailable(eventId, name) {
    const existing = await TicketTypeRepository.findByName(eventId, name);
    if (existing) throw new TicketTypeAlreadyExistsError();
  }

  static async #throwWriteFailure(id, expectedVersion, stockError) {
    const current = await TicketTypeRepository.find(id);
    if (!current) throw new TicketTypeNotFoundError();
    if (current.version !== expectedVersion) throw new PreconditionFailedError("A versão informada não confere com a atual", "VERSION_MISMATCH");
    throw stockError;
  }
}
