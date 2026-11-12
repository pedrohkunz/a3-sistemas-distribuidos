import { BusinessRuleError } from "./BusinessRuleError.js";

export class InvalidEventStatusTransitionError extends BusinessRuleError {
  constructor() {
    super("Transição de status do evento não permitida", "INVALID_EVENT_STATUS_TRANSITION");
  }
}
