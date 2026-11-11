import { UserRepository } from "../repositories/UserRepository.js";
import { createFirebaseUser, deleteFirebaseUser, signInWithPassword } from "../config/firebase.js";
import { signToken } from "../utils/token.js";

export class AuthService {

  static #userRepository = new UserRepository();

  static async signup({ name, email, password }) {
    const firebaseUser = await createFirebaseUser({ email, password, name });

    let user;
    try {
      user = await AuthService.#userRepository.create({
        firebaseUid: firebaseUser.uid,
        email: firebaseUser.email,
        name: firebaseUser.name,
      });
    } catch (error) {
      await deleteFirebaseUser(firebaseUser.uid);
      throw error;
    }

    const token = await signToken({ sub: user.id, role: user.role });
    return { token, user };
  }

  static async signin({ email, password }) {
    const firebaseUser = await signInWithPassword(email, password);

    const user = await AuthService.#userRepository.upsertByFirebaseUid({
      firebaseUid: firebaseUser.uid,
      email: firebaseUser.email,
      name: firebaseUser.name,
    });

    const token = await signToken({ sub: user.id, role: user.role });
    return { token, user };
  }
}
