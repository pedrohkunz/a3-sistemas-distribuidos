import { TicketTypeService } from "../services/TicketTypeService.js";
import { TicketTypeValidator } from "../validators/TicketTypeValidator.js";
import { TicketTypeResponseDTO } from "../dtos/TicketTypeResponseDTO.js";
import { setVersionETag } from "../utils/etag.js";

export class TicketTypeController {

  static async listByEvent(req, res) {
    const ticketTypes = await TicketTypeService.listByEvent(req.params.eventId, req.user);
    return res.status(200).json({ data: TicketTypeResponseDTO.fromList(ticketTypes) });
  }

  static async create(req, res) {
    const data = TicketTypeValidator.validateCreate(req.body);
    const ticketType = await TicketTypeService.create(req.params.eventId, req.user, data);
    setVersionETag(res, ticketType.version);
    return res.status(201).json(TicketTypeResponseDTO.fromEntity(ticketType));
  }

  static async update(req, res) {
    const data = TicketTypeValidator.validateUpdate(req.body);
    const ticketType = await TicketTypeService.update(req.params.id, req.user, req.expectedVersion, data);
    setVersionETag(res, ticketType.version);
    return res.status(200).json(TicketTypeResponseDTO.fromEntity(ticketType));
  }

  static async remove(req, res) {
    await TicketTypeService.remove(req.params.id, req.user, req.expectedVersion);
    return res.status(204).send();
  }
}
