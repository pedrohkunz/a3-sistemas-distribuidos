import { BusinessRuleError } from "./BusinessRuleError.js";

export class EventNotDeletableError extends BusinessRuleError {
  constructor() {
    super("Apenas eventos em rascunho podem ser excluídos; cancele o evento", "EVENT_NOT_DELETABLE");
  }
}
