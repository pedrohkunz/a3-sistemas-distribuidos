import { UserRepository } from "../repositories/UserRepository.js";
import { EventRepository } from "../repositories/EventRepository.js";
import { OrderRepository } from "../repositories/OrderRepository.js";
import { UserHasEventsError } from "../errors/UserHasEventsError.js";
import { UserHasOrdersError } from "../errors/UserHasOrdersError.js";
import { Firebase } from "../config/firebase.js";
import { UserNotFoundError } from "../errors/UserNotFoundError.js";
import { PreconditionFailedError } from "../errors/PreconditionFailedError.js";

export class UserService {

  static async getById(id) {
    const user = await UserRepository.find(id);
    if (!user) throw new UserNotFoundError();
    return user;
  }

  static async list({ page, limit }) {
    const skip = (page - 1) * limit;
    const { data, total } = await UserRepository.findManyPaginated({
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    });
    return { data, total, page, limit };
  }

  static async updateRole(id, role, expectedVersion) {
    const { count } = await UserRepository.update(id, expectedVersion, { role });
    if (count === 0) await UserService.#throwConflictOrNotFound(id);
    return UserRepository.find(id);
  }

  static async remove(id, expectedVersion) {
    const user = await UserRepository.find(id);
    if (!user) throw new UserNotFoundError();
    if (await EventRepository.existsByOrganizer(id)) throw new UserHasEventsError();
    if (await OrderRepository.existsByCustomer(id)) throw new UserHasOrdersError();

    const { count } = await UserRepository.delete(id, expectedVersion);
    if (count === 0) await UserService.#throwConflictOrNotFound(id);

    await Firebase.deleteUser(user.firebaseUid);
  }

  static async removeSelf(id) {
    const user = await UserRepository.find(id);
    if (!user) throw new UserNotFoundError();
    if (await EventRepository.existsByOrganizer(id)) throw new UserHasEventsError();
    if (await OrderRepository.existsByCustomer(id)) throw new UserHasOrdersError();

    await UserRepository.delete(id, user.version);
    await Firebase.deleteUser(user.firebaseUid);
  }

  static async #throwConflictOrNotFound(id) {
    const existing = await UserRepository.find(id);
    if (!existing) throw new UserNotFoundError();
    throw new PreconditionFailedError("A versão informada não confere com a atual", "VERSION_MISMATCH");
  }
}
