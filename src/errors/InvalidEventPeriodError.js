import { BusinessRuleError } from "./BusinessRuleError.js";

export class InvalidEventPeriodError extends BusinessRuleError {
  constructor() {
    super("A data de término deve ser posterior à data de início", "INVALID_EVENT_PERIOD");
  }
}
