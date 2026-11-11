import { AppError } from "./AppError.js";

export class ConflictError extends AppError {
  constructor(message = "Conflito de dados", code = "CONFLICT", details = []) {
    super(message, 409, code, details);
  }
}
