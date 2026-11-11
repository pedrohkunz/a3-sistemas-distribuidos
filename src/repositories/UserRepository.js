import { BaseRepository } from "./BaseRepository.js";

export class UserRepository extends BaseRepository {

  constructor() {
    super("user");
  }

  findByFirebaseUid(firebaseUid, tx) {
    return this.findUnique({ firebaseUid }, tx);
  }

  upsertByFirebaseUid({ firebaseUid, email, name }, tx) {
    return this.model(tx).upsert({
      where: { firebaseUid },
      update: {},
      create: { firebaseUid, email, name },
    });
  }
}
