import { BusinessRuleError } from "./BusinessRuleError.js";

export class EventNotOnSaleError extends BusinessRuleError {
  constructor() {
    super("O evento não está disponível para venda", "EVENT_NOT_ON_SALE");
  }
}
