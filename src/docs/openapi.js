import { components } from "./components.js";
import { authPaths } from "./paths/auth.js";
import { userPaths } from "./paths/user.js";
import { eventPaths } from "./paths/event.js";
import { ticketTypePaths } from "./paths/ticketType.js";

const description = `API REST de venda de ingressos para eventos (A3 — Sistemas Distribuídos).

**Autenticação:** faça \`POST /auth/signin\` (ou \`/auth/signup\`), copie o \`token\` e clique em **Authorize**. O papel do usuário vai dentro do JWT; depois de alterar o papel, faça signin de novo.

**Concorrência:** escritas em recursos editáveis usam lock otimista. Envie \`If-Match: "<version>"\` com o valor do header \`ETag\` (ou do campo \`version\`) da última leitura. Versão desatualizada → 412 \`VERSION_MISMATCH\`.

**Erros:** todas as falhas seguem o formato \`{ "error": { "code", "message", "details" } }\`.`;

export const openapi = {
  openapi: "3.0.3",
  info: { title: "A3 — Venda de Ingressos", version: "1.0.0", description },
  servers: [{ url: "/" }],
  tags: [
    { name: "Auth", description: "Cadastro e login via Firebase Auth + JWT da API" },
    { name: "Users", description: "Usuários e papéis" },
    { name: "Events", description: "Eventos e ciclo de vida (DRAFT → PUBLISHED → CANCELED)" },
    { name: "Ticket types", description: "Tipos de ingresso de um evento" },
  ],
  components,
  paths: { ...authPaths, ...userPaths, ...eventPaths, ...ticketTypePaths },
};
