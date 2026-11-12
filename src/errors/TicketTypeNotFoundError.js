import { NotFoundError } from "./NotFoundError.js";

export class TicketTypeNotFoundError extends NotFoundError {
  constructor() {
    super("Tipo de ingresso não encontrado", "TICKET_TYPE_NOT_FOUND");
  }
}
