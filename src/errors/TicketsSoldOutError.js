import { BusinessRuleError } from "./BusinessRuleError.js";

export class TicketsSoldOutError extends BusinessRuleError {
  constructor() {
    super("Ingressos esgotados para a quantidade solicitada", "TICKETS_SOLD_OUT");
  }
}
