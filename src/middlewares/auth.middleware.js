import { jwtVerify } from "jose";
import { env } from "../config/env.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";

const secret = new TextEncoder().encode(env.jwt.secret);

export const authenticate = async (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) return next(new UnauthorizedError("Token de autenticação ausente", "MISSING_TOKEN"));

  try {
    const { payload } = await jwtVerify(token, secret);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch {
    return next(new UnauthorizedError("Token inválido ou expirado", "INVALID_TOKEN"));
  }
};

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new UnauthorizedError());
  if (roles.length > 0 && !roles.includes(req.user.role)) return next(new ForbiddenError());
  return next();
};
