import { prisma } from "../config/prisma.js";

export class BaseRepository {

  static modelName;

  static model(tx = prisma) {
    return tx[this.modelName];
  }

  static find(id, tx) {
    return this.model(tx).findUnique({ where: { id } });
  }

  static findUnique(where, tx) {
    return this.model(tx).findUnique({ where });
  }

  static async findManyPaginated({ skip, take, where, orderBy, include }, tx) {
    const model = this.model(tx);
    const [data, total] = await Promise.all([
      model.findMany({ skip, take, where, orderBy, include }),
      model.count({ where }),
    ]);
    return { data, total };
  }

  static create(data, tx) {
    return this.model(tx).create({ data });
  }

  static update(id, version, data, tx) {
    return this.model(tx).updateMany({
      where: { id, version },
      data: { ...data, version: { increment: 1 } },
    });
  }

  static delete(id, version, tx) {
    return this.model(tx).deleteMany({ where: { id, version } });
  }
}
