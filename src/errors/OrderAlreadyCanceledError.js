import { BusinessRuleError } from "./BusinessRuleError.js";

export class OrderAlreadyCanceledError extends BusinessRuleError {
  constructor() {
    super("O pedido já está cancelado", "ORDER_ALREADY_CANCELED");
  }
}
