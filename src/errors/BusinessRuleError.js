import { AppError } from "./AppError.js";

export class BusinessRuleError extends AppError {
  constructor(message = "Regra de negócio violada", code = "BUSINESS_RULE_VIOLATION", details = []) {
    super(message, 422, code, details);
  }
}
