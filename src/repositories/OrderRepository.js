import { BaseRepository } from "./BaseRepository.js";
import { OrderStatus } from "../enums/orderStatus.js";

export class OrderRepository extends BaseRepository {

  static modelName = "order";

  static #include = { items: { orderBy: { ticketTypeId: "asc" }, include: { tickets: { orderBy: { code: "asc" } } } } };

  static find(id, tx) {
    return this.model(tx).findUnique({ where: { id }, include: OrderRepository.#include });
  }

  static findManyPaginated(params, tx) {
    return super.findManyPaginated({ ...params, include: OrderRepository.#include }, tx);
  }

  static findByIdempotencyKey(customerId, idempotencyKey, tx) {
    return this.model(tx).findUnique({
      where: { customerId_idempotencyKey: { customerId, idempotencyKey } },
      include: OrderRepository.#include,
    });
  }

  static createWithItems({ customerId, idempotencyKey, totalCents, items }, tx) {
    return this.model(tx).create({
      data: { customerId, idempotencyKey, totalCents, items: { create: items } },
      include: OrderRepository.#include,
    });
  }

  static cancel(id, tx) {
    return this.model(tx).updateMany({
      where: { id, status: OrderStatus.CONFIRMED },
      data: { status: OrderStatus.CANCELED },
    });
  }

  static async existsByCustomer(customerId, tx) {
    const order = await this.model(tx).findFirst({ where: { customerId }, select: { id: true } });
    return Boolean(order);
  }
}
