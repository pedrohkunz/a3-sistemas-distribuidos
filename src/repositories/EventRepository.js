import { BaseRepository } from "./BaseRepository.js";

export class EventRepository extends BaseRepository {

  static modelName = "event";

  static async existsByOrganizer(organizerId, tx) {
    const event = await this.model(tx).findFirst({ where: { organizerId }, select: { id: true } });
    return Boolean(event);
  }
}
