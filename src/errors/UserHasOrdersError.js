import { BusinessRuleError } from "./BusinessRuleError.js";

export class UserHasOrdersError extends BusinessRuleError {
  constructor() {
    super("Usuário possui pedidos e não pode ser excluído", "USER_HAS_ORDERS");
  }
}
