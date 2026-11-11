import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env.js";

export class Token {

  static #secret = new TextEncoder().encode(env.jwt.secret);

  static sign({ sub, role }) {
    return new SignJWT({ role })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(sub)
      .setExpirationTime(env.jwt.expiresIn)
      .sign(Token.#secret);
  }

  static verify(token) {
    return jwtVerify(token, Token.#secret);
  }
}
