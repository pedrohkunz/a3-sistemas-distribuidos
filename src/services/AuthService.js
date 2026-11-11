import { UserRepository } from "../repositories/UserRepository.js";
import { Firebase } from "../config/firebase.js";
import { Token } from "../utils/token.js";

export class AuthService {

  static async signup({ name, email, password }) {
    const firebaseUser = await Firebase.createUser({ email, password, name });

    let user;
    try {
      user = await UserRepository.create({
        firebaseUid: firebaseUser.uid,
        email: firebaseUser.email,
        name: firebaseUser.name,
      });
    } catch (error) {
      await Firebase.deleteUser(firebaseUser.uid);
      throw error;
    }

    const token = await Token.sign({ sub: user.id, role: user.role });
    return { token, user };
  }

  static async signin({ email, password }) {
    const firebaseUser = await Firebase.signInWithPassword(email, password);

    const user = await UserRepository.upsertByFirebaseUid({
      firebaseUid: firebaseUser.uid,
      email: firebaseUser.email,
      name: firebaseUser.name,
    });

    const token = await Token.sign({ sub: user.id, role: user.role });
    return { token, user };
  }
}
