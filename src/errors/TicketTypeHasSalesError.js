import { BusinessRuleError } from "./BusinessRuleError.js";

export class TicketTypeHasSalesError extends BusinessRuleError {
  constructor() {
    super("Tipo de ingresso com vendas não pode ser excluído", "TICKET_TYPE_HAS_SALES");
  }
}
