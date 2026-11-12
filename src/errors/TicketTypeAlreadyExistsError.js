import { ConflictError } from "./ConflictError.js";

export class TicketTypeAlreadyExistsError extends ConflictError {
  constructor() {
    super("Já existe um tipo de ingresso com esse nome no evento", "TICKET_TYPE_ALREADY_EXISTS");
  }
}
