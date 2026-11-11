import { z } from "zod";
import { ValidationError } from "../errors/ValidationError.js";
import { ROLES } from "../enums/role.js";

export class UserValidator {

  static #listQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  });

  static #updateRoleSchema = z.object({
    role: z.enum(ROLES),
  });

  static #parse(schema, data) {
    const result = schema.safeParse(data);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Dados de entrada inválidos", details);
    }
    return result.data;
  }

  static validateListQuery(query) {
    return UserValidator.#parse(UserValidator.#listQuerySchema, query);
  }

  static validateUpdateRole(body) {
    return UserValidator.#parse(UserValidator.#updateRoleSchema, body);
  }
}
