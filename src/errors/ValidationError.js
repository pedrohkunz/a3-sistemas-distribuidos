import { AppError } from "./AppError.js";

export class ValidationError extends AppError {
  constructor(message = "Dados de entrada inválidos", details = [], code = "VALIDATION_ERROR") {
    super(message, 400, code, details);
  }
}
