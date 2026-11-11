import { AppError } from "./AppError.js";

export class PreconditionFailedError extends AppError {
  constructor(message = "Pré-condição não satisfeita", code = "PRECONDITION_FAILED", details = []) {
    super(message, 412, code, details);
  }
}
