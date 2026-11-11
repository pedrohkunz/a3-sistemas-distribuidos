import { z } from "zod";
import { BaseValidator } from "./BaseValidator.js";
import { ROLES } from "../enums/role.js";

export class UserValidator extends BaseValidator {

  static #listQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  });

  static #updateRoleSchema = z.object({
    role: z.enum(ROLES),
  });

  static validateListQuery(query) {
    return UserValidator.parse(UserValidator.#listQuerySchema, query);
  }

  static validateUpdateRole(body) {
    return UserValidator.parse(UserValidator.#updateRoleSchema, body);
  }
}
