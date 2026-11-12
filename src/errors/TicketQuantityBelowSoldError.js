import { BusinessRuleError } from "./BusinessRuleError.js";

export class TicketQuantityBelowSoldError extends BusinessRuleError {
  constructor() {
    super("A quantidade total não pode ser menor que a quantidade já vendida", "TICKET_QUANTITY_BELOW_SOLD");
  }
}
