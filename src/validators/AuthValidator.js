import { z } from "zod";
import { BaseValidator } from "./BaseValidator.js";

export class AuthValidator extends BaseValidator {

  static #signupSchema = z.object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(6),
  });

  static #signinSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
  });

  static validateSignup(body) {
    return AuthValidator.parse(AuthValidator.#signupSchema, body);
  }

  static validateSignin(body) {
    return AuthValidator.parse(AuthValidator.#signinSchema, body);
  }
}
