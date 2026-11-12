import { z } from "zod";
import { BaseValidator } from "./BaseValidator.js";

export class TicketTypeValidator extends BaseValidator {

  static #fields = {
    name: z.string().trim().min(1).max(60),
    priceCents: z.number().int().min(0),
    totalQuantity: z.number().int().min(1).max(100000),
  };

  static #createSchema = z.object(TicketTypeValidator.#fields);

  static #updateSchema = z
    .object(TicketTypeValidator.#fields)
    .partial()
    .refine((data) => Object.keys(data).length > 0, { message: "Informe ao menos um campo para atualizar" });

  static validateCreate(body) {
    return TicketTypeValidator.parse(TicketTypeValidator.#createSchema, body);
  }

  static validateUpdate(body) {
    return TicketTypeValidator.parse(TicketTypeValidator.#updateSchema, body);
  }
}
