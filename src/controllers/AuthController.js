import { AuthService } from "../services/AuthService.js";
import { AuthValidator } from "../validators/AuthValidator.js";
import { UserResponseDTO } from "../dtos/UserResponseDTO.js";

export class AuthController {

  static async signup(req, res) {
    const data = AuthValidator.validateSignup(req.body);
    const { token, user } = await AuthService.signup(data);
    return res.status(201).json({ token, user: UserResponseDTO.fromEntity(user) });
  }

  static async signin(req, res) {
    const data = AuthValidator.validateSignin(req.body);
    const { token, user } = await AuthService.signin(data);
    return res.status(200).json({ token, user: UserResponseDTO.fromEntity(user) });
  }
}
