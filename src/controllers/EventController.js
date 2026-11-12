import { EventService } from "../services/EventService.js";
import { EventValidator } from "../validators/EventValidator.js";
import { EventResponseDTO } from "../dtos/EventResponseDTO.js";
import { setVersionETag } from "../utils/etag.js";

export class EventController {

  static async list(req, res) {
    const query = EventValidator.validateListQuery(req.query);
    const { data, total, page, limit } = await EventService.list(query);
    return res.status(200).json({
      data: EventResponseDTO.fromList(data),
      meta: { page, limit, total },
    });
  }

  static async listMine(req, res) {
    const query = EventValidator.validateListMineQuery(req.query);
    const { data, total, page, limit } = await EventService.listMine(req.user.id, query);
    return res.status(200).json({
      data: EventResponseDTO.fromList(data),
      meta: { page, limit, total },
    });
  }

  static async get(req, res) {
    const event = await EventService.getById(req.params.id, req.user);
    setVersionETag(res, event.version);
    return res.status(200).json(EventResponseDTO.fromEntity(event));
  }

  static async create(req, res) {
    const data = EventValidator.validateCreate(req.body);
    const event = await EventService.create(req.user.id, data);
    setVersionETag(res, event.version);
    return res.status(201).json(EventResponseDTO.fromEntity(event));
  }

  static async update(req, res) {
    const data = EventValidator.validateUpdate(req.body);
    const event = await EventService.update(req.params.id, req.user, req.expectedVersion, data);
    setVersionETag(res, event.version);
    return res.status(200).json(EventResponseDTO.fromEntity(event));
  }

  static async publish(req, res) {
    const event = await EventService.publish(req.params.id, req.user, req.expectedVersion);
    setVersionETag(res, event.version);
    return res.status(200).json(EventResponseDTO.fromEntity(event));
  }

  static async cancel(req, res) {
    const event = await EventService.cancel(req.params.id, req.user, req.expectedVersion);
    setVersionETag(res, event.version);
    return res.status(200).json(EventResponseDTO.fromEntity(event));
  }

  static async remove(req, res) {
    await EventService.remove(req.params.id, req.user, req.expectedVersion);
    return res.status(204).send();
  }
}
