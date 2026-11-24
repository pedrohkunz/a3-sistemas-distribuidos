import { randomUUID } from "node:crypto";
import { OrderRepository } from "../repositories/OrderRepository.js";
import { TicketTypeRepository } from "../repositories/TicketTypeRepository.js";
import { TicketRepository } from "../repositories/TicketRepository.js";
import { serializableTransaction, transaction } from "../utils/transaction.js";
import { OrderStatus } from "../enums/orderStatus.js";
import { EventStatus } from "../enums/eventStatus.js";
import { Role } from "../enums/role.js";
import { OrderNotFoundError } from "../errors/OrderNotFoundError.js";
import { OrderAlreadyCanceledError } from "../errors/OrderAlreadyCanceledError.js";
import { NotOrderOwnerError } from "../errors/NotOrderOwnerError.js";
import { TicketTypeNotFoundError } from "../errors/TicketTypeNotFoundError.js";
import { TicketsSoldOutError } from "../errors/TicketsSoldOutError.js";
import { EventNotOnSaleError } from "../errors/EventNotOnSaleError.js";
import { EventAlreadyStartedError } from "../errors/EventAlreadyStartedError.js";

export class OrderService {

  static async list(user, { page, limit, status }) {
    const where = {
      ...(user.role !== Role.ADMIN && { customerId: user.id }),
      ...(status && { status }),
    };
    const skip = (page - 1) * limit;
    const { data, total } = await OrderRepository.findManyPaginated({ skip, take: limit, where, orderBy: { createdAt: "desc" } });
    return { data, total, page, limit };
  }

  static async getById(id, user) {
    const order = await OrderRepository.find(id);
    OrderService.#assertAccess(order, user);
    return order;
  }

  static async create(customerId, idempotencyKey, { items }) {
    return serializableTransaction(async (tx) => {
      const existing = await OrderRepository.findByIdempotencyKey(customerId, idempotencyKey, tx);
      if (existing) return { order: existing, replayed: true };

      const orderItems = [];
      for (const { ticketTypeId, quantity } of OrderService.#sortByTicketType(items)) {
        const ticketType = await OrderService.#reserveTickets(ticketTypeId, quantity, tx);
        orderItems.push({ ticketTypeId, quantity, unitPriceCents: ticketType.priceCents, tickets: { create: OrderService.#buildTickets(quantity) } });
      }

      const totalCents = orderItems.reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0);
      const order = await OrderRepository.createWithItems({ customerId, idempotencyKey, totalCents, items: orderItems }, tx);
      return { order, replayed: false };
    });
  }

  static async cancel(id, user) {
    return transaction(async (tx) => {
      const order = await OrderRepository.find(id, tx);
      OrderService.#assertAccess(order, user);
      if (order.status === OrderStatus.CANCELED) throw new OrderAlreadyCanceledError();
      await OrderService.#assertEventsNotStarted(order.items, tx);

      const { count } = await OrderRepository.cancel(id, tx);
      if (count === 0) throw new OrderAlreadyCanceledError();

      for (const { ticketTypeId, quantity } of OrderService.#sortByTicketType(order.items)) {
        await TicketTypeRepository.incrementAvailable(ticketTypeId, quantity, tx);
      }
      await TicketRepository.deleteByOrder(id, tx);
      return OrderRepository.find(id, tx);
    });
  }

  static async #reserveTickets(ticketTypeId, quantity, tx) {
    const ticketType = await TicketTypeRepository.findWithEvent(ticketTypeId, tx);
    if (!ticketType) throw new TicketTypeNotFoundError();
    if (ticketType.event.status !== EventStatus.PUBLISHED) throw new EventNotOnSaleError();
    if (ticketType.event.startsAt <= new Date()) throw new EventAlreadyStartedError();

    const { count } = await TicketTypeRepository.decrementAvailable(ticketTypeId, quantity, tx);
    if (count === 0) throw new TicketsSoldOutError();
    return ticketType;
  }

  static async #assertEventsNotStarted(items, tx) {
    for (const { ticketTypeId } of items) {
      const ticketType = await TicketTypeRepository.findWithEvent(ticketTypeId, tx);
      if (ticketType.event.startsAt <= new Date()) throw new EventAlreadyStartedError();
    }
  }

  static #assertAccess(order, user) {
    if (!order) throw new OrderNotFoundError();
    if (user.role !== Role.ADMIN && order.customerId !== user.id) throw new NotOrderOwnerError();
  }

  static #sortByTicketType(items) {
    return [...items].sort((a, b) => a.ticketTypeId.localeCompare(b.ticketTypeId));
  }

  static #buildTickets(quantity) {
    return Array.from({ length: quantity }, () => ({ code: randomUUID() }));
  }
}
