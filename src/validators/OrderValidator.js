import { z } from "zod";
import { BaseValidator } from "./BaseValidator.js";
import { ORDER_STATUSES } from "../enums/orderStatus.js";

export class OrderValidator extends BaseValidator {

  static #maxQuantityPerTicketType = 10;

  static #hasUniqueTicketTypes = (items) => new Set(items.map(({ ticketTypeId }) => ticketTypeId)).size === items.length;

  static #createSchema = z.object({
    items: z
      .array(z.object({
        ticketTypeId: z.string().uuid(),
        quantity: z.number().int().min(1).max(OrderValidator.#maxQuantityPerTicketType),
      }))
      .min(1)
      .refine(OrderValidator.#hasUniqueTicketTypes, { message: "Cada tipo de ingresso deve aparecer uma única vez no pedido" }),
  });

  static #listQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    status: z.enum(ORDER_STATUSES).optional(),
  });

  static validateCreate(body) {
    return OrderValidator.parse(OrderValidator.#createSchema, body);
  }

  static validateListQuery(query) {
    return OrderValidator.parse(OrderValidator.#listQuerySchema, query);
  }
}
