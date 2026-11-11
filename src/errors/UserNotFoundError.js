import { NotFoundError } from "./NotFoundError.js";

export class UserNotFoundError extends NotFoundError {
  constructor() {
    super("Usuário não encontrado", "USER_NOT_FOUND");
  }
}
