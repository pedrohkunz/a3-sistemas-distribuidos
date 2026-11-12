import { BusinessRuleError } from "./BusinessRuleError.js";

export class UserHasEventsError extends BusinessRuleError {
  constructor() {
    super("Usuário possui eventos e não pode ser excluído", "USER_HAS_EVENTS");
  }
}
