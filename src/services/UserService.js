import { UserRepository } from "../repositories/UserRepository.js";
import { deleteFirebaseUser } from "../config/firebase.js";
import { UserNotFoundError } from "../errors/UserNotFoundError.js";
import { PreconditionFailedError } from "../errors/PreconditionFailedError.js";

export class UserService {

  static #userRepository = new UserRepository();

  static async getById(id) {
    const user = await UserService.#userRepository.find(id);
    if (!user) throw new UserNotFoundError();
    return user;
  }

  static async list({ page, limit }) {
    const skip = (page - 1) * limit;
    const { data, total } = await UserService.#userRepository.findManyPaginated({
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    });
    return { data, total, page, limit };
  }

  static async updateRole(id, role, expectedVersion) {
    const { count } = await UserService.#userRepository.update(id, expectedVersion, { role });
    if (count === 0) await UserService.#throwConflictOrNotFound(id);
    return UserService.#userRepository.find(id);
  }

  static async remove(id, expectedVersion) {
    const user = await UserService.#userRepository.find(id);
    if (!user) throw new UserNotFoundError();

    const { count } = await UserService.#userRepository.delete(id, expectedVersion);
    if (count === 0) await UserService.#throwConflictOrNotFound(id);

    await deleteFirebaseUser(user.firebaseUid);
  }

  static async removeSelf(id) {
    const user = await UserService.#userRepository.find(id);
    if (!user) throw new UserNotFoundError();

    await UserService.#userRepository.delete(id, user.version);
    await deleteFirebaseUser(user.firebaseUid);
  }

  static async #throwConflictOrNotFound(id) {
    const existing = await UserService.#userRepository.find(id);
    if (!existing) throw new UserNotFoundError();
    throw new PreconditionFailedError("A versão informada não confere com a atual", "VERSION_MISMATCH");
  }
}
