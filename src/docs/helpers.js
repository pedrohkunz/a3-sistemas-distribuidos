export const ref = (name, kind = "schemas") => ({ $ref: `#/components/${kind}/${name}` });

export const jsonBody = (schemaName) => ({
  required: true,
  content: { "application/json": { schema: ref(schemaName) } },
});

export const errorExample = (code, message, details = []) => ({ value: { error: { code, message, details } } });

export const errorResponse = (description, examples) => ({
  description,
  content: { "application/json": { schema: ref("Error"), examples } },
});

export const ok = (description, schema, { etag = false } = {}) => ({
  description,
  ...(etag ? { headers: { ETag: ref("ETag", "headers") } } : {}),
  content: { "application/json": { schema } },
});

export const paginated = (schemaName) => ({
  type: "object",
  properties: {
    data: { type: "array", items: ref(schemaName) },
    meta: ref("PaginationMeta"),
  },
});

export const noContent = { description: "Sem conteúdo" };

export const bearer = [{ bearerAuth: [] }];

export const notFound = (code, message) => errorResponse("Recurso não encontrado", { [code]: errorExample(code, message) });

export const businessRule = (...pairs) => errorResponse(
  "Regra de negócio violada",
  Object.fromEntries(pairs.map(([code, message]) => [code, errorExample(code, message)])),
);

export const conflict = (code, message) => errorResponse("Conflito", { [code]: errorExample(code, message) });
