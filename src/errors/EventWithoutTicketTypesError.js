import { BusinessRuleError } from "./BusinessRuleError.js";

export class EventWithoutTicketTypesError extends BusinessRuleError {
  constructor() {
    super("O evento precisa ter ao menos um tipo de ingresso para ser publicado", "EVENT_WITHOUT_TICKET_TYPES");
  }
}
