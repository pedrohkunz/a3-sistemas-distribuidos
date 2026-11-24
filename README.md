# a3-sistemas-distribuidos

API REST monolítica para **venda de ingressos de eventos** com quantidade limitada. O foco do projeto, alinhado à disciplina de Sistemas Distribuídos, é o **controle de concorrência**: vários clientes disputando os mesmos ingressos nunca podem gerar venda acima do disponível nem pedidos duplicados.

## Stack

- Node.js (JavaScript, ESM) + **Express 5**
- **Prisma ORM** + PostgreSQL
- **Firebase Authentication** como provedor de credenciais (e-mail/senha) + **JWT próprio** (`jose`)
- Validação com **Zod**
- Documentação **OpenAPI/Swagger**
- Execução via **Docker Compose**

## Arquitetura em camadas

```
Router → [middlewares] → Controller → Validator → Service → Repository → Prisma
                              ↓
                             DTO → res.json()
```

- **Controller / Service / Validator**: classes com métodos estáticos.
- **Repository**: único ponto que acessa o Prisma (estende `BaseRepository`), com `tx` opcional para participar de transações.
- **Concorrência**: lock otimista (`version` + `If-Match`/`ETag`), operações atômicas de estoque (`increment`/`decrement` condicionados no `where`), transações `Serializable` com retry e idempotência por `Idempotency-Key`.

## Modelo de domínio

```mermaid
classDiagram
    class User {
        +String id
        +String firebaseUid
        +String email
        +String name
        +Role role
        +Int version
    }
    class Event {
        +String id
        +String organizerId
        +String title
        +String venue
        +String city
        +DateTime startsAt
        +DateTime endsAt
        +EventStatus status
        +Int version
    }
    class TicketType {
        +String id
        +String eventId
        +String name
        +Int priceCents
        +Int totalQuantity
        +Int availableQuantity
        +Int version
    }
    class Order {
        +String id
        +String customerId
        +OrderStatus status
        +Int totalCents
        +String idempotencyKey
    }
    class OrderItem {
        +String id
        +String orderId
        +String ticketTypeId
        +Int quantity
        +Int unitPriceCents
    }
    class Ticket {
        +String id
        +String orderItemId
        +String code
    }
    class Role {
        <<enumeration>>
        ADMIN
        ORGANIZER
        CUSTOMER
    }
    class EventStatus {
        <<enumeration>>
        DRAFT
        PUBLISHED
        CANCELED
    }
    class OrderStatus {
        <<enumeration>>
        CONFIRMED
        CANCELED
    }

    User "1" --> "N" Event : organiza
    User "1" --> "N" Order : compra
    Event "1" --> "N" TicketType : oferece
    TicketType "1" --> "N" OrderItem : vendido em
    Order "1" --> "N" OrderItem : contém
    OrderItem "1" --> "N" Ticket : emite
    User ..> Role
    Event ..> EventStatus
    Order ..> OrderStatus
```

Cada unidade comprada em um `OrderItem` emite um `Ticket` (com `code` único) na confirmação do pedido; o cancelamento remove os ingressos e devolve o estoque.

## Papéis

| Papel | Pode |
|---|---|
| `admin` | Tudo; gerenciar usuários e papéis |
| `organizer` | CRUD dos próprios eventos e tipos de ingresso |
| `customer` | Ver eventos publicados; criar, ver e cancelar os próprios pedidos |

## Pré-requisitos

- Docker e Docker Compose instalados

## Variáveis de ambiente

Copie o exemplo e ajuste conforme necessário:

```bash
cp .env.example .env
```

| Variável | Uso |
|---|---|
| `PORT` | Porta HTTP da API |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Credenciais do Postgres (container `db`) |
| `DATABASE_URL` | Conexão do Prisma (host `db` dentro do Compose) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | JWT emitido pela API |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Service account do `firebase-admin` |
| `FIREBASE_WEB_API_KEY` | Web API Key usada no `signInWithPassword` (REST do Firebase) |

## Como rodar

```bash
docker compose up -d --build
```

Isso sobe o Postgres, instala dependências, aplica as migrations do Prisma e inicia a API com `nodemon`.

- API: [http://localhost:3000](http://localhost:3000)
- Swagger UI: [http://localhost:3000/docs](http://localhost:3000/docs)
- OpenAPI JSON: [http://localhost:3000/docs/openapi.json](http://localhost:3000/docs/openapi.json)

O código é montado como volume, então alterações reiniciam o servidor automaticamente.

```bash
docker compose logs -f   # acompanhar logs
docker compose down      # parar
```

## Autenticação

A API usa o Firebase como provedor de credenciais (e-mail/senha) e emite um **JWT próprio** usado nas rotas protegidas:

- `POST /auth/signup` `{ name, email, password }` → cria o usuário (papel `customer`) e devolve `{ token, user }`.
- `POST /auth/signin` `{ email, password }` → autentica e devolve `{ token, user }`.
- Rotas protegidas: header `Authorization: Bearer <token>`.

O papel `admin` nunca é atribuído automaticamente: promova manualmente no banco (ex.: Prisma Studio).

## Testes

```bash
docker compose exec app npm test
```

## Demonstração de concorrência

Script que dispara N pedidos simultâneos contra um tipo de ingresso com poucas unidades e valida que exatamente o estoque disponível é vendido, o restante recebe `422 TICKETS_SOLD_OUT`, o estoque termina em zero (nunca negativo) e repetir a mesma `Idempotency-Key` não gera segundo pedido:

```bash
docker compose exec app npm run demo:concurrency
```
