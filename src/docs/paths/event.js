import { EVENT_STATUSES } from "../../enums/eventStatus.js";
import { bearer, businessRule, errorExample, errorResponse, jsonBody, noContent, notFound, ok, paginated, ref } from "../helpers.js";

const eventNotFound = notFound("EVENT_NOT_FOUND", "Evento não encontrado");

const notOwner = errorResponse("Sem permissão", {
  FORBIDDEN: errorExample("FORBIDDEN", "Acesso negado"),
  NOT_EVENT_OWNER: errorExample("NOT_EVENT_OWNER", "Apenas o organizador do evento ou um admin pode alterá-lo"),
});

const writeErrors = (businessErrors) => ({
  401: ref("Unauthorized", "responses"),
  403: notOwner,
  404: eventNotFound,
  412: ref("PreconditionFailed", "responses"),
  422: businessErrors,
});

const statusAction = (summary, description, businessErrors) => ({
  post: {
    tags: ["Events"],
    summary,
    description,
    security: bearer,
    parameters: [ref("Id", "parameters"), ref("IfMatch", "parameters")],
    responses: {
      200: ok("Evento atualizado", ref("Event"), { etag: true }),
      ...writeErrors(businessErrors),
    },
  },
});

export const eventPaths = {
  "/events": {
    get: {
      tags: ["Events"],
      summary: "Lista eventos publicados",
      description: "Rota pública. Retorna apenas eventos PUBLISHED, ordenados por startsAt.",
      security: [],
      parameters: [
        ref("Page", "parameters"),
        ref("Limit", "parameters"),
        { name: "city", in: "query", schema: { type: "string" } },
        { name: "from", in: "query", description: "startsAt a partir de (ISO 8601 com offset)", schema: { type: "string", format: "date-time" } },
        { name: "to", in: "query", description: "startsAt até (ISO 8601 com offset)", schema: { type: "string", format: "date-time" } },
      ],
      responses: {
        200: ok("Lista paginada", paginated("Event")),
        400: ref("ValidationError", "responses"),
      },
    },
    post: {
      tags: ["Events"],
      summary: "Cria um evento (ORGANIZER, ADMIN)",
      description: "O evento nasce em DRAFT, com o usuário autenticado como organizador.",
      security: bearer,
      requestBody: jsonBody("EventCreateInput"),
      responses: {
        201: ok("Evento criado", ref("Event"), { etag: true }),
        400: ref("ValidationError", "responses"),
        401: ref("Unauthorized", "responses"),
        403: ref("Forbidden", "responses"),
      },
    },
  },
  "/events/mine": {
    get: {
      tags: ["Events"],
      summary: "Lista os eventos do usuário autenticado (ORGANIZER, ADMIN)",
      description: "Inclui eventos em qualquer status.",
      security: bearer,
      parameters: [
        ref("Page", "parameters"),
        ref("Limit", "parameters"),
        { name: "status", in: "query", schema: { type: "string", enum: EVENT_STATUSES } },
      ],
      responses: {
        200: ok("Lista paginada", paginated("Event")),
        400: ref("ValidationError", "responses"),
        401: ref("Unauthorized", "responses"),
        403: ref("Forbidden", "responses"),
      },
    },
  },
  "/events/{id}": {
    get: {
      tags: ["Events"],
      summary: "Detalha um evento",
      description: "Rota pública com JWT opcional. Eventos DRAFT/CANCELED só aparecem para o dono ou ADMIN (senão 404).",
      security: [{}, ...bearer],
      parameters: [ref("Id", "parameters")],
      responses: {
        200: ok("Evento", ref("Event"), { etag: true }),
        401: ref("Unauthorized", "responses"),
        404: eventNotFound,
      },
    },
    patch: {
      tags: ["Events"],
      summary: "Edita um evento (dono ou ADMIN)",
      description: "Lock otimista: exige If-Match. Não altera o status. Evento CANCELED não pode ser editado.",
      security: bearer,
      parameters: [ref("Id", "parameters"), ref("IfMatch", "parameters")],
      requestBody: jsonBody("EventUpdateInput"),
      responses: {
        200: ok("Evento atualizado", ref("Event"), { etag: true }),
        400: ref("ValidationError", "responses"),
        ...writeErrors(businessRule(
          ["EVENT_NOT_EDITABLE", "Evento cancelado não pode ser editado"],
          ["INVALID_EVENT_PERIOD", "A data de término deve ser posterior à data de início"],
        )),
      },
    },
    delete: {
      tags: ["Events"],
      summary: "Exclui um evento (dono ou ADMIN)",
      description: "Lock otimista: exige If-Match. Só eventos DRAFT podem ser excluídos; publicados devem ser cancelados.",
      security: bearer,
      parameters: [ref("Id", "parameters"), ref("IfMatch", "parameters")],
      responses: {
        204: noContent,
        ...writeErrors(businessRule(["EVENT_NOT_DELETABLE", "Apenas eventos em rascunho podem ser excluídos; cancele o evento"])),
      },
    },
  },
  "/events/{id}/publish": statusAction(
    "Publica um evento (dono ou ADMIN)",
    "DRAFT → PUBLISHED. Exige If-Match, startsAt futuro e ao menos um tipo de ingresso.",
    businessRule(
      ["INVALID_EVENT_STATUS_TRANSITION", "Transição de status do evento não permitida"],
      ["EVENT_ALREADY_STARTED", "O evento já começou"],
      ["EVENT_WITHOUT_TICKET_TYPES", "O evento precisa ter ao menos um tipo de ingresso para ser publicado"],
    ),
  ),
  "/events/{id}/cancel": statusAction(
    "Cancela um evento (dono ou ADMIN)",
    "DRAFT/PUBLISHED → CANCELED (status final). Exige If-Match.",
    businessRule(["INVALID_EVENT_STATUS_TRANSITION", "Transição de status do evento não permitida"]),
  ),
};
