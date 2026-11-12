import { AppError } from "../errors/AppError.js";
import { ConflictError } from "../errors/ConflictError.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import { BusinessRuleError } from "../errors/BusinessRuleError.js";

const translatePrismaError = (err) => {
  switch (err.code) {
    case "P2002":
      return new ConflictError("Registro já existe", "UNIQUE_CONSTRAINT_VIOLATION");
    case "P2003":
      return new BusinessRuleError("Registro possui dependências vinculadas", "FOREIGN_KEY_CONSTRAINT");
    case "P2025":
      return new NotFoundError();
    case "P2034":
      return new ConflictError("Conflito de concorrência, tente novamente", "WRITE_CONFLICT");
    default:
      return null;
  }
};

export const errorHandler = (err, req, res, _next) => {
  let error = err;

  if (!(error instanceof AppError) && typeof err?.code === "string" && err.code.startsWith("P2")) {
    error = translatePrismaError(err) ?? err;
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        details: error.details ?? [],
      },
    });
  }

  console.error(error);

  return res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Erro interno do servidor",
      details: [],
    },
  });
};
