import { UserService } from "../services/UserService.js";
import { UserValidator } from "../validators/UserValidator.js";
import { UserResponseDTO } from "../dtos/UserResponseDTO.js";
import { setVersionETag } from "../utils/etag.js";

export class UserController {

  static async me(req, res) {
    const user = await UserService.getById(req.user.id);
    setVersionETag(res, user.version);
    return res.status(200).json(UserResponseDTO.fromEntity(user));
  }

  static async list(req, res) {
    const query = UserValidator.validateListQuery(req.query);
    const { data, total, page, limit } = await UserService.list(query);
    return res.status(200).json({
      data: UserResponseDTO.fromList(data),
      meta: { page, limit, total },
    });
  }

  static async updateRole(req, res) {
    const { role } = UserValidator.validateUpdateRole(req.body);
    const user = await UserService.updateRole(req.params.id, role, req.expectedVersion);
    setVersionETag(res, user.version);
    return res.status(200).json(UserResponseDTO.fromEntity(user));
  }

  static async remove(req, res) {
    await UserService.remove(req.params.id, req.expectedVersion);
    return res.status(204).send();
  }

  static async removeMe(req, res) {
    await UserService.removeSelf(req.user.id);
    return res.status(204).send();
  }
}
