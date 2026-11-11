import { AppError } from "./AppError.js";

export class NotFoundError extends AppError {
  constructor(message = "Recurso não encontrado", code = "NOT_FOUND", details = []) {
    super(message, 404, code, details);
  }
}
