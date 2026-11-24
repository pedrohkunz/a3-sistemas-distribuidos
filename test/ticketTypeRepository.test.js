import assert from "node:assert/strict";
import test from "node:test";
import { TicketTypeRepository } from "../src/repositories/TicketTypeRepository.js";

test("deleteUnsold exclui somente a versão sem vendas", async () => {
  let parameters;
  const tx = {
    ticketType: {
      deleteMany: async (value) => {
        parameters = value;
        return { count: 1 };
      },
    },
  };

  const result = await TicketTypeRepository.deleteUnsold("ticket-1", 3, 50, tx);

  assert.deepEqual(parameters, {
    where: {
      id: "ticket-1",
      version: 3,
      availableQuantity: 50,
    },
  });
  assert.deepEqual(result, { count: 1 });
});
