import { conflict, errorExample, errorResponse, jsonBody, ok, ref } from "../helpers.js";

export const authPaths = {
  "/auth/signup": {
    post: {
      tags: ["Auth"],
      summary: "Cria uma conta",
      description: "Cria a conta no Firebase Auth e o usuário local com papel CUSTOMER. Retorna o JWT da API.",
      security: [],
      requestBody: jsonBody("SignupInput"),
      responses: {
        201: ok("Conta criada", ref("AuthResponse")),
        400: ref("ValidationError", "responses"),
        401: errorResponse("Senha recusada pelo Firebase", {
          INVALID_PASSWORD: errorExample("INVALID_PASSWORD", "Senha inválida para o Firebase"),
        }),
        409: conflict("EMAIL_ALREADY_EXISTS", "E-mail já cadastrado no Firebase"),
      },
    },
  },
  "/auth/signin": {
    post: {
      tags: ["Auth"],
      summary: "Autentica um usuário",
      description: "Valida as credenciais no Firebase Auth e retorna o JWT da API. O papel do usuário vai dentro do token: após mudar o papel, faça signin de novo.",
      security: [],
      requestBody: jsonBody("SigninInput"),
      responses: {
        200: ok("Autenticado", ref("AuthResponse")),
        400: ref("ValidationError", "responses"),
        401: errorResponse("Credenciais inválidas", {
          INVALID_CREDENTIALS: errorExample("INVALID_CREDENTIALS", "Credenciais inválidas"),
        }),
      },
    },
  },
};
