import { BaseRepository } from "./BaseRepository.js";

export class OrderItemRepository extends BaseRepository {

  static modelName = "orderItem";

  static async existsByTicketType(ticketTypeId, tx) {
    const orderItem = await this.model(tx).findFirst({ where: { ticketTypeId }, select: { id: true } });
    return Boolean(orderItem);
  }
}
