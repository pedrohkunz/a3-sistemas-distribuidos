import { ForbiddenError } from "./ForbiddenError.js";

export class NotOrderOwnerError extends ForbiddenError {
  constructor() {
    super("Apenas o cliente do pedido ou um admin pode acessá-lo", "NOT_ORDER_OWNER");
  }
}
