import { AppError } from "./AppError.js";

export class ForbiddenError extends AppError {
  constructor(message = "Acesso negado", code = "FORBIDDEN", details = []) {
    super(message, 403, code, details);
  }
}
