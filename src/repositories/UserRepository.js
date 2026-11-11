import { BaseRepository } from "./BaseRepository.js";

export class UserRepository extends BaseRepository {

  static modelName = "user";

  static findByFirebaseUid(firebaseUid, tx) {
    return this.findUnique({ firebaseUid }, tx);
  }

  static upsertByFirebaseUid({ firebaseUid, email, name }, tx) {
    return this.model(tx).upsert({
      where: { firebaseUid },
      update: {},
      create: { firebaseUid, email, name },
    });
  }
}
