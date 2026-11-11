import admin from "firebase-admin";
import axios from "axios";
import { env } from "./env.js";
import { UnauthorizedError } from "../errors/UnauthorizedError.js";
import { ConflictError } from "../errors/ConflictError.js";

const SIGN_IN_WITH_PASSWORD_URL = "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword";

let app;

const isConfigured = () => Boolean(env.firebase.projectId && env.firebase.clientEmail && env.firebase.privateKey);

const getApp = () => {
  if (app) return app;
  const { projectId, clientEmail, privateKey } = env.firebase;
  app = admin.initializeApp({
    credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
  });
  return app;
};

export const createFirebaseUser = async ({ email, password, name }) => {
  try {
    const record = await getApp().auth().createUser({ email, password, displayName: name });
    return { uid: record.uid, email: record.email, name: record.displayName ?? name };
  } catch (error) {
    if (error.code === "auth/email-already-exists") throw new ConflictError("E-mail já cadastrado no Firebase", "EMAIL_ALREADY_EXISTS");
    if (error.code === "auth/invalid-password") throw new UnauthorizedError("Senha inválida para o Firebase", "INVALID_PASSWORD");
    throw error;
  }
};

export const deleteFirebaseUser = async (uid) => {
  if (!isConfigured()) return;
  try {
    await getApp().auth().deleteUser(uid);
  } catch (error) {
    if (error.code === "auth/user-not-found") return;
    throw error;
  }
};

export const signInWithPassword = async (email, password) => {
  try {
    const { data } = await axios.post(
      SIGN_IN_WITH_PASSWORD_URL,
      { email, password, returnSecureToken: true },
      { params: { key: env.firebase.webApiKey } },
    );
    return { uid: data.localId, email: data.email, name: data.displayName ?? data.email };
  } catch {
    throw new UnauthorizedError("Credenciais inválidas", "INVALID_CREDENTIALS");
  }
};
