import { BaseRepository } from "./BaseRepository.js";

export class TicketTypeRepository extends BaseRepository {

  static modelName = "ticketType";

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

  static deleteUnsold(id, version, tx) {
    return this.model(tx).deleteMany({
      where: { id, version, availableQuantity: { equals: this.model().fields.totalQuantity } },
    });
  }
}
