import { BaseRepository } from "./BaseRepository.js";

export class TicketRepository extends BaseRepository {

  static modelName = "ticket";

  static deleteByOrder(orderId, tx) {
    return this.model(tx).deleteMany({ where: { orderItem: { orderId } } });
  }
}
