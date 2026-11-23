import { bearer, businessRule, jsonBody, noContent, notFound, ok, paginated, ref } from "../helpers.js";

const userNotFound = notFound("USER_NOT_FOUND", "Usuário não encontrado");
const userHasEvents = businessRule(
  ["USER_HAS_EVENTS", "Usuário possui eventos e não pode ser excluído"],
  ["USER_HAS_ORDERS", "Usuário possui pedidos e não pode ser excluído"],
);

export const userPaths = {
  "/users/me": {
    get: {
      tags: ["Users"],
      summary: "Dados do usuário autenticado",
      security: bearer,
      responses: {
        200: ok("Usuário autenticado", ref("User"), { etag: true }),
        401: ref("Unauthorized", "responses"),
        404: userNotFound,
      },
    },
    delete: {
      tags: ["Users"],
      summary: "Exclui a própria conta",
      description: "Remove o usuário local e a conta no Firebase.",
      security: bearer,
      responses: {
        204: noContent,
        401: ref("Unauthorized", "responses"),
        404: userNotFound,
        422: userHasEvents,
      },
    },
  },
  "/users": {
    get: {
      tags: ["Users"],
      summary: "Lista usuários (ADMIN)",
      security: bearer,
      parameters: [ref("Page", "parameters"), ref("Limit", "parameters")],
      responses: {
        200: ok("Lista paginada", paginated("User")),
        400: ref("ValidationError", "responses"),
        401: ref("Unauthorized", "responses"),
        403: ref("Forbidden", "responses"),
      },
    },
  },
  "/users/{id}/role": {
    patch: {
      tags: ["Users"],
      summary: "Altera o papel de um usuário (ADMIN)",
      description: "Lock otimista: exige If-Match com a versão atual. O usuário precisa fazer signin de novo para receber um token com o papel novo.",
      security: bearer,
      parameters: [ref("Id", "parameters"), ref("IfMatch", "parameters")],
      requestBody: jsonBody("UpdateRoleInput"),
      responses: {
        200: ok("Papel atualizado", ref("User"), { etag: true }),
        400: ref("ValidationError", "responses"),
        401: ref("Unauthorized", "responses"),
        403: ref("Forbidden", "responses"),
        404: userNotFound,
        412: ref("PreconditionFailed", "responses"),
      },
    },
  },
  "/users/{id}": {
    delete: {
      tags: ["Users"],
      summary: "Exclui um usuário (ADMIN)",
      description: "Lock otimista: exige If-Match. Usuário com eventos não pode ser excluído.",
      security: bearer,
      parameters: [ref("Id", "parameters"), ref("IfMatch", "parameters")],
      responses: {
        204: noContent,
        401: ref("Unauthorized", "responses"),
        403: ref("Forbidden", "responses"),
        404: userNotFound,
        412: ref("PreconditionFailed", "responses"),
        422: userHasEvents,
      },
    },
  },
};
