import { setTimeout as sleep } from "node:timers/promises";

const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 50;

const isWriteConflict = (error) => error?.code === "P2034";

export const withRetry = async (operation, attempt = 1) => {
  try {
    return await operation();
  } catch (error) {
    if (!isWriteConflict(error) || attempt >= MAX_ATTEMPTS) throw error;
    await sleep(BASE_DELAY_MS * attempt + Math.random() * BASE_DELAY_MS);
    return withRetry(operation, attempt + 1);
  }
};
