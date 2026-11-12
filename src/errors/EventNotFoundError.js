import { NotFoundError } from "./NotFoundError.js";

export class EventNotFoundError extends NotFoundError {
  constructor() {
    super("Evento não encontrado", "EVENT_NOT_FOUND");
  }
}
