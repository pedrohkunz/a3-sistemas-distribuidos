import { PreconditionFailedError } from "../errors/PreconditionFailedError.js";
import { ValidationError } from "../errors/ValidationError.js";

export const requireIfMatch = (req, _res, next) => {
  const raw = req.headers["if-match"];
  if (!raw) return next(new PreconditionFailedError("Header If-Match é obrigatório", "IF_MATCH_REQUIRED"));

  const version = Number(raw.replaceAll('"', "").trim());
  if (!Number.isInteger(version)) return next(new PreconditionFailedError("Header If-Match inválido", "IF_MATCH_INVALID"));

  req.expectedVersion = version;
  return next();
};

export const requireIdempotencyKey = (req, _res, next) => {
  const raw = req.headers["idempotency-key"];
  if (!raw) return next(new ValidationError("Header Idempotency-Key é obrigatório", [], "IDEMPOTENCY_KEY_REQUIRED"));

  const key = raw.trim();
  if (key.length === 0 || key.length > 100) return next(new ValidationError("Header Idempotency-Key inválido", [], "IDEMPOTENCY_KEY_INVALID"));

  req.idempotencyKey = key;
  return next();
};
