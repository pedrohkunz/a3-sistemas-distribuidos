import { z } from "zod";
import { BaseValidator } from "./BaseValidator.js";
import { EVENT_STATUSES } from "../enums/eventStatus.js";

export class EventValidator extends BaseValidator {

  static #dateTime = z.string().datetime({ offset: true }).pipe(z.coerce.date());

  static #pagination = {
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  };

  static #fields = {
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().max(2000),
    venue: z.string().trim().min(1).max(200),
    city: z.string().trim().min(1).max(100),
    startsAt: EventValidator.#dateTime,
    endsAt: EventValidator.#dateTime,
  };

  static #isFuture = (date) => date === undefined || date > new Date();

  static #isValidPeriod = ({ startsAt, endsAt }) => !startsAt || !endsAt || endsAt > startsAt;

  static #createSchema = z
    .object({ ...EventValidator.#fields, description: EventValidator.#fields.description.optional() })
    .refine(({ startsAt }) => EventValidator.#isFuture(startsAt), { path: ["startsAt"], message: "Deve ser uma data futura" })
    .refine(EventValidator.#isValidPeriod, { path: ["endsAt"], message: "Deve ser posterior a startsAt" });

  static #updateSchema = z
    .object(EventValidator.#fields)
    .partial()
    .refine((data) => Object.keys(data).length > 0, { message: "Informe ao menos um campo para atualizar" })
    .refine(({ startsAt }) => EventValidator.#isFuture(startsAt), { path: ["startsAt"], message: "Deve ser uma data futura" })
    .refine(EventValidator.#isValidPeriod, { path: ["endsAt"], message: "Deve ser posterior a startsAt" });

  static #listQuerySchema = z
    .object({
      ...EventValidator.#pagination,
      city: z.string().trim().min(1).optional(),
      from: EventValidator.#dateTime.optional(),
      to: EventValidator.#dateTime.optional(),
    })
    .refine(({ from, to }) => !from || !to || from <= to, { path: ["to"], message: "Deve ser posterior ou igual a from" });

  static #listMineQuerySchema = z.object({
    ...EventValidator.#pagination,
    status: z.enum(EVENT_STATUSES).optional(),
  });

  static validateCreate(body) {
    return EventValidator.parse(EventValidator.#createSchema, body);
  }

  static validateUpdate(body) {
    return EventValidator.parse(EventValidator.#updateSchema, body);
  }

  static validateListQuery(query) {
    return EventValidator.parse(EventValidator.#listQuerySchema, query);
  }

  static validateListMineQuery(query) {
    return EventValidator.parse(EventValidator.#listMineQuerySchema, query);
  }
}
