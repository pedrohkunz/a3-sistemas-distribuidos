import { BaseRepository } from "./BaseRepository.js";

export class TicketTypeRepository extends BaseRepository {

  static modelName = "ticketType";

  static findWithEvent(id, tx) {
    return this.model(tx).findUnique({ where: { id }, include: { event: true } });
  }

  static findByEvent(eventId, tx) {
    return this.model(tx).findMany({ where: { eventId }, orderBy: { priceCents: "asc" } });
  }

  static findByName(eventId, name, tx) {
    return this.findUnique({ eventId_name: { eventId, name } }, tx);
  }

  static async existsByEvent(eventId, tx) {
    const ticketType = await this.model(tx).findFirst({ where: { eventId }, select: { id: true } });
    return Boolean(ticketType);
  }

  static updateWithQuantityDelta(id, version, data, quantityDelta, tx) {
    return this.model(tx).updateMany({
      where: { id, version, availableQuantity: { gte: Math.max(-quantityDelta, 0) } },
      data: { ...data, availableQuantity: { increment: quantityDelta }, version: { increment: 1 } },
    });
  }

  static decrementAvailable(id, quantity, tx) {
    return this.model(tx).updateMany({
      where: { id, availableQuantity: { gte: quantity } },
      data: { availableQuantity: { decrement: quantity } },
    });
  }

  static incrementAvailable(id, quantity, tx) {
    return this.model(tx).updateMany({
      where: { id },
      data: { availableQuantity: { increment: quantity } },
    });
  }

  static deleteUnsold(id, version, tx) {
    return this.model(tx).deleteMany({
      where: { id, version, availableQuantity: { equals: this.model().fields.totalQuantity } },
    });
  }
}
