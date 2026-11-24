import { ROLES } from "../enums/role.js";
import { EVENT_STATUSES } from "../enums/eventStatus.js";
import { ORDER_STATUSES } from "../enums/orderStatus.js";
import { errorExample, errorResponse } from "./helpers.js";

const uuid = { type: "string", format: "uuid" };
const dateTime = { type: "string", format: "date-time", example: "2026-12-20T20:00:00.000Z" };
const version = { type: "integer", minimum: 1, example: 1, description: "Versão atual do recurso; envie no header If-Match nas escritas" };

const eventFields = {
  title: { type: "string", minLength: 3, maxLength: 120, example: "Show de Rock" },
  description: { type: "string", maxLength: 2000, example: "Noite de rock com bandas locais" },
  venue: { type: "string", minLength: 1, maxLength: 200, example: "Auditório Araújo Vianna" },
  city: { type: "string", minLength: 1, maxLength: 100, example: "Porto Alegre" },
  startsAt: { ...dateTime, description: "ISO 8601 com offset; deve ser futura" },
  endsAt: { ...dateTime, example: "2026-12-21T00:00:00.000Z", description: "ISO 8601 com offset; deve ser posterior a startsAt" },
};

const ticketTypeFields = {
  name: { type: "string", minLength: 1, maxLength: 60, example: "Pista" },
  priceCents: { type: "integer", minimum: 0, example: 15000, description: "Preço em centavos" },
  totalQuantity: { type: "integer", minimum: 1, maximum: 100000, example: 100 },
};

