import { bearer, businessRule, conflict, errorExample, errorResponse, jsonBody, ok, paginated, ref } from "../helpers.js";
import { ORDER_STATUSES } from "../../enums/orderStatus.js";

const notOwner = errorResponse("Sem permissão", {
  NOT_ORDER_OWNER: errorExample("NOT_ORDER_OWNER", "Apenas o cliente do pedido ou um admin pode acessá-lo"),
});

const orderNotFound = errorResponse("Recurso não encontrado", {
  ORDER_NOT_FOUND: errorExample("ORDER_NOT_FOUND", "Pedido não encontrado"),
});

const eventAlreadyStarted = ["EVENT_ALREADY_STARTED", "O evento já começou"];

export const orderPaths = {
  "/orders": {
    get: {
      tags: ["Orders"],
      summary: "Lista pedidos (próprios; ADMIN vê todos)",
      description: "Paginado, ordenado do mais recente para o mais antigo.",
      security: bearer,
      parameters: [
        ref("Page", "parameters"),
        ref("Limit", "parameters"),
        { name: "status", in: "query", schema: { type: "string", enum: ORDER_STATUSES } },
      ],
      responses: {
        200: ok("Página de pedidos", paginated("Order")),
        400: ref("ValidationError", "responses"),
        401: ref("Unauthorized", "responses"),
      },
    },
    post: {
      tags: ["Orders"],
      summary: "Cria um pedido (CUSTOMER)",
      description: "Transação Serializable com retry. O estoque de cada tipo é baixado de forma atômica e o pedido é tudo ou nada. Pagamento simulado: o pedido nasce CONFIRMED e um ingresso é emitido por unidade comprada. Repetir o Idempotency-Key devolve o pedido original (header Idempotent-Replayed: true) sem nova baixa de estoque.",
      security: bearer,
      parameters: [ref("IdempotencyKey", "parameters")],
      requestBody: jsonBody("OrderCreateInput"),
      responses: {
        201: {
          ...ok("Pedido criado (ou devolvido, se a chave já foi usada)", ref("Order")),
          headers: { "Idempotent-Replayed": { description: "true quando a resposta é de um pedido já criado com a mesma chave", schema: { type: "string", enum: ["true", "false"] } } },
        },
        400: errorResponse("Entrada inválida", {
          VALIDATION_ERROR: errorExample("VALIDATION_ERROR", "Dados de entrada inválidos", [{ field: "items.0.quantity", message: "Number must be less than or equal to 10" }]),
          IDEMPOTENCY_KEY_REQUIRED: errorExample("IDEMPOTENCY_KEY_REQUIRED", "Header Idempotency-Key é obrigatório"),
          IDEMPOTENCY_KEY_INVALID: errorExample("IDEMPOTENCY_KEY_INVALID", "Header Idempotency-Key inválido"),
        }),
        401: ref("Unauthorized", "responses"),
        403: ref("Forbidden", "responses"),
        404: errorResponse("Recurso não encontrado", {
          TICKET_TYPE_NOT_FOUND: errorExample("TICKET_TYPE_NOT_FOUND", "Tipo de ingresso não encontrado"),
        }),
        409: conflict("WRITE_CONFLICT", "Conflito de concorrência, tente novamente"),
        422: businessRule(
          ["TICKETS_SOLD_OUT", "Ingressos esgotados para a quantidade solicitada"],
          ["EVENT_NOT_ON_SALE", "O evento não está disponível para venda"],
          eventAlreadyStarted,
        ),
      },
    },
  },
  "/orders/{id}": {
    get: {
      tags: ["Orders"],
      summary: "Detalha um pedido (dono ou ADMIN)",
      security: bearer,
      parameters: [ref("Id", "parameters")],
      responses: {
        200: ok("Pedido", ref("Order")),
        401: ref("Unauthorized", "responses"),
        403: notOwner,
        404: orderNotFound,
      },
    },
  },
  "/orders/{id}/cancel": {
    post: {
      tags: ["Orders"],
      summary: "Cancela um pedido (dono ou ADMIN)",
      description: "Transação: o status muda para CANCELED de forma condicional (só a partir de CONFIRMED), as quantidades voltam ao estoque com incremento atômico e os ingressos emitidos são removidos. Só é permitido antes do início dos eventos do pedido.",
      security: bearer,
      parameters: [ref("Id", "parameters")],
      responses: {
        200: ok("Pedido cancelado", ref("Order")),
        401: ref("Unauthorized", "responses"),
        403: notOwner,
        404: orderNotFound,
        422: businessRule(["ORDER_ALREADY_CANCELED", "O pedido já está cancelado"], eventAlreadyStarted),
      },
    },
  },
};
