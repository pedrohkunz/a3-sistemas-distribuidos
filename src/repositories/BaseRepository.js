import { prisma } from "../config/prisma.js";

export class BaseRepository {

  #modelName;

  constructor(modelName) {
    this.#modelName = modelName;
  }

  model(tx = prisma) {
    return tx[this.#modelName];
  }

  find(id, tx) {
    return this.model(tx).findUnique({ where: { id } });
  }

  findUnique(where, tx) {
    return this.model(tx).findUnique({ where });
  }

  async findManyPaginated({ skip, take, where, orderBy }, tx) {
    const model = this.model(tx);
    const [data, total] = await Promise.all([
      model.findMany({ skip, take, where, orderBy }),
      model.count({ where }),
    ]);
    return { data, total };
  }

  create(data, tx) {
    return this.model(tx).create({ data });
  }

  update(id, version, data, tx) {
    return this.model(tx).updateMany({
      where: { id, version },
      data: { ...data, version: { increment: 1 } },
    });
  }

  delete(id, version, tx) {
    return this.model(tx).deleteMany({ where: { id, version } });
  }
}
