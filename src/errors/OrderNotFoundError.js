import { NotFoundError } from "./NotFoundError.js";

export class OrderNotFoundError extends NotFoundError {
  constructor() {
    super("Pedido não encontrado", "ORDER_NOT_FOUND");
  }
}
