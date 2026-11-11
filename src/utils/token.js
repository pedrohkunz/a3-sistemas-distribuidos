import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env.js";

const secret = new TextEncoder().encode(env.jwt.secret);

export const signToken = ({ sub, role }) =>
  new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setExpirationTime(env.jwt.expiresIn)
    .sign(secret);

export const verifyToken = (token) => jwtVerify(token, secret);
