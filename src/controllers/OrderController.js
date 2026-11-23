import { OrderService } from "../services/OrderService.js";
import { OrderValidator } from "../validators/OrderValidator.js";
import { OrderResponseDTO } from "../dtos/OrderResponseDTO.js";

export class OrderController {

  static async list(req, res) {
    const query = OrderValidator.validateListQuery(req.query);
    const { data, total, page, limit } = await OrderService.list(req.user, query);
    return res.status(200).json({
      data: OrderResponseDTO.fromList(data),
      meta: { page, limit, total },
    });
  }

  static async get(req, res) {
    const order = await OrderService.getById(req.params.id, req.user);
    return res.status(200).json(OrderResponseDTO.fromEntity(order));
  }

  static async create(req, res) {
    const data = OrderValidator.validateCreate(req.body);
    const { order, replayed } = await OrderService.create(req.user.id, req.idempotencyKey, data);
    res.set("Idempotent-Replayed", String(replayed));
    return res.status(201).json(OrderResponseDTO.fromEntity(order));
  }

  static async cancel(req, res) {
    const order = await OrderService.cancel(req.params.id, req.user);
    return res.status(200).json(OrderResponseDTO.fromEntity(order));
  }
}
