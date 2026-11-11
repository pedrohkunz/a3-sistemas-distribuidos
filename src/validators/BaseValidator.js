import { ValidationError } from "../errors/ValidationError.js";

export class BaseValidator {

  static parse(schema, data) {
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
}
