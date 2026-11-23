import { bearer, businessRule, conflict, errorExample, errorResponse, jsonBody, noContent, ok, ref } from "../helpers.js";

const notOwner = errorResponse("Sem permissão", {
  FORBIDDEN: errorExample("FORBIDDEN", "Acesso negado"),
  NOT_EVENT_OWNER: errorExample("NOT_EVENT_OWNER", "Apenas o organizador do evento ou um admin pode alterá-lo"),
});

const notFound = errorResponse("Recurso não encontrado", {
  TICKET_TYPE_NOT_FOUND: errorExample("TICKET_TYPE_NOT_FOUND", "Tipo de ingresso não encontrado"),
  EVENT_NOT_FOUND: errorExample("EVENT_NOT_FOUND", "Evento não encontrado"),
});

const eventNotEditable = ["EVENT_NOT_EDITABLE", "Evento cancelado não pode ser editado"];

export const ticketTypePaths = {
  "/events/{eventId}/ticket-types": {
    get: {
      tags: ["Ticket types"],
      summary: "Lista os tipos de ingresso de um evento",
      description: "Rota pública com JWT opcional; mesma visibilidade do GET /events/{id}. Ordenado por priceCents, sem paginação.",
      security: [{}, ...bearer],
      parameters: [ref("EventId", "parameters")],
      responses: {
        200: ok("Tipos de ingresso", { type: "object", properties: { data: { type: "array", items: ref("TicketType") } } }),
        401: ref("Unauthorized", "responses"),
        404: notFound,
      },
    },
    post: {
      tags: ["Ticket types"],
      summary: "Cria um tipo de ingresso (dono do evento ou ADMIN)",
      description: "availableQuantity nasce igual a totalQuantity. O nome é único por evento.",
      security: bearer,
      parameters: [ref("EventId", "parameters")],
      requestBody: jsonBody("TicketTypeCreateInput"),
      responses: {
        201: ok("Tipo de ingresso criado", ref("TicketType"), { etag: true }),
        400: ref("ValidationError", "responses"),
        401: ref("Unauthorized", "responses"),
        403: notOwner,
        404: notFound,
        409: conflict("TICKET_TYPE_ALREADY_EXISTS", "Já existe um tipo de ingresso com esse nome no evento"),
        422: businessRule(eventNotEditable),
      },
    },
  },
  "/ticket-types/{id}": {
    patch: {
      tags: ["Ticket types"],
      summary: "Edita um tipo de ingresso (dono do evento ou ADMIN)",
      description: "Lock otimista (If-Match) + ajuste atômico de availableQuantity quando totalQuantity muda.",
      security: bearer,
      parameters: [ref("Id", "parameters"), ref("IfMatch", "parameters")],
      requestBody: jsonBody("TicketTypeUpdateInput"),
      responses: {
        200: ok("Tipo de ingresso atualizado", ref("TicketType"), { etag: true }),
        400: ref("ValidationError", "responses"),
        401: ref("Unauthorized", "responses"),
        403: notOwner,
        404: notFound,
        409: conflict("TICKET_TYPE_ALREADY_EXISTS", "Já existe um tipo de ingresso com esse nome no evento"),
        412: ref("PreconditionFailed", "responses"),
        422: businessRule(eventNotEditable, ["TICKET_QUANTITY_BELOW_SOLD", "A quantidade total não pode ser menor que a quantidade já vendida"]),
      },
    },
    delete: {
      tags: ["Ticket types"],
      summary: "Exclui um tipo de ingresso (dono do evento ou ADMIN)",
      description: "Lock otimista (If-Match). Tipos com vendas (inclusive pedidos cancelados) não podem ser excluídos.",
      security: bearer,
      parameters: [ref("Id", "parameters"), ref("IfMatch", "parameters")],
      responses: {
        204: noContent,
        401: ref("Unauthorized", "responses"),
        403: notOwner,
        404: notFound,
        412: ref("PreconditionFailed", "responses"),
        422: businessRule(eventNotEditable, ["TICKET_TYPE_HAS_SALES", "Tipo de ingresso com vendas não pode ser excluído"]),
      },
    },
  },
};
