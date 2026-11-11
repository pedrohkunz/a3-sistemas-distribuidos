import { AppError } from "./AppError.js";

export class UnauthorizedError extends AppError {
  constructor(message = "Não autenticado", code = "UNAUTHORIZED", details = []) {
    super(message, 401, code, details);
  }
}