export const components = {
  securitySchemes: {
    bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT", description: "Token retornado por /auth/signin ou /auth/signup" },
  },
  schemas: {
    User: {
      type: "object",
      properties: {
        id: uuid,
        email: { type: "string", format: "email", example: "cliente@example.com" },
        name: { type: "string", example: "Maria Silva" },
        role: { type: "string", enum: ROLES, example: "CUSTOMER" },
        version,
        createdAt: dateTime,
        updatedAt: dateTime,
      },
    },
    Event: {
      type: "object",
      properties: {
        id: uuid,
        organizerId: uuid,
        ...eventFields,
        description: { ...eventFields.description, nullable: true },
        status: { type: "string", enum: EVENT_STATUSES, example: "DRAFT" },
        version,
        createdAt: dateTime,
        updatedAt: dateTime,
      },
    },
    TicketType: {
      type: "object",
      properties: {
        id: uuid,
        eventId: uuid,
        ...ticketTypeFields,
        availableQuantity: { type: "integer", minimum: 0, example: 100 },
        version,
        createdAt: dateTime,
        updatedAt: dateTime,
      },
    },
    Ticket: {
      type: "object",
      properties: {
        id: uuid,
        code: { type: "string", format: "uuid", description: "Código único do ingresso emitido" },
      },
    },
    OrderItem: {
      type: "object",
      properties: {
        id: uuid,
        ticketTypeId: uuid,
        quantity: { type: "integer", minimum: 1, maximum: 10, example: 2 },
        unitPriceCents: { type: "integer", minimum: 0, example: 15000, description: "Preço unitário copiado no momento da compra" },
        subtotalCents: { type: "integer", minimum: 0, example: 30000 },
        tickets: { type: "array", items: { $ref: "#/components/schemas/Ticket" }, description: "Um ingresso emitido por unidade comprada" },
      },
    },
    Order: {
      type: "object",
      properties: {
        id: uuid,
        customerId: uuid,
        status: { type: "string", enum: ORDER_STATUSES, example: "CONFIRMED" },
        totalCents: { type: "integer", minimum: 0, example: 30000 },
        items: { type: "array", items: { $ref: "#/components/schemas/OrderItem" } },
        createdAt: dateTime,
        updatedAt: dateTime,
      },
    },
    PaginationMeta: {
      type: "object",
      properties: {
        page: { type: "integer", example: 1 },
        limit: { type: "integer", example: 20 },
        total: { type: "integer", example: 1 },
      },
    },
    AuthResponse: {
      type: "object",
      properties: {
        token: { type: "string", example: "eyJhbGciOiJIUzI1NiJ9..." },
        user: { $ref: "#/components/schemas/User" },
      },
    },
    Error: {
      type: "object",
      properties: {
        error: {
          type: "object",
          properties: {
            code: { type: "string", example: "VALIDATION_ERROR" },
            message: { type: "string", example: "Dados de entrada inválidos" },
            details: {
              type: "array",
              items: {
                type: "object",
                properties: { field: { type: "string" }, message: { type: "string" } },
              },
            },
          },
        },
      },
    },
    SignupInput: {
      type: "object",
      required: ["name", "email", "password"],
      properties: {
        name: { type: "string", minLength: 1, example: "Maria Silva" },
        email: { type: "string", format: "email", example: "cliente@example.com" },
        password: { type: "string", minLength: 6, example: "senha123" },
      },
    },
    SigninInput: {
      type: "object",
      required: ["email", "password"],
      properties: {
        email: { type: "string", format: "email", example: "cliente@example.com" },
        password: { type: "string", minLength: 1, example: "senha123" },
      },
    },
    UpdateRoleInput: {
      type: "object",
      required: ["role"],
      properties: { role: { type: "string", enum: ROLES, example: "ORGANIZER" } },
    },
    EventCreateInput: {
      type: "object",
      required: ["title", "venue", "city", "startsAt", "endsAt"],
      properties: eventFields,
    },
    EventUpdateInput: {
      type: "object",
      minProperties: 1,
      description: "Informe ao menos um campo. O status não é alterado por aqui (use /publish e /cancel).",
      properties: eventFields,
    },
    TicketTypeCreateInput: {
      type: "object",
      required: ["name", "priceCents", "totalQuantity"],
      properties: ticketTypeFields,
    },
    TicketTypeUpdateInput: {
      type: "object",
      minProperties: 1,
      description: "Informe ao menos um campo. totalQuantity não pode ficar abaixo do que já foi vendido.",
      properties: ticketTypeFields,
    },
    OrderCreateInput: {
      type: "object",
      required: ["items"],
      properties: {
        items: {
          type: "array",
          minItems: 1,
          description: "Cada tipo de ingresso pode aparecer uma única vez; máximo de 10 ingressos por tipo",
          items: {
            type: "object",
            required: ["ticketTypeId", "quantity"],
            properties: {
              ticketTypeId: uuid,
              quantity: { type: "integer", minimum: 1, maximum: 10, example: 2 },
            },
          },
        },
      },
    },
  },
  parameters: {
    IfMatch: {
      name: "If-Match",
      in: "header",
      required: true,
      description: "Versão atual do recurso (valor do ETag ou do campo version), ex.: \"1\"",
      schema: { type: "string", example: "\"1\"" },
    },
    IdempotencyKey: {
      name: "Idempotency-Key",
      in: "header",
      required: true,
      description: "Chave única por tentativa de compra (1–100 caracteres, ex.: um UUID). Repetir a chave devolve o pedido original sem nova baixa de estoque.",
      schema: { type: "string", maxLength: 100, example: "3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c" },
    },
    Id: { name: "id", in: "path", required: true, schema: uuid },
    EventId: { name: "eventId", in: "path", required: true, schema: uuid },
    Page: { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
    Limit: { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 } },
  },
  headers: {
    ETag: { description: "Versão atual do recurso, ex.: \"2\"", schema: { type: "string" } },
  },
  responses: {
    ValidationError: errorResponse("Entrada inválida", {
      VALIDATION_ERROR: errorExample("VALIDATION_ERROR", "Dados de entrada inválidos", [{ field: "title", message: "String must contain at least 3 character(s)" }]),
    }),
    Unauthorized: errorResponse("Token ausente, inválido ou expirado", {
      MISSING_TOKEN: errorExample("MISSING_TOKEN", "Token de autenticação ausente"),
      INVALID_TOKEN: errorExample("INVALID_TOKEN", "Token inválido ou expirado"),
    }),
    Forbidden: errorResponse("Sem permissão para a operação", {
      FORBIDDEN: errorExample("FORBIDDEN", "Acesso negado"),
    }),
    PreconditionFailed: errorResponse("If-Match ausente, inválido ou com versão desatualizada", {
      IF_MATCH_REQUIRED: errorExample("IF_MATCH_REQUIRED", "Header If-Match é obrigatório"),
      IF_MATCH_INVALID: errorExample("IF_MATCH_INVALID", "Header If-Match inválido"),
      VERSION_MISMATCH: errorExample("VERSION_MISMATCH", "A versão informada não confere com a atual"),
    }),
  },
};
