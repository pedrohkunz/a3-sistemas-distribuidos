import { BusinessRuleError } from "./BusinessRuleError.js";

export class EventNotEditableError extends BusinessRuleError {
  constructor() {
    super("Evento cancelado não pode ser editado", "EVENT_NOT_EDITABLE");
  }
}
