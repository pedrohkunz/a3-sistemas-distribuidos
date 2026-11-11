import { BaseRepository } from "./BaseRepository.js";

export class UserRepository extends BaseRepository {

  constructor() {
    super("user");
  }

  findByFirebaseUid(firebaseUid, tx) {
    return this.findUnique({ firebaseUid }, tx);
  }
}
