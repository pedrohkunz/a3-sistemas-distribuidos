import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { withRetry } from "./withRetry.js";

export const transaction = (operation) => prisma.$transaction(operation);

export const serializableTransaction = (operation) => withRetry(() => prisma.$transaction(operation, {
  isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
}));
