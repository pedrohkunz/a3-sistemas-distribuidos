import assert from "node:assert/strict";
import test from "node:test";
import { errorHandler } from "../src/middlewares/errorHandler.js";
import { ValidationError } from "../src/errors/ValidationError.js";
import { ConflictError } from "../src/errors/ConflictError.js";
import { setVersionETag } from "../src/utils/etag.js";
import { withRetry } from "../src/utils/withRetry.js";
import { UserResponseDTO } from "../src/dtos/UserResponseDTO.js";
import { EventResponseDTO } from "../src/dtos/EventResponseDTO.js";
import { TicketTypeResponseDTO } from "../src/dtos/TicketTypeResponseDTO.js";
import { OrderResponseDTO } from "../src/dtos/OrderResponseDTO.js";

test("errorHandler formats AppError responses", () => {
  const response = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  errorHandler(new ValidationError("Entrada inválida", [{ field: "name", message: "Obrigatório" }]), {}, response, () => {});

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.error.code, "VALIDATION_ERROR");
  assert.deepEqual(response.body.error.details, [{ field: "name", message: "Obrigatório" }]);
});

test("errorHandler translates Prisma P2002 P2025 P2034 and unknown errors", () => {
  const createResponse = () => ({
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  });

  for (const [code, status] of [["P2002", 409], ["P2025", 404], ["P2034", 409]]) {
    const response = createResponse();
    errorHandler({ code }, {}, response, () => {});
    assert.equal(response.statusCode, status);
  }

  const response = createResponse();
  errorHandler(new Error("unexpected"), {}, response, () => {});
  assert.equal(response.statusCode, 500);
  assert.equal(response.body.error.code, "INTERNAL_SERVER_ERROR");
});

test("setVersionETag writes a quoted ETag", () => {
  let headerName;
  let headerValue;
  const response = {
    set(name, value) {
      headerName = name;
      headerValue = value;
    },
  };

  setVersionETag(response, 7);
  assert.equal(headerName, "ETag");
  assert.equal(headerValue, '"7"');
});

test("withRetry retries write conflicts up to three attempts", async () => {
  let attempts = 0;
  const result = await withRetry(async () => {
    attempts += 1;
    if (attempts < 3) throw { code: "P2034" };
    return "success";
  });

  assert.equal(result, "success");
  assert.equal(attempts, 3);
});

test("withRetry stops after the third write conflict", async () => {
  let attempts = 0;
  await assert.rejects(
    withRetry(async () => {
      attempts += 1;
      throw { code: "P2034" };
    }),
    (error) => error.code === "P2034",
  );
  assert.equal(attempts, 3);
});

test("response DTOs expose allowed fields only", () => {
  const user = UserResponseDTO.fromEntity({
    id: "user-1",
    firebaseUid: "secret-firebase-id",
    email: "user@example.com",
    name: "User",
    role: "CUSTOMER",
    version: 1,
    createdAt: new Date("2027-01-01"),
    updatedAt: new Date("2027-01-01"),
  });
  assert.equal("firebaseUid" in user, false);

  const event = EventResponseDTO.fromEntity({ id: "event-1", version: 1 });
  assert.equal(event.id, "event-1");
  assert.equal(event.version, 1);

  const ticket = TicketTypeResponseDTO.fromEntity({ id: "ticket-1", availableQuantity: 4, version: 1 });
  assert.equal(ticket.availableQuantity, 4);

  const order = OrderResponseDTO.fromEntity({ id: "order-1", totalCents: 5000, items: [], createdAt: new Date(), updatedAt: new Date() });
  assert.equal(order.totalCents, 5000);
});

test("ConflictError exposes standardized status and code", () => {
  const error = new ConflictError("Duplicado", "DUPLICATE");
  assert.equal(error.statusCode, 409);
  assert.equal(error.code, "DUPLICATE");
});
