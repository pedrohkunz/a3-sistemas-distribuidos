import { PreconditionFailedError } from "../errors/PreconditionFailedError.js";

export const requireIfMatch = (req, _res, next) => {
  const raw = req.headers["if-match"];
  if (!raw) return next(new PreconditionFailedError("Header If-Match é obrigatório", "IF_MATCH_REQUIRED"));

  const version = Number(raw.replaceAll('"', "").trim());
  if (!Number.isInteger(version)) return next(new PreconditionFailedError("Header If-Match inválido", "IF_MATCH_INVALID"));

  req.expectedVersion = version;
  return next();
};
