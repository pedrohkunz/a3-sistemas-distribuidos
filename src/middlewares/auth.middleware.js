import { Token } from "../utils/token.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";

export const authenticate = async (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) return next(new UnauthorizedError("Token de autenticação ausente", "MISSING_TOKEN"));

  try {
    const { payload } = await Token.verify(token);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch {
    return next(new UnauthorizedError("Token inválido ou expirado", "INVALID_TOKEN"));
  }
};

export const optionalAuthenticate = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return authenticate(req, res, next);
};

export const authorize =(...roles) => (req, _res, next) => {
  if (!req.user) return next(new UnauthorizedError());
  if (roles.length > 0 && !roles.includes(req.user.role)) return next(new ForbiddenError());
  return next();
};
