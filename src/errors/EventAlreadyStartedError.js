import { BusinessRuleError } from "./BusinessRuleError.js";

export class EventAlreadyStartedError extends BusinessRuleError {
  constructor() {
    super("O evento já começou", "EVENT_ALREADY_STARTED");
  }
}
