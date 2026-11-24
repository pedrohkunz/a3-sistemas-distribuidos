import assert from "node:assert/strict";
import test from "node:test";
import { AuthService } from "../src/services/AuthService.js";
import { UserService } from "../src/services/UserService.js";
import { Firebase } from "../src/config/firebase.js";
import { Token } from "../src/utils/token.js";
import { UserRepository } from "../src/repositories/UserRepository.js";
import { EventRepository } from "../src/repositories/EventRepository.js";
import { OrderRepository } from "../src/repositories/OrderRepository.js";
import { Role } from "../src/enums/role.js";
import { UserNotFoundError } from "../src/errors/UserNotFoundError.js";
import { UserHasEventsError } from "../src/errors/UserHasEventsError.js";
import { UserHasOrdersError } from "../src/errors/UserHasOrdersError.js";
import { PreconditionFailedError } from "../src/errors/PreconditionFailedError.js";

const replace = async (replacements, operation) => {
  const originals = replacements.map(({ object, name }) => ({ object, name, method: object[name] }));
  replacements.forEach(({ object, name, method }) => {
    object[name] = method;
  });
  try {
    return await operation();
  } finally {
    originals.forEach(({ object, name, method }) => {
      object[name] = method;
    });
  }
};

test("AuthService.signup creates local user and JWT", async () => {
  await replace([
    { object: Firebase, name: "createUser", method: async () => ({ uid: "firebase-1", email: "user@example.com", name: "User" }) },
    { object: UserRepository, name: "create", method: async (data) => ({ id: "user-1", role: Role.CUSTOMER, ...data, version: 1 }) },
    { object: Token, name: "sign", method: async () => "jwt-token" },
  ], async () => {
    const result = await AuthService.signup({ name: "User", email: "user@example.com", password: "123456" });
    assert.equal(result.token, "jwt-token");
    assert.equal(result.user.firebaseUid, "firebase-1");
  });
});

test("AuthService.signup deletes Firebase user when local creation fails", async () => {
  let deletedUid;
  await replace([
    { object: Firebase, name: "createUser", method: async () => ({ uid: "firebase-1", email: "user@example.com", name: "User" }) },
    { object: Firebase, name: "deleteUser", method: async (uid) => { deletedUid = uid; } },
    { object: UserRepository, name: "create", method: async () => { throw new Error("database failure"); } },
  ], async () => {
    await assert.rejects(AuthService.signup({ name: "User", email: "user@example.com", password: "123456" }), /database failure/);
    assert.equal(deletedUid, "firebase-1");
  });
});

test("AuthService.signin upserts user and creates JWT", async () => {
  await replace([
    { object: Firebase, name: "signInWithPassword", method: async () => ({ uid: "firebase-1", email: "user@example.com", name: "User" }) },
    { object: UserRepository, name: "upsertByFirebaseUid", method: async () => ({ id: "user-1", role: Role.CUSTOMER, version: 1 }) },
    { object: Token, name: "sign", method: async () => "jwt-token" },
  ], async () => {
    const result = await AuthService.signin({ email: "user@example.com", password: "123456" });
    assert.equal(result.token, "jwt-token");
  });
});

test("UserService.getById and list work or return not found", async () => {
  await replace([
    { object: UserRepository, name: "find", method: async () => null },
  ], async () => {
    await assert.rejects(UserService.getById("missing"), UserNotFoundError);
  });

  await replace([
    { object: UserRepository, name: "findManyPaginated", method: async () => ({ data: [], total: 0 }) },
  ], async () => {
    const result = await UserService.list({ page: 2, limit: 10 });
    assert.equal(result.total, 0);
  });
});

test("UserService.updateRole handles stale versions", async () => {
  await replace([
    { object: UserRepository, name: "update", method: async () => ({ count: 0 }) },
    { object: UserRepository, name: "find", method: async () => ({ id: "user-1", version: 2 }) },
  ], async () => {
    await assert.rejects(UserService.updateRole("user-1", Role.ADMIN, 1), PreconditionFailedError);
  });
});

test("UserService.remove rejects users with events or orders", async () => {
  await replace([
    { object: UserRepository, name: "find", method: async () => ({ id: "user-1", firebaseUid: "firebase-1", version: 1 }) },
    { object: EventRepository, name: "existsByOrganizer", method: async () => true },
  ], async () => {
    await assert.rejects(UserService.remove("user-1", 1), UserHasEventsError);
  });

  await replace([
    { object: UserRepository, name: "find", method: async () => ({ id: "user-1", firebaseUid: "firebase-1", version: 1 }) },
    { object: EventRepository, name: "existsByOrganizer", method: async () => false },
    { object: OrderRepository, name: "existsByCustomer", method: async () => true },
  ], async () => {
    await assert.rejects(UserService.remove("user-1", 1), UserHasOrdersError);
  });
});
